// ================== 1. دوال المساعدة الأساسية ==================
function safeGetElement(id, parent = document) {
  try {
    return parent.getElementById(id);
  } catch (e) {
    console.warn(`⚠️ لا يمكن العثور على العنصر: #${id}`);
    return null;
  }
}

// معالج أخطاء مبسط
if (typeof window !== "undefined") {
  window.onerror = function (message, source, lineno, colno, error) {
    if (message && message.toString().includes("Script error")) return true;
    console.warn("📌 تم التعامل مع خطأ:", { message: message?.toString().substring(0, 100), source, lineno });
    return true;
  };
}

// ================== 2. تعريف عناصر DOM ==================
const elements = {};

function initializeElements() {
  elements.gameContainer = safeGetElement("gameContainer");
  elements.introScreen = safeGetElement("introScreen");
  elements.boardCells = document.querySelectorAll(".board-cell");
  elements.humanPoints = safeGetElement("human-points");
  elements.aiPoints = safeGetElement("ai-points");
  elements.humanWord = safeGetElement("human-word");
  elements.aiWord = safeGetElement("ai-word");
  elements.humanWordGrid = safeGetElement("player1-word-grid");
  elements.aiWordGrid = safeGetElement("player2-word-grid");
  elements.humanText = safeGetElement("player1-challenge-text");
  elements.aiText = safeGetElement("player2-challenge-text");
  elements.humanTimerBox = safeGetElement("human-timer-box");
  elements.aiTimerBox = safeGetElement("ai-timer-box");
  elements.challengeTypeModal = safeGetElement("challengeTypeModal");
  elements.gameOverModal = safeGetElement("gameOverModal");
  elements.winnerText = safeGetElement("winner-text");
  elements.resultMessage = safeGetElement("result-message");
  elements.finalHumanScore = safeGetElement("final-human-score");
  elements.finalAiScore = safeGetElement("final-ai-score");
}

// ================== 3. بيانات اللعبة ==================
const gameData = {
  wordDatabase: {
    لعب: { plural: "لاعبون", singular: "لاعب", antonym: "راحة", meaning: "نشاط يتم ممارستة فى وقت الراحة", difficulty: "easy" },
    زهقا: { plural: "زالوا", singular: "انتهى", antonym: "مازال", meaning: "فاضت روحة", difficulty: "easy" },
    فؤاد: { plural: "افئدة", singular: "فؤاد", antonym: "عناد", meaning: "قلب", difficulty: "medium" },
    جوي: { plural: "جويات", singular: "جوي", antonym: "أرضي", meaning: "متعلق بالجو أو الهواء", difficulty: "medium" },
    حيوي: { plural: "حيويات", singular: "حيوي", antonym: "ميت", meaning: "مليء بالحياة والنشاط", difficulty: "hard" },
    بري: { plural: "بريات", singular: "بري", antonym: "بحري", meaning: "متعلق بالبر أو اليابسة", difficulty: "hard" },
    نبتة: { plural: "نبتات", singular: "نبتة", antonym: "حيوان", meaning: "نبات صغير", difficulty: "hard" },
    تجلى: { plural: "متجلون", singular: "متجلى", antonym: "اختفى", meaning: "الشى الذىْ يظهر", difficulty: "hard" },
    سريع: { plural: "سراع", singular: "سريع", antonym: "بطيء", meaning: "ذي سرعة عالية", difficulty: "easy" },
    كبير: { plural: "كبار", singular: "كبير", antonym: "صغير", meaning: "ذو حجم عال", difficulty: "easy" },
    سماء: { plural: "سماوات", singular: "سماء", antonym: "أرض", meaning: "ما علاك فأظلك", difficulty: "medium" },
    كتاب: { plural: "كتب", singular: "كتاب", antonym: "جهل", meaning: "مجموعة من الصحف المكتوبة", difficulty: "easy" },
    بحر: { plural: "بحار", singular: "بحر", antonym: "يابسة", meaning: "تجمع كبير للمياه المالحة", difficulty: "easy" },
    جبل: { plural: "جبال", singular: "جبل", antonym: "سهل", meaning: "كتلة صخرية مرتفعة", difficulty: "medium" },
    نور: { plural: "أنوار", singular: "نور", antonym: "ظلام", meaning: "الضياء الذي يبدد العتمة", difficulty: "easy" }
  },
  currentPlayer: "human", // 'human' = Player 1, 'ai' = Player 2 (reusing keys for compatibility)
  board: Array(9).fill(null),
  humanPoints: 0,
  aiPoints: 0,
  humanWord: "",
  aiWord: "",
  selectedWord: "",
  waitingForPlacement: false,
  placedWords: [],
  gameOver: false,
  challengePhase: false,
  currentChallengeType: "",
  currentChallengeWord: "",
  currentChallengeAnswer: "",
  currentChallengeOptions: [],
  humanTimer: 20,
  aiTimer: 20,
  timerInterval: null,
  potentialWin: false,
  challengeForWin: false,
  potentialWinWord: ""
};

