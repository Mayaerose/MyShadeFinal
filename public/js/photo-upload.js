// photo-upload.js: on the home page, shrinks the photo you pick, sends it to the server, then goes to the results page.
var photoInput = document.querySelector('#photo-input')
var photoMessage = document.querySelector('#photo-message')

// shrink the photo so it uploads fast (phone photos can be several MB)
function shrinkPhoto(file) {
  return new Promise(function (resolve, reject) {
    var img = new Image()
    var url = URL.createObjectURL(file)

    img.onload = function () {
      var scale = Math.min(1, 512 / Math.max(img.width, img.height)) // the longest side becomes 512px
      var canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.8)) // the photo as text, like "data:image/jpeg;base64,..."
    }

    img.onerror = function () {
      reject(new Error('not an image'))
    }

    img.src = url
  })
}

// show a message under the button and let them try again
function showPhotoError(message) {
  photoMessage.textContent = message
  photoInput.value = '' // so picking the same photo again still counts
  photoInput.disabled = false
}

// this runs when a photo is picked
photoInput.addEventListener('change', function () {
  var file = photoInput.files[0]
  if (!file) {
    return
  }

  photoMessage.textContent = 'Finding your shade...'
  photoInput.disabled = true // so it can't be sent twice

  var response // kept so we can check it worked in the next step

  shrinkPhoto(file)
    .then(function (photo) {
      return fetch('/api/analyze-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: photo })
      })
    })
    .then(function (res) {
      response = res
      return res.json()
    })
    .then(function (data) {
      if (!response.ok) {
        showPhotoError(data.message || 'We could not read your photo. Please pick a swatch.')
        return
      }
      // go to the results page with the shade the AI found
      window.location.href = 'look.html?tone=' + data.skinTone.level
    })
    .catch(function () {
      showPhotoError('We could not read that photo. Try a different one, or pick a swatch.')
    })
})
