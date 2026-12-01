var MEMORY_KEY = "cs4370MemoryLeaderboard";
var ACHIEVEMENT_KEY = "cs4370Achievements";
var memorizationTimes = { easy: 3, medium: 5, hard: 8 };
var timeLimits = { 8: 120, 10: 150, 12: 180 };
var imageNames = [
  "apple", "bee", "camera", "cat", "dog", "fish",
  "flower", "guitar", "rocket", "shell", "star", "tree"
];

var difficultySelect = document.getElementById("difficulty");
var pairCountSelect = document.getElementById("pairCount");
var startButton = document.getElementById("startGame");
var restartButton = document.getElementById("restartGame");
var board = document.getElementById("memoryBoard");
var statusText = document.getElementById("memory-status");
var timerText = document.getElementById("timer");
var scoreText = document.getElementById("score");
var matchedText = document.getElementById("matchedPairs");
var leaderboardList = document.getElementById("leaderboard");

var gameTimer = null;
var mismatchTimer = null;
var phaseTimer = null;
var cards = [];
var firstCard = null;
var secondCard = null;
var inputLocked = false;
var gameStarted = false;
var gameEnded = false;
var score = 0;
var matchedPairs = 0;
var pairGoal = 0;
var timeLimit = 0;
var selectedDifficulty = "medium";
var elapsedNormalSeconds = 0;
var overtimeSeconds = 0;
var incorrectAttempts = 0;
var submittedThisGame = false;

