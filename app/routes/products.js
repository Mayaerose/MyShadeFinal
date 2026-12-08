// products.js: the /api/products routes to add, read, change and delete products in the catalog.
// api.js puts these under /api/products, so '/' means /api/products and '/:id' means /api/products/<id>.
const express = require('express')
const mongoose = require('mongoose')
const ProductShade = require('../models/productShade')
const helpers = require('./helpers')

const router = express.Router()

// ---------- checks that run before a route ----------
// each one either sends an error, or calls next() to keep going

// changing the catalog needs the ADMIN_API_KEY from .env, so strangers can't edit it
function requireWriteAccess(req, res, next) {
  const key = process.env.ADMIN_API_KEY

  if (key) {
    if (req.get('x-api-key') === key) {
      return next()
    }
    return helpers.sendError(res, 401, 'unauthorized', 'Send the x-api-key header to change the catalog.')
  }

  // no key set on the live site: don't allow changes
  if (process.env.NODE_ENV === 'production') {
    return helpers.sendError(res, 403, 'writes-disabled', 'Set ADMIN_API_KEY to allow changes on a live server.')
  }

  next() // no key set on your own computer: allowed
}

function requireDatabase(req, res, next) {
  if (!helpers.databaseReady()) {
    return helpers.setupNeeded(res)
  }
  next()
}

function requireValidId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return helpers.sendError(res, 400, 'bad-id', 'That is not a valid product id.')
  }
  next()
}

// ---------- helpers ----------

// the only fields a request may set (so nobody can change _id or the timestamps)
const FIELDS = [
  'brandName', 'productName', 'category', 'shadeName', 'shadeColor', 'brandDepthLabel',
  'brandUndertone', 'toneMatches', 'productUrl', 'sourceUrl', 'sourceCoverage', 'reviewStatus', 'checkedAt'
]

// copy only the allowed fields from the request
function pickFields(body) {
  const picked = {}
  FIELDS.forEach(name => {
    if (body && body[name] !== undefined) {
      picked[name] = body[name]
    }
  })
  return picked
}

function notFound(res) {
  return helpers.sendError(res, 404, 'not-found', 'No product with that id.')
}

// ---------- the routes ----------

// READ ALL: /api/products, with optional filters like ?category=foundation&status=approved&skinTone=6&brand=Glossier&page=1&limit=50
router.get('/', requireDatabase, (req, res) => {
  const filter = {}

  if (req.query.category) {
    if (!helpers.isCategory(req.query.category)) {
      return helpers.sendError(res, 400, 'bad-category', 'Unknown category.')
    }
    filter.category = req.query.category
  }

  if (req.query.status) {
    const statuses = ['needs-review', 'approved', 'inactive']
    if (!statuses.includes(req.query.status)) {
      return helpers.sendError(res, 400, 'bad-status', 'Unknown status.')
    }
    filter.reviewStatus = req.query.status
  }

  if (req.query.skinTone) {
    const level = helpers.parseLevel(req.query.skinTone)
    if (!level) {
      return helpers.badSkinTone(res)
    }
    filter['toneMatches.level'] = level
  }

  if (req.query.brand) {
    filter.brandName = String(req.query.brand)
  }

  // results come in pages: 50 at a time unless you ask, never more than 200
  let limit = parseInt(req.query.limit) || 50
  if (limit < 1) limit = 1
  if (limit > 200) limit = 200

  let page = parseInt(req.query.page) || 1
  if (page < 1) page = 1

  const skip = (page - 1) * limit

  // first count them all, then get this page
  ProductShade.countDocuments(filter)
    .then(total => {
      return ProductShade.find(filter)
        .sort({ brandName: 1, shadeName: 1 })
        .skip(skip)
        .limit(limit)
        .then(products => {
          res.json({ total: total, page: page, limit: limit, products: products.map(helpers.formatProduct) })
        })
    })
    .catch(err => helpers.handleDatabaseError(res, err))
})

// READ ONE
router.get('/:id', requireDatabase, requireValidId, (req, res) => {
  ProductShade.findById(req.params.id)
    .then(product => {
      if (!product) {
        return notFound(res)
      }
      res.json(helpers.formatProduct(product))
    })
    .catch(err => helpers.handleDatabaseError(res, err))
})

// CREATE
router.post('/', requireWriteAccess, requireDatabase, (req, res) => {
  ProductShade.create(pickFields(req.body))
    .then(product => res.status(201).json(helpers.formatProduct(product)))
    .catch(err => helpers.handleDatabaseError(res, err))
})

// UPDATE (only the fields you send change)
router.patch('/:id', requireWriteAccess, requireDatabase, requireValidId, (req, res) => {
  ProductShade.findById(req.params.id)
    .then(product => {
      if (!product) {
        return notFound(res)
      }
      product.set(pickFields(req.body))
      return product.save().then(saved => res.json(helpers.formatProduct(saved)))
    })
    .catch(err => helpers.handleDatabaseError(res, err))
})

// DELETE
router.delete('/:id', requireWriteAccess, requireDatabase, requireValidId, (req, res) => {
  ProductShade.findByIdAndDelete(req.params.id)
    .then(product => {
      if (!product) {
        return notFound(res)
      }
      res.json({ message: 'Product deleted.', deleted: helpers.formatProduct(product) })
    })
    .catch(err => helpers.handleDatabaseError(res, err))
})

module.exports = router
