// user.js: the User model, one account that can log in and save products.
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }, // a scrambled hash, never the real password
  savedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ProductShade' }] // ids of the products they saved
}, { timestamps: true })

// scramble a password before saving it
userSchema.methods.generateHash = function (password) {
  return bcrypt.hashSync(password, 10)
}

// check a typed password against the saved hash
userSchema.methods.validPassword = function (password) {
  return bcrypt.compareSync(password, this.password)
}

module.exports = mongoose.model('User', userSchema)
