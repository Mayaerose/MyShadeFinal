// CRUD for the product catalog. api.js puts these under /api/products,
// so '/' here means /api/products and '/:id' means /api/products/<an id>.
const express = require('express')
const mongoose = require('mongoose')
const ProductShade = require('../models/productShade')
const { sendError, parseLevel, badSkinTone, isCategory, databaseReady, setupNeeded, formatProduct, handleDatabaseError } = require('./helpers')

const router = express.Router()

// ---------- checks that run before a route ----------
// each one either answers with an error, or calls next() to carry on

// changes need the secret key from .env, so strangers can't edit the catalog
function requireWriteAccess (req, res, next) {
  const key = process.env.ADMIN_API_KEY
  if (key) {
    if (req.get('x-api-key') === key) return next()
    return sendError(res, 401, 'unauthorized', 'Send the x-api-key header to change the catalog.')
  }
  if (process.env.NODE_ENV === 'production') {
    return sendError(res, 403, 'writes-disabled', 'Set ADMIN_API_KEY to allow changes on a live server.')
  }
  next() // on your own computer with no key set: allowed
}

function requireDatabase (req, res, next) {
  if (!databaseReady()) return setupNeeded(res)
  next()
}

function requireValidId (req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, 'bad-id', 'That is not a valid product id.')
  next()
}

// ---------- helpers ----------

// the only fields a request is allowed to set (so nobody can sneak in _id or timestamps)
const FIELDS = ['brandName', 'productName', 'category', 'shadeName', 'shadeColor', 'brandDepthLabel',
  'brandUndertone', 'toneMatches', 'productUrl', 'sourceUrl', 'sourceCoverage', 'reviewStatus', 'checkedAt']

function pickFields (body) {
  const picked = {}
  FIELDS.forEach(name => { if (body && body[name] !== undefined) picked[name] = body[name] })
  return picked
}

function notFound (res) {
  return sendError(res, 404, 'not-found', 'No product with that id.')
}

// ---------- the routes ----------

// READ ALL, with optional filters: /api/products?category=foundation&status=approved&skinTone=6&brand=Glossier&page=1&limit=50
router.get('/', requireDatabase, (req, res) => {
  const filter = {}

  if (req.query.category) {
    if (!isCategory(req.query.category)) return sendError(res, 400, 'bad-category', 'Unknown category.')
    filter.category = req.query.category
  }
  if (req.query.status) {
    if (!['needs-review', 'approved', 'inactive'].includes(req.query.status)) return sendError(res, 400, 'bad-status', 'Unknown status.')
    filter.reviewStatus = req.query.status
  }
  if (req.query.skinTone) {
    const level = parseLevel(req.query.skinTone)
    if (!level) return badSkinTone(res)
    filter['toneMatches.level'] = level
  }
  if (req.query.brand) filter.brandName = String(req.query.brand)

  // pages of results: 50 at a time unless you ask, never more than 200
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 50))
  const page = Math.max(1, parseInt(req.query.page) || 1)
  const skip = (page - 1) * limit

  // get this page of products AND the total count, then answer once both are done
  Promise.all([
    ProductShade.find(filter).sort({ brandName: 1, shadeName: 1 }).skip(skip).limit(limit),
    ProductShade.countDocuments(filter)
  ])
    .then(([products, total]) => res.json({ total: total, page: page, limit: limit, products: products.map(formatProduct) }))
    .catch(err => handleDatabaseError(res, err))
})

// READ ONE
router.get('/:id', requireDatabase, requireValidId, (req, res) => {
  ProductShade.findById(req.params.id)
    .then(product => {
      if (!product) return notFound(res)
      res.json(formatProduct(product))
    })
    .catch(err => handleDatabaseError(res, err))
})

// CREATE
router.post('/', requireWriteAccess, requireDatabase, (req, res) => {
  ProductShade.create(pickFields(req.body))
    .then(product => res.status(201).json(formatProduct(product)))
    .catch(err => handleDatabaseError(res, err))
})

// UPDATE (only the fields you send are changed)
router.patch('/:id', requireWriteAccess, requireDatabase, requireValidId, (req, res) => {
  ProductShade.findById(req.params.id)
    .then(product => {
      if (!product) return notFound(res)
      product.set(pickFields(req.body))
      return product.save().then(saved => res.json(formatProduct(saved)))
    })
    .catch(err => handleDatabaseError(res, err))
})

// DELETE
router.delete('/:id', requireWriteAccess, requireDatabase, requireValidId, (req, res) => {
  ProductShade.findByIdAndDelete(req.params.id)
    .then(product => {
      if (!product) return notFound(res)
      res.json({ message: 'Product deleted.', deleted: formatProduct(product) })
    })
    .catch(err => handleDatabaseError(res, err))
})

module.exports = router
