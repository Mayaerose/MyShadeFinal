// tone picker 

const form = document.querySelector('#tone-form')
const selectionText = document.querySelector('#selection-text')
const clearButton = document.querySelector('#clear-button')
const radios = document.querySelectorAll('input[name="tone"]')

// write "Selected: Shade 6" or whatever shade was chosen
function showSelection() {
  const picked = document.querySelector('input[name="tone"]:checked')

  if (picked) {
    const shadeName = picked.parentNode.querySelector('.chip-name').textContent
    selectionText.textContent = 'Selected: ' + shadeName
    clearButton.hidden = false
  } else {
    selectionText.textContent = 'No tone selected yet'
    clearButton.hidden = true
  }
}

// update the words every time a swatch is clicked
radios.forEach(function (radio) {
  radio.addEventListener('change', showSelection)
})

// un-picking a shade 
clearButton.addEventListener('click', function () {
  form.reset()
  showSelection()
})


const toneInAddress = new URLSearchParams(window.location.search).get('tone')
if (toneInAddress) {
  const matchingRadio = document.querySelector('input[name="tone"][value="' + toneInAddress + '"]')
  if (matchingRadio) {
    matchingRadio.checked = true
  }
}

showSelection()
