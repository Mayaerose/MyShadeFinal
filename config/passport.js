// passport.js: how logging in works (same idea as myShade): checks the email and password, then remembers who's logged in.
const LocalStrategy = require('passport-local').Strategy
const User = require('../app/models/user')

// a simple email check: something@something.something
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8

module.exports = function (passport) {
  // after logging in, only the user's id is kept in the login cookie
  passport.serializeUser((user, done) => done(null, user.id))

  // on each request, use that id to look the user up again
  passport.deserializeUser((id, done) => {
    User.findById(id)
      .then(user => done(null, user || false)) // false = account was deleted, so log them out
      .catch(done)
  })

  // SIGNUP: make a new account
  passport.use('local-signup', new LocalStrategy({ usernameField: 'email', passwordField: 'password' }, (email, password, done) => {
    email = email.toLowerCase().trim()

    if (!EMAIL.test(email)) {
      return done(null, false, { message: 'Please enter a valid email.' })
    }
    if (password.length < MIN_PASSWORD) {
      return done(null, false, { message: 'Password must be at least ' + MIN_PASSWORD + ' characters.' })
    }

    User.findOne({ email: email })
      .then(existing => {
        if (existing) {
          return done(null, false, { message: 'That email already has an account. Try logging in.' })
        }
        const user = new User({ email: email })
        user.password = user.generateHash(password)
        return user.save().then(saved => done(null, saved))
      })
      .catch(done)
  }))

  // LOGIN: check an existing account
  passport.use('local-login', new LocalStrategy({ usernameField: 'email', passwordField: 'password' }, (email, password, done) => {
    User.findOne({ email: email.toLowerCase().trim() })
      .then(user => {
        // same message for a wrong email or a wrong password, so nobody can guess which emails have accounts
        if (!user || !user.validPassword(password)) {
          return done(null, false, { message: 'Email or password is not right.' })
        }
        done(null, user)
      })
      .catch(done)
  }))
}
