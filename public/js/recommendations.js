// Recommendations page: reads ?tone=N, asks the API for matches, and shows them as cards.
// Uses fetch().then().catch() only.

var toneLevel = new URLSearchParams(window.location.search).get('tone')
var category = 'foundation'

var resultsSection = document.querySelector('#results')
var statusBox = document.querySelector('#status')
var statusTitle = document.querySelector('#status-title')
var statusText = document.querySelector('#status-text')
var cardList = document.querySelector('#card-list')
var cardTemplate = document.querySelector('#card-template')
var coverage = document.querySelector('#coverage') // commented out in the HTML for now, so this is null
var unreviewedBox = document.querySelector('#include-unreviewed') // commented out in the HTML for now, so this is null

// is the tone in the address a number from 1 to 10?
function isValidTone () {
  return /^([1-9]|10)$/.test(toneLevel)
}

// show a message in the status box (loading, empty, error) instead of cards
function showStatus (title, text) {
  statusTitle.textContent = title
  statusText.textContent = text
  statusBox.hidden = false
  if (coverage) coverage.hidden = true
  cardList.replaceChildren() // removes any old cards
  resultsSection.setAttribute('aria-busy', 'false') // tells screen readers we're done
}

function showServerError () {
  showStatus('We could not reach the server', 'Check that the server is running, then refresh the page.')
}

// the colored box at the top that shows which tone was picked
function showChosenTone (tone) {
  var box = document.querySelector('#chosen-chip')
  box.style.setProperty('--tone', tone.hex)
  box.style.setProperty('--ink', tone.textColor)
  box.setAttribute('aria-label', 'Color of ' + tone.name)
  document.querySelector('#chosen-name').textContent = tone.name
  document.querySelector('#chosen-number').textContent = String(tone.level).padStart(2, '0')
  document.querySelector('#chosen-hex').textContent = tone.hex
}

// add a link to a card (only if there is a url)
function addLink (box, url, text) {
  if (!url) return
  var link = document.createElement('a')
  link.href = url
  link.textContent = text
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  box.appendChild(link)
}

// make one card from the template. textContent is used so nothing from the data can act like HTML.
function makeCard (item, verified) {
  var card = cardTemplate.content.firstElementChild.cloneNode(true)

  function write (selector, text) {
    card.querySelector(selector).textContent = text
  }

  write('.card-brand', item.brand)
  write('.card-product', item.productName)
  write('.card-shade', item.shadeName)

  // join the brand's own words, skipping any that are missing
  var wording = [item.brandDepthLabel, item.brandUndertone].filter(Boolean).join(' / ')
  if (wording) write('.card-wording', 'Brand wording: ' + wording)
  if (item.toneMatch) write('.card-match', 'Our match: ' + item.toneMatch.confidence + ' confidence')

  // the color swatch is commented out in the HTML for now, so only fill it in if it's there
  var swatch = card.querySelector('.card-swatch')
  if (swatch && item.shadeColor) {
    swatch.style.setProperty('--shade', item.shadeColor)
    write('.card-swatch-label', item.shadeColor)
  } else if (swatch) {
    write('.card-swatch-label', 'Color not sourced')
  }

  // the "Curated pick" badge is commented out in the HTML for now, so only fill it in if it's there
  var badge = card.querySelector('.card-status')
  if (badge) {
    badge.textContent = verified ? 'Curated pick' : 'Unreviewed proposal'
    if (!verified) badge.classList.add('badge-unverified')
  }

  var links = card.querySelector('.card-links')
  addLink(links, item.productUrl, 'Product')
  // addLink(links, item.sourceUrl, 'Source') // hidden for now: it's the same link as Product

  // the Save button: saves this product to the user's account (logged out -> go log in)
  var saveButton = card.querySelector('.card-save')
  saveButton.setAttribute('aria-label', 'Save ' + item.brand + ' ' + item.shadeName)
  showSaveState(saveButton, isSaved(item.id))
  saveButton.addEventListener('click', function () {
    if (!savedIds) return goToLogin()
    saveButton.disabled = true
    toggleSaved(item.id)
      .then(function (saved) { showSaveState(saveButton, saved) })
      .catch(function () { saveButton.textContent = 'Try again' })
      .then(function () { saveButton.disabled = false })
  })
  return card
}

// put the cards and the brand count on the page
function showCards (data) {
  statusBox.hidden = true
  cardList.replaceChildren()
  data.results.forEach(function (item) {
    cardList.appendChild(makeCard(item, data.verified))
  })

  // the brand count line is hidden for now, so only fill it in if it's on the page
  if (coverage) {
    var goal = 'Goal: ' + data.brandGoal.min + ' to ' + data.brandGoal.max + ' brands per tone'
    if (!data.brandGoal.met) goal += ' (not reached yet)'
    document.querySelector('#brand-count').textContent = data.brandCount
    document.querySelector('#goal-text').textContent = goal
    coverage.hidden = false
  }
  resultsSection.setAttribute('aria-busy', 'false')
}

// ask the API for the matches
function loadRecommendations () {
  showStatus('Loading', 'Finding matches for your tone.')
  resultsSection.setAttribute('aria-busy', 'true')

  var url = '/api/recommendations?skinTone=' + toneLevel + '&category=' + category
  if (unreviewedBox && unreviewedBox.checked) url += '&status=needs-review'

  var response // saved so the second .then can check if the request worked

  fetch(url)
    .then(function (res) {
      response = res
      return res.json()
    })
    .then(function (data) {
      if (response.status === 503) return showStatus('', '') // database not connected: keep the box empty
      if (!response.ok) return showStatus('We could not load matches', data.message || 'Please try again.')
      if (data.count === 0) return showStatus('No matches yet', data.message)
      showCards(data)
    })
    .catch(showServerError)
}

// first thing that runs: show the chosen tone, find out what's saved, then load matches
function start () {
  if (!isValidTone()) {
    return showStatus('Choose a tone first', 'Go back and pick one of the ten swatches to see your looks.')
  }
  var tones = fetch('/api/skin-tones').then(function (res) { return res.json() })
  Promise.all([tones, loadSavedIds()]) // wait for both, so Save buttons start in the right state
    .then(function (answers) {
      showChosenTone(answers[0].skinTones[Number(toneLevel) - 1])
      loadRecommendations()
    })
    .catch(showServerError)
}

if (unreviewedBox) {
  unreviewedBox.addEventListener('change', function () {
    if (isValidTone()) loadRecommendations()
  })
}

// the Foundation / Concealer / Blush buttons: switch category and load its matches
var categoryButtons = document.querySelectorAll('#categories button:not(:disabled)')
categoryButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    category = button.dataset.category
    categoryButtons.forEach(function (other) {
      other.setAttribute('aria-pressed', other === button ? 'true' : 'false') // black = picked
    })
    if (isValidTone()) loadRecommendations()
  })
})

start()