// ================== 4. إدارة الصوت ==================
const SoundManager = {
  sounds: {
    click: new Audio("./Audio/click_word.mp3"),
    place: new Audio("./Audio/click_board .mp3"),
    correct: new Audio("./Audio/success_answer.mp3"),
    wrong: new Audio("./Audio/wrong_answer.mp3"),
    win: new Audio("./Audio/you-win-sfx-442128.mp3"),
    draw: new Audio("./Audio/draw.mp3"),
    timer: new Audio("./Audio/timer.mp3")
  },
  play(name) {
    const s = this.sounds[name];
    if (s) { s.currentTime = 0; s.play().catch(() => {}); }
  }
};

// ================== 5. منطق اللعبة الأساسي ==================
function startGame() {
  initializeElements();
  gameData.board = Array(9).fill(null);
  gameData.humanPoints = 0;
  gameData.aiPoints = 0;
  gameData.placedWords = [];
  gameData.gameOver = false;
  gameData.currentPlayer = "human";
  updatePointsDisplay();
  startNewRound();
}

function startNewRound() {
  gameData.challengePhase = false;
  gameData.waitingForPlacement = false;
  gameData.selectedWord = "";
  gameData.humanWord = "";
  gameData.aiWord = "";
  
  clearPanels();
  stopTimer();
  
  if (gameData.currentPlayer === "human") {
    elements.humanText.textContent = "اللاعب 1: اختر كلمة وضعها في اللوحة";
    elements.aiText.textContent = "اللاعب 2: انتظر دور خصمك";
    showWordSelection("human");
  } else {
    elements.aiText.textContent = "اللاعب 2: اختر كلمة وضعها في اللوحة";
    elements.humanText.textContent = "اللاعب 1: انتظر دور خصمك";
    showWordSelection("ai");
  }
}

function showWordSelection(player) {
  const grid = player === "human" ? elements.humanWordGrid : elements.aiWordGrid;
  grid.innerHTML = "";
  
  const allWords = Object.keys(gameData.wordDatabase).filter(w => !gameData.placedWords.includes(w));
  const shuffled = allWords.sort(() => 0.5 - Math.random()).slice(0, 6);
  
  shuffled.forEach(word => {
    const div = document.createElement("div");
    div.className = "word-item";
    div.textContent = word;
    div.onclick = () => selectWord(word, player, div);
    grid.appendChild(div);
  });
}

function selectWord(word, player, el) {
  if (gameData.currentPlayer !== player || gameData.challengePhase) return;
  
  SoundManager.play("click");
  gameData.selectedWord = word;
  gameData.waitingForPlacement = true;
  
  const grid = player === "human" ? elements.humanWordGrid : elements.aiWordGrid;
  grid.querySelectorAll(".word-item").forEach(item => item.classList.remove("selected"));
  el.classList.add("selected");
  
  const text = player === "human" ? elements.humanText : elements.aiText;
  text.textContent = `اخترت "${word}". انقر على خلية فارغة في اللوحة.`;
}

