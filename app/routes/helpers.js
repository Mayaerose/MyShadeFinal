// Small functions that both route files use.
const mongoose = require('mongoose')
const categories = require('../../config/categories')

// send an error answer, for example: sendError(res, 404, 'not-found', 'No product with that id.')
function sendError (res, status, error, message) {
  return res.status(status).json({ error, message })
}

// "4" -> 4. Anything that is not a whole number from 1 to 10 -> null
function parseLevel (value) {
  if (!/^([1-9]|10)$/.test(String(value))) return null
  return Number(value)
}

function badSkinTone (res) {
  return sendError(res, 400, 'bad-skin-tone', 'skinTone must be a whole number from 1 to 10.')
}

function isCategory (id) {
  return categories.some(category => category.id === id)
}

// true once Mongoose has finished connecting to MongoDB
function databaseReady () {
  return mongoose.connection.readyState === 1
}

// the answer we send when there is no database yet (instead of making up products)
function setupNeeded (res) {
  return sendError(res, 503, 'setup-needed', 'The database is not connected yet. Add MONGODB_URI to your .env file and restart the server.')
}

// what one product looks like in the API
function formatProduct (product) {
  return {
    id: product._id,
    brand: product.brandName,
    productName: product.productName,
    category: product.category,
    shadeName: product.shadeName,
    shadeColor: product.shadeColor || null, // null = no source gave us a color, so we don't show one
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

// something went wrong while talking to the database: say what, in plain words
function handleDatabaseError (res, err) {
  if (err.name === 'ValidationError') { // the data broke a rule in the model
    return res.status(400).json({
      error: 'validation-failed',
      message: Object.values(err.errors).map(e => e.message).join(' '),
      fields: Object.keys(err.errors)
    })
  }
  if (err.code === 11000) { // MongoDB's code for "this already exists"
    return sendError(res, 409, 'duplicate', 'That brand + product + shade is already saved.')
  }
  if (err.name === 'CastError') { // wrong type, like a word where a number goes
    return sendError(res, 400, 'bad-value', 'One of the values has the wrong type: ' + err.path + '.')
  }
  console.log(err)
  return sendError(res, 500, 'server-error', 'Something went wrong on the server.')
}

module.exports = { sendError, parseLevel, badSkinTone, isCategory, databaseReady, setupNeeded, formatProduct, handleDatabaseError }
