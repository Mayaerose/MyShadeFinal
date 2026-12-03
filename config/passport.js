// How logging in works (same idea as myShade): passport checks the email and password,
// then remembers the user's id in the session cookie.
const LocalStrategy = require('passport-local').Strategy
const User = require('../app/models/user')

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8

module.exports = function (passport) {
  passport.serializeUser((user, done) => done(null, user.id))

  passport.deserializeUser((id, done) => {
    User.findById(id)
      .then(user => done(null, user || false)) // false = that account no longer exists, so log them out
      .catch(done)
  })

  // SIGNUP: make a new account
  passport.use('local-signup', new LocalStrategy({ usernameField: 'email', passwordField: 'password' }, (email, password, done) => {
    email = email.toLowerCase().trim()
    if (!EMAIL.test(email)) return done(null, false, { message: 'Please enter a valid email.' })
    if (password.length < MIN_PASSWORD) return done(null, false, { message: 'Password must be at least ' + MIN_PASSWORD + ' characters.' })

    User.findOne({ email: email })
      .then(existing => {
        if (existing) return done(null, false, { message: 'That email already has an account. Try logging in.' })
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
        // the same message either way, so nobody can find out which emails have accounts
        if (!user || !user.validPassword(password)) return done(null, false, { message: 'Email or password is not right.' })
        done(null, user)
      })
      .catch(done)
  }))
}
