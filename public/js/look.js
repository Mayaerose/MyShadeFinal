// look.js: on the look page, shows your shade and one random product for each category.

// the tone number from the address, like look.html?tone=6
var toneLevel = new URLSearchParams(window.location.search).get('tone')

var statusBox = document.querySelector('#status')
var cardList = document.querySelector('#card-list')
var cardTemplate = document.querySelector('#card-template')

// true if the tone is a number from 1 to 10
function isValidTone() {
  var number = Number(toneLevel)
  return Number.isInteger(number) && number >= 1 && number <= 10
}

// show a message instead of cards
function showStatus(title, text) {
  document.querySelector('#status-title').textContent = title
  document.querySelector('#status-text').textContent = text
  statusBox.hidden = false
  cardList.innerHTML = ''
}

function showServerError() {
  showStatus('We could not reach the server', 'Check that the server is running, then refresh the page.')
}

// fill in the big square at the top with your shade
function showShade(tone) {
  var box = document.querySelector('#chosen-tone')
  box.style.backgroundColor = tone.hex
  box.style.color = tone.textColor

  document.querySelector('#chosen-name').textContent = tone.name
  document.querySelector('#chosen-number').textContent = String(tone.level).padStart(2, '0') // 6 -> "06"
  document.querySelector('#chosen-hex').textContent = tone.hex
}

// make one card by copying the <template> in the HTML
function makeCard(look) {
  var card = cardTemplate.content.firstElementChild.cloneNode(true)
  card.querySelector('.card-category').textContent = look.label

  var product = look.product

  // no product for this category and shade yet
  if (!product) {
    card.querySelector('.card-product').textContent = 'No match yet'
    return card
  }

  // textContent (not innerHTML) so the data is always shown as plain text
  card.querySelector('.card-brand').textContent = product.brand
  card.querySelector('.card-product').textContent = product.productName
  card.querySelector('.card-shade').textContent = product.shadeName
  card.querySelector('.card-match').textContent = 'Our match: ' + product.toneMatch.confidence + ' confidence'

  // the brand's own words for the shade, like "Medium / Warm" (most products don't have this yet)
  if (product.brandDepthLabel && product.brandUndertone) {
    card.querySelector('.card-wording').textContent = 'Brand wording: ' + product.brandDepthLabel + ' / ' + product.brandUndertone
  } else if (product.brandDepthLabel || product.brandUndertone) {
    card.querySelector('.card-wording').textContent = 'Brand wording: ' + (product.brandDepthLabel || product.brandUndertone)
  }

  // the Product link opens the brand's website in a new tab
  if (product.productUrl) {
    var link = document.createElement('a')
    link.href = product.productUrl
    link.textContent = 'Product'
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    card.querySelector('.card-links').appendChild(link)
  }

  return card
}

// this runs first when the page opens
if (!isValidTone()) {
  showStatus('Choose a tone first', 'Go back and upload a photo or pick one of the ten swatches.')
} else {
  // the "see more matches" button goes to the full list for this shade
  document.querySelector('#more-link').href = 'recommendations.html?tone=' + toneLevel

  var response // kept so we can check it worked in the next step

  fetch('/api/look?skinTone=' + toneLevel)
    .then(function (res) {
      response = res
      return res.json()
    })
    .then(function (data) {
      if (!response.ok) {
        showStatus('We could not load your looks', data.message || 'Please try again.')
        return
      }

      showShade(data.skinTone)
      data.looks.forEach(function (look) {
        cardList.appendChild(makeCard(look))
      })
    })
    .catch(showServerError)
}
