// === نسخة اللعبة: التحديات كاملة + بدون فرصة إضافية + صعوبة AI تدريجية ===
// القاعدة: أي خطأ أو انتهاء وقت = انتقال مباشر للدور التالي (لا Take Over)

let introScreen = document.getElementById("introScreen");
let gameContainer = document.getElementById("gameContainer");

let closeBtn = document.getElementById("close");
if (closeBtn) {
  closeBtn.addEventListener("click", () => {
    introScreen.style.display = "none";
    gameContainer.style.display = "flex";
    playSound("start");
    initGame();
  });
}

// DOM Elements
const elements = {
  // Human word selection panel
  humanPanel: document.getElementById("human"),
  humanWordGrid: document.getElementById("human").querySelector(".word-grid"),
  humanTitle: document
    .getElementById("human")
    .querySelector("#challenge-title"),
  humanText: document.getElementById("human").querySelector("#challenge-text"),
  humanTimer: document
    .getElementById("human")
    .querySelector("#challenge-timer"),

  // AI word selection panel
  aiPanel: document.getElementById("ai"),
  aiWordGrid: document.getElementById("ai").querySelector(".word-grid"),
  aiTitle: document.getElementById("ai").querySelector("#challenge-title"),
  aiText: document.getElementById("ai").querySelector("#challenge-text"),
  aiTimer: document.getElementById("ai").querySelector("#challenge-timer"),

  // Common elements
  boardCells: document.querySelectorAll(".board-cell"),
  aiPointsValue: document.getElementById("ai-points"),
  humanPointsValue: document.getElementById("human-points"),
  aiStartWord: document.getElementById("ai-word"),
  humanStartWord: document.getElementById("human-word"),
  gameOverModal: document.getElementById("gameOverModal"),
  winnerText: document.querySelector(".winner-text"),
  finalScore: document.querySelector(".final-score"),
  playAgainBtn: document.querySelector(".play-again"),

  // Custom Challenge Elements
  customChallengeBtn: document.getElementById("custom-challenge-btn"),
  customChallengeModal: document.getElementById("customChallengeModal"),
  challengeWordInput: document.getElementById("challenge-word"),
  challengeTypeSelect: document.getElementById("challenge-type"),
  optionInputs: document.querySelectorAll(".option-text"),
  correctOptionRadios: document.querySelectorAll(
    'input[name="correct-option"]'
  ),
  challengePointsInput: document.getElementById("challenge-points"),
  createChallengeBtn: document.getElementById("create-challenge"),
  cancelChallengeBtn: document.getElementById("cancel-challenge"),
  customChallengeAcceptModal: document.getElementById(
    "customChallengeAcceptModal"
  ),
  acceptChallengeBtn: document.querySelector(".accept-challenge"),
  declineChallengeBtn: document.querySelector(".decline-challenge"),
  customChallengeText: document.querySelector(".custom-challenge-text"),
};

// Audio elements
const sounds = {
  click: new Audio(
    "https://assets.mixkit.co/sfx/preview/mixkit-select-click-1109.mp3"
  ),
  correct: new Audio(
    "https://assets.mixkit.co/sfx/preview/mixkit-correct-answer-tone-2870.mp3"
  ),
  wrong: new Audio(
    "https://assets.mixkit.co/sfx/preview/mixkit-wrong-answer-fail-notification-946.mp3"
  ),
  timer: new Audio(
    "https://assets.mixkit.co/sfx/preview/mixkit-clock-ticking-close-up-1002.mp3"
  ),
  win: new Audio(
    "https://assets.mixkit.co/sfx/preview/mixkit-winning-chimes-2015.mp3"
  ),
  lose: new Audio(
    "https://assets.mixkit.co/sfx/preview/mixkit-player-losing-or-failing-2042.mp3"
  ),
  select: new Audio(
    "https://assets.mixkit.co/sfx/preview/mixkit-plastic-bubble-click-1124.mp3"
  ),
  think: new Audio(
    "https://assets.mixkit.co/sfx/preview/mixkit-sci-fi-positive-notification-905.mp3"
  ),
  start: new Audio(
    "https://assets.mixkit.co/sfx/preview/mixkit-game-show-intro-331.mp3"
  ),
  special: new Audio(
    "https://assets.mixkit.co/sfx/preview/mixkit-achievement-bell-600.mp3"
  ),
};

// Set sound volumes
Object.values(sounds).forEach((sound) => {
  sound.volume = 0.3;
});

// Game Data
const gameData = {
  // Word database with related words
  wordDatabase: {
    لعب: {
      plural: "لاعبون",
      singular: "لاعب",
      antonym: "راحة",
      meaning: "نشاط يتم ممارستة فى وقت الراحة",
    },
    زهقا: {
      plural: "زالوا",
      singular: "انتهى",
      antonym: "مازال",
      meaning: "فاضت روحة",
    },
    فؤاد: {
      plural: "افئدة",
      singular: "فؤاد",
      antonym: "عناد",
      meaning: "قلب",
    },
    جوي: {
      plural: "جويات",
      singular: "جوي",
      antonym: "أرضي",
      meaning: "متعلق بالجو أو الهواء",
    },
    حيوي: {
      plural: "حيويات",
      singular: "حيوي",
      antonym: "ميت",
      meaning: "مليء بالحياة والنشاط",
    },
    بري: {
      plural: "بريات",
      singular: "بري",
      antonym: "بحري",
      meaning: "متعلق بالبر أو اليابسة",
    },
    نبتة: {
      plural: "نبتات",
      singular: "نبتة",
      antonym: "حيوان",
      meaning: "نبات صغير",
    },
    تجلى: {
      plural: "متجلون",
      singular: "متجلى",
      antonym: "اختفى",
      meaning: "الشى الذىْ يظهر",
    },
  },

  // Challenge types
  challengeTypes: ["مضاد", "مفرد", "جمع", "معنى"],

  // Game state
  currentPlayer: "human",
  board: Array(9).fill(null),
  aiWord: "",
  humanWord: "",
  aiPoints: 0,
  humanPoints: 0,
  gameOver: false,
  winner: null,
  currentChallengeAnswer: "",
  currentChallengeOptions: [],
  selectedWord: "",
  waitingForPlacement: false,
  placedWords: [],
  aiDifficulty: 0.6,
  maxDifficulty: 0.95,
  challengeTimerInterval: null,
  timerSoundInterval: null,

  // Game flow state
  bothWordsPlaced: false,
  currentRound: 0,
  humanPlacedThisRound: false,
  aiPlacedThisRound: false,
  challengePhase: false,

  // Player names
  humanPlayerName: "أنت",
  aiPlayerName: "الخصم",

  // Challenge data
  currentChallengeType: "",
  currentChallengeWord: "",

  // Animation states
  isAnimating: false,
  animationQueue: [],

  // Custom Challenge Data
  customChallenges: [], // تخزين التحديات المخصصة
  currentCustomChallenge: null, // التحدي الحالي
  customChallengeActive: false, // هل التحدي المخصص نشط الآن؟
  canCreateChallenge: false, // هل يمكن إنشاء تحدٍ جديد؟
};

// ================== Sound & Animation Functions ==================
function playSound(soundName) {
  try {
    if (sounds[soundName]) {
      sounds[soundName].currentTime = 0;
      sounds[soundName].play();
    }
  } catch (e) {
    console.log("Sound error:", e);
  }
}

function startTimerSound() {
  stopTimerSound();
  sounds.timer.currentTime = 0;
  sounds.timer.play();
  gameData.timerSoundInterval = setInterval(() => {
    sounds.timer.currentTime = 0;
    sounds.timer.play();
  }, 1000);
}

function stopTimerSound() {
  if (gameData.timerSoundInterval) {
    clearInterval(gameData.timerSoundInterval);
    gameData.timerSoundInterval = null;
  }
  sounds.timer.pause();
  sounds.timer.currentTime = 0;
}

function addAnimationToQueue(callback, delay = 0) {
  gameData.animationQueue.push({ callback, delay });
  if (!gameData.isAnimating) {
    processAnimationQueue();
  }
}

