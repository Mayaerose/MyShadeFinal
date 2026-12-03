// Saved page: shows the logged-in user's saved products, with a Remove button on each.

var savedList = document.querySelector('#saved-list')
var savedEmpty = document.querySelector('#saved-empty')
var savedLogin = document.querySelector('#saved-login')
var savedTemplate = document.querySelector('#saved-template')

function makeSavedCard (item) {
  var card = savedTemplate.content.firstElementChild.cloneNode(true)
  card.querySelector('.card-brand').textContent = item.brand
  card.querySelector('.card-product').textContent = item.productName
  card.querySelector('.card-shade').textContent = item.shadeName
  card.querySelector('.card-category').textContent = item.category

  if (item.productUrl) {
    var link = document.createElement('a')
    link.href = item.productUrl
    link.textContent = 'Product'
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    card.querySelector('.card-links').appendChild(link)
  }

  var removeButton = card.querySelector('.card-save')
  removeButton.setAttribute('aria-label', 'Remove ' + item.brand + ' ' + item.shadeName)
  removeButton.addEventListener('click', function () {
    removeButton.disabled = true
    fetch('/api/saved/' + encodeURIComponent(item.id), { method: 'DELETE' })
      .then(function (res) {
        if (!res.ok) throw new Error('remove failed')
        card.remove()
        savedEmpty.hidden = savedList.children.length > 0
      })
      .catch(function () {
        removeButton.disabled = false
        removeButton.textContent = 'Try again'
      })
  })
  return card
}

var response
fetch('/api/me')
  .then(function (res) { return res.json() })
  .then(function (me) {
    if (!me.user) return null // not logged in
    return fetch('/api/saved').then(function (res) {
      response = res
      return res.json()
    })
  })
  .then(function (data) {
    if (!data) {
      savedLogin.hidden = false // not logged in: show the "Log in" message
      return
    }
    if (!response.ok) throw new Error('load failed')
    data.results.forEach(function (item) {
      savedList.appendChild(makeSavedCard(item))
    })
    savedEmpty.hidden = data.results.length > 0
  })
  .catch(function () {
    savedEmpty.querySelector('h2').textContent = 'We could not load your saved products'
    savedEmpty.querySelector('p').textContent = 'Check that the server is running, then refresh the page.'
    savedEmpty.hidden = false
  })
