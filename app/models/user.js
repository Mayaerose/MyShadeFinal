// One person who can log in. The password is stored as a bcrypt HASH, never the real password.
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }, // the hash
  savedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ProductShade' }] // what they pressed Save on
}, { timestamps: true })

userSchema.methods.generateHash = function (password) {
  return bcrypt.hashSync(password, 10)
}

userSchema.methods.validPassword = function (password) {
  return bcrypt.compareSync(password, this.password)
}

module.exports = mongoose.model('User', userSchema)