function processAnimationQueue() {
  if (gameData.animationQueue.length === 0) {
    gameData.isAnimating = false;
    return;
  }

  gameData.isAnimating = true;
  const { callback, delay } = gameData.animationQueue.shift();

  setTimeout(() => {
    callback();
    processAnimationQueue();
  }, delay);
}

// ================== Panel Management ==================
function showBothPanels() {
  elements.humanPanel.style.display = "block";
  elements.aiPanel.style.display = "block";

  elements.humanPanel.style.opacity = "0";
  elements.aiPanel.style.opacity = "0";

  setTimeout(() => {
    elements.humanPanel.style.transition = "opacity 0.5s ease";
    elements.aiPanel.style.transition = "opacity 0.5s ease";
    elements.humanPanel.style.opacity = "1";
    elements.aiPanel.style.opacity = "1";
  }, 100);
}

function updatePlayerNamesInTitles() {
  elements.humanPanel.querySelector(
    ".challenge-title"
  ).textContent = `${gameData.humanPlayerName}`;
  elements.aiPanel.querySelector(
    ".challenge-title"
  ).textContent = `${gameData.aiPlayerName}`;
}

function clearPanels() {
  elements.humanWordGrid.innerHTML = "";
  elements.humanTimer.style.display = "none";
  elements.humanText.textContent = "";

  elements.aiWordGrid.innerHTML = "";
  elements.aiTimer.style.display = "none";
  elements.aiText.textContent = "";
}

function setupGridLayout(
  panel,
  columns = "repeat(auto-fill, minmax(120px, 1fr))",
  maxHeight = "250px"
) {
  panel.style.display = "grid";
  panel.style.gridTemplateColumns = columns;
  panel.style.gap = "8px";
  panel.style.maxHeight = maxHeight;
  panel.style.overflowY = "auto";
  panel.style.padding = "10px";
}

// ================== Game Initialization ==================
function initGame() {
  gameData.aiWord = "نبات";
  gameData.humanWord = "حيوان";

  gameData.board = Array(9).fill(null);
  gameData.placedWords = [];
  gameData.gameOver = false;
  gameData.winner = null;

  gameData.bothWordsPlaced = false;
  gameData.currentRound = 1;
  gameData.humanPlacedThisRound = false;
  gameData.aiPlacedThisRound = false;
  gameData.challengePhase = false;
  gameData.isAnimating = false;
  gameData.animationQueue = [];
  gameData.customChallengeActive = false;
  gameData.currentCustomChallenge = null;
  gameData.canCreateChallenge = false;

  gameData.aiPoints = 0;
  gameData.humanPoints = 0;
  gameData.aiDifficulty = 0.6;

  updatePointsDisplay();
  updateCustomChallengeButton();

  elements.boardCells.forEach((cell, index) => {
    cell.className = "board-cell";
    cell.innerHTML = "";
    cell.style.transform = "scale(0)";
    cell.style.opacity = "0";

    setTimeout(() => {
      cell.style.transition = "all 0.3s ease";
      cell.style.transform = "scale(1)";
      cell.style.opacity = "1";
    }, index * 50);
  });

  elements.aiStartWord.textContent = gameData.aiWord;
  elements.humanStartWord.textContent = gameData.humanWord;

  showBothPanels();
  updatePlayerNamesInTitles();

  setTimeout(() => startNewRound(), 500);
}

// ================== Round Management ==================
function startNewRound() {
  gameData.humanPlacedThisRound = false;
  gameData.aiPlacedThisRound = false;
  gameData.bothWordsPlaced = false;
  gameData.challengePhase = false;
  gameData.waitingForPlacement = false;
  gameData.selectedWord = "";
  gameData.customChallengeActive = false;

  clearPanels();

  // Update custom challenge button state
  updateCustomChallengeButton();

  addAnimationToQueue(() => {
    elements.humanText.textContent = `🌀 الجولة ${gameData.currentRound}`;
    elements.humanText.style.fontSize = "1.2em";
    elements.humanText.style.color = "#4CAF50";

    elements.aiText.textContent = `🌀 الجولة ${gameData.currentRound}`;
    elements.aiText.style.fontSize = "1.2em";
    elements.aiText.style.color = "#4CAF50";

    playSound("start");
  }, 0);

  addAnimationToQueue(() => {
    elements.humanText.textContent = `اختر كلمة وضعها في أي خانة فارغة`;
    elements.humanText.style.fontSize = "1em";
    elements.humanText.style.color = "#333";

    elements.aiText.textContent = `أختار كلمة...`;
    elements.aiText.style.fontSize = "1em";
    elements.aiText.style.color = "#333";

    showHumanWordSelection();
    startAITurnImmediately();
  }, 1000);
}

function checkIfBothWordsPlaced() {
  if (gameData.humanPlacedThisRound && gameData.aiPlacedThisRound) {
    gameData.bothWordsPlaced = true;
    addAnimationToQueue(() => {
      elements.humanText.textContent = "🎯 مرحلة التحديات تبدأ...";
      elements.humanText.style.color = "#9C27B0";

      elements.aiText.textContent = "🎯 مرحلة التحديات تبدأ...";
      elements.aiText.style.color = "#9C27B0";

      playSound("think");
    }, 500);

    addAnimationToQueue(() => startChallengePhase(), 1500);
  }
}

// ================== Word Selection & Placement ==================
function showHumanWordSelection() {
  elements.humanWordGrid.innerHTML = "";
  gameData.waitingForPlacement = false;

  elements.humanText.textContent = `اختر كلمة ثم انقر على خلية لوضعها`;

  const availableWords = getAvailableWords();

  if (availableWords.length === 0) {
    const messageDiv = document.createElement("div");
    messageDiv.className = "word-item";
    messageDiv.textContent = "لا توجد كلمات متاحة";
    messageDiv.style.color = "var(--danger)";
    messageDiv.style.backgroundColor = "#FFF3E0";
    elements.humanWordGrid.appendChild(messageDiv);
    return;
  }

  setupGridLayout(elements.humanWordGrid);

  availableWords.forEach((word, index) => {
    setTimeout(() => {
      const div = createWordElement(word, true);
      div.onclick = () => {
        playSound("select");
        selectHumanWord(word, div);
      };
      elements.humanWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "1";
        div.style.transform = "translateY(0)";
      }, 50);
    }, index * 80);
  });
}

function createWordElement(text, clickable = false, isSelected = false) {
  const div = document.createElement("div");
  div.className = "word-item";
  div.textContent = text;
  div.style.opacity = "0";
  div.style.transform = "translateY(10px)";
  div.style.padding = "12px 8px";
  div.style.fontSize = "0.9em";
  div.style.minHeight = "50px";
  div.style.display = "flex";
  div.style.alignItems = "center";
  div.style.justifyContent = "center";
  div.style.textAlign = "center";
  div.style.borderRadius = "8px";
  div.style.cursor = clickable ? "pointer" : "default";
  div.style.transition = "all 0.3s ease";
  div.style.backgroundColor = clickable ? "#E8F5E9" : "#F5F5F5";

  if (isSelected) {
    div.style.backgroundColor = "var(--primary)";
    div.style.color = "white";
    div.style.boxShadow = "0 4px 12px rgba(33, 150, 243, 0.5)";
  }

  return div;
}

function getAvailableWords() {
  return Object.keys(gameData.wordDatabase).filter(
    (word) => !gameData.placedWords.includes(word)
  );
}

function selectHumanWord(word, el) {
  if (!gameData.humanPlacedThisRound) {
    const wordItems = elements.humanWordGrid.querySelectorAll(".word-item");
    wordItems.forEach((item) => {
      item.classList.remove("selected");
      item.style.transform = "scale(1)";
      item.style.boxShadow = "none";
      item.style.backgroundColor = "#E8F5E9";
      item.style.color = "";
    });

    if (el) {
      el.classList.add("selected");
      el.style.transform = "scale(1.02)";
      el.style.boxShadow = "0 4px 12px rgba(33, 150, 243, 0.5)";
      el.style.backgroundColor = "var(--primary)";
      el.style.color = "white";
    }

    gameData.humanWord = word;
    elements.humanStartWord.textContent = word;
    gameData.selectedWord = word;
    gameData.waitingForPlacement = true;

    elements.humanText.textContent = `اخترت: "${word}" - انقر على خلية`;
    elements.humanText.style.color = "#2196F3";

    elements.aiText.textContent = `${gameData.humanPlayerName} اختار كلمة: "${word}"`;
    elements.aiText.style.color = "#2196F3";

    playSound("click");
  }
}

