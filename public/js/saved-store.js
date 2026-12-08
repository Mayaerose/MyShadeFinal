// saved-store.js: shared Save-button helpers that talk to the /api/saved routes for the logged-in user.

// null = not logged in. Otherwise a list of the ids of the products this person saved.
let savedIds = null

// ask the server who's logged in and what they saved. Logged out = savedIds stays null.
function loadSavedIds() {
  return fetch('/api/me')
    .then(function (res) {
      return res.json()
    })
    .then(function (data) {
      if (!data.user) {
        return null // not logged in, nothing to load
      }
      return fetch('/api/saved')
        .then(function (res) {
          return res.json()
        })
        .then(function (savedData) {
          return savedData.results.map(function (product) {
            return product.id
          })
        })
    })
    .catch(function () {
      return null // server problem: act like we're logged out
    })
    .then(function (ids) {
      savedIds = ids
    })
}

// true if this product is saved
function isSaved(id) {
  if (!savedIds) {
    return false
  }
  return savedIds.includes(id)
}

// go to the login page, and come back to this page after logging in
function goToLogin() {
  const thisPage = location.pathname + location.search
  location.href = 'login.html?next=' + encodeURIComponent(thisPage)
}

// save the product, or un-save it if it's already saved. Gives back true if it's now saved.
function toggleSaved(id) {
  const wasSaved = isSaved(id)
  let method = 'POST' // POST = save
  if (wasSaved) {
    method = 'DELETE' // DELETE = un-save
  }

  return fetch('/api/saved/' + id, { method: method })
    .then(function (res) {
      // logged out since the page opened
      if (res.status === 401) {
        goToLogin()
        return wasSaved
      }
      if (!res.ok) {
        throw new Error('save failed')
      }

      // update our list to match
      if (wasSaved) {
        savedIds = savedIds.filter(function (savedId) {
          return savedId !== id
        })
      } else {
        savedIds.push(id)
      }
      return !wasSaved
    })
}

// make a Save button look saved (black, "Saved ✓") or not saved (white, "Save")
function showSaveState(button, saved) {
  if (saved) {
    button.classList.add('picked')
    button.textContent = 'Saved ✓'
  } else {
    button.classList.remove('picked')
    button.textContent = 'Save'
  }
}
