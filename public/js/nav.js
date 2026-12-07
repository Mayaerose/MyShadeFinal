// nav.js: on every page, puts "Log in" or "your email + Log out" in the top menu.

const accountSpot = document.querySelector('#account-links')

// logged out: show a "Log in" link that brings you back to this page afterward
function showLoggedOut() {
  const loginLink = document.createElement('a')
  loginLink.textContent = 'Log in'

  const onLoginOrSignup = location.pathname.endsWith('/login.html') || location.pathname.endsWith('/signup.html')
  if (onLoginOrSignup) {
    loginLink.href = 'login.html' + location.search // keep the same "come back to" page
  } else {
    loginLink.href = 'login.html?next=' + encodeURIComponent(location.pathname + location.search)
  }

  accountSpot.innerHTML = ''
  accountSpot.appendChild(loginLink)
}

// logged in: show their email and a "Log out" button
function showLoggedIn(user) {
  const email = document.createElement('span')
  email.className = 'small account-email'
  email.textContent = user.email

  const logoutButton = document.createElement('button')
  logoutButton.type = 'button'
  logoutButton.className = 'link-btn'
  logoutButton.textContent = 'Log out'
  logoutButton.addEventListener('click', function () {
    fetch('/api/logout', { method: 'POST' })
      .then(function () {
        location.href = 'index.html'
      })
      .catch(function () {
        location.href = 'index.html'
      })
  })

  accountSpot.innerHTML = ''
  accountSpot.appendChild(email)
  accountSpot.appendChild(logoutButton)
}

// ask the server who's logged in
fetch('/api/me')
  .then(function (res) {
    return res.json()
  })
  .then(function (data) {
    if (data.user) {
      showLoggedIn(data.user)
    } else {
      showLoggedOut()
    }
  })
  .catch(showLoggedOut)
