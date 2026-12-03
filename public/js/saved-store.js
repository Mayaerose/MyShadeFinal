// Saved products: kept in the logged-in user's account (the /api/saved routes).
// Used by the "Your looks" page (Save buttons) and the "Saved" page.

var savedIds = null // null = not logged in. Otherwise a Set of the saved product ids.

// ask the server what this user has saved. Always finishes (never fails): logged out -> null.
function loadSavedIds () {
  return fetch('/api/me')
    .then(function (res) { return res.json() })
    .then(function (me) {
      if (!me.user) return null // not logged in, so there is nothing to load
      return fetch('/api/saved')
        .then(function (res) { return res.json() })
        .then(function (data) {
          return new Set(data.results.map(function (item) { return item.id }))
        })
    })
    .catch(function () { return null })
    .then(function (ids) {
      savedIds = ids
      return ids
    })
}

function isSaved (id) {
  return Boolean(savedIds) && savedIds.has(id)
}

// send someone to log in, then bring them back to this page
function goToLogin () {
  location.href = 'login.html?next=' + encodeURIComponent(location.pathname + location.search)
}

// save it if it isn't saved, remove it if it is. Gives back true when it ends up saved.
function toggleSaved (id) {
  var wasSaved = isSaved(id)
  return fetch('/api/saved/' + encodeURIComponent(id), { method: wasSaved ? 'DELETE' : 'POST' })
    .then(function (res) {
      if (res.status === 401) {
        goToLogin()
        return wasSaved
      }
      if (!res.ok) throw new Error('save failed')
      if (wasSaved) savedIds.delete(id)
      else savedIds.add(id)
      return !wasSaved
    })
}

// show a Save button as saved (black) or not saved
function showSaveState (button, saved) {
  button.setAttribute('aria-pressed', saved ? 'true' : 'false')
  button.textContent = saved ? 'Saved ✓' : 'Save'
}
