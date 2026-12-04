// tone picker 

var form = document.querySelector('#tone-form')
var selectionText = document.querySelector('#selection-text')
var clearButton = document.querySelector('#clear-button')
var radios = document.querySelectorAll('input[name="tone"]')

// write "Selected: Shade 6" or whatever shade was chosen
function showSelection() {
  var picked = document.querySelector('input[name="tone"]:checked')

  if (picked) {
    var shadeName = picked.parentNode.querySelector('.chip-name').textContent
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


var toneInAddress = new URLSearchParams(window.location.search).get('tone')
if (toneInAddress) {
  var matchingRadio = document.querySelector('input[name="tone"][value="' + toneInAddress + '"]')
  if (matchingRadio) {
    matchingRadio.checked = true
  }
}

showSelection()
