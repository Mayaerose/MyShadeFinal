// helpers.js: small functions the route files share (error answers, input checks, product formatting).
const mongoose = require('mongoose')
const categories = require('../../config/categories')

// send an error answer, like: sendError(res, 404, 'not-found', 'No product with that id.')
function sendError(res, status, error, message) {
  return res.status(status).json({ error: error, message: message })
}

// turn "4" into 4. Anything that isn't a whole number from 1 to 10 gives back null.
function parseLevel(value) {
  const number = Number(value)
  if (!Number.isInteger(number) || number < 1 || number > 10) {
    return null
  }
  return number
}

function badSkinTone(res) {
  return sendError(res, 400, 'bad-skin-tone', 'skinTone must be a whole number from 1 to 10.')
}

// true if it's one of the categories in config/categories.js
function isCategory(id) {
  return categories.some(category => category.id === id)
}

// true once we're connected to MongoDB
function databaseReady() {
  return mongoose.connection.readyState === 1
}

// the answer when there's no database yet
function setupNeeded(res) {
  return sendError(res, 503, 'setup-needed', 'The database is not connected yet. Add MONGODB_URI to your .env file and restart the server.')
}

// the shape of one product in API answers
function formatProduct(product) {
  return {
    id: product._id,
    brand: product.brandName,
    productName: product.productName,
    category: product.category,
    shadeName: product.shadeName,
    shadeColor: product.shadeColor || null,
    brandDepthLabel: product.brandDepthLabel || null,
    brandUndertone: product.brandUndertone || null,
    toneMatches: product.toneMatches,
    reviewStatus: product.reviewStatus,
    productUrl: product.productUrl || null,
    sourceUrl: product.sourceUrl || null,
    sourceCoverage: product.sourceCoverage || null,
    checkedAt: product.checkedAt || null
  }
}

// turn a database error into a clear answer
function handleDatabaseError(res, err) {
  // the data broke a rule in the model (like a missing brand name)
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message)
    return res.status(400).json({
      error: 'validation-failed',
      message: messages.join(' '),
      fields: Object.keys(err.errors)
    })
  }
  // 11000 is MongoDB's code for "this already exists"
  if (err.code === 11000) {
    return sendError(res, 409, 'duplicate', 'That brand + product + shade is already saved.')
  }
  // wrong type, like a word where a number goes
  if (err.name === 'CastError') {
    return sendError(res, 400, 'bad-value', 'One of the values has the wrong type: ' + err.path + '.')
  }
  console.log(err)
  return sendError(res, 500, 'server-error', 'Something went wrong on the server.')
}

module.exports = {
  sendError,
  parseLevel,
  badSkinTone,
  isCategory,
  databaseReady,
  setupNeeded,
  formatProduct,
  handleDatabaseError
}