function placeWord(index) {
  if (
    gameData.gameOver ||
    gameData.challengePhase ||
    gameData.customChallengeActive
  )
    return;

  if (gameData.waitingForPlacement && gameData.selectedWord) {
    if (gameData.board[index] !== null) {
      elements.humanText.textContent = "❌ هذه الخلية محجوزة! اختر خلية أخرى.";
      elements.humanText.style.color = "var(--danger)";
      playSound("wrong");
      return;
    }

    gameData.board[index] = {
      player: gameData.currentPlayer,
      word: gameData.selectedWord,
    };

    gameData.placedWords.push(gameData.selectedWord);
    gameData.humanPlacedThisRound = true;

    const cell = elements.boardCells[index];
    cell.classList.add("human-cell");
    cell.innerHTML = `<span class="word-in-cell">${gameData.selectedWord}</span>`;
    cell.style.transform = "scale(0)";
    cell.style.opacity = "0";

    playSound("click");

    setTimeout(() => {
      cell.style.transition = "all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55)";
      cell.style.transform = "scale(1)";
      cell.style.opacity = "1";

      cell.style.boxShadow = "0 0 20px rgba(33, 150, 243, 0.7)";
      setTimeout(() => {
        cell.style.boxShadow = "";
      }, 500);
    }, 100);

    gameData.waitingForPlacement = false;
    gameData.selectedWord = "";

    updatePanelsAfterPlacement("human");

    elements.humanWordGrid.innerHTML =
      '<div class="word-item" style="background: linear-gradient(135deg, #4CAF50, #2E7D32); color: white; padding: 15px; border-radius: 8px; text-align: center;">✓ تم وضع الكلمة</div>';

    if (checkWin()) return;
    if (checkDraw()) return;
  }
}

function updatePanelsAfterPlacement(player) {
  if (player === "human") {
    addAnimationToQueue(() => {
      elements.aiText.textContent = `${gameData.humanPlayerName} وضع كلمة "${gameData.humanWord}"`;
      elements.aiText.style.color = "#2196F3";

      elements.humanText.textContent = `✓ وضعت كلمة "${gameData.humanWord}"`;
      elements.humanText.style.color = "#4CAF50";

      checkIfBothWordsPlaced();
    }, 300);
  } else {
    addAnimationToQueue(() => {
      elements.humanText.textContent = `${gameData.aiPlayerName} وضع كلمة "${gameData.aiWord}"`;
      elements.humanText.style.color = "var(--warning)";

      elements.aiText.textContent = `✓ وضعت كلمة "${gameData.aiWord}"`;
      elements.aiText.style.color = "#4CAF50";

      checkIfBothWordsPlaced();
    }, 300);
  }
}

// ================== AI Logic ==================
function startAITurnImmediately() {
  if (
    gameData.aiPlacedThisRound ||
    gameData.gameOver ||
    gameData.challengePhase ||
    gameData.customChallengeActive
  )
    return;

  addAnimationToQueue(() => {
    showAIAvailableWords();
    makeAIMove();
  }, 500);
}

function showAIAvailableWords() {
  elements.aiWordGrid.innerHTML = "";

  const availableWords = getAvailableWords();

  elements.aiText.textContent = `🤔 أفكر... (${availableWords.length} كلمة متاحة)`;
  elements.aiText.style.color = "var(--warning)";

  setupGridLayout(elements.aiWordGrid);

  availableWords.forEach((word, index) => {
    setTimeout(() => {
      const div = createWordElement(word, false, false);
      div.style.opacity = "0.7";
      div.style.backgroundColor = "var(--status-normal)";
      elements.aiWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "0.7";
        div.style.transform = "translateY(0)";
      }, 50);
    }, index * 60);
  });
}

function makeAIMove() {
  if (
    gameData.aiPlacedThisRound ||
    gameData.gameOver ||
    gameData.challengePhase ||
    gameData.customChallengeActive
  )
    return;

  const empty = gameData.board
    .map((v, i) => (v === null ? i : null))
    .filter((v) => v !== null);
  if (empty.length === 0) return;

  const availableWords = getAvailableWords();
  if (availableWords.length === 0) return;

  const word =
    availableWords[Math.floor(Math.random() * availableWords.length)];

  addAnimationToQueue(() => {
    elements.aiText.textContent = `🤔 أفكر في كلمة...`;
    elements.aiText.style.color = "var(--warning)";
    playSound("think");
  }, 0);

  addAnimationToQueue(() => {
    gameData.aiWord = word;
    elements.aiStartWord.textContent = word;
    elements.aiText.textContent = `🎯 اخترت: "${word}"`;
    elements.aiText.style.color = "var(--warning)";

    elements.humanText.textContent = `${gameData.aiPlayerName} يختار كلمة...`;
    elements.humanText.style.color = "var(--warning)";

    playSound("select");

    highlightAIChosenWord(word);
  }, 1500);

  addAnimationToQueue(() => {
    const index = empty[Math.floor(Math.random() * empty.length)];

    gameData.board[index] = {
      player: "ai",
      word: word,
    };

    gameData.placedWords.push(word);
    gameData.aiPlacedThisRound = true;

    const cell = elements.boardCells[index];
    cell.classList.add("ai-cell");
    cell.innerHTML = `<span class="word-in-cell">${word}</span>`;
    cell.style.transform = "scale(0)";
    cell.style.opacity = "0";

    playSound("click");

    setTimeout(() => {
      cell.style.transition = "all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55)";
      cell.style.transform = "scale(1)";
      cell.style.opacity = "1";

      cell.style.boxShadow = "0 0 20px rgba(255, 87, 34, 0.7)";
      setTimeout(() => {
        cell.style.boxShadow = "";
      }, 500);
    }, 100);

    elements.humanText.textContent = `${
      gameData.aiPlayerName
    } وضع "${word}" في الخلية ${index + 1}`;
    elements.humanText.style.color = "#FF5722";

    elements.aiText.textContent = `✓ وضعت "${word}" في الخلية ${index + 1}`;
    elements.aiText.style.color = "#4CAF50";

    if (checkWin()) return;
    if (checkDraw()) return;

    checkIfBothWordsPlaced();
  }, 2500);
}

function highlightAIChosenWord(word) {
  const wordItems = elements.aiWordGrid.querySelectorAll(".word-item");
  wordItems.forEach((item) => {
    item.style.opacity = "0.5";
    item.style.transform = "scale(0.95)";
    item.style.backgroundColor = "#FFF3E0";

    if (item.textContent === word) {
      item.classList.add("selected");
      item.style.backgroundColor = "#FF5722";
      item.style.color = "white";
      item.style.opacity = "1";
      item.style.transform = "scale(1.02)";
      item.style.boxShadow = "0 4px 12px rgba(255, 87, 34, 0.7)";
      item.innerHTML = `${word} ✓`;
    }
  });
}

// ================== Challenge Phase ==================
function startChallengePhase() {
  gameData.challengePhase = true;
  clearPanels();

  addAnimationToQueue(() => {
    elements.humanText.textContent = "⚡ مرحلة التحديات ⚡";
    elements.humanText.style.color = "#9C27B0";
    elements.humanText.style.fontSize = "1.2em";

    elements.aiText.textContent = "⚡ مرحلة التحديات ⚡";
    elements.aiText.style.color = "#9C27B0";
    elements.aiText.style.fontSize = "1.2em";

    playSound("start");
  }, 0);

  addAnimationToQueue(() => {
    startAIChallengeToHuman();
  }, 1000);
}

