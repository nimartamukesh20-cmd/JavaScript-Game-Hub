var MAX_GUESSES = 10;
var secretNumber = 0;
var guessesUsed = 0;
var wins = 0;
var roundsPlayed = 1;
var roundLocked = false;
var soundEnabled = true;
var roundTimer = null;

var guessForm = document.getElementById("guessForm");
var guessInput = document.getElementById("guessInput");
var feedback = document.getElementById("guessFeedback");
var remainingText = document.getElementById("remainingGuesses");
var winText = document.getElementById("winCount");
var roundText = document.getElementById("roundCount");
var soundToggle = document.getElementById("soundToggle");
var newRoundButton = document.getElementById("newGuessRound");

function makeSecretNumber() {
  secretNumber = Math.floor(Math.random() * 100) + 1;
}

function playTone(frequency, duration) {
  if (!soundEnabled) return;

  try {
    var context = playTone.context || new (window.AudioContext || window.webkitAudioContext)();
    playTone.context = context;
    var oscillator = context.createOscillator();
    var gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.value = 0.08;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  } catch (error) {
    // The game still works if a browser blocks audio.
  }
}

function updateClock() {
  var now = new Date();
  document.getElementById("clock").textContent =
    String(now.getHours()).padStart(2, "0") + ":" +
    String(now.getMinutes()).padStart(2, "0") + ":" +
    String(now.getSeconds()).padStart(2, "0");
}

function setFeedback(message, type) {
  feedback.textContent = message;
  feedback.className = "feedback";
  if (type) feedback.classList.add(type);
}

function beginNewRound() {
  if (roundTimer) {
    clearTimeout(roundTimer);
    roundTimer = null;
  }
  makeSecretNumber();
  guessesUsed = 0;
  roundLocked = false;
  remainingText.textContent = MAX_GUESSES;
  guessInput.disabled = false;
  guessInput.value = "";
  guessForm.querySelector("button").disabled = false;
  roundText.textContent = roundsPlayed;
  setFeedback("A new number is ready. Make a guess!", "");
  guessInput.focus();
}

function endRound(message, isWin) {
  roundLocked = true;
  guessInput.disabled = true;
  guessForm.querySelector("button").disabled = true;

  if (isWin) {
    wins += 1;
    winText.textContent = wins;
    if (guessesUsed === 1) earnGuessBadge();
    setFeedback(message + " Starting a new round...", "success");
    playTone(660, 0.18);
  } else {
    setFeedback(message + " Starting a new round...", "error");
    playTone(180, 0.25);
  }

  roundsPlayed += 1;
  roundTimer = setTimeout(beginNewRound, 3500);
}

function earnGuessBadge() {
  var achievements = loadAchievements();
  if (!achievements.perfectGuess) {
    achievements.perfectGuess = true;
    localStorage.setItem("cs4370Achievements", JSON.stringify(achievements));
  }
  displayBadges();
}

function loadAchievements() {
  try {
    var data = JSON.parse(localStorage.getItem("cs4370Achievements"));
    if (data && typeof data === "object") return data;
  } catch (error) {
    // Corrupt achievement data is treated as empty.
  }
  return {};
}

function displayBadges() {
  var achievements = loadAchievements();
  var badgeBox = document.getElementById("guessBadges");
  badgeBox.innerHTML = "";
  if (achievements.perfectGuess) {
    var badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "Perfect Guess";
    badgeBox.appendChild(badge);
  } else {
    badgeBox.textContent = "No badges earned yet.";
  }
}

guessForm.addEventListener("submit", function (event) {
  event.preventDefault();
  if (roundLocked) return;

  var rawValue = guessInput.value.trim();
  var guess = Number(rawValue);

  if (rawValue === "") {
    setFeedback("Please enter a number.", "error");
    return;
  }
  if (!Number.isInteger(guess)) {
    setFeedback("Invalid guess: enter a whole number.", "error");
    return;
  }
  if (guess < 1 || guess > 100) {
    setFeedback("Invalid guess: the number must be from 1 to 100.", "error");
    return;
  }

  guessesUsed += 1;
  remainingText.textContent = MAX_GUESSES - guessesUsed;

  if (guess === secretNumber) {
    endRound("Correct! The number was " + secretNumber + ".", true);
  } else if (guess < secretNumber) {
    setFeedback("Too low.", "");
  } else {
    setFeedback("Too high.", "");
  }

  if (!roundLocked && guessesUsed >= MAX_GUESSES) {
    endRound("No guesses left. The number was " + secretNumber + ".", false);
  }

  guessInput.select();
});

soundToggle.addEventListener("click", function () {
  soundEnabled = !soundEnabled;
  soundToggle.textContent = "Sound: " + (soundEnabled ? "On" : "Off");
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  if (soundEnabled) playTone(440, 0.12);
});

newRoundButton.addEventListener("click", function () {
  roundsPlayed += 1;
  beginNewRound();
});

updateClock();
setInterval(updateClock, 1000);
displayBadges();
makeSecretNumber();
