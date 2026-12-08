// photo.js: POST /api/analyze-photo sends a photo to OpenRouter (an AI service) and gets back the closest skin tone, 1 to 10.
const express = require('express')
const skinTones = require('../../config/skinTones')
const helpers = require('./helpers')
const { rateLimit } = require('express-rate-limit')
const photoLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  message: { error: 'photo-rate-limit', message: 'Too many photo attempts. Try again in a few minutes or pick a swatch.' }
})


const router = express.Router()

// the AI model that looks at the photo. To use a different one, put OPENROUTER_MODEL=model-name in .env
const MODEL = process.env.OPENROUTER_MODEL || 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free'

// the list of 10 shades we tell the AI about, like "1: Shade 01 (#f6ede4)"
const shadeList = skinTones.map(tone => tone.level + ': ' + tone.name + ' (' + tone.hex + ')').join('\n')

const question =
  'Look at the skin in this photo. Which of these 10 shades is the closest match to the person\'s skin tone?\n' +
  shadeList + '\n' +
  'Reply with only the number, from 1 to 10. For example: 6'

// one answer we send whenever the photo can't be read
function photoFailed(res) {
  return helpers.sendError(res, 502, 'photo-failed', 'We could not read your photo right now. Please try again, or pick a swatch.')
}

// POST /api/analyze-photo   body: { "image": "data:image/jpeg;base64,..." }
router.post('/analyze-photo', photoLimiter, (req, res) => {
  const image = (req.body || {}).image
  const key = process.env.OPENROUTER_API_KEY

  // 1. check the request
  if (!key) {
    return helpers.sendError(res, 503, 'setup-needed', 'The photo feature needs OPENROUTER_API_KEY in the .env file.')
  }
  if (typeof image !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(image)) {
    return helpers.sendError(res, 400, 'bad-image', 'Send a jpeg, png or webp photo as "image".')
  }

  // 2. ask OpenRouter. The photo goes in as an image_url (a data URL works too).
  let response // kept so we can check it worked in the next step

  fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4000, // plenty of room, since some models "think" before they answer
      temperature: 0,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: question },
            { type: 'image_url', image_url: { url: image } }
          ]
        }
      ]
    })
  })
    .then(openRouterResponse => {
      response = openRouterResponse
      return openRouterResponse.json()
    })
    .then(data => {
      if (!response.ok) {
        // log what OpenRouter said (never the photo or the key)
        console.log('OpenRouter said', response.status, data.error && data.error.message)
        return photoFailed(res)
      }

      // 3. the answer is a number in the AI's reply. Take the first number and check it's 1 to 10.
      const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content
      const found = String(reply || '').match(/\d+/)
      const level = helpers.parseLevel(found && found[0])

      if (!level) {
        console.log('Could not find a shade number in the reply:', reply)
        return photoFailed(res)
      }

      const tone = skinTones[level - 1]
      res.json({ skinTone: { level: tone.level, name: tone.name, hex: tone.hex } })
    })
    .catch(err => {
      console.log('Photo request failed:', err.message)
      photoFailed(res)
    })
})

module.exports = router