function startAIChallengeToHuman() {
  const type = randomChallenge();
  const word = gameData.humanWord;

  gameData.currentChallengeType = type;
  gameData.currentChallengeWord = word;

  addAnimationToQueue(() => {
    elements.aiText.textContent = `🎯 أوجه تحدياً: ${type} للكلمة: ${word}`;
    elements.aiText.style.color = "#FF9800";
    elements.aiTimer.style.display = "block";
    elements.aiTimer.textContent = "20";

    elements.humanText.textContent = `🎯 ${gameData.aiPlayerName} يتحداك: ${type} للكلمة: ${word}`;
    elements.humanText.style.color = "#FF9800";
    elements.humanTimer.style.display = "block";
    elements.humanTimer.textContent = "20";

    playSound("think");
  }, 0);

  addAnimationToQueue(() => {
    let correct = "";
    let wrong = [];

    const data = gameData.wordDatabase[word];

    if (type === "مضاد") correct = data.antonym;
    if (type === "مفرد") correct = data.singular;
    if (type === "جمع") correct = data.plural;
    if (type === "معنى") correct = data.meaning;

    wrong =
      type === "معنى"
        ? getRandomMeanings(3, word)
        : getRandomWords(3, [word, correct]);

    const options = shuffleArray([correct, ...wrong]);
    gameData.currentChallengeAnswer = correct;
    gameData.currentChallengeOptions = options;

    showHumanChallengeOptions(options);
    showAIAvailableOptions(options, "human");
    startChallengeTimer("human");
  }, 1000);
}

function showHumanChallengeOptions(options) {
  elements.humanWordGrid.innerHTML = "";
  setupGridLayout(elements.humanWordGrid, "1fr", "300px");

  options.forEach((opt, index) => {
    setTimeout(() => {
      const div = createChallengeOption(opt, true);
      div.onclick = () => checkHumanChallengeAnswer(opt, div);
      elements.humanWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "1";
        div.style.transform = "translateX(0)";
      }, 50);
    }, index * 150);
  });
}

function createChallengeOption(text, clickable = false) {
  const div = document.createElement("div");
  div.className = "challenge-option";
  div.textContent = text;
  div.style.opacity = "0";
  div.style.transform = "translateX(-20px)";
  div.style.padding = "15px";
  div.style.minHeight = "60px";
  div.style.display = "flex";
  div.style.alignItems = "center";
  div.style.justifyContent = "center";
  div.style.textAlign = "center";
  div.style.cursor = clickable ? "pointer" : "default";
  div.style.borderRadius = "8px";
  div.style.backgroundColor = clickable ? "#E3F2FD" : "#F5F5F5";
  div.style.transition = "all 0.3s ease";

  return div;
}

function showAIAvailableOptions(options, target) {
  elements.aiWordGrid.innerHTML = "";
  setupGridLayout(elements.aiWordGrid, "1fr", "300px");

  if (target === "human") {
    elements.aiText.textContent += ` - ${options.length} خيار متاح`;
  }

  options.forEach((opt, index) => {
    setTimeout(() => {
      const div = createChallengeOption(opt, false);
      div.style.opacity = "0.7";
      div.style.backgroundColor = "#FFF3E0";
      elements.aiWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "0.7";
        div.style.transform = "translateX(0)";
      }, 50);
    }, index * 150);
  });
}

function checkHumanChallengeAnswer(answer, el) {
  clearInterval(gameData.challengeTimerInterval);
  stopTimerSound();

  const correct = answer === gameData.currentChallengeAnswer;

  if (el) {
    el.style.transform = "scale(1.02)";

    if (correct) {
      playSound("correct");
      el.classList.add("correct");
      el.style.backgroundColor = "#4CAF50";
      el.style.color = "white";
      el.style.boxShadow = "0 4px 12px rgba(76, 175, 80, 0.7)";
    } else {
      playSound("wrong");
      el.classList.add("incorrect");
      el.style.backgroundColor = "var(--danger)";
      el.style.color = "white";
      el.style.boxShadow = "0 4px 12px rgba(244, 67, 54, 0.7)";
    }

    if (!correct) {
      setTimeout(() => {
        const options =
          elements.humanWordGrid.querySelectorAll(".challenge-option");
        options.forEach((opt) => {
          if (opt.textContent === gameData.currentChallengeAnswer) {
            opt.classList.add("correct");
            opt.style.backgroundColor = "#4CAF50";
            opt.style.color = "white";
            opt.style.boxShadow = "0 4px 12px rgba(76, 175, 80, 0.7)";
          }
        });
      }, 300);
    }
  }

  if (correct) {
    gameData.humanPoints += 5;
    // Update button state after getting points
    updateCustomChallengeButton();

    addAnimationToQueue(() => {
      elements.humanText.textContent = "🎉 إجابة صحيحة! +5 نقاط";
      elements.humanText.style.color = "#4CAF50";
      elements.aiText.textContent = `✅ ${gameData.humanPlayerName} أجاب بشكل صحيح`;
      elements.aiText.style.color = "#4CAF50";
      highlightCorrectAnswerInAIPanel();
      updatePointsDisplay();
    }, 300);
  } else {
    // Update button state after losing points
    updateCustomChallengeButton();

    addAnimationToQueue(() => {
      elements.humanText.textContent = "❌ إجابة خاطئة!";
      elements.humanText.style.color = "var(--danger)";
      elements.aiText.textContent = `❌ ${gameData.humanPlayerName} أخطأ الإجابة`;
      elements.aiText.style.color = "var(--danger)";
      highlightCorrectAnswerInAIPanel();
      updatePointsDisplay();
    }, 300);
  }

  addAnimationToQueue(() => {
    startHumanChallengeToAI();
  }, 1500);
}

function highlightCorrectAnswerInAIPanel() {
  const aiOptions = elements.aiWordGrid.querySelectorAll(".challenge-option");
  aiOptions.forEach((opt) => {
    if (opt.textContent === gameData.currentChallengeAnswer) {
      opt.classList.add("correct");
      opt.style.backgroundColor = "#4CAF50";
      opt.style.color = "white";
      opt.style.boxShadow = "0 4px 12px rgba(76, 175, 80, 0.7)";
    }
  });
}

function startHumanChallengeToAI() {
  addAnimationToQueue(() => {
    clearPanels();

    elements.humanText.textContent = `🎯 وجه تحدياً لـ ${gameData.aiPlayerName}`;
    elements.humanText.style.color = "var(--primary)";

    elements.aiText.textContent = `${gameData.humanPlayerName} يوجه تحدياً لك`;
    elements.aiText.style.color = "var(--primary)";

    playSound("think");
  }, 0);

  addAnimationToQueue(() => {
    setupGridLayout(elements.humanWordGrid, "repeat(2, 1fr)", "200px");

    gameData.challengeTypes.forEach((type, index) => {
      setTimeout(() => {
        const div = createChallengeOption(type, true);
        div.style.backgroundColor = "#E8F5E9";
        div.onclick = () => {
          playSound("select");
          selectHumanChallengeType(type, div);
        };
        elements.humanWordGrid.appendChild(div);

        setTimeout(() => {
          div.style.transition = "all 0.3s ease";
          div.style.opacity = "1";
          div.style.transform = "translateY(0)";
        }, 50);
      }, index * 150);
    });

    elements.aiWordGrid.innerHTML =
      '<div class="word-item" style="background: linear-gradient(135deg, var(--warning), rgba(245,158,11,0.95)); color: white; padding: 15px; border-radius: 8px; text-align: center;">⏳ ينتظر اختيارك...</div>';
  }, 500);
}

