// Accounts and saved products. api.js puts these under /api:
//   GET    /api/me            who is logged in (or null)
//   POST   /api/signup        { email, password } -> make an account and log in
//   POST   /api/login         { email, password } -> log in
//   POST   /api/logout        log out
//   GET    /api/saved         the logged-in user's saved products
//   POST   /api/saved/:id     save a product
//   DELETE /api/saved/:id     un-save a product
const express = require('express')
const mongoose = require('mongoose')
const passport = require('passport')
const User = require('../models/user')
const ProductShade = require('../models/productShade')
const { sendError, databaseReady, setupNeeded, formatProduct, handleDatabaseError } = require('./helpers')

const router = express.Router()

// only send what the page needs, never the password hash
function publicUser (user) {
  return user ? { email: user.email } : null
}

function requireDatabase (req, res, next) {
  if (!databaseReady()) return setupNeeded(res)
  next()
}

function requireLogin (req, res, next) {
  if (!req.user) return sendError(res, 401, 'login-needed', 'Log in to save products.')
  next()
}

function requireValidId (req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, 'bad-id', 'That is not a valid product id.')
  next()
}

// signup and login work the same way: run a passport strategy, then start the session
function logInWith (strategy) {
  return function (req, res, next) {
    if (typeof req.body?.email !== 'string' || typeof req.body?.password !== 'string') {
      return sendError(res, 400, 'missing-fields', 'Please enter an email and a password.')
    }
    passport.authenticate(strategy, (err, user, info) => {
      if (err) return next(err)
      if (!user) return sendError(res, strategy === 'local-signup' ? 400 : 401, 'login-failed', info.message)
      req.login(user, err => { // also gives them a fresh session id
        if (err) return next(err)
        res.json({ user: publicUser(user) })
      })
    })(req, res, next)
  }
}

router.get('/me', (req, res) => {
  res.json({ user: publicUser(req.user) })
})

router.post('/signup', requireDatabase, logInWith('local-signup'))
router.post('/login', requireDatabase, logInWith('local-login'))

router.post('/logout', (req, res, next) => {
  req.logout(err => {
    if (err) return next(err)
    res.json({ user: null })
  })
})

router.get('/saved', requireDatabase, requireLogin, (req, res) => {
  User.findById(req.user.id).populate('savedProducts')
    .then(user => {
      // a product that was deleted from the catalog shows up as null, so skip it
      const results = user.savedProducts.filter(Boolean).map(formatProduct)
      res.json({ count: results.length, results: results })
    })
    .catch(err => handleDatabaseError(res, err))
})

router.post('/saved/:id', requireDatabase, requireLogin, requireValidId, (req, res) => {
  ProductShade.exists({ _id: req.params.id })
    .then(found => {
      if (!found) return sendError(res, 404, 'not-found', 'No product with that id.')
      // $addToSet only adds it if it isn't already there
      return User.updateOne({ _id: req.user.id }, { $addToSet: { savedProducts: req.params.id } })
        .then(() => res.json({ saved: true }))
    })
    .catch(err => handleDatabaseError(res, err))
})

router.delete('/saved/:id', requireDatabase, requireLogin, requireValidId, (req, res) => {
  User.updateOne({ _id: req.user.id }, { $pull: { savedProducts: req.params.id } })
    .then(() => res.json({ saved: false }))
    .catch(err => handleDatabaseError(res, err))
})

module.exports = router
