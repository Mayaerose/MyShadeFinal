// The main API routes (everything under /api). The pages only need these.
// The routes that change the catalog are in products.js.
const express = require('express')
const ProductShade = require('../models/productShade')
const skinTones = require('../../config/skinTones')
const categories = require('../../config/categories')
const { sendError, parseLevel, badSkinTone, isCategory, databaseReady, setupNeeded, formatProduct, handleDatabaseError } = require('./helpers')

const router = express.Router()

const BRAND_GOAL = { min: 8, max: 10 } // the catalog goal: 8 to 10 brands for every skin tone level

router.get('/health', (req, res) => {
  res.json({ status: 'ok', database: databaseReady() ? 'connected' : 'not connected' })
})

router.get('/skin-tones', (req, res) => {
  res.json({ count: skinTones.length, skinTones })
})

router.get('/categories', (req, res) => {
  res.json({ categories })
})

// GET /api/recommendations?skinTone=6&category=foundation
// Only "approved" products are returned unless you ask for status=needs-review (clearly marked unverified).
router.get('/recommendations', (req, res) => {
  // 1. read the question and check it makes sense
  const level = parseLevel(req.query.skinTone)
  const category = req.query.category || 'foundation'
  const status = req.query.status || 'approved'

  if (!level) return badSkinTone(res)
  if (!isCategory(category)) {
    return sendError(res, 400, 'bad-category', 'category must be one of: ' + categories.map(c => c.id).join(', ') + '.')
  }
  if (status !== 'approved' && status !== 'needs-review') {
    return sendError(res, 400, 'bad-status', 'status must be approved or needs-review.')
  }
  if (!databaseReady()) return setupNeeded(res)

  // 2. find the matching shades, sorted by brand
  ProductShade.find({ category: category, reviewStatus: status, 'toneMatches.level': level })
    .sort({ brandName: 1, shadeName: 1 })
    .then(products => {
      // 3. build the answer
      const tone = skinTones[level - 1]
      const results = products.map(product => {
        const result = formatProduct(product)
        result.toneMatch = product.toneMatches.find(match => match.level === level)
        return result
      })
      const brandCount = new Set(results.map(result => result.brand)).size // a Set keeps each brand once

      const answer = {
        skinTone: { level: tone.level, name: tone.name, hex: tone.hex },
        category: category,
        reviewStatus: status,
        verified: status === 'approved', // false = proposals nobody has checked yet
        count: results.length,
        brandCount: brandCount,
        brandGoal: { min: BRAND_GOAL.min, max: BRAND_GOAL.max, met: brandCount >= BRAND_GOAL.min },
        results: results
      }
      if (results.length === 0) {
        const reviewed = status === 'approved' ? 'reviewed ' : ''
        answer.message = 'No ' + reviewed + category + ' matches for ' + tone.name + ' yet. This is a gap in the catalog, not a mistake.'
      }
      res.json(answer)
    })
    .catch(err => handleDatabaseError(res, err))
})

// create, read, update, delete: /api/products
router.use('/products', require('./products'))

// accounts and saved products: /api/me, /api/signup, /api/login, /api/logout, /api/saved
router.use(require('./account'))

// any /api route that does not exist (keep this last)
router.use((req, res) => {
  sendError(res, 404, 'not-found', 'There is no API route at ' + req.originalUrl + '.')
})

module.exports = router