function selectHumanChallengeType(type, el) {
  const wordItems =
    elements.humanWordGrid.querySelectorAll(".challenge-option");
  wordItems.forEach((item) => {
    item.classList.remove("selected");
    item.style.transform = "scale(1)";
    item.style.boxShadow = "none";
    item.style.backgroundColor = "#E8F5E9";
    item.style.color = "#333";
  });

  if (el) {
    el.classList.add("selected");
    el.style.transform = "scale(1.02)";
    el.style.boxShadow = "0 4px 12px rgba(33, 150, 243, 0.5)";
    el.style.backgroundColor = "#2196F3";
    el.style.color = "white";
  }

  gameData.currentChallengeType = type;
  gameData.currentChallengeWord = gameData.aiWord;

  let correct = "";
  let wrong = [];

  const data = gameData.wordDatabase[gameData.aiWord];

  if (type === "مضاد") correct = data.antonym;
  if (type === "مفرد") correct = data.singular;
  if (type === "جمع") correct = data.plural;
  if (type === "معنى") correct = data.meaning;

  wrong =
    type === "معنى"
      ? getRandomMeanings(3, gameData.aiWord)
      : getRandomWords(3, [gameData.aiWord, correct]);

  const options = shuffleArray([correct, ...wrong]);
  gameData.currentChallengeAnswer = correct;
  gameData.currentChallengeOptions = options;

  addAnimationToQueue(() => {
    elements.humanText.textContent = `🎯 وجهت تحدياً: ${type} للكلمة: ${gameData.aiWord}`;
    elements.humanText.style.color = "#2196F3";

    elements.aiText.textContent = `🎯 تلقيت تحدياً: ${type} للكلمة: ${gameData.aiWord}`;
    elements.aiText.style.color = "#FF5722";

    playSound("click");
  }, 300);

  addAnimationToQueue(() => {
    showAIAvailableOptions(options, "ai");
    showHumanAvailableOptions(options);
  }, 800);

  addAnimationToQueue(() => {
    elements.aiText.textContent += " 🤔 أفكر...";
    elements.aiTimer.style.display = "block";
    elements.aiTimer.textContent = "20";

    playSound("think");

    setTimeout(() => simulateAIChallengeResponse(type, options), 2000);
  }, 1500);
}

function showHumanAvailableOptions(options) {
  elements.humanWordGrid.innerHTML = "";
  setupGridLayout(elements.humanWordGrid, "1fr", "300px");

  elements.humanText.textContent += ` - ${options.length} خيار متاح للخصم`;

  options.forEach((opt, index) => {
    setTimeout(() => {
      const div = document.createElement("div");
      div.className = "challenge-option";
      div.textContent = `${index + 1}. ${opt}`;
      div.style.opacity = "0";
      div.style.transform = "translateY(10px)";
      div.style.padding = "12px";
      div.style.minHeight = "50px";
      div.style.display = "flex";
      div.style.alignItems = "center";
      div.style.justifyContent = "flex-start";
      div.style.textAlign = "left";
      div.style.backgroundColor = "var(--status-normal)";
      div.style.opacity = "0.7";
      elements.humanWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "0.7";
        div.style.transform = "translateY(0)";
      }, 50);
    }, index * 150);
  });
}

function simulateAIChallengeResponse(type, options) {
  const word = gameData.aiWord;
  const data = gameData.wordDatabase[word];
  let correct = "";

  if (type === "مضاد") correct = data.antonym;
  if (type === "مفرد") correct = data.singular;
  if (type === "جمع") correct = data.plural;
  if (type === "معنى") correct = data.meaning;

  const success = Math.random() < gameData.aiDifficulty;
  let selectedOption = "";

  if (success) {
    selectedOption = correct;
  } else {
    const wrongOptions = options.filter((opt) => opt !== correct);
    if (wrongOptions.length > 0) {
      selectedOption =
        wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
    } else {
      selectedOption = options[0];
    }
  }

  highlightAISelectedOption(selectedOption, success);
  highlightAISelectionInHumanPanel(selectedOption, success, correct);

  addAnimationToQueue(() => {
    if (success) {
      gameData.aiPoints += 5;
      increaseAIDifficulty();
      elements.humanText.textContent = `🤖 ${gameData.aiPlayerName} أجاب بشكل صحيح! +5 نقاط`;
      elements.humanText.style.color = "#4CAF50";
      elements.aiText.textContent = "✅ أجبت بشكل صحيح! +5 نقاط";
      elements.aiText.style.color = "#4CAF50";
      playSound("correct");
    } else {
      elements.humanText.textContent = `🎯 ${gameData.aiPlayerName} أخطأ الإجابة!`;
      elements.humanText.style.color = "var(--danger)";
      elements.aiText.textContent = "❌ أخطأت الإجابة!";
      elements.aiText.style.color = "var(--danger)";
      playSound("wrong");
    }

    updatePointsDisplay();
  }, 500);

  addAnimationToQueue(() => {
    endRound();
  }, 2000);
}

function highlightAISelectedOption(selectedOption, isCorrect) {
  const aiOptions = elements.aiWordGrid.querySelectorAll(".challenge-option");
  aiOptions.forEach((opt) => {
    if (opt.textContent === selectedOption) {
      if (isCorrect) {
        opt.classList.add("correct");
        opt.style.backgroundColor = "var(--success)";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(22, 163, 74, 0.14)";
        opt.style.transform = "scale(1.02)";
        opt.innerHTML = `${opt.textContent} ✓`;
      } else {
        opt.classList.add("incorrect");
        opt.style.backgroundColor = "var(--danger)";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(220, 38, 38, 0.14)";
        opt.style.transform = "scale(1.02)";
        opt.innerHTML = `${opt.textContent} ✗`;
      }
    }

    if (!isCorrect && opt.textContent === gameData.currentChallengeAnswer) {
      setTimeout(() => {
        opt.classList.add("correct");
        opt.style.backgroundColor = "#4CAF50";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(76, 175, 80, 0.7)";
        opt.innerHTML = `${opt.textContent} ✓ (صح)`;
      }, 300);
    }
  });
}

function highlightAISelectionInHumanPanel(
  selectedOption,
  isCorrect,
  correctAnswer
) {
  const humanOptions =
    elements.humanWordGrid.querySelectorAll(".challenge-option");
  humanOptions.forEach((opt) => {
    const optionText = opt.textContent.replace(/^\d+\.\s*/, "");

    if (optionText === selectedOption) {
      if (isCorrect) {
        opt.classList.add("correct");
        opt.style.backgroundColor = "var(--success)";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(22, 163, 74, 0.14)";
        opt.style.transform = "scale(1.02)";
        opt.innerHTML = `${opt.textContent} ✓`;
      } else {
        opt.classList.add("incorrect");
        opt.style.backgroundColor = "var(--danger)";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(220, 38, 38, 0.14)";
        opt.style.transform = "scale(1.02)";
        opt.innerHTML = `${opt.textContent} ✗`;
      }
    }

    if (!isCorrect && optionText === correctAnswer) {
      setTimeout(() => {
        opt.classList.add("correct");
        opt.style.backgroundColor = "#4CAF50";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(76, 175, 80, 0.7)";
        opt.innerHTML = `${opt.textContent} ✓ (صح)`;
      }, 300);
    }
  });
}

// ================== Timer Functions ==================
function startChallengeTimer(target) {
  let seconds = 20;

  elements.humanTimer.textContent = seconds;
  elements.aiTimer.textContent = seconds;

  elements.humanTimer.style.color = "";
  elements.aiTimer.style.color = "";
  elements.humanTimer.style.animation = "";
  elements.aiTimer.style.animation = "";

  startTimerSound();

  clearInterval(gameData.challengeTimerInterval);
  gameData.challengeTimerInterval = setInterval(() => {
    seconds--;

    elements.humanTimer.textContent = seconds;
    elements.aiTimer.textContent = seconds;

    if (seconds <= 5) {
      elements.humanTimer.style.color = "var(--danger)";
      elements.aiTimer.style.color = "var(--danger)";
      elements.humanTimer.style.animation = "pulse 0.5s infinite";
      elements.aiTimer.style.animation = "pulse 0.5s infinite";
    }

    if (seconds <= 0) {
      clearInterval(gameData.challengeTimerInterval);
      stopTimerSound();

      elements.humanTimer.style.color = "";
      elements.aiTimer.style.color = "";
      elements.humanTimer.style.animation = "";
      elements.aiTimer.style.animation = "";

      if (target === "human") {
        elements.humanText.textContent = "⏰ انتهى الوقت!";
        elements.humanText.style.color = "var(--danger)";
        elements.aiText.textContent = `⏰ انتهى وقت ${gameData.humanPlayerName}!`;
        elements.aiText.style.color = "var(--danger)";

        playSound("wrong");

        gameData.humanPoints -= 2;
        if (gameData.humanPoints < 0) gameData.humanPoints = 0;
        updatePointsDisplay();
        updateCustomChallengeButton();

        highlightCorrectAnswerInAIPanel();

        setTimeout(() => startHumanChallengeToAI(), 1500);
      }
    }
  }, 1000);
}

