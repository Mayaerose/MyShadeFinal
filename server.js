// starts the Express server, connects to MongoDB, and sets up logins and the routes.
require('dotenv').config() // reads MONGODB_URI, SESSION_SECRET and ADMIN_API_KEY from the .env file
const crypto = require('crypto')
const express = require('express')
const mongoose = require('mongoose')
const session = require('express-session')
const passport = require('passport')
const { MongoStore } = require('connect-mongo')

const app = express()
const PORT = process.env.PORT || 4000

// the secret that protects the login
let sessionSecret = process.env.SESSION_SECRET
if (!sessionSecret) {
  sessionSecret = crypto.randomBytes(32).toString('hex')
  console.log('No SESSION_SECRET in .env, so logins will reset when the server restarts.')
}

// connects to the passport 
require('./config/passport')(passport)

app.set('trust proxy', 1)
app.use(express.json()) 
app.use(express.static('public')) 
app.use('/docs', express.static('docs')) 

// keeps track of who is logged in (Mongo) 
let sessionStore
if (process.env.MONGODB_URI) {
  sessionStore = MongoStore.create({ mongoUrl: process.env.MONGODB_URI })
}

app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  store: sessionStore,
  cookie: {
    httpOnly: true, 
    sameSite: 'lax', 
    secure: 'auto', 
    maxAge: 1000 * 60 * 60 * 24 * 14 
  }
}))
app.use(passport.initialize())
app.use(passport.session())

// all the api routes 
app.use('/api', require('./app/routes/api'))

// catches errors from any route
app.use((err, req, res, next) => {
  
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'bad-json', message: 'The request body is not valid JSON.' })
  }
  console.log(err)
  res.status(500).json({ error: 'server-error', message: 'Something went wrong on the server.' })
})

// connect to MongoDB
if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.log('Could not connect to MongoDB:', err.message))
} else {
  console.log('No MONGODB_URI in .env yet. Recommendations will say "setup needed" until you add it.')
}

app.listen(PORT, () => console.log('Full-Look Makeup Matcher is running on http://localhost:' + PORT))
