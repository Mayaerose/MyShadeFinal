// login.js: on the Log in and Sign up pages, sends the form to the server and goes back where you came from.

const authForm = document.querySelector('#auth-form')
const authError = document.querySelector('#auth-error')

// the form says which page this is: data-action="login" or data-action="signup"
const action = authForm.dataset.action

// where to go after logging in (the ?next= part of the address). Only pages on this site are allowed.
function pageToGoBackTo() {
  const next = new URLSearchParams(location.search).get('next')
  const isOurPage = next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')
  if (isOurPage) {
    return next
  }
  return 'saved.html'
}

// show a problem in the box above the button, like "Email or password is not right."
function showError(message) {
  authError.textContent = message
  authError.hidden = false
}

// keep the ?next= part when switching between Log in and Sign up
document.querySelectorAll('.keep-next').forEach(function (link) {
  link.href = link.href + location.search
})

authForm.addEventListener('submit', function (event) {
  event.preventDefault() // stop the page from reloading
  authError.hidden = true

  let response // kept so we can check it worked in the next step

  fetch('/api/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: authForm.email.value,
      password: authForm.password.value
    })
  })
    .then(function (res) {
      response = res
      return res.json()
    })
    .then(function (data) {
      if (response.ok) {
        location.href = pageToGoBackTo()
      } else {
        showError(data.message || 'Something went wrong. Please try again.')
      }
    })
    .catch(function () {
      showError('We could not reach the server. Please try again.')
    })
})