function handleCellClick(index) {
  if (!gameData.waitingForPlacement || gameData.board[index] !== null || gameData.gameOver) return;
  
  const word = gameData.selectedWord;
  gameData.board[index] = { word, player: gameData.currentPlayer };
  gameData.placedWords.push(word);
  
  const cell = elements.boardCells[index];
  cell.textContent = word;
  cell.classList.add(gameData.currentPlayer === "human" ? "human-cell" : "ai-cell");
  
  SoundManager.play("place");
  gameData.waitingForPlacement = false;
  
  if (gameData.currentPlayer === "human") {
    gameData.humanWord = word;
    elements.humanWord.textContent = word;
  } else {
    gameData.aiWord = word;
    elements.aiWord.textContent = word;
  }
  
  checkWinCondition(index);
}

function checkWinCondition(lastIndex) {
  const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  let isWin = false;
  
  for (let combo of wins) {
    const [a, b, c] = combo;
    if (gameData.board[a] && gameData.board[b] && gameData.board[c] &&
        gameData.board[a].player === gameData.board[b].player &&
        gameData.board[a].player === gameData.board[c].player) {
      isWin = true;
      gameData.potentialWin = true;
      gameData.potentialWinWord = gameData.board[a].word;
      break;
    }
  }
  
  if (isWin) {
    gameData.challengeForWin = true;
    startChallengePhase(true);
  } else if (gameData.board.every(c => c !== null)) {
    checkDraw();
  } else {
    startChallengePhase(false);
  }
}

function startChallengePhase(isWinChallenge) {
  gameData.challengePhase = true;
  const challenger = gameData.currentPlayer;
  const opponent = challenger === "human" ? "ai" : "human";
  const wordToChallenge = challenger === "human" ? gameData.humanWord : gameData.aiWord;
  
  gameData.currentChallengeWord = wordToChallenge;
  
  const challengerText = challenger === "human" ? elements.humanText : elements.aiText;
  challengerText.textContent = "اختر نوع التحدي لخصمك";
  
  elements.challengeTypeModal.classList.add("active");
  
  const typeButtons = elements.challengeTypeModal.querySelectorAll(".type-btn");
  typeButtons.forEach(btn => {
    btn.onclick = () => {
      gameData.currentChallengeType = btn.dataset.type;
      elements.challengeTypeModal.classList.remove("active");
      setupChallengeOptions(opponent, wordToChallenge, gameData.currentChallengeType);
    };
  });
}

function setupChallengeOptions(target, word, type) {
  const data = gameData.wordDatabase[word];
  let correct = "";
  if (type === "معنى") correct = data.meaning;
  else if (type === "مضاد") correct = data.antonym;
  else if (type === "مفرد") correct = data.singular;
  else if (type === "جمع") correct = data.plural;
  
  gameData.currentChallengeAnswer = correct;
  
  // جلب خيارات خاطئة
  const allMeanings = Object.values(gameData.wordDatabase).map(d => d.meaning);
  const allAntonyms = Object.values(gameData.wordDatabase).map(d => d.antonym);
  const allSingulars = Object.values(gameData.wordDatabase).map(d => d.singular);
  const allPlurals = Object.values(gameData.wordDatabase).map(d => d.plural);
  
  let pool = [];
  if (type === "معنى") pool = allMeanings;
  else if (type === "مضاد") pool = allAntonyms;
  else if (type === "مفرد") pool = allSingulars;
  else if (type === "جمع") pool = allPlurals;
  
  const wrong = pool.filter(v => v !== correct).sort(() => 0.5 - Math.random()).slice(0, 2);
  const options = [correct, ...wrong].sort(() => 0.5 - Math.random());
  
  displayChallenge(target, word, type, options);
}

function displayChallenge(target, word, type, options) {
  const targetGrid = target === "human" ? elements.humanWordGrid : elements.aiWordGrid;
  const targetText = target === "human" ? elements.humanText : elements.aiText;
  
  targetGrid.innerHTML = "";
  targetText.textContent = `تحدي: ما هو ${type} للكلمة "${word}"؟`;
  
  options.forEach(opt => {
    const div = document.createElement("div");
    div.className = "word-item";
    div.textContent = opt;
    div.onclick = () => checkAnswer(opt, target);
    targetGrid.appendChild(div);
  });
  
  startTimer(target, 20);
}

