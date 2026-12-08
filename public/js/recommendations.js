// recommendations.js: on the Your looks page, gets the matches for your tone and shows them as cards.

// the tone number from the address, like recommendations.html?tone=6
const toneLevel = new URLSearchParams(window.location.search).get('tone')
let category = 'foundation'

const statusBox = document.querySelector('#status')
const statusTitle = document.querySelector('#status-title')
const statusText = document.querySelector('#status-text')
const cardList = document.querySelector('#card-list')
const cardTemplate = document.querySelector('#card-template')
const categoryButtons = document.querySelectorAll('#categories button')

// true if the tone is a number from 1 to 10
function isValidTone() {
  const number = Number(toneLevel)
  return Number.isInteger(number) && number >= 1 && number <= 10
}

// show a message (like "No matches yet") instead of cards
function showStatus(title, text) {
  statusTitle.textContent = title
  statusText.textContent = text
  statusBox.hidden = false
  cardList.innerHTML = ''
}

function showServerError() {
  showStatus('We could not reach the server', 'Check that the server is running, then refresh the page.')
}

// fill in the big square at the top with the tone you picked
function showChosenTone(tone) {
  const box = document.querySelector('#chosen-tone')
  box.style.backgroundColor = tone.hex
  box.style.color = tone.textColor

  document.querySelector('#chosen-name').textContent = tone.name
  document.querySelector('#chosen-number').textContent = String(tone.level).padStart(2, '0') // 6 -> "06"
  document.querySelector('#chosen-hex').textContent = tone.hex
}

// make one product card by copying the <template> in the HTML
function makeCard(product) {
  const card = cardTemplate.content.firstElementChild.cloneNode(true)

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
    const link = document.createElement('a')
    link.href = product.productUrl
    link.textContent = 'Product'
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    card.querySelector('.card-links').appendChild(link)
  }

  // the Save button
  const saveButton = card.querySelector('.card-save')
  showSaveState(saveButton, isSaved(product.id))

  saveButton.addEventListener('click', function () {
    // not logged in: go to the login page first
    if (!savedIds) {
      goToLogin()
      return
    }

    saveButton.disabled = true
    toggleSaved(product.id)
      .then(function (saved) {
        showSaveState(saveButton, saved)
        saveButton.disabled = false
      })
      .catch(function () {
        saveButton.textContent = 'Try again'
        saveButton.disabled = false
      })
  })

  return card
}

// put all the cards on the page
function showCards(products) {
  statusBox.hidden = true
  cardList.innerHTML = ''

  products.forEach(function (product) {
    cardList.appendChild(makeCard(product))
  })
}

// ask the server for the matches for this tone and category
function loadRecommendations() {
  const url = '/api/recommendations?skinTone=' + toneLevel + '&category=' + category
  let response // kept so we can check it worked in the next step

  fetch(url)
    .then(function (res) {
      response = res
      return res.json()
    })
    .then(function (data) {
      if (response.status === 503) {
        showStatus('', '') // no database connected: leave the box empty
      } else if (!response.ok) {
        showStatus('We could not load matches', data.message || 'Please try again.')
      } else if (data.count === 0) {
        showStatus('No matches yet', data.message)
      } else {
        showCards(data.results)
      }
    })
    .catch(showServerError)
}

// Foundation / Concealer / Blush buttons: the picked one turns black and its matches load
categoryButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    category = button.dataset.category

    categoryButtons.forEach(function (otherButton) {
      otherButton.classList.remove('picked')
    })
    button.classList.add('picked')

    if (isValidTone()) {
      loadRecommendations()
    }
  })
})

// this runs first when the page opens
if (!isValidTone()) {
  showStatus('Choose a tone first', 'Go back and pick one of the ten swatches to see your looks.')
} else {
  // 1. find out what this person already saved (so Save buttons start right)
  // 2. get the tone's color and name
  // 3. load the matches
  loadSavedIds()
    .then(function () {
      return fetch('/api/skin-tones')
    })
    .then(function (res) {
      return res.json()
    })
    .then(function (data) {
      showChosenTone(data.skinTones[Number(toneLevel) - 1])
      loadRecommendations()
    })
    .catch(showServerError)
}
