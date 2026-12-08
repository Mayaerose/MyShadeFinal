// api.js: the main /api routes (skin tones, categories, recommendations) and links to the other route files.
const express = require('express')
const ProductShade = require('../models/productShade')
const skinTones = require('../../config/skinTones')
const categories = require('../../config/categories')
const helpers = require('./helpers')

const router = express.Router()

// the goal: 8 to 10 brands for every skin tone
const BRAND_GOAL = { min: 8, max: 10 }

// GET /api/health: is the server up and connected to the database?
router.get('/health', (req, res) => {
  let database = 'not connected'
  if (helpers.databaseReady()) {
    database = 'connected'
  }
  res.json({ status: 'ok', database: database })
})

// GET /api/skin-tones: the 10 swatches
router.get('/skin-tones', (req, res) => {
  res.json({ count: skinTones.length, skinTones: skinTones })
})

// GET /api/categories: foundation, concealer, blush...
router.get('/categories', (req, res) => {
  res.json({ categories: categories })
})

// GET /api/recommendations?skinTone=6&category=foundation
// Only approved products, unless the address also has status=needs-review.
router.get('/recommendations', (req, res) => {
  // 1. read the question and check it
  const level = helpers.parseLevel(req.query.skinTone)
  const category = req.query.category || 'foundation'
  const status = req.query.status || 'approved'

  if (!level) {
    return helpers.badSkinTone(res)
  }
  if (!helpers.isCategory(category)) {
    const names = categories.map(c => c.id).join(', ')
    return helpers.sendError(res, 400, 'bad-category', 'category must be one of: ' + names + '.')
  }
  if (status !== 'approved' && status !== 'needs-review') {
    return helpers.sendError(res, 400, 'bad-status', 'status must be approved or needs-review.')
  }
  if (!helpers.databaseReady()) {
    return helpers.setupNeeded(res)
  }

  // 2. find the matching shades, sorted by brand
  ProductShade.find({ category: category, reviewStatus: status, 'toneMatches.level': level })
    .sort({ brandName: 1, shadeName: 1 })
    .then(products => {
      // 3. build the answer
      const tone = skinTones[level - 1]

      const results = products.map(product => {
        const result = helpers.formatProduct(product)
        result.toneMatch = product.toneMatches.find(match => match.level === level) // this tone's match only
        return result
      })

      // count each brand once
      const brands = []
      results.forEach(result => {
        if (!brands.includes(result.brand)) {
          brands.push(result.brand)
        }
      })

      const answer = {
        skinTone: { level: tone.level, name: tone.name, hex: tone.hex },
        category: category,
        reviewStatus: status,
        verified: status === 'approved',
        count: results.length,
        brandCount: brands.length,
        brandGoal: { min: BRAND_GOAL.min, max: BRAND_GOAL.max, met: brands.length >= BRAND_GOAL.min },
        results: results
      }

      if (results.length === 0) {
        let reviewed = ''
        if (status === 'approved') {
          reviewed = 'reviewed '
        }
        answer.message = 'No ' + reviewed + category + ' matches for ' + tone.name + ' yet. This is a gap in the catalog, not a mistake.'
      }

      res.json(answer)
    })
    .catch(err => helpers.handleDatabaseError(res, err))
})

// GET /api/look?skinTone=6
// One random approved product for each category (foundation, concealer, blush, bronzer, lip).
router.get('/look', (req, res) => {
  const level = helpers.parseLevel(req.query.skinTone)

  if (!level) {
    return helpers.badSkinTone(res)
  }
  if (!helpers.databaseReady()) {
    return helpers.setupNeeded(res)
  }

  // only the categories that have data
  const readyCategories = categories.filter(category => category.ready)

  // one search per category, all at the same time
  const searches = readyCategories.map(category => {
    return ProductShade.find({ category: category.id, reviewStatus: 'approved', 'toneMatches.level': level })
  })

  Promise.all(searches)
    .then(lists => {
      const tone = skinTones[level - 1]

      const looks = readyCategories.map((category, index) => {
        const list = lists[index]
        let product = null

        // pick one at random (if there are any)
        if (list.length > 0) {
          const randomShade = list[Math.floor(Math.random() * list.length)]
          product = helpers.formatProduct(randomShade)
          product.toneMatch = randomShade.toneMatches.find(match => match.level === level)
        }

        return { category: category.id, label: category.label, product: product }
      })

      res.json({
        skinTone: { level: tone.level, name: tone.name, hex: tone.hex, textColor: tone.textColor },
        looks: looks
      })
    })
    .catch(err => helpers.handleDatabaseError(res, err))
})

// /api/photo: analyze-photo (photo.js)
router.use(require('./photo'))

// /api/products: add, read, change and delete products (products.js)
router.use('/products', require('./products'))

// /api/me, /api/signup, /api/login, /api/logout, /api/saved (account.js)
router.use(require('./account'))

// any other /api address doesn't exist (keep this last)
router.use((req, res) => {
  helpers.sendError(res, 404, 'not-found', 'There is no API route at ' + req.originalUrl + '.')
})

module.exports = router
