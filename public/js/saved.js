// js for saved stuff 

const savedList = document.querySelector('#saved-list')
const savedEmpty = document.querySelector('#saved-empty')
const savedLogin = document.querySelector('#saved-login')
const savedTemplate = document.querySelector('#saved-template')

// make one saved-product card by copying the <template> in the HTML
function makeSavedCard(product) {
  const card = savedTemplate.content.firstElementChild.cloneNode(true)
  card.querySelector('.card-brand').textContent = product.brand
  card.querySelector('.card-product').textContent = product.productName
  card.querySelector('.card-shade').textContent = product.shadeName
  card.querySelector('.card-category').textContent = product.category

  // the  link opens the brand's website in a new tab
  if (product.productUrl) {
    const link = document.createElement('a')
    link.href = product.productUrl
    link.textContent = 'Product'
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    card.querySelector('.card-links').appendChild(link)
  }

  // the remove button un-saves it and takes the card away
  const removeButton = card.querySelector('.card-save')

  removeButton.addEventListener('click', function () {
    removeButton.disabled = true

    fetch('/api/saved/' + product.id, { method: 'DELETE' })
      .then(function (res) {
        if (!res.ok) {
          throw new Error('remove failed')
        }
        card.remove()
        // that was the last one: show "Nothing saved yet"
        if (savedList.children.length === 0) {
          savedEmpty.hidden = false
        }
      })
      .catch(function () {
        removeButton.disabled = false
        removeButton.textContent = 'Try again'
      })
  })

  return card
}

// show "We could not load..." if proplem with server
function showLoadError() {
  savedEmpty.querySelector('h2').textContent = 'We could not load your saved products'
  savedEmpty.querySelector('p').textContent = 'Check that the server is running, then refresh the page.'
  savedEmpty.hidden = false
}

// checks who logged in and loads the prodcuts they have saved 
fetch('/api/me')
  .then(function (res) {
    return res.json()
  })
  .then(function (data) {
    // not logged in: show the "Log in to see your saved products" box
    if (!data.user) {
      savedLogin.hidden = false
      return
    }

    return fetch('/api/saved')
      .then(function (res) {
        if (!res.ok) {
          throw new Error('load failed')
        }
        return res.json()
      })
      .then(function (savedData) {
        savedData.results.forEach(function (product) {
          savedList.appendChild(makeSavedCard(product))
        })
        if (savedData.results.length === 0) {
          savedEmpty.hidden = false
        }
      })
  })
  .catch(showLoadError)