// ================== Custom Challenge Functions ==================
function updateCustomChallengeButton() {
  const btn = elements.customChallengeBtn;
  if (!btn) return;

  // تحقق إذا كان اللاعب لديه 5 نقاط على الأقل
  if (gameData.humanPoints >= 5) {
    gameData.canCreateChallenge = true;
    btn.disabled = false;
    btn.style.opacity = "1";
    btn.style.cursor = "pointer";
    btn.title = "أنشئ تحدياً خاصاً (ستخسر 5 نقاط)";
  } else {
    gameData.canCreateChallenge = false;
    btn.disabled = true;
    btn.style.opacity = "0.5";
    btn.style.cursor = "not-allowed";
    btn.title = "تحتاج إلى 5 نقاط على الأقل لإنشاء تحدٍ";
  }
}

function showCustomChallengeModal() {
  if (
    !gameData.canCreateChallenge ||
    gameData.gameOver ||
    gameData.customChallengeActive
  ) {
    return;
  }

  // تفعيل التحدي المخصص
  gameData.customChallengeActive = true;

  // خصم 5 نقاط من اللاعب
  gameData.humanPoints -= 5;
  updatePointsDisplay();
  updateCustomChallengeButton();

  // إظهار نافذة إنشاء التحدي
  elements.customChallengeModal.classList.add("active");
  playSound("special");
}

function hideCustomChallengeModal() {
  elements.customChallengeModal.classList.remove("active");
  // إذا أغلقت النافذة بدون إنشاء تحدٍ، أعد النقاط
  if (gameData.customChallengeActive && !gameData.currentCustomChallenge) {
    gameData.humanPoints += 5;
    updatePointsDisplay();
    updateCustomChallengeButton();
  }
  gameData.customChallengeActive = false;
}

function createCustomChallenge() {
  // الحصول على القيم من النموذج
  const word = elements.challengeWordInput.value.trim();
  const challengeType = elements.challengeTypeSelect.value;
  const points = parseInt(elements.challengePointsInput.value);

  // الحصول على الخيارات
  const options = [];
  elements.optionInputs.forEach((input) => {
    const optionText = input.value.trim();
    if (optionText) {
      options.push(optionText);
    }
  });

  // الحصول على الفهرس الصحيح
  let correctOptionIndex = 0;
  elements.correctOptionRadios.forEach((radio, index) => {
    if (radio.checked) {
      correctOptionIndex = index;
    }
  });

  // التحقق من المدخلات
  if (!word) {
    alert("يرجى إدخال الكلمة");
    return;
  }

  if (options.length < 2) {
    alert("يرجى إدخال خيارين على الأقل");
    return;
  }

  if (correctOptionIndex >= options.length) {
    alert("يرجى تحديد الإجابة الصحيحة");
    return;
  }

  if (isNaN(points) || points < 1 || points > 20) {
    alert("يرجى إدخال عدد نقاط صحيح بين 1 و 20");
    return;
  }

  // إنشاء كائن التحدي
  const challenge = {
    word,
    challengeType,
    options,
    correctOptionIndex,
    correctAnswer: options[correctOptionIndex],
    points,
    creator: "human",
  };

  // تخزين التحدي الحالي
  gameData.currentCustomChallenge = challenge;

  // إغلاق النافذة
  hideCustomChallengeModal();

  // إظهار رسالة تأكيد
  addAnimationToQueue(() => {
    elements.humanText.textContent = `✨ أنشأت تحدياً خاصاً بـ ${points} نقطة!`;
    elements.humanText.style.color = "#9C27B0";

    elements.aiText.textContent = `✨ ${gameData.humanPlayerName} أنشأ تحدياً خاصاً`;
    elements.aiText.style.color = "#9C27B0";

    playSound("special");
  }, 0);

  // بدء التحدي المخصص
  addAnimationToQueue(() => {
    startCustomChallenge();
  }, 1500);
}

function startCustomChallenge() {
  const challenge = gameData.currentCustomChallenge;

  if (!challenge) return;

  // مسح اللوحات
  clearPanels();

  // إعداد العرض للخصم
  elements.aiText.textContent = `🎯 تحدٍ خاص: ${challenge.challengeType} للكلمة: ${challenge.word}`;
  elements.aiText.style.color = "#9C27B0";
  elements.aiTimer.style.display = "block";
  elements.aiTimer.textContent = "20";

  // إعداد العرض للاعب البشري
  elements.humanText.textContent = `✨ تحدٍ خاص: ${challenge.challengeType} للكلمة: ${challenge.word}`;
  elements.humanText.style.color = "#9C27B0";
  elements.humanTimer.style.display = "block";
  elements.humanTimer.textContent = "20";

  // إظهار الخيارات للخصم
  showCustomChallengeOptionsForAI(challenge);

  // إظهار الخيارات للاعب البشري (للعرض فقط)
  showCustomChallengeOptionsForHuman(challenge);

  // بدء المؤقت
  startCustomChallengeTimer(challenge);
}

function showCustomChallengeOptionsForAI(challenge) {
  elements.aiWordGrid.innerHTML = "";
  setupGridLayout(elements.aiWordGrid, "1fr", "300px");

  challenge.options.forEach((opt, index) => {
    setTimeout(() => {
      const div = createChallengeOption(opt, false);
      div.style.backgroundColor = "#FFF3E0";
      elements.aiWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "0.7";
        div.style.transform = "translateX(0)";
      }, 50);
    }, index * 150);
  });
}

function showCustomChallengeOptionsForHuman(challenge) {
  elements.humanWordGrid.innerHTML = "";
  setupGridLayout(elements.humanWordGrid, "1fr", "300px");

  challenge.options.forEach((opt, index) => {
    setTimeout(() => {
      const div = document.createElement("div");
      div.className = "challenge-option";
      div.textContent = `${index + 1}. ${opt}`;
      div.style.opacity = "0";
      div.style.transform = "translateX(-20px)";
      div.style.padding = "12px";
      div.style.minHeight = "50px";
      div.style.backgroundColor = "#F5F5F5";
      div.style.opacity = "0.7";
      elements.humanWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "0.7";
        div.style.transform = "translateX(0)";
      }, 50);
    }, index * 150);
  });
}

function startCustomChallengeTimer(challenge) {
  let seconds = 20;

  elements.humanTimer.textContent = seconds;
  elements.aiTimer.textContent = seconds;

  startTimerSound();

  clearInterval(gameData.challengeTimerInterval);
  gameData.challengeTimerInterval = setInterval(() => {
    seconds--;

    elements.humanTimer.textContent = seconds;
    elements.aiTimer.textContent = seconds;

    if (seconds <= 5) {
      elements.humanTimer.style.color = "#f44336";
      elements.aiTimer.style.color = "#f44336";
    }

    if (seconds <= 0) {
      clearInterval(gameData.challengeTimerInterval);
      stopTimerSound();

      // انتهى الوقت - الخسران أجاب بشكل خاطئ
      simulateAIResponseToCustomChallenge(challenge, false);
    }
  }, 1000);

  // محاكاة تفكير الخصم
  setTimeout(() => {
    clearInterval(gameData.challengeTimerInterval);
    stopTimerSound();

    // مستوى الصعوبة يحدد فرصة الإجابة الصحيحة
    const success = Math.random() < gameData.aiDifficulty;
    simulateAIResponseToCustomChallenge(challenge, success);
  }, 3000); // الخصم يفكر لمدة 3 ثوانٍ
}

