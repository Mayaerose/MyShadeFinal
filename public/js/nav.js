// Adds "Log in" or "Log out" to the top menu on every page, depending on who is logged in.

var accountBox = document.querySelector('#account-links')

function showLoggedOut () {
  var link = document.createElement('a')
  // on the login and signup pages, keep the page they were heading back to
  var onAuthPage = /\/(login|signup)\.html$/.test(location.pathname)
  link.href = onAuthPage ? 'login.html' + location.search : 'login.html?next=' + encodeURIComponent(location.pathname + location.search)
  link.textContent = 'Log in'
  accountBox.replaceChildren(link)
}

function showLoggedIn (user) {
  var email = document.createElement('span')
  email.className = 'small account-email'
  email.textContent = user.email

  var logout = document.createElement('button')
  logout.type = 'button'
  logout.className = 'link-btn'
  logout.textContent = 'Log out'
  logout.addEventListener('click', function () {
    fetch('/api/logout', { method: 'POST' })
      .then(function () { location.href = 'index.html' })
      .catch(function () { location.href = 'index.html' })
  })
  accountBox.replaceChildren(email, logout)
}

fetch('/api/me')
  .then(function (res) { return res.json() })
  .then(function (data) {
    if (data.user) showLoggedIn(data.user)
    else showLoggedOut()
  })
  .catch(showLoggedOut)
