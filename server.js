// server.js: the Express server for the Full-Look Makeup Matcher
require('dotenv').config() // loads MONGODB_URI, SESSION_SECRET (and ADMIN_API_KEY) from the .env file
const crypto = require('crypto')
const express = require('express')
const mongoose = require('mongoose')
const session = require('express-session')
const passport = require('passport')
const { MongoStore } = require('connect-mongo')
const app = express()
const PORT = process.env.PORT || 4000

// the secret that signs the login cookie. Without one in .env, make a random one,
// which works but logs everyone out whenever the server restarts.
let sessionSecret = process.env.SESSION_SECRET
if (!sessionSecret) {
  sessionSecret = crypto.randomBytes(32).toString('hex')
  console.log('No SESSION_SECRET in .env, so logins will reset when the server restarts.')
}

require('./config/passport')(passport)

app.set('trust proxy', 1) // Render sits in front of the app, so this lets secure cookies work there
app.use(express.json()) // lets routes read JSON sent in a request body
app.use(express.static('public')) // the pages: index.html, recommendations.html, css, js
app.use('/docs', express.static('docs')) // wireframe, style guide, API notes

app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false, // no cookie until someone logs in
  store: process.env.MONGODB_URI ? MongoStore.create({ mongoUrl: process.env.MONGODB_URI }) : undefined, // logins survive a restart
  cookie: {
    httpOnly: true, // page scripts can't read the cookie
    sameSite: 'lax', // helps block requests sent from other websites
    secure: 'auto', // https-only cookie when the site is on https (like Render)
    maxAge: 1000 * 60 * 60 * 24 * 14 // stay logged in for 2 weeks
  }
}))
app.use(passport.initialize())
app.use(passport.session())

app.use('/api', require('./app/routes/api'))

// bad JSON in a request body -> a clear JSON answer instead of an error page
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'bad-json', message: 'The request body is not valid JSON.' })
  }
  console.log(err)
  res.status(500).json({ error: 'server-error', message: 'Something went wrong on the server.' })
})

// the server starts even without a database, so the pages and /api/skin-tones still work
if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.log('Could not connect to MongoDB:', err.message))
} else {
  console.log('No MONGODB_URI in .env yet. Recommendations will say "setup needed" until you add it.')
}

app.listen(PORT, () => console.log('Full-Look Makeup Matcher is running on http://localhost:' + PORT))