function simulateAIResponseToCustomChallenge(challenge, success) {
  const selectedOption = success
    ? challenge.correctAnswer
    : getRandomWrongOption(challenge);

  // تسليط الضوء على إجابة الخصم
  const aiOptions = elements.aiWordGrid.querySelectorAll(".challenge-option");
  const humanOptions =
    elements.humanWordGrid.querySelectorAll(".challenge-option");

  aiOptions.forEach((opt, index) => {
    if (opt.textContent === selectedOption) {
      if (success) {
        opt.classList.add("correct");
        opt.style.backgroundColor = "#4CAF50";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(76, 175, 80, 0.7)";
        opt.style.transform = "scale(1.02)";
      } else {
        opt.classList.add("incorrect");
        opt.style.backgroundColor = "#f44336";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(244, 67, 54, 0.7)";
        opt.style.transform = "scale(1.02)";
      }
    }

    // تسليط الضوء على الإجابة الصحيحة إذا أخطأ
    if (!success && opt.textContent === challenge.correctAnswer) {
      setTimeout(() => {
        opt.classList.add("correct");
        opt.style.backgroundColor = "#4CAF50";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(76, 175, 80, 0.7)";
      }, 300);
    }
  });

  // تحديث النقاط
  if (success) {
    // الخصم أجاب بشكل صحيح - يأخذ النقاط
    gameData.aiPoints += challenge.points;
    addAnimationToQueue(() => {
      elements.humanText.textContent = `❌ ${gameData.aiPlayerName} أجاب بشكل صحيح! +${challenge.points} نقطة`;
      elements.humanText.style.color = "#f44336";

      elements.aiText.textContent = `✅ أجبت بشكل صحيح! +${challenge.points} نقطة`;
      elements.aiText.style.color = "#4CAF50";

      playSound("correct");
      updatePointsDisplay();
      updateCustomChallengeButton();
    }, 500);
  } else {
    // الخصم أجاب بشكل خاطئ - اللاعب يأخذ النقاط
    gameData.humanPoints += challenge.points;
    addAnimationToQueue(() => {
      elements.humanText.textContent = `🎉 ${gameData.aiPlayerName} أخطأ الإجابة! +${challenge.points} نقطة`;
      elements.humanText.style.color = "#4CAF50";

      elements.aiText.textContent = `❌ أخطأت الإجابة! -${challenge.points} نقطة`;
      elements.aiText.style.color = "#f44336";

      playSound("wrong");
      updatePointsDisplay();
      updateCustomChallengeButton();
    }, 500);
  }

  // الانتقال للجولة التالية
  addAnimationToQueue(() => {
    gameData.currentCustomChallenge = null;
    gameData.customChallengeActive = false;
    endRound();
  }, 2000);
}

function getRandomWrongOption(challenge) {
  const wrongOptions = challenge.options.filter(
    (opt, index) => index !== challenge.correctOptionIndex
  );

  if (wrongOptions.length > 0) {
    return wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
  }
  return challenge.options[0];
}

// ================== Game End Functions ==================
function endRound() {
  addAnimationToQueue(() => {
    gameData.currentRound++;

    const availableWords = getAvailableWords();

    if (availableWords.length >= 2) {
      startNewRound();
    } else {
      endGameDueToNoWords();
    }
  }, 1000);
}

function endGameDueToNoWords() {
  gameData.gameOver = true;

  addAnimationToQueue(() => {
    if (gameData.humanPoints > gameData.aiPoints) {
      gameData.winner = "human";
      elements.humanText.textContent = `🎉 ${gameData.humanPlayerName} فزت!`;
      elements.humanText.style.color = "#4CAF50";
      elements.aiText.textContent = `😢 ${gameData.aiPlayerName} خسر!`;
      elements.aiText.style.color = "#f44336";
      playSound("win");
    } else if (gameData.aiPoints > gameData.humanPoints) {
      gameData.winner = "ai";
      elements.humanText.textContent = `😢 ${gameData.humanPlayerName} خسرت!`;
      elements.humanText.style.color = "#f44336";
      elements.aiText.textContent = `🎉 ${gameData.aiPlayerName} فزت!`;
      elements.aiText.style.color = "#4CAF50";
      playSound("lose");
    } else {
      gameData.winner = null;
      elements.humanText.textContent = "🤝 تعادل!";
      elements.humanText.style.color = "#FF9800";
      elements.aiText.textContent = "🤝 تعادل!";
      elements.aiText.style.color = "#FF9800";
      playSound("think");
    }

    setTimeout(showGameOverModal, 1500);
  }, 500);
}

function checkWin() {
  const wins = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (let w of wins) {
    const [a, b, c] = w;
    if (
      gameData.board[a] &&
      gameData.board[b] &&
      gameData.board[c] &&
      gameData.board[a].player === gameData.board[b].player &&
      gameData.board[a].player === gameData.board[c].player
    ) {
      gameData.winner = gameData.board[a].player;
      gameData.gameOver = true;

      w.forEach((index) => {
        const cell = elements.boardCells[index];
        cell.style.animation = "winning-cell 1s infinite";
        cell.style.boxShadow = "0 0 20px gold";
      });

      if (gameData.winner === "human") {
        gameData.humanPoints += 20;
        addAnimationToQueue(() => {
          elements.humanText.textContent = `🎉 ${gameData.humanPlayerName} فزت! +20 نقطة`;
          elements.humanText.style.color = "#4CAF50";
          elements.aiText.textContent = `😢 ${gameData.aiPlayerName} خسر`;
          elements.aiText.style.color = "#f44336";
          playSound("win");
        }, 500);
      } else {
        gameData.aiPoints += 20;
        addAnimationToQueue(() => {
          elements.humanText.textContent = `😢 ${gameData.humanPlayerName} خسرت`;
          elements.humanText.style.color = "#f44336";
          elements.aiText.textContent = `🎉 ${gameData.aiPlayerName} فزت! +20 نقطة`;
          elements.aiText.style.color = "#4CAF50";
          playSound("lose");
        }, 500);
      }

      updatePointsDisplay();
      updateCustomChallengeButton();

      elements.humanTimer.style.display = "none";
      elements.aiTimer.style.display = "none";

      setTimeout(showGameOverModal, 2000);
      return true;
    }
  }
  return false;
}

function checkDraw() {
  if (gameData.board.every((c) => c !== null)) {
    gameData.gameOver = true;
    gameData.humanPoints += 2;
    gameData.aiPoints += 2;

    elements.boardCells.forEach((cell) => {
      cell.style.animation = "draw-cell 1s infinite";
      cell.style.boxShadow = "0 0 15px var(--warning)";
    });

    addAnimationToQueue(() => {
      elements.humanText.textContent = "🤝 تعادل! +2 نقطة لكل لاعب";
      elements.humanText.style.color = "#FF9800";
      elements.aiText.textContent = "🤝 تعادل! +2 نقطة لكل لاعب";
      elements.aiText.style.color = "#FF9800";
      playSound("think");
    }, 500);

    updatePointsDisplay();
    updateCustomChallengeButton();

    elements.humanTimer.style.display = "none";
    elements.aiTimer.style.display = "none";

    setTimeout(showGameOverModal, 2000);
    return true;
  }
  return false;
}

// ================== UI Functions ==================
function updatePointsDisplay() {
  elements.aiPointsValue.style.transform = "scale(1.2)";
  elements.humanPointsValue.style.transform = "scale(1.2)";

  elements.aiPointsValue.textContent = `$${gameData.aiPoints}`;
  elements.humanPointsValue.textContent = `$${gameData.humanPoints}`;

  setTimeout(() => {
    elements.aiPointsValue.style.transition = "transform 0.3s ease";
    elements.humanPointsValue.style.transition = "transform 0.3s ease";
    elements.aiPointsValue.style.transform = "scale(1)";
    elements.humanPointsValue.style.transform = "scale(1)";
  }, 300);
}

