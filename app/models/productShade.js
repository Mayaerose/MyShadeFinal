// productShade.js: the ProductShade model, one shade of one makeup product and which skin tones it matches.
const mongoose = require('mongoose')
const categories = require('../../config/categories')

// turn an empty string into "no value"
function emptyToUndefined(value) {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined
  }
  return value
}

// rules for a web link: only http:// or https:// links, so a "javascript:" link can't get onto the page
const webLink = {
  type: String,
  trim: true,
  set: emptyToUndefined,
  validate: {
    validator: value => !value || /^https?:\/\//i.test(value),
    message: 'Links must start with http:// or https://'
  }
}

// one skin tone match: which tone (1 to 10), how sure we are, and why
const toneMatchSchema = new mongoose.Schema({
  level: {
    type: Number,
    required: [true, 'Each match needs a skin tone level.'],
    min: [1, 'Skin tone level must be from 1 to 10.'],
    max: [10, 'Skin tone level must be from 1 to 10.'],
    validate: { validator: Number.isInteger, message: 'Skin tone level must be a whole number.' }
  },
  confidence: {
    type: String,
    required: [true, 'Each match needs a confidence.'],
    enum: { values: ['high', 'medium', 'low'], message: 'Confidence must be high, medium, or low.' }
  },
  basis: {
    type: String,
    required: [true, 'Each match needs a short basis (why this level).'],
    trim: true
  }
}, { _id: false })

const categoryIds = categories.map(category => category.id)

// one product shade
const productShadeSchema = new mongoose.Schema({
  brandName: { type: String, required: [true, 'Brand name is required.'], trim: true },
  productName: { type: String, required: [true, 'Product name is required.'], trim: true },
  category: {
    type: String,
    required: [true, 'Category is required.'],
    enum: { values: categoryIds, message: 'Category must be one of: ' + categoryIds.join(', ') + '.' }
  },
  shadeName: { type: String, required: [true, 'Shade name is required.'], trim: true }, // written the way the brand writes it
  shadeColor: { // only when a source gives the color
    type: String,
    trim: true,
    set: emptyToUndefined,
    validate: { validator: value => !value || /^#[0-9a-f]{6}$/i.test(value), message: 'Shade color must look like #a07e56.' }
  },
  brandDepthLabel: { type: String, trim: true }, // the brand's word for how light or deep, like "Medium"
  brandUndertone: { type: String, trim: true }, // the brand's word for undertone, like "Warm"
  toneMatches: {
    type: [toneMatchSchema],
    validate: { validator: list => list.length >= 1, message: 'Add at least one skin tone match.' }
  },
  productUrl: webLink,
  sourceUrl: webLink, // where the shade info was checked
  sourceCoverage: { type: String, trim: true },
  reviewStatus: { type: String, enum: ['needs-review', 'approved', 'inactive'], default: 'needs-review' },
  checkedAt: Date
}, { timestamps: true })

// the same brand + product + shade can only be saved once
productShadeSchema.index({ brandName: 1, productName: 1, shadeName: 1 }, { unique: true })
// makes the recommendations search fast
productShadeSchema.index({ category: 1, reviewStatus: 1, 'toneMatches.level': 1 })

module.exports = mongoose.model('ProductShade', productShadeSchema)