function shuffle(items) {
  var copy = items.slice();
  for (var i = copy.length - 1; i > 0; i -= 1) {
    var j = Math.floor(Math.random() * (i + 1));
    var temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

function clearAllTimers() {
  if (gameTimer) clearInterval(gameTimer);
  if (mismatchTimer) clearTimeout(mismatchTimer);
  if (phaseTimer) clearTimeout(phaseTimer);
  gameTimer = null;
  mismatchTimer = null;
  phaseTimer = null;
}

function setStatus(message, type) {
  statusText.textContent = message;
  statusText.className = "feedback";
  if (type) statusText.classList.add(type);
}

function updateScore() {
  scoreText.textContent = String(score);
}

function updateMatched() {
  matchedText.textContent = matchedPairs + " / " + pairGoal;
}

function startGame() {
  clearAllTimers();
  firstCard = null;
  secondCard = null;
  inputLocked = true;
  gameStarted = true;
  gameEnded = false;
  score = 0;
  matchedPairs = 0;
  overtimeSeconds = 0;
  elapsedNormalSeconds = 0;
  incorrectAttempts = 0;
  submittedThisGame = false;

  selectedDifficulty = difficultySelect.value;
  pairGoal = Number(pairCountSelect.value);
  timeLimit = timeLimits[pairGoal];
  updateScore();
  updateMatched();

  var selectedImages = imageNames.slice(0, pairGoal);
  cards = shuffle(selectedImages.concat(selectedImages));
  renderBoard(true);
  timerText.textContent = "Memorize";
  setStatus("Memorize the pictures for " + memorizationTimes[selectedDifficulty] + " seconds.", "");

  phaseTimer = setTimeout(function () {
    renderBoard(false);
    inputLocked = false;
    timerText.textContent = timeLimit + "s";
    setStatus("Find the matching pairs.", "");
    startCountdown();
  }, memorizationTimes[selectedDifficulty] * 1000);
}

function renderBoard(revealPictures) {
  board.innerHTML = "";
  var columns = pairGoal === 12 ? 6 : 5;
  var rows = Math.ceil(cards.length / columns);
  var cardIndex = 0;

  for (var row = 0; row < rows; row += 1) {
    var tr = document.createElement("tr");
    for (var col = 0; col < columns; col += 1) {
      if (cardIndex >= cards.length) continue;

      var td = document.createElement("td");
      var button = document.createElement("button");
      button.type = "button";
      button.className = "memory-card-button";
      button.dataset.index = String(cardIndex);
      button.dataset.image = cards[cardIndex];
      button.setAttribute("aria-label", "Card " + (cardIndex + 1));

      var image = document.createElement("img");
      image.src = "assets/images/" + cards[cardIndex] + ".svg";
      image.alt = cards[cardIndex] + " picture";

      if (revealPictures) {
        button.classList.add("revealed");
        button.disabled = true;
      } else {
        button.textContent = String(cardIndex + 1);
      }

      button.appendChild(image);
      button.addEventListener("click", selectCard);
      td.appendChild(button);
      tr.appendChild(td);
      cardIndex += 1;
    }
    board.appendChild(tr);
  }
}

function selectCard(event) {
  var button = event.currentTarget;
  if (inputLocked || gameEnded || button.classList.contains("revealed") || button.classList.contains("matched")) return;
  if (firstCard && firstCard === button) return;

  var image = button.querySelector("img");
  button.classList.add("revealed");
  button.textContent = "";
  button.appendChild(image);
  button.setAttribute("aria-label", button.dataset.image + " card");

  if (!firstCard) {
    firstCard = button;
    return;
  }

  secondCard = button;
  inputLocked = true;

  if (firstCard.dataset.image === secondCard.dataset.image) {
    firstCard.classList.add("matched");
    secondCard.classList.add("matched");
    firstCard.disabled = true;
    secondCard.disabled = true;
    matchedPairs += 1;
    score += 10;
    updateScore();
    updateMatched();
    setStatus("Match found! +10 points", "success");
    firstCard = null;
    secondCard = null;
    inputLocked = false;

    if (matchedPairs === pairGoal) finishGame();
  } else {
    incorrectAttempts += 1;
    score -= 5;
    updateScore();
    setStatus("Not a match. -5 points", "error");
    mismatchTimer = setTimeout(function () {
      hideCard(firstCard);
      hideCard(secondCard);
      firstCard = null;
      secondCard = null;
      inputLocked = false;
    }, 900);
  }
}

function hideCard(button) {
  if (!button) return;
  var image = button.querySelector("img");
  button.classList.remove("revealed");
  var index = Number(button.dataset.index);
  button.textContent = String(index + 1);
  if (image) button.appendChild(image);
  button.setAttribute("aria-label", "Card " + (index + 1));
}

function startCountdown() {
  elapsedNormalSeconds = 0;
  gameTimer = setInterval(function () {
    if (gameEnded) return;
    elapsedNormalSeconds += 1;

    if (elapsedNormalSeconds <= timeLimit) {
      var secondsLeft = timeLimit - elapsedNormalSeconds;
      timerText.textContent = secondsLeft + "s";
      if (secondsLeft === 0) setStatus("Time limit reached. Overtime has begun.", "overtime");
    } else {
      overtimeSeconds = elapsedNormalSeconds - timeLimit;
      score -= 1;
      updateScore();
      timerText.textContent = "Overtime +" + overtimeSeconds + "s";
      setStatus("Overtime! Every full second costs 1 point.", "overtime");
    }
  }, 1000);
}

function loadAchievements() {
  try {
    var data = JSON.parse(localStorage.getItem(ACHIEVEMENT_KEY));
    if (data && typeof data === "object") return data;
  } catch (error) {
    // Invalid achievement data is treated as empty.
  }
  return {};
}

function saveAchievements(achievements) {
  localStorage.setItem(ACHIEVEMENT_KEY, JSON.stringify(achievements));
  displayBadges();
}

function awardMemoryAchievements() {
  var achievements = loadAchievements();
  var changed = false;

  if (incorrectAttempts === 0 && !achievements.perfectMemory) {
    achievements.perfectMemory = true;
    changed = true;
  }

  if (elapsedNormalSeconds < timeLimit / 2 && !achievements.speedDemon) {
    achievements.speedDemon = true;
    changed = true;
  }

  if (changed) saveAchievements(achievements);
  displayBadges();
}

function displayBadges() {
  var achievements = loadAchievements();
  var badgeBox = document.getElementById("memoryBadges");
  var names = [];
  if (achievements.perfectMemory) names.push("Perfect Memory");
  if (achievements.speedDemon) names.push("Speed Demon");
  if (achievements.perfectGuess) names.push("Perfect Guess");
  badgeBox.innerHTML = "";
  if (names.length === 0) {
    badgeBox.textContent = "No badges earned yet.";
    return;
  }
  names.forEach(function (name) {
    var badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = name;
    badgeBox.appendChild(badge);
  });
}

function finishGame() {
  if (gameEnded) return;
  gameEnded = true;
  clearAllTimers();
  inputLocked = true;
  timerText.textContent = overtimeSeconds > 0 ? "Overtime +" + overtimeSeconds + "s" : "Finished";
  setStatus("All pairs matched! Final score: " + score, "success");
  awardMemoryAchievements();
  promptForLeaderboard();
}

function loadLeaderboard() {
  try {
    var data = JSON.parse(localStorage.getItem(MEMORY_KEY));
    if (Array.isArray(data)) {
      return data.filter(function (entry) {
        return entry && typeof entry.name === "string" && typeof entry.score === "number";
      });
    }
  } catch (error) {
    // Missing or corrupted data is replaced with an empty leaderboard.
  }
  return [];
}

function sortLeaderboard(entries) {
  return entries.slice().sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return (a.createdAt || 0) - (b.createdAt || 0);
  });
}

function displayLeaderboard() {
  var entries = sortLeaderboard(loadLeaderboard()).slice(0, 5);
  leaderboardList.innerHTML = "";
  if (entries.length === 0) {
    var emptyItem = document.createElement("li");
    emptyItem.textContent = "No scores yet.";
    leaderboardList.appendChild(emptyItem);
    return;
  }
  entries.forEach(function (entry) {
    var item = document.createElement("li");
    item.textContent = entry.name + " - " + entry.score;
    leaderboardList.appendChild(item);
  });
}

function promptForLeaderboard() {
  if (submittedThisGame) return;
  submittedThisGame = true;

  var answer = window.prompt("Game complete! Enter your name for the leaderboard:");
  if (answer === null) {
    setStatus("All pairs matched! Final score: " + score + ". Name entry cancelled; score was not saved.", "success");
    return;
  }

  var name = answer.trim();
  if (name === "") name = "Anonymous";

  var entries = loadLeaderboard();
  entries.push({ name: name, score: score, createdAt: Date.now() });
  entries = sortLeaderboard(entries).slice(0, 5);

  var changed = false;
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(entries));
    changed = true;
  } catch (error) {
    // The score remains visible for this page but cannot be persisted.
  }

  displayLeaderboard();
  if (changed) setStatus("All pairs matched! Final score: " + score + ". Score saved.", "success");
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
displayLeaderboard();
displayBadges();
