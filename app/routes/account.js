// account.js: the /api routes for signing up, logging in and out, and saving products to your account.
//   GET    /api/me            who's logged in (or null)
//   POST   /api/signup        make an account and log in
//   POST   /api/login         log in
//   POST   /api/logout        log out
//   GET    /api/saved         your saved products
//   POST   /api/saved/:id     save a product
//   DELETE /api/saved/:id     un-save a product
const express = require('express')
const mongoose = require('mongoose')
const passport = require('passport')
const User = require('../models/user')
const ProductShade = require('../models/productShade')
const helpers = require('./helpers')

const router = express.Router()

// only send the email to the page, never the password hash
function publicUser(user) {
  if (!user) {
    return null
  }
  return { email: user.email }
}

// ---------- checks that run before a route ----------

function requireDatabase(req, res, next) {
  if (!helpers.databaseReady()) {
    return helpers.setupNeeded(res)
  }
  next()
}

function requireLogin(req, res, next) {
  if (!req.user) {
    return helpers.sendError(res, 401, 'login-needed', 'Log in to save products.')
  }
  next()
}

function requireValidId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return helpers.sendError(res, 400, 'bad-id', 'That is not a valid product id.')
  }
  next()
}

// signup and login work the same way: passport checks the form, then req.login() logs them in.
// strategy is 'local-signup' or 'local-login' (see config/passport.js)
function logInWith(strategy) {
  return function (req, res, next) {
    const body = req.body || {}
    if (typeof body.email !== 'string' || typeof body.password !== 'string') {
      return helpers.sendError(res, 400, 'missing-fields', 'Please enter an email and a password.')
    }

    passport.authenticate(strategy, (err, user, info) => {
      if (err) {
        return next(err)
      }
      // wrong password, email taken, etc.
      if (!user) {
        let status = 401
        if (strategy === 'local-signup') {
          status = 400
        }
        return helpers.sendError(res, status, 'login-failed', info.message)
      }
      req.login(user, err => {
        if (err) {
          return next(err)
        }
        res.json({ user: publicUser(user) })
      })
    })(req, res, next)
  }
}

// ---------- the routes ----------

router.get('/me', (req, res) => {
  res.json({ user: publicUser(req.user) })
})

router.post('/signup', requireDatabase, logInWith('local-signup'))
router.post('/login', requireDatabase, logInWith('local-login'))

router.post('/logout', (req, res, next) => {
  req.logout(err => {
    if (err) {
      return next(err)
    }
    res.json({ user: null })
  })
})

// your saved products
router.get('/saved', requireDatabase, requireLogin, (req, res) => {
  User.findById(req.user.id)
    .populate('savedProducts') // swap the saved ids for the full products
    .then(user => {
      // skip any product that was deleted from the catalog (it comes back as null)
      const products = user.savedProducts.filter(product => product !== null)
      const results = products.map(helpers.formatProduct)
      res.json({ count: results.length, results: results })
    })
    .catch(err => helpers.handleDatabaseError(res, err))
})

// save a product
router.post('/saved/:id', requireDatabase, requireLogin, requireValidId, (req, res) => {
  ProductShade.exists({ _id: req.params.id })
    .then(found => {
      if (!found) {
        return helpers.sendError(res, 404, 'not-found', 'No product with that id.')
      }
      // $addToSet only adds it if it isn't already saved
      return User.updateOne({ _id: req.user.id }, { $addToSet: { savedProducts: req.params.id } })
        .then(() => res.json({ saved: true }))
    })
    .catch(err => helpers.handleDatabaseError(res, err))
})

// un-save a product
router.delete('/saved/:id', requireDatabase, requireLogin, requireValidId, (req, res) => {
  // $pull takes it out of the list
  User.updateOne({ _id: req.user.id }, { $pull: { savedProducts: req.params.id } })
    .then(() => res.json({ saved: false }))
    .catch(err => helpers.handleDatabaseError(res, err))
})

module.exports = router