function showGameOverModal() {
  if (gameData.winner === "human") {
    elements.winnerText.textContent = `🎉 ${gameData.humanPlayerName} فزت!`;
    elements.winnerText.style.color = "#4CAF50";
  } else if (gameData.winner === "ai") {
    elements.winnerText.textContent = `😢 ${gameData.aiPlayerName} فاز!`;
    elements.winnerText.style.color = "#f44336";
  } else {
    elements.winnerText.textContent = "🤝 تعادل!";
    elements.winnerText.style.color = "#FF9800";
  }

  elements.finalScore.textContent = `${gameData.humanPlayerName} ${gameData.humanPoints} - ${gameData.aiPlayerName} ${gameData.aiPoints}`;
  elements.gameOverModal.style.display = "flex";
  elements.gameOverModal.style.opacity = "0";

  setTimeout(() => {
    elements.gameOverModal.style.transition = "opacity 0.5s ease";
    elements.gameOverModal.style.opacity = "1";
    elements.gameOverModal.classList.add("active");
  }, 100);
}

// ================== Helper Functions ==================
function randomChallenge() {
  return gameData.challengeTypes[
    Math.floor(Math.random() * gameData.challengeTypes.length)
  ];
}

function getRandomWords(count, exclude) {
  const words = Object.keys(gameData.wordDatabase).filter(
    (w) => !exclude.includes(w)
  );
  return shuffleArray(words).slice(0, count);
}

function getRandomMeanings(count, excludeWord) {
  const words = Object.keys(gameData.wordDatabase).filter(
    (w) => w !== excludeWord
  );
  return shuffleArray(words)
    .slice(0, count)
    .map((w) => gameData.wordDatabase[w].meaning);
}

function shuffleArray(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

function increaseAIDifficulty() {
  gameData.aiDifficulty += 0.05;
  if (gameData.aiDifficulty > gameData.maxDifficulty) {
    gameData.aiDifficulty = gameData.maxDifficulty;
  }
}

// ================== Event Listeners ==================
elements.boardCells.forEach((cell, index) => {
  cell.addEventListener("click", () => placeWord(index));

  cell.addEventListener("mouseenter", () => {
    if (
      !cell.classList.contains("human-cell") &&
      !cell.classList.contains("ai-cell") &&
      gameData.waitingForPlacement
    ) {
      cell.style.transform = "scale(1.05)";
      cell.style.transition = "transform 0.2s ease";
      cell.style.backgroundColor = "#f0f8ff";
    }
  });

  cell.addEventListener("mouseleave", () => {
    if (
      !cell.classList.contains("human-cell") &&
      !cell.classList.contains("ai-cell")
    ) {
      cell.style.transform = "scale(1)";
      cell.style.backgroundColor = "";
    }
  });
});

if (elements.playAgainBtn) {
  elements.playAgainBtn.onclick = () => {
    elements.gameOverModal.style.opacity = "0";
    setTimeout(() => {
      elements.gameOverModal.classList.remove("active");
      elements.gameOverModal.style.display = "none";
      initGame();
    }, 500);
  };
}

// Custom Challenge Event Listeners
if (elements.customChallengeBtn) {
  elements.customChallengeBtn.addEventListener(
    "click",
    showCustomChallengeModal
  );
}

if (elements.createChallengeBtn) {
  elements.createChallengeBtn.addEventListener("click", createCustomChallenge);
}

if (elements.cancelChallengeBtn) {
  elements.cancelChallengeBtn.addEventListener(
    "click",
    hideCustomChallengeModal
  );
}

// ================== Start Game ==================
showBothPanels();

// Add CSS animations
const style = document.createElement("style");
style.textContent = `
    @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.02); }
        100% { transform: scale(1); }
    }
    
    @keyframes winning-cell {
        0% { box-shadow: 0 0 10px gold; }
        50% { box-shadow: 0 0 20px gold; }
        100% { box-shadow: 0 0 10px gold; }
    }
    
    @keyframes draw-cell {
        0% { box-shadow: 0 0 10px var(--warning); }
        50% { box-shadow: 0 0 15px var(--warning); }
        100% { box-shadow: 0 0 10px var(--warning); }
    }
    
    .word-item {
        transition: all 0.3s ease;
        border-radius: 8px;
        margin: 2px;
    }
    
    .word-item:hover {
        transform: scale(1.02);
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    
    .challenge-option:hover {
        transform: scale(1.02) !important;
    }
    
    .word-item.selected {
        background-color: var(--primary) !important;
        color: white !important;
        box-shadow: 0 4px 12px rgba(33, 150, 243, 0.5) !important;
    }
    
    .correct {
        background-color: #4CAF50 !important;
        color: white !important;
        box-shadow: 0 4px 12px rgba(76, 175, 80, 0.7) !important;
    }
    
    .incorrect {
        background-color: var(--danger) !important;
        color: white !important;
        box-shadow: 0 4px 12px rgba(244, 67, 54, 0.7) !important;
    }
    
    .word-in-cell {
        font-size: 18px;
        font-weight: bold;
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;
        text-align: center;
    }
    
    .board-cell {
        transition: all 0.3s ease;
    }
    
    .human-cell {
        background-color: #E3F2FD !important;
        color: #1976D2 !important;
    }
    
    .ai-cell {
        background-color: #FFEBEE !important;
        color: #D32F2F !important;
    }
    
    /* Custom Challenge Modal Styles */
    .custom-challenge-form {
        background: white;
        padding: 20px;
        border-radius: 10px;
        box-shadow: 0 0 20px rgba(0,0,0,0.2);
        max-width: 500px;
        width: 90%;
        margin: auto;
    }
    
    .form-group {
        margin-bottom: 15px;
    }
    
    .form-group label {
        display: block;
        margin-bottom: 5px;
        font-weight: bold;
        color: #333;
    }
    
    .form-group input, .form-group select {
        width: 100%;
        padding: 10px;
        border: 1px solid #ddd;
        border-radius: 5px;
        font-size: 16px;
    }
    
    .option-group {
        background: #f9f9f9;
        padding: 10px;
        border-radius: 5px;
        margin-bottom: 10px;
    }
    
    .option-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 5px;
    }
    
    .option-text {
        width: calc(100% - 30px);
        padding: 8px;
        border: 1px solid #ddd;
        border-radius: 3px;
    }
    
    .correct-option {
        display: flex;
        align-items: center;
        margin-top: 5px;
    }
    
    .correct-option input {
        margin-right: 8px;
    }
    
    .modal-buttons {
        display: flex;
        gap: 10px;
        margin-top: 20px;
    }
    
    .modal-buttons button {
        flex: 1;
        padding: 12px;
        border: none;
        border-radius: 5px;
        font-size: 16px;
        cursor: pointer;
        transition: all 0.3s ease;
    }
    
    .modal-buttons button:first-child {
        background: linear-gradient(135deg, var(--primary), var(--primary-hover));
        color: white;
    }
    
    .modal-buttons button:last-child {
        background: #f5f5f5;
        color: #333;
    }
    
    .modal-buttons button:hover:first-child {
        background: linear-gradient(135deg, var(--primary-hover), var(--primary));
    }
    
    .modal-buttons button:hover:last-child {
        background: #e0e0e0;
    }
    
    #custom-challenge-btn {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1000;
        background: linear-gradient(135deg, var(--ai), rgba(124,58,237,0.9));
        color: white;
        border: none;
        border-radius: 50px;
        padding: 12px 24px;
        font-size: 14px;
        cursor: pointer;
        box-shadow: 0 4px 15px rgba(156, 39, 176, 0.3);
        transition: all 0.3s ease;
    }
    
    #custom-challenge-btn:hover {
        background: linear-gradient(135deg, #7B1FA2, #6A1B9A);
        box-shadow: 0 6px 20px rgba(156, 39, 176, 0.4);
        transform: translateY(-2px);
    }
    
    #custom-challenge-btn:disabled {
        background: #ccc;
        cursor: not-allowed;
        transform: none;
        box-shadow: none;
    }
    
    .modal-overlay {
        display: none;
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.7);
        z-index: 2000;
        justify-content: center;
        align-items: center;
    }
    
    .modal-overlay.active {
        display: flex;
    }
`;
document.head.appendChild(style);

// Initialize custom challenge button state
if (elements.customChallengeBtn) {
  updateCustomChallengeButton();
}