function checkAnswer(answer, player) {
  stopTimer();
  const isCorrect = answer === gameData.currentChallengeAnswer;
  
  if (isCorrect) {
    SoundManager.play("correct");
    if (player === "human") gameData.humanPoints += 5; else gameData.aiPoints += 5;
    updatePointsDisplay();
    
    if (gameData.challengeForWin) {
      endGame(player);
    } else {
      switchTurn();
    }
  } else {
    SoundManager.play("wrong");
    if (gameData.challengeForWin) {
      // إذا أخطأ في تحدي الفوز، نزيل الكلمة ونكمل
      removeWord(gameData.potentialWinWord, gameData.currentPlayer);
      gameData.challengeForWin = false;
      gameData.potentialWin = false;
      switchTurn();
    } else {
      switchTurn();
    }
  }
}

function switchTurn() {
  gameData.currentPlayer = gameData.currentPlayer === "human" ? "ai" : "human";
  startNewRound();
}

function removeWord(word, player) {
  const index = gameData.board.findIndex(c => c && c.word === word && c.player === player);
  if (index !== -1) {
    gameData.board[index] = null;
    elements.boardCells[index].textContent = "";
    elements.boardCells[index].classList.remove("human-cell", "ai-cell");
  }
}

function startTimer(target, seconds) {
  stopTimer();
  let timeLeft = seconds;
  const timerBox = target === "human" ? elements.humanTimerBox : elements.aiTimerBox;
  timerBox.textContent = timeLeft;
  
  gameData.timerInterval = setInterval(() => {
    timeLeft--;
    timerBox.textContent = timeLeft;
    if (timeLeft <= 5) SoundManager.play("timer");
    if (timeLeft <= 0) {
      stopTimer();
      handleTimeout(target);
    }
  }, 1000);
}

function stopTimer() {
  if (gameData.timerInterval) clearInterval(gameData.timerInterval);
}

function handleTimeout(target) {
  if (gameData.challengeForWin) {
    removeWord(gameData.potentialWinWord, gameData.currentPlayer);
    gameData.challengeForWin = false;
    gameData.potentialWin = false;
    switchTurn();
  } else {
    if (target === "human") gameData.humanPoints = Math.max(0, gameData.humanPoints - 2);
    else gameData.aiPoints = Math.max(0, gameData.aiPoints - 2);
    updatePointsDisplay();
    switchTurn();
  }
}

function checkDraw() {
  if (gameData.humanPoints === gameData.aiPoints) {
    showGameOver("draw");
  } else {
    const winner = gameData.humanPoints > gameData.aiPoints ? "human" : "ai";
    showGameOver(winner);
  }
}

function endGame(winner) {
  gameData.gameOver = true;
  showGameOver(winner);
}

function showGameOver(winner) {
  elements.gameOverModal.classList.add("active");
  elements.finalHumanScore.textContent = gameData.humanPoints;
  elements.finalAiScore.textContent = gameData.aiPoints;
  
  if (winner === "draw") {
    elements.winnerText.textContent = "تعادل!";
    elements.resultMessage.textContent = "النقاط متساوية بين اللاعبين.";
    SoundManager.play("draw");
  } else {
    const winnerName = winner === "human" ? "اللاعب 1" : "اللاعب 2";
    elements.winnerText.textContent = `فاز ${winnerName}!`;
    elements.resultMessage.textContent = "تهانينا للفائز!";
    SoundManager.play("win");
  }
}

function updatePointsDisplay() {
  elements.humanPoints.textContent = `$${gameData.humanPoints}`;
  elements.aiPoints.textContent = `$${gameData.aiPoints}`;
}

function clearPanels() {
  elements.humanWordGrid.innerHTML = "";
  elements.aiWordGrid.innerHTML = "";
}

// ================== 6. التهيئة عند التحميل ==================
document.addEventListener("DOMContentLoaded", () => {
  initializeElements();
  
  const closeBtn = safeGetElement("close");
  if (closeBtn) {
    closeBtn.onclick = () => {
      elements.introScreen.style.display = "none";
      elements.gameContainer.style.display = "flex";
      startGame();
    };
  }
  
  elements.boardCells.forEach((cell, index) => {
    cell.onclick = () => handleCellClick(index);
  });
});
