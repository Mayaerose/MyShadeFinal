// seed.js: reads the shade CSV in the data folder and loads the shades into MongoDB.
// imports new makeup shades from your spreadsheet into MongoDB for review.
require('dotenv').config()
const fs = require('fs')
const path = require('path')
const { parse } = require('csv-parse/sync')

// read the CSV into a list of rows
const csvFile = path.join(__dirname, '../data/shade-matcher-10-tone-recommendations.csv')
const rows = parse(fs.readFileSync(csvFile), { columns: true, bom: true, skip_empty_lines: true })

function cleanCell(value) {
  if (value && value.trim()) {
    return value.trim()
  }
  return undefined
}

// group the rows into products. The same brand + product + shade on two rows = one product with two tone matches.
const products = {}
rows.forEach(row => {
  const key = row.brand_name + '|' + row.product_line + '|' + row.shade_name

  if (!products[key]) {
    let checkedAt
    if (row.checked_date) {
      checkedAt = new Date(row.checked_date)
    }

    products[key] = {
      brandName: row.brand_name.trim(),
      productName: row.product_line.trim(),
      category: cleanCell(row.category) || 'foundation',
      shadeName: row.shade_name.trim(),
      brandDepthLabel: cleanCell(row.brand_depth_label),
      brandUndertone: cleanCell(row.brand_undertone),
      toneMatches: [],
      productUrl: cleanCell(row.official_product_url),
      sourceUrl: cleanCell(row.official_shade_source_url),
      sourceCoverage: cleanCell(row.source_coverage),
      reviewStatus: 'needs-review',
      checkedAt: checkedAt
    }
  }

  products[key].toneMatches.push({
    level: Number(row.app_tone_level_proposed),
    confidence: row.mapping_confidence.trim().toLowerCase(),
    basis: row.mapping_basis.trim()
  })
})

const productList = Object.values(products)

// print a summary: how many shades, how many per category, how many brands per tone
function report() {
  console.log(productList.length + ' proposed shades from ' + rows.length + ' rows')

  const perCategory = {}
  productList.forEach(product => {
    perCategory[product.category] = (perCategory[product.category] || 0) + 1
  })
  console.log('Shades per category:', perCategory)

  const brandsPerTone = {}
  for (let level = 1; level <= 10; level++) {
    const brands = []
    productList.forEach(product => {
      const matchesThisTone = product.toneMatches.some(match => match.level === level)
      if (matchesThisTone && !brands.includes(product.brandName)) {
        brands.push(product.brandName)
      }
    })
    brandsPerTone['Shade ' + String(level).padStart(2, '0')] = brands.length
  }
  console.log('Distinct brands per level (proposed, none verified yet). Goal is 8 to 10:')
  console.table(brandsPerTone)
}

report()

if (process.argv.includes('--dry-run')) {
  console.log('Dry run only. Nothing was saved.')
} else {
  const mongoose = require('mongoose')
  const ProductShade = require('../app/models/productShade')

  mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
   
      const saves = productList.map(product => {
        const match = { brandName: product.brandName, productName: product.productName, shadeName: product.shadeName }
        return ProductShade.updateOne(match, { $setOnInsert: product }, { upsert: true })
      })
      return Promise.all(saves) 
    })
    .then(results => {
      const added = results.filter(result => result.upsertedCount).length
      console.log('Saved. ' + added + ' new records added as needs-review (' + (productList.length - added) + ' already existed).')
      return mongoose.disconnect()
    })
    .catch(err => {
      console.log('Seed failed:', err.message)
      process.exit(1)
    })
}
