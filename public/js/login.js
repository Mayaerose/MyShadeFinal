// Login and signup pages: send the form to the API, then go back to where the user came from.
// The form's data-action says which one: "login" or "signup".

var authForm = document.querySelector('#auth-form')
var authError = document.querySelector('#auth-error')

// where to go after logging in. Only pages on this site, so a link can't send people somewhere else.
function nextPage () {
  var next = new URLSearchParams(location.search).get('next')
  if (next && next.charAt(0) === '/' && next.charAt(1) !== '/' && next.charAt(1) !== '\\') return next
  return 'saved.html'
}

// keep ?next= when switching between the login and signup pages
document.querySelectorAll('.keep-next').forEach(function (link) {
  link.href += location.search
})

authForm.addEventListener('submit', function (event) {
  event.preventDefault()
  authError.hidden = true

  var response
  fetch('/api/' + authForm.dataset.action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: authForm.email.value, password: authForm.password.value })
  })
    .then(function (res) {
      response = res
      return res.json()
    })
    .then(function (data) {
      if (!response.ok) {
        authError.textContent = data.message || 'Something went wrong. Please try again.'
        authError.hidden = false
        return
      }
      location.href = nextPage()
    })
    .catch(function () {
      authError.textContent = 'We could not reach the server. Please try again.'
      authError.hidden = false
    })
})
