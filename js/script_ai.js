function safeGetElement(id, parent = document) {
  try {
    return parent.getElementById(id);
  } catch (e) {
    console.warn(`⚠️ لا يمكن العثور على العنصر: #${id}`);
    return null;
  }
}

// معالج أخطاء واحد مبسط
if (typeof window !== "undefined") {
  const originalErrorHandler = window.onerror;

  window.onerror = function (message, source, lineno, colno, error) {
    // تجاهل أخطاء "Script error." العامة
    if (message && message.toString().includes("Script error")) {
      return true;
    }

    console.warn("📌 تم التعامل مع خطأ:", {
      message: message?.toString().substring(0, 100),
      source,
      lineno,
      colno,
    });

    // إذا كان هناك معالج أصلي، استدعاه
    if (typeof originalErrorHandler === "function") {
      return originalErrorHandler(message, source, lineno, colno, error);
    }

    return true; // منع عرض الخطأ في المتصفح
  };

  // معالج لرفض Promise
  window.addEventListener("unhandledrejection", function (event) {
    console.warn(
      "📌 Promise مرفوض:",
      event.reason?.toString().substring(0, 100),
    );
    event.preventDefault();
  });
}
// تهيئة اللعبة (نُقلت للأسفل للتجميع حسب التسلسل المطلوب)
// initializeGame moved to bottom

// ================== 2. تعريف عناصر DOM ==================
// DOM Elements
const elements = {
  // سيتم تهيئتها ديناميكيًا
};

// ================== شاشة اختيار المستوى ==================
function showLevelSelectionScreen() {
  try {
    // تحميل التقدم أولاً للتأكد من أن لدينا البيانات الحقيقية
    loadProgressFromLocalStorage();

    const currentLevel = gameData.levelSystem.human.level;
    const currentXP = gameData.levelSystem.human.xp;

    console.log(
      `🎮 عرض شاشة المستويات - المستوى الحالي: ${currentLevel}, XP: ${currentXP}`,
    );

    // إنشاء شاشة اختيار المستوى إذا لم تكن موجودة
    if (!safeGetElement("levelSelectionModal")) {
      const levelModal = document.createElement("div");
      levelModal.id = "levelSelectionModal";
      levelModal.className = "modal level-selection-modal";
      levelModal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h2>🎮 اختر مستواك</h2>
            <p class="modal-subtitle ms-auto mb-2">مستواك الحالي: <span style="color: black; font-weight: bold;">${currentLevel}</span></p>
          </div>
          
          <div class="modal-body">
            <!-- معلومات اللاعب الحالية -->
            <div class="player-current-info">
              <div class="info-card">
                <div class="info-content">
                  <div class="info-title">معلومات اللاعب</div>
                  <div class="info-details">
                    <div class="detail-item">
                      <span class="detail-label">المستوى:</span>
                      <span class="detail-value level-${currentLevel}">${currentLevel} (${getLevelName(currentLevel)})</span>
                    </div>
                    <div class="detail-item">
                      <span class="detail-label">XP الحالي:</span>
                      <span class="detail-value">${currentXP} XP</span>
                    </div>
                    <div class="detail-item">
                      <span class="detail-label">XP للترقية:</span>
                      <span class="detail-value">${getXPForNextLevel(currentLevel) - currentXP} XP</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div class="selection-instruction">
              <p>📝 اختر المستوى المناسب لك. المستويات <span style="color: var(--success);">الخضراء</span> مفتوحة، <span style="color: var(--danger);">الحمراء</span> مقفلة.</p>
            </div>
            
            <div class="level-selection-grid" id="level-selection-grid">
              <!-- سيتم ملؤها ديناميكياً -->
            </div>
            
            <div class="level-description" id="level-description">
              <h3>المستوى ${currentLevel}: ${getLevelName(currentLevel)}</h3>
              <div class="level-progress">
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${(currentXP / getXPForNextLevel(currentLevel)) * 100}%"></div>
                </div>
                <div class="progress-text">${currentXP} / ${getXPForNextLevel(currentLevel)} XP</div>
              </div>
            </div>
            
            <div class="level-stats">
              <div class="stat">
                <span class="stat-label">المستويات المفتوحة</span>
                <span class="stat-value" id="unlocked-count">0</span>
              </div>
              <div class="stat">
                <span class="stat-label">المستويات المقفلة</span>
                <span class="stat-value" id="locked-count">0</span>
              </div>
              <div class="stat">
                <span class="stat-label">أقصى مستوى</span>
                <span class="stat-value" id="max-unlocked">1</span>
              </div>
            </div>
          </div>
          
          <div class="modal-footer">
            <button id="start-current-level" class="modal-btn primary">
              <i class="fas fa-play-circle"></i> ابدأ بالمستوى الحالي (${currentLevel})
            </button>
            <button id="start-with-level" class="modal-btn success" style="display:none;">
              <i class="fas fa-flag"></i> ابدأ بالمستوى المختار
            </button>
            <button id="load-saved-progress" class="modal-btn secondary">
              <i class="fas fa-history"></i> استمر من آخر تقدم
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(levelModal);
      elements.levelSelectionModal = levelModal;
    }

    // ملء خيارات المستويات
    const levelGrid = document.getElementById("level-selection-grid");
    if (levelGrid) {
      levelGrid.innerHTML = "";

      let unlockedCount = 0;
      let lockedCount = 0;
      let maxUnlocked = 1;

      // ***** التعديل: عرض المستويات حسب حالة القفل *****
      for (let level = 1; level <= 20; level++) {
        const levelCard = document.createElement("div");
        levelCard.className = "level-card";
        levelCard.dataset.level = level;

        const levelSettings =
          gameData.levelDifficultySettings[level] ||
          gameData.levelDifficultySettings[1];

        // ***** التعديل: حساب إذا كان المستوى مفتوحاً *****
        const isUnlocked = isLevelUnlocked(level);

        if (isUnlocked) {
          unlockedCount++;
          maxUnlocked = Math.max(maxUnlocked, level);
          levelCard.classList.add("unlocked");
        } else {
          lockedCount++;
          levelCard.classList.add("locked");
        }

        // ***** التعديل: إذا كان المستوى الحالي *****
        if (level === currentLevel) {
          levelCard.classList.add("current");
        }

        levelCard.innerHTML = `
          <div class="level-number">${level}</div>
          <div class="level-difficulty">
            <span class="difficulty-badge difficulty-${levelSettings.availableWordTypes[0]}">
              ${getDifficultyIcon(levelSettings.availableWordTypes[0])}
            </span>
          </div>
          <div class="level-info">
            <div class="level-name">${getLevelName(level)}</div>
            <div class="level-status">
              ${
                isUnlocked
                  ? `<span class="status-unlocked">🔓 مفتوح</span>`
                  : `<span class="status-locked">🔒 مقفل</span>`
              }
            </div>
          </div>
          ${level === currentLevel ? '<div class="current-indicator">📍</div>' : ""}
        `;

        // ***** التعديل: إضافة حدث النقر فقط إذا كان مفتوحاً *****
        if (isUnlocked) {
          levelCard.addEventListener("click", () => {
            selectLevel(level, levelCard);
          });
          levelCard.style.cursor = "pointer";
        } else {
          levelCard.style.cursor = "not-allowed";
          levelCard.title = `تحتاج ${calculateXPForLevel(level) - currentXP} XP لفتح هذا المستوى`;
        }

        levelGrid.appendChild(levelCard);
      }

      // تحديث الإحصائيات
      document.getElementById("unlocked-count").textContent = unlockedCount;
      document.getElementById("locked-count").textContent = lockedCount;
      document.getElementById("max-unlocked").textContent = maxUnlocked;

      // ***** التعديل: تحديد المستوى الحالي تلقائياً *****
      const currentLevelCard = levelGrid.querySelector(`.level-card.current`);
      if (currentLevelCard) {
        selectLevel(currentLevel, currentLevelCard);
      } else {
        // إذا لم يكن المستوى الحالي مفتوحاً، حدد آخر مستوى مفتوح
        const unlockedCards = levelGrid.querySelectorAll(
          ".level-card.unlocked",
        );
        if (unlockedCards.length > 0) {
          const lastUnlockedCard = unlockedCards[unlockedCards.length - 1];
          const lastUnlockedLevel = parseInt(lastUnlockedCard.dataset.level);
          selectLevel(lastUnlockedLevel, lastUnlockedCard);
        }
      }
    }

    // إضافة أحداث الأزرار
    const startCurrentButton = document.getElementById("start-current-level");
    const startWithLevelButton = document.getElementById("start-with-level");
    const loadButton = document.getElementById("load-saved-progress");

    if (startCurrentButton) {
      startCurrentButton.onclick = () => {
        elements.levelSelectionModal.classList.remove("active");
        setTimeout(() => {
          initGame(currentLevel); // بدء بالمستوى الحالي
        }, 300);
      };
    }

    if (startWithLevelButton) {
      startWithLevelButton.onclick = () => {
        const selectedLevel = parseInt(elements.selectedLevel || currentLevel);
        elements.levelSelectionModal.classList.remove("active");
        setTimeout(() => {
          initGame(selectedLevel);
        }, 300);
      };
    }

    if (loadButton) {
      loadButton.onclick = () => {
        elements.levelSelectionModal.classList.remove("active");
        setTimeout(() => {
          initGame(currentLevel); // استمرار بالمستوى الحالي
        }, 300);
      };
    }

    // إظهار الشاشة
    elements.levelSelectionModal.classList.add("active");
  } catch (e) {
    console.error("❌ خطأ في عرض شاشة اختيار المستوى:", e);
    // إذا فشلت، ابدأ بالمستوى الحالي
    setTimeout(() => {
      initGame(gameData.levelSystem.human.level);
    }, 500);
  }
}

// ***** دالة جديدة: التحقق إذا كان المستوى مفتوحاً *****
function isLevelUnlocked(level) {
  const currentXP = gameData.levelSystem.human.xp;
  const requiredXP = calculateXPForLevel(level);
  return level === 1 || currentXP >= requiredXP;
}

function selectLevel(level, element) {
  const currentXP = gameData.levelSystem.human.xp;
  const isUnlocked = isLevelUnlocked(level);

  if (!isUnlocked) {
    const neededXP = calculateXPForLevel(level) - currentXP;
    console.warn(`⚠️ المستوى ${level} مقفل! تحتاج ${neededXP} XP إضافية`);

    // إظهار رسالة توضيحية
    const description = document.getElementById("level-description");
    if (description) {
      description.innerHTML = `
        <div class="locked-level-info">
          <h3 style="color: var(--danger);">🔒 المستوى ${level} مقفل</h3>
          <div class="locked-details">
            <p><strong>المستوى الحالي:</strong> ${gameData.levelSystem.human.level}</p>
            <p><strong>XP لديك:</strong> ${currentXP} XP</p>
            <p><strong>XP مطلوب للمستوى ${level}:</strong> ${calculateXPForLevel(level)} XP</p>
            <p style="color: var(--warning); font-weight: bold;">
              تحتاج ${neededXP} XP إضافية لفتح هذا المستوى!
            </p>
          </div>
          <div class="unlock-tips">
            <p><strong>🎯 نصائح لكسب XP:</strong></p>
            <ul>
              <li>فز في المباريات (+100 XP للفوز)</li>
              <li>أجب على التحديات بشكل صحيح (+5 XP لكل تحدٍ)</li>
              <li>أكمل التحدي النهائي (+100 XP)</li>
              <li>ارفع من مستواك (+50 XP لكل مستوى)</li>
            </ul>
          </div>
        </div>
      `;
    }
    return false;
  }

  // إلغاء تحديد جميع المستويات
  document.querySelectorAll(".level-card").forEach((card) => {
    card.classList.remove("selected");
  });

  // تحديد المستوى المختار
  if (element) {
    element.classList.add("selected");
  }

  elements.selectedLevel = level;

  // إظهار زر البدء بالمستوى المختار
  const startWithLevelButton = document.getElementById("start-with-level");
  const startCurrentButton = document.getElementById("start-current-level");

  if (startWithLevelButton) {
    startWithLevelButton.style.display = "inline-block";
    startWithLevelButton.innerHTML = `<i class="fas fa-flag"></i> ابدأ بالمستوى ${level}`;
  }

  if (startCurrentButton) {
    if (level === gameData.levelSystem.human.level) {
      startCurrentButton.style.display = "inline-block";
    } else {
      startCurrentButton.style.display = "none";
    }
  }

  // تحديث وصف المستوى
  updateLevelDescription(level);

  return true;
}

function updateLevelDescription(level) {
  const description = document.getElementById("level-description");

  if (!description) return;

  const levelSettings =
    gameData.levelDifficultySettings[level] ||
    gameData.levelDifficultySettings[1];
  const currentLevel = gameData.levelSystem.human.level;
  const isUnlocked = isLevelUnlocked(level);
  const isCurrentLevel = level === currentLevel;

  let descriptionHTML = "";

  if (isUnlocked) {
    descriptionHTML = `
      <div class="level-info-content">
        <h3>${getLevelName(level)} ${isCurrentLevel ? "(مستواك الحالي)" : ""}</h3>
        
        <div class="level-details">
          <h4>⚙️ إعدادات المستوى:</h4>
          <ul>
          <li class="number_words"><strong>عدد الكلمات المتاحة</strong><span>${levelSettings.maxWords} كلمة</span> </li>
          <li class="open_time"><strong>الوقت المتاح للتحدي</strong> <span>${levelSettings.challengeTime} ثانية</span> </li>
          <li class="xp_order"><strong>XP المطلوب</strong><span>${calculateXPForLevel(level)} XP</span> </li>
          <li class="hard_words"><strong>صعوبة الكلمات</strong>
            <span>
            ${levelSettings.availableWordTypes
              .map((type) => `${getDifficultyIcon(type)} ${type}`)
              .join(" | ")}
            </span>
           </li>
          </ul>
          
          ${
            !isCurrentLevel
              ? `
            <div class="level-difference">
              <h4>📈 مقارنة مع مستواك الحالي:</h4>
              <ul>
                <li>الفرق في الصعوبة<span>${getDifficultyDifference(currentLevel, level)}</span> </li>
                <li>الفرق في الوقت<span>${gameData.levelDifficultySettings[currentLevel].challengeTime - levelSettings.challengeTime} ثانية</span> </li>
                <li>الفرق في عدد الكلمات<span>${levelSettings.maxWords - gameData.levelDifficultySettings[currentLevel].maxWords}</span> </li>
              </ul>
            </div>
          `
              : ""
          }
          
          ${
            level > currentLevel
              ? `
            <div class="upgrade-tip">
              <p style="color: var(--warning);">
                ⚠️ هذا المستوى أعلى من مستواك الحالي. سيكون التحدي أصعب!
              </p>
            </div>
          `
              : level < currentLevel
                ? `
            <div class="downgrade-tip">
              <p style="color: var(--success);">
                ✅ هذا المستوى أسهل من مستواك الحالي. ستكون اللعبة أسهل!
              </p>
            </div>
          `
                : ""
          }
        </div>
      </div>
    `;
  }

  description.innerHTML = descriptionHTML;
}

// ***** دالة جديدة: حساب فرق الصعوبة *****
function getDifficultyDifference(level1, level2) {
  const diff1 =
    gameData.levelDifficultySettings[level1].availableWordTypes.length;
  const diff2 =
    gameData.levelDifficultySettings[level2].availableWordTypes.length;

  if (diff2 > diff1) return `أصعب (${diff2 - diff1} أنواع إضافية)`;
  if (diff2 < diff1) return `أسهل (${diff1 - diff2} أنواع أقل)`;
  return "نفس المستوى تقريباً";
}

function getLevelName(level) {
  const names = {
    1: "المبتدئ",
    2: "المتعلم",
    3: "المتدرب",
    4: "البارع",
    5: "الماهر",
    6: "المتمكن",
    7: "المتقدم",
    8: "الخبير",
    9: "المحترف",
    10: "النخبة",
    11: "السيد",
    12: "الأسطورة",
    13: "البطل",
    14: "الفارس",
    15: "الملك",
    16: "الإمبراطور",
    17: "الأسطوري",
    18: "الخالد",
    19: "المميز",
    20: "افضل لاعب",
  };
  return names[level] || `المستوى ${level}`;
}

function calculateXPForLevel(level) {
  const levelReq = gameData.levelRequirements.find((l) => l.level === level);
  return levelReq ? levelReq.xpRequired : 0;
}

// دالة تهيئة العناصر بأمان
function initElementsSafely() {
  try {
    console.log("🔄 تهيئة عناصر DOM...");

    // Human elements
    elements.finalChallengeModal = safeGetElement("finalChallengeModal");
    elements.humanPanel = safeGetElement("human");
    if (elements.humanPanel) {
      elements.humanWordGrid = elements.humanPanel.querySelector(".word-grid");
      elements.humanTitle =
        elements.humanPanel.querySelector("#challenge-title");
      elements.humanText = elements.humanPanel.querySelector("#challenge-text");
    } else {
      console.warn("⚠️ لوحة اللاعب البشري غير موجودة");
    }

    elements.humanTimerBox = safeGetElement("human-timer-box");
    elements.humanLevelDisplay = safeGetElement("human-level");
    elements.humanXPDisplay = safeGetElement("human-xp");

    // AI elements
    elements.aiPanel = safeGetElement("ai");
    if (elements.aiPanel) {
      elements.aiWordGrid = elements.aiPanel.querySelector(".word-grid");
      elements.aiTitle = elements.aiPanel.querySelector("#challenge-title");
      elements.aiText = elements.aiPanel.querySelector("#challenge-text");
    } else {
      console.warn("⚠️ لوحة الـ AI غير موجودة");
    }

    elements.aiTimerBox = safeGetElement("ai-timer-box");
    elements.aiLevelDisplay = safeGetElement("ai-level");
    elements.aiXPDisplay = safeGetElement("ai-xp");

    // Common elements
    elements.boardCells = document.querySelectorAll(".board-cell");
    elements.aiPointsValue = safeGetElement("ai-points");
    elements.humanPointsValue = safeGetElement("human-points");
    elements.aiStartWord = safeGetElement("ai-word");
    elements.humanStartWord = safeGetElement("human-word");
    elements.gameOverModal = safeGetElement("gameOverModal");

    if (elements.gameOverModal) {
      elements.winnerText =
        elements.gameOverModal.querySelector(".winner-text");
      elements.finalScore =
        elements.gameOverModal.querySelector(".final-score");
      elements.playAgainBtn =
        elements.gameOverModal.querySelector(".play-again");
    }

    // Custom Challenge Elements
    elements.customChallengeBtn = safeGetElement("custom-challenge-btn");
    elements.customChallengeModal = safeGetElement("customChallengeModal");

    // إنشاء عناصر إذا لم تكن موجودة
    createMissingElements();

    console.log("✅ تم تهيئة العناصر بنجاح");
  } catch (e) {
    console.error("❌ خطأ في تهيئة العناصر:", e);
  }
}

// ================== إنشاء واجهة التحدي النهائي ==================
function createFinalChallengeModal() {
  if (document.getElementById("finalChallengeModal")) return;

  const modal = document.createElement("div");
  modal.id = "finalChallengeModal";
  modal.className = "modal final-challenge-modal";

  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h2>🏆 التحدي النهائي 🏆</h2>
        <p class="modal-subtitle">أجب على السؤال النحوي لإثبات فوزك!</p>
      </div>
      
      <div class="modal-body">
        <!-- الخطوة 1: عرض الكلمة المختارة -->
        <div id="step1" class="challenge-step active">
          <div class="step-title">الكلمة المختارة</div>
          <div class="random-word-display" id="random-word-display">
            <!-- الكلمة ستظهر هنا -->
          </div>
          <div class="word-info" id="word-info">
            <!-- معلومات الكلمة ستظهر هنا -->
          </div>
          <p class="instruction">تم اختيار كلمة من الكلمات التي استخدمتها في اللعبة.</p>
          <div class="challenge-message" id="challenge-message">
            <p>⏳ هذه الخطوة الإلزامية الأخيرة للعبة!</p>
          </div>
        </div>
        
        <!-- الخطوة 2: اختيار الجملة النحوية الصحيحة -->
        <div id="step2" class="challenge-step" style="display: none;">
          <div class="step-title">اختر الجملة النحوية الصحيحة</div>
          <div class="sentence-options" id="sentence-options">
            <!-- خيارات الجمل ستظهر هنا -->
          </div>
          <div class="sentence-feedback" id="sentence-feedback"></div>
        </div>
        
        <!-- الخطوة 3: النتائج -->
        <div id="step3" class="challenge-step" style="display: none;">
          <div class="step-title">🎉 تم إكمال التحدي النهائي!</div>
          <div class="results-container">
            <div class="learned-words-section">
              <h4>الكلمات التي تعلمتها:</h4>
              <div class="contain-learned-words">
                <div class="learned-words" id="learned-words"></div>
              </div>
            </div>
            <div class="potential-challenges-section">
              <h4>إحصائيات التحدي:</h4>
              <div class="potential-challenges" id="potential-challenges"></div>
            </div>
          </div>
          <div class="final-message" id="final-message">
            <p>✅ لقد أكملت التحدي الإلزامي للعبة!</p>
            <p>يمكنك الآن بدء لعبة جديدة أو الخروج.</p>
          </div>
        </div>
      </div>
      
      <div class="modal-footer">
        <button id="next-step-btn" class="modal-btn primary">التالي</button>
        <button id="play-after-challenge" class="modal-btn success" style="display:none;">
          <i class="fas fa-play-circle"></i> العب مرة أخرى
        </button>
        <button id="exit-game" class="modal-btn secondary" style="display:none;">
          <i class="fas fa-sign-out-alt"></i> خروج
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  elements.finalChallengeModal = modal;

  // إضافة الأحداث
  setupFinalChallengeEvents();
}

// ================== قاموس الجمل الخاصة لكل كلمة ==================
const wordSentencesDatabase = {};

wordSentencesDatabase["اواصر"] = [
  {
    text: `تقوت أواصرُ المحبةِ بين الأصدقاء.`,
    correct: true,
    explanation: "صحيحة - أواصرُ فاعل مرفوع بالضمة",
  },
  {
    text: `نحافظ على أواصرِ القربى دائمًا.`,
    correct: true,
    explanation: "صحيحة - أواصرِ اسم مجرور بعد على",
  },
  {
    text: `تقوت أواصرَ المحبةِ بين الأصدقاء.`,
    correct: false,
    explanation: "خطأ - أواصر فاعل ويجب أن تكون مرفوعة",
  },
  {
    text: `إن أواصرُ الأخوة قوية.`,
    correct: false,
    explanation: "خطأ - اسم إن يجب أن يكون منصوبًا (أواصرَ)",
  },
  {
    text: `حافظنا على أواصرُ الجيرة.`,
    correct: false,
    explanation: "خطأ - اسم مجرور بعد على ويجب أن يكون أواصرِ",
  },
];

wordSentencesDatabase["الفطرة"] = [
  {
    text: `ولد الإنسان على الفطرةِ السليمةِ.`,
    correct: true,
    explanation: "صحيحة - الفطرةِ اسم مجرور بعد على",
  },
  {
    text: `إن الفطرةَ نعمة عظيمة.`,
    correct: true,
    explanation: "صحيحة - الفطرةَ اسم إن منصوب",
  },
  {
    text: `ولد الإنسان على الفطرةُ السليمةُ.`,
    correct: false,
    explanation: "خطأ - اسم مجرور بعد على",
  },
  {
    text: `إن الفطرةُ نعمة عظيمة.`,
    correct: false,
    explanation: "خطأ - اسم إن يجب أن يكون منصوبًا",
  },
  {
    text: `كانت الفطرةَ نقية.`,
    correct: false,
    explanation: "خطأ - اسم كان يجب أن يكون مرفوعًا (الفطرةُ)",
  },
];

wordSentencesDatabase["متطفلة"] = [
  {
    text: `تدخلت امرأة متطفلة في الحديث.`,
    correct: true,
    explanation: "صحيحة - متطفلة صفة لامرأة وتتبعها في التنكير",
  },
  {
    text: `لا أحب شخصية متطفلة.`,
    correct: true,
    explanation: "صحيحة - متطفلة نعت منصوب يتبع شخصية",
  },
  {
    text: `جاءت امرأةً متطفلة.`,
    correct: false,
    explanation: "خطأ - امرأة فاعل ويجب أن تكون مرفوعة",
  },
  {
    text: `لا أحب شخصيةٌ متطفلة.`,
    correct: false,
    explanation: "خطأ - شخصية مفعول به ويجب أن تكون منصوبة",
  },
  {
    text: `كانت متطفلة مزعجةٌ.`,
    correct: false,
    explanation: "خطأ - خبر كان يجب أن يكون منصوبًا (مزعجةً)",
  },
];

wordSentencesDatabase["تعزيز"] = [
  {
    text: `نحتاج إلى تعزيزٍ سريعٍ.`,
    correct: true,
    explanation: "صحيحة - تعزيزٍ اسم مجرور بعد إلى",
  },
  {
    text: `إن تعزيزَ القيم ضروري.`,
    correct: true,
    explanation: "صحيحة - تعزيزَ اسم إن منصوب",
  },
  {
    text: `نحتاج إلى تعزيزٌ سريعٌ.`,
    correct: false,
    explanation: "خطأ - اسم مجرور بعد إلى",
  },
  {
    text: `إن تعزيزُ القيم ضروري.`,
    correct: false,
    explanation: "خطأ - اسم إن يجب أن يكون منصوبًا",
  },
  {
    text: `تم تعزيزُا العلاقات.`,
    correct: false,
    explanation: "خطأ - الصواب تعزيزًا (تنوين نصب صحيح)",
  },
];

wordSentencesDatabase["تحصيلها"] = [
  {
    text: `يسعى الطالب إلى تحصيلِها بجد.`,
    correct: true,
    explanation: "صحيحة - تحصيلِها اسم مجرور بعد إلى",
  },
  {
    text: `تحصيلُها يحتاج إلى صبر.`,
    correct: true,
    explanation: "صحيحة - تحصيلُها مبتدأ مرفوع",
  },
  {
    text: `يسعى الطالب إلى تحصيلُها.`,
    correct: false,
    explanation: "خطأ - اسم مجرور بعد إلى",
  },
  {
    text: `إن تحصيلُها مهم.`,
    correct: false,
    explanation: "خطأ - اسم إن يجب أن يكون منصوبًا",
  },
  {
    text: `كان تحصيلَها سهل.`,
    correct: false,
    explanation: "خطأ - اسم كان يجب أن يكون مرفوعًا (تحصيلُها)",
  },
];

wordSentencesDatabase["تباينت"] = [
  {
    text: `تباينت الآراء حول القضية.`,
    correct: true,
    explanation: "صحيحة - الآراء فاعل مرفوع",
  },
  {
    text: `تباينت النتائج هذا العام.`,
    correct: true,
    explanation: "صحيحة - النتائج فاعل مرفوع",
  },
  {
    text: `تباينت الرأي بين الطلاب.`,
    correct: false,
    explanation: "خطأ - الرأي مفرد والفعل يناسب الجمع (الآراء)",
  },
  {
    text: `تباينت النتائجَ كثيرًا.`,
    correct: false,
    explanation: "خطأ - النتائج فاعل ويجب أن يكون مرفوعًا",
  },
  {
    text: `تباينت الآراءَ حول الموضوع.`,
    correct: false,
    explanation: "خطأ - الآراء فاعل مرفوع وليس منصوبًا",
  },
];

wordSentencesDatabase["ترسيخها"] = [
  {
    text: `نسعى إلى ترسيخِها في الأذهان.`,
    correct: true,
    explanation: "صحيحة - ترسيخِها اسم مجرور بعد إلى",
  },
  {
    text: `ترسيخُها مسؤولية الجميع.`,
    correct: true,
    explanation: "صحيحة - ترسيخُها مبتدأ مرفوع",
  },
  {
    text: `نسعى إلى ترسيخُها.`,
    correct: false,
    explanation: "خطأ - اسم مجرور بعد إلى",
  },
  {
    text: `إن ترسيخُها مهم.`,
    correct: false,
    explanation: "خطأ - اسم إن يجب أن يكون منصوبًا",
  },
  {
    text: `كان ترسيخَها ضروري.`,
    correct: false,
    explanation: "خطأ - اسم كان يجب أن يكون مرفوعًا",
  },
];

wordSentencesDatabase["يلح"] = [
  {
    text: `يلح الطفل في طلب الحلوى.`,
    correct: true,
    explanation: "صحيحة - الطفل فاعل مرفوع",
  },
  {
    text: `يلح المعلم على النظام.`,
    correct: true,
    explanation: "صحيحة - المعلم فاعل مرفوع",
  },
  {
    text: `يلح الطفلَ في طلب الحلوى.`,
    correct: false,
    explanation: "خطأ - الفاعل يجب أن يكون مرفوعًا",
  },
  {
    text: `يلح المعلمَ على النظام.`,
    correct: false,
    explanation: "خطأ - الفاعل يجب أن يكون مرفوعًا",
  },
  {
    text: `لن يلح الطفل كثيرًا.`,
    correct: false,
    explanation: "خطأ - بعد لن يُنصب الفعل (يلحَّ)",
  },
];

wordSentencesDatabase["يطوف"] = [
  {
    text: `يطوف الحاج حول الكعبة.`,
    correct: true,
    explanation: "صحيحة - الحاج فاعل مرفوع",
  },
  {
    text: `يطوف الطائر في السماء.`,
    correct: true,
    explanation: "صحيحة - الطائر فاعل مرفوع",
  },
  {
    text: `يطوف الحاجَ حول الكعبة.`,
    correct: false,
    explanation: "خطأ - الفاعل يجب أن يكون مرفوعًا",
  },
  {
    text: `يطوفَ الحاج حول الكعبة.`,
    correct: false,
    explanation: "خطأ - الفعل هنا مرفوع وليس منصوبًا",
  },
  {
    text: `لن يطوف الحاج.`,
    correct: false,
    explanation: "خطأ - بعد لن يُنصب الفعل (يطوفَ)",
  },
];

wordSentencesDatabase["لم_تعبأ"] = [
  {
    text: `لم تعبأ بالتحذيرات.`,
    correct: true,
    explanation: "صحيحة - الفعل مجزوم بعد لم",
  },
  {
    text: `لم تعبأ الطالبة بالكلام.`,
    correct: true,
    explanation: "صحيحة - الفعل مجزوم بالسكون",
  },
  {
    text: `لم تعبأُ بالتحذيرات.`,
    correct: false,
    explanation: "خطأ - الفعل بعد لم يجب أن يكون مجزومًا",
  },
  {
    text: `لم تعبأَ بالكلام.`,
    correct: false,
    explanation: "خطأ - علامة الجزم السكون وليس الفتحة",
  },
  {
    text: `لم تعبأ الطالبةَ بالكلام.`,
    correct: false,
    explanation: "خطأ - الطالبة فاعل ويجب أن تكون مرفوعة",
  },
];

// دالة للحصول على جمل خاصة لكلمة معينة
function getWordSpecificSentences(word) {
  // التحقق من وجود جمل مبتكرة من المعلم لهذه الكلمة
  const wordData = gameData.wordDatabase[word];
  if (wordData && (wordData.correctSentences || wordData.wrongSentences)) {
    console.log(`🎓 استخدام الجمل المبتكرة (صحيحة/خاطئة) من المعلم للكلمة: "${word}"`);
    const sentences = [];
    
    if (wordData.correctSentences) {
      wordData.correctSentences.forEach((s, i) => {
        sentences.push({ text: s, correct: true, explanation: "جملة صحيحة من ابتكار المعلم" });
      });
    }
    
    if (wordData.wrongSentences) {
      wordData.wrongSentences.forEach((s, i) => {
        sentences.push({ text: s, correct: false, explanation: "جملة خاطئة من ابتكار المعلم" });
      });
    }
    
    return sentences;
  }

  // البحث عن جمل خاصة بالكلمة في القاموس الأصلي
  if (typeof wordSentencesDatabase !== 'undefined' && wordSentencesDatabase[word]) {
    return wordSentencesDatabase[word];
  }

  // إذا لم توجد جمل خاصة، إنشاء جمل عامة تتضمن الكلمة
  return generateDefaultSentences(word);
}

// دالة لإنشاء جمل عامة عندما لا تكون هناك جمل خاصة
function generateDefaultSentences(word) {
  const sentences = [
    {
      text: `ذهب أحمد إلى السوق واشترى ${word} جديدة.`,
      correct: true,
      explanation: "صحيحة - الكلمة في محل نصب كمفعول به",
    },
    {
      text: `يعجبني الـ${word} كثيرًا لما فيه من جمال.`,
      correct: true,
      explanation: "صحيحة - الكلمة معرفة بأداة التعريف",
    },
    {
      text: `${word} ذهب إلى الحديقة.`,
      correct: false,
      explanation: "خاطئة - الكلمة في محل رفع فاعل ولكنها لا تناسب المعنى",
    },
    {
      text: `الطالب يذاكر ${word} بجد.`,
      correct: false,
      explanation: "خاطئة - الكلمة في غير محلها النحوي",
    },
    {
      text: `رأيت صديقي يحمل ${word} جميلة.`,
      correct: true,
      explanation: "صحيحة - الكلمة مضافة بشكل صحيح",
    },
    {
      text: `في ${word} منفعة كبيرة.`,
      correct: false,
      explanation: "خاطئة - تحتاج الكلمة لأداة تعريف",
    },
    {
      text: `هذا ${word} أفضل من ذاك.`,
      correct: true,
      explanation: "صحيحة - الكلمة مرفوعة بعد اسم الإشارة",
    },
    {
      text: `${word} كتب الولد القصة.`,
      correct: false,
      explanation: "خاطئة - ترتيب الكلمات غير صحيح نحويًا",
    },
  ];
  return sentences;
}

function generateSentenceOptions() {
  if (!gameData.finalChallengeWord) {
    console.error("❌ لا توجد كلمة للتحدي!");
    return;
  }

  const word = gameData.finalChallengeWord;
  console.log(`🔤 توليد جمل للكلمة: "${word}"`);

  // الحصول على جمل خاصة بالكلمة أو جمل عامة
  let sentences = getWordSpecificSentences(word);

  // خلط الجمل واختيار 4 منها
  const shuffledSentences = shuffleArray([...sentences]);
  const selectedSentences = shuffledSentences.slice(0, 4);

  // التأكد من وجود جملة صحيحة واحدة على الأقل
  const hasCorrect = selectedSentences.some((s) => s.correct);
  if (!hasCorrect) {
    // استبدال أول جملة بجملة صحيحة
    const correctSentence = sentences.find((s) => s.correct);
    if (correctSentence) {
      selectedSentences[0] = correctSentence;
    }
  }

  gameData.finalChallengeOptions = selectedSentences;
  gameData.finalChallengeCorrectAnswer = selectedSentences.find(
    (s) => s.correct,
  );

  console.log(
    "✅ تم توليد خيارات الجمل:",
    selectedSentences.map((s) => ({
      text: s.text.substring(0, 30) + "...",
      correct: s.correct,
    })),
  );
}

// دالة عرض خطوة التحدي
// ================== عرض خطوة التحدي ==================
function showChallengeStep(step) {
  console.log(`📊 عرض الخطوة ${step} من التحدي النهائي`);

  // إخفاء كل الخطوات
  const steps = document.querySelectorAll(".challenge-step");
  console.log(`📦 عدد الخطوات الموجودة: ${steps.length}`);

  steps.forEach((stepEl, index) => {
    stepEl.style.display = "none";
    console.log(`⬜ إخفاء الخطوة ${index}`);
  });

  // إظهار الخطوة المطلوبة
  const currentStep = document.getElementById(`step${step}`);
  console.log(
    `🔍 البحث عن step${step}:`,
    currentStep ? "✅ موجود" : "❌ غير موجود",
  );

  if (currentStep) {
    currentStep.style.display = "block";
    console.log(`✅ عرض الخطوة ${step}`);

    // ***** التعديل المهم: عرض خيارات الجمل عند الخطوة 2 *****
    if (step === 2) {
      console.log("🎯 الانتقال للخطوة 2 - عرض خيارات الجمل");

      // التأكد من وجود خيارات الجمل
      if (
        !gameData.finalChallengeOptions ||
        gameData.finalChallengeOptions.length === 0
      ) {
        console.log("🔄 توليد خيارات الجمل...");
        generateSentenceOptions();
        console.log(
          "✅ تم توليد خيارات الجمل:",
          gameData.finalChallengeOptions.length,
        );
      } else {
        console.log(
          "✅ خيارات الجمل موجودة بالفعل:",
          gameData.finalChallengeOptions.length,
        );
      }

      // تأخير قصير ثم عرض الخيارات
      console.log("⏱️ جاري عرض خيارات الجمل بعد 300ms...");
      setTimeout(() => {
        console.log("🎬 استدعاء displaySentenceOptions...");
        displaySentenceOptions();
      }, 300);
    }
  } else {
    console.error(`❌ لم يتم العثور على step${step}`);
  }

  gameData.finalChallengeStep = step;

  // تحديث زر التالي
  const nextBtn = document.getElementById("next-step-btn");
  const playBtn = document.getElementById("play-after-challenge");
  const exitBtn = document.getElementById("exit-game");

  if (nextBtn) {
    if (step === 1) {
      nextBtn.textContent = "التالي";
      nextBtn.style.display = "inline-block";
      nextBtn.disabled = false;
      nextBtn.style.backgroundColor = ""; // إعادة اللون الافتراضي
    } else if (step === 2) {
      nextBtn.textContent = "تحقق من الإجابة";
      nextBtn.disabled = true; // حتى يختار المستخدم
      nextBtn.style.backgroundColor = "var(--primary)";
    } else if (step === 3) {
      nextBtn.style.display = "none";
      if (playBtn) playBtn.style.display = "inline-block";
      if (exitBtn) exitBtn.style.display = "inline-block";
    }
  }
}

// ================== إعداد أحداث التحدي النهائي ==================
function setupFinalChallengeEvents() {
  const nextBtn = document.getElementById("next-step-btn");
  const playBtn = document.getElementById("play-after-challenge");
  const exitBtn = document.getElementById("exit-game");

  if (nextBtn) {
    nextBtn.onclick = function () {
      const currentStep = gameData.finalChallengeStep || 1;
      console.log(`🖱️ نقر على زر التالي، الخطوة الحالية: ${currentStep}`);

      if (currentStep === 1) {
        // الانتقال للخطوة 2
        console.log("➡️ الانتقال من الخطوة 1 إلى 2");
        gameData.finalChallengeStep = 2;
        showChallengeStep(2);
      } else if (currentStep === 2) {
        // التحقق من الإجابة
        console.log("✅ التحقق من إجابة الجملة");
        checkSentenceAnswer();
      } else if (currentStep === 3) {
        // إعادة اللعب
        handlePlayAgain();
      }
    };
  }

  if (playBtn) {
    playBtn.onclick = handlePlayAgain;
  }

  if (exitBtn) {
    exitBtn.onclick = function () {
      window.location.reload();
    };
  }
}

// إنشاء العناصر المفقودة
function createMissingElements() {
  try {
    // إنشاء زر التحدي الخاص ديناميكياً إذا لم يكن موجوداً
    if (!elements.customChallengeBtn) {
      const customBtn = document.createElement("button");
      customBtn.id = "custom-challenge-btn";
      customBtn.className = "custom-challenge-btn";
      customBtn.innerHTML =
        '<i class="fas fa-plus-circle"></i><span>إنشاء تحدٍ خاص</span>';
      document.body.appendChild(customBtn);
      elements.customChallengeBtn = customBtn;
    }

    // إنشاء نافذة التحدي النهائي
    if (!document.getElementById("finalChallengeModal")) {
      createFinalChallengeModal();
    }
  } catch (e) {
    console.error("❌ خطأ في إنشاء العناصر المفقودة:", e);
  }
}

// (بداية: نظام الأصوات ثم بيانات اللعبة)
// ================== نظام إدارة الأصوات المتكامل ==================
// ================== إدارة تحكم الصوت ==================
function setupSoundControl() {
  const muteBtn = document.getElementById("mute-toggle");
  const volumeSlider = document.getElementById("volume-slider");

  if (!muteBtn || !volumeSlider) {
    console.log("⚠️ عناصر تحكم الصوت غير موجودة");
    return;
  }

  // تحديث أيقونة زر الكتم
  function updateMuteButton() {
    const icon = muteBtn.querySelector("i");
    if (SoundManager.masterVolume === 0) {
      muteBtn.classList.add("muted");
      icon.className = "fas fa-volume-mute";
      volumeSlider.value = 0; // تعيين شريط التمرير على 0 عند الكتم
    } else {
      muteBtn.classList.remove("muted");
      icon.className = "fas fa-volume-up";
      volumeSlider.value = SoundManager.masterVolume * 100; // تحديث شريط التمرير
    }
  }

  // حدث تبديل الكتم
  muteBtn.addEventListener("click", function () {
    // استخدام دالة toggleMute المعدلة
    const isMuted = SoundManager.toggleMute();
    updateMuteButton();

    // إظهار رسالة مؤقتة
    showSoundNotification(isMuted ? "🔇 الصوت مكتوم" : "🔊 الصوت مفعّل");
  });

  // حدث تغيير مستوى الصوت
  volumeSlider.addEventListener("input", function () {
    const volume = parseInt(this.value) / 100;
    SoundManager.setMasterVolume(volume);

    // تحديث زر الكتم بناءً على مستوى الصوت
    if (volume === 0) {
      muteBtn.classList.add("muted");
      muteBtn.querySelector("i").className = "fas fa-volume-mute";
    } else {
      muteBtn.classList.remove("muted");
      muteBtn.querySelector("i").className = "fas fa-volume-up";
    }

    // إظهار مستوى الصوت
    showSoundNotification(`🔊 مستوى الصوت: ${this.value}%`);
  });

  // التهيئة الأولية
  updateMuteButton();
  volumeSlider.value = SoundManager.masterVolume * 100;
}

// ================== نظام إدارة الأصوات المتكامل (مصحح) ==================
const SoundManager = {
  enabled: true,
  masterVolume: 0.8, // الصوت الرئيسي 80%
  sounds: {},
  timerSoundInterval: null,
  currentTimerVolume: 0.3,
  previousVolume: 0.25, // تخزين المستوى السابق قبل الكتم
  isTimerFast: false, // حالة المؤقت السريع
  userInteracted: false, // 🔥 NEW: لتتبع تفاعل المستخدم

  init: function () {
    try {
      // تهيئة الأصوات من عناصر audio الموجودة
      this.sounds = {
        click: new Audio("./Audio/click_board .mp3"),
        wordSelect: new Audio("./Audio/click_word.mp3"),
        correct: new Audio("./Audio/success_answer.mp3"),
        timer: new Audio("./Audio/timer.mp3"),
        timerFast: new Audio("./Audio/timer_final.mp3"),
        wrong: new Audio("./Audio/wrong_answer.mp3"),
        win: new Audio("./Audio/you-win-sfx-442128.mp3"),
        place: new Audio("./Audio/place.mp3"),
        hover: new Audio("./Audio/hover.mp3"),
        draw: new Audio("./Audio/draw.mp3"),
        levelUp: new Audio("./Audio/level-up-08-402152.mp3"),
        lose: new Audio("./Audio/fail.mp3"),
        start: new Audio("./Audio/start_game.mp3"),
        selection: new Audio("./Audio/selection.mp3"),

        // correctSoft: new Audio("./Audio/success_soft.mp3"), //
        // wrongSoft: new Audio("./Audio/wrong_soft.mp3"), //
        // timerTick: new Audio("./Audio/timer_tick.mp3"),
      };

      // 🔥 NEW: إعداد مستمعي الأحداث للتفاعل مع المستخدم
      this.setupInteractionListeners();

      // ضبط مستويات الصوت الأساسية
      this.setBaseVolumes();

      console.log(
        "🔊 نظام الأصوات مفعّل بنجاح - Master Volume:",
        this.masterVolume,
      );
      return true;
    } catch (e) {
      console.log("⚠️ نظام الأصوات معطل:", e);
      this.enabled = false;
      return false;
    }
  },

  // 🔥 NEW: دالة لإعداد مستمعي أحداث التفاعل
  setupInteractionListeners: function () {
    const interactionEvents = ["click", "touchstart", "keydown", "mousedown"];

    const enableSound = () => {
      if (!this.userInteracted) {
        this.userInteracted = true;
        console.log("✅ تم تفعيل الأصوات بعد تفاعل المستخدم");

        // إزالة جميع المستمعين بعد التفاعل الأول
        interactionEvents.forEach((event) => {
          document.removeEventListener(event, enableSound);
        });

        // 🔥 إخفاء رسالة التوجيه إذا كانت موجودة
        const hint = document.getElementById("sound-permission-hint");
        if (hint) {
          hint.style.opacity = "0";
          setTimeout(() => hint.remove(), 300);
        }
      }
    };

    // إضافة مستمعي الأحداث
    interactionEvents.forEach((event) => {
      document.addEventListener(event, enableSound, { once: true });
    });
  },

  setBaseVolumes: function () {
    // المستويات الأساسية لكل صوت (قبل تطبيق الصوت الرئيسي)
    const baseVolumes = {
      click: 0.5, // 50%
      wordSelect: 0.5, // 50%
      correct: 0.35, // 35%
      wrong: 0.25, // 25%
      timer: 0.5, // 50% (يبدأ بهذا ثم ينخفض)
      timerFast: 0.3, // 30% (يبدأ بهذا ثم ينخفض)
      win: 0.7, // 70%
      place: 0.25, // 25%
      hover: 0.3, // 30%
      draw: 0.5, // 50%
      levelUp: 0.4, // 40%
      lose: 0.3, // 30%
      start: 0.8, // 80%
    };

    // تحديث جميع الأصوات بالمستويات الأساسية
    Object.keys(this.sounds).forEach((soundName) => {
      if (this.sounds[soundName]) {
        const baseVolume = baseVolumes[soundName] || 0.25;
        this.sounds[soundName].volume = baseVolume;
        this.sounds[soundName].loop = false;
      }
    });
  },

  play: function (soundName, options = {}) {
    // 🔥 UPDATED: السماح للأصوات التفاعلية فقط قبل تفاعل المستخدم
    const interactiveSounds = ["click", "hover", "wordSelect", "place"];

    if (!this.userInteracted && !interactiveSounds.includes(soundName)) {
      console.log(`⏳ تأجيل الصوت "${soundName}" حتى يتفاعل المستخدم`);
      return false;
    }

    if (!this.enabled || !this.sounds[soundName]) {
      return false;
    }

    try {
      const sound = this.sounds[soundName];

      // الحفاظ على المستوى الأساسي لكل صوت
      let targetVolume = sound.volume || 0.25;

      // تطبيق الصوت الرئيسي على كل صوت
      targetVolume = targetVolume * this.masterVolume;

      // إذا طلبنا مستوى صوت محدد
      if (options.volume !== undefined) {
        targetVolume = Math.min(
          1,
          Math.max(0, options.volume * this.masterVolume),
        );
      }

      sound.volume = targetVolume;

      // إذا طلبنا إعادة التشغيل من البداية
      if (options.restart || sound.currentTime > 0) {
        sound.currentTime = 0;
      }

      // تشغيل الصوت مع معالجة أفضل للأخطاء
      const playPromise = sound.play();

      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            console.log(
              `🔊 تشغيل: ${soundName} - مستوى الصوت: ${Math.round(targetVolume * 100)}%`,
            );
          })
          .catch((error) => {
            console.log(
              "⚠️ لم يتم تشغيل الصوت:",
              soundName,
              error.name,
              error.message,
            );

            // 🔥 NEW: معالجة خطأ NotAllowedError بشكل خاص
            if (error.name === "NotAllowedError") {
              console.log("🔄 إعادة المحاولة بعد تفاعل المستخدم...");
              // محاولة مرة أخرى بعد تأخير قصير
              setTimeout(() => {
                sound
                  .play()
                  .catch((e) => console.log("❌ فشل إعادة التشغيل:", e.name));
              }, 500);
            }
          });
      }

      return true;
    } catch (e) {
      console.log("❌ خطأ في تشغيل الصوت:", soundName, e);
      return false;
    }
  },

  // 🔥 NEW: دالة لتشغيل الصوت بشكل آمن مع التحقق من التفاعل
  playSafe: function (soundName, options = {}) {
    return new Promise((resolve) => {
      if (this.userInteracted) {
        resolve(this.play(soundName, options));
      } else {
        // انتظار تفاعل المستخدم
        console.log(`⏳ انتظار تفاعل المستخدم لتشغيل: ${soundName}`);
        const checkInterval = setInterval(() => {
          if (this.userInteracted) {
            clearInterval(checkInterval);
            resolve(this.play(soundName, options));
          }
        }, 100);
      }
    });
  },

  playClick: function () {
    return this.play("click");
  },

  playHover: function () {
    return this.play("hover", { volume: 0.15 });
  },

  playWordSelect: function () {
    return this.play("wordSelect");
  },

  playCorrect: function () {
    return this.play("correct");
  },

  playWrong: function () {
    return this.play("wrong");
  },

  playPlace: function () {
    return this.play("place");
  },

  playWin: function () {
    return this.playSafe("win");
  },

  playDraw: function () {
    return this.playSafe("draw");
  },

  playLevelUp: function () {
    return this.playSafe("levelUp");
  },

  playLose: function () {
    // تشغيل صوت الخسارة فوراً بدون انتظار تفاعل المستخدم
    if (!this.enabled || !this.sounds["lose"]) {
      return false;
    }
    try {
      const sound = this.sounds["lose"];
      let targetVolume = sound.volume || 0.25;
      targetVolume = targetVolume * this.masterVolume;
      sound.volume = targetVolume;
      sound.currentTime = 0;
      const playPromise = sound.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            console.log(
              `🔊 تشغيل: lose - مستوى الصوت: ${Math.round(targetVolume * 100)}%`,
            );
          })
          .catch((error) => {
            console.log("⚠️ لم يتم تشغيل صوت الخسارة:", error.name);
          });
      }
      return true;
    } catch (e) {
      console.log("❌ خطأ في تشغيل صوت الخسارة:", e);
      return false;
    }
  },

  playStart: function () {
    return this.playSafe("start");
  },

  // دالة بدء صوت المؤقت العادي
  startTimerSound: function () {
    this.isTimerFast = false; // إعادة تعيين الحالة
    if (this.sounds.timer) {
      this.sounds.timer.playbackRate = 1.0; // إعادة سرعة التشغيل الطبيعية
    }

    if (!this.enabled || !this.sounds.timer) {
      return;
    }

    try {
      // إيقاف أي صوت مؤقت سابق
      this.stopTimerSound();
      this.isTimerFast = false;

      const timerSound = this.sounds.timer;
      this.currentTimerVolume = 0.5 * this.masterVolume;
      timerSound.volume = this.currentTimerVolume;
      timerSound.loop = true;
      timerSound.currentTime = 0;

      const playPromise = timerSound.play();
      if (playPromise !== undefined) {
        playPromise.catch((error) => {
          console.log("⚠️ لم يتم تشغيل صوت المؤقت:", error);
        });
      }

      console.log(
        "⏰ بدأ صوت المؤقت العادي - المستوى:",
        Math.round(this.currentTimerVolume * 100) + "%",
      );
    } catch (e) {
      console.log("❌ خطأ في تشغيل صوت المؤقت:", e);
    }
  },

  // دالة تبديل إلى صوت المؤقت السريع (لـ5 ثواني أو أقل)
  switchToFastTimer: function () {
    if (!this.enabled || !this.sounds.timerFast || this.isTimerFast) {
      return;
    }

    try {
      // إيقاف المؤقت العادي
      if (this.sounds.timer) {
        this.sounds.timer.pause();
        this.sounds.timer.currentTime = 0;
      }

      // بدء المؤقت السريع
      const fastTimer = this.sounds.timerFast;
      this.currentTimerVolume = 0.5 * this.masterVolume; // نفس مستوى الصوت
      fastTimer.volume = this.currentTimerVolume;
      fastTimer.loop = true;
      fastTimer.currentTime = 0;

      const playPromise = fastTimer.play();
      if (playPromise !== undefined) {
        playPromise.catch((error) => {
          console.log("⚠️ لم يتم تشغيل صوت المؤقت السريع:", error);
        });
      }

      this.isTimerFast = true;
      console.log("🚨 تحول إلى صوت المؤقت السريع!");

      // تأثير رفرفة سريعة
      this.startFastTimerEffect();
    } catch (e) {
      console.log("❌ خطأ في تشغيل صوت المؤقت السريع:", e);
    }
  },

  // تأثير إضافي للوقت السريع
  startFastTimerEffect: function () {
    if (this.timerSoundInterval) {
      clearInterval(this.timerSoundInterval);
    }

    // زيادة الصوت تدريجياً
    this.timerSoundInterval = setInterval(() => {
      if (
        this.sounds.timerFast &&
        this.sounds.timerFast.volume < 0.8 * this.masterVolume
      ) {
        this.sounds.timerFast.volume += 0.05 * this.masterVolume;
        this.currentTimerVolume = this.sounds.timerFast.volume;
      }
    }, 500);
  },

  // إيقاف جميع أصوات المؤقت
  stopTimerSound: function () {
    if (this.timerSoundInterval) {
      clearInterval(this.timerSoundInterval);
      this.timerSoundInterval = null;
    }

    if (this.sounds.timer) {
      this.sounds.timer.pause();
      this.sounds.timer.currentTime = 0;
    }

    if (this.sounds.timerFast) {
      this.sounds.timerFast.pause();
      this.sounds.timerFast.currentTime = 0;
    }

    this.isTimerFast = false;
    console.log("⏰ توقف صوت المؤقت");
  },

  setMasterVolume: function (volume) {
    // التحقق من أن الصوت بين 0 و1
    this.masterVolume = Math.max(0, Math.min(1, volume));

    console.log(
      " تغيير الصوت الرئيسي إلى:",
      Math.round(this.masterVolume * 100) + "%",
    );

    // إذا كان الصوت أكبر من 0، احفظه كالصوت السابق
    if (this.masterVolume > 0) {
      this.previousVolume = this.masterVolume;
    }

    // تحديث جميع الأصوات النشطة
    this.updateActiveSounds();

    // إعادة ضبط مستويات الأصوات الأساسية
    this.setBaseVolumes();
  },

  updateActiveSounds: function () {
    // تحديث الأصوات التي تعمل حالياً
    Object.values(this.sounds).forEach((sound) => {
      if (sound && !sound.paused) {
        const baseVolume = sound.volume || 0.25;
        sound.volume = baseVolume * this.masterVolume;
      }
    });
  },

  toggleMute: function () {
    console.log(" تبديل حالة الكتم - الصوت الحالي:", this.masterVolume);

    if (this.masterVolume === 0) {
      // إلغاء الكتم - الرجوع لمستوى الصوت السابق أو 25% افتراضياً
      this.setMasterVolume(this.previousVolume || 0.25);
      console.log("🔊 إلغاء الكتم - الصوت الجديد:", this.masterVolume);
      return false; // لم يعد مكتومًا
    } else {
      // كتم الصوت - حفظ المستوى الحالي
      this.previousVolume = this.masterVolume;
      this.setMasterVolume(0);
      console.log("🔇 كتم الصوت - تم حفظ المستوى السابق:", this.previousVolume);
      return true; // أصبح مكتومًا
    }
  },

  stopAllSounds: function () {
    Object.values(this.sounds).forEach((sound) => {
      if (sound) {
        sound.pause();
        sound.currentTime = 0;
      }
    });

    if (this.timerSoundInterval) {
      clearInterval(this.timerSoundInterval);
      this.timerSoundInterval = null;
    }
  },
};

// دالة تشغيل صوت الاختيار الناعم
SoundManager.playSelection = function () {
  return this.play("selection", { volume: 0.3 });
};

// ================== Sound & Animation Functions ==================
function playSound(soundName) {
  return SoundManager.play(soundName);
}

function startTimerSound() {
  console.log("⏰ صوت المؤقت معطل حاليًا");
  return;
}

function stopTimerSound() {
  console.log("⏰ إيقاف صوت المؤقت");
  return;
}

// دالة لعرض إشعارات الصوت
function showSoundNotification(message) {
  // إنشاء عنصر الإشعار إذا لم يكن موجودًا
  let notification = document.getElementById("sound-notification");
  if (!notification) {
    notification = document.createElement("div");
    notification.id = "sound-notification";
    notification.style.cssText = `
      position: fixed;
      top: 70px;
      left: 20px;
      background: var(--status-normal);
      color: var(--text);
      padding: 8px 12px;
      border-radius: 8px;
      box-shadow: var(--shadow);
      z-index: 1000;
      font-size: 0.9em;
      opacity: 0;
      transform: translateY(-10px);
      transition: opacity 0.3s, transform 0.3s;
    `;
    document.body.appendChild(notification);
  }

  // تحديث الرسالة
  notification.textContent = message;
  notification.style.opacity = "1";
  notification.style.transform = "translateY(0)";

  // إخفاء الإشعار بعد 2 ثانية
  setTimeout(() => {
    notification.style.opacity = "0";
    notification.style.transform = "translateY(-10px)";
  }, 2000);
}

let gameData = {};
let _loadedLang = null; // cache: which language is currently loaded
function wordlang(lang) {
  if (lang === _loadedLang && gameData.wordDatabase) {
    return gameData; // already loaded — skip the rebuild
  }
  _loadedLang = lang;
  if (lang === 'english') {
  gameData = {
  wordDatabase: {
    play: {
      plural: "players",
      singular: "player",
      antonym: "work",
      meaning: "man who plays in fun time",
      difficulty: "easy",
      level: 1,
    },
    play2: {
      plural: "players",
      singular: "player",
      antonym: "work",
      meaning: "man who plays in fun time",
      difficulty: "easy",
      level: 1,
    },
    play3: {
      plural: "players",
      singular: "player",
      antonym: "work",
      meaning: "man who plays in fun time",
      difficulty: "easy",
      level: 1,
    },
  },
  // Word database with related words

  levelDifficultySettings: {
    1: { maxWords: 5, challengeTime: 30, availableWordTypes: ["easy"] },
    2: {
      maxWords: 8,
      challengeTime: 28,
      availableWordTypes: ["easy", "medium"],
    },
    3: {
      maxWords: 6,
      challengeTime: 26,
      availableWordTypes: ["easy", "medium"],
    },
    4: {
      maxWords: 7,
      challengeTime: 24,
      availableWordTypes: ["easy", "medium", "hard"],
    },
    5: {
      maxWords: 8,
      challengeTime: 22,
      availableWordTypes: ["medium", "hard"],
    },
    6: {
      maxWords: 9,
      challengeTime: 20,
      availableWordTypes: ["medium", "hard", "very-hard"],
    },
    7: {
      maxWords: 10,
      challengeTime: 18,
      availableWordTypes: ["hard", "very-hard"],
    },
    8: {
      maxWords: 11,
      challengeTime: 16,
      availableWordTypes: ["hard", "very-hard", "expert"],
    },
    9: {
      maxWords: 12,
      challengeTime: 14,
      availableWordTypes: ["very-hard", "expert"],
    },
    10: {
      maxWords: 13,
      challengeTime: 12,
      availableWordTypes: ["very-hard", "expert"],
    },
    11: {
      maxWords: 14,
      challengeTime: 10,
      availableWordTypes: ["very-hard", "expert", "master"],
    },
    12: {
      maxWords: 15,
      challengeTime: 10,
      availableWordTypes: ["very-hard", "expert", "master"],
    },
    13: {
      maxWords: 16,
      challengeTime: 8,
      availableWordTypes: ["very-hard", "expert", "master"],
    },
    14: {
      maxWords: 17,
      challengeTime: 8,
      availableWordTypes: ["very-hard", "expert", "master", "legend"],
    },
    15: {
      maxWords: 18,
      challengeTime: 6,
      availableWordTypes: ["very-hard", "expert", "master", "legend"],
    },
    16: { maxWords: 19, challengeTime: 6, availableWordTypes: ["legend"] },
    17: { maxWords: 20, challengeTime: 5, availableWordTypes: ["legend"] },
    18: {
      maxWords: 21,
      challengeTime: 5,
      availableWordTypes: ["legend", "ultimate"],
    },
    19: { maxWords: 22, challengeTime: 4, availableWordTypes: ["ultimate"] },
    20: { maxWords: 23, challengeTime: 3, availableWordTypes: ["ultimate"] },
  },

  potentialWin: false,
  potentialWinPlayer: null,
  potentialWinWord: "",
  potentialWinCells: [],
  challengeForWin: false,
  humanCanChallengeForWin: false,

  currentChallengeRound: 1, // لتعقب جولات التحدي

  // Challenge types
  challengeTypes: ["antonym", "singular", "plural", "meaning"],
  aiTurnStarted: false,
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
  humanPlayerName: "You",
  aiPlayerName: "Player",

  // Challenge data
  currentChallengeType: "",
  currentChallengeWord: "",

  // Animation states
  isAnimating: false,
  animationQueue: [],

  // Timer states
  humanTimer: 20,
  aiTimer: 20,
  humanTimerInterval: null,
  aiTimerInterval: null,
  currentTimerTarget: null,

  // Custom Challenge Data
  customChallenges: [],
  currentCustomChallenge: null,
  customChallengeActive: false,
  canCreateChallenge: false,

  // نظام التحدي النهائي
  finalChallengeActive: false,
  finalChallengeSentence: "",
  allSelectedWords: [],
  completedFinalChallenge: false,
  // مساعدة إدارة التحدي النهائي أثناء الاختبار
  pendingFinalChallengeTimeout: null,
  customChallengesCreated: 0,

  levelSystem: {
    human: {
      level: 1,
      xp: 0,
      xpToNextLevel: 100,
      totalXP: 0,
      badges: [],
    },
    ai: {
      level: 1,
      xp: 0,
      xpToNextLevel: 100,
      totalXP: 0,
      badges: [],
    },
  },

  // جدول المستويات
  levelRequirements: [
    { level: 1, xpRequired: 0 },
    { level: 2, xpRequired: 100 },
    { level: 3, xpRequired: 250 },
    { level: 4, xpRequired: 500 },
    { level: 5, xpRequired: 1000 },
    { level: 6, xpRequired: 1500 },
    { level: 7, xpRequired: 2500 },
    { level: 8, xpRequired: 4000 },
    { level: 9, xpRequired: 6000 },
    { level: 10, xpRequired: 8000 },
    { level: 11, xpRequired: 11000 },
    { level: 12, xpRequired: 15000 },
    { level: 13, xpRequired: 20000 },
    { level: 14, xpRequired: 25000 },
    { level: 15, xpRequired: 30000 },
    { level: 16, xpRequired: 40000 },
    { level: 17, xpRequired: 50000 },
    { level: 18, xpRequired: 60000 },
    { level: 19, xpRequired: 80000 },
    { level: 20, xpRequired: 100000 },
  ],

  // الشارات المتاحة
  badgesList: [
    {
      id: "first_win",
      name: "first_win",
      description: "فوزك الأول في اللعبة",
      icon: "🥇",
    },
    {
      id: "champion",
      name: "champion",
      description: "الفوز بـ 10 مباريات",
      icon: "🏆",
    },
    {
      id: "master",
      name: "master",
      description: "الوصول للمستوى 10",
      icon: "👑",
    },
    {
      id: "challenger",
      name: "challenger",
      description: "إنشاء 5 تحديات مخصصة",
      icon: "⚔️",
    },
    {
      id: "perfectionist",
      name: "perfectionist",
      description: "الفوز ب 3 مباريات متتالية",
      icon: "✨",
    },
    {
      id: "fast_learner",
      name: "fast_learner",
      description: "الوصول للمستوى 5 في يوم واحد",
      icon: "🚀",
    },
    {
      id: "strategist",
      name: "strategist",
      description: "ملء كل الخلايا بكلماتك",
      icon: "🧠",
    },
    {
      id: "word_master",
      name: "word_master",
      description: "استخدام جميع الكلمات المتاحة",
      icon: "📚",
    },
    {
      id: "final_challenge_master",
      name: "final_challenge_master",
      description: "إكمال التحدي النهائي بنجاح",
      icon: "🎖️",
    },
  ],

  // إحصائيات اللاعب
  humanStats: {
    gamesPlayed: 0,
    totalWins: 0,
    totalLosses: 0,
    totalDraws: 0,
    consecutiveWins: 0,
    highestScore: 0,
    wordsUsed: [],
    challengesWon: 0,
    challengesLost: 0,
    totalPointsEarned: 0,
  },

  aiStats: {
    gamesPlayed: 0,
    totalWins: 0,
    totalLosses: 0,
    totalDraws: 0,
  },

  // إحصائيات اليوم
  dailyStats: {
    gamesPlayedToday: 0,
    winsToday: 0,
    xpEarnedToday: 0,
    challengesCompletedToday: 0,
  },
  finalChallengeActive: false,
  finalChallengeSentence: "",
  finalChallengeCompleted: false,
  finalChallengeSource: null, // "win" أو "level" أو "manual"
  finalChallengeWord: "",
  allSelectedWords: [], // الكلمات التي استخدمها اللاعب
  finalChallengeStep: 1,
  finalChallengeModal: null,
  finalChallengeOptions: [],
  finalChallengeCorrectAnswer: "",
  finalChallengeSelectedSentence: null,
  finalChallengeWordData: null,
};
  } else if (lang === 'arabic') {
    gameData = {
  wordDatabase: {
    اواصر: {
      plural: "روابط",
      singular: "اصرة",
      antonym: "فواصل",
      meaning: "روابط قوية بين الناس أو الأشياء",
      difficulty: "easy",
      level: 1,
    },
    الفطرة: {
      plural: "الفطر",
      singular: "الفطرة",
      antonym: "الطبع السيئ",
      meaning: "الطبع السليم الذى خلق اللة علية الانسان",
      difficulty: "easy",
      level: 1,
    },
    متطفلة: {
      plural: "متطفلات",
      singular: "متطفلة",
      antonym: "مضيفة",
      meaning: "دخيلة",
      difficulty: "easy",
      level: 1,
    },
    تعزيز: {
      plural: "تعزيزات",
      singular: "تعزيز",
      antonym: "تضعيف",
      meaning: "تقوية أو دعم",
      difficulty: "easy",
      level: 1,
    },
    تحصيلها: {
      plural: "تحصيلات",
      singular: "تحصيلها",
      antonym: "عدم التحصيل",
      meaning: "الحصول عليها ومعرفتها",
      difficulty: "hard",
      level: 3,
    },
    تباينت: {
      plural: "اختلافات",
      singular: "تباينت",
      antonym: " تشابهت",
      meaning: "اختلفت",
      difficulty: "hard",
      level: 3,
    },
    ترسيخها: {
      plural: "ترسيخات",
      singular: "ترسيخها",
      antonym: "زعزعتها",
      meaning: "تثبيتها وترسيخها في العقل",
      difficulty: "very-hard",
      level: 4,
    },
    يلح: {
      plural: "ملحون",
      singular: "يلح",
      antonym: "يتوقف",
      meaning: "يداوم او يستمر",
      difficulty: "very-hard",
      level: 4,
    },
    يطوف: {
      plural: "طائفون",
      singular: "يطوف",
      antonym: "يتوقف",
      meaning: "يدور او يحوم",
      difficulty: "easy",
      level: 1,
    },
    لم_تعبأ: {
      plural: "غير المهتمون",
      singular: "لم_تعبأ",
      antonym: "تهتم",
      meaning: "لم تبال بة",
      difficulty: "easy",
      level: 1,
    },
    ساعدها: {
      plural: "سواعد",
      singular: "ساعدها",
      antonym: "عقبتها",
      meaning: "ما بين المرفق والكتف",
      difficulty: "medium",
      level: 2,
    },
    تتخطاها: {
      plural: "المتخطون",
      singular: "تتخطاها",
      antonym: "تتبعها",
      meaning: "تتجاوزها",
      difficulty: "medium",
      level: 2,
    },
    عبوسا: {
      plural: "متجهمون",
      singular: "عابس",
      antonym: "مستبشرا",
      meaning: "متجهما",
      difficulty: "hard",
      level: 3,
    },
    حباهم: {
      plural: "المختصين",
      singular: "المختص",
      antonym: "حرمهم",
      meaning: "اختصهم",
      difficulty: "hard",
      level: 3,
    },
    المنية: {
      plural: "المنايا",
      singular: "المنية",
      antonym: "الحياة",
      meaning: "الموت",
      difficulty: "very-hard",
      level: 4,
    },
    فريد: {
      plural: "فرادى",
      singular: "فريد",
      antonym: "مألوف",
      meaning: "ذي تميز وفرادى",
      difficulty: "very-hard",
      level: 4,
    },
    مبدع: {
      plural: "مبدعون",
      singular: "مبدع",
      antonym: "مقلد",
      meaning: "ذي إبداع وابتكار",
      difficulty: "expert",
      level: 5,
    },
    شتى: {
      plural: "شتيت",
      singular: "مختلف",
      antonym: "عادي",
      meaning: "مختلف وغير متشابه",
      difficulty: "expert",
      level: 5,
    },
  },
  // Word database with related words

  levelDifficultySettings: {
    1: { maxWords: 5, challengeTime: 30, availableWordTypes: ["easy"] },
    2: {
      maxWords: 8,
      challengeTime: 28,
      availableWordTypes: ["easy", "medium"],
    },
    3: {
      maxWords: 6,
      challengeTime: 26,
      availableWordTypes: ["easy", "medium"],
    },
    4: {
      maxWords: 7,
      challengeTime: 24,
      availableWordTypes: ["easy", "medium", "hard"],
    },
    5: {
      maxWords: 8,
      challengeTime: 22,
      availableWordTypes: ["medium", "hard"],
    },
    6: {
      maxWords: 9,
      challengeTime: 20,
      availableWordTypes: ["medium", "hard", "very-hard"],
    },
    7: {
      maxWords: 10,
      challengeTime: 18,
      availableWordTypes: ["hard", "very-hard"],
    },
    8: {
      maxWords: 11,
      challengeTime: 16,
      availableWordTypes: ["hard", "very-hard", "expert"],
    },
    9: {
      maxWords: 12,
      challengeTime: 14,
      availableWordTypes: ["very-hard", "expert"],
    },
    10: {
      maxWords: 13,
      challengeTime: 12,
      availableWordTypes: ["very-hard", "expert"],
    },
    11: {
      maxWords: 14,
      challengeTime: 10,
      availableWordTypes: ["very-hard", "expert", "master"],
    },
    12: {
      maxWords: 15,
      challengeTime: 10,
      availableWordTypes: ["very-hard", "expert", "master"],
    },
    13: {
      maxWords: 16,
      challengeTime: 8,
      availableWordTypes: ["very-hard", "expert", "master"],
    },
    14: {
      maxWords: 17,
      challengeTime: 8,
      availableWordTypes: ["very-hard", "expert", "master", "legend"],
    },
    15: {
      maxWords: 18,
      challengeTime: 6,
      availableWordTypes: ["very-hard", "expert", "master", "legend"],
    },
    16: { maxWords: 19, challengeTime: 6, availableWordTypes: ["legend"] },
    17: { maxWords: 20, challengeTime: 5, availableWordTypes: ["legend"] },
    18: {
      maxWords: 21,
      challengeTime: 5,
      availableWordTypes: ["legend", "ultimate"],
    },
    19: { maxWords: 22, challengeTime: 4, availableWordTypes: ["ultimate"] },
    20: { maxWords: 23, challengeTime: 3, availableWordTypes: ["ultimate"] },
  },

  potentialWin: false,
  potentialWinPlayer: null,
  potentialWinWord: "",
  potentialWinCells: [],
  challengeForWin: false,
  humanCanChallengeForWin: false,

  currentChallengeRound: 1, // لتعقب جولات التحدي

  // Challenge types
  challengeTypes: ["مضاد", "مفرد", "جمع", "معنى"],
  aiTurnStarted: false,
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

  // Timer states
  humanTimer: 20,
  aiTimer: 20,
  humanTimerInterval: null,
  aiTimerInterval: null,
  currentTimerTarget: null,

  // Custom Challenge Data
  customChallenges: [],
  currentCustomChallenge: null,
  customChallengeActive: false,
  canCreateChallenge: false,

  // نظام التحدي النهائي
  finalChallengeActive: false,
  finalChallengeSentence: "",
  allSelectedWords: [],
  completedFinalChallenge: false,
  // مساعدة إدارة التحدي النهائي أثناء الاختبار
  pendingFinalChallengeTimeout: null,
  customChallengesCreated: 0,

  levelSystem: {
    human: {
      level: 1,
      xp: 0,
      xpToNextLevel: 100,
      totalXP: 0,
      badges: [],
    },
    ai: {
      level: 1,
      xp: 0,
      xpToNextLevel: 100,
      totalXP: 0,
      badges: [],
    },
  },

  // جدول المستويات
  levelRequirements: [
    { level: 1, xpRequired: 0 },
    { level: 2, xpRequired: 100 },
    { level: 3, xpRequired: 250 },
    { level: 4, xpRequired: 500 },
    { level: 5, xpRequired: 1000 },
    { level: 6, xpRequired: 1500 },
    { level: 7, xpRequired: 2500 },
    { level: 8, xpRequired: 4000 },
    { level: 9, xpRequired: 6000 },
    { level: 10, xpRequired: 8000 },
    { level: 11, xpRequired: 11000 },
    { level: 12, xpRequired: 15000 },
    { level: 13, xpRequired: 20000 },
    { level: 14, xpRequired: 25000 },
    { level: 15, xpRequired: 30000 },
    { level: 16, xpRequired: 40000 },
    { level: 17, xpRequired: 50000 },
    { level: 18, xpRequired: 60000 },
    { level: 19, xpRequired: 80000 },
    { level: 20, xpRequired: 100000 },
  ],

  // الشارات المتاحة
  badgesList: [
    {
      id: "first_win",
      name: "الفائز الأول",
      description: "فوزك الأول في اللعبة",
      icon: "🥇",
    },
    {
      id: "champion",
      name: "البطل",
      description: "الفوز بـ 10 مباريات",
      icon: "🏆",
    },
    {
      id: "master",
      name: "السيد",
      description: "الوصول للمستوى 10",
      icon: "👑",
    },
    {
      id: "challenger",
      name: "المتحدي",
      description: "إنشاء 5 تحديات مخصصة",
      icon: "⚔️",
    },
    {
      id: "perfectionist",
      name: "المتقن",
      description: "الفوز ب 3 مباريات متتالية",
      icon: "✨",
    },
    {
      id: "fast_learner",
      name: "المتعلم السريع",
      description: "الوصول للمستوى 5 في يوم واحد",
      icon: "🚀",
    },
    {
      id: "strategist",
      name: "الاستراتيجي",
      description: "ملء كل الخلايا بكلماتك",
      icon: "🧠",
    },
    {
      id: "word_master",
      name: "سيد الكلمات",
      description: "استخدام جميع الكلمات المتاحة",
      icon: "📚",
    },
    {
      id: "final_challenge_master",
      name: "سيد التحدي النهائي",
      description: "إكمال التحدي النهائي بنجاح",
      icon: "🎖️",
    },
  ],

  // إحصائيات اللاعب
  humanStats: {
    gamesPlayed: 0,
    totalWins: 0,
    totalLosses: 0,
    totalDraws: 0,
    consecutiveWins: 0,
    highestScore: 0,
    wordsUsed: [],
    challengesWon: 0,
    challengesLost: 0,
    totalPointsEarned: 0,
  },

  aiStats: {
    gamesPlayed: 0,
    totalWins: 0,
    totalLosses: 0,
    totalDraws: 0,
  },

  // إحصائيات اليوم
  dailyStats: {
    gamesPlayedToday: 0,
    winsToday: 0,
    xpEarnedToday: 0,
    challengesCompletedToday: 0,
  },
  finalChallengeActive: false,
  finalChallengeSentence: "",
  finalChallengeCompleted: false,
  finalChallengeSource: null, // "win" أو "level" أو "manual"
  finalChallengeWord: "",
  allSelectedWords: [], // الكلمات التي استخدمها اللاعب
  finalChallengeStep: 1,
  finalChallengeModal: null,
  finalChallengeOptions: [],
  finalChallengeCorrectAnswer: "",
  finalChallengeSelectedSentence: null,
  finalChallengeWordData: null,
};
  }
  return gameData;
}

// Game Data - تحديث قاعدة البيانات الكلمات
// const gameData = {
//   wordDatabase: {
//     اواصر: {
//       plural: "روابط",
//       singular: "اصرة",
//       antonym: "فواصل",
//       meaning: "روابط قوية بين الناس أو الأشياء",
//       difficulty: "easy",
//       level: 1,
//     },
//     الفطرة: {
//       plural: "الفطر",
//       singular: "الفطرة",
//       antonym: "الطبع السيئ",
//       meaning: "الطبع السليم الذى خلق اللة علية الانسان",
//       difficulty: "easy",
//       level: 1,
//     },
//     متطفلة: {
//       plural: "متطفلات",
//       singular: "متطفلة",
//       antonym: "مضيفة",
//       meaning: "دخيلة",
//       difficulty: "easy",
//       level: 1,
//     },
//     تعزيز: {
//       plural: "تعزيزات",
//       singular: "تعزيز",
//       antonym: "تضعيف",
//       meaning: "تقوية أو دعم",
//       difficulty: "easy",
//       level: 1,
//     },
//     تحصيلها: {
//       plural: "تحصيلات",
//       singular: "تحصيلها",
//       antonym: "عدم التحصيل",
//       meaning: "الحصول عليها ومعرفتها",
//       difficulty: "hard",
//       level: 3,
//     },
//     تباينت: {
//       plural: "اختلافات",
//       singular: "تباينت",
//       antonym: " تشابهت",
//       meaning: "اختلفت",
//       difficulty: "hard",
//       level: 3,
//     },
//     ترسيخها: {
//       plural: "ترسيخات",
//       singular: "ترسيخها",
//       antonym: "زعزعتها",
//       meaning: "تثبيتها وترسيخها في العقل",
//       difficulty: "very-hard",
//       level: 4,
//     },
//     يلح: {
//       plural: "ملحون",
//       singular: "يلح",
//       antonym: "يتوقف",
//       meaning: "يداوم او يستمر",
//       difficulty: "very-hard",
//       level: 4,
//     },
//     يطوف: {
//       plural: "طائفون",
//       singular: "يطوف",
//       antonym: "يتوقف",
//       meaning: "يدور او يحوم",
//       difficulty: "easy",
//       level: 1,
//     },
//     لم_تعبأ: {
//       plural: "غير المهتمون",
//       singular: "لم_تعبأ",
//       antonym: "تهتم",
//       meaning: "لم تبال بة",
//       difficulty: "easy",
//       level: 1,
//     },
//     ساعدها: {
//       plural: "سواعد",
//       singular: "ساعدها",
//       antonym: "عقبتها",
//       meaning: "ما بين المرفق والكتف",
//       difficulty: "medium",
//       level: 2,
//     },
//     تتخطاها: {
//       plural: "المتخطون",
//       singular: "تتخطاها",
//       antonym: "تتبعها",
//       meaning: "تتجاوزها",
//       difficulty: "medium",
//       level: 2,
//     },
//     عبوسا: {
//       plural: "متجهمون",
//       singular: "عابس",
//       antonym: "مستبشرا",
//       meaning: "متجهما",
//       difficulty: "hard",
//       level: 3,
//     },
//     حباهم: {
//       plural: "المختصين",
//       singular: "المختص",
//       antonym: "حرمهم",
//       meaning: "اختصهم",
//       difficulty: "hard",
//       level: 3,
//     },
//     المنية: {
//       plural: "المنايا",
//       singular: "المنية",
//       antonym: "الحياة",
//       meaning: "الموت",
//       difficulty: "very-hard",
//       level: 4,
//     },
//     فريد: {
//       plural: "فرادى",
//       singular: "فريد",
//       antonym: "مألوف",
//       meaning: "ذي تميز وفرادى",
//       difficulty: "very-hard",
//       level: 4,
//     },
//     مبدع: {
//       plural: "مبدعون",
//       singular: "مبدع",
//       antonym: "مقلد",
//       meaning: "ذي إبداع وابتكار",
//       difficulty: "expert",
//       level: 5,
//     },
//     شتى: {
//       plural: "شتيت",
//       singular: "مختلف",
//       antonym: "عادي",
//       meaning: "مختلف وغير متشابه",
//       difficulty: "expert",
//       level: 5,
//     },
//   },
//   // Word database with related words

//   levelDifficultySettings: {
//     1: { maxWords: 5, challengeTime: 30, availableWordTypes: ["easy"] },
//     2: {
//       maxWords: 8,
//       challengeTime: 28,
//       availableWordTypes: ["easy", "medium"],
//     },
//     3: {
//       maxWords: 6,
//       challengeTime: 26,
//       availableWordTypes: ["easy", "medium"],
//     },
//     4: {
//       maxWords: 7,
//       challengeTime: 24,
//       availableWordTypes: ["easy", "medium", "hard"],
//     },
//     5: {
//       maxWords: 8,
//       challengeTime: 22,
//       availableWordTypes: ["medium", "hard"],
//     },
//     6: {
//       maxWords: 9,
//       challengeTime: 20,
//       availableWordTypes: ["medium", "hard", "very-hard"],
//     },
//     7: {
//       maxWords: 10,
//       challengeTime: 18,
//       availableWordTypes: ["hard", "very-hard"],
//     },
//     8: {
//       maxWords: 11,
//       challengeTime: 16,
//       availableWordTypes: ["hard", "very-hard", "expert"],
//     },
//     9: {
//       maxWords: 12,
//       challengeTime: 14,
//       availableWordTypes: ["very-hard", "expert"],
//     },
//     10: {
//       maxWords: 13,
//       challengeTime: 12,
//       availableWordTypes: ["very-hard", "expert"],
//     },
//     11: {
//       maxWords: 14,
//       challengeTime: 10,
//       availableWordTypes: ["very-hard", "expert", "master"],
//     },
//     12: {
//       maxWords: 15,
//       challengeTime: 10,
//       availableWordTypes: ["very-hard", "expert", "master"],
//     },
//     13: {
//       maxWords: 16,
//       challengeTime: 8,
//       availableWordTypes: ["very-hard", "expert", "master"],
//     },
//     14: {
//       maxWords: 17,
//       challengeTime: 8,
//       availableWordTypes: ["very-hard", "expert", "master", "legend"],
//     },
//     15: {
//       maxWords: 18,
//       challengeTime: 6,
//       availableWordTypes: ["very-hard", "expert", "master", "legend"],
//     },
//     16: { maxWords: 19, challengeTime: 6, availableWordTypes: ["legend"] },
//     17: { maxWords: 20, challengeTime: 5, availableWordTypes: ["legend"] },
//     18: {
//       maxWords: 21,
//       challengeTime: 5,
//       availableWordTypes: ["legend", "ultimate"],
//     },
//     19: { maxWords: 22, challengeTime: 4, availableWordTypes: ["ultimate"] },
//     20: { maxWords: 23, challengeTime: 3, availableWordTypes: ["ultimate"] },
//   },

//   potentialWin: false,
//   potentialWinPlayer: null,
//   potentialWinWord: "",
//   potentialWinCells: [],
//   challengeForWin: false,
//   humanCanChallengeForWin: false,

//   currentChallengeRound: 1, // لتعقب جولات التحدي

//   // Challenge types
//   challengeTypes: ["مضاد", "مفرد", "جمع", "معنى"],
//   aiTurnStarted: false,
//   // Game state
//   currentPlayer: "human",
//   board: Array(9).fill(null),
//   aiWord: "",
//   humanWord: "",
//   aiPoints: 0,
//   humanPoints: 0,
//   gameOver: false,
//   winner: null,
//   currentChallengeAnswer: "",
//   currentChallengeOptions: [],
//   selectedWord: "",
//   waitingForPlacement: false,
//   placedWords: [],
//   aiDifficulty: 0.6,
//   maxDifficulty: 0.95,
//   challengeTimerInterval: null,
//   timerSoundInterval: null,

//   // Game flow state
//   bothWordsPlaced: false,
//   currentRound: 0,
//   humanPlacedThisRound: false,
//   aiPlacedThisRound: false,
//   challengePhase: false,

//   // Player names
//   humanPlayerName: "أنت",
//   aiPlayerName: "الخصم",

//   // Challenge data
//   currentChallengeType: "",
//   currentChallengeWord: "",

//   // Animation states
//   isAnimating: false,
//   animationQueue: [],

//   // Timer states
//   humanTimer: 20,
//   aiTimer: 20,
//   humanTimerInterval: null,
//   aiTimerInterval: null,
//   currentTimerTarget: null,

//   // Custom Challenge Data
//   customChallenges: [],
//   currentCustomChallenge: null,
//   customChallengeActive: false,
//   canCreateChallenge: false,

//   // نظام التحدي النهائي
//   finalChallengeActive: false,
//   finalChallengeSentence: "",
//   allSelectedWords: [],
//   completedFinalChallenge: false,
//   // مساعدة إدارة التحدي النهائي أثناء الاختبار
//   pendingFinalChallengeTimeout: null,
//   customChallengesCreated: 0,

//   levelSystem: {
//     human: {
//       level: 1,
//       xp: 0,
//       xpToNextLevel: 100,
//       totalXP: 0,
//       badges: [],
//     },
//     ai: {
//       level: 1,
//       xp: 0,
//       xpToNextLevel: 100,
//       totalXP: 0,
//       badges: [],
//     },
//   },

//   // جدول المستويات
//   levelRequirements: [
//     { level: 1, xpRequired: 0 },
//     { level: 2, xpRequired: 100 },
//     { level: 3, xpRequired: 250 },
//     { level: 4, xpRequired: 500 },
//     { level: 5, xpRequired: 1000 },
//     { level: 6, xpRequired: 1500 },
//     { level: 7, xpRequired: 2500 },
//     { level: 8, xpRequired: 4000 },
//     { level: 9, xpRequired: 6000 },
//     { level: 10, xpRequired: 8000 },
//     { level: 11, xpRequired: 11000 },
//     { level: 12, xpRequired: 15000 },
//     { level: 13, xpRequired: 20000 },
//     { level: 14, xpRequired: 25000 },
//     { level: 15, xpRequired: 30000 },
//     { level: 16, xpRequired: 40000 },
//     { level: 17, xpRequired: 50000 },
//     { level: 18, xpRequired: 60000 },
//     { level: 19, xpRequired: 80000 },
//     { level: 20, xpRequired: 100000 },
//   ],

//   // الشارات المتاحة
//   badgesList: [
//     {
//       id: "first_win",
//       name: "الفائز الأول",
//       description: "فوزك الأول في اللعبة",
//       icon: "🥇",
//     },
//     {
//       id: "champion",
//       name: "البطل",
//       description: "الفوز بـ 10 مباريات",
//       icon: "🏆",
//     },
//     {
//       id: "master",
//       name: "السيد",
//       description: "الوصول للمستوى 10",
//       icon: "👑",
//     },
//     {
//       id: "challenger",
//       name: "المتحدي",
//       description: "إنشاء 5 تحديات مخصصة",
//       icon: "⚔️",
//     },
//     {
//       id: "perfectionist",
//       name: "المتقن",
//       description: "الفوز ب 3 مباريات متتالية",
//       icon: "✨",
//     },
//     {
//       id: "fast_learner",
//       name: "المتعلم السريع",
//       description: "الوصول للمستوى 5 في يوم واحد",
//       icon: "🚀",
//     },
//     {
//       id: "strategist",
//       name: "الاستراتيجي",
//       description: "ملء كل الخلايا بكلماتك",
//       icon: "🧠",
//     },
//     {
//       id: "word_master",
//       name: "سيد الكلمات",
//       description: "استخدام جميع الكلمات المتاحة",
//       icon: "📚",
//     },
//     {
//       id: "final_challenge_master",
//       name: "سيد التحدي النهائي",
//       description: "إكمال التحدي النهائي بنجاح",
//       icon: "🎖️",
//     },
//   ],

//   // إحصائيات اللاعب
//   humanStats: {
//     gamesPlayed: 0,
//     totalWins: 0,
//     totalLosses: 0,
//     totalDraws: 0,
//     consecutiveWins: 0,
//     highestScore: 0,
//     wordsUsed: [],
//     challengesWon: 0,
//     challengesLost: 0,
//     totalPointsEarned: 0,
//   },

//   aiStats: {
//     gamesPlayed: 0,
//     totalWins: 0,
//     totalLosses: 0,
//     totalDraws: 0,
//   },

//   // إحصائيات اليوم
//   dailyStats: {
//     gamesPlayedToday: 0,
//     winsToday: 0,
//     xpEarnedToday: 0,
//     challengesCompletedToday: 0,
//   },
//   finalChallengeActive: false,
//   finalChallengeSentence: "",
//   finalChallengeCompleted: false,
//   finalChallengeSource: null, // "win" أو "level" أو "manual"
//   finalChallengeWord: "",
//   allSelectedWords: [], // الكلمات التي استخدمها اللاعب
//   finalChallengeStep: 1,
//   finalChallengeModal: null,
//   finalChallengeOptions: [],
//   finalChallengeCorrectAnswer: "",
//   finalChallengeSelectedSentence: null,
//   finalChallengeWordData: null,
// };

// ================== نظام الكلمات حسب المستوى ==================

// دالة الحصول على الكلمات المتاحة حسب المستوى
function getAvailableWordsByLevel(player) {
  const playerData = gameData.levelSystem[player];
  if (!playerData) return [];

  const playerLevel = playerData.level;
  const levelSettings =
    gameData.levelDifficultySettings[playerLevel] ||
    gameData.levelDifficultySettings[1];

  // التحقق من وجود بيانات ابتكار نشط من صفحة المعلم
  const urlParams = new URLSearchParams(window.location.search);
  const isCustomMode = urlParams.get('custom') === 'true';
  const activeCustomRaw = localStorage.getItem('active_linguist_custom');
  
  if (isCustomMode && activeCustomRaw) {
    try {
      const customData = JSON.parse(activeCustomRaw);
      if (customData && customData.words && customData.words.length > 0) {
        // عزل البيانات: إفراغ قاعدة البيانات الأصلية لضمان عدم ظهور أي كلمات غير مبتكرة
        gameData.wordDatabase = {};
        
        // تحديث إعدادات المستويات إذا كان تحدياً عميقاً
        if (customData.type === 'deep' && customData.targetScores) {
          for (let i = 1; i <= 3; i++) gameData.levelDifficultySettings[i].targetScore = customData.targetScores.level1_3;
          for (let i = 4; i <= 6; i++) gameData.levelDifficultySettings[i].targetScore = customData.targetScores.level4_6;
          for (let i = 7; i <= 9; i++) gameData.levelDifficultySettings[i].targetScore = customData.targetScores.level7_9;
        }

        // ملء قاعدة البيانات بالكلمات المبتكرة فقط
        customData.words.forEach(item => {
          gameData.wordDatabase[item.word] = {
            meaning: item.meaning,
            opposite: item.opposite || "",
            singular: item.singular || "",
            plural: item.plural || "",
            correctSentences: item.correctSentences || [],
            wrongSentences: item.wrongSentences || [],
            difficulty: "easy",
            level: customData.type === 'deep' ? item.level : 1,
            custom: true
          };
        });
        
        // تصفية الكلمات حسب المستوى الحالي للاعب في التحدي العميق
        let customWords;
        if (customData.type === 'deep') {
          customWords = customData.words
            .filter(w => w.level <= playerLevel)
            .map(w => w.word)
            .filter(w => !gameData.placedWords.includes(w));
        } else {
          customWords = customData.words
            .map(w => w.word)
            .filter(w => !gameData.placedWords.includes(w));
        }

        if (customWords.length > 0) {
           console.log(`🎓 استخدام كلمات الابتكار النشط (${customData.type}) حصرياً:`, customWords);
           return customWords;
        } else {
           // إعادة تدوير الكلمات المبتكرة المتاحة للمستوى الحالي لضمان عدم توقف اللعبة
           const availableWords = customData.words
             .filter(w => customData.type === 'deep' ? w.level <= playerLevel : true)
             .map(w => w.word);
           return availableWords.length > 0 ? availableWords : customData.words.map(w => w.word);
        }
      }
    } catch (e) {
      console.error("❌ خطأ في قراءة الابتكار النشط:", e);
    }
  }

  // تصفية الكلمات حسب مستوى الصعوبة المسموح به (النظام الأصلي)
  const allWords = Object.keys(gameData.wordDatabase);

  const availableWords = allWords.filter((word) => {
    const wordData = gameData.wordDatabase[word];
    return (
      levelSettings.availableWordTypes.includes(wordData.difficulty) &&
      wordData.level <= playerLevel &&
      !gameData.placedWords.includes(word)
    );
  });

  return availableWords;
}

// دالة الحصول على الكلمات للعرض في القائمة (محدودة بعدد)
function getWordsForDisplay(player) {
  const availableWords = getAvailableWordsByLevel(player);
  const playerLevel = gameData.levelSystem[player].level;
  const levelSettings =
    gameData.levelDifficultySettings[playerLevel] ||
    gameData.levelDifficultySettings[1];

  const shuffled = shuffleArray(availableWords);
  const selectedWords = shuffled.slice(0, levelSettings.maxWords);

  console.log(
    `🎯 الكلمات المختارة للعرض (${player} - المستوى ${playerLevel}):`,
    selectedWords.map((w) => `${w} (${gameData.wordDatabase[w].difficulty})`),
  );

  return selectedWords;
}

// دالة الحصول على وقت التحدي حسب المستوى
function getChallengeTimeByLevel(player) {
  const playerLevel = gameData.levelSystem[player].level;
  const levelSettings =
    gameData.levelDifficultySettings[playerLevel] ||
    gameData.levelDifficultySettings[1];
  return levelSettings.challengeTime;
}

// دالة الحصول على لون الصعوبة
function getDifficultyColor(difficulty) {
  const colors = {
    easy: "var(--success)",
    medium: "var(--primary)",
    hard: "var(--warning)",
    "very-hard": "var(--warning-dark)",
    expert: "var(--ai)",
    master: "var(--highlight)",
    legend: "var(--legend)",
    ultimate: "var(--ultimate)",
  };
  return colors[difficulty] || "var(--text)";
}

// دالة الحصول على أيقونة الصعوبة
function getDifficultyIcon(difficulty) {
  const icons = {
    easy: "🌱",
    medium: "🌿",
    hard: "🌳",
    "very-hard": "🔥",
    expert: "🧠",
    master: "👑",
    legend: "⭐",
    ultimate: "⚡",
  };
  return icons[difficulty] || "📝";
}

// خوارزمية خلط آمنة (Fisher–Yates) للتأكد من أن shuffleArray متاحة
function shuffleArray(arr) {
  if (!Array.isArray(arr)) return [];
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function showHumanWordSelection() {
  if (!elements.humanWordGrid) return;

  elements.humanWordGrid.innerHTML = "";
  gameData.waitingForPlacement = false;

  // رسالة مختصرة جداً
  if (elements.humanText) {
    elements.humanText.textContent = `اختر كلمة ثم انقر على خلية لوضعها`;
    elements.humanText.style.fontSize = "1em";
    elements.humanText.style.color = "var(--text)";
  }

  const availableWords = getWordsForDisplay("human");

  if (availableWords.length === 0) {
    const messageDiv = document.createElement("div");
    messageDiv.className = "word-item";
    messageDiv.textContent = "لا توجد كلمات متاحة";
    messageDiv.style.color = "var(--danger)";
    messageDiv.style.backgroundColor = "var(--status-normal)";
    elements.humanWordGrid.appendChild(messageDiv);
    return;
  }

  setupGridLayout(
    elements.humanWordGrid,
    "repeat(auto-fill, minmax(140px, 1fr))",
    "300px",
  );

  availableWords.forEach((word, index) => {
    setTimeout(() => {
      const div = createWordElementWithLevel(word, true);
      div.onclick = function () {
        try {
          if (typeof selectHumanWord === "function") {
            selectHumanWord(word, this);
          } else {
            gameData.selectedWord = word;
            gameData.waitingForPlacement = true;
            if (elements.humanText) {
              elements.humanText.textContent = `اختر خلية لوضع الكلمة`;
            }
          }
        } catch (error) {
          console.error("❌ خطأ في selectHumanWord:", error);
        }
      };
      elements.humanWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "1";
        div.style.transform = "translateY(0)";
      }, 50);
    }, index * 100);
  });
}

// ================== دالة اختيار كلمة اللاعب ==================
function selectHumanWord(word, el) {
  console.log(`🎯 اختيار كلمة: "${word}"`);

  // تشغيل صوت اختيار الكلمة
  SoundManager.playWordSelect();

  // التحقق من المدخلات
  if (!word || typeof word !== "string") {
    console.error("❌ كلمة غير صالحة:", word);
    return;
  }

  // التحقق إذا كان اللاعب قد وضع كلمة بالفعل في هذه الجولة
  if (gameData.humanPlacedThisRound) {
    console.log("⚠️ لقد وضعت كلمة بالفعل هذه الجولة!");
    return;
  }

  // التحقق من وجود عنصر grid
  if (!elements.humanWordGrid) {
    console.error("❌ humanWordGrid غير موجود!");
    return;
  }

  // إلغاء تحديد جميع الكلمات في القائمة
  const wordItems = elements.humanWordGrid.querySelectorAll(".word-item");
  wordItems.forEach((item) => {
    item.classList.remove("selected");
    item.style.transform = "scale(1)";
    item.style.boxShadow = "none";
    item.style.backgroundColor = "";
    item.style.color = "";
  });

  // تحديد الكلمة المختارة
  if (el) {
    const wordData = gameData.wordDatabase[word];
    const difficultyColor = getDifficultyColor(
      wordData?.difficulty || "medium",
    );

    el.classList.add("selected");
    el.style.transform = "scale(1.02)";
    el.style.boxShadow = `0 8px 18px ${difficultyColor}40`;
    el.style.backgroundColor = difficultyColor;
    el.style.color = "white";

    const metaElement = el.querySelector(".word-meta");
    if (metaElement) {
      metaElement.style.color = "white";
    }
  }

  // تحديث بيانات اللعبة
  gameData.humanWord = word;
  gameData.selectedWord = word;
  gameData.waitingForPlacement = true;

  // تحديث واجهة المستخدم (إزالة الرسائل الطويلة)
  try {
    // تحديث كلمة البداية فقط (بدون رسائل)
    if (elements.humanStartWord) {
      safeUpdateText(elements.humanStartWord, word);
      elements.humanStartWord.style.color = getDifficultyColor(
        gameData.wordDatabase[word]?.difficulty || "medium",
      );
      elements.humanStartWord.style.fontWeight = "bold";
    }

    // تحديث نص لوحة اللاعب البشري (رسالة مختصرة جداً)
    if (elements.humanText) {
      elements.humanText.textContent = `اختر خلية فارغة لوضع الكلمة`;
      elements.humanText.style.color = "var(--primary)";
      elements.humanText.style.fontSize = "1em";
    }
  } catch (error) {
    console.error("❌ خطأ في تحديث واجهة المستخدم:", error);
  }

  console.log("✅ اكتمل اختيار الكلمة بنجاح");
}

// دالة إنشاء عنصر كلمة مع معلومات المستوى
function createWordElementWithLevel(
  text,
  clickable = false,
  isSelected = false,
) {
  const wordData = gameData.wordDatabase[text];
  const difficulty = wordData ? wordData.difficulty : "medium";
  const level = wordData ? wordData.level : 1;
  const difficultyColor = getDifficultyColor(difficulty);
  const difficultyIcon = getDifficultyIcon(difficulty);

  const div = document.createElement("div");
  div.className = "word-item level-word-item";

  div.innerHTML = `
    <div class="word-content">
      <div class="word-main">${text}</div>
      <div class="word-meta">
        <span class="word-difficulty" style="color: ${difficultyColor}">
          ${difficultyIcon}
        </span>
      </div>
    </div>
  `;

  div.style.opacity = "0";
  div.style.transform = "translateY(10px)";
  div.style.padding = "12px 8px";
  div.style.fontSize = "1em";
  div.style.minHeight = "60px";
  div.style.display = "flex";
  div.style.flexDirection = "column";
  div.style.alignItems = "center";
  div.style.justifyContent = "center";
  div.style.textAlign = "center";
  div.style.borderRadius = "8px";
  div.style.cursor = clickable ? "pointer" : "default";
  div.style.transition = "all 0.3s ease";
  div.style.backgroundColor = clickable
    ? "var(--status-hover)"
    : "var(--status-normal)";
  div.style.border = `2px solid ${difficultyColor}30`;

  if (isSelected) {
    div.style.backgroundColor = difficultyColor;
    div.style.color = "white";
    div.style.boxShadow = `0 10px 24px ${difficultyColor}40`;
    div.querySelector(".word-meta").style.color = "white";
  }

  return div;
}

function showAIAvailableWords() {
  if (!elements.aiWordGrid) return;

  elements.aiWordGrid.innerHTML = "";

  const availableWords = getWordsForDisplay("ai");

  if (availableWords.length === 0) {
    const messageDiv = document.createElement("div");
    messageDiv.className = "word-item";
    messageDiv.textContent = "لا توجد كلمات متاحة";
    messageDiv.style.color = "var(--danger)";
    messageDiv.style.backgroundColor = "var(--status-normal)";
    elements.aiWordGrid.appendChild(messageDiv);
    return;
  }

  setupGridLayout(
    elements.aiWordGrid,
    "repeat(auto-fill, minmax(140px, 1fr))",
    "300px",
  );

  availableWords.forEach((word, index) => {
    setTimeout(() => {
      const div = createWordElementWithLevel(word, false); // غير قابل للنقر
      elements.aiWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "0.7"; // شفافية للإشارة إلى أنها للعرض فقط
        div.style.transform = "translateY(0)";
      }, 50);
    }, index * 100);
  });

  // تحديث نص AI
  if (elements.aiText) {
    elements.aiText.textContent = `🤖 الخصم يختار من بين ${availableWords.length} كلمة`;
  }
}

// ================== دوال مساعدة للتعامل مع العناصر بأمان ==================

// دالة لتحديث نص عنصر بأمان
function safeUpdateText(element, text) {
  if (element && typeof element.textContent !== "undefined") {
    element.textContent = text;
    return true;
  }
  return false;
}

// دالة لإضافة class لعنصر بأمان
function safeAddClass(element, className) {
  if (element && element.classList) {
    element.classList.add(className);
    return true;
  }
  return false;
}

// دالة لإزالة class من عنصر بأمان
function safeRemoveClass(element, className) {
  if (element && element.classList) {
    element.classList.remove(className);
    return true;
  }
  return false;
}

// ================== التحقق من إجابة الجملة ==================
function checkSentenceAnswer() {
  const selected = gameData.finalChallengeSelectedSentence;
  const feedback = document.getElementById("sentence-feedback");
  const nextBtn = document.getElementById("next-step-btn");

  if (!selected) {
    if (feedback) {
      feedback.innerHTML =
        '<p style="color: var(--warning);">⚠️ يرجى اختيار جملة أولاً!</p>';
    }
    return;
  }

  const isCorrect = selected.correct;

  if (feedback) {
    if (isCorrect) {
      feedback.innerHTML = `
        <div class="correct-feedback">
          <p style="color: var(--success); font-size: 1.2em; font-weight: bold;">
            🎉 إجابة صحيحة!
          </p>
          <p>${selected.explanation}</p>
          <div class="rewards">
            <p><strong>🎁 المكافآت:</strong></p>
            <ul>
              <li>+50 نقطة إضافية</li>
              <li>+100 XP</li>
              <li>شارة التحدي النهائي</li>
            </ul>
          </div>
        </div>
      `;

      // منح المكافآت
      gameData.humanPoints += 50;
      addXP("human", 100, "إكمال التحدي النهائي بنجاح");
      awardBadge("human", "final_challenge_master");
    } else {
      feedback.innerHTML = `
        <div class="incorrect-feedback">
          <p style="color: var(--danger); font-size: 1.2em; font-weight: bold;">
            ❌ إجابة خاطئة
          </p>
          <p>الجملة الصحيحة هي: "<em>${gameData.finalChallengeCorrectAnswer.text}</em>"</p>
          <p><strong>التوضيح:</strong> ${gameData.finalChallengeCorrectAnswer.explanation}</p>
          <div class="rewards">
            <p><strong>🎁 مكافأة المشاركة:</strong></p>
            <ul>
              <li>+25 نقطة</li>
              <li>+50 XP</li>
            </ul>
          </div>
        </div>
      `;

      // مكافأة المشاركة
      gameData.humanPoints += 25;
      addXP("human", 50, "مشاركة في التحدي النهائي");
    }

    updatePointsDisplay();
  }

  if (nextBtn) {
    nextBtn.disabled = true;
    nextBtn.textContent = "جاري الانتقال...";

    // الانتقال للخطوة 3 بعد 6 ثوان
    setTimeout(() => {
      gameData.finalChallengeStep = 3;
      gameData.finalChallengeCompleted = true;
      showChallengeStep(3);
      showPostChallengeResults();
    }, 6000);
  }
}

// ================== معالجة انتهاء الوقت بدون إجابة ==================
function handleTimeExpiredNoCorrectAnswer() {
  const feedback = document.getElementById("sentence-feedback");
  const nextBtn = document.getElementById("next-step-btn");

  console.log("⏰ معالجة انتهاء الوقت - اللاعب لم يختر إجابة");

  if (feedback) {
    feedback.innerHTML = `
      <div class="timeout-feedback">
        <p style="color: var(--danger); font-size: 1.2em; font-weight: bold;">
          ⏰ انتهى الوقت!
        </p>
        <p>لم تختر إجابة في الوقت المحدد (30 ثانية).</p>
        <p>الجملة الصحيحة هي: "<em>${gameData.finalChallengeCorrectAnswer.text}</em>"</p>
        <p><strong>التوضيح:</strong> ${gameData.finalChallengeCorrectAnswer.explanation}</p>
        <div class="rewards">
          <p><strong>📝 عدم الإجابة في الوقت:</strong></p>
          <ul>
            <li>+0 نقاط</li>
            <li>+25 XP (تشجيع المشاركة)</li>
          </ul>
        </div>
      </div>
    `;

    // منح نقاط التشجيع فقط
    gameData.humanPoints += 0; // لا توجد نقاط للتأخير بدون إجابة
    addXP("human", 25, "محاولة إجابة على التحدي النهائي (انتهى الوقت)");

    updatePointsDisplay();
  }

  if (nextBtn) {
    nextBtn.disabled = true;
    nextBtn.textContent = "جاري الانتقال...";

    // الانتقال للخطوة 3 بعد 3 ثوان
    setTimeout(() => {
      gameData.finalChallengeStep = 3;
      gameData.finalChallengeCompleted = true;
      showChallengeStep(3);
      showPostChallengeResults();
    }, 3000);
  }
}

// ================== عرض نتائج ما بعد التحدي ==================
function showPostChallengeResults() {
  displayLearnedWords();
  displayChallengeStats();
}

// ================== عرض الكلمات المتعلمة ==================
function displayLearnedWords() {
  const container = document.getElementById("learned-words");
  if (!container) return;

  // جمع جميع الكلمات التي استخدمها كلا اللاعبين
  const allWordsUsed = new Map(); // نستخدم Map لحفظ معلومات الكلمة

  // إضافة كلمات اللاعب البشري
  gameData.placedWords.forEach((word) => {
    if (gameData.wordDatabase[word] && !allWordsUsed.has(word)) {
      allWordsUsed.set(word, {
        ...gameData.wordDatabase[word],
        usedBy: "human",
      });
    }
  });

  // إضافة كلمات الـ AI
  gameData.board.forEach((cell) => {
    if (cell && cell.word && gameData.wordDatabase[cell.word]) {
      if (!allWordsUsed.has(cell.word)) {
        allWordsUsed.set(cell.word, {
          ...gameData.wordDatabase[cell.word],
          usedBy: "ai",
        });
      }
    }
  });

  const words = Array.from(allWordsUsed.entries()).slice(0, 20);

  if (words.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📚</div>
        <p>لم تستخدم أي كلمات جديدة في هذه الجولة</p>
      </div>
    `;
    return;
  }

  // احسب إحصائيات الكلمات
  const humanWordsCount = words.filter(
    ([_, data]) => data.usedBy === "human",
  ).length;
  const aiWordsCount = words.filter(([_, data]) => data.usedBy === "ai").length;
  const easyCount = words.filter(
    ([_, data]) => data.difficulty === "سهل",
  ).length;
  const mediumCount = words.filter(
    ([_, data]) => data.difficulty === "متوسط",
  ).length;
  const hardCount = words.filter(
    ([_, data]) => data.difficulty === "صعب",
  ).length;

  container.innerHTML = `
    <!-- شريط تصفية الكلمات - مركز -->
    <div class="words-filter-bar">
      <button class="filter-btn active" data-filter="all">الجميع (${words.length})</button>
      <button class="filter-btn" data-filter="human">كلماتي (${humanWordsCount})</button>
      <button class="filter-btn" data-filter="ai">كلمات الخصم (${aiWordsCount})</button>
    </div>
    
    <!-- الحاوية الرئيسية - تنقسم إلى جزءين -->
    <div class="learned-words-container">
      <!-- الجزء الأول: عرض الكلمات -->
      <div class="words-section">
        <h3 class="section-header">🎓 الكلمات المستخدمة</h3>
        <div class="words-grid-enhanced">
          ${words
            .map(([word, wordData]) => {
              const playerUsed = wordData.usedBy === "human" ? "أنت" : "الخصم";
              const playerIcon = wordData.usedBy === "human" ? "👤" : "🤖";
              const difficulty = wordData.difficulty || "متوسط";
              const difficultyColor =
                difficulty === "سهل"
                  ? "#22c55e"
                  : difficulty === "صعب"
                    ? "#ef4444"
                    : "#f59e0b";
              const difficultyEmoji =
                difficulty === "سهل"
                  ? "⭐"
                  : difficulty === "صعب"
                    ? "⭐⭐⭐"
                    : "⭐⭐";

              return `
                <div class="word-card-enhanced" data-player="${wordData.usedBy}">
                  <!-- أعلى البطاقة -->
                  <div class="card-header-enhanced">
                    <div class="word-title-section">
                      <div class="word-text-large">${word}</div>
                      <div class="word-meta">
                        <span class="player-badge" style="--player-color: ${wordData.usedBy === "human" ? "var(--success)" : "var(--ai)"};">
                          ${playerIcon} ${playerUsed}
                        </span>
                      </div>
                    </div>
                    <div class="difficulty-badge" style="background-color: ${difficultyColor}20; color: ${difficultyColor};">
                      <span class="difficulty-stars">${difficultyEmoji}</span>
                      <span class="difficulty-text">${difficulty}</span>
                    </div>
                  </div>
                  
                  <!-- محتوى البطاقة -->
                  <div class="card-content-enhanced">
                    ${
                      wordData.meaning
                        ? `
                      <div class="detail-item">
                        <div class="detail-icon">📖</div>
                        <div class="detail-text">
                          <div class="detail-label">المعنى</div>
                          <div class="detail-value">${wordData.meaning}</div>
                        </div>
                      </div>
                    `
                        : ""
                    }
                    
                    ${
                      wordData.singular
                        ? `
                      <div class="detail-item">
                        <div class="detail-icon">1️⃣</div>
                        <div class="detail-text">
                          <div class="detail-label">المفرد</div>
                          <div class="detail-value">${wordData.singular}</div>
                        </div>
                      </div>
                    `
                        : ""
                    }
                    
                    ${
                      wordData.plural
                        ? `
                      <div class="detail-item">
                        <div class="detail-icon">📚</div>
                        <div class="detail-text">
                          <div class="detail-label">الجمع</div>
                          <div class="detail-value">${wordData.plural}</div>
                        </div>
                      </div>
                    `
                        : ""
                    }
                    
                    ${
                      wordData.antonym
                        ? `
                      <div class="detail-item">
                        <div class="detail-icon">🔄</div>
                        <div class="detail-text">
                          <div class="detail-label">المضاد</div>
                          <div class="detail-value">${wordData.antonym}</div>
                        </div>
                      </div>
                    `
                        : ""
                    }
                    
                    ${
                      wordData.level
                        ? `
                      <div class="detail-item">
                        <div class="detail-icon">📊</div>
                        <div class="detail-text">
                          <div class="detail-label">المستوى</div>
                          <div class="detail-value">المستوى ${wordData.level}</div>
                        </div>
                      </div>
                    `
                        : ""
                    }
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
      
      <!-- الجزء الثاني: الإحصائيات -->
      <div class="stats-section">
        <h3 class="section-header">📊 الإحصائيات</h3>
        
        <!-- رأس الإحصائيات -->
        <div class="learned-words-header">
          <div class="header-stats">
            <div class="stat-item">
              <div class="stat-number">${words.length}</div>
              <div class="stat-text">إجمالي</div>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item">
              <div class="stat-number">👤</div>
              <div class="stat-text">${humanWordsCount}</div>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item">
              <div class="stat-number">🤖</div>
              <div class="stat-text">${aiWordsCount}</div>
            </div>
          </div>
        </div>
        
        <!-- إحصائيات الصعوبة -->
        <div class="difficulty-stats-bar">
          <div class="difficulty-stat" style="--difficulty-color: #22c55e;">
            <span class="stat-label">سهلة</span>
            <span class="stat-count">${easyCount}</span>
          </div>
          <div class="difficulty-stat" style="--difficulty-color: #f59e0b;">
            <span class="stat-label">متوسطة</span>
            <span class="stat-count">${mediumCount}</span>
          </div>
          <div class="difficulty-stat" style="--difficulty-color: #ef4444;">
            <span class="stat-label">صعبة</span>
            <span class="stat-count">${hardCount}</span>
          </div>
        </div>
      </div>
    </div>
  `;

  // إضافة event listeners للأزرار الفاتحة
  setTimeout(() => {
    const filterBtns = container.querySelectorAll(".filter-btn");
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", function () {
        // إزالة active من الكل
        filterBtns.forEach((b) => b.classList.remove("active"));
        // إضافة active للزر الحالي
        this.classList.add("active");

        const filter = this.dataset.filter;
        const cards = container.querySelectorAll(".word-card-enhanced");

        cards.forEach((card) => {
          if (filter === "all") {
            card.style.display = "";
          } else {
            card.style.display = card.dataset.player === filter ? "" : "none";
          }
        });
      });
    });
  }, 100);
}

// ================== عرض إحصائيات التحدي ==================
function displayChallengeStats() {
  const container = document.getElementById("potential-challenges");
  gameData.humanStats.gamesPlayed =
    gameData.humanStats.totalDraws +
    gameData.humanStats.totalLosses +
    gameData.humanStats.totalWins;

  if (!container) return;

  const stats = {
    totalWords: gameData.allSelectedWords.length,
    totalPoints: gameData.humanPoints,
    totalXP: gameData.levelSystem.human.xp,
    level: gameData.levelSystem.human.level,
    gamesPlayed: gameData.humanStats.gamesPlayed || 0,
    totalWins: gameData.humanStats.totalWins || 0,
    totalLosses: gameData.humanStats.totalLosses || 0,
    totalDraws: gameData.humanStats.totalDraws || 0,
  };

  // حساب نسب الفوز
  const winRate =
    stats.gamesPlayed > 0
      ? Math.round((stats.totalWins / stats.gamesPlayed) * 100)
      : 0;

  // ✅ حساب إحصائيات الأداء وإنشاء HTML تحليل الأداء
  const performanceStats = calculatePlayerPerformanceStats();
  const performanceAnalyticsHTML = createPerformanceAnalyticsHTML(
    performanceStats,
    "win",
  );

  container.innerHTML = `
    <!-- شنطة الإحصائيات الرئيسية المحسّنة -->
    <div class=\"challenge-stats-enhanced\">
      <!-- الإحصائيات الأساسية -->
      <div class=\"stats-grid-primary\">
        <div class=\"stat-card-primary\">
          <div class=\"stat-icon-primary\">📝</div>
          <div class=\"stat-info-primary\">
            <div class=\"stat-value-primary\">${stats.totalWords}</div>
            <div class=\"stat-label-primary\">كلمات هذه الجولة</div>
          </div>
        </div>
        <div class=\"stat-card-primary\">
          <div class=\"stat-icon-primary\">🎯</div>
          <div class=\"stat-info-primary\">
            <div class=\"stat-value-primary\">${stats.totalPoints}</div>
            <div class=\"stat-label-primary\">نقاطك</div>
          </div>
        </div>
        <div class=\"stat-card-primary\">
          <div class=\"stat-icon-primary\">⚡</div>
          <div class=\"stat-info-primary\">
            <div class=\"stat-value-primary\">${stats.totalXP}</div>
            <div class=\"stat-label-primary\">XP الحالي</div>
          </div>
        </div>
        <div class=\"stat-card-primary\">
          <div class=\"stat-icon-primary\">📊</div>
          <div class=\"stat-info-primary\">
            <div class=\"stat-value-primary\">Level ${stats.level}</div>\n            <div class=\"stat-label-primary\">مستواك</div>
          </div>
        </div>
      </div>
      
      <!-- قسم التقدم الشامل -->
      <div class=\"progress-section-enhanced\">
        <h4 class=\"section-title\">📈 إحصائيات تقدمك الإجمالية</h4>
        
        <!-- إحصائيات المباريات -->
        <div class=\"matches-summary\">\n          <div class=\"match-stat\">\n            <div class=\"match-header\">\n              <span class=\"match-label\">المباريات الإجمالية</span>\n              <span class=\"match-value\">${stats.gamesPlayed}</span>\n            </div>\n            <div class=\"match-progress-bar\">\n              <div class=\"progress-fill\" style=\"width: 100%;\"></div>\n            </div>\n          </div>\n          \n          <div class=\"matches-row\">\n            <div class=\"match-result win\">\n              <div class=\"result-header\">\n                <span class=\"result-icon\">🏆</span>\n                <span class=\"result-label\">الانتصارات</span>\n              </div>\n              <div class=\"result-value\">${stats.totalWins}</div>\n              <div class=\"result-percentage\">${Math.round((stats.totalWins / Math.max(stats.gamesPlayed, 1)) * 100)}%</div>\n              <div class=\"result-bar\">\n                <div class=\"result-progress\" style=\"width: ${Math.round((stats.totalWins / Math.max(stats.gamesPlayed, 1)) * 100)}%; background: linear-gradient(90deg, #10b981, #059669);\"></div>\n              </div>\n            </div>\n            \n            <div class=\"match-result loss\">\n              <div class=\"result-header\">\n                <span class=\"result-icon\">😢</span>\n                <span class=\"result-label\">الخسائر</span>\n              </div>\n              <div class=\"result-value\">${stats.totalLosses}</div>\n              <div class=\"result-percentage\">${Math.round((stats.totalLosses / Math.max(stats.gamesPlayed, 1)) * 100)}%</div>\n              <div class=\"result-bar\">\n                <div class=\"result-progress\" style=\"width: ${Math.round((stats.totalLosses / Math.max(stats.gamesPlayed, 1)) * 100)}%; background: linear-gradient(90deg, #ef4444, #dc2626);\"></div>\n              </div>\n            </div>\n            \n            <div class=\"match-result draw\">\n              <div class=\"result-header\">\n                <span class=\"result-icon\">⚖️</span>\n                <span class=\"result-label\">التعادلات</span>\n              </div>\n              <div class=\"result-value\">${stats.totalDraws}</div>\n              <div class=\"result-percentage\">${Math.round((stats.totalDraws / Math.max(stats.gamesPlayed, 1)) * 100)}%</div>\n              <div class=\"result-bar\">\n                <div class=\"result-progress\" style=\"width: ${Math.round((stats.totalDraws / Math.max(stats.gamesPlayed, 1)) * 100)}%; background: linear-gradient(90deg, #f59e0b, #d97706);\"></div>\n              </div>\n            </div>\n          </div>\n        </div>\n        \n        <!-- رسالة تحفيزية مخصصة -->\n        <div class=\"motivational-message \">\n          <div class=\"message-icon\">⭐</div>\n          ${winRate >= 70 ? `\n            <p class=\"message-text\">🎉 ممتاز! أنت تحقق أداء رائع! استمر برفع مستواك!</p>\n          ` : winRate >= 50 ? `\n            <p class=\"message-text\">👏 أداء جيد! حاول التركيز أكثر في المرات القادمة.</p>\n          ` : `\n            <p class=\"message-text\">💪 لا تستسلم! كل لعبة هي فرصة للتعلم والتحسن!</p>\n          `}\n        </div>\n      </div>\n      \n      <!-- ✅ قسم تحليل أداء اللاعب مع الرسوم البيانية -->\n      <div class=\"performance-analysis-section\" style=\"margin-top: 30px;\">\n        ${performanceAnalyticsHTML}\n      </div>\n    </div>\n  `;
}

// ================== 5. دوال المستويات ==================
// إنشاء عناصر واجهة المستخدم الخاصة بنظام المستويات
// ================== إنشاء عناصر نظام المستويات ==================

function createLevelUIElements() {
  try {
    console.log("🔄 إنشاء عناصر نظام المستويات...");

    // إنشاء عناصر المستوى للاعب البشري إذا لم تكن موجودة
    const humanPanel = safeGetElement("human");
    if (humanPanel && !safeGetElement("human-level-display")) {
      const playerInfo = humanPanel.querySelector(".player-info");
      if (playerInfo) {
        const levelDiv = document.createElement("div");
        levelDiv.id = "human-level-display";
        levelDiv.className = "player-level-info";
        levelDiv.innerHTML = `
          <div class="level-display">
            <span class="level-label">المستوى:</span>
            <span class="level-value" id="human-level">${
              gameData.levelSystem.human.level
            }</span>
          </div>
          <div class="xp-display">
            <div class="xp-bar-container">
              <div class="xp-bar" id="human-xp-bar">
                <div class="xp-progress" id="human-xp-progress"></div>
              </div>
              <span class="xp-text" id="human-xp">${
                gameData.levelSystem.human.xp
              }/${getXPForNextLevel(gameData.levelSystem.human.level)} XP</span>
            </div>
          </div>
          <div class="badges-container">
            <div class="badges-title">الشارات:</div>
            <div class="badges-list" id="human-badges"></div>
          </div>
        `;
        playerInfo.appendChild(levelDiv);

        // تحديث العناصر في كائن elements
        elements.humanLevelDisplay = levelDiv.querySelector("#human-level");
        elements.humanXPDisplay = levelDiv.querySelector("#human-xp");
        elements.humanXPBar = levelDiv.querySelector("#human-xp-progress");
        elements.humanBadgesContainer = levelDiv.querySelector("#human-badges");
      }
    }

    // إنشاء عناصر المستوى للـ AI إذا لم تكن موجودة
    const aiPanel = safeGetElement("ai");
    if (aiPanel && !safeGetElement("ai-level-display")) {
      const playerInfo = aiPanel.querySelector(".player-info");
      if (playerInfo) {
        const levelDiv = document.createElement("div");
        levelDiv.id = "ai-level-display";
        levelDiv.className = "player-level-info";
        levelDiv.innerHTML = `
          <div class="level-display">
            <span class="level-label">المستوى:</span>
            <span class="level-value" id="ai-level">${
              gameData.levelSystem.ai.level
            }</span>
          </div>
          <div class="xp-display">
            <div class="xp-bar-container">
              <div class="xp-bar" id="ai-xp-bar">
                <div class="xp-progress" id="ai-xp-progress"></div>
              </div>
              <span class="xp-text" id="ai-xp">${
                gameData.levelSystem.ai.xp
              }/${getXPForNextLevel(gameData.levelSystem.ai.level)} XP</span>
            </div>
          </div>
          <div class="badges-container">
            <div class="badges-title">الشارات:</div>
            <div class="badges-list" id="ai-badges"></div>
          </div>
        `;
        playerInfo.appendChild(levelDiv);

        // تحديث العناصر في كائن elements
        elements.aiLevelDisplay = levelDiv.querySelector("#ai-level");
        elements.aiXPDisplay = levelDiv.querySelector("#ai-xp");
        elements.aiXPBar = levelDiv.querySelector("#ai-xp-progress");
        elements.aiBadgesContainer = levelDiv.querySelector("#ai-badges");
      }
    }

    // إنشاء نماذج (modals) المستويات إذا لم تكن موجودة
    if (!safeGetElement("levelUpModal")) {
      const levelUpModal = document.createElement("div");
      levelUpModal.id = "levelUpModal";
      levelUpModal.className = "modal level-up-modal";
      levelUpModal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h2>🎉 رفع مستوى! 🎉</h2>
          </div>
          <div class="modal-body">
            <div class="level-up-animation">
              <div class="level-star">⭐</div>
              <div class="level-star">⭐</div>
              <div class="level-star">⭐</div>
            </div>
            <p id="level-up-text">تهانينا! لقد رفعت مستوى!</p>
            <div class="new-level">
              <span class="level-label">المستوى الجديد:</span>
              <span class="level-number" id="new-level-number">2</span>
            </div>
            <div class="level-rewards">
              <p>🎁 المكافآت:</p>
              <ul id="level-rewards-list">
                <li>+50 نقطة بداية إضافية</li>
                <li>مظهر خاص للوحة اللعب</li>
                <li>إمكانية إنشاء تحديات خاصة بتكلفة أقل</li>
              </ul>
            </div>
          </div>
          <div class="modal-footer">
            <button class="modal-btn continue-btn">متابعة اللعب</button>
          </div>
        </div>
      `;
      document.body.appendChild(levelUpModal);
      elements.levelUpModal = levelUpModal;
      elements.levelUpText = levelUpModal.querySelector("#level-up-text");
      elements.newLevelNumber = levelUpModal.querySelector("#new-level-number");
      elements.levelRewardsList = levelUpModal.querySelector(
        "#level-rewards-list",
      );

      // إضافة حدث لمتابعة اللعب
      levelUpModal.querySelector(".continue-btn").onclick = () => {
        safeRemoveClass(levelUpModal, "active");
      };
    }

    if (!safeGetElement("badgeEarnedModal")) {
      const badgeModal = document.createElement("div");
      badgeModal.id = "badgeEarnedModal";
      badgeModal.className = "modal badge-modal";
      badgeModal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h2>🏅 شارة جديدة! 🏅</h2>
          </div>
          <div class="modal-body">
            <div class="badge-display">
              <div class="badge-icon" id="badge-icon">🏆</div>
              <div class="badge-info">
                <h3 id="badge-name">البطل</h3>
                <p id="badge-description">الفوز بـ 10 مباريات</p>
              </div>
            </div>
            <div class="badge-message">
              <p>تهانينا! لقد حصلت على شارة جديدة!</p>
            </div>
          </div>
          <div class="modal-footer">
            <button class="modal-btn continue-btn">رائع!</button>
          </div>
        </div>
      `;
      document.body.appendChild(badgeModal);
      elements.badgeEarnedModal = badgeModal;
      elements.badgeIcon = badgeModal.querySelector("#badge-icon");
      elements.badgeName = badgeModal.querySelector("#badge-name");
      elements.badgeDescription =
        badgeModal.querySelector("#badge-description");

      // إضافة حدث للإغلاق
      badgeModal.querySelector(".continue-btn").onclick = () => {
        safeRemoveClass(badgeModal, "active");
      };
    }

    console.log("✅ تم إنشاء عناصر نظام المستويات");
  } catch (e) {
    console.error("❌ خطأ في إنشاء عناصر نظام المستويات:", e);
  }
}

// ================== 10. دوال النظام (XP، المستويات) ==================
// وظائف إدارة XP، المستويات، وحفظ التقدم
// ================== نظام المستويات ==================

// دالة الحصول على لون المستوى
function getLevelColor(level) {
  if (level <= 5) return "var(--success)";
  if (level <= 10) return "var(--primary)";
  if (level <= 15) return "var(--ai)";
  if (level <= 20) return "var(--warning)";
  return "var(--danger)";
}

// دالة إضافة XP للاعب
function addXP(player, xpAmount, reason = "") {
  const playerData = gameData.levelSystem[player];
  if (!playerData) return;

  // حساب مكافأة XP بناءً على المستوى
  const levelMultiplier = 1 + playerData.level * 0.1;
  const adjustedXP = Math.floor(xpAmount * levelMultiplier);

  // حفظ XP السابق للتحقق من رفع المستوى
  const oldLevel = playerData.level;
  const oldXP = playerData.xp;

  // إضافة XP
  playerData.xp += adjustedXP;
  playerData.totalXP += adjustedXP;

  // تحديث عرض XP
  updateLevelDisplay(player);

  // التحقق من رفع المستوى
  const newLevel = getCurrentLevel(playerData.xp);

  if (newLevel > oldLevel) {
    // رفع المستوى!
    playerData.level = newLevel;
    showLevelUpModal(player, oldLevel, newLevel);

    // منح مكافآت رفع المستوى
    grantLevelRewards(player, newLevel);

    // التحقق من الشارات
    checkForBadges(player);
  }

  // تسجيل سبب الحصول على XP
  if (reason) {
    console.log(
      `${player} حصل على ${adjustedXP} XP (الأصلي: ${xpAmount}) بسبب: ${reason}`,
    );
  }

  // تحديث إحصائيات اليوم
  if (player === "human") {
    gameData.dailyStats.xpEarnedToday += adjustedXP;
    saveDailyStats();
  }

  // حفظ التقدم في LocalStorage (للمستخدم البشري فقط)
  if (player === "human") {
    saveProgressToLocalStorage();
  }
}

// دالة خسارة XP
function loseXP(player, xpAmount, reason = "") {
  const playerData = gameData.levelSystem[player];
  if (!playerData) return;

  // التأكد من عدم نزول XP تحت الصفر
  const xpToLose = Math.min(xpAmount, playerData.xp);
  playerData.xp -= xpToLose;

  // التأكد من عدم نزول المستوى تحت 1
  const newLevel = getCurrentLevel(playerData.xp);
  if (newLevel < 1) {
    playerData.level = 1;
    playerData.xp = 0;
  } else {
    playerData.level = newLevel;
  }

  // تحديث العرض
  updateLevelDisplay(player);

  // رسالة الخسارة
  if (player === "human" && elements.humanText) {
    elements.humanText.textContent += `\n💔 خسرت ${xpToLose} XP! ${reason}`;
  }

  // حفظ التقدم
  if (player === "human") {
    saveProgressToLocalStorage();
  }
}

// دالة حساب المستوى الحالي بناءً على XP
function getCurrentLevel(xp) {
  for (let i = gameData.levelRequirements.length - 1; i >= 0; i--) {
    if (xp >= gameData.levelRequirements[i].xpRequired) {
      return gameData.levelRequirements[i].level;
    }
  }
  return 1;
}

// دالة حساب XP المطلوب للمستوى التالي
function getXPForNextLevel(currentLevel) {
  const nextLevel = Math.min(
    currentLevel + 1,
    gameData.levelRequirements.length,
  );
  const req = gameData.levelRequirements.find((l) => l.level === nextLevel);
  return req ? req.xpRequired : 100;
}

// دالة تحديث عرض المستوى
function updateLevelDisplay(player) {
  console.log(`🔄 تحديث عرض المستوى لـ ${player}`);

  const playerData = gameData.levelSystem[player];
  if (!playerData) {
    console.error(`❌ بيانات اللاعب ${player} غير موجودة!`);
    return;
  }

  // تأكد من وجود جدول المستويات
  if (!gameData.levelRequirements || gameData.levelRequirements.length === 0) {
    console.error("❌ جدول المستويات غير موجود!");
    return;
  }

  const xpForNextLevel = getXPForNextLevel(playerData.level);
  const currentLevelReq = gameData.levelRequirements.find(
    (l) => l.level === playerData.level,
  );

  if (!currentLevelReq) {
    console.error(`❌ لم يتم العثور على متطلبات المستوى ${playerData.level}`);
    return;
  }

  const xpInCurrentLevel = playerData.xp - currentLevelReq.xpRequired;
  const nextLevelReq = gameData.levelRequirements.find(
    (l) => l.level === playerData.level + 1,
  );

  let xpNeeded = 100;
  if (nextLevelReq) {
    xpNeeded = nextLevelReq.xpRequired - currentLevelReq.xpRequired;
  }

  const percentage = Math.min(
    100,
    Math.max(0, (xpInCurrentLevel / xpNeeded) * 100),
  );

  console.log(
    `📊 ${player}: المستوى=${playerData.level}, XP=${playerData.xp}/${xpForNextLevel}, النسبة=${percentage}%`,
  );

  if (player === "human") {
    // تحديث عرض المستوى للاعب البشري
    if (elements.humanLevelDisplay) {
      safeUpdateText(elements.humanLevelDisplay, playerData.level);
      elements.humanLevelDisplay.style.color = getLevelColor(playerData.level);
    }

    if (elements.humanXPDisplay) {
      safeUpdateText(
        elements.humanXPDisplay,
        `${playerData.xp}/${xpForNextLevel} XP`,
      );
    }

    if (elements.humanXPBar) {
      elements.humanXPBar.style.width = `${percentage}%`;
      elements.humanXPBar.style.background = `linear-gradient(90deg, ${getLevelColor(
        playerData.level,
      )}, ${getLevelColor(playerData.level)}AA)`;
    }

    // تحديث الشارات
    updateBadgesDisplay(player);
  } else {
    // تحديث عرض المستوى للـ AI
    if (elements.aiLevelDisplay) {
      safeUpdateText(elements.aiLevelDisplay, playerData.level);
      elements.aiLevelDisplay.style.color = getLevelColor(playerData.level);
    }

    if (elements.aiXPDisplay) {
      safeUpdateText(
        elements.aiXPDisplay,
        `${playerData.xp}/${xpForNextLevel} XP`,
      );
    }

    if (elements.aiXPBar) {
      elements.aiXPBar.style.width = `${percentage}%`;
      elements.aiXPBar.style.background = `linear-gradient(90deg, ${getLevelColor(
        playerData.level,
      )}, ${getLevelColor(playerData.level)}AA)`;
    }

    // تحديث الشارات
    updateBadgesDisplay(player);
  }
}

// دالة عرض نافذة رفع المستوى
function showLevelUpModal(player, oldLevel, newLevel) {
  if (player === "human" && elements.levelUpModal) {
    // تشغيل صوت رفع المستوى
    SoundManager.playLevelUp();

    if (elements.levelUpText) {
      safeUpdateText(
        elements.levelUpText,
        `تهانينا ${gameData.humanPlayerName}! لقد رفعت مستوى من ${oldLevel} إلى ${newLevel}!`,
      );
    }
    if (elements.newLevelNumber) {
      safeUpdateText(elements.newLevelNumber, newLevel);
    }

    // تحديث المكافآت بناءً على المستوى الجديد
    if (elements.levelRewardsList) {
      let rewardsHTML = "";
      const rewards = getLevelRewards(newLevel);
      rewards.forEach((reward) => {
        rewardsHTML += `<li>${reward}</li>`;
      });
      elements.levelRewardsList.innerHTML = rewardsHTML;
    }

    safeAddClass(elements.levelUpModal, "active");

    // إظهار رسالة في لوحة اللاعب
    if (elements.humanText) {
      elements.humanText.textContent = `🎉 رفعت للمستوى ${newLevel}!`;
      elements.humanText.style.color = "var(--ai)";
    }

    // التحقق من المستوى 20 لبدء التحدي النهائي
    if (newLevel >= 20) {
      setTimeout(() => {
        startFinalChallenge(false, "level");
      }, 2000);
    }
  }
}

// دالة الحصول على مكافآت المستوى
function getLevelRewards(level) {
  const rewards = [];

  if (level === 5) {
    rewards.push("+50 نقطة بداية إضافية");
    rewards.push("إمكانية إنشاء تحديات خاصة");
    rewards.push("شارة المتعلم السريع");
  } else if (level === 10) {
    rewards.push("+100 نقطة بداية إضافية");
    rewards.push("مظهر خاص للوحة اللعب");
    rewards.push("شارة السيد");
  } else if (level === 15) {
    rewards.push("+150 نقطة بداية إضافية");
    rewards.push("وقت إضافي في التحديات");
    rewards.push("مظهر ملكي للوحة");
  } else if (level === 20) {
    rewards.push("+200 نقطة بداية إضافية");
    rewards.push("إمكانية الوصول للتحدي النهائي");
    rewards.push("شارة الأسطورة");
  } else {
    rewards.push(`+${level * 5} نقطة بداية إضافية`);
    rewards.push("كلمات أكثر صعوبة");
    rewards.push("تحديات أكثر تنوعاً");
  }

  return rewards;
}

// دالة منح مكافآت رفع المستوى
function grantLevelRewards(player, level) {
  const playerData = gameData.levelSystem[player];

  if (player === "human") {
    // مكافآت المستويات
    switch (level) {
      case 5:
        awardBadge(player, "fast_learner");
        gameData.humanPoints += 50;
        break;
      case 10:
        awardBadge(player, "master");
        // منح 100 نقطة إضافية كهدية
        gameData.humanPoints += 100;
        updatePointsDisplay();
        // تطبيق مظهر خاص
        applyLevelEffectsToBoard();
        break;
      case 15:
        awardBadge(player, "champion");
        gameData.humanPoints += 150;
        updatePointsDisplay();
        // منح مظهر خاص للوحة
        if (elements.boardCells) {
          elements.boardCells.forEach((cell) => {
            cell.style.background =
              "linear-gradient(135deg, var(--ai) 0%, var(--primary-hover) 100%)";
          });
        }
        break;
      case 20:
        awardBadge(player, "final_challenge_master");
        gameData.humanPoints += 200;
        updatePointsDisplay();
        break;
    }

    // منح نقاط إضافية لكل مستوى
    const bonusPoints = level * 5;
    gameData.humanPoints += bonusPoints;
    updatePointsDisplay();

    console.log(`🎁 منح ${bonusPoints} نقطة إضافية للمستوى ${level}`);
  }
}

// دالة التحقق من الشارات
function checkForBadges(player) {
  if (player !== "human") return;

  const playerData = gameData.levelSystem[player];
  if (!playerData) return;

  // الحصول على الإحصائيات الحقيقية
  const stats = {
    totalWins: gameData.humanStats?.totalWins || 0,
    totalGames: gameData.humanStats?.gamesPlayed || 0,
    consecutiveWins: gameData.humanStats?.consecutiveWins || 0,
    customChallengesCreated: gameData.customChallengesCreated || 0,
    wordsUsed: gameData.placedWords?.length || 0,
  };

  console.log(
    `🔍 التحقق من الشارات - الفوز: ${stats.totalWins}, المباريات: ${stats.totalGames}`,
  );

  // التحقق من شارات الفوز
  if (stats.totalWins >= 1 && !hasBadge(player, "first_win")) {
    console.log("🎖️ منح شارة الفوز الأول!");
    awardBadge(player, "first_win");
  }

  if (stats.totalWins >= 10 && !hasBadge(player, "champion")) {
    console.log("🏆 منح شارة البطل!");
    awardBadge(player, "champion");
  }

  // التحقق من شارات التحديات المخصصة
  if (stats.customChallengesCreated >= 5 && !hasBadge(player, "challenger")) {
    console.log("⚔️ منح شارة المتحدي!");
    awardBadge(player, "challenger");
  }

  // التحقق من شارات الفوز المتتالي
  if (stats.consecutiveWins >= 3 && !hasBadge(player, "perfectionist")) {
    console.log("✨ منح شارة المتقن!");
    awardBadge(player, "perfectionist");
  }

  // التحقق من استخدام جميع الكلمات
  if (
    stats.wordsUsed >= Object.keys(gameData.wordDatabase).length &&
    !hasBadge(player, "word_master")
  ) {
    console.log("📚 منح شارة سيد الكلمات!");
    awardBadge(player, "word_master");
  }

  // التحقق من الوصول للمستوى 10
  if (playerData.level >= 10 && !hasBadge(player, "master")) {
    console.log("👑 منح شارة السيد!");
    awardBadge(player, "master");
  }

  // التحقق من التحدي النهائي
  if (
    gameData.completedFinalChallenge &&
    !hasBadge(player, "final_challenge_master")
  ) {
    console.log("🎖️ منح شارة سيد التحدي النهائي!");
    awardBadge(player, "final_challenge_master");
  }
}

// دالة منح شارة
function awardBadge(player, badgeId) {
  const playerData = gameData.levelSystem[player];
  const badge = gameData.badgesList.find((b) => b.id === badgeId);

  if (badge && !playerData.badges.includes(badgeId)) {
    playerData.badges.push(badgeId);

    if (player === "human") {
      // إظهار نافذة الشارة
      if (elements.badgeEarnedModal) {
        if (elements.badgeIcon) safeUpdateText(elements.badgeIcon, badge.icon);
        if (elements.badgeName) safeUpdateText(elements.badgeName, badge.name);
        if (elements.badgeDescription)
          safeUpdateText(elements.badgeDescription, badge.description);
        safeAddClass(elements.badgeEarnedModal, "active");

        // رسالة في اللوحة
        if (elements.humanText) {
          elements.humanText.textContent = `🏅 حصلت على شارة: ${badge.name}!`;
          elements.humanText.style.color = "var(--highlight)";
        }
      }
    }

    // تحديث عرض الشارات
    updateBadgesDisplay(player);

    // حفظ التقدم
    if (player === "human") {
      saveProgressToLocalStorage();
    }
  }
}

// دالة التحقق من وجود شارة
function hasBadge(player, badgeId) {
  return gameData.levelSystem[player].badges.includes(badgeId);
}

// دالة تحديث عرض الشارات
function updateBadgesDisplay(player) {
  const playerData = gameData.levelSystem[player];
  const container =
    player === "human"
      ? elements.humanBadgesContainer
      : elements.aiBadgesContainer;

  if (!container) return;

  container.innerHTML = "";

  if (playerData.badges && playerData.badges.length > 0) {
    playerData.badges.forEach((badgeId) => {
      const badge = gameData.badgesList.find((b) => b.id === badgeId);
      if (badge) {
        const badgeElement = document.createElement("div");
        badgeElement.className = "badge-item";
        badgeElement.title = `${badge.name}: ${badge.description}`;
        badgeElement.innerHTML = badge.icon;
        container.appendChild(badgeElement);
      }
    });
  } else {
    container.innerHTML = '<span class="no-badges">لا توجد شارات بعد</span>';
  }
}

// دالة حفظ التقدم في LocalStorage
function saveProgressToLocalStorage() {
  const progress = {
    human: gameData.levelSystem.human,
    badges: gameData.levelSystem.human.badges,
    totalPoints: gameData.humanPoints,
    lastPlayed: new Date().toISOString(),
    humanStats: gameData.humanStats,
    allSelectedWords: gameData.allSelectedWords,
  };

  try {
    localStorage.setItem("wordChallengeProgress", JSON.stringify(progress));
    console.log("💾 تم حفظ التقدم:", {
      level: gameData.levelSystem.human.level,
      xp: gameData.levelSystem.human.xp,
      allSelectedWordsCount: gameData.allSelectedWords.length,
    });
  } catch (e) {
    console.log("لا يمكن حفظ التقدم:", e);
  }
}

// دالة تحميل التقدم من LocalStorage
function loadProgressFromLocalStorage() {
  try {
    const saved = localStorage.getItem("wordChallengeProgress");
    if (saved) {
      const progress = JSON.parse(saved);

      // ***** التعديل: تحميل المستوى الحقيقي مع التحديث *****
      if (progress.human) {
        // تحديث المستوى والXP مع الحفاظ على التقدم الحقيقي
        gameData.levelSystem.human.level =
          progress.human.level || gameData.levelSystem.human.level;
        gameData.levelSystem.human.xp = progress.human.xp || 0;
        gameData.levelSystem.human.totalXP = progress.human.totalXP || 0;
        gameData.levelSystem.human.xpToNextLevel = getXPForNextLevel(
          gameData.levelSystem.human.level,
        );
      }

      if (progress.badges) {
        gameData.levelSystem.human.badges = progress.badges || [];
      }

      gameData.humanStats = progress.humanStats || gameData.humanStats;
      gameData.allSelectedWords = progress.allSelectedWords || [];
      gameData.humanPoints = progress.totalPoints || 0;

      console.log("🔁 تم تحميل التقدم السابق:", {
        level: gameData.levelSystem.human.level,
        xp: gameData.levelSystem.human.xp,
        totalXP: gameData.levelSystem.human.totalXP,
        allSelectedWordsCount: gameData.allSelectedWords.length,
      });

      // تحديث العرض بعد التحميل
      updateLevelDisplay("human");
      console.log("✅ تم تحميل التقدم السابق بشكل صحيح");
      return true;
    }
  } catch (e) {
    console.log("لا يمكن تحميل التقدم:", e);
  }
  return false;
}

// ================== دوال مساعدة إضافية ==================

// دالة تحديث عرض النقاط
function updatePointsDisplay() {
  try {
    if (elements.aiPointsValue) {
      elements.aiPointsValue.style.transform = "scale(1.2)";
      elements.aiPointsValue.textContent = gameData.aiPoints;
    }
    if (elements.humanPointsValue) {
      elements.humanPointsValue.style.transform = "scale(1.2)";
      elements.humanPointsValue.textContent = gameData.humanPoints;
    }
    setTimeout(() => {
      if (elements.aiPointsValue)
        elements.aiPointsValue.style.transition = "transform 0.3s ease";
      if (elements.humanPointsValue)
        elements.humanPointsValue.style.transition = "transform 0.3s ease";
      if (elements.aiPointsValue)
        elements.aiPointsValue.style.transform = "scale(1)";
      if (elements.humanPointsValue)
        elements.humanPointsValue.style.transform = "scale(1)";
    }, 300);
  } catch (e) {
    console.warn("⚠️ updatePointsDisplay error:", e);
  }
}

// دالة تحديث زر التحدي المخصص
function updateCustomChallengeButton() {
  if (!elements.customChallengeBtn) return;

  // التحقق من أن كلا اللاعبين لديهما 5 نقاط على الأقل
  const humanHasMinPoints = gameData.humanPoints >= 5;
  const aiHasMinPoints = gameData.aiPoints >= 5;

  if (
    humanHasMinPoints &&
    aiHasMinPoints &&
    !gameData.gameOver &&
    gameData.challengePhase
  ) {
    elements.customChallengeBtn.disabled = false;
    elements.customChallengeBtn.style.opacity = "1";
    elements.customChallengeBtn.title = "أنشئ تحدياً خاصاً (ستخسر 5 نقاط)";
  } else {
    elements.customChallengeBtn.disabled = true;
    elements.customChallengeBtn.style.opacity = "0.5";

    if (gameData.humanPoints < 5) {
      elements.customChallengeBtn.title = `تحتاج إلى 5 نقاط على الأقل (لديك ${gameData.humanPoints})`;
    } else if (gameData.aiPoints < 5) {
      elements.customChallengeBtn.title = `يجب أن يكون للخصم 5 نقاط على الأقل (لديه ${gameData.aiPoints})`;
    } else if (!gameData.challengePhase) {
      elements.customChallengeBtn.title =
        "يمكن إنشاء تحدٍ فقط أثناء مرحلة التحديات";
    } else {
      elements.customChallengeBtn.title = "لا يمكن إنشاء تحدٍ الآن";
    }
  }
}

// دالة تحديث أسماء اللاعبين
function updatePlayerNamesInTitles() {
  if (elements.humanTitle) {
    safeUpdateText(elements.humanTitle, `${gameData.humanPlayerName}`);
  }
  if (elements.aiTitle) {
    safeUpdateText(elements.aiTitle, `${gameData.aiPlayerName}`);
  }
}

// دالة تحديث أسماء اللاعبين مع المستويات
function updatePlayerNamesWithLevels() {
  if (!gameData.levelSystem || !elements.humanTitle || !elements.aiTitle)
    return;

  const humanLevel = gameData.levelSystem.human.level || 1;
  const aiLevel = gameData.levelSystem.ai.level || 1;

  // تحديث الأسماء مع إضافة المستوى
  if (elements.humanTitle) {
    safeUpdateText(
      elements.humanTitle,
      `${gameData.humanPlayerName} (م ${humanLevel})`,
    );
    elements.humanTitle.style.color = getLevelColor(humanLevel);
  }

  if (elements.aiTitle) {
    safeUpdateText(elements.aiTitle, `${gameData.aiPlayerName} (م ${aiLevel})`);
    elements.aiTitle.style.color = getLevelColor(aiLevel);
  }
}

// دالة مسح اللوحات
function clearPanels() {
  // إفراغ اللوحات فقط بدون رسائل
  if (elements.humanWordGrid) elements.humanWordGrid.innerHTML = "";
  if (elements.aiWordGrid) elements.aiWordGrid.innerHTML = "";

  // تعيين نص فارغ للوحات النصية
  if (elements.humanText) safeUpdateText(elements.humanText, "");
  if (elements.aiText) safeUpdateText(elements.aiText, "");

  // إخفاء المؤقتات (بدون رسائل)
  if (elements.humanTimerBox) {
    safeUpdateText(elements.humanTimerBox, "");
    safeRemoveClass(elements.humanTimerBox, "warning");
  }
  if (elements.aiTimerBox) {
    safeUpdateText(elements.aiTimerBox, "");
    safeRemoveClass(elements.aiTimerBox, "warning");
  }
}

// دالة إعداد تخطيط الشبكة
function setupGridLayout(
  panel,
  columns = "repeat(auto-fill, minmax(120px, 1fr))",
  maxHeight = "250px",
) {
  if (!panel) return;

  panel.style.display = "grid";
  panel.style.gridTemplateColumns = columns;
  panel.style.gap = "8px";
  panel.style.maxHeight = maxHeight;
  panel.style.overflowY = "auto";
  panel.style.padding = "10px";
  panel.style.boxShadow = "var(--shadow)";
}

// ================== Timer Management ==================
function startTimer(target, seconds = 20) {
  SoundManager.isTimerFast = false;
  // إيقاف أي مؤقتات سابقة
  stopAllTimers();

  // بدء صوت المؤقت العادي
  SoundManager.startTimerSound();

  // تعيين المؤقت
  if (target === "human") {
    gameData.humanTimer = seconds;
    gameData.currentTimerTarget = "human";
    updateTimerDisplay("human");

    gameData.humanTimerInterval = setInterval(() => {
      gameData.humanTimer--;
      updateTimerDisplay("human");

      // ***** التعديل: عندما يصل الوقت لـ5 ثواني أو أقل *****
      if (gameData.humanTimer <= 5) {
        // تبديل إلى صوت المؤقت السريع
        SoundManager.switchToFastTimer();

        // تغيير لون المؤقت إلى الأحمر
        if (elements.humanTimerBox) {
          safeAddClass(elements.humanTimerBox, "warning");
          elements.humanTimerBox.style.fontWeight = "bold";
          elements.humanTimerBox.style.animation = "pulse 0.5s infinite";
        }
      }

      if (gameData.humanTimer <= 0) {
        clearInterval(gameData.humanTimerInterval);
        handleTimeout("human");
      }
    }, 1000);
  } else if (target === "ai") {
    gameData.aiTimer = seconds;
    gameData.currentTimerTarget = "ai";
    updateTimerDisplay("ai");

    gameData.aiTimerInterval = setInterval(() => {
      gameData.aiTimer--;
      updateTimerDisplay("ai");

      // ***** التعديل: عندما يصل الوقت لـ5 ثواني أو أقل *****
      if (gameData.aiTimer <= 5) {
        // تبديل إلى صوت المؤقت السريع
        SoundManager.switchToFastTimer();

        // تغيير لون المؤقت إلى الأحمر
        if (elements.aiTimerBox) {
          safeAddClass(elements.aiTimerBox, "warning");
          elements.aiTimerBox.style.fontWeight = "bold";
          elements.aiTimerBox.style.animation = "pulse 0.5s infinite";
        }
      }

      if (gameData.aiTimer <= 0) {
        clearInterval(gameData.aiTimerInterval);
        handleTimeout("ai");
      }
    }, 1000);
  }
}

// ================== إصلاح دالة إيقاف جميع المؤقتات ==================
function stopAllTimers() {
  console.log("⏸️ إيقاف جميع المؤقتات...");

  // إيقاف المؤقتات العادية
  if (gameData.humanTimerInterval) {
    clearInterval(gameData.humanTimerInterval);
    gameData.humanTimerInterval = null;
  }
  if (gameData.aiTimerInterval) {
    clearInterval(gameData.aiTimerInterval);
    gameData.aiTimerInterval = null;
  }

  // إيقاف مؤقت التحدي
  if (gameData.challengeTimerInterval) {
    clearInterval(gameData.challengeTimerInterval);
    gameData.challengeTimerInterval = null;
  }

  // إيقاف مؤقت الفوز
  if (gameData.winTimerInterval) {
    clearInterval(gameData.winTimerInterval);
    gameData.winTimerInterval = null;
  }

  // 🔥 تنظيف المؤقتات الدائرية
  cleanupAllCircularTimers();

  // إيقاف صوت المؤقت
  SoundManager.stopTimerSound();

  // إزالة تحذير المؤقت وإيقاف التأثيرات
  if (elements.humanTimerBox) {
    safeRemoveClass(elements.humanTimerBox, "warning");
    elements.humanTimerBox.style.color = "";
    elements.humanTimerBox.style.fontWeight = "";
    elements.humanTimerBox.style.animation = "";
  }
  if (elements.aiTimerBox) {
    safeRemoveClass(elements.aiTimerBox, "warning");
    elements.aiTimerBox.style.color = "";
    elements.aiTimerBox.style.fontWeight = "";
    elements.aiTimerBox.style.animation = "";
  }

  console.log("✅ تم إيقاف جميع المؤقتات");
}

function updateTimerDisplay(target) {
  if (target === "human" && elements.humanTimerBox) {
    safeUpdateText(elements.humanTimerBox, gameData.humanTimer);
  } else if (target === "ai" && elements.aiTimerBox) {
    safeUpdateText(elements.aiTimerBox, gameData.aiTimer);
  }
}

// ================== إصلاح دالة معالجة انتهاء الوقت (المحدثة) ==================
function handleTimeout(target) {
  console.log(`⏰ انتهاء الوقت لـ ${target}`);

  // 🔥 إيقاف جميع المؤقتات الدائرية أولاً
  cleanupAllCircularTimers();

  // إيقاف المؤقتات العادية
  stopAllTimers();

  // 🔥 تحديث حالة اللعبة
  gameData.challengePhase = true;

  // ***** الحالة: انتهى الوقت في تحدي الفوز المحتمل *****
  if (gameData.potentialWin && gameData.potentialWinPlayer === "human") {
    console.log("⏰ انتهى الوقت في تحدي الفوز المحتمل - اللاعب لم يجب");

    SoundManager.playWrong();

    if (elements.humanText) {
      elements.humanText.textContent = "⏰ انتهى الوقت! اختفت الكلمة الأخيرة";
      elements.humanText.style.color = "var(--danger)";
    }

    // إزالة الكلمة الأخيرة التي كادت أن حقق الفوز
    removeWinWordFromBoard();

    // إعادة تعيين حالة الفوز المحتمل
    resetPotentialWinState();

    // استمرار اللعبة بشكل طبيعي
    setTimeout(() => {
      continueGameAfterFailedChallenge();
    }, 1500);

    return;
  }

  // ***** الحالة: انتهى الوقت في تحدي عادي (ليس للفوز) *****
  if (gameData.challengePhase && !gameData.potentialWin) {
    console.log("⏰ انتهى الوقت في تحدي عادي");

    if (target === "human") {
      gameData.humanPoints = Math.max(0, gameData.humanPoints - 2);
      updatePointsDisplay();
      updateCustomChallengeButton();

      if (elements.humanText) {
        elements.humanText.textContent = "⏰ انتهى الوقت! -2 نقاط";
        elements.humanText.style.color = "var(--danger)";
      }

      // 🔥 تشغيل صوت الإجابة الخاطئة
      SoundManager.playWrong();

      // 🔥 إزالة الكلمة إذا كانت موضوع التحدي
      if (gameData.currentChallengeWord === gameData.humanWord) {
        removeWordFromBoard(gameData.humanWord, "human");
      }

      // منع النقر على جميع الخيارات
      const allOptions = elements.humanWordGrid?.querySelectorAll(
        ".challenge-option, .challenge-option-card, .challenge-option-card-small",
      );
      if (allOptions) {
        allOptions.forEach((option) => {
          option.style.pointerEvents = "none";
          option.style.opacity = "0.3";
          option.style.filter = "blur(2px)";
          option.style.transform = "scale(0.9)";
        });
      }

      // إظهار الإجابة الصحيحة فقط بعد تأخير
      setTimeout(() => {
        const correctElement =
          document.querySelector(
            `[data-option="${gameData.currentChallengeAnswer}"]`,
          ) ||
          Array.from(allOptions || []).find(
            (opt) =>
              opt.textContent.replace(" ✓", "").replace(" ✗", "") ===
              gameData.currentChallengeAnswer,
          );

        if (correctElement) {
          correctElement.classList.add("correct");
          correctElement.style.backgroundColor = "var(--success)";
          correctElement.style.color = "white";
          correctElement.style.boxShadow = "0 4px 12px rgba(22,163,74,0.25)";
          correctElement.innerHTML = `${gameData.currentChallengeAnswer} ✓ (صح)`;
          correctElement.style.opacity = "1";
          correctElement.style.filter = "none";
          correctElement.style.transform = "scale(1.05)";
          correctElement.style.zIndex = "10";
        }

        // 🔥 الانتقال الآمن للخطوة التالية
        setTimeout(() => {
          if (gameData.challengePhase && !gameData.gameOver) {
            cleanupAllCircularTimers();
            clearPanels();
            if (typeof startHumanChallengeToAI === "function") {
              startHumanChallengeToAI();
            }
          }
        }, 1500);
      }, 500);
    } else if (target === "ai") {
      // الذكاء الاصطناعي لم يجب في الوقت المحدد في تحدي عادي
      console.log("🤖 انتهى وقت AI في تحدي عادي");
      gameData.aiPoints = Math.max(0, gameData.aiPoints - 2);
      updatePointsDisplay();

      // 🔥 تشغيل صوت الإجابة الخاطئة
      SoundManager.playWrong();

      if (gameData.currentChallengeWord === gameData.aiWord) {
        removeWordFromBoard(gameData.aiWord, "ai");
        setTimeout(() => {
          if (gameData.challengePhase && !gameData.gameOver) {
            cleanupAllCircularTimers();
            endRound();
          }
        }, 2000);
      } else {
        setTimeout(() => {
          if (gameData.challengePhase && !gameData.gameOver) {
            cleanupAllCircularTimers();
            clearPanels();
            if (typeof startHumanChallengeToAI === "function") {
              startHumanChallengeToAI();
            }
          }
        }, 1500);
      }
    }
    return;
  }

  // ***** الحالة: انتهى الوقت أثناء وضع الكلمات *****
  console.log(`⏰ انتهى الوقت أثناء وضع الكلمات لـ ${target}`);

  if (target === "human") {
    gameData.humanPoints = Math.max(0, gameData.humanPoints - 2);
    updatePointsDisplay();
    updateCustomChallengeButton();

    // 🔥 تشغيل صوت الإجابة الخاطئة
    SoundManager.playWrong();

    if (elements.humanText) {
      elements.humanText.textContent =
        "⏰ انتهى الوقت في اختيار الكلمة! -2 نقاط";
      elements.humanText.style.color = "var(--danger)";
    }

    // إذا كان اللاعب لم يضع كلمة بعد، يجب أن يختار كلمة أو نمرر الدور
    if (!gameData.humanPlacedThisRound) {
      setTimeout(() => {
        // إذا كان AI لم يضع بعد، دع AI يلعب
        if (!gameData.aiPlacedThisRound && !gameData.aiTurnStarted) {
          startAITurnImmediately();
        } else {
          // إذا كان AI وضع بالفعل، تحقق إذا انتهت الجولة
          checkIfBothWordsPlaced();
        }
      }, 1500);
    }
  } else if (target === "ai") {
    console.log("🤖 انتهى وقت AI أثناء وضع الكلمة");
    gameData.aiPoints = Math.max(0, gameData.aiPoints - 2);
    updatePointsDisplay();

    // 🔥 تشغيل صوت الإجابة الخاطئة
    SoundManager.playWrong();

    if (elements.aiText) {
      elements.aiText.textContent = "⏰ انتهى وقت الذكاء الاصطناعي! -2 نقاط";
      elements.aiText.style.color = "var(--danger)";
    }

    // إذا انتهى وقت AI ولم يضع كلمة، فلنجبره على وضع كلمة بشكل عشوائي
    if (!gameData.aiPlacedThisRound && !gameData.gameOver) {
      setTimeout(() => {
        // محاولة وضع كلمة عشوائية لـ AI
        const empty = gameData.board
          .map((v, i) => (v === null ? i : null))
          .filter((v) => v !== null);

        if (empty.length > 0) {
          const availableWords = getAvailableWordsByLevel("ai");
          if (availableWords.length > 0) {
            const randomWord =
              availableWords[Math.floor(Math.random() * availableWords.length)];
            const randomCell = empty[Math.floor(Math.random() * empty.length)];

            gameData.board[randomCell] = {
              player: "ai",
              word: randomWord,
              timestamp: Date.now(),
              round: gameData.currentRound,
            };

            gameData.placedWords.push(randomWord);
            gameData.aiPlacedThisRound = true;

            const cell = elements.boardCells[randomCell];
            if (cell) {
              safeAddClass(cell, "ai-cell");
              cell.innerHTML = `<span class="word-in-cell">${randomWord}</span>`;

              updateBoardCellIndicators();

              console.log(
                `🤖 AI وضع "${randomWord}" في الخلية ${randomCell} (بعد انتهاء الوقت)`,
              );
            }

            checkIfBothWordsPlaced();
          }
        }
      }, 1000);
    }
  }
}

// ================== دالة تنظيف جميع المؤقتات الدائرية ==================
function cleanupAllCircularTimers() {
  console.log("🧹 تنظيف جميع المؤقتات الدائرية...");

  // إيقاف المؤقتات العادية
  if (gameData.circularTimerInterval) {
    clearInterval(gameData.circularTimerInterval);
    gameData.circularTimerInterval = null;
  }

  // إيقاف المؤقتات المحسنة
  if (gameData.enhancedTimerInterval) {
    clearInterval(gameData.enhancedTimerInterval);
    gameData.enhancedTimerInterval = null;
  }

  // إيقاف مؤقتات الفوز
  if (gameData.winTimerInterval) {
    clearInterval(gameData.winTimerInterval);
    gameData.winTimerInterval = null;
  }

  // إزالة أي إشعارات مؤقتة
  const notification = document.getElementById("challenge-notification");
  if (notification) {
    notification.remove();
  }

  // إزالة تأثيرات الاهتزاز
  const vibratingElements = document.querySelectorAll(
    ".timer-vibration, .circular-timer-enhanced.critical, .timer-shake",
  );
  vibratingElements.forEach((el) => {
    el.classList.remove("timer-vibration", "critical", "timer-shake");
    el.style.animation = "";
    el.style.transform = "";
  });

  // إزالة تأثيرات التوهج
  const glowingElements = document.querySelectorAll(".timer-glow, .pulse-glow");
  glowingElements.forEach((el) => {
    el.classList.remove("timer-glow", "pulse-glow");
  });

  // إعادة تعيين نصوص المؤقت
  const timerTexts = document.querySelectorAll(
    "#timer-text-enhanced, #circular-timer-text, .circular-timer-text",
  );
  timerTexts.forEach((text) => {
    text.style.animation = "none";
    text.style.color = "";
  });

  // إزالة عناصر المؤقت الدائري المؤقتة
  const tempTimers = document.querySelectorAll(
    ".circular-timer-enhanced, .challenge-timer-circular",
  );
  tempTimers.forEach((timer) => {
    if (timer.parentNode && timer.parentNode !== elements.humanWordGrid) {
      timer.remove();
    }
  });

  console.log("✅ تم تنظيف جميع المؤقتات الدائرية");
}

// ================== دالة الاستمرار بعد فشل تحدي الفوز (محدثة) ==================
function continueAfterFailedWinChallenge() {
  console.log("🔄 استئناف اللعبة بعد فشل التحدي للفوز...");

  // التحقق من حالة اللعبة
  if (gameData.gameOver) {
    console.log("⛔ اللعبة منتهية، لا يمكن الاستمرار");
    return;
  }

  // تنظيف اللوحات
  clearPanels();

  // التحقق من النقطة التي كنا فيها قبل الفوز المحتمل
  if (gameData.challengePhase) {
    // كنا في مرحلة التحديات، فلنستمر فيها
    console.log("🎯 العودة إلى مرحلة التحديات");

    if (elements.humanText) {
      elements.humanText.textContent = "🔄 استئناف مرحلة التحديات...";
      elements.humanText.style.color = "var(--primary)";
    }

    if (elements.aiText) {
      elements.aiText.textContent = "🤖 استئناف مرحلة التحديات...";
      elements.aiText.style.color = "var(--text)";
    }

    // إذا كان دور اللاعب البشري للتحدي
    setTimeout(() => {
      startHumanChallengeToAI();
    }, 1500);
  } else {
    // كنا في مرحلة وضع الكلمات
    console.log("🔄 العودة إلى وضع الكلمات");

    // تحديث حالة الجولة
    gameData.challengePhase = false;
    gameData.bothWordsPlaced =
      gameData.humanPlacedThisRound && gameData.aiPlacedThisRound;

    // إذا لم تكن كلتا الكلمتين قد وضعتا بعد
    if (!gameData.bothWordsPlaced) {
      if (elements.humanText) {
        elements.humanText.textContent = "🔄 استمرار اللعبة... اختر كلمة جديدة";
        elements.humanText.style.color = "var(--text)";
      }

      if (elements.aiText) {
        elements.aiText.textContent = "🤖 استمرار اللعبة...";
        elements.aiText.style.color = "var(--text)";
      }

      // إعادة عرض اختيار الكلمات للاعب
      setTimeout(() => {
        showHumanWordSelection();

        // إذا كان AI لم يضع كلمة بعد، فليبدأ دوره
        if (!gameData.aiPlacedThisRound && !gameData.aiTurnStarted) {
          setTimeout(() => {
            startAITurnImmediately();
          }, 1500);
        }
      }, 1000);
    } else {
      // إذا كانت كلتا الكلمتين قد وضعتا، انتقل لمرحلة التحديات
      console.log("✅ كلتا الكلمتين وضعتا، بدء مرحلة التحديات");
      gameData.challengePhase = true;

      setTimeout(() => {
        startChallengePhase();
      }, 1500);
    }
  }
}

// ================== تعديل دالة declareFinalWinner ==================
function declareFinalWinner(winner) {
  console.log(`🏆 إعلان الفائز النهائي: ${winner}`);

  gameData.winner = winner;
  gameData.gameOver = true;
  stopAllTimers();

  // إبراز الخلايا الفائزة بشكل دائم
  if (gameData.potentialWinCells) {
    gameData.potentialWinCells.forEach((index) => {
      const cell = elements.boardCells[index];
      if (cell) {
        cell.style.animation = "winning-cell-final 2s infinite";
        cell.style.boxShadow = "0 0 25px var(--success)";
      }
    });
  }

  if (winner === "human") {
    gameData.humanPoints += 20;
    const totalXPGained = 100 + gameData.levelSystem.human.level * 5;
    addXP("human", totalXPGained, "الفوز بعد التحدي");

    // عرض نافذة الفوز
    showResults("win", "human");
  } else if (winner === "ai") {
    // AI يفوز
    gameData.aiPoints += 20;
    loseXP("human", 20, "الهزيمة");
    const aiXPGained = 50 + gameData.levelSystem.ai.level * 3;
    addXP("ai", aiXPGained, "الفوز");

    // عرض نافذة الخسارة
    showResults("lose", "ai");
  }

  updatePointsDisplay();
  resetPotentialWinState();
}

// ================== Panel Management ==================
function showBothPanels() {
  if (elements.humanPanel) {
    elements.humanPanel.style.display = "block";
    elements.humanPanel.style.opacity = "0";
  }
  if (elements.aiPanel) {
    elements.aiPanel.style.display = "block";
    elements.aiPanel.style.opacity = "0";
  }

  setTimeout(() => {
    if (elements.humanPanel) {
      elements.humanPanel.style.transition = "opacity 0.5s ease";
      elements.humanPanel.style.opacity = "1";
    }
    if (elements.aiPanel) {
      elements.aiPanel.style.transition = "opacity 0.5s ease";
      elements.aiPanel.style.opacity = "1";
    }
  }, 100);
}

// ================== إعداد أحداث النقر على الخلايا ==================
// ================== إعداد أحداث النقر على الخلايا ==================
function setupCellClickEvents() {
  console.log("🔗 إعداد أحداث النقر للخلايا مع تأثيرات متقدمة...");

  // إعادة الحصول على الخلايا في كل مرة
  elements.boardCells = document.querySelectorAll(".board-cell");

  if (!elements.boardCells || elements.boardCells.length === 0) {
    console.warn(
      "⚠️ لا توجد خلايا لعمل عليها أحداث النقر! سيتم إعادة المحاولة...",
    );

    // محاولة مرة أخرى بعد تأخير قصير
    setTimeout(() => {
      setupCellClickEvents();
    }, 500);
    return;
  }

  // إضافة الأنماط المحسنة
  addEnhancedStyles();

  // إزالة أي أحداث سابقة
  elements.boardCells.forEach((cell, index) => {
    if (cell) {
      cell.onclick = null;
      cell.onmouseenter = null;
      cell.onmouseleave = null;
      cell.ontouchstart = null; // لدعم اللمس
    }
  });

  // إضافة أحداث جديدة
  elements.boardCells.forEach((cell, index) => {
    if (!cell) return;

    // إضافة حدث النقر
    cell.onclick = function () {
      console.log(`🖱️ نقر على الخلية ${index}`);

      // تشغيل صوت النقر المحسن
      SoundManager.play("click", { volume: 0.6 });

      // تأثير النقر البصري
      cell.style.transform = "scale(0.95)";
      setTimeout(() => {
        cell.style.transform = "";
      }, 200);

      placeWord(index);
    };

    // إضافة أحداث تحريك الماوس
    cell.onmouseenter = function () {
      if (
        !cell.classList.contains("human-cell") &&
        !cell.classList.contains("ai-cell") &&
        gameData.waitingForPlacement
      ) {
        // تشغيل صوت التحويم الخفيف
        SoundManager.playHover();

        // تأثير التحويم المتقدم
        cell.style.transform = "translateY(-6px) scale(1.03)";
        cell.style.zIndex = "10";

        // إضافة تأثير glow مؤقت
        cell.style.boxShadow = `
          0 15px 35px rgba(37, 99, 235, 0.2),
          0 8px 20px rgba(37, 99, 235, 0.1),
          inset 0 2px 0 rgba(255, 255, 255, 0.9)
        `;

        // إضافة مؤشر نصي للمساعدة
        if (!cell.querySelector(".helper-text")) {
          const helper = document.createElement("div");
          helper.className = "helper-text";
          helper.textContent = "انقر لوضع الكلمة";
          helper.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(37, 99, 235, 0.9);
            color: white;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 10px;
            opacity: 0;
            transition: opacity 0.3s;
            pointer-events: none;
            white-space: nowrap;
            z-index: 20;
          `;
          cell.appendChild(helper);

          setTimeout(() => {
            helper.style.opacity = "1";
          }, 50);
        }
      } else if (gameData.waitingForPlacement) {
        // خلية محجوزة
        cell.style.cursor = "not-allowed";
        cell.style.transform = "scale(1)";
      }
    };

    cell.onmouseleave = function () {
      if (
        !cell.classList.contains("human-cell") &&
        !cell.classList.contains("ai-cell")
      ) {
        cell.style.transform = "";
        cell.style.zIndex = "1";
        cell.style.boxShadow = "";

        // إزالة نص المساعدة
        const helper = cell.querySelector(".helper-text");
        if (helper) {
          helper.style.opacity = "0";
          setTimeout(() => {
            if (helper.parentNode === cell) {
              cell.removeChild(helper);
            }
          }, 300);
        }
      }
    };

    // دعم اللمس للأجهزة المحمولة
    cell.ontouchstart = function (e) {
      e.preventDefault();
      if (
        !cell.classList.contains("human-cell") &&
        !cell.classList.contains("ai-cell") &&
        gameData.waitingForPlacement
      ) {
        // تأثير اللمس
        cell.style.transform = "scale(0.95)";
        setTimeout(() => {
          cell.style.transform = "";
          placeWord(index);
        }, 150);
      }
    };
  });

  console.log(
    `✅ تم إعداد أحداث النقر لـ ${elements.boardCells.length} خلية مع تأثيرات متقدمة`,
  );
}

function safeInitializeGame() {
  console.log("🛡️ بدء تهيئة آمنة للعبة...");

  try {
    // إضافة الأنماط المحسنة أولاً
    if (typeof addEnhancedStyles === "function") {
      addEnhancedStyles();
    }

    // تهيئة نظام الصوت
    if (SoundManager && typeof SoundManager.init === "function") {
      SoundManager.init();
    }

    // التأكد من وجود العناصر الأساسية
    setTimeout(() => {
      const introScreen = document.getElementById("introScreen");
      const closeBtn = document.getElementById("close");

      if (introScreen && closeBtn) {
        closeBtn.addEventListener("click", () => {
          introScreen.style.display = "none";
          const gameContainer = document.getElementById("gameContainer");
          if (gameContainer) gameContainer.style.display = "flex";

          // عرض شاشة اختيار المستوى
          setTimeout(() => {
            if (typeof showLevelSelectionScreen === "function") {
              showLevelSelectionScreen();
            }
          }, 300);
        });
      } else {
        console.warn("⚠️ العناصر الأساسية غير موجودة، إعادة المحاولة...");
        setTimeout(safeInitializeGame, 500);
      }
    }, 100);
  } catch (error) {
    console.error("❌ خطأ في التهيئة الآمنة:", error);
    setTimeout(safeInitializeGame, 1000);
  }
}

// ================== دالة تحديث مؤشرات الخلايا ==================
function updateBoardCellIndicators() {
  if (!elements.boardCells) return;

  elements.boardCells.forEach((cell, index) => {
    if (!cell) return;

    if (gameData.board[index] !== null) {
      safeAddClass(cell, "occupied");
      cell.style.cursor = "not-allowed";

      // إضافة تأثير اهتزاز خفيف للخلية المحجوزة
      if (
        !cell.classList.contains("human-cell") &&
        !cell.classList.contains("ai-cell")
      ) {
        cell.style.animation = "none";
        setTimeout(() => {
          cell.style.animation = "subtleShake 0.5s ease";
        }, 10);
      }

      // تحديث مؤشر الصعوبة
      const existingIndicator = cell.querySelector(".cell-difficulty");
      if (!existingIndicator) {
        const wordData = gameData.wordDatabase[gameData.board[index].word];
        if (wordData) {
          const indicator = document.createElement("div");
          indicator.className = `cell-difficulty difficulty-${wordData.difficulty}`;
          indicator.textContent = getDifficultyIcon(wordData.difficulty);
          indicator.title = `${wordData.difficulty} | المستوى ${wordData.level}`;
          cell.appendChild(indicator);
        }
      }
    } else {
      safeRemoveClass(cell, "occupied");
      cell.style.cursor = "pointer";
      cell.style.animation = "";

      const indicator = cell.querySelector(".cell-difficulty");
      if (indicator) {
        indicator.remove();
      }
    }
  });
}

// ================== اختيار كلمة عشوائية للتحدي ==================
function selectRandomWordForChallenge() {
  if (!gameData.allSelectedWords || gameData.allSelectedWords.length === 0) {
    console.error("❌ لا توجد كلمات متاحة للتحدي");
    return;
  }

  // اختيار كلمة عشوائية
  const randomIndex = Math.floor(
    Math.random() * gameData.allSelectedWords.length,
  );
  const chosenWord = gameData.allSelectedWords[randomIndex];
  const wordData = gameData.wordDatabase[chosenWord];

  // حفظ البيانات
  gameData.finalChallengeWord = chosenWord;
  gameData.finalChallengeWordData = wordData;

  // تحديث العرض
  const wordDisplay = document.getElementById("random-word-display");
  const wordInfo = document.getElementById("word-info");

  if (wordDisplay) {
    wordDisplay.textContent = chosenWord;
    wordDisplay.className = "selected-word";

    // إضافة لون حسب الصعوبة
    const difficulty = wordData?.difficulty || "medium";
    const colors = {
      easy: "rgba(80, 170, 124, 0.88)",
      medium: "rgba(100, 160, 220, 0.88)",
      hard: "rgba(230, 180, 90, 0.88)",
      "very-hard": "rgba(214, 100, 100, 0.88)",
      expert: "rgba(150, 130, 220, 0.88)",
      master: "rgba(220, 130, 180, 0.88)",
      legend: "rgba(245, 150, 90, 0.88)",
      ultimate: "rgba(100, 200, 230, 0.88)",
    };
    wordDisplay.style.color = colors[difficulty] || "rgba(100, 160, 220, 0.88)";
  }

  if (wordInfo && wordData) {
    wordInfo.innerHTML = `
      <div class="word-details">
        <p><strong>المعنى:</strong> ${wordData.meaning || "غير معروف"}</p>
        <p><strong>المفرد:</strong> ${wordData.singular || "غير معروف"}</p>
        <p><strong>الجمع:</strong> ${wordData.plural || "غير معروف"}</p>
        <p><strong>المضاد:</strong> ${wordData.antonym || "غير معروف"}</p>
        <p><strong>المستوى:</strong> ${wordData.level || 1}</p>
      </div>
    `;
  }

  // توليد خيارات الجمل للخطوة التالية
  generateSentenceOptions();
}

// ================== إنشاء مؤقت دائري محسّن للتحدي النهائي ==================
function createFinalChallengeCircularTimer() {
  console.log("🔨 إنشاء مؤقت دائري جديد...");

  // إنشاء حاوية المؤقت الدائري
  const timerContainer = document.createElement("div");
  timerContainer.className = "final-challenge-timer-container";
  timerContainer.style.cssText = `
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    margin-bottom: 20px;
  `;

  // إنشاء SVG للمؤقت الدائري
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("class", "final-challenge-timer-svg");
  svg.style.cssText = `
    width: 80px;
    height: 80px;
    transform: rotate(-90deg);
  `;

  // خلفية الدائرة
  const circleBg = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "circle",
  );
  circleBg.setAttribute("cx", "50");
  circleBg.setAttribute("cy", "50");
  circleBg.setAttribute("r", "45");
  circleBg.style.cssText =
    "fill: none; stroke: var(--status-hover); stroke-width: 6;";

  // دائرة التقدم
  const circleProgress = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "circle",
  );
  circleProgress.setAttribute("cx", "50");
  circleProgress.setAttribute("cy", "50");
  circleProgress.setAttribute("r", "45");
  circleProgress.setAttribute("class", "final-challenge-timer-progress");
  circleProgress.style.cssText = `
    fill: none;
    stroke: var(--primary);
    stroke-width: 6;
    stroke-linecap: round;
    stroke-dasharray: 283;
    stroke-dashoffset: 0;
    transition: stroke-dashoffset 1s linear, stroke 0.3s ease;
  `;

  svg.appendChild(circleBg);
  svg.appendChild(circleProgress);

  // نص المؤقت في المركز
  const timerText = document.createElement("div");
  timerText.className = "final-challenge-timer-text";
  timerText.style.cssText = `
    position: absolute;
    width: 80px;
    height: 80px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.5em;
    font-weight: bold;
    color: var(--primary);
    z-index: 10;
  `;
  timerText.textContent = "30";
  console.log("✅ تم إنشاء timerText:", timerText.textContent);

  // حاوية نسبية للمؤقت
  const timerWrapper = document.createElement("div");
  timerWrapper.style.cssText = `
    position: relative;
    width: 80px;
    height: 80px;
    margin: 0 auto;
  `;
  timerWrapper.appendChild(svg);
  timerWrapper.appendChild(timerText);

  timerContainer.appendChild(timerWrapper);

  // النص تحت المؤقت
  const timerLabel = document.createElement("div");
  timerLabel.style.cssText = `
    color: var(--muted);
    font-size: 0.9em;
    text-align: center;
  `;
  timerLabel.textContent = "الوقت المتبقي";
  timerContainer.appendChild(timerLabel);

  console.log("✅ تم إنشاء المؤقت:", {
    container: timerContainer,
    progress: circleProgress,
    text: timerText,
  });

  return {
    container: timerContainer,
    progress: circleProgress,
    text: timerText,
  };
}

// ================== عرض خيارات الجمل ==================
function displaySentenceOptions() {
  console.log("🔍 بحث عن عنصر sentence-options...");

  let container = document.getElementById("sentence-options");
  if (!container) {
    console.log("⚠️ عنصر sentence-options غير موجود! جاري البحث عن step2...");

    // محاولة إنشاء العنصر إذا لم يكن موجوداً
    let step2 = document.getElementById("step2");
    if (!step2) {
      console.error("❌ عنصر step2 نفسه غير موجود!");
      console.log(
        "📋 جميع العناصر الموجودة:",
        document.querySelectorAll(".challenge-step").length,
      );
      return;
    }

    console.log("✅ تم العثور على step2، جاري إنشاء sentence-options...");
    const newContainer = document.createElement("div");
    newContainer.id = "sentence-options";
    newContainer.className = "sentence-options";
    step2.appendChild(newContainer);
    console.log("✅ تم إنشاء عنصر sentence-options");
    container = newContainer;
  } else {
    console.log("✅ تم العثور على عنصر sentence-options");
  }

  container.innerHTML = "";

  if (
    !gameData.finalChallengeOptions ||
    gameData.finalChallengeOptions.length === 0
  ) {
    console.error("❌ لا توجد خيارات جمل للعرض!");
    container.innerHTML = `
      <div style="color: var(--danger); padding: 20px; text-align: center;">
        <p>⚠️ حدث خطأ في توليد خيارات الجمل</p>
        <button onclick="generateSentenceOptions(); displaySentenceOptions();" 
                style="padding: 10px 20px; background: var(--primary); color: white; border: none; border-radius: 5px; margin-top: 10px;">
          حاول مرة أخرى
        </button>
      </div>
    `;
    return;
  }

  console.log(`🎯 عرض ${gameData.finalChallengeOptions.length} خيار جمل`);

  // ✅ إضافة المؤقت الدائري المحسّن (جديد)
  const {
    container: timerContainer,
    progress: circleProgress,
    text: timerText,
  } = createFinalChallengeCircularTimer();
  container.appendChild(timerContainer);

  // إضافة رسالة توجيهية
  const instruction = document.createElement("div");
  instruction.style.cssText = `
    text-align: center;
    color: var(--muted);
    margin-bottom: 15px;
    font-size: 0.95em;
  `;
  instruction.textContent = "🎯 اختر الجملة الصحيحة من بين الخيارات التالية:";
  container.appendChild(instruction);

  gameData.finalChallengeOptions.forEach((sentence, index) => {
    const optionDiv = document.createElement("div");
    optionDiv.className = "sentence-option";
    optionDiv.dataset.index = index;
    optionDiv.style.cssText = `
      display: flex;
      align-items: center;
      padding: 15px;
      margin: 10px 0;
      background: var(--status-normal);
      border: 2px solid #ddd;
      border-radius: 10px;
      cursor: pointer;
      transition: all 0.3s ease;
    `;

    optionDiv.innerHTML = `
      <div class="option-number" style="
        width: 35px;
        height: 35px;
        background: var(--primary);
        color: white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-left: 15px;
        font-weight: bold;
        font-size: 1.1em;
      ">${index + 1}</div>
      <div class="option-text" style="
        flex: 1;
        font-size: 1.1em;
        line-height: 1.5;
      ">${sentence.text}</div>
    `;

    // عند النقر
    optionDiv.onclick = function () {
      console.log(
        `👤 اختار المستخدم الجملة ${index + 1}: "${sentence.text.substring(
          0,
          30,
        )}..."`,
      );

      // إلغاء تحديد جميع الخيارات
      document.querySelectorAll(".sentence-option").forEach((opt) => {
        opt.style.background = "var(--status-normal)";
        opt.style.borderColor = "#ddd";
        opt.style.transform = "scale(1)";
      });

      // تحديد الخيار الحالي
      this.style.background = "var(--primary-soft)";
      this.style.borderColor = "var(--primary)";
      this.style.transform = "scale(1.02)";
      this.style.boxShadow = "0 5px 15px rgba(37, 99, 235, 0.2)";

      gameData.finalChallengeSelectedSentence = sentence;

      // تفعيل زر التالي
      const nextBtn = document.getElementById("next-step-btn");
      if (nextBtn) {
        nextBtn.disabled = false;
        nextBtn.style.background =
          "linear-gradient(135deg, var(--success), var(--success-dark))";
        nextBtn.style.transform = "scale(1.05)";

        // إرجاع الحجم الطبيعي بعد ثانية
        setTimeout(() => {
          nextBtn.style.transform = "scale(1)";
        }, 300);
      }
    };

    // تأثيرات التمرير
    optionDiv.onmouseenter = function () {
      if (!this.style.background.includes("var(--primary-soft)")) {
        this.style.background = "var(--status-hover)";
        this.style.borderColor = "var(--primary-light)";
        this.style.boxShadow = "0 3px 8px rgba(37, 99, 235, 0.15)";
      }
    };

    optionDiv.onmouseleave = function () {
      if (!this.style.background.includes("var(--primary-soft)")) {
        this.style.background = "var(--status-normal)";
        this.style.borderColor = "#ddd";
      }
    };

    container.appendChild(optionDiv);
  });

  // ✅ بدء المؤقت الدائري (جديد)
  console.log("🎬 استدعاء startFinalChallengeTimer مع البيانات:");
  console.log("⏱️ timerText:", timerText ? "✅ موجود" : "❌ غير موجود");
  console.log(
    "⏱️ circleProgress:",
    circleProgress ? "✅ موجود" : "❌ غير موجود",
  );
  startFinalChallengeTimer(30, timerText, circleProgress);
  console.log("✅ تم بدء المؤقت");
}

// ================== المؤقت الدائري للتحدي النهائي ==================
function startFinalChallengeTimer(totalTime, timerText, circleProgress) {
  console.log(`⏱️ بدء المؤقت: ${totalTime} ثانية`);
  console.log("📊 عناصر المؤقت:", {
    timerText: timerText?.parentElement?.outerHTML?.substring(0, 50),
    circleProgress: circleProgress?.tagName,
  });

  let timeLeft = totalTime;
  const circumference = 283; // 2 * π * r (45)

  // إيقاف أي مؤقت سابق
  if (gameData.finalChallengeTimerInterval) {
    clearInterval(gameData.finalChallengeTimerInterval);
  }

  // دالة تحديث المؤقت
  const updateTimer = () => {
    const percentage = (timeLeft / totalTime) * 100;
    const offset = circumference - (percentage / 100) * circumference;

    if (circleProgress) {
      circleProgress.style.strokeDashoffset = offset;

      // تغيير اللون بناءً على الوقت المتبقي
      if (timeLeft <= 5) {
        circleProgress.style.stroke = "var(--danger)";
        timerText.style.color = "var(--danger)";
        timerText.style.animation = "pulse 0.5s infinite";
        timerText.style.textShadow = "0 0 10px var(--danger)";
      } else if (timeLeft <= 10) {
        circleProgress.style.stroke = "var(--warning)";
        timerText.style.color = "var(--warning)";
        timerText.style.animation = "";
      } else {
        circleProgress.style.stroke = "var(--primary)";
        timerText.style.color = "var(--primary)";
        timerText.style.animation = "";
      }
    }

    if (timerText) {
      timerText.textContent = timeLeft;
    }
  };

  // التهيئة الأولية
  updateTimer();

  // بدء العد التنازلي
  gameData.finalChallengeTimerInterval = setInterval(() => {
    timeLeft--;
    updateTimer();

    if (timeLeft <= 0) {
      clearInterval(gameData.finalChallengeTimerInterval);
      gameData.finalChallengeTimerInterval = null;
      // انتهاء الوقت - إذا لم يختر اللاعب إجابة، يُعتبر أخطأ
      if (!gameData.finalChallengeSelectedSentence) {
        console.log("⏰ انتهى الوقت ولم يتم اختيار إجابة - اللاعب أخطأ");
        gameData.finalChallengeSelectedSentence = null;
        handleTimeExpiredNoCorrectAnswer();
      }
    }
  }, 1000);
}

function endGameImmediately(winner, reason = "") {
  console.log("🔄 إنهاء اللعبة - لا توجد كلمات متاحة");

  gameData.gameOver = true;
  gameData.winner = winner;
  stopAllTimers();

  // تشغيل الصوت المناسب
  if (gameData.humanPoints > gameData.aiPoints) {
    SoundManager.playWin();
  } else if (gameData.aiPoints > gameData.humanPoints) {
    SoundManager.playLose();
  } else {
    SoundManager.playDraw();
  }

  // تحديث النقاط والإحصائيات
  if (winner === "human") {
    gameData.humanPoints += 10;
    addXP("human", 50, reason);
    gameData.humanStats.totalWins++;
  } else {
    gameData.aiPoints += 10;
    addXP("ai", 50, reason);
    gameData.humanStats.totalLosses++;
  }

  updatePointsDisplay();

  // رسالة سريعة ثم نافذة النهاية
  if (elements.humanText) {
    elements.humanText.textContent = reason;
    elements.humanText.style.color =
      winner === "human" ? "var(--success)" : "var(--danger)";
  }
}

// ================== بدء اللعبة الرئيسية ==================
function startGameLogic() {
  try {
    console.log("🎮 بدء منطق اللعبة...");

    // 🔥 إضافة مستمع نقر لضمان تفعيل الصوت
    if (!SoundManager.userInteracted) {
      const gameArea =
        document.getElementById("gameContainer") || document.body;
      const oneTimeListener = () => {
        SoundManager.userInteracted = true;
        gameArea.removeEventListener("click", oneTimeListener);
      };
      gameArea.addEventListener("click", oneTimeListener);
    }

    // كلمات البداية
    gameData.aiWord = "";
    gameData.humanWord = "";

    // تهيئة اللوحة
    gameData.board = Array(9).fill(null);
    gameData.placedWords = [];
    gameData.gameOver = false;
    gameData.winner = null;

    // إعادة تعيين حالة التحدي النهائي
    gameData.finalChallengeCompleted = false;
    gameData.finalChallengeActive = false;

    // حالة تدفق اللعبة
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

    // إعادة تعيين التحدي النهائي
    gameData.finalChallengeActive = false;
    gameData.finalChallengeSentence = "";
    gameData.finalChallengeSubmitted = false;
    gameData.finalChallengeWord = "";
    gameData.finalChallengeStep = 1;
    gameData.finalChallengeSelectedSentence = null;
    gameData.finalChallengeCorrectAnswer = null;
    gameData.finalChallengeOptions = [];

    // المؤقتات
    gameData.humanTimer = 20;
    gameData.aiTimer = 20;

    // النقاط والصعوبة
    gameData.aiPoints = 0;
    gameData.humanPoints = 0;
    gameData.aiDifficulty = 0.6;

    // تحديث جميع العروض (بدون رسائل)
    updatePointsDisplay();
    updateCustomChallengeButton();
    updateLevelDisplay("human");
    updateLevelDisplay("ai");

    // تحريك الخلايا (بدون رسائل)
    if (elements.boardCells) {
      elements.boardCells.forEach((cell, index) => {
        if (!cell) return;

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
    }

    setTimeout(() => {
      // تحديث جميع العروض بعد إنشاء العناصر
      updateLevelDisplay("human");
      updateLevelDisplay("ai");

      // إظهار رسالة ترحيب مختصرة
      if (gameData.levelSystem.human.level > 1 && elements.humanText) {
        elements.humanText.textContent = `المستوى ${gameData.levelSystem.human.level}`;
        elements.humanText.style.color = getLevelColor(
          gameData.levelSystem.human.level,
        );
      } else if (elements.humanText) {
        elements.humanText.textContent = "ابدأ اللعب";
      }
    }, 300);

    // تحديث الكلمات فقط
    if (elements.aiStartWord) safeUpdateText(elements.aiStartWord, "");
    if (elements.humanStartWord) safeUpdateText(elements.humanStartWord, "");

    // إظهار اللوحات
    showBothPanels();
    updatePlayerNamesInTitles();
    updatePlayerNamesWithLevels();

    // رسالة ترحيب مختصرة
    showWelcomeMessage();

    setTimeout(() => {
      updateBoardCellIndicators();
      setupCellClickEvents();
      startNewRound();
      gameData.gameStartTime = new Date();
    }, 500);
  } catch (e) {
    console.error("❌ خطأ في بدء اللعبة:", e);
  }
}

// دالة تحديث الكلمات البادئة حسب المستوى
function updateStartingWordsByLevel() {
  const humanLevel = gameData.levelSystem.human.level;
  const aiLevel = gameData.levelSystem.ai.level;

  // الحصول على كلمات تناسب مستوى كل لاعب
  const humanWords = getWordsForDisplay("human");
  const aiWords = getWordsForDisplay("ai");

  if (humanWords.length > 0) {
    gameData.humanWord = humanWords[0];
  } else {
    gameData.humanWord = "سريع"; // كلمة افتراضية سهلة
  }

  if (aiWords.length > 0) {
    gameData.aiWord = aiWords[0];
  } else {
    gameData.aiWord = "كبير"; // كلمة افتراضية سهلة
  }

  console.log(
    `📚 الكلمات حسب المستوى - أنت (م ${humanLevel}): ${gameData.humanWord}, الخصم (م ${aiLevel}): ${gameData.aiWord}`,
  );
}

// دالة لعرض معلومات المستوى والصعوبة
function showLevelDifficultyInfo() {
  const humanLevel = gameData.levelSystem.human.level;
  const levelSettings =
    gameData.levelDifficultySettings[humanLevel] ||
    gameData.levelDifficultySettings[1];

  if (elements.humanText) {
    elements.humanText.innerHTML = `
      <div class="level-info-box">
        <strong>المستوى ${humanLevel}</strong>
        <div class="current-level-display">
          <span>الصعوبة:</span>
          <span style="color: ${getDifficultyColor(
            levelSettings.availableWordTypes[
              levelSettings.availableWordTypes.length - 1
            ],
          )}">
            ${getDifficultyIcon(
              levelSettings.availableWordTypes[
                levelSettings.availableWordTypes.length - 1
              ],
            )} 
            ${
              levelSettings.availableWordTypes[
                levelSettings.availableWordTypes.length - 1
              ]
            }
          </span>
        </div>
        <div class="current-level-display">
          <span>الوقت المتاح:</span>
          <span>${levelSettings.challengeTime} ثانية</span>
        </div>
        <div class="current-level-display">
          <span>الكلمات المتاحة:</span>
          <span>${levelSettings.maxWords}</span>
        </div>
      </div>
    `;
  }
}

// ================== دوال مساعدة جديدة ==================

// دالة تطبيق تأثيرات المستوى على اللوحة
function applyLevelEffectsToBoard() {
  if (
    !gameData.levelSystem ||
    !gameData.levelSystem.human ||
    !elements.boardCells
  )
    return;

  const humanLevel = gameData.levelSystem.human.level;

  elements.boardCells.forEach((cell, index) => {
    if (!cell) return;

    // إزالة أي تأثيرات سابقة
    safeRemoveClass(cell, "prestige");
    safeRemoveClass(cell, "elite");
    safeRemoveClass(cell, "master");

    // إزالة مؤشرات الصعوبة القديمة
    const oldIndicator = cell.querySelector(".cell-difficulty");
    if (oldIndicator) oldIndicator.remove();

    // إذا كانت الخلية تحتوي على كلمة
    if (gameData.board[index]) {
      const word = gameData.board[index].word;
      const wordData = gameData.wordDatabase[word];

      if (wordData) {
        // إضافة مؤشر الصعوبة
        const difficultyIndicator = document.createElement("div");
        difficultyIndicator.className = `cell-difficulty difficulty-${wordData.difficulty}`;
        difficultyIndicator.textContent = getDifficultyIcon(
          wordData.difficulty,
        );
        difficultyIndicator.title = `صعوبة: ${wordData.difficulty} | المستوى: ${wordData.level}`;
        cell.appendChild(difficultyIndicator);
      }
    }

    // استمرار تأثيرات المستوى السابقة...
    if (humanLevel >= 15) {
      safeAddClass(cell, "master");
      cell.style.background =
        "linear-gradient(135deg, var(--ai-soft) 0%, var(--primary-soft) 100%)";
      cell.style.color = "var(--text)";
      cell.style.boxShadow = "0 10px 24px rgba(12, 17, 32, 0.10)";
    } else if (humanLevel >= 10) {
      safeAddClass(cell, "elite");
      cell.style.background =
        "linear-gradient(135deg, var(--primary-soft) 0%, var(--ai-soft) 100%)";
      cell.style.color = "var(--text)";
      cell.style.boxShadow = "0 8px 18px rgba(12, 17, 32, 0.10)";
    } else if (humanLevel >= 5) {
      safeAddClass(cell, "prestige");
      cell.style.background =
        "linear-gradient(135deg, var(--status-hover) 0%, var(--status-normal) 100%)";
      cell.style.boxShadow = "0 6px 16px rgba(12, 17, 32, 0.08)";
      cell.style.color = "var(--text)";
    } else {
      cell.style.background = "";
      cell.style.boxShadow = "";
      cell.style.color = "";
    }
  });
}

// دالة عرض رسالة الترحيب
function showWelcomeMessage() {
  if (!gameData.levelSystem || !gameData.levelSystem.human) return;

  const humanLevel = gameData.levelSystem.human.level;

  // رسالة ترحيب مختصرة
  if (humanLevel > 1) {
    if (elements.humanText) {
      elements.humanText.textContent = `المستوى ${humanLevel}`;
      elements.humanText.style.color = getLevelColor(humanLevel);
    }
  } else {
    if (elements.humanText) {
      elements.humanText.textContent = `ابدأ اللعب`;
      elements.humanText.style.color = "var(--text)";
    }
  }

  // لا نعرض أي رسائل في لوحة AI
  if (elements.aiText) {
    elements.aiText.textContent = "";
  }
}

function checkGameStatusAfterFailedChallenge() {
  console.log("🔍 فحص حالة اللعبة بعد التحدي الفاشل...");

  // التحقق من الفوز
  if (checkWin()) {
    console.log("🎯 تم اكتشاف فوز بعد التحدي الفاشل");
    return "win";
  }

  // التحقق من التعادل
  if (checkDraw()) {
    console.log("🤝 تم اكتشاف تعادل بعد التحدي الفاشل");
    return "draw";
  }

  // التحقق من وجود كلمات متاحة
  const availableWords = getAvailableWordsByLevel("human");
  if (availableWords.length < 2) {
    console.log("❌ لا توجد كلمات كافية للاستمرار");
    return "no_words";
  }

  // التحقق من الخلايا الفارغة
  const emptyCells = gameData.board.filter((cell) => cell === null).length;
  if (emptyCells === 0) {
    console.log("❌ لا توجد خلايا فارغة");
    return "no_cells";
  }

  return "continue";
}

// ================== Round Management ==================
function startNewRound() {
  console.log(`🔄 بدء الجولة ${gameData.currentRound}`);

  // 🔥 تنظيف جميع المؤقتات أولاً
  cleanupAllCircularTimers();
  stopAllTimers();

  gameData.humanPlacedThisRound = false;
  gameData.aiPlacedThisRound = false;
  gameData.bothWordsPlaced = false;
  gameData.challengePhase = false;
  gameData.waitingForPlacement = false;
  gameData.selectedWord = "";
  gameData.customChallengeActive = false;
  gameData.aiTurnStarted = false;
  gameData.aiWord = "";
  gameData.humanWord = "";

  clearPanels();

  // رسالة مختصرة جداً
  if (elements.humanText) {
    elements.humanText.textContent = `اختر كلمة من القائمة`;
    elements.humanText.style.fontSize = "1em";
    elements.humanText.style.color = "var(--text)";
  }

  if (elements.aiText) {
    elements.aiText.textContent = `جاري التفكير...`;
    elements.aiText.style.fontSize = "1em";
    elements.aiText.style.color = "var(--text)";
  }

  setTimeout(() => {
    showHumanWordSelection();

    setTimeout(() => {
      startAITurnImmediately();
    }, 2000);
  }, 2000);
}

function checkIfBothWordsPlaced() {
  console.log("🔍 التحقق إذا تم وضع كلتا الكلمتين:", {
    humanPlaced: gameData.humanPlacedThisRound,
    aiPlaced: gameData.aiPlacedThisRound,
  });

  if (gameData.humanPlacedThisRound && gameData.aiPlacedThisRound) {
    console.log("✅ تم وضع كلتا الكلمتين، بدء مرحلة التحديات");
    gameData.bothWordsPlaced = true;

    // ***** التعديل: التأكد من إعادة تعيين حالة الفوز المحتمل *****
    resetPotentialWinState();

    if (elements.humanText) {
      elements.humanText.textContent = "🎯 مرحلة التحديات تبدأ...";
      elements.humanText.style.color = "var(--ai)";
    }

    if (elements.aiText) {
      elements.aiText.textContent = "🎯 مرحلة التحديات تبدأ...";
      elements.aiText.style.color = "var(--ai)";
    }

    setTimeout(() => startChallengePhase(), 1500);
  } else {
    console.log("⏳ لم يتم وضع كلتا الكلمتين بعد");

    // ***** التعديل: إذا وضع اللاعب ولم يضع AI، ابدأ دور AI *****
    if (gameData.humanPlacedThisRound && !gameData.aiPlacedThisRound) {
      console.log("🤖 اللاعب وضع كلمة، بدء دور AI...");

      // تأخير بسيط ثم بدء دور AI
      setTimeout(() => {
        if (
          !gameData.aiPlacedThisRound &&
          !gameData.aiTurnStarted &&
          !gameData.gameOver
        ) {
          startAITurnImmediately();
        }
      }, 1000);
    }
  }
}

// ================== دالة وضع الكلمة ==================
function placeWord(index) {
  console.log(`🔧 محاولة وضع كلمة في الخلية ${index}`);

  // التحقق إذا كانت الخلية مغلقة
  if (gameData.lockedCells && gameData.lockedCells[index]?.locked) {
    console.log(`⛔ الخلية ${index} مغلقة، لا يمكن وضع كلمة فيها`);

    const cell = elements.boardCells[index];
    if (cell) {
      cell.style.animation = "none";
      setTimeout(() => {
        cell.style.boxShadow = "0 0 20px rgba(220, 38, 38, 0.8)";

        setTimeout(() => {
          cell.style.boxShadow = "";
        }, 600);
      }, 10);

      // تشغيل صوت خطأ
      SoundManager.play("wrong", { volume: 0.4 });

      if (elements.humanText) {
        elements.humanText.textContent = "⛔ هذه الخلية مغلقة مؤقتاً!";
        elements.humanText.style.color = "var(--danger)";
      }
    }
    return;
  }

  // التحقق إذا كان هناك فوز محتمل قيد المعالجة
  if (gameData.potentialWin) {
    console.log("⛔ لا يمكن وضع كلمة الآن، هناك فوز محتمل قيد المعالجة");

    // تأثير بصري للإشارة إلى عدم القدرة على الوضع
    const cell = elements.boardCells[index];
    if (cell) {
      cell.style.animation = "none";
      setTimeout(() => {
        cell.style.backgroundColor = "var(--danger-soft)";
        cell.style.boxShadow = "0 0 15px rgba(220, 38, 38, 0.5)";

        setTimeout(() => {
          cell.style.backgroundColor = "";
          cell.style.boxShadow = "";
        }, 800);
      }, 10);

      // تشغيل صوت خطأ
      SoundManager.play("wrong", { volume: 0.3 });
    }
    return;
  }

  if (!elements.boardCells || !elements.boardCells[index]) {
    console.error(`❌ الخلية ${index} غير موجودة!`);
    return;
  }

  if (gameData.board[index] !== null) {
    if (elements.humanText) {
      elements.humanText.textContent = "❌ هذه الخلية محجوزة! اختر خلية أخرى.";
      elements.humanText.style.color = "var(--danger)";
    }

    // تأثير بصري للخلية المحجوزة
    const cell = elements.boardCells[index];
    cell.style.transform = "scale(0.9)";
    cell.style.backgroundColor = "var(--danger-soft)";

    setTimeout(() => {
      cell.style.transform = "";
      cell.style.backgroundColor = "";
    }, 300);

    // تشغيل صوت خطأ
    SoundManager.play("wrong", { volume: 0.3 });
    return;
  }

  if (gameData.waitingForPlacement && gameData.selectedWord) {
    // ***** التعديل: تأثيرات ما قبل وضع الكلمة *****
    console.log(`🎨 إعداد تأثيرات وضع الكلمة: "${gameData.selectedWord}"`);

    const cell = elements.boardCells[index];
    const word = gameData.selectedWord;
    const wordData = gameData.wordDatabase[word];

    // 1. تأثير تحضير الخلية
    cell.style.transition = "all 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55)";
    cell.style.transform = "scale(1.05)";
    cell.style.boxShadow = "0 0 30px rgba(37, 99, 235, 0.6)";
    cell.style.backgroundColor = "var(--primary-soft)";

    // 2. عرض الكلمة مؤقتاً (شفافة)
    const tempWord = document.createElement("div");
    tempWord.className = "word-temp";
    tempWord.textContent = word;
    tempWord.style.cssText = `
      font-size: 1.2em;
      font-weight: bold;
      color: rgba(37, 99, 235, 0.7);
      text-shadow: 0 2px 4px rgba(0,0,0,0.1);
      transform: scale(0.8);
      opacity: 0.7;
      transition: all 0.3s ease;
    `;
    cell.innerHTML = "";
    cell.appendChild(tempWord);

    // 3. تشغيل صوت الإعداد
    SoundManager.play("wordSelect", { volume: 0.5 });

    // 5. تأخير ثم إتمام وضع الكلمة
    setTimeout(() => {
      // ***** إتمام وضع الكلمة مع التأثيرات النهائية *****
      completeWordPlacement(index, word, cell);
    }, 800);
  } else {
    console.log("⚠️ لا يمكن وضع كلمة:");
    console.log(`- waitingForPlacement: ${gameData.waitingForPlacement}`);
    console.log(`- selectedWord: ${gameData.selectedWord}`);

    if (elements.humanText) {
      elements.humanText.textContent = "⚠️ يرجى اختيار كلمة أولاً من القائمة!";
      elements.humanText.style.color = "var(--warning)";
    }

    // تأثير بصري للفت الانتباه إلى قائمة الكلمات
    if (elements.humanWordGrid) {
      elements.humanWordGrid.style.animation = "pulse 1s 2";
      setTimeout(() => {
        elements.humanWordGrid.style.animation = "";
      }, 2000);
    }
  }
}

function getDifficultyName(difficulty) {
  const names = {
    easy: "سهل",
    medium: "متوسط",
    hard: "صعب",
    "very-hard": "صعب جداً",
    expert: "خبير",
    master: "ماجستير",
    legend: "أسطوري",
    ultimate: "نهائي",
  };
  return names[difficulty] || difficulty;
}

function completeWordPlacement(index, word, cell) {
  console.log(`🎉 إتمام وضع الكلمة "${word}" في الخلية ${index}`);

  const timestamp = Date.now();

  gameData.board[index] = {
    player: "human",
    word: word,
    timestamp: timestamp,
    round: gameData.currentRound,
  };

  if (!gameData.humanMovesHistory) {
    gameData.humanMovesHistory = [];
  }

  gameData.humanMovesHistory.push({
    word: word,
    cellIndex: index,
    timestamp: timestamp,
    round: gameData.currentRound,
  });

  gameData.lastHumanWord = {
    word: word,
    cellIndex: index,
    timestamp: timestamp,
  };

  gameData.placedWords.push(word);
  gameData.humanPlacedThisRound = true;

  if (!gameData.allSelectedWords.includes(word)) {
    gameData.allSelectedWords.push(word);
  }

  // التأثيرات النهائية للكلمة (بإزالة الرسائل الزائدة)
  cell.className = "board-cell human-cell";

  cell.style.opacity = "0";
  cell.style.transform = "translateY(20px) scale(0.9)";

  cell.innerHTML = `
    <span class="word-in-cell">${word}</span>
    <div class="word-effects"></div>
  `;

  // إضافة مؤشر الصعوبة فقط
  const wordData = gameData.wordDatabase[word];
  if (wordData) {
    const difficultyIndicator = document.createElement("div");
    difficultyIndicator.className = `cell-difficulty difficulty-${wordData.difficulty}`;
    difficultyIndicator.textContent = getDifficultyIcon(wordData.difficulty);
    difficultyIndicator.title = `${wordData.difficulty} | المستوى ${wordData.level}`;
    cell.appendChild(difficultyIndicator);
  }

  // تشغيل صوت وضع الكلمة النهائي
  SoundManager.play("place", {
    volume: 0.4,
    restart: true,
  });

  // تأثيرات الحركة والظهور (بدون رسائل)
  setTimeout(() => {
    cell.style.transition = "all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)";
    cell.style.opacity = "1";
    cell.style.transform = "translateY(0) scale(1.05)";

    cell.style.boxShadow = `
      0 0 40px var(--human),
      0 15px 45px rgba(37, 99, 235, 0.3),
      inset 0 2px 0 rgba(255, 255, 255, 0.4)
    `;

    createPlacementParticles(cell);
  }, 100);

  setTimeout(() => {
    cell.style.transform = "scale(1)";
    cell.style.boxShadow = "";
  }, 700);

  // تحديث الحالة
  gameData.waitingForPlacement = false;
  gameData.selectedWord = "";

  // تحديث اللوحات (بدون رسائل)
  updatePanelsAfterPlacement("human");
  updateBoardCellIndicators();

  // تحديث قائمة الكلمات (بإزالة الرسائل الزائدة)
  if (elements.humanWordGrid) {
    elements.humanWordGrid.innerHTML = ""; // إفراغ القائمة فقط
  }

  // التحقق من الفوز أو التعادل
  if (checkWin()) return;
  if (checkDraw()) return;

  // التحقق إذا وضع كلاهما كلمتيهما
  checkIfBothWordsPlaced();
}

function createPlacementParticles(cell) {
  const particlesContainer = document.createElement("div");
  particlesContainer.style.cssText = `
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 5;
    overflow: hidden;
  `;

  // إنشاء 8 جسيمات حول الخلية
  for (let i = 0; i < 8; i++) {
    const particle = document.createElement("div");
    particle.style.cssText = `
      position: absolute;
      width: 6px;
      height: 6px;
      background: var(--human);
      border-radius: 50%;
      opacity: 0.8;
      filter: blur(1px);
    `;

    // وضع الجسيمات في مواقع دائرية
    const angle = (i / 8) * Math.PI * 2;
    const distance = 40;
    const centerX = 50; // نسبة مئوية
    const centerY = 50;

    const x = centerX + Math.cos(angle) * distance;
    const y = centerY + Math.sin(angle) * distance;

    particle.style.left = `${x}%`;
    particle.style.top = `${y}%`;

    // حركة الجسيمات للداخل
    particle.style.transform = `translate(-50%, -50%) scale(1)`;
    particle.style.transition = `all 0.5s ease ${i * 0.05}s`;

    particlesContainer.appendChild(particle);

    // حركة الجسيمات
    setTimeout(() => {
      particle.style.transform = `translate(-50%, -50%) scale(0)`;
      particle.style.opacity = "0";
    }, 100);
  }

  cell.appendChild(particlesContainer);

  // إزالة الجسيمات بعد الانتهاء
  setTimeout(() => {
    if (particlesContainer.parentNode === cell) {
      cell.removeChild(particlesContainer);
    }
  }, 600);
}

function updatePanelsAfterPlacement(player) {
  // لا نعرض أي رسائل - فقط تحديث الحالة
  checkIfBothWordsPlaced();
}

// ================== دالة بدء دور AI (مصححة) ==================
function startAITurnImmediately() {
  console.log("🤖 محاولة بدء دور AI...", {
    gameOver: gameData.gameOver,
    challengePhase: gameData.challengePhase,
    aiTurnStarted: gameData.aiTurnStarted,
    humanPlacedThisRound: gameData.humanPlacedThisRound,
    aiPlacedThisRound: gameData.aiPlacedThisRound,
    currentPlayer: gameData.currentPlayer,
    waitingForPlacement: gameData.waitingForPlacement,
  });

  // ***** التعديل: تحقق أقل صرامة *****
  if (gameData.aiTurnStarted) {
    console.log("⛔ AI بالفعل بدأ دوراً - إيقاف لتجنب التداخل");
    return;
  }

  if (gameData.aiPlacedThisRound) {
    console.log("⛔ AI وضع كلمة بالفعل في هذه الجولة");
    return;
  }

  if (
    gameData.gameOver ||
    gameData.challengePhase ||
    gameData.customChallengeActive
  ) {
    console.log(
      "⛔ AI لا يمكنه اللعب الآن - اللعبة منتهية أو في مرحلة التحديات",
    );
    return;
  }

  // ***** التعديل: السماح للـAI باللعب حتى لو اللاعب لم يضع بعد (في بداية الجولة) *****
  gameData.aiTurnStarted = true;

  // إظهار كلمات AI المتاحة
  showAIAvailableWords();

  // تأخير قصير ثم اتخاذ قرار
  setTimeout(() => {
    if (gameData.gameOver || gameData.challengePhase) {
      console.log("⛔ تم إلغاء دور AI - تغيرت حالة اللعبة");
      gameData.aiTurnStarted = false;
      return;
    }

    console.log("🤖 AI يحاول التحرك...");
    makeAIMove();
  }, 1500);
}

// ================== دالة اختيار كلمة ذكية للـ AI ==================
function selectAIWord(availableWords, aiLevel) {
  if (availableWords.length === 0) return "";

  // ***** التعديل: AI يختار كلمة بناءً على مستواه *****
  const wordsWithData = availableWords.map((word) => {
    const data = gameData.wordDatabase[word];
    return {
      word,
      difficulty: data?.difficulty || "medium",
      level: data?.level || 1,
      score: 0,
    };
  });

  // احتساب نقاط لكل كلمة بناءً على مستوى AI
  wordsWithData.forEach((item) => {
    let score = 0;

    // الكلمات التي تتوافق مع مستوى AI تحصل على نقاط أعلى
    if (item.level <= aiLevel) {
      score += 10;
    }

    // الكلمات التي تكون في نطاق صعوبة المستوى الحالي
    const levelSettings =
      gameData.levelDifficultySettings[aiLevel] ||
      gameData.levelDifficultySettings[1];
    if (levelSettings.availableWordTypes.includes(item.difficulty)) {
      score += 5;
    }

    // كلمات المستوى العالي تحصل على نقاط أقل (لتجنب الصعوبة الشديدة)
    if (item.level > aiLevel + 2) {
      score -= 10;
    }

    // إضافة عشوائية طفيفة
    score += Math.random() * 5;

    item.score = score;
  });

  // ترتيب الكلمات حسب النقاط
  wordsWithData.sort((a, b) => b.score - a.score);

  // اختيار أفضل كلمة أو كلمة عشوائية من أعلى 3
  const topWords = wordsWithData.slice(0, 3);
  const selected = topWords[Math.floor(Math.random() * topWords.length)];

  console.log(
    `🤖 AI اختار كلمة "${selected.word}" (صعوبة: ${selected.difficulty}, مستوى: ${selected.level})`,
  );

  return selected.word;
}

// ================== دوال مساعدة للاستراتيجية ==================

function isWinningMove(cellIndex, player) {
  // اختبار مؤقت: وضع كلمة في هذه الخلية وتحقق إذا فاز
  const originalCell = gameData.board[cellIndex];
  gameData.board[cellIndex] = { player: player, word: "test" };

  const wins = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8], // صفوف
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8], // أعمدة
    [0, 4, 8],
    [2, 4, 6], // أقطار
  ];

  let isWinning = false;

  for (let w of wins) {
    if (w.includes(cellIndex)) {
      const [a, b, c] = w;
      if (
        gameData.board[a] &&
        gameData.board[b] &&
        gameData.board[c] &&
        gameData.board[a].player === player &&
        gameData.board[b].player === player &&
        gameData.board[c].player === player
      ) {
        isWinning = true;
        break;
      }
    }
  }

  // إعادة الحالة الأصلية
  gameData.board[cellIndex] = originalCell;

  return isWinning;
}

function isBlockingMove(cellIndex, opponent) {
  // اختبار إذا كانت هذه الحركة تمنع فوز الخصم
  return isWinningMove(cellIndex, opponent);
}

// ================== دالة اختيار خلية ذكية للـ AI ==================
function selectAICell(emptyCells, aiLevel) {
  if (emptyCells.length === 0) return -1;

  // ***** التعديل: AI يختار خلية ذكية بناءً على استراتيجية *****

  // إذا كان المستوى عالياً، يحاول منع الفوز أو تحقيق فوز
  if (aiLevel >= 5) {
    // محاولة تحقيق فوز
    for (let i = 0; i < emptyCells.length; i++) {
      const cell = emptyCells[i];
      // التحقق إذا كانت هذه الخلية تكمل صفاً أو عموداً أو قطراً
      if (isWinningMove(cell, "ai")) {
        console.log(`🎯 AI يجد حركة فوز في الخلية ${cell}`);
        return cell;
      }
    }

    // محاولة منع فوز الخصم
    for (let i = 0; i < emptyCells.length; i++) {
      const cell = emptyCells[i];
      if (isBlockingMove(cell, "human")) {
        console.log(`🛡️ AI يحاول منع فوز الخصم في الخلية ${cell}`);
        return cell;
      }
    }
  }

  // اختيار خلية استراتيجية (المركز ثم الزوايا ثم الأطراف)
  const center = 4;
  if (emptyCells.includes(center)) {
    console.log(`🎯 AI يختار المركز (الخلية ${center})`);
    return center;
  }

  const corners = [0, 2, 6, 8];
  const availableCorners = corners.filter((corner) =>
    emptyCells.includes(corner),
  );
  if (availableCorners.length > 0) {
    const chosenCorner =
      availableCorners[Math.floor(Math.random() * availableCorners.length)];
    console.log(`🎯 AI يختار زاوية (الخلية ${chosenCorner})`);
    return chosenCorner;
  }

  // اختيار عشوائي من الخلايا المتبقية
  const chosen = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  console.log(`🎯 AI يختار عشوائياً الخلية ${chosen}`);
  return chosen;
}

// ================== دالة حركة AI (مصححة) ==================
function makeAIMove() {
  console.log("🤖 AI يحاول التحرك...");

  // التحقق إذا كان هناك فوز محتمل قيد المعالجة
  if (gameData.potentialWin) {
    console.log("⛔ AI لا يمكنه التحرك الآن، هناك فوز محتمل قيد المعالجة");
    gameData.aiTurnStarted = false;
    return;
  }

  // ***** التعديل: تحقق أكثر مرونة *****
  if (gameData.aiPlacedThisRound || gameData.gameOver) {
    console.log(
      "⛔ AI لا يمكنه التحرك الآن - تم وضع كلمة بالفعل أو اللعبة انتهت",
    );
    gameData.aiTurnStarted = false;
    return;
  }

  const empty = gameData.board
    .map((v, i) => (v === null ? i : null))
    .filter((v) => v !== null);

  if (empty.length === 0) {
    // لا توجد خلايا فارغة
    console.log("❌ لا توجد خلايا فارغة لـ AI");
    gameData.aiTurnStarted = false;

    if (elements.aiText) {
      elements.aiText.textContent = "❌ لا توجد خلايا فارغة!";
      elements.aiText.style.color = "var(--danger)";
    }

    // التحقق من الفوز أو التعادل
    if (checkWin()) return;
    if (checkDraw()) return;

    return;
  }

  const availableWords = getAvailableWords();
  if (availableWords.length === 0) {
    console.log("❌ لا توجد كلمات متاحة لـ AI");
    gameData.aiTurnStarted = false;

    // إظهار رسالة في لوحة AI
    if (elements.aiText) {
      elements.aiText.textContent = "❌ لا توجد كلمات متاحة!";
      elements.aiText.style.color = "var(--danger)";
    }

    // الانتقال للخطوة التالية
    setTimeout(() => {
      endGameDueToNoWords();
    }, 1500);
    return;
  }

  // ***** التعديل: اختيار كلمة ذكي بناءً على المستوى *****
  const aiLevel = gameData.levelSystem.ai.level;
  const word = selectAIWord(availableWords, aiLevel);

  console.log(`🤖 AI (المستوى ${aiLevel}) اختار الكلمة: "${word}"`);

  setTimeout(() => {
    // ***** التعديل: تأكيد أن AI لم يضع كلمة بعد *****
    if (gameData.aiPlacedThisRound) {
      console.log("⛔ AI وضع كلمة بالفعل خلال التأخير!");
      gameData.aiTurnStarted = false;
      return;
    }

    gameData.aiWord = word;

    // تحديث عرض كلمة AI بتحسينات بصرية
    if (elements.aiStartWord) {
      safeUpdateText(elements.aiStartWord, word);
      elements.aiStartWord.style.color = getDifficultyColor(
        gameData.wordDatabase[word]?.difficulty || "medium",
      );
      elements.aiStartWord.style.opacity = "0";
      elements.aiStartWord.style.transform = "scale(0.8)";

      setTimeout(() => {
        elements.aiStartWord.style.transition =
          "all 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55)";
        elements.aiStartWord.style.opacity = "1";
        elements.aiStartWord.style.transform = "scale(1.05)";

        setTimeout(() => {
          elements.aiStartWord.style.transform = "scale(1)";
        }, 200);
      }, 100);
    }

    if (elements.aiText) {
      elements.aiText.innerHTML = `
        <div style="animation: fadeIn 0.5s ease;">
          <p style="color: var(--ai); font-weight: bold; margin-bottom: 5px;">
            🤖 اخترت كلمة: <span style="color: ${getDifficultyColor(
              gameData.wordDatabase[word]?.difficulty || "medium",
            )}">"${word}"</span>
          </p>
          <p style="color: var(--muted); font-size: 0.9em;">
            ${getDifficultyIcon(gameData.wordDatabase[word]?.difficulty || "medium")} 
            ${gameData.wordDatabase[word]?.difficulty || "متوسط"} - المستوى: ${gameData.wordDatabase[word]?.level || 1}
          </p>
        </div>
      `;
    }

    // إبراز الكلمة المختارة في قائمة AI
    highlightAIChosenWord(word);

    setTimeout(() => {
      if (gameData.aiPlacedThisRound) {
        console.log("⛔ AI وضع كلمة بالفعل خلال التأخير الثاني!");
        gameData.aiTurnStarted = false;
        return;
      }

      // اختيار خلية ذكية
      let index = selectAICell(empty, aiLevel);

      // التأكد مرة أخرى أن الخلية فارغة
      if (gameData.board[index] !== null) {
        console.log(`⚠️ الخلية ${index} أصبحت محجوزة، البحث عن خلية أخرى`);
        const newEmpty = empty.filter((i) => gameData.board[i] === null);
        if (newEmpty.length === 0) {
          console.log("❌ جميع الخلايا أصبحت محجوزة!");
          gameData.aiTurnStarted = false;

          if (elements.aiText) {
            elements.aiText.textContent = "❌ جميع الخلايا أصبحت محجوزة!";
            elements.aiText.style.color = "var(--danger)";
          }
          return;
        }
        index = newEmpty[Math.floor(Math.random() * newEmpty.length)];
      }

      console.log(`🤖 AI سيضع "${word}" في الخلية ${index}`);

      // ***** التعديل: إضافة timestamp للكلمة *****
      const timestamp = Date.now();

      gameData.board[index] = {
        player: "ai",
        word: word,
        timestamp: timestamp,
        round: gameData.currentRound,
      };

      gameData.placedWords.push(word);
      gameData.aiPlacedThisRound = true;
      gameData.aiTurnStarted = false;

      const cell = elements.boardCells[index];
      if (!cell) {
        console.error(`❌ الخلية ${index} غير موجودة!`);
        gameData.aiTurnStarted = false;
        return;
      }

      // ================== تحسينات بصرية لوضع كلمة AI ==================

      // 1. تحضير الخلية للتأثيرات
      cell.style.transition = "none";
      cell.style.opacity = "0.5";
      cell.style.transform = "scale(0.8)";
      cell.style.backgroundColor = "rgba(220, 38, 38, 0.1)";
      cell.style.boxShadow = "inset 0 0 20px rgba(220, 38, 38, 0.3)";

      // 2. عرض مؤقت للكلمة (شفافة)
      const tempWord = document.createElement("div");
      tempWord.className = "word-temp-ai";
      tempWord.textContent = word;
      tempWord.style.cssText = `
        font-size: 1.2em;
        font-weight: bold;
        color: rgba(220, 38, 38, 0.6);
        text-shadow: 0 2px 4px rgba(0,0,0,0.2);
        transform: scale(0.7);
        opacity: 0.6;
        filter: blur(2px);
        transition: all 0.5s ease;
      `;
      cell.innerHTML = "";
      cell.appendChild(tempWord);

      // 3. تشغيل صوت الإعداد
      SoundManager.play("wordSelect", {
        volume: 0.4,
        pitch: 0.8,
      });

      // 4. تسلسل التأثيرات
      setTimeout(() => {
        // أ. تأثير تحضير الخلية
        cell.style.transition =
          "all 0.6s cubic-bezier(0.68, -0.55, 0.265, 2.55)";
        cell.style.opacity = "1";
        cell.style.transform = "scale(1.05)";
        cell.style.backgroundColor = "rgba(220, 38, 38, 0.2)";
        tempWord.style.transform = "scale(1)";
        tempWord.style.opacity = "0.8";
        tempWord.style.filter = "blur(0)";

        // ب. إضاءة الخلية
        cell.style.boxShadow = `
          0 0 30px rgba(220, 38, 38, 0.5),
          inset 0 0 15px rgba(220, 38, 38, 0.3)
        `;
      }, 300);

      setTimeout(() => {
        // 5. تثبيت الكلمة النهائية
        completeAIWordPlacement(index, word, cell);
      }, 1200);
    }, 1500);
  }, 2000);
}

function completeAIWordPlacement(index, word, cell) {
  console.log(`🎉 AI أتم وضع الكلمة "${word}" في الخلية ${index}`);

  // 1. تعيين الفئة الأساسية فقط
  safeAddClass(cell, "ai-cell");

  // 2. إزالة الكلمة المؤقتة وإضافة الكلمة النهائية (بدون رسائل)
  cell.innerHTML = `
    <span class="word-in-cell">${word}</span>
    <div class="ai-word-effects"></div>
  `;

  // 3. إضافة مؤشر الصعوبة فقط
  const wordData = gameData.wordDatabase[word];
  if (wordData) {
    const difficultyIndicator = document.createElement("div");
    difficultyIndicator.className = `cell-difficulty difficulty-${wordData.difficulty}`;
    difficultyIndicator.textContent = getDifficultyIcon(wordData.difficulty);
    difficultyIndicator.title = `${wordData.difficulty} | المستوى ${wordData.level}`;
    difficultyIndicator.style.cssText = `
      position: absolute;
      top: 5px;
      right: 5px;
      font-size: 12px;
      padding: 3px 6px;
      border-radius: 12px;
      background: rgba(0, 0, 0, 0.4);
      color: white;
      backdrop-filter: blur(4px);
      transform: scale(0.9);
      opacity: 0;
      transition: all 0.5s ease 0.3s;
    `;
    cell.appendChild(difficultyIndicator);
  }

  // 4. تشغيل صوت وضع الكلمة النهائي
  SoundManager.play("place", {
    volume: 0.45,
    pitch: 0.85,
  });

  // 5. تأثيرات الظهور النهائية (بدون رسائل)
  cell.style.transition = "all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)";
  cell.style.opacity = "1";
  cell.style.transform = "scale(1.08) rotate(0deg)";

  // تأثير إضاءة قوية
  cell.style.boxShadow = `
    0 0 50px var(--ai),
    0 20px 60px rgba(220, 38, 38, 0.4),
    inset 0 2px 0 rgba(255, 255, 255, 0.3)
  `;

  // 6. إضافة جسيمات AI محسنة
  createEnhancedAIParticles(cell);

  // 7. ظهور مؤشر الصعوبة فقط
  setTimeout(() => {
    const indicator = cell.querySelector(".cell-difficulty");
    if (indicator) {
      indicator.style.opacity = "1";
      indicator.style.transform = "scale(1)";
    }
  }, 500);

  // 8. العودة إلى الحالة الطبيعية مع تأثير رنين
  setTimeout(() => {
    cell.style.transform = "scale(1.03)";
    cell.style.boxShadow = `
      0 0 35px rgba(220, 38, 38, 0.6),
      0 12px 40px rgba(220, 38, 38, 0.25),
      inset 0 1px 0 rgba(255, 255, 255, 0.4)
    `;

    cell.style.animation = "aiCellGlow 3s infinite alternate";
  }, 800);

  setTimeout(() => {
    cell.style.transform = "scale(1)";
  }, 1500);

  // 9. تحديث الرسائل (إزالة الرسائل الزائدة)
  // لا نعرض أي رسائل في اللوحات

  // 10. تحديث مؤشرات الخلايا
  updateBoardCellIndicators();

  // 11. التحقق من الفوز أو التعادل
  if (checkWin()) return;
  if (checkDraw()) return;

  // 12. التحقق إذا وضع كلاهما كلمتيهما
  checkIfBothWordsPlaced();
}

function createEnhancedAIParticles(cell) {
  const particlesContainer = document.createElement("div");
  particlesContainer.style.cssText = `
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 5;
    overflow: hidden;
    border-radius: inherit;
  `;

  // ألوان متنوعة لجسيمات AI
  const aiColors = [
    "#ef4444", // أحمر فاتح
    "#dc2626", // أحمر AI الأساسي
    "#b91c1c", // أحمر داكن
    "#fca5a5", // أحمر وردي
    "#f87171", // أحمر برتقالي
  ];

  // إنشاء 12 جسيماً بتأثيرات متنوعة
  for (let i = 0; i < 12; i++) {
    const particle = document.createElement("div");
    const color = aiColors[i % aiColors.length];
    const size = 4 + Math.random() * 6;

    particle.style.cssText = `
      position: absolute;
      width: ${size}px;
      height: ${size}px;
      background: ${color};
      border-radius: ${size > 6 ? "50%" : "2px"};
      opacity: 0;
      filter: blur(${Math.random() > 0.5 ? "1px" : "0"});
      box-shadow: 0 0 ${size}px ${color};
    `;

    // وضع عشوائي حول محيط الخلية
    const angle = Math.random() * Math.PI * 2;
    const distance = 35 + Math.random() * 20;
    const startX = 50 + Math.cos(angle) * distance;
    const startY = 50 + Math.sin(angle) * distance;

    particle.style.left = `${startX}%`;
    particle.style.top = `${startY}%`;
    particle.style.transform = `translate(-50%, -50%) rotate(${Math.random() * 360}deg)`;

    particlesContainer.appendChild(particle);

    // تسلسل حركة الجسيمات
    setTimeout(() => {
      // الظهور
      particle.style.transition = `
        opacity 0.2s ease,
        transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) ${i * 0.05}s
      `;
      particle.style.opacity = "0.9";

      // الحركة إلى المركز مع دوران
      particle.style.transform = `
        translate(-50%, -50%) 
        translate(${(Math.random() - 0.5) * 10}px, ${(Math.random() - 0.5) * 10}px)
        rotate(${Math.random() * 720}deg)
        scale(${0.1 + Math.random() * 0.2})
      `;

      // الاختفاء
      setTimeout(
        () => {
          particle.style.opacity = "0";
          particle.style.transform = `
          translate(-50%, -50%) 
          translate(${(Math.random() - 0.5) * 40}px, ${(Math.random() - 0.5) * 40}px)
          scale(0.01)
        `;
        },
        400 + Math.random() * 200,
      );
    }, i * 30);
  }

  cell.appendChild(particlesContainer);

  // إزالة الحاوية بعد الانتهاء
  setTimeout(() => {
    if (particlesContainer.parentNode === cell) {
      cell.removeChild(particlesContainer);
    }
  }, 1000);
}

function highlightAIChosenWord(word) {
  if (!elements.aiWordGrid) return;

  const wordItems = elements.aiWordGrid.querySelectorAll(".word-item");
  const wordData = gameData.wordDatabase[word];
  const difficultyColor = getDifficultyColor(wordData?.difficulty || "medium");

  wordItems.forEach((item) => {
    item.style.transition = "all 0.4s ease";
    item.style.opacity = "0.4";
    item.style.transform = "scale(0.92)";
    item.style.backgroundColor = "var(--status-normal)";
    item.style.filter = "blur(1px)";

    if (
      item.textContent.includes(word) ||
      item.querySelector(".word-main")?.textContent === word
    ) {
      item.classList.add("selected");
      item.style.backgroundColor = difficultyColor;
      item.style.color = "white";
      item.style.opacity = "1";
      item.style.transform = "scale(1.05)";
      item.style.filter = "none";
      item.style.boxShadow = `
        0 15px 35px ${difficultyColor}40,
        0 8px 20px ${difficultyColor}20,
        inset 0 1px 0 rgba(255, 255, 255, 0.3)
      `;
      item.style.zIndex = "10";

      // إضافة أيقونة التأكيد
      const existingCheck = item.querySelector(".ai-selection-check");
      if (!existingCheck) {
        const checkMark = document.createElement("span");
        checkMark.className = "ai-selection-check";
        checkMark.textContent = "✓";
        checkMark.style.cssText = `
          position: absolute;
          top: 5px;
          left: 5px;
          background: white;
          color: ${difficultyColor};
          width: 20px;
          height: 20px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: bold;
          opacity: 0;
          transform: scale(0);
        `;
        item.style.position = "relative";
        item.appendChild(checkMark);

        // ظهور أيقونة التأكيد
        setTimeout(() => {
          checkMark.style.transition = "all 0.3s ease 0.2s";
          checkMark.style.opacity = "1";
          checkMark.style.transform = "scale(1)";
        }, 100);
      }
    }
  });
}

// دورة التحديات، عرض الخيارات، والتحقق من الإجابات
// ================== Challenge Phase ==================
function startChallengePhase() {
  gameData.challengePhase = true;
  gameData.currentChallengeRound = 1; // إعادة تعيين جولة التحدي
  clearPanels();

  if (elements.humanText) {
    elements.humanText.textContent = "⚡ مرحلة التحديات ";
    elements.humanText.style.color = "var(--ai)";
    elements.humanText.style.fontSize = "1.2em";
  }

  if (elements.aiText) {
    elements.aiText.textContent = "⚡ مرحلة التحديات ";
    elements.aiText.style.color = "var(--ai)";
    elements.aiText.style.fontSize = "1.2em";
  }

  setTimeout(() => {
    try {
      if (typeof startAIChallengeToHuman === "function") {
        startAIChallengeToHuman();
      } else {
        console.error("❌ دالة startAIChallengeToHuman غير معرّفة");
        gameData.challengePhase = true;
        if (elements.humanText) {
          elements.humanText.textContent = "بدء مرحلة التحديات";
        }
      }
    } catch (error) {
      console.error("❌ خطأ في startAIChallengeToHuman:", error);
    }
  }, 1500);
}

// ================== تحديث دالة startAIChallengeToHuman ==================
function startAIChallengeToHuman() {
  cleanupAllCircularTimers();
  const type = randomChallenge();
  const word = gameData.humanWord;
  const wordData = gameData.wordDatabase[word];

  gameData.currentChallengeType = type;
  gameData.currentChallengeWord = word;

  // رسالة مختصرة
  if (elements.humanText) {
    elements.humanText.textContent = "";
    elements.humanText.style.color = "var(--primary)";
    elements.humanText.style.fontSize = "1em";
  }

  setTimeout(() => {
    let correct = "";
    let wrong = [];

    // التحقق من وجود بيانات ابتكار نشط لهذه الكلمة
    const activeCustomRaw = localStorage.getItem('active_linguist_custom');
    let customWordData = null;
    if (activeCustomRaw) {
      try {
        const customData = JSON.parse(activeCustomRaw);
        customWordData = customData.words.find(w => w.word === word);
      } catch (e) {}
    }

    if (customWordData) {
      if (type === "مضاد") correct = customWordData.opposite || wordData.antonym;
      if (type === "مفرد") correct = customWordData.singular || wordData.singular;
      if (type === "جمع") correct = customWordData.plural || wordData.plural;
      if (type === "معنى") correct = customWordData.meaning || wordData.meaning;
      
      if (customWordData.distractors && customWordData.distractors.length > 0) {
        wrong = [...customWordData.distractors];
      }
    } else {
      if (type === "مضاد") correct = wordData.antonym;
      if (type === "مفرد") correct = wordData.singular;
      if (type === "جمع") correct = wordData.plural;
      if (type === "معنى") correct = wordData.meaning;
    }

    if (wrong.length < 3) {
      const additionalWrong = getRandomMeanings(3 - wrong.length, word, "human");
      wrong = [...wrong, ...additionalWrong];
    }

    const options = shuffleArray([correct, ...wrong]);
    gameData.currentChallengeAnswer = correct;
    gameData.currentChallengeOptions = options;

    // استخدام المؤقت الدائري المحسن
    showEnhancedChallengeOptions(options, word, type);
  }, 1500);
}

// ================== تنظيف المؤقت الدائري (المحدثة) ==================
// ================== تنظيف المؤقت الدائري (المحدثة) ==================
function cleanupCircularTimer() {
  if (gameData.circularTimerInterval) {
    clearInterval(gameData.circularTimerInterval);
    gameData.circularTimerInterval = null;
  }

  // تنظيف المؤقت المحسن
  if (gameData.enhancedTimerInterval) {
    clearInterval(gameData.enhancedTimerInterval);
    gameData.enhancedTimerInterval = null;
  }

  // إزالة أي إشعارات
  const notification = document.getElementById("challenge-notification");
  if (notification) {
    notification.remove();
  }

  // إزالة أي تأثيرات اهتزاز
  const vibratingElements = document.querySelectorAll(
    ".timer-vibration, .circular-timer-enhanced.critical",
  );
  vibratingElements.forEach((el) => {
    el.classList.remove("timer-vibration", "critical");
    el.style.animation = "";
  });

  // إزالة تأثيرات التوهج
  const glowingElements = document.querySelectorAll(".timer-glow");
  glowingElements.forEach((el) => {
    el.classList.remove("timer-glow");
  });

  // إعادة تعيين المؤقت النصي
  const timeLeftText = document.getElementById("time-left");
  if (timeLeftText) {
    timeLeftText.style.animation = "none";
  }
}

function showHumanChallengeOptions(options) {
  if (!elements.humanWordGrid) return;

  elements.humanWordGrid.innerHTML = "";
  setupGridLayout(elements.humanWordGrid, "1fr", "300px");

  options.forEach((opt, index) => {
    setTimeout(() => {
      const div = createChallengeOption(opt, true);
      div.onclick = function () {
        try {
          if (typeof checkHumanChallengeAnswer === "function") {
            checkHumanChallengeAnswer(opt, this);
          } else {
            console.error("❌ دالة checkHumanChallengeAnswer غير معرّفة");
            // بديل مؤقت
            alert(`اخترت: ${opt}`);
          }
        } catch (error) {
          console.error("❌ خطأ في checkHumanChallengeAnswer:", error);
        }
      };
      elements.humanWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "1";
        div.style.transform = "translateX(0)";
      }, 200);
    }, index * 500);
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
  div.style.backgroundColor = clickable
    ? "var(--status-normal)"
    : "var(--status-normal)";
  div.style.transition = "all 0.3s ease";

  return div;
}

function showAIAvailableOptions(options, target) {
  if (!elements.aiWordGrid) return;

  elements.aiWordGrid.innerHTML = "";
  setupGridLayout(elements.aiWordGrid, "1fr", "300px");

  if (target === "human" && elements.aiText) {
    elements.aiText.textContent += ` - ${options.length} خيار متاح`;
  }

  options.forEach((opt, index) => {
    setTimeout(() => {
      const div = createChallengeOption(opt, false);
      div.style.opacity = "0.7";
      div.style.backgroundColor = "var(--status-normal)";
      elements.aiWordGrid.appendChild(div);

      setTimeout(() => {
        div.style.transition = "all 0.3s ease";
        div.style.opacity = "0.7";
        div.style.transform = "translateX(0)";
      }, 200);
    }, index * 150);
  });
}

// ================== دالة مساعدة للعثور على آخر كلمة للاعب ==================
function findLastHumanWord() {
  for (let i = gameData.board.length - 1; i >= 0; i--) {
    if (gameData.board[i] && gameData.board[i].player === "human") {
      return {
        index: i,
        word: gameData.board[i].word,
        data: gameData.board[i],
      };
    }
  }
  return null;
}

// ================== دالة إزالة آخر كلمة وضعها اللاعب (مصححة) ==================
function removeLastHumanWord() {
  console.log("🔍 البحث عن آخر كلمة وضعها اللاعب...");

  // البحث عن آخر كلمة بواسطة timestamp
  let lastWordIndex = -1;
  let lastWord = "";
  let latestTimestamp = 0;

  // البحث في board عن آخر كلمة للاعب
  gameData.board.forEach((cell, index) => {
    if (cell && cell.player === "human" && cell.timestamp) {
      if (cell.timestamp > latestTimestamp) {
        latestTimestamp = cell.timestamp;
        lastWordIndex = index;
        lastWord = cell.word;
      }
    }
  });

  // إذا لم نجد timestamp، نبحث عن آخر كلمة في الـ board
  if (lastWordIndex === -1) {
    for (let i = gameData.board.length - 1; i >= 0; i--) {
      if (gameData.board[i] && gameData.board[i].player === "human") {
        lastWordIndex = i;
        lastWord = gameData.board[i].word;
        console.log(`🔍 وجدت كلمة في الخلية ${i}: "${gameData.board[i].word}"`);
        break;
      }
    }
  }

  if (lastWordIndex !== -1 && lastWord) {
    console.log(
      `🗑️ إزالة آخر كلمة للاعب: "${lastWord}" من الخلية ${lastWordIndex}`,
    );

    // إزالة الكلمة من board
    gameData.board[lastWordIndex] = null;

    // إزالة الكلمة من placedWords
    const wordIndexInPlaced = gameData.placedWords.indexOf(lastWord);
    if (wordIndexInPlaced !== -1) {
      gameData.placedWords.splice(wordIndexInPlaced, 1);
    }

    // تحديث الخلية في الواجهة
    const cell = elements.boardCells[lastWordIndex];
    if (cell) {
      // تأثيرات بصرية لإزالة الكلمة
      cell.style.transition = "all 0.5s ease";
      cell.style.backgroundColor = "var(--danger-soft)";
      cell.style.boxShadow = "inset 0 0 10px rgba(220, 38, 38, 0.3)";

      setTimeout(() => {
        cell.className = "board-cell";
        cell.innerHTML = "";
        cell.style.backgroundColor = "";
        cell.style.boxShadow = "";
      }, 500);
    }

    // تحديث مؤشرات الخلايا
    updateBoardCellIndicators();

    // ***** التعديل: تحديث حالة وضع الكلمات *****
    gameData.humanPlacedThisRound = false;
    gameData.bothWordsPlaced =
      gameData.humanPlacedThisRound && gameData.aiPlacedThisRound;

    return true;
  } else {
    console.log("❌ لم يتم العثور على أي كلمات للاعب");
    return false;
  }
}

// ================== دالة إزالة كلمة معينة ==================
function removeWordFromBoard(word, player) {
  console.log(`🗑️ محاولة إزالة الكلمة "${word}" للاعب ${player}`);

  // البحث عن الخلية التي تحتوي على الكلمة
  const cellIndex = gameData.board.findIndex(
    (cell) => cell && cell.word === word && cell.player === player,
  );

  if (cellIndex === -1) {
    console.log(`⚠️ لم يتم العثور على الكلمة "${word}" للاعب ${player}`);
    return;
  }

  if (!elements.boardCells || !elements.boardCells[cellIndex]) {
    console.error(`❌ الخلية ${cellIndex} غير موجودة!`);
    return;
  }

  const cell = elements.boardCells[cellIndex];

  console.log(`✅ وجدت الكلمة في الخلية ${cellIndex}، جاري الإزالة...`);

  // تشغيل صوت الخطأ
  SoundManager.playWrong();

  // إضافة رسالة توضيحية
  const message = document.createElement("div");
  message.className = "removal-message";
  message.textContent = "⏰ انتهى الوقت! ❌";
  message.style.position = "absolute";
  message.style.top = "50%";
  message.style.left = "50%";
  message.style.transform = "translate(-50%, -50%)";
  message.style.color = "var(--danger)";
  message.style.fontWeight = "bold";
  message.style.fontSize = "14px";
  message.style.zIndex = "10";
  message.style.opacity = "0";
  message.style.textShadow = "0 2px 4px rgba(0,0,0,0.3)";
  cell.appendChild(message);

  // تحريك الرسالة
  setTimeout(() => {
    message.style.transition = "opacity 0.3s ease, transform 0.5s ease";
    message.style.opacity = "1";
    message.style.transform = "translate(-50%, -120%)";
  }, 100);

  // تحريك اختفاء الكلمة
  setTimeout(() => {
    // تحريك اختفاء الكلمة
    const wordSpan = cell.querySelector(".word-in-cell");
    if (wordSpan) {
      wordSpan.style.transition = "all 0.5s ease";
      wordSpan.style.transform = "scale(0.5) rotate(180deg)";
      wordSpan.style.opacity = "0";
      wordSpan.style.color = "var(--danger)";
    }

    // تحريك اختفاء الخلية
    cell.style.transition = "all 0.5s ease";
    cell.style.backgroundColor = "var(--danger-soft)";
    cell.style.boxShadow = "inset 0 0 15px rgba(220, 38, 38, 0.4)";
  }, 500);

  setTimeout(() => {
    // إزالة الكلمة من board
    gameData.board[cellIndex] = null;

    // إزالة الكلمة من placedWords
    const wordIndex = gameData.placedWords.indexOf(word);
    if (wordIndex !== -1) {
      gameData.placedWords.splice(wordIndex, 1);
    }

    // إعادة تعيين الخلية
    cell.className = "board-cell";
    cell.innerHTML = "";
    cell.style.backgroundColor = "";
    cell.style.boxShadow = "";
    cell.style.transform = "scale(0.8)";
    cell.style.opacity = "0.5";

    // إعادة ظهور الخلية تدريجياً
    setTimeout(() => {
      cell.style.transition = "all 0.3s ease";
      cell.style.transform = "scale(1)";
      cell.style.opacity = "1";
    }, 300);

    // إزالة الرسالة
    message.remove();

    // تحديث مؤشرات الخلايا
    updateBoardCellIndicators();

    // إضافة رسالة في اللوحة
    if (player === "human" && elements.humanText) {
      elements.humanText.textContent += `\n "اختفت ${word}" !`;
    } else if (elements.aiText) {
      elements.aiText.textContent += `\nكلمة "${word}" ختفت!`;
    }

    console.log(`✅ تم إزالة الكلمة "${word}" بنجاح`);
  }, 1000);
}

// ================== تحديث دالة removeWinWordFromBoard للتناسق ==================
function removeWinWordFromBoard() {
  const index = gameData.potentialLastWordIndex;
  const player = gameData.potentialWinPlayer;
  const word = gameData.potentialWinWord;

  console.log(
    `🗑️ إزالة كلمة الفوز "${word}" من الخلية ${index} للاعب ${player}`,
  );

  // إزالة الكلمة من board
  gameData.board[index] = null;

  // إزالة الكلمة من placedWords
  const wordIndex = gameData.placedWords.indexOf(word);
  if (wordIndex !== -1) {
    gameData.placedWords.splice(wordIndex, 1);
  }

  // تحديث الخلية في الواجهة
  const cell = elements.boardCells[index];
  if (cell) {
    cell.className = "board-cell";
    cell.innerHTML = "";
    cell.style.animation = "";
    cell.style.boxShadow = "";

    // تأثيرات بصرية لإزالة الكلمة
    cell.style.transition = "all 0.5s ease";
    cell.style.backgroundColor = "var(--danger-soft)";

    setTimeout(() => {
      // إغلاق الخلية لمدة 15 ثانية مع عرض علامة حظر ومؤقت
      lockCellWithBlockedTimer(index);
      cell.style.backgroundColor = "";
    }, 1000);
  }

  // إزالة التحديد من الخلايا الأخرى
  if (gameData.potentialWinCells) {
    gameData.potentialWinCells.forEach((cellIndex) => {
      if (cellIndex !== index) {
        const otherCell = elements.boardCells[cellIndex];
        if (otherCell) {
          otherCell.style.animation = "";
          otherCell.style.boxShadow = "";
        }
      }
    });
  }

  // تحديث حالة وضع الكلمات
  if (player === "human") {
    gameData.humanPlacedThisRound = false;
  } else {
    gameData.aiPlacedThisRound = false;
  }

  gameData.bothWordsPlaced =
    gameData.humanPlacedThisRound && gameData.aiPlacedThisRound;

  // تحديث مؤشرات الخلايا
  updateBoardCellIndicators();
}

// ================== دالة إغلاق الخلية مع مؤقت محظور محسّن ==================
function lockCellWithBlockedTimer(cellIndex) {
  console.log(`🔒 إغلاق الخلية ${cellIndex} لمدة 15 ثانية`);

  const cell = elements.boardCells[cellIndex];
  if (!cell) return;

  // تخزين حالة الخلية المغلقة
  if (!gameData.lockedCells) {
    gameData.lockedCells = {};
  }
  gameData.lockedCells[cellIndex] = {
    locked: true,
    unlockedAt: Date.now() + 15000, // 15 ثانية من الآن
  };

  // تطبيق أسلوب الخلية المغلقة محسّن
  cell.style.position = "relative";
  cell.style.pointerEvents = "none";
  cell.style.transition = "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)";
  cell.style.backgroundColor = "rgba(220, 38, 38, 0.15)";
  cell.style.backdropFilter = "blur(2px)";
  cell.style.boxShadow = `
    inset 0 0 20px rgba(220, 38, 38, 0.3),
    0 5px 20px rgba(220, 38, 38, 0.2),
    0 0 40px rgba(220, 38, 38, 0.1)
  `;
  cell.style.borderColor = "rgba(220, 38, 38, 0.4)";
  cell.style.borderWidth = "2px";

  // إنشاء حاوية المؤقت الدائري والعلامة - محسّنة
  const lockedOverlay = document.createElement("div");
  lockedOverlay.className = "locked-cell-overlay";
  lockedOverlay.style.cssText = `
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, rgba(220, 38, 38, 0.25) 0%, rgba(220, 38, 38, 0.05) 100%);
    border-radius: 8px;
    gap: 8px;
    backdrop-filter: blur(1px);
    animation: lockedCellPulse 2s ease-in-out infinite;
  `;

  // إضافة علامة الحظر محسّنة
  const blockedIcon = document.createElement("div");
  blockedIcon.style.cssText = `
    font-size: 2.2em;
    font-weight: bold;
    color: var(--danger);
    text-shadow: 0 2px 8px rgba(220, 38, 38, 0.4);
    z-index: 11;
    filter: drop-shadow(0 0 4px rgba(220, 38, 38, 0.6));
    animation: blockPulse 1.2s ease-in-out infinite;
  `;
  blockedIcon.textContent = "🚫";

  // إنشاء مؤقت دائري صغير محسّن
  const timerContainer = document.createElement("div");
  timerContainer.style.cssText = `
    position: relative;
    width: 55px;
    height: 55px;
    z-index: 10;
    filter: drop-shadow(0 2px 4px rgba(220, 38, 38, 0.3));
  `;

  // SVG للمؤقت الدائري
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.style.cssText = `
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
  `;

  // خلفية الدائرة
  const circleBg = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "circle",
  );
  circleBg.setAttribute("cx", "50");
  circleBg.setAttribute("cy", "50");
  circleBg.setAttribute("r", "45");
  circleBg.style.cssText =
    "fill: none; stroke: rgba(220,38,38,0.2); stroke-width: 3; filter: blur(0.5px);";

  // دائرة التقدم
  const circleProgress = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "circle",
  );
  circleProgress.setAttribute("cx", "50");
  circleProgress.setAttribute("cy", "50");
  circleProgress.setAttribute("r", "45");
  circleProgress.style.cssText = `
    fill: none;
    stroke: url(#timerGradient);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-dasharray: 283;
    stroke-dashoffset: 0;
    transition: stroke-dashoffset 1s linear;
    filter: drop-shadow(0 1px 2px rgba(220, 38, 38, 0.4));
  `;

  // إضافة gradient للدائرة
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  const gradient = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "linearGradient",
  );
  gradient.setAttribute("id", "timerGradient");
  gradient.setAttribute("x1", "0%");
  gradient.setAttribute("y1", "0%");
  gradient.setAttribute("x2", "0%");
  gradient.setAttribute("y2", "100%");

  const stop1 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
  stop1.setAttribute("offset", "0%");
  stop1.setAttribute("stop-color", "var(--danger)");
  stop1.setAttribute("stop-opacity", "1");

  const stop2 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
  stop2.setAttribute("offset", "100%");
  stop2.setAttribute("stop-color", "var(--warning)");
  stop2.setAttribute("stop-opacity", "0.8");

  gradient.appendChild(stop1);
  gradient.appendChild(stop2);
  defs.appendChild(gradient);

  svg.appendChild(defs);
  svg.appendChild(circleBg);
  svg.appendChild(circleProgress);

  // نص المؤقت محسّن
  const timerText = document.createElement("div");
  timerText.style.cssText = `
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-size: 0.8em;
    font-weight: 900;
    color: var(--danger);
    text-shadow: 0 1px 3px rgba(220, 38, 38, 0.5);
    user-select: none;
    letter-spacing: -0.5px;
  `;
  timerText.textContent = "15";

  timerContainer.appendChild(svg);
  timerContainer.appendChild(timerText);

  lockedOverlay.appendChild(blockedIcon);
  lockedOverlay.appendChild(timerContainer);
  cell.appendChild(lockedOverlay);

  // إضافة أنيميشن CSS للنبضات
  if (!document.getElementById("locked-cell-animations")) {
    const style = document.createElement("style");
    style.id = "locked-cell-animations";
    style.textContent = `
      @keyframes lockedCellPulse {
        0%, 100% {
          opacity: 0.8;
        }
        50% {
          opacity: 1;
        }
      }
      
      @keyframes blockPulse {
        0%, 100% {
          transform: scale(1);
          opacity: 1;
        }
        50% {
          transform: scale(1.15);
          opacity: 0.8;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // بدء المؤقت الدائري
  let timeLeft = 15;
  const circumference = 283; // 2 * π * r (45)

  const lockTimer = setInterval(() => {
    timeLeft--;
    const percentage = (timeLeft / 15) * 100;
    const offset = circumference - (percentage / 100) * circumference;

    circleProgress.style.strokeDashoffset = offset;
    timerText.textContent = timeLeft;

    // تأثير لون متدرج عند الانتهاء
    if (timeLeft === 5) {
      blockedIcon.style.color = "var(--warning)";
    }

    if (timeLeft <= 0) {
      clearInterval(lockTimer);

      // تأثير الفتح
      lockedOverlay.style.animation = "none";
      lockedOverlay.style.transition = "all 0.5s cubic-bezier(0.4, 0, 0.2, 1)";
      lockedOverlay.style.opacity = "0";
      lockedOverlay.style.transform = "scale(0.8)";

      setTimeout(() => {
        // إزالة العلامة والمؤقت
        lockedOverlay.remove();

        // إعادة تفعيل الخلية بتأثير سلس
        cell.style.transition = "all 0.6s cubic-bezier(0.4, 0, 0.2, 1)";
        cell.style.pointerEvents = "auto";
        cell.style.backgroundColor = "";
        cell.style.boxShadow = "";
        cell.style.borderColor = "";
        cell.style.borderWidth = "";
        cell.style.backdropFilter = "";

        // إضافة تأثير "فتح"
        cell.style.animation = "cellUnlock 0.4s ease-out";

        // إضافة أنيميشن الفتح إذا لم تكن موجودة
        if (!document.getElementById("unlock-cell-animation")) {
          const unlockStyle = document.createElement("style");
          unlockStyle.id = "unlock-cell-animation";
          unlockStyle.textContent = `
            @keyframes cellUnlock {
              0% {
                transform: scale(0.95);
                filter: brightness(0.9);
              }
              50% {
                transform: scale(1.05);
              }
              100% {
                transform: scale(1);
                filter: brightness(1);
              }
            }
          `;
          document.head.appendChild(unlockStyle);
        }

        // إزالة من قائمة الخلايا المغلقة
        if (gameData.lockedCells) {
          delete gameData.lockedCells[cellIndex];
        }

        console.log(`✅ تم فتح الخلية ${cellIndex} بنجاح`);
      }, 500);
    }
  }, 1000);
}

function continueGameAfterFailedChallenge() {
  console.log("🔄 استئناف اللعبة بعد فشل التحدي للفوز...");

  // التحقق من حالة اللعبة
  if (gameData.gameOver) {
    console.log("⛔ اللعبة منتهية، لا يمكن الاستمرار");
    return;
  }

  // تنظيف اللوحات
  clearPanels();

  // ***** التعديل: استمرار اللعبة حيث توقفت *****
  // إذا كانت الكلمة تم إزالتها، نعود لمرحلة وضع الكلمات
  if (!gameData.humanPlacedThisRound || !gameData.aiPlacedThisRound) {
    console.log("🔄 العودة لوضع الكلمات حيث توقفنا");

    // تحديث حالة الجولة
    gameData.challengePhase = false;
    gameData.bothWordsPlaced = false;

    // إعادة إظهار اللوحات
    if (elements.humanText) {
      elements.humanText.textContent = "🔄 استمرار اللعبة... اختر كلمة جديدة";
      elements.humanText.style.color = "var(--text)";
    }

    if (elements.aiText) {
      elements.aiText.textContent = "🤖 استمرار اللعبة...";
      elements.aiText.style.color = "var(--text)";
    }

    // إعادة عرض اختيار الكلمات للاعب
    setTimeout(() => {
      showHumanWordSelection();

      // بدء دور AI بعد تأخير
      setTimeout(() => {
        startAITurnImmediately();
      }, 1500);
    }, 1000);
  } else {
    // إذا كانت الكلمات لا تزال موجودة، انتقل لمرحلة التحديات
    console.log("🎯 بدء مرحلة التحديات الطبيعية");
    gameData.challengePhase = true;

    // بدء تحديات AI إلى Human أولاً
    setTimeout(() => {
      startAIChallengeToHuman();
    }, 1500);
  }
}

function resetPotentialWinState() {
  console.log("🔄 إعادة تعيين حالة الفوز المحتمل");

  gameData.potentialWin = false;
  gameData.potentialWinPlayer = null;
  gameData.potentialWinCells = [];
  gameData.potentialWinWord = "";
  gameData.challengeForWin = false;
  gameData.potentialLastWordIndex = null;

  // إزالة التأثيرات من الخلايا
  if (elements.boardCells) {
    elements.boardCells.forEach((cell) => {
      cell.style.animation = "";
      cell.style.boxShadow = "";
      cell.style.transition = "";
    });
  }
}

// ================== إصلاح دالة التحقق من إجابة اللاعب للفوز المحتمل ==================
function checkHumanChallengeAnswer(answer, el) {
  // إيقاف جميع المؤقتات
  stopAllTimers();
  cleanupAllCircularTimers();

  // تنظيف المؤقت الدائري المحسن إذا كان نشطاً
  if (gameData.enhancedTimerInterval) {
    clearInterval(gameData.enhancedTimerInterval);
    gameData.enhancedTimerInterval = null;
  }

  // تنظيف المؤقت الدائري القديم
  cleanupCircularTimer();

  const correct = answer === gameData.currentChallengeAnswer;

  // تشغيل صوت الإجابة
  if (correct) {
    SoundManager.playCorrect();
  } else {
    SoundManager.playWrong();
  }

  // منع النقر على جميع الخيارات
  const allOptions = elements.humanWordGrid?.querySelectorAll(
    ".challenge-option, .challenge-option-card, .challenge-option-card-small",
  );
  if (allOptions) {
    allOptions.forEach((option) => {
      option.style.pointerEvents = "none";
    });
  }

  if (el) {
    el.style.transform = "scale(1.02)";

    if (correct) {
      el.classList.add("correct");
      el.style.backgroundColor = "var(--success)";
      el.style.color = "white";
      el.style.boxShadow = "0 4px 12px rgba(22, 163, 74, 0.14)";
      el.innerHTML = `${el.textContent} <span style="margin-right: 5px;">✓</span>`;

      // منح النقاط
      gameData.humanPoints += 5;
      updateCustomChallengeButton();

      // تحديث النقاط
      updatePointsDisplay();

      // إذا كان تحدي للفوز وأجاب اللاعب بشكل صحيح، يعلن فوزه
      if (gameData.challengeForWin && gameData.potentialWinPlayer === "human") {
        console.log("✅ اللاعب أجاب بشكل صحيح في تحدي الفوز - يعلن فوزه!");
        setTimeout(() => {
          gameData.challengeForWin = false;
          declareFinalWinner("human");
        }, 2000);
      } else {
        // الانتقال لتحدي اللاعب للـ AI
        setTimeout(() => {
          if (typeof startHumanChallengeToAI === "function") {
            startHumanChallengeToAI();
          }
        }, 2000);
      }
    } else {
      // إخفاء جميع الخيارات
      if (allOptions) {
        allOptions.forEach((option) => {
          option.style.opacity = "0.3";
          option.style.filter = "blur(2px)";
          option.style.transform = "scale(0.9)";
        });
      }

      // إظهار الإجابة الصحيحة فقط بعد تأخير
      setTimeout(() => {
        const correctElement = Array.from(allOptions || []).find(
          (opt) =>
            opt.textContent.replace(" ✓", "").replace(" ✗", "") ===
            gameData.currentChallengeAnswer,
        );
        if (correctElement) {
          correctElement.classList.add("correct");
          correctElement.style.backgroundColor = "var(--success)";
          correctElement.style.color = "white";
          correctElement.style.boxShadow = "0 4px 12px rgba(22,163,74,0.25)";
          correctElement.innerHTML = `${gameData.currentChallengeAnswer} ✓ (صح)`;
          correctElement.style.opacity = "1";
          correctElement.style.filter = "none";
          correctElement.style.transform = "scale(1.05)";
          correctElement.style.zIndex = "10";
        }
      }, 500);

      // إذا كان تحدي للفوز وأخطأ اللاعب، تختفي الكلمة الأخيرة فقط
      if (gameData.challengeForWin && gameData.potentialWinPlayer === "human") {
        console.log(
          "🔄 اللاعب أخطأ في تحدي الفوز - إزالة الكلمة الأخيرة فقط واستمرار اللعبة",
        );
        setTimeout(() => {
          removeWinWordFromBoard();
          resetPotentialWinState();
          continueGameAfterFailedChallenge();
        }, 1500);
      } else {
        // إذا كانت الكلمة هي موضوع التحدي، إزالتها
        if (gameData.currentChallengeWord === gameData.humanWord) {
          removeWordFromBoard(gameData.humanWord, "human");
        }

        // الانتقال لتحدي اللاعب للـ AI
        setTimeout(() => {
          if (typeof startHumanChallengeToAI === "function") {
            startHumanChallengeToAI();
          }
        }, 2500);
      }
    }
  }
}

// ================== دالة إزالة كلمة محددة للاعب ==================
function removeSpecificHumanWord(targetWord, onlyLastOccurrence = true) {
  console.log(`🔍 البحث عن كلمة "${targetWord}" لإزالتها...`);

  let wordToRemove = null;
  let cellIndexToRemove = -1;

  if (onlyLastOccurrence) {
    // البحث عن آخر ظهور للكلمة
    if (gameData.humanMovesHistory && gameData.humanMovesHistory.length > 0) {
      // البحث في سجل الحركات عن الكلمة المحددة
      const movesWithWord = gameData.humanMovesHistory.filter(
        (move) => move.word === targetWord,
      );

      if (movesWithWord.length > 0) {
        // أخذ آخر حركة لهذه الكلمة
        const lastMoveWithWord = movesWithWord.reduce(
          (latest, current) => {
            return current.timestamp > latest.timestamp ? current : latest;
          },
          { timestamp: 0 },
        );

        wordToRemove = lastMoveWithWord.word;
        cellIndexToRemove = lastMoveWithWord.cellIndex;

        console.log(
          `✅ وجدت آخر ظهور لكلمة "${targetWord}" في الخلية ${cellIndexToRemove}`,
        );
      }
    }
  }

  // إذا لم نجد في سجل الحركات، نبحث في الـ board
  if (!wordToRemove) {
    // البحث عن آخر ظهور للكلمة في الـ board
    let latestTimestamp = 0;

    gameData.board.forEach((cell, index) => {
      if (cell && cell.player === "human" && cell.word === targetWord) {
        const cellTimestamp = cell.timestamp || 0;
        if (cellTimestamp >= latestTimestamp) {
          latestTimestamp = cellTimestamp;
          wordToRemove = cell.word;
          cellIndexToRemove = index;
        }
      }
    });
  }

  if (wordToRemove && cellIndexToRemove !== -1) {
    console.log(
      `🗑️ إزالة كلمة "${wordToRemove}" من الخلية ${cellIndexToRemove}`,
    );

    // إزالة الكلمة من board
    gameData.board[cellIndexToRemove] = null;

    // إزالة الكلمة من placedWords
    const wordIndexInPlaced = gameData.placedWords.indexOf(wordToRemove);
    if (wordIndexInPlaced !== -1) {
      gameData.placedWords.splice(wordIndexInPlaced, 1);
    }

    // تحديث الخلية
    const cell = elements.boardCells[cellIndexToRemove];
    if (cell) {
      cell.className = "board-cell";
      cell.innerHTML = "";
    }

    // تحديث سجل الحركات
    if (gameData.humanMovesHistory) {
      gameData.humanMovesHistory = gameData.humanMovesHistory.filter(
        (move) =>
          !(move.cellIndex === cellIndexToRemove && move.word === wordToRemove),
      );
    }

    return true;
  }

  return false;
}

// ***** التعديل: استبدال هذه الدالة بـ endRound مباشرة *****
function continueGameNormally() {
  console.log("🔄 استئناف اللعبة بشكل طبيعي...");

  // التحقق إذا كانت اللعبة لا تزال جارية
  if (gameData.gameOver) return;

  // ***** التعديل: إنهاء الجولة الحالية وبدء جولة جديدة *****
  endRound();
}

function highlightCorrectAnswerInAIPanel() {
  if (!elements.aiWordGrid) return;

  const aiOptions = elements.aiWordGrid.querySelectorAll(".challenge-option");
  aiOptions.forEach((opt) => {
    if (opt.textContent === gameData.currentChallengeAnswer) {
      opt.classList.add("correct");
      opt.style.backgroundColor = "var(--success)";
      opt.style.color = "white";
      opt.style.boxShadow = "0 4px 12px rgba(22, 163, 74, 0.14)";
    }
  });
}

// ================== إصلاح دالة بدء تحدي اللاعب للـ AI مع تنظيف المؤقتات ==================
function startHumanChallengeToAI() {
  console.log("🎯 اللاعب يوجه تحدياً للـ AI");

  // 🔥 تنظيف جميع المؤقتات أولاً
  cleanupAllCircularTimers();
  stopAllTimers();

  // التحقق من أن AI لديه كلمة للتحدي عليها
  if (!gameData.aiWord || gameData.aiWord.trim() === "") {
    const aiCells = gameData.board.filter(
      (cell) => cell && cell.player === "ai",
    );
    if (aiCells.length > 0) {
      gameData.aiWord = aiCells[0].word;
    } else {
      endGameDueToNoWords();
      return;
    }
  }

  clearPanels();

  // تنظيف التأثيرات السابقة من الخيارات
  if (elements.humanWordGrid) {
    const oldOptions = elements.humanWordGrid.querySelectorAll(
      ".challenge-option, .challenge-option-card, .challenge-option-card-small",
    );
    oldOptions.forEach((option) => {
      option.classList.remove(
        "correct",
        "incorrect",
        "correct-answer-effect",
        "wrong-answer-effect",
      );
      option.style.backgroundColor = "";
      option.style.color = "";
      option.style.boxShadow = "";
      option.style.opacity = "";
      option.style.filter = "";
      option.style.transform = "";
      option.style.pointerEvents = "";
      option.style.zIndex = "";
    });
  }

  // رسالة مختصرة
  if (elements.humanText) {
    elements.humanText.textContent = `اختر نوع التحدي`;
    elements.humanText.style.color = "var(--primary)";
  }

  setTimeout(() => {
    if (!elements.humanWordGrid) return;

    setupGridLayout(elements.humanWordGrid, "repeat(2, 1fr)", "200px");

    gameData.challengeTypes.forEach((type, index) => {
      setTimeout(() => {
        const div = createChallengeOption(type, true);
        div.style.backgroundColor = "#00000064";
        div.onclick = () => {
          // 🔥 تنظيف المؤقتات قبل الانتقال
          cleanupAllCircularTimers();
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

    // لا نعرض أي شيء في لوحة AI
    if (elements.aiWordGrid) {
      elements.aiWordGrid.innerHTML = "";
    }
  }, 500);
}

function selectHumanChallengeType(type, el) {
  if (!elements.humanWordGrid) return;

  const wordItems =
    elements.humanWordGrid.querySelectorAll(".challenge-option");
  wordItems.forEach((item) => {
    item.classList.remove("selected");
    item.style.transform = "scale(1)";
    item.style.boxShadow = "none";
    item.style.backgroundColor = "var(--status-normal)";
    item.style.color = "var(--text)";
  });

  if (el) {
    el.classList.add("selected");
    el.style.transform = "scale(1.02)";
    el.style.boxShadow = "0 4px 12px rgba(37, 99, 235, 0.14)";
    el.style.backgroundColor = "var(--primary)";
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

  wrong = getRandomMeanings(3, gameData.aiWord);

  const options = shuffleArray([correct, ...wrong]);
  gameData.currentChallengeAnswer = correct;
  gameData.currentChallengeOptions = options;

  if (elements.humanText) {
    elements.humanText.textContent = `🎯 وجهت تحدياً: ${type} للكلمة: ${gameData.aiWord}`;
    elements.humanText.style.color = "var(--primary)";
  }

  if (elements.aiText) {
    elements.aiText.textContent = `🎯 تلقيت تحدياً: ${type} للكلمة: ${gameData.aiWord}`;
    elements.aiText.style.color = "var(--ai)";
  }

  setTimeout(() => {
    showAIAvailableOptions(options, "ai");
    showHumanAvailableOptions(options);

    if (elements.aiText) {
      elements.aiText.textContent = " 🤔 أفكر...";
    }
    startTimer("ai", getChallengeTimeByLevel("ai"));

    setTimeout(() => simulateAIChallengeResponse(type, options, false), 2000);
  }, 800);
}

function showHumanAvailableOptions(options) {
  if (!elements.humanWordGrid) return;

  elements.humanWordGrid.innerHTML = "";
  setupGridLayout(elements.humanWordGrid, "1fr", "300px");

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
      div.style.backgroundColor = "#85838368";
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

// دالة محاكاة استجابة AI للتحدي
function simulateAIChallengeResponse(type, options, timeout = false) {
  console.log(`🤖 AI يستجيب للتحدي... (timeout: ${timeout})`);
  cleanupAllCircularTimers();

  try {
    stopAllTimers();

    const word = gameData.aiWord || "كلمة";
    const data = gameData.wordDatabase && gameData.wordDatabase[word];

    if (!data) {
      console.error("❌ لا توجد بيانات للكلمة:", word);
      const randomIndex = Math.floor(Math.random() * options.length);
      processAIResponse(options[randomIndex], false);
      return;
    }

    let correct = "";

    if (type === "مضاد") correct = data.antonym || "";
    else if (type === "مفرد") correct = data.singular || "";
    else if (type === "جمع") correct = data.plural || "";
    else if (type === "معنى") correct = data.meaning || "";

    if (!correct) {
      console.error("❌ لا توجد إجابة صحيحة");
      const randomIndex = Math.floor(Math.random() * options.length);
      processAIResponse(options[randomIndex], false);
      return;
    }

    let success = false;
    let selectedOption = "";

    if (timeout) {
      // عند انتهاء الوقت، يعتبر AI قد أخطأ
      success = false;
      console.log("⏰ AI انتهى وقته - يعتبر إجابة خاطئة");

      // 🔥 تشغيل صوت الخطأ
      SoundManager.playWrong();

      const wrongOptions = options.filter((opt) => opt !== correct);
      if (wrongOptions.length > 0) {
        selectedOption =
          wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
      } else {
        selectedOption = options[0];
      }
    } else {
      // سلوك AI العادي
      success = Math.random() < (gameData.aiDifficulty || 0.6);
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
    }

    // إبراز الخيار
    highlightAISelectedOption(selectedOption, success);
    highlightAISelectionInHumanPanel(selectedOption, success, correct);

    setTimeout(() => {
      processAIResponse(selectedOption, success);
    }, 1000);
  } catch (error) {
    console.error("❌ خطأ في simulateAIChallengeResponse:", error);
    // ***** التعديل: استمرار اللعبة بدلاً من إنهائها *****
    setTimeout(() => {
      continueGameNormally();
    }, 1000);
  }
}

// ================== دالة معالجة استجابة AI - المحدثة ==================
function processAIResponse(selectedOption, success) {
  cleanupAllCircularTimers();
  try {
    // إيقاف المؤقت
    stopAllTimers();

    // تشغيل صوت الإجابة
    if (success) {
      SoundManager.playCorrect();
    } else {
      SoundManager.playWrong();
    }

    console.log(
      `🤖 AI استجاب: ${selectedOption} (${success ? "صحيح" : "خاطئ"})`,
    );

    // منع النقر على جميع الخيارات
    const allOptions =
      elements.aiWordGrid?.querySelectorAll(".challenge-option");
    if (allOptions) {
      allOptions.forEach((option) => {
        option.style.pointerEvents = "none";
      });
    }

    if (success) {
      gameData.aiPoints = (gameData.aiPoints || 0) + 5;
      increaseAIDifficulty();

      // إخفاء جميع الخيارات وعرض إجابة AI فقط
      if (allOptions) {
        allOptions.forEach((option) => {
          option.style.opacity = "0.3";
          option.style.filter = "blur(2px)";
          option.style.transform = "scale(0.9)";
        });
      }

      // إبراز إجابة AI الصحيحة
      if (allOptions) {
        allOptions.forEach((option) => {
          if (option.textContent === selectedOption) {
            option.classList.add("correct");
            option.style.backgroundColor = "var(--success)";
            option.style.color = "white";
            option.style.boxShadow = "0 4px 12px rgba(22, 163, 74, 0.14)";
            option.style.opacity = "1";
            option.style.filter = "none";
            option.style.transform = "scale(1.05)";
            option.style.zIndex = "10";
          }
        });
      }

      if (elements.humanText) {
        elements.humanText.textContent = "🤖 أجاب الخصم بشكل صحيح!";
        elements.humanText.style.color = "var(--danger)";
      }
      if (elements.aiText) {
        elements.aiText.textContent = "✅ إجابة صحيحة! +5 نقاط";
        elements.aiText.style.color = "var(--success)";
      }

      updatePointsDisplay();

      setTimeout(() => {
        if (!gameData.challengeForWin && !gameData.gameOver) {
          endRound();
        }
      }, 2000);
    } else {
      // إخفاء جميع الخيارات أولاً
      if (allOptions) {
        allOptions.forEach((option) => {
          option.style.opacity = "0.3";
          option.style.filter = "blur(2px)";
          option.style.transform = "scale(0.9)";
        });
      }

      // إظهار إجابة AI الخاطئة مؤقتاً
      if (allOptions) {
        allOptions.forEach((option) => {
          if (option.textContent === selectedOption) {
            option.classList.add("incorrect");
            option.style.backgroundColor = "var(--danger)";
            option.style.color = "white";
            option.style.boxShadow = "0 4px 12px rgba(220, 38, 38, 0.14)";
            option.style.opacity = "1";
            option.style.filter = "none";
            option.style.transform = "scale(1.05)";
          }
        });
      }

      // ثم إظهار الإجابة الصحيحة بعد تأخير
      setTimeout(() => {
        if (allOptions) {
          allOptions.forEach((option) => {
            if (option.textContent === gameData.currentChallengeAnswer) {
              option.classList.add("correct");
              option.style.backgroundColor = "var(--success)";
              option.style.color = "white";
              option.style.boxShadow = "0 4px 12px rgba(22, 163, 74, 0.25)";
              option.innerHTML = `${gameData.currentChallengeAnswer} ✓ (صح)`;
              option.style.opacity = "1";
              option.style.filter = "none";
              option.style.transform = "scale(1.05)";
              option.style.zIndex = "10";
            }
          });
        }

        // إزالة كلمة AI عند الإجابة الخاطئة
        if (gameData.currentChallengeWord === gameData.aiWord) {
          removeWordFromBoard(gameData.aiWord, "ai");
        }
        if (elements.aiText) {
          elements.aiText.textContent = "❌ إجابة خاطئة! ستختفى الكلمة";
          elements.aiText.style.color = "var(--danger)";
        }

        updatePointsDisplay();

        setTimeout(() => {
          if (!gameData.challengeForWin && !gameData.gameOver) {
            endRound();
          }
        }, 2000);
      }, 1000);
    }
  } catch (error) {
    console.error("❌ خطأ في processAIResponse:", error);
    setTimeout(() => {
      if (!gameData.gameOver) {
        endRound();
      }
    }, 1000);
  }
}

// ================== دالة تنظيف تأثيرات التحدي ==================
function cleanupChallengeEffects() {
  // إزالة تأثيرات النص
  const correctSolids = document.querySelectorAll(".correct-solid");
  correctSolids.forEach((el) => {
    el.classList.remove("correct-solid");
  });

  // إزالة تأثيرات الإجابة
  const correctEffects = document.querySelectorAll(".correct-answer-effect");
  correctEffects.forEach((el) => {
    el.classList.remove("correct-answer-effect");
  });

  const wrongEffects = document.querySelectorAll(".wrong-answer-effect");
  wrongEffects.forEach((el) => {
    el.classList.remove("wrong-answer-effect");
  });

  // إعادة تعيين الخيارات
  const optionCards = document.querySelectorAll(".challenge-option-card");
  optionCards.forEach((card) => {
    card.style.opacity = "";
    card.style.filter = "";
    card.style.transform = "";
    card.style.pointerEvents = "";
    card.style.zIndex = "";
  });

  // إعادة تعيين الخيارات العادية
  const options = document.querySelectorAll(".challenge-option");
  options.forEach((option) => {
    option.style.opacity = "";
    option.style.filter = "";
    option.style.transform = "";
    option.style.pointerEvents = "";
    option.classList.remove("correct", "incorrect", "ai-correct-highlight");
    option.style.backgroundColor = "";
    option.style.color = "";
    option.style.boxShadow = "";

    // إزالة رموز ✓ و ✗
    if (
      option.textContent.includes(" ✓") ||
      option.textContent.includes(" ✗")
    ) {
      option.textContent = option.textContent
        .replace(" ✓", "")
        .replace(" ✗", "");
    }
  });
}

function selectHumanChallengeTypeForWin(type, el) {
  console.log(`🎯 اللاعب يختار نوع التحدي للفوز: ${type}`);

  const word = gameData.potentialWinWord;

  gameData.currentChallengeType = type;
  gameData.currentChallengeWord = word;

  let correct = "";
  let wrong = [];

  const data = gameData.wordDatabase[word];
  if (!data) {
    console.error(`❌ لا توجد بيانات للكلمة: ${word}`);
    return;
  }

  if (type === "مضاد") correct = data.antonym;
  if (type === "مفرد") correct = data.singular;
  if (type === "جمع") correct = data.plural;
  if (type === "معنى") correct = data.meaning;

  wrong = getRandomMeanings(3, word);

  const options = shuffleArray([correct, ...wrong]);
  gameData.currentChallengeAnswer = correct;
  gameData.currentChallengeOptions = options;

  if (elements.humanText) {
    elements.humanText.textContent = `🎯 وجهت تحدياً للفوز: ${type} للكلمة: "${word}"`;
    elements.humanText.style.color = "var(--primary)";
  }

  if (elements.aiText) {
    elements.aiText.textContent = `🎯 تلقيت تحدياً للفوز: ${type} للكلمة: "${word}"`;
    elements.aiText.style.color = "var(--ai)";
  }

  setTimeout(() => {
    showAIAvailableOptions(options, "ai");
    showHumanAvailableOptions(options);

    if (elements.aiText) {
      elements.aiText.textContent = "🤔 أفكر في الإجابة...";
    }

    startTimer("ai", 20);

    setTimeout(() => simulateAIChallengeResponse(type, options, false), 2000);
  }, 800);
}

function highlightAISelectedOption(selectedOption, isCorrect) {
  if (!elements.aiWordGrid) return;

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
        opt.style.backgroundColor = "var(--success)";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(22,163,74,0.25)";
        opt.innerHTML = `${opt.textContent} ✓ (صح)`;
      }, 300);
    }
  });
}

function highlightAISelectionInHumanPanel(
  selectedOption,
  isCorrect,
  correctAnswer,
) {
  if (!elements.humanWordGrid) return;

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
        opt.style.backgroundColor = "var(--success)";
        opt.style.color = "white";
        opt.style.boxShadow = "0 4px 12px rgba(22,163,74,0.25)";
        opt.innerHTML = `${opt.textContent} ✓ (صح)`;
      }, 300);
    }
  });
}

// ================== Game End Functions ==================
// ================== إصلاح دالة إنهاء الجولة مع تنظيف المؤقتات ==================
function endRound() {
  console.log("🔄 إنهاء الجولة...");

  // 🔥 تنظيف جميع المؤقتات أولاً
  cleanupAllCircularTimers();
  stopAllTimers();

  // ***** التعديل: التحقق من حالة الفوز المحتمل بشكل أفضل *****
  if (gameData.potentialWin && !gameData.challengeForWin) {
    console.log("⏳ هناك فوز محتمل قيد المعالجة، انتظار...");
    return;
  }

  // زيادة رقم الجولة
  gameData.currentRound++;

  // ***** التعديل: إعادة تعيين سجل الحركات للجولة الجديدة *****
  if (gameData.humanMovesHistory) {
    // نحتفظ فقط بحركات الجولات السابقة للتحليل
    gameData.humanMovesHistory = gameData.humanMovesHistory.filter(
      (move) => move.round >= gameData.currentRound - 2,
    );
  }

  const availableWords = getAvailableWordsByLevel("human");

  console.log(
    `🔄 الجولة ${gameData.currentRound} - كلمات متاحة: ${availableWords.length}`,
  );

  if (availableWords.length >= 2) {
    // ***** التعديل: إعادة تعيين حالة مرحلة التحديات *****
    gameData.challengePhase = false;
    gameData.bothWordsPlaced = false;
    gameData.humanPlacedThisRound = false;
    gameData.aiPlacedThisRound = false;
    gameData.aiTurnStarted = false;

    // ***** التعديل: إعادة تعيين كلمات AI *****
    gameData.aiWord = "";

    // 🔥 الانتقال الآمن للجولة الجديدة
    setTimeout(() => {
      cleanupAllCircularTimers();
      startNewRound();
    }, 300);
  } else {
    // 🔥 تنظيف المؤقتات قبل إنهاء اللعبة
    cleanupAllCircularTimers();
    endGameDueToNoWords();
  }
}

// ================== تعديل دالة endGameDueToNoWords ==================
function endGameDueToNoWords() {
  console.log("🔄 إنهاء اللعبة - لا توجد كلمات متاحة");

  gameData.gameOver = true;
  stopAllTimers();

  // جمع الكلمات التي اختارها اللاعب
  if (gameData.placedWords.length > 0) {
    gameData.allSelectedWords = [
      ...new Set([...gameData.placedWords, gameData.humanWord]),
    ];
  }

  const humanLevel = gameData.levelSystem.human.level;
  const aiLevel = gameData.levelSystem.ai.level;

  if (gameData.humanPoints > gameData.aiPoints) {
    // اللاعب فاز بالنقاط
    showResults("win", "human");

    // إضافة XP للفائز
    const baseXP = Math.floor(gameData.humanPoints * (0.5 + humanLevel * 0.02));
    const winBonus = Math.floor(
      gameData.humanPoints * (0.1 + humanLevel * 0.01),
    );
    const totalXPGained = baseXP + winBonus;

    addXP("human", totalXPGained, `الفوز بالمباراة (المستوى ${humanLevel})`);

    // تسجيل الإحصائيات تم في showResults
  } else if (gameData.aiPoints > gameData.humanPoints) {
    // AI فاز بالنقاط
    showResults("lose", "ai");

    // خسارة XP للبشري
    const xpLoss = Math.max(5, Math.floor(10 - humanLevel * 0.5));
    loseXP("human", xpLoss, "الهزيمة في المباراة");

    // إضافة XP للـ AI
    const aiXPGained = Math.floor(gameData.aiPoints * (0.3 + aiLevel * 0.01));
    addXP("ai", aiXPGained, "الفوز بالمباراة");

    // تسجيل الإحصائيات تم في showResults
  } else {
    // تعادل
    showResults("draw");

    // XP أقل للتعادل
    const drawXP = Math.floor(5 + humanLevel * 0.5);
    addXP("human", drawXP, "التعادل في المباراة");
    addXP("ai", drawXP, "التعادل في المباراة");

    // تسجيل الإحصائيات تم في showResults
  }
}

// ================== دالة announceWinner للفوز العادي ==================
function announceWinner(winner) {
  console.log(`🏆 إعلان الفائز: ${winner}`);

  if (gameData.gameOver) return;

  gameData.winner = winner;
  gameData.gameOver = true;
  stopAllTimers();

  // إبراز الخلايا الفائزة
  if (gameData.potentialWinCells) {
    gameData.potentialWinCells.forEach((index) => {
      const cell = elements.boardCells[index];
      if (cell) {
        cell.style.animation = "winning-cell-final 2s infinite";
        cell.style.boxShadow = "0 0 25px var(--success)";
      }
    });
  }

  if (winner === "human") {
    // اللاعب البشري فاز
    SoundManager.playWin();
    gameData.humanPoints += 20;
    const totalXPGained = 100 + gameData.levelSystem.human.level * 5;
    addXP("human", totalXPGained, "الفوز في المباراة");

    // عرض نتائج الفوز
    showResults("win", "human");
  } else if (winner === "ai") {
    // الذكاء الاصطناعي فاز
    SoundManager.playLose();
    gameData.aiPoints += 20;
    loseXP("human", 20, "الهزيمة");
    const aiXPGained = 50 + gameData.levelSystem.ai.level * 3;
    addXP("ai", aiXPGained, "الفوز");

    // ***** التعديل: استخدام النافذة السريعة للخسارة *****
    showLossModalImmediately();

    // تسجيل الإحصائيات
    gameData.aiStats.totalWins++;
    gameData.humanStats.totalLosses++;
    gameData.humanStats.consecutiveWins = 0;
    gameData.humanStats.gamesPlayed++;
    gameData.aiStats.gamesPlayed++;
  }

  updatePointsDisplay();
  resetPotentialWinState();
}

function startAIChallengeForWin() {
  console.log(
    `🤖 الذكاء الاصطناعي يتحدى اللاعب للفوز حول الكلمة: "${gameData.potentialWinWord}"`,
  );

  const type = randomChallenge();
  const word = gameData.potentialWinWord;

  gameData.currentChallengeType = type;
  gameData.currentChallengeWord = word;

  if (elements.aiText) {
    elements.aiText.textContent = `🎯 أتحداك: ${type} للكلمة "${word}"للإجابة`;
    elements.aiText.style.color = "var(--ai)";
  }

  if (elements.humanText) {
    elements.humanText.textContent = `🎯 ${gameData.aiPlayerName} يتحداك: ${type} للكلمة "${word}"`;
    elements.humanText.style.color = "var(--warning)";
  }

  setTimeout(() => {
    let correct = "";
    let wrong = [];

    const data = gameData.wordDatabase[word];
    if (!data) {
      console.error(`❌ لا توجد بيانات للكلمة: ${word}`);
      return;
    }

    if (type === "مضاد") correct = data.antonym;
    if (type === "مفرد") correct = data.singular;
    if (type === "جمع") correct = data.plural;
    if (type === "معنى") correct = data.meaning;

    wrong = getRandomMeanings(3, word, "human");

    const options = shuffleArray([correct, ...wrong]);
    gameData.currentChallengeAnswer = correct;
    gameData.currentChallengeOptions = options;

    // استخدام نفس المؤقت الدائري المحسن كما في مراحل اللعب العادية
    showEnhancedChallengeOptions(options, word, type);
    showAIAvailableOptions(options, "human");
  }, 1500);
}

// ================== إنشاء مؤقت دائري محسن ==================
// ================== إنشاء مؤقت دائري محسن (بحجم أصغر) ==================
function createCircularTimer() {
  const container = document.createElement("div");
  container.className = "challenge-timer-circular-small";
  container.style.cssText = `
    position: relative;
    width: 80px;
    height: 80px;
  `;

  container.innerHTML = `
    <svg class="circular-timer-svg-small" viewBox="0 0 100 100" style="width: 100%; height: 100%;">
      <circle class="circular-timer-bg-small" cx="50" cy="50" r="45" 
        style="fill: none; stroke: var(--status-normal); stroke-width: 8;"/>
      <circle class="circular-timer-progress-small" cx="50" cy="50" r="45" 
        style="fill: none; stroke: var(--primary); stroke-width: 8; stroke-linecap: round;
               transform: rotate(-90deg); transform-origin: 50% 50%;
               stroke-dasharray: 283; stroke-dashoffset: 283;"/>
    </svg>
    <div class="circular-timer-text-small" id="circular-timer-text" 
      style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
             font-size: 1.3em; font-weight: bold; color: var(--primary);">
      20
    </div>
  `;

  return container;
}

// ================== تحديث المؤقت الدائري ==================
function updateCircularTimer(timeLeft, totalTime = 20) {
  const progressCircle = document.querySelector(".circular-timer-progress");
  const timerText = document.getElementById("circular-timer-text");
  const svgElement = document.querySelector(".circular-timer-svg");

  if (!progressCircle || !timerText) return;

  // حساب النسبة المئوية
  const percentage = (timeLeft / totalTime) * 100;
  const circumference = 283; // 2 * π * r (45)
  const offset = circumference - (percentage / 100) * circumference;

  // تحديث المؤشر
  progressCircle.style.strokeDashoffset = offset;

  // تحديث النص
  timerText.textContent = timeLeft;
  timerText.style.fontSize = timeLeft <= 5 ? "2.5em" : "2em";

  // تغيير الألوان تدريجياً
  if (timeLeft > 10) {
    progressCircle.className = "circular-timer-progress timer-color-normal";
    progressCircle.style.stroke = getComputedStyle(
      document.documentElement,
    ).getPropertyValue("--primary");
    svgElement?.classList.remove("timer-vibration", "timer-glow");
  } else if (timeLeft > 5) {
    progressCircle.className = "circular-timer-progress timer-color-warning";
    progressCircle.style.stroke = getComputedStyle(
      document.documentElement,
    ).getPropertyValue("--warning");
    svgElement?.classList.remove("timer-vibration");
    svgElement?.classList.add("timer-glow");
  } else {
    progressCircle.className = "circular-timer-progress timer-color-critical";
    progressCircle.style.stroke = getComputedStyle(
      document.documentElement,
    ).getPropertyValue("--danger");
    svgElement?.classList.add("timer-vibration", "timer-glow");

    // اهتزاز خفيف عند آخر 3 ثواني
    if (timeLeft <= 3) {
      timerText.style.animation = "pulse 0.5s infinite alternate";
    }
  }

  // تأثيرات صوتية تدريجية
  if (timeLeft === 5) {
    SoundManager.play("timer", { volume: 0.4 });
  } else if (timeLeft === 3) {
    SoundManager.play("timer", { volume: 0.6 });
  } else if (timeLeft === 1) {
    SoundManager.play("timer", { volume: 0.8 });
  }
}

// ================== تحسين دالة عرض خيارات التحدي المحسنة ==================
function showEnhancedChallengeOptions(options, word, type) {
  cleanupAllCircularTimers();
  if (!elements.humanWordGrid) return;

  // تنظيف محتوى الشبكة
  elements.humanWordGrid.innerHTML = "";

  let start_challenges = true;

  // إنشاء الهيكل الجديد
  const challengeContainer_1 = document.getElementById("game-status");

  // ✅ حذف الصندوق القديم إذا كان موجوداً (إصلاح مشكلة الظهور مرتين)
  const oldHeader = challengeContainer_1.querySelector(".challenge-header");
  if (oldHeader) {
    oldHeader.remove();
  }

  const challengeContainer = document.createElement("div");
  challengeContainer.className = "challenge-container";
  challengeContainer.style.cssText = `
    display: flex;
    flex-direction: column;
    gap: 5px;
    width: 100%;
  `;

  // إنشاء رأس التحدي
  const challengeHeader = document.createElement("div");
  challengeHeader.className = "challenge-header";
  challengeHeader.style.cssText = `
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    background: var(--status-normal);
    padding: 12px;
    border-radius: 10px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.29);
  `;

  // عنوان التحدي
  const challengeTitle = document.createElement("div");
  challengeTitle.className = "challenge-title";
  challengeTitle.innerHTML = `<h3 style="margin: 0; color: var(--primary); font-size: 0.7em;font-weight:bold;filter:drop-shadow(2px 5px 9px #f1891182);">التحدى: <span style="color:black;">${type} ${word}</span></h3>`;

  // قسم المحتوى الرئيسي
  const headerContent = document.createElement("div");
  headerContent.className = "challenge-header-content";
  headerContent.style.cssText = `
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    gap: 15px;
  `;

  // // قسم سؤال التحدي
  // const questionDiv = document.createElement('div');
  // questionDiv.className = 'challenge-question-small';
  // questionDiv.style.cssText = `
  //   flex: 1;
  //   text-align: right;
  // `;
  // questionDiv.innerHTML = `
  //   <div style="color: var(--text); font-weight: bold; margin-bottom: 5px; font-size: 1.1em;">الكلمة: <span style="color: var(--primary);">${word}</span></div>
  //   <div style="color: var(--muted); font-size: 0.9em;">اختر ${type} للكلمه</div>
  // `;

  // قسم المؤقت الدائري المحسن
  const timerContainer = document.createElement("div");
  timerContainer.className = "challenge-timer-container";
  timerContainer.style.cssText = `
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  `;

  // المؤقت الدائري المحسن
  const circularTimer = document.createElement("div");
  circularTimer.className = "circular-timer-enhanced";
  circularTimer.style.cssText = `
    position: relative;
    width: 70px;
    height: 70px;
  `;

  // إنشاء SVG للمؤقت الدائري
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.style.cssText =
    "margin-left:20px;width: 70%; height: 70%; transform: rotate(-90deg);";

  // خلفية الدائرة
  const circleBg = document.createElementNS(svgNS, "circle");
  circleBg.setAttribute("cx", "50");
  circleBg.setAttribute("cy", "50");
  circleBg.setAttribute("r", "45");
  circleBg.style.cssText =
    "fill: none; stroke: var(--status-hover); stroke-width: 8;";

  // دائرة التقدم
  const circleProgress = document.createElementNS(svgNS, "circle");
  circleProgress.className = "circular-progress-enhanced";
  circleProgress.setAttribute("cx", "50");
  circleProgress.setAttribute("cy", "50");
  circleProgress.setAttribute("r", "45");
  circleProgress.style.cssText = `
    fill: none;
    stroke: var(--primary);
    stroke-width: 8;
    stroke-linecap: round;
    stroke-dasharray: 283;
    stroke-dashoffset: 0;
    transition: stroke-dashoffset 1s linear;
  `;

  svg.appendChild(circleBg);
  svg.appendChild(circleProgress);
  circularTimer.appendChild(svg);
  // نص المؤقت في المركز
  const timerText = document.createElement("div");
  timerText.className = "circular-timer-text-enhanced";
  timerText.id = "timer-text-enhanced";
  timerText.style.cssText = `
    position: absolute;
    top: 35%;
    left: 62%;
    transform: translate(-50%, -50%);
    font-size: 0.9em;
    font-weight: bold;
    color: var(--primary);
    text-align: center;
    width: 100%;
  `;
  timerText.textContent = "20";
  circularTimer.appendChild(timerText);

  // الوقت المتبقي
  const remainingTime = document.createElement("div");
  remainingTime.className = "remaining-time-text";
  remainingTime.style.cssText = `
    color: var(--muted);
    font-size: 0.8em;
    text-align: center;
  `;
  remainingTime.innerHTML = `الوقت المتبقي`;

  timerContainer.appendChild(circularTimer);
  timerContainer.appendChild(remainingTime);

  // تجميع رأس التحدي
  // headerContent.appendChild(questionDiv);
  headerContent.appendChild(timerContainer);
  challengeHeader.appendChild(challengeTitle);
  challengeHeader.appendChild(headerContent);
  if (start_challenges == true) {
    challengeContainer_1.appendChild(challengeHeader);
  }

  // إنشاء خيارات التحدي
  const optionsGrid = document.createElement("div");
  optionsGrid.className = "challenge-options-grid";
  optionsGrid.style.cssText = `
    display: grid;
    grid-template-columns: 1fr;
    gap: 10px;
    margin-top: 10px;
  `;

  options.forEach((opt, index) => {
    const optionCard = document.createElement("div");
    optionCard.className = "challenge-option-card-small";
    optionCard.dataset.option = opt;
    optionCard.dataset.index = index;
    optionCard.style.cssText = `
      background: var(--status-hover);
      border: 2px solid var(--border);
      border-radius: 8px;
      padding: 14px 15px;
      cursor: pointer;
      transition: all 0.2s ease;
      text-align: right;
      font-size: 1em;
      min-height: 55px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    `;

    optionCard.innerHTML = `
      <div class="option-number-small" style="
        width: 28px;
        height: 28px;
        background: var(--primary);
        color: white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 0.9em;
        flex-shrink: 0;
      ">${index + 1}</div>
      <div class="option-text-small" style="
        flex: 1;
        text-align: right;
        font-size: 1em;
        line-height: 1.4;
      ">${opt}</div>
    `;

    // حدث النقر
    optionCard.addEventListener("click", function () {
      const selectedOption = this.dataset.option;
      // اخفاء المؤقت
      start_challenges = false;
      if (start_challenges == false) {
        challengeContainer_1.removeChild(challengeHeader);
      }

      // إيقاف المؤقت الدائري فوراً
      if (gameData.enhancedTimerInterval) {
        clearInterval(gameData.enhancedTimerInterval);
        gameData.enhancedTimerInterval = null;
      }

      // منع النقر على جميع الخيارات
      document
        .querySelectorAll(".challenge-option-card-small")
        .forEach((card) => {
          card.style.pointerEvents = "none";
        });

      // التحقق من الإجابة
      checkEnhancedChallengeAnswer(selectedOption, this);
    });

    // تأثير التحويم
    optionCard.addEventListener("mouseenter", function () {
      if (!this.style.pointerEvents || this.style.pointerEvents !== "none") {
        this.style.transform = "translateY(-2px)";
        this.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
        this.style.borderColor = "var(--primary-light)";
      }
    });

    optionCard.addEventListener("mouseleave", function () {
      if (!this.style.pointerEvents || this.style.pointerEvents !== "none") {
        this.style.transform = "";
        this.style.boxShadow = "";
        this.style.borderColor = "";
      }
    });

    optionsGrid.appendChild(optionCard);
  });

  challengeContainer.appendChild(optionsGrid);
  elements.humanWordGrid.appendChild(challengeContainer);

  // بدء المؤقت الدائري المحسن
  const totalTime = 20;
  let timeLeft = totalTime;

  // دالة تحديث المؤقت الدائري
  const updateEnhancedTimer = () => {
    const percentage = (timeLeft / totalTime) * 100;
    const circumference = 283; // 2 * π * r (45)
    const offset = circumference - (percentage / 100) * circumference;

    // تحديث الدائرة
    circleProgress.style.strokeDashoffset = offset;

    // تحديث النص
    timerText.textContent = timeLeft;

    // تحديث النص أسفل المؤقت
    remainingTime.innerHTML = `الوقت المتبقي: ${timeLeft} ثانية`;

    if (timeLeft == 0) {
      challengeContainer_1.removeChild(challengeHeader);
      SoundManager.stopTimerSound;
    }
    // تغيير الألوان بناءً على الوقت المتبقي
    if (timeLeft <= 5) {
      circleProgress.style.stroke = "var(--danger)";
      timerText.style.color = "var(--danger)";
      remainingTime.style.color = "var(--danger)";
      remainingTime.style.fontWeight = "bold";

      // تأثير الاهتزاز عند آخر 5 ثواني
      circularTimer.style.animation = "timerVibration 0.5s infinite";
      SoundManager.switchToFastTimer();
    } else if (timeLeft <= 10) {
      circleProgress.style.stroke = "var(--warning)";
      timerText.style.color = "#d4b62263";
      remainingTime.style.color = "#dcc345ad";
      circularTimer.style.animation = "";
      SoundManager.startTimerSound();
    } else {
      circleProgress.style.stroke = "var(--primary)";
      timerText.style.color = "var(--primary)";
      remainingTime.style.color = "var(--muted)";
      circularTimer.style.animation = "";
      SoundManager.startTimerSound();
    }
  };

  // التهيئة الأولى
  updateEnhancedTimer();

  // بدء العد التنازلي
  gameData.enhancedTimerInterval = setInterval(() => {
    timeLeft--;
    updateEnhancedTimer();

    if (timeLeft <= 0) {
      clearInterval(gameData.enhancedTimerInterval);
      gameData.enhancedTimerInterval = null;
      handleTimeout("human");
    }
  }, 1000);
}

function checkEnhancedChallengeAnswer(answer, element) {
  // 🔥 إيقاف جميع المؤقتات فوراً
  stopAllTimers();

  // 🔥 تنظيف جميع المؤقتات الدائرية
  cleanupAllCircularTimers();

  const correct = answer === gameData.currentChallengeAnswer;

  // منع النقر على جميع الخيارات
  document.querySelectorAll(".challenge-option-card-small").forEach((card) => {
    card.style.pointerEvents = "none";
  });

  // 🔥 إزالة جميع المؤقتات المتبقية
  if (gameData.circularTimerInterval) {
    clearInterval(gameData.circularTimerInterval);
    gameData.circularTimerInterval = null;
  }

  if (gameData.enhancedTimerInterval) {
    clearInterval(gameData.enhancedTimerInterval);
    gameData.enhancedTimerInterval = null;
  }

  // 🔥 تحديث حالة اللعبة
  gameData.challengePhase = true;

  // التأثيرات البصرية والإجابة
  if (correct) {
    // ✅ تأثير الإجابة الصحيحة
    element.classList.add("correct-answer-effect");
    element.style.cssText += `
      background: linear-gradient(135deg, var(--success), var(--success-dark)) !important;
      border-color: white !important;
      box-shadow: 0 0 20px var(--success) !important;
      color: white !important;
      transform: scale(1.05);
    `;

    // تشغيل صوت النجاح
    SoundManager.playCorrect();

    // إخفاء جميع الخيارات الأخرى
    document
      .querySelectorAll(".challenge-option-card-small")
      .forEach((card) => {
        if (card !== element) {
          // card.style.opacity = '0.3';
          // card.style.filter = 'blur(2px)';
          // card.style.transform = 'scale(0.9)';
          card.style.display = "none";
        }
      });

    // منح النقاط
    gameData.humanPoints += 5;
    updateCustomChallengeButton();

    // تحديث النقاط
    updatePointsDisplay();

    // إذا كان تحدي للفوز وأجاب اللاعب بشكل صحيح، يعلن فوزه
    if (gameData.challengeForWin && gameData.potentialWinPlayer === "human") {
      console.log("✅ اللاعب أجاب بشكل صحيح في تحدي الفوز - يعلن فوزه!");
      setTimeout(() => {
        gameData.challengeForWin = false;
        declareFinalWinner("human");
      }, 1500);
    } else {
      // 🔥 الانتقال الآمن للخطوة التالية
      setTimeout(() => {
        if (
          !gameData.gameOver &&
          typeof startHumanChallengeToAI === "function"
        ) {
          // 🔥 تنظيف كامل قبل الانتقال
          cleanupAllCircularTimers();
          clearPanels();
          startHumanChallengeToAI();
        }
      }, 1500);
    }
  } else {
    // ❌ تأثير الإجابة الخاطئة
    element.classList.add("wrong-answer-effect");
    element.style.cssText += `
      background: linear-gradient(135deg, var(--danger), var(--danger-dark)) !important;
      border-color: white !important;
      box-shadow: 0 0 15px var(--danger) !important;
      color: white !important;
      transform: scale(1.05);
    `;

    // تشغيل صوت الخطأ
    SoundManager.playWrong();

    // إخفاء جميع الخيارات
    document
      .querySelectorAll(".challenge-option-card-small")
      .forEach((card) => {
        card.style.opacity = "0.3";
        card.style.filter = "blur(2px)";
        card.style.transform = "scale(0.9)";
        // card.style.display = 'none';
      });

    // إظهار الإجابة الصحيحة فقط
    const correctElement = document.querySelector(
      `[data-option="${gameData.currentChallengeAnswer}"]`,
    );
    if (correctElement) {
      setTimeout(() => {
        correctElement.classList.add("correct-answer-effect");
        correctElement.style.cssText = `
          background: linear-gradient(135deg, var(--success), var(--success-dark)) !important;
          border-color: white !important;
          box-shadow: 0 0 20px var(--success) !important;
          color: white !important;
          opacity: 1 !important;
          filter: none !important;
          transform: scale(1.05) !important;
          z-index: 10;
        `;
      }, 500);
    }

    // 🔥 إزالة كلمة اللاعب إذا كانت هي موضوع التحدي
    if (gameData.currentChallengeWord === gameData.humanWord) {
      setTimeout(() => {
        removeWordFromBoard(gameData.humanWord, "human");
      }, 1000);
    }

    // 🔥 الانتقال الآمن للخطوة التالية
    setTimeout(() => {
      // إذا كان تحدي للفوز وأخطأ اللاعب، تختفي الكلمة الأخيرة فقط
      if (gameData.challengeForWin && gameData.potentialWinPlayer === "human") {
        console.log(
          "🔄 اللاعب أخطأ في تحدي الفوز - إزالة الكلمة الأخيرة فقط واستمرار اللعبة",
        );
        removeWinWordFromBoard();
        resetPotentialWinState();
        continueGameAfterFailedChallenge();
      } else if (
        !gameData.gameOver &&
        typeof startHumanChallengeToAI === "function"
      ) {
        // 🔥 تنظيف كامل قبل الانتقال
        cleanupAllCircularTimers();
        clearPanels();
        startHumanChallengeToAI();
      }
    }, 2000);
  }
}

// ================== دالة إشعارات التحدي ==================
function showChallengeNotification(message, type = "info", subtext = "") {
  // إزالة أي إشعارات سابقة
  const existingNotification = document.getElementById(
    "challenge-notification",
  );
  if (existingNotification) {
    existingNotification.remove();
  }

  // إنشاء الإشعار
  const notification = document.createElement("div");
  notification.id = "challenge-notification";
  notification.className = "challenge-notification";

  // تحديد اللون حسب النوع
  let borderColor = "var(--primary)";
  let icon = "📢";

  if (type === "success") {
    borderColor = "var(--success)";
    icon = "✅";
  } else if (type === "danger") {
    borderColor = "var(--danger)";
    icon = "❌";
  } else if (type === "warning") {
    borderColor = "var(--warning)";
    icon = "⚠️";
  }

  notification.innerHTML = `
    <div style="display: flex; align-items: center;">
      <span style="font-size: 1.5em; margin-right: 10px;">${icon}</span>
      <div>
        <div style="font-weight: bold; margin-bottom: 5px;">${message}</div>
        ${subtext ? `<div style="font-size: 0.9em; color: var(--muted);">${subtext}</div>` : ""}
      </div>
    </div>
  `;

  notification.style.borderLeftColor = borderColor;

  document.body.appendChild(notification);

  // إظهار الإشعار
  setTimeout(() => {
    notification.classList.add("show");
  }, 10);

  // إخفاء الإشعار بعد 3 ثواني
  setTimeout(() => {
    notification.classList.remove("show");
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 400);
  }, 3000);
}

function startHumanChallengeForWin() {
  console.log(
    `🎯 اللاعب يتحدى الذكاء الاصطناعي للفوز حول الكلمة: "${gameData.potentialWinWord}"`,
  );

  clearPanels();

  if (elements.humanText) {
    elements.humanText.textContent = `🎯 وجه تحدياً للفوز لـ ${gameData.aiPlayerName} حول كلمته الأخيرة: "${gameData.potentialWinWord}"`;
    elements.humanText.style.color = "var(--primary)";
  }

  if (elements.aiText) {
    elements.aiText.textContent = `🎯 ${gameData.humanPlayerName} وجه لي تحدياً للفوز حول كلمتي الأخيرة`;
    elements.aiText.style.color = "var(--warning)";
  }

  setTimeout(() => {
    if (!elements.humanWordGrid) return;

    setupGridLayout(elements.humanWordGrid, "repeat(2, 1fr)", "200px");

    gameData.challengeTypes.forEach((type, index) => {
      setTimeout(() => {
        const div = createChallengeOption(type, true);
        div.style.backgroundColor = "#00000064";
        div.onclick = () => {
          selectHumanChallengeTypeForWin(type, div);
        };
        elements.humanWordGrid.appendChild(div);

        setTimeout(() => {
          div.style.transition = "all 0.3s ease";
          div.style.opacity = "1";
          div.style.transform = "translateY(0)";
        }, 50);
      }, index * 150);
    });

    if (elements.aiWordGrid) {
      elements.aiWordGrid.innerHTML =
        '<div class="word-item" style="background: linear-gradient(135deg, var(--warning), rgba(211, 150, 45, 0.64)); color: white; padding: 15px; border-radius: 8px; text-align: center;">⏳ ينتظر اختيارك...</div>';
    }
  }, 500);
}

function startChallengeForWin() {
  console.log("🚨 بدء مرحلة التحدي للفوز المحتمل...");

  // ***** التعديل: إذا كان الفوز المحتمل للـ AI، أعلن الخسارة مباشرة *****
  if (gameData.potentialWinPlayer === "ai") {
    console.log("🤖 AI حقق فوزاً محتملاً، إعلان الخسارة...");
    setTimeout(() => {
      declareWinner("ai");
    }, 1000);
    return;
  }

  // إيقاف جميع المؤقتات مؤقتاً
  stopAllTimers();

  // تنظيف اللوحات
  clearPanels();

  gameData.challengePhase = true;
  gameData.challengeForWin = true; // وضع خاص للتحدي للفوز

  if (gameData.potentialWinPlayer === "human") {
    // اللاعب البشري حقق فوزاً محتملاً، الذكاء الاصطناعي يتحداه
    if (elements.humanText) {
      elements.humanText.textContent = `🎯 أنت على وشك الفوز! يجب أن تجيب على تحدي حول كلمتك الأخيرة: "${gameData.potentialWinWord}"`;
      elements.humanText.style.color = "var(--warning)";
    }
    if (elements.aiText) {
      elements.aiText.textContent = `🎯 ${gameData.humanPlayerName} على وشك الفوز! سأتحداه حول كلمته الأخيرة`;
      elements.aiText.style.color = "var(--ai)";
    }

    // الذكاء الاصطناعي يتحدى اللاعب حول الكلمة الأخيرة
    setTimeout(() => {
      startAIChallengeForWin();
    }, 2000);
  }
  // ***** تمت إزالة الجزء الخاص بتحدي AI للفوز لأننا نعلن الخسارة مباشرة *****
}

function showLossModalImmediately() {
  console.log("😢 إظهار نافذة الخسارة مع الإحصائيات...");

  // إيقاف جميع المؤقتات
  stopAllTimers();

  // إخفاء جميع النوافذ النشطة
  document.querySelectorAll(".modal.active").forEach((modal) => {
    modal.classList.remove("active");
  });

  // إخفاء لوحات اللاعبين
  if (elements.humanPanel) elements.humanPanel.style.opacity = "0.3";
  if (elements.aiPanel) elements.aiPanel.style.opacity = "0.3";

  // استخدام نافذة الخسارة المخصصة مع الإحصائيات
  showLossModalWithStats();

  // تشغيل صوت الخسارة
  SoundManager.playLose();
}

// ================== تعديل دالة checkWin ==================
function checkWin() {
  console.log("🔍 التحقق من الفوز...");

  const wins = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8], // صفوف
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8], // أعمدة
    [0, 4, 8],
    [2, 4, 6], // أقطار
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
      const winner = gameData.board[a].player;
      const winningWord = gameData.board[a].word;

      console.log(`🎯 ${winner} حقق 3 خلايا متتالية بالكلمة: ${winningWord}`);

      // ***** التعديل: إذا كان الفائز هو AI، أعلن الخسارة مباشرة *****
      if (winner === "ai") {
        console.log("🤖 AI فاز! معالجة الفوز السريع...");
        setTimeout(() => {
          handleAIFastWin();
        }, 1000);
        return true;
      }

      // تحديد آخر خلية وضعت (الخلية التي أكملت الفوز)
      let lastCellIndex = -1;
      let latestTimestamp = 0;

      w.forEach((index) => {
        const cell = gameData.board[index];
        if (cell && cell.timestamp > latestTimestamp) {
          latestTimestamp = cell.timestamp;
          lastCellIndex = index;
        }
      });

      if (lastCellIndex === -1) lastCellIndex = w[w.length - 1];

      // حفظ بيانات الفوز المحتمل (فقط للاعب البشري)
      gameData.potentialWin = true;
      gameData.potentialWinPlayer = winner;
      gameData.potentialWinCells = w;
      gameData.potentialWinWord = winningWord;
      gameData.potentialLastWordIndex = lastCellIndex;

      // إبراز الخلايا الفائزة مؤقتاً
      w.forEach((index) => {
        const cell = elements.boardCells[index];
        if (cell) {
          cell.style.animation = "winning-cell 1s infinite";
          cell.style.boxShadow = "0 0 20px var(--warning)";
        }
      });

      console.log(`⏳ تم اكتشاف فوز محتمل للاعب ${winner}`);
      console.log(
        `📌 الكلمة المسببة للفوز: "${winningWord}" في الخلية ${lastCellIndex}`,
      );

      // بدء مرحلة التحدي للفوز (فقط للاعب البشري)
      setTimeout(() => {
        if (gameData.potentialWin) {
          // التأكد من أن الفوز المحتمل لا يزال قائماً
          startChallengeForWin();
        }
      }, 1500);

      return true; // تم اكتشاف فوز محتمل
    }
  }

  return false; // لا يوجد فوز محتمل
}

// ================== إضافة دالة declareWinner للفوز العادي ==================
function declareWinner(winner) {
  console.log(`🏆 إعلان الفائز: ${winner}`);

  if (gameData.gameOver) return;

  gameData.winner = winner;
  gameData.gameOver = true;
  stopAllTimers();

  // إبراز الخلايا الفائزة بشكل دائم
  if (gameData.potentialWinCells) {
    gameData.potentialWinCells.forEach((index) => {
      const cell = elements.boardCells[index];
      if (cell) {
        cell.style.animation = "winning-cell-final 2s infinite";
        cell.style.boxShadow = "0 0 25px var(--success)";
      }
    });
  }

  if (winner === "human") {
    gameData.humanPoints += 20;
    const totalXPGained = 100 + gameData.levelSystem.human.level * 5;
    addXP("human", totalXPGained, "الفوز بعد التحدي");

    // ***** التعديل: استخدام showResults للفوز *****
    showResults("win", "human");
  } else if (winner === "ai") {
    // AI يفوز
    gameData.aiPoints += 20;
    loseXP("human", 20, "الهزيمة");
    const aiXPGained = 50 + gameData.levelSystem.ai.level * 3;
    addXP("ai", aiXPGained, "الفوز");

    // ***** التعديل: استخدام نافذة الخسارة مع الإحصائيات *****
    showLossModalWithStats(); // تغيير هنا من showLossModalImmediately

    // تسجيل الإحصائيات
    gameData.aiStats.totalWins++;
    gameData.humanStats.totalLosses++;
    gameData.humanStats.consecutiveWins = 0;
    gameData.humanStats.gamesPlayed++;
    gameData.aiStats.gamesPlayed++;

    // تحديث إحصائيات اليوم
    gameData.dailyStats.gamesPlayedToday++;
  }

  updatePointsDisplay();
  resetPotentialWinState();
}

// ================== تعديل دالة announceWinnerByPoints ==================
function announceWinnerByPoints(winner) {
  console.log(`🏆 إعلان الفائز بالنقاط: ${winner}`);

  gameData.winner = winner;
  gameData.gameOver = true;
  stopAllTimers();

  if (winner === "human") {
    // اللاعب البشري فاز بالنقاط
    SoundManager.playWin();
    gameData.humanPoints += 10;
    const totalXPGained = 80 + gameData.levelSystem.human.level * 4;
    addXP("human", totalXPGained, "الفوز بالنقاط الأعلى");

    // عرض نتائج الفوز مع العد التنازلي للتحدي النهائي
    const modal = createResultsModal("win", "human");
    modal.classList.add("active");
    setupWinModal(modal);
  } else {
    // AI فاز بالنقاط
    SoundManager.playLose();
    gameData.aiPoints += 10;
    loseXP("human", 15, "الهزيمة بالنقاط");
    const aiXPGained = 40 + gameData.levelSystem.ai.level * 2;
    addXP("ai", aiXPGained, "الفوز بالنقاط");

    // عرض نافذة الخسارة مع الإحصائيات
    showLossModalWithStats(); // تغيير هنا من showLossModalImmediately
  }

  updatePointsDisplay();
  resetPotentialWinState();
}

function handleAIFastWin() {
  console.log("⚡ معالجة فوز AI السريع...");

  // إيقاف جميع المؤقتات
  stopAllTimers();

  // إعادة تعيين حالة الفوز المحتمل
  resetPotentialWinState();

  // تعيين حالة اللعبة
  gameData.gameOver = true;
  gameData.winner = "ai";

  // تسجيل الإحصائيات
  gameData.aiStats.totalWins++;
  gameData.humanStats.totalLosses++;
  gameData.humanStats.consecutiveWins = 0;
  gameData.humanStats.gamesPlayed++;
  gameData.aiStats.gamesPlayed++;

  // تحديث إحصائيات اليوم
  gameData.dailyStats.gamesPlayedToday++;

  // إضافة النقاط و XP
  gameData.aiPoints += 20;
  loseXP("human", 20, "الهزيمة السريعة");
  const aiXPGained = 50 + gameData.levelSystem.ai.level * 3;
  addXP("ai", aiXPGained, "الفوز السريع");

  // إبراز خلايا الفوز
  if (gameData.potentialWinCells) {
    gameData.potentialWinCells.forEach((index) => {
      const cell = elements.boardCells[index];
      if (cell) {
        cell.style.animation = "winning-cell-final 2s infinite";
        cell.style.boxShadow = "0 0 25px var(--ai)";
      }
    });
  }

  // تحديث عرض النقاط
  updatePointsDisplay();

  // إظهار نافذة الخسارة بعد تأخير بسيط
  setTimeout(() => {
    showLossModalWithStats(); // تغيير هنا من showLossModalImmediately
  }, 1500);
}

// ================== تعديل دالة checkDraw ==================
function checkDraw() {
  console.log("🔍 التحقق من التعادل...");

  const isBoardFull = gameData.board.every((c) => c !== null);

  if (isBoardFull || (gameData.placedWords.length >= 9 && !gameData.gameOver)) {
    console.log("⚖️ اللوحة ممتلئة - التحقق من النقاط");

    const humanPoints = gameData.humanPoints || 0;
    const aiPoints = gameData.aiPoints || 0;

    console.log(`📊 النقاط: أنت ${humanPoints} - ${aiPoints} الخصم`);

    if (humanPoints === aiPoints) {
      console.log("🤝 تعادل في النقاط!");
      gameData.gameOver = true;
      showResults("draw");
      return true;
    } else if (aiPoints > humanPoints) {
      console.log("🤖 AI يتفوق في النقاط عند التعادل");
      announceWinnerByPoints("ai");
      return true;
    } else {
      console.log(`🏆 اللاعب يتفوق في النقاط: ${humanPoints} - ${aiPoints}`);
      announceWinnerByPoints("human");
      return true;
    }
  }

  return false;
}

// ================== دالة فحص الفوز الأول ==================
function checkForFirstWin(player) {
  if (player === "human") {
    if (gameData.humanStats.totalWins === 1) {
      console.log("🥇 أول فوز!");
      awardBadge("human", "first_win");
    }

    if (gameData.humanStats.totalWins >= 10) {
      console.log("🏆 وصل إلى 10 فوز!");
      awardBadge("human", "champion");
    }

    if (gameData.humanStats.consecutiveWins >= 3) {
      console.log("✨ 3 فوز متتالي!");
      awardBadge("human", "perfectionist");
    }

    if (gameData.humanPoints > (gameData.humanStats.highestScore || 0)) {
      gameData.humanStats.highestScore = gameData.humanPoints;
    }

    gameData.humanStats.totalPointsEarned =
      (gameData.humanStats.totalPointsEarned || 0) + gameData.humanPoints;
  }
}

// ================== دالة زيادة صعوبة AI ==================
function increaseAIDifficulty() {
  gameData.aiDifficulty += 0.05;
  if (gameData.aiDifficulty > gameData.maxDifficulty) {
    gameData.aiDifficulty = gameData.maxDifficulty;
  }
}

// ================== دالة تحميل إحصائيات اليوم ==================
function loadDailyStats() {
  try {
    const today = new Date().toDateString();
    const lastPlayed = localStorage.getItem("wordChallenge_lastPlayedDate");

    if (lastPlayed !== today) {
      gameData.dailyStats = {
        date: today,
        gamesPlayedToday: 0,
        winsToday: 0,
        lossesToday: 0,
        drawsToday: 0,
        xpEarnedToday: 0,
        challengesCompletedToday: 0,
        challengesWonToday: 0,
        customChallengesCreatedToday: 0,
        pointsEarnedToday: 0,
        streakDays: 1,
      };
      localStorage.setItem("wordChallenge_lastPlayedDate", today);
    } else {
      const savedDailyStats = localStorage.getItem("wordChallenge_dailyStats");
      if (savedDailyStats) {
        gameData.dailyStats = JSON.parse(savedDailyStats);
      }
    }

    saveDailyStats();
  } catch (e) {
    console.log("خطأ في تحميل إحصائيات اليوم:", e);
    gameData.dailyStats = {
      date: new Date().toDateString(),
      gamesPlayedToday: 0,
      winsToday: 0,
      lossesToday: 0,
      drawsToday: 0,
      xpEarnedToday: 0,
      challengesCompletedToday: 0,
      challengesWonToday: 0,
      customChallengesCreatedToday: 0,
      pointsEarnedToday: 0,
      streakDays: 1,
    };
  }
}

// دالة حفظ إحصائيات اليوم
function saveDailyStats() {
  try {
    localStorage.setItem(
      "wordChallenge_dailyStats",
      JSON.stringify(gameData.dailyStats),
    );
  } catch (e) {
    console.log("خطأ في حفظ إحصائيات اليوم:", e);
  }
}

// دالة تحديث إحصائيات اليوم
function updateDailyStats(stat, value = 1) {
  if (gameData.dailyStats && gameData.dailyStats[stat] !== undefined) {
    gameData.dailyStats[stat] += value;
    saveDailyStats();
  }
}

// ================== دالة إعادة تعيين حالة اللعبة ==================
function resetGameState() {
  console.log("🔄 إعادة تعيين حالة اللعبة...");

  gameData.board = Array(9).fill(null);
  gameData.placedWords = [];
  gameData.gameOver = false;
  gameData.winner = null;

  gameData.currentRound = 1;
  gameData.humanPlacedThisRound = false;
  gameData.aiPlacedThisRound = false;
  gameData.challengePhase = false;
  gameData.aiTurnStarted = false;

  gameData.bothWordsPlaced = false;
  gameData.waitingForPlacement = false;
  gameData.selectedWord = "";

  // كلمات بادئة جديدة
  updateStartingWordsByLevel();

  gameData.customChallengeActive = false;
  gameData.currentCustomChallenge = null;

  gameData.aiPoints = 0;
  gameData.humanPoints = 0;

  gameData.humanTimer = 20;
  gameData.aiTimer = 20;
  stopAllTimers();

  // ✅ إعادة تعيين الألوان والأنماط (محسّنة)
  cleanupAllCircularTimers();

  // إعادة تعيين أنماط الألوان للخلايا مع الحفاظ على الألوان الأساسية
  if (elements.boardCells) {
    elements.boardCells.forEach((cell, index) => {
      if (cell) {
        // حفظ الفئات الأساسية فقط (بدون human-cell أو ai-cell)
        cell.classList.remove("human-cell", "ai-cell", "selected", "hover");
        cell.classList.add("board-cell");

        // إزالة جميع الأنماط المضافة بشكل مباشر
        cell.style.cssText = "";
        cell.innerHTML = "";

        cell.style.cssText = `
          position: relative;
          background: linear-gradient(145deg, #f8fafc, #e2e8f0);
          border: 2px solid transparent;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          cursor: pointer;
          overflow: hidden;
          z-index: 1;
          box-shadow: none;
        `;

        // إعادة إضافة تأثير التحويم
        cell.onmouseenter = null;
        cell.onmouseleave = null;
        cell.onclick = null;

        // إعداد الأحداث الجديدة بعد تأخير
        setTimeout(() => {
          setupCellClickEvents();
        }, 100);
      }
    });
  }

  clearPanels();
  updateCustomChallengeButton();
  updatePointsDisplay();

  if (elements.aiStartWord)
    safeUpdateText(elements.aiStartWord, gameData.aiWord);
  if (elements.humanStartWord)
    safeUpdateText(elements.humanStartWord, gameData.humanWord);

  console.log("✅ تم إعادة تعيين حالة اللعبة");
}

// ================== دالة معالجة اللعب مرة أخرى ==================
function handlePlayAgain() {
  console.log("🔄 بدء لعبة جديدة...");

  // إيقاف جميع المؤقتات
  stopAllTimers();

  // إغلاق كل النوافذ النشطة - بما فيها finalChallengeModal و resultsModal
  const resultsModal = document.getElementById("resultsModal");
  if (resultsModal) {
    resultsModal.classList.remove("active");
    setTimeout(() => {
      if (resultsModal.parentNode) {
        resultsModal.parentNode.removeChild(resultsModal);
      }
    }, 100);
  }

  // إغلاق Modal الكلمات المستفادة إذا كان موجوداً
  const learnedWordsModal = document.getElementById("learned-words-modal");
  if (learnedWordsModal) {
    learnedWordsModal.classList.remove("active");
    setTimeout(() => {
      if (learnedWordsModal.parentNode) {
        learnedWordsModal.parentNode.removeChild(learnedWordsModal);
      }
    }, 100);
  }

  // إغلاق finalChallengeModal
  if (elements.finalChallengeModal) {
    elements.finalChallengeModal.classList.remove("active");
    elements.finalChallengeModal.style.display = "none";
  }

  // إغلاق جميع المودالات النشطة الأخرى
  document.querySelectorAll(".modal.active").forEach((modal) => {
    modal.classList.remove("active");
    modal.style.display = "none";
  });

  // إعادة تعيين كاملة لحالة اللعبة
  resetGameState();

  // إعادة تعيين كامل للتحدي النهائي
  resetFinalChallengeState();

  // إعادة تعيين قائمة الكلمات المختارة
  gameData.allSelectedWords = [];

  // إعادة تعيين المتغيرات المتعلقة بالفوز المحتمل
  gameData.potentialWin = false;
  gameData.potentialWinPlayer = null;
  gameData.potentialWinCells = [];
  gameData.potentialWinWord = "";
  gameData.challengeForWin = false;

  // إعادة إظهار لوحات اللاعبين
  if (elements.humanPanel) {
    elements.humanPanel.style.opacity = "1";
  }
  if (elements.aiPanel) {
    elements.aiPanel.style.opacity = "1";
  }

  // بعد تأخير قصير، ابدأ لعبة جديدة
  setTimeout(() => {
    if (typeof startGameLogic === "function") {
      startGameLogic();
    } else {
      console.log("🎮 بدء اللعبة مباشرة");
      startNewRound();
    }
  }, 500);
}

// أضف هذا الحدث عند تحميل الصفحة
window.addEventListener("beforeunload", function (e) {
  if (gameData.gameOver === false && gameData.placedWords.length > 0) {
    // عرض رسالة تأكيد إذا كانت اللعبة جارية
    e.preventDefault();
    e.returnValue = "لديك لعبة قيد التقدم. هل تريد الخروج؟";
  }
});

// ================== دوال المساعدة الأساسية ==================
function randomChallenge() {
  return gameData.challengeTypes[
    Math.floor(Math.random() * gameData.challengeTypes.length)
  ];
}

function getAvailableWords() {
  return Object.keys(gameData.wordDatabase).filter(
    (word) => !gameData.placedWords.includes(word),
  );
}

// دالة الحصول على معاني عشوائية
function getRandomMeanings(count, excludeWord) {
  const words = Object.keys(gameData.wordDatabase).filter(
    (w) => w !== excludeWord,
  );
  return shuffleArray(words)
    .slice(0, count)
    .map((w) => gameData.wordDatabase[w].meaning);
}

// ================== دوال ناقصة للنظام ==================

// دالة تحميل إحصائيات اليوم (مبسطة)
function loadDailyStats() {
  // تنفيذ مبسط
  gameData.dailyStats = {
    gamesPlayedToday: 0,
    winsToday: 0,
    xpEarnedToday: 0,
    challengesCompletedToday: 0,
  };
}

function createResultsModal(type, winner = null) {
  console.log(`🎭 إنشاء نافذة النتائج بنوع: ${type}`);

  // إزالة أي نافذة نتائج موجودة مسبقاً
  const existingModal = document.getElementById("resultsModal");
  if (existingModal) {
    existingModal.remove();
  }

  const modal = document.createElement("div");
  modal.id = "resultsModal";
  modal.className = "modal results-modal";

  let title = "";
  let message = "";
  let icon = "";
  let bgColor = "";
  let timerHTML = "";
  let buttonsHTML = "";

  if (type === "win") {
    title = "🎉 فوز رائع!";
    icon = "🏆";
    message = `تهانينا! لقد فزت على ${gameData.aiPlayerName}`;
    bgColor = "var(--success)";
    timerHTML = `
      <div class="countdown-timer">
        سيبدأ التحدي النهائي خلال: <span id="challenge-countdown">9</span> ثوانٍ
      </div>
    `;
    buttonsHTML = ``;
  } else if (type === "lose") {
    title = "😢 للأسف خسرت!";
    icon = "🤖";
    message = `${gameData.aiPlayerName} فاز هذه المرة! حاول مرة أخرى`;
    bgColor = "var(--danger)";
    buttonsHTML = `
      <button id="play-again-btn" class="modal-btn primary">
        <i class="fas fa-redo"></i> العب مرة أخرى
      </button>
      <button id="exit-game-btn" class="modal-btn secondary">
        <i class="fas fa-sign-out-alt"></i> الخروج
      </button>
    `;
  } else if (type === "draw") {
    title = "🤝 تعادل!";
    icon = "⚖️";
    message = "النقاط متساوية! كل لاعب كان جيداً";
    bgColor = "var(--warning)";
    buttonsHTML = `
      <button id="play-again-btn" class="modal-btn primary">
        <i class="fas fa-redo"></i> العب مرة أخرى
      </button>
      <button id="exit-game-btn" class="modal-btn secondary">
        <i class="fas fa-sign-out-alt"></i> الخروج
      </button>
    `;
  }

  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header" style="background: ${bgColor};">
        <h2>${icon} ${title}</h2>
      </div>
      <div class="modal-body">
        <div class="results-icon" style="color: ${bgColor}; font-size: 4em; text-align: center; margin: 20px 0;">
          ${icon}
        </div>
        
        <!-- الرسالة الأساسية -->
        <div id="results-message-container" style="text-align: center; font-size: 1.2em; margin-bottom: 20px;">
          ${message}
        </div>
        
        <!-- عرض النقاط -->
        <div class="score-display" style="display: flex; justify-content: space-around; margin: 30px 0;">
          <div class="score-item" style="text-align: center;">
            <div style="font-size: 2em; font-weight: bold; color: var(--human);">${gameData.humanPoints}</div>
            <div style="color: var(--muted);">${gameData.humanPlayerName}</div>
          </div>
          <div style="font-size: 1.5em; align-self: center; color: var(--muted);">VS</div>
          <div class="score-item" style="text-align: center;">
            <div style="font-size: 2em; font-weight: bold; color: var(--ai);">${gameData.aiPoints}</div>
            <div style="color: var(--muted);">${gameData.aiPlayerName}</div>
          </div>
        </div>
        
        ${timerHTML}
        
        <!-- عرض المكافآت (للفوز فقط) -->
        ${
          type === "win"
            ? `
        <div class="rewards-section" style="background: linear-gradient(135deg, rgba(22, 163, 74, 0.1), rgba(21, 128, 61, 0.1)); padding: 15px; border-radius: 10px; margin: 20px 0;">
          <p style="color: var(--success); font-weight: bold; text-align: center; margin-bottom: 10px;">🎁 المكافآت:</p>
          <div style="display: flex; justify-content: center; gap: 20px; font-size: 0.9em;">
            <div style="text-align: center;">
              <div style="color: var(--success); font-size: 1.2em; font-weight: bold;">+20</div>
              <div style="color: var(--muted);">نقطة</div>
            </div>
            <div style="text-align: center;">
              <div style="color: var(--success); font-size: 1.2em; font-weight: bold;">+${100 + gameData.levelSystem.human.level * 5}</div>
              <div style="color: var(--muted);">XP</div>
            </div>
            <div style="text-align: center;">
              <div style="color: var(--success); font-size: 1.2em; font-weight: bold;">🎖️</div>
              <div style="color: var(--muted);">تحدي نهائي</div>
            </div>
          </div>
        </div>
        `
            : ""
        }
      </div>
      
      <div class="modal-footer" style="padding: 20px; text-align: center; border-top: 1px solid var(--border);">
        ${buttonsHTML}
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  return modal;
}

function startWinCountdown(modal) {
  let countdown = 9;
  const countdownElement = modal.querySelector("#challenge-countdown");
  if (!countdownElement) return;

  const countdownInterval = setInterval(() => {
    countdown--;
    if (countdownElement) {
      countdownElement.textContent = countdown;
    }

    if (countdown <= 0) {
      clearInterval(countdownInterval);
      closeResultsModal();
      setTimeout(() => {
        startFinalChallenge("win");
      }, 500);
    }
  }, 1000);
}

function setupLoseButtons(modal) {
  const playBtn = modal.querySelector("#play-again-btn");
  const exitBtn = modal.querySelector("#exit-game-btn");

  if (playBtn) {
    playBtn.onclick = function () {
      closeResultsModal();
      handlePlayAgain();
    };
  }

  if (exitBtn) {
    exitBtn.onclick = function () {
      window.location.reload();
    };
  }
}

function setupDrawButtons(modal) {
  // يمكن استخدام نفس الدالة لأن الأزرار متشابهة
  setupLoseButtons(modal);
}

// ================== إضافة أنماط المؤقت الدائري المحسن ==================
function addEnhancedTimerStyles() {
  const styleId = "enhanced-timer-styles";
  if (document.getElementById(styleId)) return;

  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = `
    @keyframes timerVibration {
      0%, 100% { transform: translateX(0) rotate(0deg); }
      25% { transform: translateX(-3px) rotate(-1deg); }
      75% { transform: translateX(3px) rotate(1deg); }
    }
    
    @keyframes pulseGlow {
      0%, 100% { filter: drop-shadow(0 0 5px currentColor); }
      50% { filter: drop-shadow(0 0 15px currentColor); }
    }
    
    .circular-timer-enhanced {
      animation: pulseGlow 2s infinite;
    }
    
    .circular-timer-enhanced.critical {
      animation: timerVibration 0.5s infinite, pulseGlow 1s infinite;
    }
    
    .challenge-timer-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    
    .remaining-time-text {
      font-size: 0.85em;
      color: var(--muted);
      transition: all 0.3s ease;
    }
    
    .remaining-time-text.warning {
      color: var(--warning);
      font-weight: bold;
    }
    
    .remaining-time-text.critical {
      color: var(--danger);
      font-weight: bold;
      animation: pulse 0.5s infinite;
    }
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }
    
    /* تأثيرات الإجابة */
    .challenge-option-card-small.correct-answer-effect {
      animation: correctPulse 0.5s ease 3;
    }
    
    .challenge-option-card-small.wrong-answer-effect {
      animation: wrongShake 0.5s ease;
    }
    
    @keyframes correctPulse {
      0%, 100% { transform: scale(1.05); }
      50% { transform: scale(1.1); }
    }
    
    @keyframes wrongShake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-8px); }
      75% { transform: translateX(8px); }
    }
    
    /* تحسينات للشاشات الصغيرة */
    @media (max-width: 768px) {
      .circular-timer-enhanced {
        width: 70px;
        height: 70px;
      }
      
      .circular-timer-text-enhanced {
        font-size: 1.2em;
      }
      
      .challenge-option-card-small {
        padding: 12px;
        min-height: 50px;
      }
    }
  `;

  document.head.appendChild(style);
}
function addResultsModalStyles() {
  const styleId = "results-modal-styles";
  if (document.getElementById(styleId)) return;

  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = `
    .results-modal {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      background-color: rgba(0, 0, 0, 0.9);
    }
    
    .results-modal.active {
      display: flex;
    }
    
    .results-modal .modal-content {
      background: var(--background);
      color: var(--text);
      border-radius: 20px;
      width: 90%;
      max-width: 500px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
      overflow: hidden;
      animation: modalAppear 0.3s ease;
    }
    
    @keyframes modalAppear {
      from {
        opacity: 0;
        transform: scale(0.8) translateY(-50px);
      }
      to {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }
    
    .results-modal .modal-header {
      padding: 25px;
      text-align: center;
      color: white;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
    }
    
    .results-modal .modal-header h2 {
      margin: 0;
      font-size: 1.8em;
      text-shadow: 0 2px 4px rgba(0,0,0,0.3);
    }
    
    .results-modal .modal-body {
      padding: 25px;
    }
    
    .results-icon {
      font-size: 70px;
      text-align: center;
      margin: 20px 0;
      animation: bounce 2s infinite;
    }
    
    @keyframes bounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-15px); }
    }
    
    .results-message {
      font-size: 1.2em;
      text-align: center;
      margin-bottom: 25px;
      line-height: 1.5;
      color: var(--text);
    }
    
    .score-display {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 20px;
      margin: 25px 0;
      padding: 15px;
      background: var(--status-normal);
      border-radius: 12px;
    }
    
    .score-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex: 1;
    }
    
    .human-score .player-name {
      color: var(--human);
      font-weight: bold;
    }
    
    .ai-score .player-name {
      color: var(--ai);
      font-weight: bold;
    }
    
    .player-name {
      font-size: 1.1em;
      font-weight: bold;
      margin-bottom: 8px;
    }
    
    .score-value {
      font-size: 2.5em;
      font-weight: bold;
      background: rgba(0,0,0,0.1);
      padding: 8px 20px;
      border-radius: 8px;
      min-width: 60px;
      text-align: center;
    }
    
    .vs {
      font-size: 1.3em;
      font-weight: bold;
      color: var(--muted);
    }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      margin: 20px 0;
    }
    
    @media (min-width: 480px) {
      .stats-grid {
        grid-template-columns: repeat(4, 1fr);
      }
    }
    
    .stat-card {
      background: var(--status-hover);
      padding: 12px;
      border-radius: 8px;
      text-align: center;
    }
    
    .stat-value {
      font-size: 1.8em;
      font-weight: bold;
      color: var(--primary);
      margin-bottom: 5px;
    }
    
    .stat-label {
      font-size: 0.9em;
      color: var(--muted);
    }
    
    .countdown-timer {
      background: linear-gradient(135deg, var(--success), var(--success-dark));
      color: white;
      padding: 15px;
      border-radius: 12px;
      text-align: center;
      margin: 20px 0;
      font-size: 1.2em;
      font-weight: bold;
      animation: pulse 1.5s infinite;
    }
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }
    
    .results-modal .modal-footer {
      padding: 20px;
      display: flex;
      justify-content: center;
      gap: 12px;
      background: var(--status-normal);
      border-top: 1px solid var(--border);
    }
    
    .modal-btn {
      padding: 10px 20px;
      border: none;
      border-radius: 6px;
      font-size: 0.95em;
      font-weight: bold;
      cursor: pointer;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    
    .modal-btn.primary {
      background: var(--primary);
      color: white;
    }
    
    .modal-btn.primary:hover {
      background: var(--primary-hover);
      transform: translateY(-2px);
    }
    
    .modal-btn.secondary {
      background: var(--muted);
      color: white;
    }
    
    .modal-btn.secondary:hover {
      background: var(--text);
      transform: translateY(-2px);
    }
  `;

  document.head.appendChild(style);
}

// ================== دالة إضافة الأنماط المحسنة ==================
function addEnhancedStyles() {
  try {
    // Check if styles already exist
    if (document.getElementById("enhanced-styles")) return;

    const style = document.createElement("style");
    style.id = "enhanced-styles";
    style.textContent = `
      @keyframes subtleShake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-2px); }
        75% { transform: translateX(2px); }
      }
      
      @keyframes winning-cell {
        0%, 100% { box-shadow: 0 0 20px var(--warning); }
        50% { box-shadow: 0 0 30px var(--warning); }
      }
      
      @keyframes winning-cell-final {
        0%, 100% { box-shadow: 0 0 25px var(--success); }
        50% { box-shadow: 0 0 35px var(--success); }
      }
      
      @keyframes aiCellGlow {
        0%, 100% { box-shadow: 0 0 35px rgba(220, 38, 38, 0.6); }
        50% { box-shadow: 0 0 45px rgba(220, 38, 38, 0.8); }
      }
      
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      
      @keyframes slideInRight {
        from { transform: translateX(20px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      
      .cell-difficulty {
        position: absolute;
        top: 5px;
        right: 5px;
        font-size: 10px;
        padding: 2px 4px;
        border-radius: 4px;
        background: rgba(0, 0, 0, 0.3);
        color: white;
        backdrop-filter: blur(4px);
      }
      
      .difficulty-easy { background: rgba(80, 170, 124, 0.3); }
      .difficulty-medium { background: rgba(100, 160, 220, 0.3); }
      .difficulty-hard { background: rgba(230, 181, 90, 0.3); }
      .difficulty-very-hard { background: rgba(214, 100, 100, 0.3); }
      .difficulty-expert { background: rgba(150, 130, 220, 0.3); }
      .difficulty-master { background: rgba(220, 130, 180, 0.3); }
      .difficulty-legend { background: rgba(245, 149, 90, 0.3); }
      .difficulty-ultimate { background: rgba(100, 200, 230, 0.3); }
      
      .word-temp, .word-temp-ai {
        transition: all 0.3s ease;
      }
      
      .ai-word-effects {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 2;
        border-radius: inherit;
      }
      
      .word-effects {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 2;
        border-radius: inherit;
      }
      
      .level-selection-modal .modal-content {
        max-width: 800px;
      }
      
      .level-selection-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: 10px;
        margin: 20px 0;
        max-height: 400px;
        overflow-y: auto;
        padding: 10px;
      }
      
      .level-card {
        background: var(--status-normal);
        border-radius: 10px;
        padding: 15px;
        text-align: center;
        cursor: pointer;
        transition: all 0.3s ease;
        border: 2px solid transparent;
        position: relative;
      }
      
      .level-card.unlocked {
        background: var(--status-hover);
        border-color: var(--success);
      }
      
      .level-card.locked {
        background: var(--status-disabled);
        border-color: var(--danger);
        opacity: 0.7;
      }
      
      .level-card.current {
        border-color: var(--primary);
        box-shadow: 0 0 15px var(--primary);
      }
      
      .level-card.selected {
        transform: scale(1.05);
        box-shadow: 0 0 20px var(--primary);
      }
      
      .level-number {
        font-size: 1.5em;
        font-weight: bold;
        margin-bottom: 5px;
      }
      
      .current-indicator {
        position: absolute;
        top: 5px;
        right: 5px;
        font-size: 1.2em;
      }

         /* أنماط جديدة للتحدي المحسن */
      .challenge-container {
        width: 100%;
        max-width: 500px;
        margin: 0 auto;
      }
      
      .challenge-header {
        background: linear-gradient(135deg, var(--status-normal), var(--status-hover));
        border-radius: 12px;
        padding: 15px;
        margin-bottom: 15px;
        box-shadow: 0 4px 15px rgba(0,0,0,0.08);
      }
      
      .challenge-title h3 {
        margin: 0 0 10px 0;
        color: var(--primary);
        font-size: 1.3em;
        text-align: center;
      }
      
      .challenge-header-content {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 15px;
      }
      
      .challenge-question-small {
        flex: 1;
        text-align: right;
      }
      
      .challenge-question-small .word-highlight {
        color: var(--primary);
        font-weight: bold;
        background: var(--primary-soft);
        padding: 2px 8px;
        border-radius: 6px;
        display: inline-block;
      }
      
      .challenge-timer-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
      }
      
      .challenge-timer-circular-small {
        position: relative;
        width: 80px;
        height: 80px;
      }
      
      .circular-timer-svg-small {
        width: 100%;
        height: 100%;
        transform: rotate(-90deg);
      }
      
      .circular-timer-bg-small {
        fill: none;
        stroke: var(--status-normal);
        stroke-width: 8;
      }
      
      .circular-timer-progress-small {
        fill: none;
        stroke: var(--primary);
        stroke-width: 8;
        stroke-linecap: round;
        transition: stroke-dashoffset 1s linear;
      }
      
      .circular-timer-text-small {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        font-size: 1.4em;
        font-weight: bold;
        color: var(--primary);
      }
      
      .challenge-options-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 10px;
        margin-top: 15px;
      }
      
      .challenge-option-card-small {
        background: var(--status-hover);
        border: 2px solid var(--border);
        border-radius: 10px;
        padding: 14px;
        cursor: pointer;
        transition: all 0.3s ease;
        text-align: right;
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 60px;
      }
      
      .challenge-option-card-small:hover {
        transform: translateY(-3px);
        box-shadow: 0 6px 15px rgba(0,0,0,0.1);
        border-color: var(--primary-light);
        background: var(--status-normal);
      }
      
      .option-number-small {
        width: 30px;
        height: 30px;
        background: var(--primary);
        color: white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 0.95em;
        flex-shrink: 0;
      }
      
      .option-text-small {
        flex: 1;
        text-align: right;
        font-size: 1.05em;
        line-height: 1.4;
      }
      
      /* تأثيرات الإجابة */
      .challenge-option-card-small.correct-answer-effect {
        animation: correctPulseSmall 0.5s ease;
        background: linear-gradient(135deg, var(--success), var(--success-dark)) !important;
        border-color: white !important;
        box-shadow: 0 0 20px var(--success) !important;
        color: white !important;
      }
      
      .challenge-option-card-small.wrong-answer-effect {
        animation: wrongShakeSmall 0.5s ease;
        background: linear-gradient(135deg, var(--danger), var(--danger-dark)) !important;
        border-color: white !important;
        box-shadow: 0 0 15px var(--danger) !important;
        color: white !important;
      }
      
      @keyframes correctPulseSmall {
        0% { transform: scale(1); }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); }
      }
      
      @keyframes wrongShakeSmall {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
      }
      
      /* تعديلات للشاشات الصغيرة */
      @media (max-width: 768px) {
        .challenge-header-content {
          flex-direction: column;
          text-align: center;
        }
        
        .challenge-question-small {
          text-align: center;
        }
        
        .challenge-timer-circular-small {
          width: 70px;
          height: 70px;
        }
        
        .circular-timer-text-small {
          font-size: 1.2em;
        }
        
        .challenge-option-card-small {
          padding: 12px;
          min-height: 55px;
        }
        
        .option-number-small {
          width: 26px;
          height: 26px;
          font-size: 0.9em;
        }
        
        .option-text-small {
          font-size: 1em;
        }
      }
      
      @media (max-width: 480px) {
        .challenge-header {
          padding: 12px;
        }
        
        .challenge-title h3 {
          font-size: 1.1em;
        }
        
        .challenge-timer-circular-small {
          width: 60px;
          height: 60px;
        }
        
        .circular-timer-text-small {
          font-size: 1.1em;
        }
      }
    `;

    document.head.appendChild(style);
    console.log("✅ تم إضافة الأنماط المحسنة");
  } catch (e) {
    console.error("❌ خطأ في إضافة الأنماط المحسنة:", e);
  }
}

// ================== إضافة أنماط CSS للنوافذ الجديدة ==================
// ================== إضافة الأنماط لنوافذ التعادل والخسارة ==================
function addDrawLossModalStyles() {
  const styleId = "draw-loss-modal-styles";
  if (document.getElementById(styleId)) return;

  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = `
    .draw-modal, .loss-modal {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      background-color: rgba(0, 0, 0, 0.9);
      animation: fadeIn 0.3s ease;
    }
    
    .draw-modal.active, .loss-modal.active {
      display: flex;
    }
    
    .draw-modal .modal-content, .loss-modal .modal-content {
      background: var(--background);
      color: var(--text);
      border-radius: 20px;
      width: 90%;
      max-width: 800px;
      max-height: 85vh;
      overflow-y: auto;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
      animation: modalAppear 0.5s ease;
    }
    
    @keyframes modalAppear {
      from {
        opacity: 0;
        transform: scale(0.8) translateY(-50px);
      }
      to {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }
    
    .draw-modal .modal-header, .loss-modal .modal-header {
      padding: 25px 30px;
      text-align: center;
      color: white;
    }
    
    .draw-modal .modal-header {
      background: linear-gradient(135deg, var(--warning), var(--warning-dark));
    }
    
    .loss-modal .modal-header {
      background: linear-gradient(135deg, var(--danger), var(--danger-dark));
    }
    
    .draw-modal .modal-header h2, .loss-modal .modal-header h2 {
      margin: 0;
      font-size: 1.8em;
      text-shadow: 0 2px 4px rgba(0,0,0,0.3);
    }
    
    .draw-modal .modal-subtitle, .loss-modal .modal-subtitle {
      margin: 10px 0 0;
      opacity: 0.9;
      font-size: 1.1em;
    }
    
    .draw-modal .modal-body, .loss-modal .modal-body {
      padding: 25px 30px;
    }
    
    .score-display {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 40px;
      margin: 25px 0 35px;
      padding: 25px;
      background: var(--status-normal);
      border-radius: 15px;
      box-shadow: 0 5px 15px rgba(0,0,0,0.1);
    }
    
    .score-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex: 1;
    }
    
    .human-score .player-name {
      color: var(--human);
      font-weight: bold;
      font-size: 1.3em;
      margin-bottom: 10px;
    }
    
    .ai-score .player-name {
      color: var(--ai);
      font-weight: bold;
      font-size: 1.3em;
      margin-bottom: 10px;
    }
    
    .score-value {
      font-size: 2.8em;
      font-weight: bold;
      background: rgba(0,0,0,0.1);
      padding: 10px 25px;
      border-radius: 10px;
      min-width: 80px;
      text-align: center;
    }
    
    .vs {
      font-size: 1.8em;
      font-weight: bold;
      color: var(--muted);
    }
    
    .results-section {
      display: flex;
      flex-direction: column;
      gap: 25px;
      margin: 20px 0;
    }
    
    .results-section h3 {
      color: var(--primary);
      margin-bottom: 15px;
      font-size: 1.3em;
      padding-bottom: 8px;
      border-bottom: 2px solid var(--border);
    }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 15px;
      margin-bottom: 10px;
    }
    
    .stat-card {
      background: var(--status-hover);
      padding: 18px;
      border-radius: 12px;
      text-align: center;
      transition: transform 0.3s ease, box-shadow 0.3s ease;
      border: 1px solid var(--border);
    }
    
    .stat-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 8px 20px rgba(0,0,0,0.15);
    }
    
    .stat-value {
      font-size: 2em;
      font-weight: bold;
      color: var(--primary);
      margin-bottom: 8px;
      text-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    
    .stat-label {
      font-size: 0.95em;
      color: var(--muted);
      font-weight: 500;
    }
    
    .words-container {
      max-height: 250px;
      overflow-y: auto;
      padding: 15px;
      background: var(--status-normal);
      border-radius: 12px;
      margin-bottom: 10px;
      border: 1px solid var(--border);
    }
    
    .words-list {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
    
    .word-item {
      background: var(--status-hover);
      padding: 12px 18px;
      border-radius: 10px;
      min-width: 140px;
      text-align: center;
      transition: transform 0.3s ease;
      border: 1px solid var(--border);
    }
    
    .word-item:hover {
      transform: translateY(-3px);
      box-shadow: 0 5px 15px rgba(0,0,0,0.1);
    }
    
    .word-text {
      font-weight: bold;
      color: var(--primary);
      display: block;
      margin-bottom: 8px;
      font-size: 1.1em;
    }
    
    .word-meaning {
      font-size: 0.85em;
      color: var(--muted);
      display: block;
      line-height: 1.4;
    }
    
    .word-details {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid var(--border);
    }
    
    .word-difficulty {
      font-size: 1.2em;
    }
    
    .no-words {
      text-align: center;
      color: var(--muted);
      padding: 30px;
      font-style: italic;
    }
    
    .lessons-list {
      background: var(--status-normal);
      padding: 20px;
      border-radius: 12px;
      margin-bottom: 10px;
      border: 1px solid var(--border);
    }
    
    .lessons-list ul {
      padding-right: 20px;
      margin: 0;
    }
    
    .lessons-list li {
      margin-bottom: 12px;
      padding-right: 30px;
      position: relative;
      line-height: 1.5;
    }
    
    .lessons-list li:before {
      content: "💡";
      position: absolute;
      right: 0;
      top: 0;
      font-size: 1.2em;
    }
    
    .stats-summary {
      background: var(--status-normal);
      padding: 20px;
      border-radius: 12px;
      border: 1px solid var(--border);
    }
    
    .stat-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid var(--border);
      align-items: center;
    }
    
    .stat-row:last-child {
      border-bottom: none;
    }
    
    .stat-row .stat-label {
      color: var(--text);
      font-weight: 500;
      font-size: 1em;
    }
    
    .stat-row .stat-value {
      font-weight: bold;
      color: var(--primary);
      font-size: 1.1em;
      text-shadow: none;
    }
    
    .final-message {
      text-align: center;
      padding: 25px;
      background: linear-gradient(135deg, rgba(0,0,0,0.05), rgba(0,0,0,0.1));
      border-radius: 12px;
      margin-top: 25px;
      font-size: 1.1em;
      border: 1px solid var(--border);
    }
    
    .draw-modal .final-message {
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(245, 158, 11, 0.05));
    }
    
    .loss-modal .final-message {
      background: linear-gradient(135deg, rgba(220, 38, 38, 0.1), rgba(220, 38, 38, 0.05));
    }
    
    .draw-modal .modal-footer, .loss-modal .modal-footer {
      display: flex;
      justify-content: center;
      gap: 20px;
      padding: 25px 30px;
      background: var(--status-normal);
      border-top: 1px solid var(--border);
    }
    
    .modal-btn {
      padding: 14px 30px;
      border: none;
      border-radius: 10px;
      font-size: 1.1em;
      font-weight: bold;
      cursor: pointer;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      min-width: 180px;
    }
    
    .modal-btn.primary {
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      color: white;
    }
    
    .modal-btn.primary:hover {
      background: linear-gradient(135deg, var(--primary-dark), var(--primary));
      transform: translateY(-3px);
      box-shadow: 0 8px 20px rgba(37, 99, 235, 0.3);
    }
    
    .modal-btn.secondary {
      background: linear-gradient(135deg, var(--muted), var(--text));
      color: white;
    }
    
    .modal-btn.secondary:hover {
      background: linear-gradient(135deg, var(--text), var(--muted));
      transform: translateY(-3px);
      box-shadow: 0 8px 20px rgba(0,0,0,0.2);
    }
    
    /* تخصيصات إضافية للخسارة */
    .loss-modal .score-display {
      background: linear-gradient(135deg, rgba(220, 38, 38, 0.1), rgba(220, 38, 38, 0.05));
    }
    
    /* تخصيصات إضافية للتعادل */
    .draw-modal .score-display {
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(245, 158, 11, 0.05));
    }
    
    /* شريط التمرير */
    .words-container::-webkit-scrollbar {
      width: 8px;
    }
    
    .words-container::-webkit-scrollbar-track {
      background: var(--status-normal);
      border-radius: 4px;
    }
    
    .words-container::-webkit-scrollbar-thumb {
      background: var(--primary);
      border-radius: 4px;
    }
    
    .words-container::-webkit-scrollbar-thumb:hover {
      background: var(--primary-dark);
    }
    
    /* للشاشات الصغيرة */
    @media (max-width: 768px) {
      .draw-modal .modal-content, .loss-modal .modal-content {
        width: 95%;
        max-height: 90vh;
      }
      
      .score-display {
        flex-direction: column;
        gap: 20px;
        padding: 20px;
      }
      
      .vs {
        transform: rotate(90deg);
        margin: 10px 0;
      }
      
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
      
      .words-list {
        justify-content: center;
      }
      
      .modal-btn {
        min-width: 140px;
        padding: 12px 20px;
      }
      
      .modal-footer {
        flex-direction: column;
        gap: 15px;
      }
    }
    
    @media (max-width: 480px) {
      .stats-grid {
        grid-template-columns: 1fr;
      }
      
      .word-item {
        min-width: 100%;
      }
      
      .modal-btn {
        width: 100%;
      }
    }
  `;

  document.head.appendChild(style);
  console.log("✅ تم إضافة أنماط نوافذ التعادل والخسارة");
}

/* ==================== تحسينات إضافية وأنماط محسّنة للnew modals ==================== */
// يتم تطبيق الأنماط الجديدة تلقائياً عند استدعاء showDrawModalWithStats و showLossModalWithStats
// بفضل class "enhanced-modal" المضافة إلى النوافذ

function addEnhancedModalStyles() {
  const styleId = "enhanced-modals-styles";
  if (document.getElementById(styleId)) return;

  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = `
    /* ==================== Selectors enchantés pour les modales améliorées ==================== */
    
    .draw-modal.enhanced-modal, .loss-modal.enhanced-modal {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      background: linear-gradient(135deg, rgba(0, 0, 0, 0.8), rgba(0, 0, 0, 0.95));
      backdrop-filter: blur(8px);
      animation: fadeInBackdrop 0.4s ease;
    }
    
    @keyframes fadeInBackdrop {
      from { backdrop-filter: blur(0); background: rgba(0, 0, 0, 0); }
      to { backdrop-filter: blur(8px); background: linear-gradient(135deg, rgba(0, 0, 0, 0.8), rgba(0, 0, 0, 0.95)); }
    }
    
    .draw-modal.enhanced-modal.active, .loss-modal.enhanced-modal.active {
      display: flex;
    }
    
    .draw-modal.enhanced-modal .modal-content, .loss-modal.enhanced-modal .modal-content {
      background: linear-gradient(135deg, var(--background), var(--background));
      color: var(--text);
      border-radius: 24px;
      width: 90%;
      max-width: 900px;
      max-height: 88vh;
      overflow-y: auto;
      box-shadow: 0 25px 50px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255,255,255,0.1);
      border: 1px solid rgba(255, 255, 255, 0.08);
      animation: modalSlideIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    
    @keyframes modalSlideIn {
      from {
        opacity: 0;
        transform: scale(0.9) translateY(-40px);
      }
      to {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }
    
    /* Headers styles */
    .modal-header.header-draw, .modal-header.header-loss {
      padding: 35px 40px;
      text-align: center;
      position: relative;
      overflow: hidden;
    }
    
    .modal-header.header-draw {
      background: linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #92400e 100%);
      box-shadow: 0 8px 32px rgba(245, 158, 11, 0.3);
    }
    
    .modal-header.header-loss {
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #7f1d1d 100%);
      box-shadow: 0 8px 32px rgba(239, 68, 68, 0.3);
    }
    
    .header-icon {
      font-size: 4rem;
      margin-bottom: 15px;
      display: inline-block;
      animation: bounceIcon 2s ease-in-out infinite;
    }
    
    @keyframes bounceIcon {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-20px); }
    }
    
    .modal-header.header-draw h2, .modal-header.header-loss h2 {
      margin: 0;
      font-size: 2.2em;
      font-weight: 800;
      color: white;
      text-shadow: 0 4px 12px rgba(0,0,0,0.3);
      letter-spacing: -0.5px;
    }
    
    .modal-header.header-draw .modal-subtitle, .modal-header.header-loss .modal-subtitle {
      margin: 12px 0 0;
      opacity: 0.95;
      font-size: 1.15em;
      color: rgba(255, 255, 255, 0.9);
      font-weight: 500;
    }
    
    /* Score comparison styles */
    .score-comparison {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      gap: 30px;
      align-items: center;
      margin: 30px 0 40px;
      padding: 30px;
      background: linear-gradient(135deg, var(--status-hover), var(--status-normal));
      border-radius: 18px;
      border: 1px solid var(--border);
      box-shadow: 0 10px 30px rgba(0,0,0,0.1);
    }
    
    .score-section {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }
    
    .score-section.winner {
      transform: scale(1.05);
    }
    
    .player-badge {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin-bottom: 15px;
      position: relative;
    }
    
    .badge-icon {
      font-size: 3.5rem;
      margin-bottom: 10px;
      filter: drop-shadow(0 4px 8px rgba(0,0,0,0.2));
    }
    
    .player-name {
      font-size: 1.3em;
      font-weight: 700;
      margin-bottom: 5px;
    }
    
    .winner-label {
      font-size: 0.9em;
      background: linear-gradient(135deg, #fbbf24, #f59e0b);
      color: #78350f;
      padding: 4px 12px;
      border-radius: 20px;
      font-weight: 600;
      margin-top: 5px;
    }
    
    .score-value {
      font-size: 3.2em;
      font-weight: 900;
      margin-bottom: 12px;
      text-shadow: 0 4px 12px rgba(0,0,0,0.2);
      display: inline-block;
    }
    
    .vs-divider {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.8em;
      font-weight: 900;
      color: var(--muted);
      opacity: 0.4;
      min-height: 100px;
    }
    
    /* Section cards */
    .round-stats-card, .used-words-card, .player-stats-card, .lessons-card {
      background: linear-gradient(135deg, var(--status-hover), var(--status-normal));
      border-radius: 16px;
      padding: 0;
      border: 1px solid var(--border);
      box-shadow: 0 4px 12px rgba(0,0,0,0.08);
      overflow: hidden;
      transition: transform 0.3s ease, box-shadow 0.3s ease;
    }
    
    .round-stats-card:hover, .used-words-card:hover, .player-stats-card:hover, .lessons-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 24px rgba(0,0,0,0.15);
    }
    
    .section-header {
      padding: 18px 25px;
      background: linear-gradient(135deg, rgba(0,0,0,0.02), rgba(0,0,0,0.05));
      border-bottom: 1px solid var(--border);
    }
    
    .section-header h3 {
      margin: 0;
      color: var(--primary);
      font-size: 1.25em;
      font-weight: 700;
    }
    
    /* Enhanced stat cards */
    .stat-card.enhanced-stat {
      background: linear-gradient(135deg, var(--status-normal), var(--status-hover));
      padding: 20px 18px;
      border-radius: 14px;
      text-align: center;
      border: 1px solid var(--border);
      transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      cursor: pointer;
    }
    
    .stat-card.enhanced-stat:hover {
      transform: translateY(-8px) scale(1.05);
      box-shadow: 0 12px 24px rgba(37, 99, 235, 0.25);
      border-color: var(--primary);
    }
    
    .stat-icon {
      font-size: 1.8em;
      margin-bottom: 8px;
      display: block;
    }
    
    /* Words styling */
    .word-item {
      background: linear-gradient(135deg, var(--primary-soft), rgba(37, 99, 235, 0.05));
      padding: 14px 18px;
      border-radius: 12px;
      border: 1.5px solid var(--primary-light);
      text-align: center;
      transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      cursor: pointer;
      min-width: max-content;
    }
    
    .word-item:hover {
      transform: translateY(-6px) scale(1.05);
      box-shadow: 0 10px 25px rgba(37, 99, 235, 0.35);
      border-color: var(--primary);
      background: linear-gradient(135deg, var(--primary-light), rgba(37, 99, 235, 0.15));
    }
    
    /* Lessons styling */
    .lessons-list li {
      background: rgba(34, 197, 94, 0.05);
      border-left: 3px solid #22c55e;
      padding: 14px 20px 14px 45px;
      border-radius: 8px;
      transition: all 0.3s ease;
    }
    
    .lessons-list li:hover {
      background: rgba(34, 197, 94, 0.1);
      transform: translateX(5px);
    }
    
    /* Final message */
    .draw-message {
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.08), rgba(245, 158, 11, 0.03));
      color: #b45309;
    }
    
    .loss-message {
      background: linear-gradient(135deg, rgba(34, 197, 94, 0.08), rgba(34, 197, 94, 0.03));
      color: #15803d;
    }
    
    /* Enhanced buttons */
    .btn-play-again, .btn-exit {
      padding: 16px 32px;
      border: none;
      border-radius: 12px;
      font-size: 1.1em;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      min-width: 160px;
      letter-spacing: 0.5px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    
    .btn-play-again {
      background: linear-gradient(135deg, var(--primary), var(--primary-light));
      color: white;
    }
    
    .btn-play-again:hover {
      background: linear-gradient(135deg, var(--primary-light), var(--primary));
      transform: translateY(-4px);
      box-shadow: 0 12px 24px rgba(37, 99, 235, 0.4);
    }
    
    .btn-exit {
      background: linear-gradient(135deg, #6b7280, #4b5563);
      color: white;
    }
    
    .btn-exit:hover {
      background: linear-gradient(135deg, #4b5563, #6b7280);
      transform: translateY(-4px);
      box-shadow: 0 12px 24px rgba(107, 114, 128, 0.4);
    }
    
    .btn-icon {
      font-size: 1.3em;
    }
    
    /* Responsive styles */
    @media (max-width: 768px) {
      .score-comparison {
        grid-template-columns: 1fr;
        gap: 20px;
      }
      
      .draw-modal.enhanced-modal .modal-content, .loss-modal.enhanced-modal .modal-content {
        width: 95%;
      }
      
      .modal-header.header-draw, .modal-header.header-loss {
        padding: 25px 20px;
      }
      
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
      
      .modal-footer.footer-buttons {
        flex-direction: column;
      }
      
      .btn-play-again, .btn-exit {
        width: 100%;
        min-width: unset;
      }
    }
  `;

  document.head.appendChild(style);
}

// تطبيق الأنماط المحسّنة
setTimeout(addEnhancedModalStyles, 150);

function addEnhancedChallengeStyles() {
  const styleId = "enhanced-challenge-styles";
  if (document.getElementById(styleId)) return;

  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = `
    /* ==================== أنماط الكلمات المتعلمة المحسّنة ==================== */
    
    .learned-words-header {
      padding: 20px;
      background: linear-gradient(135deg, var(--primary-soft), rgba(37, 99, 235, 0.05));
      border-radius: 12px;
      margin-bottom: 20px;
      border: 1px solid var(--primary-light);
    }
    
    .header-stats {
      display: flex;
      justify-content: space-around;
      align-items: center;
      gap: 15px;
    }
    
    .stat-item {
      text-align: center;
      flex: 1;
    }
    
    .stat-number {
      font-size: 1.8em;
      font-weight: 900;
      color: var(--primary);
      display: block;
      margin-bottom: 5px;
    }
    
    .stat-text {
      font-size: 0.9em;
      color: var(--muted);
      font-weight: 600;
    }
    
    .stat-divider {
      width: 1px;
      height: 40px;
      background: var(--border);
    }
    
    /* شريط الفاتحة */
    .words-filter-bar {
      display: flex;
      gap: 10px;
      margin-bottom: 20px;
      justify-content: center;
      flex-wrap: wrap;
    }
    
    .filter-btn {
      padding: 10px 20px;
      border: 2px solid var(--border);
      background: transparent;
      border-radius: 20px;
      cursor: pointer;
      font-weight: 600;
      transition: all 0.3s ease;
      color: var(--text);
    }
    
    .filter-btn:hover {
      border-color: var(--primary);
      background: rgba(37, 99, 235, 0.05);
    }
    
    .filter-btn.active {
      border-color: var(--primary);
      background: var(--primary);
      color: white;
    }
    
    /* ==================== تخطيط البنية الجديدة ==================== */
    
    /* شريط الفلاتر المركز */
    .words-filter-bar {
      display: flex;
      gap: 10px;
      margin-bottom: 30px;
      justify-content: center;
      flex-wrap: wrap;
    }
    
    /* الحاوية الرئيسية - تقسيم عمودي */
    .learned-words-container {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 30px;
      align-items: start;
    }
    
    /* جزء الكلمات */
    .words-section {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    
    /* جزء الإحصائيات */
    .stats-section {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    
    /* رأس الأقسام */
    .section-header {
      margin: 0;
      font-size: 1.3em;
      font-weight: 700;
      color: var(--primary);
      padding-bottom: 12px;
      border-bottom: 2px solid var(--border);
    }
    
    /* شبكة الكلمات المحسّنة */
    .words-grid-enhanced {
      display: flex;
      flex-wrap: wrap;
      gap: 15px;
    }
    
    /* بطاقات الكلمات المحسّنة */
    .word-card-enhanced {
      background: linear-gradient(135deg, var(--status-hover), var(--status-normal));
      border-radius: 14px;
      border: 1px solid var(--border);
      overflow: hidden;
      transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      animation: cardSlideIn 0.4s ease;
      flex: 1 1 calc(25% - 12px);
      min-width: 200px;
      max-width: 280px;
    }
    
    @keyframes cardSlideIn {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    
    .word-card-enhanced:hover {
      transform: translateY(-8px);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.2);
      border-color: var(--primary);
    }
    
    .card-header-enhanced {
      padding: 16px;
      background: linear-gradient(135deg, rgba(37, 99, 235, 0.05), rgba(37, 99, 235, 0.02));
      border-bottom: 2px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
    }
    
    .word-title-section {
      flex: 1;
    }
    
    .word-text-large {
      font-size: 1.4em;
      font-weight: 800;
      color: var(--primary);
      margin-bottom: 8px;
      letter-spacing: 0.5px;
    }
    
    .word-meta {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    
    .player-badge {
      background: var(--player-color, var(--primary));
      color: white;
      padding: 4px 10px;
      border-radius: 16px;
      font-size: 0.85em;
      font-weight: 600;
      display: inline-block;
    }
    
    .difficulty-badge {
      padding: 8px 12px;
      border-radius: 10px;
      font-size: 0.9em;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 5px;
    }
    
    .difficulty-stars {
      display: inline-block;
    }
    
    /* محتوى البطاقة */
    .card-content-enhanced {
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .detail-item {
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }
    
    .detail-icon {
      font-size: 1.3em;
      flex-shrink: 0;
      margin-top: 2px;
    }
    
    .detail-text {
      flex: 1;
    }
    
    .detail-label {
      font-size: 0.85em;
      color: var(--muted);
      font-weight: 600;
      margin-bottom: 3px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .detail-value {
      font-size: 1em;
      color: var(--text);
      font-weight: 500;
      line-height: 1.4;
    }
    
    /* إحصائيات الصعوبة */
    .difficulty-stats-bar {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      padding: 20px;
      background: linear-gradient(135deg, var(--status-normal), var(--status-hover));
      border-radius: 14px;
      border: 1px solid var(--border);
    }
    
    .difficulty-stat {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 15px;
      background: linear-gradient(135deg, var(--player-color, var(--primary))15, transparent);
      border-radius: 10px;
      border-left: 4px solid var(--difficulty-color, var(--primary));
    }
    
    .difficulty-stat .stat-label {
      font-size: 0.9em;
      color: var(--muted);
      font-weight: 600;
      margin-bottom: 5px;
    }
    
    .difficulty-stat .stat-count {
      font-size: 1.8em;
      font-weight: 900;
      color: var(--difficulty-color, var(--primary));
    }
    
    /* ==================== أنماط الإحصائيات المحسّنة ==================== */
    
    .challenge-stats-enhanced {
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 25px;
    }
    
    .stats-grid-primary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 15px;
    }
    
    .stat-card-primary {
      background: linear-gradient(135deg, var(--status-hover), var(--status-normal));
      padding: 20px;
      border-radius: 14px;
      border: 1px solid var(--border);
      display: flex;
      gap: 15px;
      align-items: center;
      transition: all 0.3s ease;
    }
    
    .stat-card-primary:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
      border-color: var(--primary);
    }
    
    .stat-icon-primary {
      font-size: 2.2em;
      line-height: 1;
    }
    
    .stat-info-primary {
      flex: 1;
    }
    
    .stat-value-primary {
      font-size: 1.6em;
      font-weight: 900;
      color: var(--primary);
      margin-bottom: 3px;
    }
    
    .stat-label-primary {
      font-size: 0.85em;
      color: var(--muted);
      font-weight: 600;
    }
    
    /* قسم التقدم */
    .progress-section-enhanced {
      background: linear-gradient(135deg, var(--status-hover), var(--status-normal));
      padding: 20px;
      border-radius: 14px;
      border: 1px solid var(--border);
    }
    
    .section-title {
      margin: 0 0 20px 0;
      font-size: 1.2em;
      font-weight: 700;
      color: var(--primary);
    }
    
    /* تلخيص المباريات */
    .matches-summary {
      margin-bottom: 20px;
    }
    
    .match-stat {
      margin-bottom: 15px;
    }
    
    .match-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    
    .match-label {
      font-weight: 600;
      color: var(--text);
    }
    
    .match-value {
      font-size: 1.3em;
      font-weight: 900;
      color: var(--primary);
    }
    
    .match-progress-bar {
      height: 6px;
      background: var(--border);
      border-radius: 3px;
      overflow: hidden;
    }
    
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--primary), var(--primary-light));
      border-radius: 3px;
    }
    
    /* صف النتائج */
    .matches-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }
    
    .match-result {
      background: transparent;
      padding: 15px;
      border-radius: 12px;
      border: 2px solid var(--border);
      text-align: center;
      transition: all 0.3s ease;
    }
    
    .match-result:hover {
      transform: translateY(-3px);
      border-color: var(--primary);
    }
    
    .match-result.win:hover {
      background: rgba(16, 185, 129, 0.05);
    }
    
    .match-result.loss:hover {
      background: rgba(239, 68, 68, 0.05);
    }
    
    .match-result.draw:hover {
      background: rgba(245, 158, 11, 0.05);
    }
    
    .result-header {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }
    
    .result-icon {
      font-size: 1.5em;
    }
    
    .result-label {
      font-size: 0.9em;
      font-weight: 600;
      color: var(--text);
    }
    
    .result-value {
      font-size: 1.8em;
      font-weight: 900;
      color: var(--primary);
      margin-bottom: 5px;
    }
    
    .result-percentage {
      font-size: 0.85em;
      color: var(--muted);
      font-weight: 600;
      margin-bottom: 8px;
    }
    
    .result-bar {
      height: 6px;
      background: var(--border);
      border-radius: 3px;
      overflow: hidden;
    }
    
    .result-progress {
      height: 100%;
      border-radius: 3px;
      min-width: 2%;
    }
    
    /* الرسالة التحفيزية */
    .motivational-message {
      background: linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(37, 99, 235, 0.05));
      padding: 15px;
      border-radius: 12px;
      border-left: 4px solid var(--primary);
      text-align: center;
      display: flex;
      align-items: center;
      gap: 12px;
      flex-direction: column;
    }
    
    .message-icon {
      font-size: 2em;
      animation: bounce 2s ease-in-out infinite;
    }
    
    @keyframes bounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-10px); }
    }
    
    .message-text {
      margin: 0;
      font-weight: 600;
      color: var(--text);
      font-size: 1.05em;
    }
    
    /* ==================== أنماط النماذج الجديدة (الخسارة والتعادل) ==================== */
    
    /* حاوية النتائج الرئيسية */
    .modal-results-container {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 25px;
      margin: 25px 0;
      align-items: start;
    }
    
    /* جزء الكلمات في النموذج */
    .results-words-section {
      display: flex;
      flex-direction: column;
      gap: 15px;
    }
    
    /* جزء الإحصائيات في النموذج */
    .results-stats-section {
      display: flex;
      flex-direction: column;
      gap: 15px;
    }
    
    /* الكلمات في النموذج */
    .words-in-modal {
      min-height: 150px;
    }
    
    .words-in-modal-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
    
    /* بطاقة الكلمة في النموذج */
    .word-modal-card {
      background: linear-gradient(135deg, var(--status-hover), var(--status-normal));
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px;
      flex: 1 1 calc(50% - 6px);
      min-width: 150px;
      max-width: 200px;
      transition: all 0.3s ease;
    }
    
    .word-modal-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
      border-color: var(--primary);
    }
    
    .word-modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }
    
    .word-modal-text {
      font-size: 1.2em;
      font-weight: 700;
      color: var(--primary);
      flex: 1;
    }
    
    .difficulty-badge-modal {
      padding: 4px 8px;
      border-radius: 8px;
      font-size: 0.85em;
      font-weight: 600;
      white-space: nowrap;
    }
    
    .word-modal-details {
      font-size: 0.9em;
      color: var(--muted);
      line-height: 1.4;
    }
    
    .detail-line {
      display: flex;
      gap: 5px;
      margin-bottom: 3px;
    }
    
    .detail-line .label {
      font-weight: 600;
      color: var(--text);
      min-width: 45px;
    }
    
    .detail-line .value {
      color: var(--text);
      flex: 1;
    }
    
    /* بطاقات الإحصائيات الصغيرة في النموذج */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      margin-bottom: 20px;
    }
    
    .stat-card-modal {
      background: linear-gradient(135deg, var(--status-hover), var(--status-normal));
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 15px;
      text-align: center;
      transition: all 0.3s ease;
    }
    
    .stat-card-modal:hover {
      transform: translateY(-3px);
      box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
      border-color: var(--primary);
    }
    
    .stat-icon-modal {
      font-size: 1.8em;
      margin-bottom: 8px;
      display: block;
    }
    
    .stat-value-modal {
      font-size: 1.6em;
      font-weight: 900;
      color: var(--primary);
      margin-bottom: 3px;
      display: block;
    }
    
    .stat-label-modal {
      font-size: 0.85em;
      color: var(--muted);
      font-weight: 600;
      display: block;
    }
    
    /* إحصائيات اللاعب في النموذج */
    .player-stats-extended {
      margin-bottom: 15px;
    }
    
    .stats-rows-modal {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    
    .stat-row-modal {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      background: linear-gradient(135deg, var(--status-hover), var(--status-normal));
      border-radius: 10px;
      border: 1px solid var(--border);
    }
    
    .stat-label-row {
      font-weight: 600;
      color: var(--text);
      font-size: 0.95em;
    }
    
    .stat-value-row {
      font-size: 1.4em;
      font-weight: 900;
      color: var(--primary);
    }
    
    .stat-value-row.stat-win {
      color: #10b981;
    }
    
    .stat-value-row.stat-loss {
      color: #ef4444;
    }
    
    .stat-value-row.stat-draw {
      color: #f59e0b;
    }
    
    /* رسائل تحفيزية في النماذج */
    .final-message {
      background: linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(37, 99, 235, 0.05));
      padding: 15px;
      border-radius: 12px;
      border-left: 4px solid var(--primary);
      text-align: center;
    }
    
    .final-message.draw-message {
      border-left-color: #f59e0b;
    }
    
    .final-message.loss-message {
      border-left-color: #ef4444;
    }
    
    /* Responsive للنماذج */
    @media (max-width: 1200px) {
      .modal-results-container {
        grid-template-columns: 1fr 1fr;
        gap: 20px;
      }
    }
    
    @media (max-width: 768px) {
      .modal-results-container {
        grid-template-columns: 1fr;
        gap: 20px;
      }
      
      .words-in-modal-grid {
        gap: 10px;
      }
      
      .word-modal-card {
        flex: 1 1 calc(50% - 5px);
        min-width: 140px;
        max-width: 160px;
      }
      
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
      }
      
      .stat-card-modal {
        padding: 12px;
        font-size: 0.95em;
      }
      
      .stat-icon-modal {
        font-size: 1.5em;
        margin-bottom: 5px;
      }
      
      .stat-value-modal {
        font-size: 1.4em;
      }
      
      .stat-label-modal {
        font-size: 0.8em;
      }
    }
    
    @media (max-width: 480px) {
      .modal-results-container {
        grid-template-columns: 1fr;
      }
      
      .words-in-modal-grid {
        flex-direction: column;
      }
      
      .word-modal-card {
        flex: 1 1 100%;
        max-width: 100%;
        min-width: 100%;
      }
      
      .stats-grid {
        grid-template-columns: 1fr;
      }
      
      .stat-row-modal {
        padding: 10px;
      }
      
      .stat-label-row {
        font-size: 0.9em;
      }
      
      .stat-value-row {
        font-size: 1.2em;
      }
    }
    
    /* الحالة الفارغة */
    .empty-state {
      text-align: center;
      padding: 40px 20px;
      color: var(--muted);
    }
    
    .empty-icon {
      font-size: 3em;
      margin-bottom: 15px;
      display: block;
    }
    
    /* Responsive */
    @media (max-width: 1200px) {
      .learned-words-container {
        grid-template-columns: 1.5fr 1fr;
      }
      
      .word-card-enhanced {
        flex: 1 1 calc(33.333% - 12px);
        min-width: 180px;
        max-width: 240px;
      }
    }
    
    @media (max-width: 1024px) {
      .learned-words-container {
        grid-template-columns: 1fr;
      }
      
      .word-card-enhanced {
        flex: 1 1 calc(25% - 12px);
        min-width: 160px;
      }
    }
    
    @media (max-width: 768px) {
      .learned-words-container {
        grid-template-columns: 1fr;
        gap: 20px;
      }
      
      .word-card-enhanced {
        flex: 1 1 calc(33.333% - 12px);
        min-width: 150px;
        max-width: 200px;
      }
      
      .matches-row {
        grid-template-columns: 1fr;
      }
      
      .stats-grid-primary {
        grid-template-columns: repeat(2, 1fr);
      }
      
      .header-stats {
        flex-wrap: wrap;
        gap: 10px;
      }
      
      .stat-divider {
        display: none;
      }
      
      .difficulty-stats-bar {
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        padding: 15px;
      }
      
      .card-content-enhanced {
        padding: 12px;
        gap: 8px;
      }
      
      .detail-item {
        gap: 8px;
      }
      
      .word-text-large {
        font-size: 1.2em;
      }
    }
    
    @media (max-width: 480px) {
      .learned-words-container {
        grid-template-columns: 1fr;
      }
      
      .word-card-enhanced {
        flex: 1 1 100%;
        min-width: 100%;
        max-width: 100%;
      }
      
      .words-filter-bar {
        flex-direction: column;
      }
      
      .filter-btn {
        width: 100%;
      }
      
      .section-header {
        font-size: 1.1em;
      }
      
      .learned-words-header {
        padding: 15px;
      }
      
      .header-stats {
        flex-direction: column;
        gap: 12px;
      }
      
      .stat-item {
        padding: 10px 0;
      }
      
      .difficulty-stats-bar {
        grid-template-columns: 1fr;
        gap: 8px;
        padding: 12px;
      }
      
      .difficulty-stat {
        padding: 12px;
      }
      
      .stat-number {
        font-size: 1.4em;
      }
    }
  `;

  document.head.appendChild(style);
}

// تطبيق الأنماط المحسّنة للتحدي
setTimeout(addEnhancedChallengeStyles, 200);

// إضافة الأنماط عند التهيئة
setTimeout(addDrawLossModalStyles, 100);

// إضافة الأنماط المحسنة
setTimeout(addEnhancedStyles, 100);

// إضافة أنماط النوافذ الجديدة
setTimeout(addDrawLossModalStyles, 100);

// ================== دالة إنشاء عرض الإحصائيات المحسّن مع Charts ==================
/**
 * إنشاء HTML محسّن للإحصائيات مع charts بصرية
 */
function createEnhancedStatsDisplayHTML(stats, resultType) {
  const totalGames =
    gameData.humanStats.totalWins +
    gameData.humanStats.totalLosses +
    gameData.humanStats.totalDraws;
  const winRate =
    totalGames > 0
      ? Math.round((gameData.humanStats.totalWins / totalGames) * 100)
      : 0;

  // حساب الزوايا للـ pie chart
  const winAngle = (gameData.humanStats.totalWins / totalGames) * 360;
  const lossAngle = (gameData.humanStats.totalLosses / totalGames) * 360;
  const drawAngle = (gameData.humanStats.totalDraws / totalGames) * 360;

  // الألوان
  const winColor = "#5fa87d"; // أخضر
  const lossColor = "#c96b6b"; // أحمر
  const drawColor = "#d6a254"; // ذهبي

  return `
    <div class="enhanced-stats-container">
      <!-- الجزء الأول: إحصائيات الجولة الحالية -->
      <div class="current-round-stats">
        <h3 class="stats-title">📊 إحصائيات هذه الجولة</h3>
        <div class="round-stats-grid">
          <div class="stat-card performance-accuracy">
            <div class="stat-icon">🎯</div>
            <div class="stat-content">
              <div class="stat-value">${Math.round(stats.accuracy || 0)}%</div>
              <div class="stat-label">دقة الإجابة</div>
              <div class="progress-bar">
                <div class="progress-fill" style="width: ${stats.accuracy || 0}%; background: ${stats.accuracy >= 80 ? "#5fa87d" : stats.accuracy >= 60 ? "#f59e0b" : "#c96b6b"};"></div>
              </div>
            </div>
          </div>
          
          <div class="stat-card performance-speed">
            <div class="stat-icon">⚡</div>
            <div class="stat-content">
              <div class="stat-value">${stats.responseTime || 0}s</div>
              <div class="stat-label">متوسط السرعة</div>
              <div class="progress-bar">
                <div class="progress-fill" style="width: ${Math.min(((20 - (stats.responseTime || 0)) / 20) * 100, 100)}%; background: #3f7fbf;"></div>
              </div>
            </div>
          </div>
          
          <div class="stat-card performance-level">
            <div class="stat-icon">🎖️</div>
            <div class="stat-content">
              <div class="stat-value">Level ${stats.level || 1}</div>
              <div class="stat-label">مستواك الحالي</div>
              <div class="xp-bar">
                <div class="xp-fill" style="width: ${(stats.xp || 0) % 100}%;"></div>
              </div>
              <div class="xp-text">${(stats.xp || 0) % 100}/100 XP</div>
            </div>
          </div>
          
          <div class="stat-card performance-score">
            <div class="stat-icon">⭐</div>
            <div class="stat-content">
              <div class="stat-value">${stats.score || 0}</div>
              <div class="stat-label">نقاطك</div>
              <div class="score-meter">
                <span class="score-indicator" style="background: ${resultType === "win" ? "#5fa87d" : resultType === "lose" ? "#c96b6b" : "#d6a254"};"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- الجزء الثاني: إحصائيات جميع الجولات -->
      <div class="overall-stats">
        <h3 class="stats-title">📈 إحصائياتك الإجمالية</h3>
        
        <div class="stats-layout">
          <!-- الـ Pie Chart -->
          <div class="pie-chart-container">
            <svg class="pie-chart" viewBox="0 0 100 100">
              <!-- دائرة الخلفية -->
              <circle cx="50" cy="50" r="45" fill="none" stroke="#e5e7eb" stroke-width="12"/>
              
              <!-- قطاع الفوز -->
              ${
                totalGames > 0
                  ? `
              <circle cx="50" cy="50" r="45" fill="none" stroke="${winColor}" stroke-width="12"
                      stroke-dasharray="${winAngle} ${360}"
                      transform="rotate(-90 50 50)"
                      style="transition: all 0.5s ease;"/>
              `
                  : ""
              }
              
              <!-- قطاع الخسارة -->
              ${
                totalGames > 0 && gameData.humanStats.totalLosses > 0
                  ? `
              <circle cx="50" cy="50" r="45" fill="none" stroke="${lossColor}" stroke-width="12"
                      stroke-dasharray="${lossAngle} ${360}"
                      transform="rotate(${winAngle - 90} 50 50)"
                      style="transition: all 0.5s ease;"/>
              `
                  : ""
              }
              
              <!-- قطاع التعادل -->
              ${
                totalGames > 0 && gameData.humanStats.totalDraws > 0
                  ? `
              <circle cx="50" cy="50" r="45" fill="none" stroke="${drawColor}" stroke-width="12"
                      stroke-dasharray="${drawAngle} ${360}"
                      transform="rotate(${winAngle + lossAngle - 90} 50 50)"
                      style="transition: all 0.5s ease;"/>
              `
                  : ""
              }
              
              <!-- دائرة الوسط -->
              <circle cx="50" cy="50" r="30" fill="white"/>
              <text x="50" y="50" text-anchor="middle" dy="0.3em" class="pie-center-text">
                ${winRate}%
              </text>
              <text x="50" y="60" text-anchor="middle" dy="0.3em" class="pie-center-label">
                نسبة الفوز
              </text>
            </svg>
            
            <!-- وسيلة الإيضاح -->
            <div class="chart-legend">
              <div class="legend-item win">
                <span class="legend-color"></span>
                <span class="legend-text">فوز: ${gameData.humanStats.totalWins}</span>
              </div>
              <div class="legend-item loss">
                <span class="legend-color"></span>
                <span class="legend-text">خسارة: ${gameData.humanStats.totalLosses}</span>
              </div>
              <div class="legend-item draw">
                <span class="legend-color"></span>
                <span class="legend-text">تعادل: ${gameData.humanStats.totalDraws}</span>
              </div>
            </div>
          </div>
          
          <!-- إحصائيات التفصيل -->
          <div class="stats-details">
            <div class="detail-stat">
              <div class="detail-header">
                <span class="detail-icon">🎮</span>
                <span class="detail-name">إجمالي المباريات</span>
              </div>
              <div class="detail-value">${totalGames}</div>
              <div class="detail-bar total">
                <div style="width: 100%;"></div>
              </div>
            </div>
            
            <div class="detail-stat">
              <div class="detail-header">
                <span class="detail-icon">🏆</span>
                <span class="detail-name">المباريات المربحة</span>
              </div>
              <div class="detail-value win-value">${gameData.humanStats.totalWins}</div>
              <div class="detail-bar win-bar">
                <div style="width: ${totalGames > 0 ? (gameData.humanStats.totalWins / totalGames) * 100 : 0}%; background: ${winColor};"></div>
              </div>
            </div>
            
            <div class="detail-stat">
              <div class="detail-header">
                <span class="detail-icon">😢</span>
                <span class="detail-name">المباريات المخسورة</span>
              </div>
              <div class="detail-value loss-value">${gameData.humanStats.totalLosses}</div>
              <div class="detail-bar loss-bar">
                <div style="width: ${totalGames > 0 ? (gameData.humanStats.totalLosses / totalGames) * 100 : 0}%; background: ${lossColor};"></div>
              </div>
            </div>
            
            <div class="detail-stat">
              <div class="detail-header">
                <span class="detail-icon">🤝</span>
                <span class="detail-name">المباريات المتعادلة</span>
              </div>
              <div class="detail-value draw-value">${gameData.humanStats.totalDraws}</div>
              <div class="detail-bar draw-bar">
                <div style="width: ${totalGames > 0 ? (gameData.humanStats.totalDraws / totalGames) * 100 : 0}%; background: ${drawColor};"></div>
              </div>
            </div>
            
            <div class="detail-stat highlight">
              <div class="detail-header">
                <span class="detail-icon">👑</span>
                <span class="detail-name">أعلى نقاط</span>
              </div>
              <div class="detail-value">${gameData.humanStats.highestScore || 0}</div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- الجزء الثالث: رسالة تحفيز -->
      <div class="motivation-message ${resultType}">
        <div class="message-emoji">${resultType === "win" ? "🎉" : resultType === "lose" ? "💪" : "👏"}</div>
        <div class="message-content">
          ${
            resultType === "win"
              ? `<p class="message-main">تهانينا! أنت بطل! 🏆</p><p class="message-sub">استمر في هذا الأداء الرائع!</p>`
              : resultType === "lose"
                ? `<p class="message-main">لا تستسلم! 💪</p><p class="message-sub">كل محاولة تقربك من النجاح!</p>`
                : `<p class="message-main">أداء متوازن! 🌟</p><p class="message-sub">حاول الفوز في المرة القادمة!</p>`
          }
        </div>
      </div>
      
      <!-- ✅ تحليل الأداء المحسّن من نافذة الفوز الأولى -->
      <div class="performance-analysis-section" style="margin-top: 25px; padding-top: 20px; border-top: 2px solid var(--border);">
        <h4 class="section-title">🎯 تحليل أدائك الكامل في هذه المباراة</h4>
        ${performanceAnalyticsHTML}
      </div>
    </div>
  `;
}

// ================== دوال حساب وعرض تحليل الأداء ==================
/**
 * حساب إحصائيات الأداء للاعب
 */
function calculatePlayerPerformanceStats() {
  // حساب الإحصائيات بناءً على البيانات المتوفرة
  const stats = {
    totalScore: gameData.humanPoints,
    aiScore: gameData.aiPoints,
    correctAnswers: gameData.humanStats?.correctAnswers || 0,
    wrongAnswers: gameData.humanStats?.wrongAnswers || 0,
    totalAnswers:
      (gameData.humanStats?.correctAnswers || 0) +
      (gameData.humanStats?.wrongAnswers || 0),
    accuracy:
      gameData.humanStats?.totalAnswers > 0
        ? Math.round(
            ((gameData.humanStats?.correctAnswers || 0) /
              gameData.humanStats?.totalAnswers) *
              100,
          )
        : 0,
    averageResponseTime: gameData.humanStats?.averageResponseTime || 0,
    consecutiveWins: gameData.humanStats?.consecutiveWins || 0,
    totalWins: gameData.humanStats?.totalWins || 0,
    totalLosses: gameData.humanStats?.totalLosses || 0,
    currentLevel: gameData.levelSystem?.human?.level || 1,
    currentXP: gameData.levelSystem?.human?.xp || 0,
  };

  return stats;
}

/**
 * إنشاء HTML لعرض تحليل الأداء بتصميم احترافي مع رسوم بيانية ديناميكية
 */
function createPerformanceAnalyticsHTML(stats, resultType) {
  // تحديد الألوان بناءً على نوع النتيجة
  let resultColor = "#3f7fbf"; // أزرق
  let resultTitle = "📊 تحليل الأداء";

  if (resultType === "win") {
    resultColor = "#5fa87d"; // أخضر
    resultTitle = "🏆 تحليل الأداء - فوز!";
  } else if (resultType === "lose") {
    resultColor = "#c96b6b"; // أحمر
    resultTitle = "📊 تحليل الأداء - محاولة أخرى!";
  } else if (resultType === "draw") {
    resultColor = "#d6a254"; // ذهبي
    resultTitle = "⚖️ تحليل الأداء - تعادل!";
  }

  const accuracyClass =
    stats.accuracy >= 80
      ? "excellent"
      : stats.accuracy >= 60
        ? "good"
        : "needs-improvement";

  // generate unique IDs for charts
  const chartId1 = `matchResultsChart_${Date.now()}`;
  const chartId2 = `accuracyChart_${Date.now()}`;
  const chartId3 = `performanceChart_${Date.now()}`;

  return `
    <div class="performance-analytics-container" style="margin-top: 20px; border-radius: 12px; background: linear-gradient(135deg, rgba(63, 127, 191, 0.05), rgba(95, 168, 125, 0.05)); padding: 20px; border: 2px solid ${resultColor}15;">
      <div class="analytics-header" style="text-align: center; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 2px solid ${resultColor}30;">
        <h3 style="color: ${resultColor}; margin: 0; font-size: 1.3em; font-weight: bold;">${resultTitle}</h3>
      </div>
      
      <div class="analytics-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 20px;">
        <!-- البطاقة الأولى: الدقة -->
        <div class="stat-card accuracy-card ${accuracyClass}" style="background: linear-gradient(135deg, rgba(95, 168, 125, 0.1), transparent); border-radius: 10px; padding: 15px; text-align: center; border: 2px solid #5fa87d30;">
          <div style="font-size: 2em; margin-bottom: 5px;">🎯</div>
          <div style="color: var(--muted); font-size: 0.9em; margin-bottom: 5px;">دقة الإجابة</div>
          <div style="color: #5fa87d; font-size: 1.8em; font-weight: bold;">${stats.accuracy}%</div>
          <div style="font-size: 0.8em; color: var(--muted); margin-top: 5px;">${stats.correctAnswers}/${stats.totalAnswers}</div>
        </div>
        
        <!-- البطاقة الثانية: سرعة الاستجابة -->
        <div class="stat-card response-card" style="background: linear-gradient(135deg, rgba(63, 127, 191, 0.1), transparent); border-radius: 10px; padding: 15px; text-align: center; border: 2px solid #3f7fbf30;">
          <div style="font-size: 2em; margin-bottom: 5px;">⚡</div>
          <div style="color: var(--muted); font-size: 0.9em; margin-bottom: 5px;">متوسط الوقت</div>
          <div style="color: #3f7fbf; font-size: 1.8em; font-weight: bold;">
            ${stats.averageResponseTime > 0 ? stats.averageResponseTime.toFixed(1) : "-"}<span style="font-size: 0.6em;">ث</span>
          </div>
          <div style="font-size: 0.8em; color: var(--muted); margin-top: 5px;">لكل إجابة</div>
        </div>
        
        <!-- البطاقة الثالثة: المستوى الحالي -->
        <div class="stat-card level-card" style="background: linear-gradient(135deg, rgba(139, 107, 191, 0.1), transparent); border-radius: 10px; padding: 15px; text-align: center; border: 2px solid #8a6bbf30;">
          <div style="font-size: 2em; margin-bottom: 5px;">📈</div>
          <div style="color: var(--muted); font-size: 0.9em; margin-bottom: 5px;">مستواك</div>
          <div style="color: #8a6bbf; font-size: 1.8em; font-weight: bold;">المستوى ${stats.currentLevel}</div>
          <div style="font-size: 0.8em; color: var(--muted); margin-top: 5px;">${stats.currentXP} XP</div>
        </div>
        
        <!-- البطاقة الرابعة: الإحصائيات العامة -->
        <div class="stat-card general-card" style="background: linear-gradient(135deg, rgba(214, 163, 84, 0.1), transparent); border-radius: 10px; padding: 15px; text-align: center; border: 2px solid #d6a25430;">
          <div style="font-size: 2em; margin-bottom: 5px;">🎪</div>
          <div style="color: var(--muted); font-size: 0.9em; margin-bottom: 5px;">الانتصارات</div>
          <div style="color: #d6a254; font-size: 1.8em; font-weight: bold;">${stats.totalWins}</div>
          <div style="font-size: 0.8em; color: var(--muted); margin-top: 5px;">من أصل ${stats.totalWins + stats.totalLosses}</div>
        </div>
      </div>

      <!-- ✅ قسم الرسوم البيانية الديناميكية -->
      <div class="charts-section" style="margin-top: 25px;">
        
        <!-- الرسم البياني الأول: نسب نتائج المباريات (Pie Chart) -->
        <div class="chart-container" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; margin-bottom: 30px;">
          <div style="background: rgba(255, 255, 255, 0.3); border-radius: 12px; padding: 15px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <h4 style="text-align: center; margin-bottom: 15px; color: ${resultColor}; font-weight: bold;">📊 نسبة نتائج المباريات</h4>
            <canvas id="${chartId1}" style="max-height: 250px;"></canvas>
          </div>
          
          <!-- الرسم البياني الثاني: مقارنة الإجابات الصحيحة والخاطئة -->
          <div style="background: rgba(255, 255, 255, 0.3); border-radius: 12px; padding: 15px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <h4 style="text-align: center; margin-bottom: 15px; color: ${resultColor}; font-weight: bold;">✅ دقة الإجابات</h4>
            <canvas id="${chartId2}" style="max-height: 250px;"></canvas>
          </div>

          <!-- الرسم البياني الثالث: أداء عام -->
          <div style="background: rgba(255, 255, 255, 0.3); border-radius: 12px; padding: 15px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <h4 style="text-align: center; margin-bottom: 15px; color: ${resultColor}; font-weight: bold;">🎯 الأداء العام</h4>
            <canvas id="${chartId3}" style="max-height: 250px;"></canvas>
          </div>
        </div>
      </div>
      
      <!-- شريط التقدم البصري -->
      <div class="progress-visual" style="margin-top: 15px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 0.9em;">
          <span style="color: var(--muted);">الأداء العام</span>
          <span style="color: ${resultColor}; font-weight: bold;">${((stats.correctAnswers / Math.max(stats.totalAnswers, 1)) * 100).toFixed(0)}%</span>
        </div>
        <div style="width: 100%; height: 8px; background: rgba(0, 0, 0, 0.1); border-radius: 10px; overflow: hidden;">
          <div style="width: ${(stats.correctAnswers / Math.max(stats.totalAnswers, 1)) * 100}%; height: 100%; background: linear-gradient(90deg, ${resultColor}, ${resultColor}dd); border-radius: 10px; transition: width 0.6s ease-out;"></div>
        </div>
      </div>
      
      <!-- الملاحظات والنصائح -->
      <div class="performance-feedback" style="margin-top: 15px; padding: 12px; background: rgba(255, 255, 255, 0.5); border-radius: 8px; font-size: 0.95em; color: var(--text);">
        ${
          stats.accuracy >= 80
            ? "<strong>🌟 أداء ممتاز!</strong> - أنت تحسنت كثيراً! استمر في هذا المستوى الرائع!"
            : stats.accuracy >= 60
              ? "<strong>👍 أداء جيد!</strong> - تقدم جيد! حاول التركيز أكثر على الأسئلة الصعبة."
              : "<strong>💪 استمر في المحاولة!</strong> - الممارسة تجعلك أفضل! جرب حل المزيد من الأسئلة."
        }
      </div>

      <!-- Script لإنشاء الرسوم البيانية -->
      <script>
        setTimeout(() => {
          try {
            // الرسم البياني الأول: نسب نتائج المباريات
            const ctx1 = document.getElementById("${chartId1}");
            if (ctx1) {
              new Chart(ctx1, {
                type: 'doughnut',
                data: {
                  labels: ['انتصارات 🏆', 'خسائر 😢', 'تعادلات ⚖️'],
                  datasets: [{
                    data: [
                      ${stats.totalWins},
                      ${stats.totalLosses},
                      ${gameData.humanStats?.totalDraws || 0}
                    ],
                    backgroundColor: ['#10b981', '#ef4444', '#f59e0b'],
                    borderColor: ['#059669', '#dc2626', '#d97706'],
                    borderWidth: 2
                  }]
                },
                options: {
                  responsive: true,
                  maintainAspectRatio: true,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { font: { size: 12 } }
                    }
                  }
                }
              });
            }

            // الرسم البياني الثاني: مقارنة الإجابات الصحيحة والخاطئة
            const ctx2 = document.getElementById("${chartId2}");
            if (ctx2) {
              new Chart(ctx2, {
                type: 'bar',
                data: {
                  labels: ['صحيحة ✅', 'خاطئة ❌'],
                  datasets: [{
                    label: 'عدد الإجابات',
                    data: [${stats.correctAnswers}, ${stats.wrongAnswers}],
                    backgroundColor: ['#5fa87d', '#c96b6b'],
                    borderColor: ['#4a8a6c', '#a85555'],
                    borderWidth: 2
                  }]
                },
                options: {
                  indexAxis: 'y',
                  responsive: true,
                  maintainAspectRatio: true,
                  plugins: {
                    legend: { display: false }
                  },
                  scales: {
                    x: { beginAtZero: true }
                  }
                }
              });
            }

            // الرسم البياني الثالث: أداء عام (Radar Chart)
            const ctx3 = document.getElementById("${chartId3}");
            if (ctx3) {
              new Chart(ctx3, {
                type: 'radar',
                data: {
                  labels: ['الدقة', 'السرعة', 'المستوى', 'الإحصائيات'],
                  datasets: [{
                    label: 'أدائك',
                    data: [
                      ${stats.accuracy},
                      Math.min(100, Math.round((10 / Math.max(stats.averageResponseTime, 0.1)) * 10)),
                      (${stats.currentLevel} * 10),
                      Math.round((${stats.totalWins} / Math.max(${stats.totalWins} + ${stats.totalLosses}, 1)) * 100)
                    ],
                    borderColor: '${resultColor}',
                    backgroundColor: '${resultColor}33',
                    borderWidth: 2,
                    fill: true
                  }]
                },
                options: {
                  responsive: true,
                  maintainAspectRatio: true,
                  plugins: {
                    legend: { display: true, position: 'bottom' }
                  },
                  scales: {
                    r: {
                      beginAtZero: true,
                      max: 100
                    }
                  }
                }
              });
            }
          } catch (e) {
            console.warn('⚠️ خطأ في رسم الرسوم البيانية:', e);
          }
        }, 100);
      </script>
    </div>
  `;
}

// ================== تعديل دالة showResults ==================
function showResults(type, winner = null) {
  console.log(`🎭 عرض نتائج: ${type} (الفائز: ${winner})`);

  // تسجيل الإحصائيات بناءً على النتيجة
  if (type === "win") {
    // تسجيل فوز اللاعب
    gameData.humanStats.totalWins++;
    gameData.humanStats.consecutiveWins++;
    gameData.aiStats.totalLosses++;
    gameData.humanStats.gamesPlayed++;
    gameData.aiStats.gamesPlayed++;

    // تحديث إحصائيات اليوم
    gameData.dailyStats.gamesPlayedToday++;
    gameData.dailyStats.winsToday++;

    // إضافة XP للفوز
    const baseXP = Math.floor(
      gameData.humanPoints * (0.5 + gameData.levelSystem.human.level * 0.02),
    );
    const winBonus = Math.floor(
      gameData.humanPoints * (0.1 + gameData.levelSystem.human.level * 0.01),
    );
    const totalXPGained = baseXP + winBonus;

    addXP(
      "human",
      totalXPGained,
      `الفوز بالمباراة (المستوى ${gameData.levelSystem.human.level})`,
    );
  } else if (type === "lose") {
    // تسجيل خسارة اللاعب
    gameData.humanStats.totalLosses++;
    gameData.humanStats.consecutiveWins = 0;
    gameData.aiStats.totalWins++;
    gameData.humanStats.gamesPlayed++;
    gameData.aiStats.gamesPlayed++;

    // تحديث إحصائيات اليوم
    gameData.dailyStats.gamesPlayedToday++;

    // خسارة XP للبشري
    const xpLoss = Math.max(
      5,
      Math.floor(10 - gameData.levelSystem.human.level * 0.5),
    );
    loseXP("human", xpLoss, "الهزيمة في المباراة");
  } else if (type === "draw") {
    // تسجيل تعادل
    gameData.humanStats.totalDraws++;
    gameData.aiStats.totalDraws++;
    gameData.humanStats.consecutiveWins = 0;
    gameData.humanStats.gamesPlayed++;
    gameData.aiStats.gamesPlayed++;

    // تحديث إحصائيات اليوم
    gameData.dailyStats.gamesPlayedToday++;

    // XP أقل للتعادل
    const drawXP = Math.floor(5 + gameData.levelSystem.human.level * 0.5);
    addXP("human", drawXP, "التعادل في المباراة");
    addXP("ai", drawXP, "التعادل في المباراة");
  }

  // حفظ الإحصائيات في LocalStorage
  saveProgressToLocalStorage();

  // إيقاف أي مؤقتات صوتية
  SoundManager.stopAllSounds();

  // تشغيل الصوت المناسب
  if (type === "win") {
    SoundManager.playWin();
  } else if (type === "lose") {
    SoundManager.playLose();
  } else if (type === "draw") {
    SoundManager.playDraw();
  }

  // حذف أي نوافذ نشطة سابقة
  document.querySelectorAll(".modal.active").forEach((modal) => {
    modal.classList.remove("active");
  });

  // إخفاء لوحات اللاعبين
  if (elements.humanPanel) elements.humanPanel.style.opacity = "0.3";
  if (elements.aiPanel) elements.aiPanel.style.opacity = "0.3";

  // بناء على النوع، نستخدم النوافذ المناسبة
  if (type === "win") {
    // للفوز، نستخدم النافذة العادية مع العد التنازلي للتحدي النهائي
    const modal = createResultsModal(type, winner);
    modal.classList.add("active");
    setupWinModal(modal);
  } else if (type === "lose") {
    // للخسارة، نستخدم نافذة الخسارة المخصصة
    showLossModalWithStats();
  } else if (type === "draw") {
    // للتعادل، نستخدم نافذة التعادل المخصصة
    showDrawModalWithStats();
  }
}

// ================== إعداد نافذة الفوز ==================
function setupWinModal(modal) {
  let countdown = 9;
  const countdownElement = modal.querySelector("#challenge-countdown");

  // تحديث العد التنازلي
  const updateCountdown = () => {
    if (countdownElement) {
      countdownElement.textContent = countdown;

      // تغيير لون العد التنازلي عندما يقترب من الصفر
      if (countdown <= 3) {
        countdownElement.style.color = "var(--danger)";
        countdownElement.style.animation = "pulse 0.5s infinite";
      }
    }
  };

  // البدء بالعد التنازلي
  updateCountdown();
  const countdownInterval = setInterval(() => {
    countdown--;
    updateCountdown();

    if (countdown <= 0) {
      clearInterval(countdownInterval);
      closeResultsModal();
      setTimeout(() => {
        startFinalChallenge("win");
      }, 500);
    }
  }, 1000);

  // ملاحظة: تم نقل تحليل أداء اللاعب إلى النافذة النهائية بعد إكمال التحدي النهائي (displayChallengeStats)
}

function setupLoseOrDrawModal(modal, type) {
  // تحديث النص حسب النوع
  const message = modal.querySelector(".results-message");
  const title = modal.querySelector(".modal-header h2");
  const icon = modal.querySelector(".results-icon");

  if (type === "lose") {
    // تحديث عنوان الخسارة
    if (title) {
      title.textContent = "😢 للأسف خسرت!";
    }

    // تحديث الرسالة
    if (message) {
      message.innerHTML = `
        <p style="color: var(--danger); font-weight: bold; font-size: 1.3em;">
          🤖 الخصم فاز هذه المرة!
        </p>
        <div style="margin: 20px 0; padding: 15px; background: var(--status-normal); border-radius: 10px;">
          <p style="margin: 5px 0;"><strong>📊 النتيجة النهائية:</strong></p>
          <div style="display: flex; justify-content: center; align-items: center; gap: 30px; margin: 10px 0;">
            <div style="text-align: center;">
              <div style="font-size: 2.5em; color: var(--human); font-weight: bold;">${gameData.humanPoints}</div>
              <div style="color: var(--human);">${gameData.humanPlayerName}</div>
            </div>
            <div style="font-size: 1.5em; color: var(--muted);">VS</div>
            <div style="text-align: center;">
              <div style="font-size: 2.5em; color: var(--ai); font-weight: bold;">${gameData.aiPoints}</div>
              <div style="color: var(--ai);">${gameData.aiPlayerName}</div>
            </div>
          </div>
        </div>
        <p style="color: var(--muted); margin-top: 15px;">
          لا تقلق! يمكنك المحاولة مرة أخرى وتحسين أدائك.
        </p>
      `;
    }

    // تحديث الأيقونة
    if (icon) {
      icon.textContent = "😢";
      icon.style.color = "var(--danger)";
    }
  } else if (type === "draw") {
    // تحديث عنوان التعادل
    if (title) {
      title.textContent = "🤝 تعادل!";
    }

    // تحديث الرسالة
    if (message) {
      message.innerHTML = `
        <p style="color: var(--warning); font-weight: bold; font-size: 1.3em;">
          ⚖️ النتيجة متساوية!
        </p>
        <div style="margin: 20px 0; padding: 15px; background: var(--status-normal); border-radius: 10px;">
          <p style="margin: 5px 0;"><strong>📊 النتيجة النهائية:</strong></p>
          <div style="display: flex; justify-content: center; align-items: center; gap: 30px; margin: 10px 0;">
            <div style="text-align: center;">
              <div style="font-size: 2.5em; color: var(--human); font-weight: bold;">${gameData.humanPoints}</div>
              <div style="color: var(--human);">${gameData.humanPlayerName}</div>
            </div>
            <div style="font-size: 1.5em; color: var(--muted);">VS</div>
            <div style="text-align: center;">
              <div style="font-size: 2.5em; color: var(--ai); font-weight: bold;">${gameData.aiPoints}</div>
              <div style="color: var(--ai);">${gameData.aiPlayerName}</div>
            </div>
          </div>
        </div>
        <p style="color: var(--muted); margin-top: 15px;">
          المستوى متقارب بينك وبين الخصم! حاول مرة أخرى للتفوق.
        </p>
      `;
    }

    // تحديث الأيقونة
    if (icon) {
      icon.textContent = "🤝";
      icon.style.color = "var(--warning)";
    }
  }

  // إعداد الأزرار
  const playBtn = modal.querySelector("#play-again-btn");
  const exitBtn = modal.querySelector("#exit-game-btn");

  if (playBtn) {
    playBtn.onclick = function () {
      closeResultsModal();
      handlePlayAgain();
    };
  }

  if (exitBtn) {
    exitBtn.onclick = function () {
      window.location.reload();
    };
  }

  // إضافة إحصائيات اللاعب في أسفل النافذة
  const footer = modal.querySelector(".modal-footer");

  // ✅ إضافة تحليل الأداء المحسّن مع Charts (تحديث)
  const body = modal.querySelector(".modal-body");
  if (body) {
    const performanceStats = calculatePlayerPerformanceStats();
    const enhancedStatsHTML = createEnhancedStatsDisplayHTML(
      performanceStats,
      type,
    );
    body.insertAdjacentHTML("beforeend", enhancedStatsHTML);
  }

  // الإحصائيات المحسّنة مع Charts موجودة الآن في body
}

function updateStatsDisplay() {
  // تحديث الإحصائيات في لوحة اللاعب
  const winsElement = document.querySelector(".player-stats-info .wins");
  const lossesElement = document.querySelector(".player-stats-info .losses");
  const drawsElement = document.querySelector(".player-stats-info .draws");

  if (winsElement) {
    winsElement.textContent = gameData.humanStats.totalWins || 0;
  }
  if (lossesElement) {
    lossesElement.textContent = gameData.humanStats.totalLosses || 0;
  }
  if (drawsElement) {
    drawsElement.textContent = gameData.humanStats.totalDraws || 0;
  }
}

function closeResultsModal() {
  const modal = document.getElementById("resultsModal");
  if (modal) {
    modal.classList.remove("active");
    setTimeout(() => {
      if (modal.parentNode) {
        modal.parentNode.removeChild(modal);
      }
    }, 300);
  }
}

// ================== دالة إعادة تعيين حالة التحدي النهائي ==================
function resetFinalChallengeState() {
  console.log("🔄 إعادة تعيين حالة التحدي النهائي");

  gameData.finalChallengeActive = false;
  gameData.finalChallengeCompleted = false;
  gameData.finalChallengeStep = 1;
  gameData.finalChallengeWord = "";
  gameData.finalChallengeWordData = null;
  gameData.finalChallengeOptions = [];
  gameData.finalChallengeSelectedSentence = null;
  gameData.finalChallengeCorrectAnswer = null;
  gameData.finalChallengeSource = null;

  // ***** إعادة تعيين allSelectedWords للجولة الحالية فقط *****
  // (يتم تعيينها من جديد في startFinalChallenge)
}

// ================== دالة إعادة تعيين واجهة التحدي النهائي ==================
function resetFinalChallengeUI() {
  console.log("🔄 إعادة تعيين واجهة التحدي النهائي");

  // إعادة تعيين الخطوة 1
  const step1 = document.getElementById("step1");
  if (step1) {
    const wordDisplay = step1.querySelector("#random-word-display");
    const wordInfo = step1.querySelector("#word-info");
    if (wordDisplay) {
      wordDisplay.textContent = "...";
      wordDisplay.className = "selected-word";
      wordDisplay.style.color = "";
    }
    if (wordInfo) {
      wordInfo.innerHTML = "";
    }
  }

  // إعادة تعيين الخطوة 2
  const step2 = document.getElementById("step2");
  if (step2) {
    const sentenceOptions = step2.querySelector("#sentence-options");
    const sentenceFeedback = step2.querySelector("#sentence-feedback");
    if (sentenceOptions) {
      sentenceOptions.innerHTML = "";
    }
    if (sentenceFeedback) {
      sentenceFeedback.innerHTML = "";
    }
  }

  // إعادة تعيين الخطوة 3
  const step3 = document.getElementById("step3");
  if (step3) {
    const learnedWords = step3.querySelector("#learned-words");
    const potentialChallenges = step3.querySelector("#potential-challenges");
    const finalMessage = step3.querySelector("#final-message");
    if (learnedWords) {
      learnedWords.innerHTML = "";
    }
    if (potentialChallenges) {
      potentialChallenges.innerHTML = "";
    }
    if (finalMessage) {
      finalMessage.innerHTML = "";
    }
  }

  // إعادة تعيين الأزرار
  const nextBtn = document.getElementById("next-step-btn");
  const playBtn = document.getElementById("play-after-challenge");
  const exitBtn = document.getElementById("exit-game");

  if (nextBtn) {
    nextBtn.textContent = "التالي";
    nextBtn.style.display = "inline-block";
    nextBtn.disabled = false;
    nextBtn.style.backgroundColor = "";
  }

  if (playBtn) {
    playBtn.style.display = "none";
  }

  if (exitBtn) {
    exitBtn.style.display = "none";
  }
}

// ================== إنشاء نافذة التعادل مع الإحصائيات ==================
function showDrawModalWithStats() {
  console.log("🤝 عرض نافذة التعادل مع الإحصائيات");

  // إنشاء النافذة إذا لم تكن موجودة
  if (!document.getElementById("drawModal")) {
    const modal = document.createElement("div");
    modal.id = "drawModal";
    modal.className = "modal draw-modal enhanced-modal";

    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header header-draw">
          <div class="header-icon">🤝</div>
          <h2>تعادل!</h2>
          <p class="modal-subtitle">النتيجة كانت متقاربة جداً - بارك الله فيك!</p>
        </div>
        
        <div class="modal-body">
          <!-- عرض النقاط بتصميم محسّن -->
          <div class="score-comparison">
            <div class="score-section human-section">
              <div class="player-badge human-badge">
                <div class="badge-icon">👤</div>
                <div class="player-name">${gameData.humanPlayerName}</div>
              </div>
              <div class="score-bar-wrapper">
                <div class="score-value">${gameData.humanPoints}</div>
                <div class="score-bar human-bar" style="width: 50%;"></div>
              </div>
            </div>
            
            <div class="vs-divider">
              <span>VS</span>
            </div>
            
            <div class="score-section ai-section">
              <div class="player-badge ai-badge">
                <div class="badge-icon">🤖</div>
                <div class="player-name">${gameData.aiPlayerName}</div>
              </div>
              <div class="score-bar-wrapper">
                <div class="score-value">${gameData.aiPoints}</div>
                <div class="score-bar ai-bar" style="width: 50%;"></div>
              </div>
            </div>
          </div>
          
          <!-- الحاوية الرئيسية - تنقسم إلى جزءين -->
          <div class="modal-results-container">
            <!-- الجزء الأول: الكلمات المستخدمة -->
            <div class="results-words-section">
              <h3 class="section-header">📝 الكلمات المستخدمة</h3>
              <div class="words-in-modal" id="draw-used-words"></div>
            </div>
            
            <!-- الجزء الثاني: الإحصائيات -->
            <div class="results-stats-section">
              <h3 class="section-header">📊 الإحصائيات</h3>
              
              <!-- إحصائيات الجولة -->
              <div class="stats-grid" id="draw-stats-grid"></div>
              
              <!-- إحصائيات اللاعب العامة -->
              <div class="player-stats-extended" id="draw-player-stats"></div>
              
              <!-- رسالة تحفيز -->
              <div class="final-message draw-message">
                <div class="message-icon">💪</div>
                <p class="message-text">⚖️ أنت في مستوى متوازن مع الخصم! استمر في التدريب! 🌟</p>
              </div>
            </div>
          </div>
        </div>
        
        <div class="modal-footer footer-buttons">
          <button id="play-after-draw" class="btn-play-again">
            <span class="btn-icon">🎮</span>
            <span class="btn-text">العب مرة أخرى</span>
          </button>
          <button id="exit-after-draw" class="btn-exit">
            <span class="btn-icon">🚪</span>
            <span class="btn-text">خروج</span>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  }

  const modal = document.getElementById("drawModal");

  // تعبئة الإحصائيات
  fillDrawStats();

  // إضافة الأحداث للأزرار
  const playBtn = modal.querySelector("#play-after-draw");
  const exitBtn = modal.querySelector("#exit-after-draw");

  if (playBtn) {
    playBtn.onclick = function () {
      modal.classList.remove("active");
      handlePlayAgain();
    };
  }

  if (exitBtn) {
    exitBtn.onclick = function () {
      window.location.reload();
    };
  }

  // إظهار النافذة
  modal.classList.add("active");
}

// ================== تعبئة إحصائيات التعادل ==================
function fillDrawStats() {
  // جمع الكلمات المستخدمة في هذه الجولة
  const usedWords = [...new Set(gameData.placedWords)];
  const totalPoints = gameData.humanPoints + gameData.aiPoints;
  const humanPercent =
    totalPoints > 0
      ? Math.round((gameData.humanPoints / totalPoints) * 100)
      : 50;
  const aiPercent = 100 - humanPercent;

  // تعبئة الكلمات المستخدمة
  const usedWordsContainer = document.getElementById("draw-used-words");
  if (usedWordsContainer) {
    if (usedWords.length > 0) {
      usedWordsContainer.innerHTML = `
        <div class="words-in-modal-grid">
          ${usedWords
            .map((word) => {
              const wordData = gameData.wordDatabase[word];
              const difficulty = wordData?.difficulty || "متوسط";
              const difficultyColor =
                difficulty === "سهل"
                  ? "#22c55e"
                  : difficulty === "صعب"
                    ? "#ef4444"
                    : "#f59e0b";
              const difficultyEmoji =
                difficulty === "سهل"
                  ? "⭐"
                  : difficulty === "صعب"
                    ? "⭐⭐⭐"
                    : "⭐⭐";

              return `
                <div class="word-modal-card">
                  <div class="word-modal-header">
                    <div class="word-modal-text">${word}</div>
                    <div class="difficulty-badge-modal" style="background-color: ${difficultyColor}20; color: ${difficultyColor};">
                      ${difficultyEmoji}
                    </div>
                  </div>
                  ${
                    wordData
                      ? `
                    <div class="word-modal-details">
                      ${wordData.meaning ? `<div class="detail-line"><span class="label">المعنى:</span> <span class="value">${wordData.meaning}</span></div>` : ""}
                    </div>
                  `
                      : ""
                  }
                </div>
              `;
            })
            .join("")}
        </div>
      `;
    } else {
      usedWordsContainer.innerHTML =
        '<p class="no-words">لم تستخدم أي كلمات في هذه الجولة</p>';
    }
  }

  // تعبئة إحصائيات الجولة - تصميم بطاقات فقط
  const statsGrid = document.getElementById("draw-stats-grid");
  if (statsGrid) {
    statsGrid.innerHTML = `
      <div class="stat-card-modal">
        <div class="stat-icon-modal">📝</div>
        <div class="stat-value-modal">${usedWords.length}</div>
        <div class="stat-label-modal">كلمات مستخدمة</div>
      </div>
      <div class="stat-card-modal">
        <div class="stat-icon-modal">🎯</div>
        <div class="stat-value-modal">${gameData.humanPoints}</div>
        <div class="stat-label-modal">نقاطك</div>
      </div>
      <div class="stat-card-modal">
        <div class="stat-icon-modal">🤖</div>
        <div class="stat-value-modal">${gameData.aiPoints}</div>
        <div class="stat-label-modal">نقاط الخصم</div>
      </div>
      <div class="stat-card-modal">
        <div class="stat-icon-modal">🔄</div>
        <div class="stat-value-modal">${gameData.currentRound}</div>
        <div class="stat-label-modal">رقم الجولة</div>
      </div>
    `;
  }

  // تعبئة إحصائيات اللاعب العامة
  const playerStatsContainer = document.getElementById("draw-player-stats");
  if (playerStatsContainer) {
    playerStatsContainer.innerHTML = `
      <div class="stats-rows-modal">
        <div class="stat-row-modal">
          <span class="stat-label-row">عدد المباريات</span>
          <span class="stat-value-row">${gameData.humanStats.gamesPlayed || 0}</span>
        </div>
        <div class="stat-row-modal">
          <span class="stat-label-row">عدد الفوز</span>
          <span class="stat-value-row stat-win">${gameData.humanStats.totalWins || 0}</span>
        </div>
        <div class="stat-row-modal">
          <span class="stat-label-row">عدد الخسارة</span>
          <span class="stat-value-row stat-loss">${gameData.humanStats.totalLosses || 0}</span>
        </div>
        <div class="stat-row-modal">
          <span class="stat-label-row">عدد التعادل</span>
          <span class="stat-value-row stat-draw">${gameData.humanStats.totalDraws || 0}</span>
        </div>
        <div class="stat-row-modal">
          <span class="stat-label-row">المستوى الحالي</span>
          <span class="stat-value-row">${gameData.levelSystem.human.level}</span>
        </div>
        <div class="stat-row-modal">
          <span class="stat-label-row">أعلى نتيجة</span>
          <span class="stat-value-row">${gameData.humanStats.highestScore || 0}</span>
        </div>
      </div>
    `;
  }
}

// ================== إنشاء نافذة الخسارة مع الإحصائيات ==================
function showLossModalWithStats() {
  console.log("😢 عرض نافذة الخسارة مع الإحصائيات");

  // إنشاء النافذة إذا لم تكن موجودة
  if (!document.getElementById("lossModal")) {
    const modal = document.createElement("div");
    modal.id = "lossModal";
    modal.className = "modal loss-modal enhanced-modal";

    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header header-loss">
          <div class="header-icon">😢</div>
          <h2>للأسف خسرت!</h2>
          <p class="modal-subtitle">${gameData.aiPlayerName} فاز هذه المرة - لكن لا تستسلم!</p>
        </div>
        
        <div class="modal-body">
          <!-- عرض النقاط بتصميم محسّن -->
          <div class="score-comparison">
            <div class="score-section human-section">
              <div class="player-badge human-badge">
                <div class="badge-icon">🙂</div>
                <div class="player-name">${gameData.humanPlayerName}</div>
              </div>
              <div class="score-bar-wrapper">
                <div class="score-value losing">${gameData.humanPoints}</div>
                <div class="score-bar human-bar-loss"></div>
              </div>
            </div>
            
            <div class="vs-divider">
              <span>VS</span>
            </div>
            
            <div class="score-section ai-section winner">
              <div class="player-badge ai-badge winner-badge">
                <div class="badge-icon">🤖</div>
                <div class="player-name">${gameData.aiPlayerName}</div>
                <div class="winner-label">🏆 الفائز</div>
              </div>
              <div class="score-bar-wrapper">
                <div class="score-value winning">${gameData.aiPoints}</div>
                <div class="score-bar ai-bar-win"></div>
              </div>
            </div>
          </div>
          
          <!-- الحاوية الرئيسية - تنقسم إلى جزءين -->
          <div class="modal-results-container">
            <!-- الجزء الأول: الكلمات المستخدمة -->
            <div class="results-words-section">
              <h3 class="section-header">📝 الكلمات المستخدمة</h3>
              <div class="words-in-modal" id="loss-used-words"></div>
            </div>
            
            <!-- الجزء الثاني: الإحصائيات -->
            <div class="results-stats-section">
              <h3 class="section-header">📊 الإحصائيات</h3>
              
              <!-- إحصائيات الجولة -->
              <div class="stats-grid" id="loss-stats-grid"></div>
              
              <!-- إحصائيات اللاعب العامة -->
              <div class="player-stats-extended" id="loss-player-stats"></div>
              
              <!-- رسالة تحفيز -->
              <div class="final-message loss-message">
                <div class="message-icon">💪</div>
                <p class="message-text">لا تستسلم! كل لاعب عظيم خسر مرات قبل النجاح! 🌟</p>
              </div>
            </div>
          </div>
        </div>
        
        <div class="modal-footer footer-buttons">
          <button id="play-after-loss" class="btn-play-again">
            <span class="btn-icon">🔄</span>
            <span class="btn-text">حاول مرة أخرى</span>
          </button>
          <button id="exit-after-loss" class="btn-exit">
            <span class="btn-icon">🏠</span>
            <span class="btn-text">الرئيسية</span>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  }

  const modal = document.getElementById("lossModal");

  // تعبئة الإحصائيات
  fillLossStats();

  // إضافة الأحداث للأزرار
  const playBtn = modal.querySelector("#play-after-loss");
  const exitBtn = modal.querySelector("#exit-after-loss");

  if (playBtn) {
    playBtn.onclick = function () {
      modal.classList.remove("active");
      handlePlayAgain();
    };
  }

  if (exitBtn) {
    exitBtn.onclick = function () {
      window.location.reload();
    };
  }

  // إظهار النافذة
  modal.classList.add("active");
}

// ================== تعبئة إحصائيات الخسارة ==================
function fillLossStats() {
  // جمع الكلمات المستخدمة في هذه الجولة
  const usedWords = [...new Set(gameData.placedWords)];

  // تعبئة الكلمات المستخدمة
  const usedWordsContainer = document.getElementById("loss-used-words");
  if (usedWordsContainer) {
    if (usedWords.length > 0) {
      usedWordsContainer.innerHTML = `
        <div class="words-in-modal-grid">
          ${usedWords
            .map((word) => {
              const wordData = gameData.wordDatabase[word];
              const difficulty = wordData?.difficulty || "متوسط";
              const difficultyColor =
                difficulty === "سهل"
                  ? "#22c55e"
                  : difficulty === "صعب"
                    ? "#ef4444"
                    : "#f59e0b";
              const difficultyEmoji =
                difficulty === "سهل"
                  ? "⭐"
                  : difficulty === "صعب"
                    ? "⭐⭐⭐"
                    : "⭐⭐";

              return `
                <div class="word-modal-card">
                  <div class="word-modal-header">
                    <div class="word-modal-text">${word}</div>
                    <div class="difficulty-badge-modal" style="background-color: ${difficultyColor}20; color: ${difficultyColor};">
                      ${difficultyEmoji}
                    </div>
                  </div>
                  ${
                    wordData
                      ? `
                    <div class="word-modal-details">
                      ${wordData.meaning ? `<div class="detail-line"><span class="label">المعنى:</span> <span class="value">${wordData.meaning}</span></div>` : ""}
                    </div>
                  `
                      : ""
                  }
                </div>
              `;
            })
            .join("")}
        </div>
      `;
    } else {
      usedWordsContainer.innerHTML =
        '<p class="no-words">لم تستخدم أي كلمات في هذه الجولة</p>';
    }
  }

  // تعبئة إحصائيات الجولة - تصميم بطاقات فقط
  const statsGrid = document.getElementById("loss-stats-grid");
  if (statsGrid) {
    statsGrid.innerHTML = `
      <div class="stat-card-modal">
        <div class="stat-icon-modal">📝</div>
        <div class="stat-value-modal">${usedWords.length}</div>
        <div class="stat-label-modal">كلمات مستخدمة</div>
      </div>
      <div class="stat-card-modal">
        <div class="stat-icon-modal">🎯</div>
        <div class="stat-value-modal">${gameData.humanPoints}</div>
        <div class="stat-label-modal">نقاطك</div>
      </div>
      <div class="stat-card-modal">
        <div class="stat-icon-modal">🤖</div>
        <div class="stat-value-modal">${gameData.aiPoints}</div>
        <div class="stat-label-modal">نقاط الخصم</div>
      </div>
      <div class="stat-card-modal">
        <div class="stat-icon-modal">🔄</div>
        <div class="stat-value-modal">${gameData.currentRound}</div>
        <div class="stat-label-modal">رقم الجولة</div>
      </div>
    `;
  }

  // تعبئة إحصائيات اللاعب العامة
  const playerStatsContainer = document.getElementById("loss-player-stats");
  if (playerStatsContainer) {
    playerStatsContainer.innerHTML = `
      <div class="stats-rows-modal">
        <div class="stat-row-modal">
          <span class="stat-label-row">عدد المباريات</span>
          <span class="stat-value-row">${gameData.humanStats.gamesPlayed || 0}</span>
        </div>
        <div class="stat-row-modal">
          <span class="stat-label-row">عدد الفوز</span>
          <span class="stat-value-row stat-win">${gameData.humanStats.totalWins || 0}</span>
        </div>
        <div class="stat-row-modal">
          <span class="stat-label-row">عدد الخسارة</span>
          <span class="stat-value-row stat-loss">${gameData.humanStats.totalLosses || 0}</span>
        </div>
        <div class="stat-row-modal">
          <span class="stat-label-row">عدد التعادل</span>
          <span class="stat-value-row stat-draw">${gameData.humanStats.totalDraws || 0}</span>
        </div>
        <div class="stat-row-modal">
          <span class="stat-label-row">المستوى الحالي</span>
          <span class="stat-value-row">${gameData.levelSystem.human.level}</span>
        </div>
        <div class="stat-row-modal">
          <span class="stat-label-row">أعلى نتيجة</span>
          <span class="stat-value-row">${gameData.humanStats.highestScore || 0}</span>
        </div>
      </div>
    `;
  }
}

// ================== دالة للحصول على أيقونة مستوى الصعوبة ==================
function getDifficultyIcon(difficulty) {
  const icons = {
    easy: "⭐",
    medium: "⭐⭐",
    hard: "⭐⭐⭐",
  };
  return icons[difficulty] || "⭐";
}

// ================== بدء التحدي النهائي بعد الفوز ==================
function startFinalChallenge(source = "win") {
  console.log(`🚀 بدء التحدي النهائي (مصدر: ${source})`);

  // ***** التعديل المهم: إعادة تعيين كامل لحالة التحدي النهائي *****
  resetFinalChallengeState();

  // تعيين البيانات الأولية
  gameData.finalChallengeActive = true;
  gameData.finalChallengeCompleted = false;
  gameData.finalChallengeSource = source;
  gameData.finalChallengeStep = 1;

  // ***** جمع الكلمات من الجولة الحالية فقط *****
  gameData.allSelectedWords = [...new Set(gameData.placedWords)];

  // إذا لم توجد كلمات، استخدم الكلمة الحالية للاعب
  if (gameData.allSelectedWords.length === 0 && gameData.humanWord) {
    gameData.allSelectedWords = [gameData.humanWord];
  }

  console.log("📝 الكلمات المستخدمة في هذه الجولة:", gameData.allSelectedWords);

  // إظهار نافذة التحدي النهائي
  if (elements.finalChallengeModal) {
    console.log("✅ النافذة موجودة، جاري التحضير...");

    // ***** التعديل: إعادة تعيين واجهة التحدي النهائي *****
    resetFinalChallengeUI();

    // إضافة class active لعرض النافذة
    console.log("➕ إضافة class 'active' للنافذة...");
    elements.finalChallengeModal.classList.add("active");
    elements.finalChallengeModal.style.display = "flex"; // تأكيد العرض
    console.log("✅ النافذة الآن مرئية");

    // تحديث النصوص
    const modalTitle =
      elements.finalChallengeModal.querySelector(".modal-header h2");
    const modalSubtitle =
      elements.finalChallengeModal.querySelector(".modal-subtitle");
    const challengeMessage =
      elements.finalChallengeModal.querySelector("#challenge-message");

    if (modalTitle) {
      modalTitle.textContent = "🏆 التحدي النهائي 🏆";
      console.log("✅ تم تحديث العنوان");
    }

    if (modalSubtitle) {
      modalSubtitle.textContent = `أجب على السؤال النحوي لإثبات فوزك!`;
      console.log("✅ تم تحديث العنوان الفرعي");
    }

    if (challengeMessage) {
      challengeMessage.innerHTML = `
        <p>⏳ هذه الخطوة الإلزامية الأخيرة للعبة!</p>
        <p>🎯 اختيار كلمة من كلمات هذه الجولة</p>
      `;
      console.log("✅ تم تحديث الرسالة");
    }

    // البدء بالخطوة الأولى
    console.log("➡️ الانتقال للخطوة 1...");
    showChallengeStep(1);

    // تأخير بسيط ثم اختيار الكلمة
    setTimeout(() => {
      console.log("🎲 اختيار كلمة عشوائية...");
      selectRandomWordForChallenge();
    }, 500);
  } else {
    console.error("❌ نافذة التحدي النهائي غير موجودة!");
    console.log("🔧 جاري إنشاء النافذة...");
    createFinalChallengeModal();

    setTimeout(() => {
      console.log("🔄 إعادة محاولة بدء التحدي...");
      startFinalChallenge(source);
    }, 500);
  }
}

// دالة إعادة تعيين التحدي النهائي
function resetFinalChallengeForNewGame() {
  console.log("🔄 إعادة تعيين التحدي النهائي للعبة جديدة");
  gameData.finalChallengeActive = false;

  if (gameData.placedWords.length > 0) {
    gameData.allSelectedWords = [
      ...new Set([...gameData.placedWords, gameData.humanWord]),
    ];
  } else {
    gameData.allSelectedWords = [gameData.humanWord];
  }

  if (gameData.allSelectedWords.length === 0) {
    console.warn("⚠️ لا توجد كلمات للتحدي");
    return;
  }

  gameData.finalChallengeStep = 1;
  gameData.finalChallengeSelectedSentence = null;
  gameData.finalChallengeCorrectSentence = null;
  gameData.finalChallengeWord = null;
  gameData.finalChallengeWordData = null;

  showChallengeStep(1);

  if (elements.finalChallengeModal) {
    safeAddClass(elements.finalChallengeModal, "active");

    const nextBtn = document.getElementById("next-step-btn");
    if (nextBtn) {
      nextBtn.textContent = "التالي";
      nextBtn.disabled = false;
      nextBtn.style.display = "inline-block";
    }

    const playBtn = document.getElementById("play-after-challenge");
    if (playBtn) {
      playBtn.style.display = "none";
    }

    if (elements.sentenceFeedback) {
      elements.sentenceFeedback.innerHTML = "";
    }
  } else {
    console.error("❌ عنصر finalChallengeModal غير موجود!");
  }
}

// ================== اختيار كلمة عشوائية للتحدي ==================
function selectRandomWordForChallenge() {
  if (!gameData.allSelectedWords || gameData.allSelectedWords.length === 0) {
    console.error("❌ لا توجد كلمات متاحة للتحدي");
    return;
  }

  // اختيار كلمة عشوائية
  const randomIndex = Math.floor(
    Math.random() * gameData.allSelectedWords.length,
  );
  const chosenWord = gameData.allSelectedWords[randomIndex];
  const wordData = gameData.wordDatabase[chosenWord];

  // حفظ البيانات
  gameData.finalChallengeWord = chosenWord;
  gameData.finalChallengeWordData = wordData;

  // تحديث العرض في الخطوة 1
  const wordDisplay = document.getElementById("random-word-display");
  const wordInfo = document.getElementById("word-info");

  if (wordDisplay) {
    wordDisplay.textContent = chosenWord;
    wordDisplay.className = "selected-word";

    // إضافة لون حسب الصعوبة
    const difficulty = wordData?.difficulty || "medium";
    const colors = {
      easy: "rgba(80, 170, 124, 0.43)",
      medium: "rgba(100, 160, 220, 0.88)",
      hard: "rgba(230, 181, 90, 0.52)",
      "very-hard": "rgba(214, 100, 100, 0.57)",
      expert: "rgba(150, 130, 220, 0.48)",
      master: "rgba(220, 130, 180, 0.5)",
      legend: "rgba(245, 149, 90, 0.48)",
      ultimate: "rgba(100, 200, 230, 0.44)",
    };
    wordDisplay.style.color = colors[difficulty] || "rgba(100, 160, 220, 0.88)";
  }

  if (wordInfo && wordData) {
    wordInfo.innerHTML = `
      <div class="word-details">
        <p><strong>المعنى:</strong> ${wordData.meaning || "غير معروف"}</p>
        <p><strong>المفرد:</strong> ${wordData.singular || "غير معروف"}</p>
        <p><strong>الجمع:</strong> ${wordData.plural || "غير معروف"}</p>
        <p><strong>المضاد:</strong> ${wordData.antonym || "غير معروف"}</p>
        <p><strong>المستوى:</strong> ${wordData.level || 1}</p>
      </div>
    `;
  }

  // ***** توليد خيارات الجمل النحوية للخطوة 2 *****
  generateSentenceOptions();
}

// دالة اختيار كلمة عشوائية للتحدي
function selectRandomWordForChallenge() {
  if (gameData.allSelectedWords.length === 0) return;

  const randomIndex = Math.floor(
    Math.random() * gameData.allSelectedWords.length,
  );
  const chosenWord = gameData.allSelectedWords[randomIndex];
  const wordData = gameData.wordDatabase[chosenWord];

  gameData.finalChallengeWord = chosenWord;
  gameData.finalChallengeWordData = wordData;

  const wordDisplay = document.getElementById("random-word-display");
  const wordInfo = document.getElementById("word-info");

  if (wordDisplay) {
    wordDisplay.textContent = chosenWord;
    wordDisplay.className = "selected-word";
    wordDisplay.style.color = getDifficultyColor(wordData.difficulty);
  }

  if (wordInfo && wordData) {
    wordInfo.innerHTML = `
      <div class="word-details">
        <p><strong>المعنى:</strong> ${wordData.meaning}</p>
        <p><strong>المفرد:</strong> ${wordData.singular}</p>
        <p><strong>الجمع:</strong> ${wordData.plural}</p>
        <p><strong>المضاد:</strong> ${wordData.antonym}</p>
      </div>
    `;
  }
}

// دالة التحقق من إجابة الجملة
function checkSentenceAnswer() {
  console.log("🔍 التحقق من إجابة الجملة...");

  if (!gameData.finalChallengeSelectedSentence) {
    const feedback = document.getElementById("sentence-feedback");
    if (feedback) {
      feedback.innerHTML =
        '<p style="color: var(--warning);">⚠️ يرجى اختيار جملة أولاً!</p>';
    }
    return;
  }

  const selected = gameData.finalChallengeSelectedSentence;
  const isCorrect = selected.correct;
  const feedback = document.getElementById("sentence-feedback");
  const nextBtn = document.getElementById("next-step-btn");

  if (feedback) {
    if (isCorrect) {
      feedback.innerHTML = `
        <div class="correct-feedback" style="background: linear-gradient(135deg, rgba(95, 168, 125, 0.1), transparent); border: 2px solid var(--success); border-radius: 10px; padding: 20px; animation: correctPulse 0.6s ease;">
          <p style="color: var(--success); font-size: 1.3em; font-weight: bold; margin: 0 0 10px 0;">
            🎉 إجابة صحيحة!
          </p>
          <p style="color: var(--text); margin: 8px 0;"><strong>📖 التوضيح:</strong> ${selected.explanation}</p>
          <div class="rewards" style="margin-top: 15px; padding-top: 15px; border-top: 1px solid rgba(95, 168, 125, 0.3);">
            <p style="color: var(--success); font-weight: bold; margin: 0 0 8px 0;">🎁 المكافآت:</p>
            <ul style="margin: 5px 0; padding-left: 20px;">
              <li style="color: var(--text);">+50 نقطة إضافية</li>
              <li style="color: var(--text);">+100 XP</li>
              <li style="color: var(--text);">شارة التحدي النهائي</li>
            </ul>
          </div>
        </div>
      `;

      // تشغيل صوت النجاح
      SoundManager.playCorrect();

      // منح المكافآت
      gameData.humanPoints += 50;
      addXP("human", 100, "إكمال التحدي النهائي بنجاح");
      awardBadge("human", "final_challenge_master");
    } else {
      feedback.innerHTML = `
        <div class="incorrect-feedback" style="background: linear-gradient(135deg, rgba(201, 107, 107, 0.1), transparent); border: 2px solid var(--danger); border-radius: 10px; padding: 20px; animation: incorrectShake 0.6s ease;">
          <p style="color: var(--danger); font-size: 1.3em; font-weight: bold; margin: 0 0 10px 0;">
            ❌ إجابة خاطئة
          </p>
          <p style="color: var(--text); margin: 8px 0;"><strong>✓ الجملة الصحيحة:</strong></p>
          <p style="background: rgba(95, 168, 125, 0.15); padding: 10px; border-radius: 8px; color: var(--text); font-style: italic; margin: 8px 0; border-left: 3px solid var(--success);">
            "${gameData.finalChallengeCorrectAnswer.text}"
          </p>
          <p style="color: var(--text); margin: 8px 0; margin-top: 12px;"><strong>📖 التوضيح:</strong> ${gameData.finalChallengeCorrectAnswer.explanation}</p>
          <div class="rewards" style="margin-top: 15px; padding-top: 15px; border-top: 1px solid rgba(201, 107, 107, 0.3);">
            <p style="color: var(--warning); font-weight: bold; margin: 0 0 8px 0;">🎁 مكافأة المشاركة:</p>
            <ul style="margin: 5px 0; padding-left: 20px;">
              <li style="color: var(--text);">+25 نقطة</li>
              <li style="color: var(--text);">+50 XP</li>
            </ul>
          </div>
        </div>
      `;

      // تشغيل صوت الخطأ
      SoundManager.playWrong();

      // قفل الخلايا عند الإجابة الخاطئة
      if (gameData.potentialWinCells && gameData.potentialWinCells.length > 0) {
        lockCellsForWrongAnswer(gameData.potentialWinCells, 10);
      }

      // مكافأة المشاركة
      gameData.humanPoints += 25;
      addXP("human", 50, "مشاركة في التحدي النهائي");
    }

    updatePointsDisplay();
  }

  if (nextBtn) {
    nextBtn.disabled = true;
    nextBtn.textContent = "جاري الانتقال...";

    // الانتقال للخطوة 3 بعد 3 ثوان
    setTimeout(() => {
      // إيقاف المؤقت الدائري
      if (gameData.finalChallengeTimerInterval) {
        clearInterval(gameData.finalChallengeTimerInterval);
        gameData.finalChallengeTimerInterval = null;
      }

      gameData.finalChallengeStep = 3;
      gameData.finalChallengeCompleted = true;
      showChallengeStep(3);
      showPostChallengeResults();
    }, 3000);
  }
}

// ================== قفل الخلايا عند الإجابة الخاطئة على التحدي ==================
function lockCellsForWrongAnswer(cellIndices, duration) {
  if (typeof duration === "undefined") {
    duration = 10;
  }
  console.log("🔒 قفل الخلايا لمدة " + duration + " ثانية");

  if (!elements.boardCells) return;

  cellIndices.forEach(function (index) {
    const cell = elements.boardCells[index];
    if (cell) {
      safeAddClass(cell, "locked-cell");
      cell.style.opacity = "0.6";
      cell.style.cursor = "not-allowed";
      cell.style.pointerEvents = "none";
      cell.style.filter = "brightness(0.8)";

      const lockNotice = document.createElement("div");
      lockNotice.className = "cell-lock-notice";
      lockNotice.style.cssText =
        "position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: rgba(0, 0, 0, 0.8); color: white; padding: 8px 12px; border-radius: 6px; font-size: 0.85em; font-weight: bold; white-space: nowrap; pointer-events: none; z-index: 10;";
      lockNotice.textContent = "🔒 " + duration + "ث";
      cell.appendChild(lockNotice);

      let timeLeft = duration;
      const countdownInterval = setInterval(function () {
        timeLeft--;
        lockNotice.textContent = "🔒 " + timeLeft + "ث";

        if (timeLeft <= 0) {
          clearInterval(countdownInterval);
        }
      }, 1000);
    }
  });

  setTimeout(
    function () {
      console.log("🔓 فتح الخلايا");

      cellIndices.forEach(function (index) {
        const cell = elements.boardCells[index];
        if (cell) {
          safeRemoveClass(cell, "locked-cell");
          cell.style.opacity = "1";
          cell.style.cursor = "pointer";
          cell.style.pointerEvents = "auto";
          cell.style.filter = "brightness(1)";
          cell.style.animation = "cellUnlock 0.5s ease";

          const lockNotice = cell.querySelector(".cell-lock-notice");
          if (lockNotice) {
            lockNotice.style.transition = "opacity 0.3s";
            lockNotice.style.opacity = "0";
            setTimeout(function () {
              if (lockNotice.parentNode) lockNotice.remove();
            }, 300);
          }

          const unlockMessage = document.createElement("div");
          unlockMessage.style.cssText =
            "position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: var(--success); font-weight: bold; font-size: 0.9em; pointer-events: none; animation: fadeOutUp 0.8s ease forwards;";
          unlockMessage.textContent = "✓ متاحة";
          cell.appendChild(unlockMessage);

          setTimeout(function () {
            if (unlockMessage.parentNode) unlockMessage.remove();
          }, 800);
        }
      });
    },
    (duration + 1) * 1000,
  );
}

// معالج الخطوة التالية للتحدي النهائي
function nextStepHandler() {
  const currentStep = gameData.finalChallengeStep || 1;

  if (currentStep === 1) {
    gameData.finalChallengeStep = 2;
    showChallengeStep(2);
  } else if (currentStep === 2) {
    checkSentenceAnswer();
  }
}

// ================== دالة العرض المتزامن للوحات ==================
function showBothPanels() {
  if (elements.humanPanel) {
    elements.humanPanel.style.display = "block";
    elements.humanPanel.style.opacity = "0";
  }
  if (elements.aiPanel) {
    elements.aiPanel.style.display = "block";
    elements.aiPanel.style.opacity = "0";
  }

  setTimeout(() => {
    if (elements.humanPanel) {
      elements.humanPanel.style.transition = "opacity 0.5s ease";
      elements.humanPanel.style.opacity = "1";
    }
    if (elements.aiPanel) {
      elements.aiPanel.style.transition = "opacity 0.5s ease";
      elements.aiPanel.style.opacity = "1";
    }
  }, 100);
}

// ================== 12. تهيئة اللعبة ==================
// تحميل إحصائيات اليوم عند بدء اللعبة
setTimeout(loadDailyStats, 1000);

// اختبار زر التشغيل مرة أخرى
setTimeout(() => {
  const playAgainBtn = document.querySelector(".play-again");
  if (playAgainBtn) {
    playAgainBtn.onclick = handlePlayAgain;
  }
}, 2000);

console.log("✅ جميع الدوال المطلوبة تمت إضافتها بنجاح!");

// اختبار جميع الدوال بعد تحميل الصفحة
setTimeout(() => {
  console.log("🧪 اختبار نظام التحديات...");

  const testFunctions = [
    "selectHumanWord",
    "checkHumanChallengeAnswer",
    "startAIChallengeToHuman",
    "startHumanChallengeToAI",
    "simulateAIChallengeResponse",
    "endRound",
    "checkWin",
    "checkDraw",
  ];

  let passed = 0;
  let failed = 0;

  testFunctions.forEach((funcName) => {
    if (typeof window[funcName] === "function") {
      console.log(`✅ ${funcName} - جاهزة`);
      passed++;
    } else {
      console.error(`❌ ${funcName} - غير معرّفة`);
      failed++;
    }
  });

  console.log(`📊 النتيجة: ${passed} ✅ | ${failed} ❌`);

  if (failed > 0) {
    console.log("🔄 تحميل البدائل الآمنة...");
  }
}, 3000);

// ================== تهيئة اللعبة (نُقلت إلى أسفل الملف طبقاً للترتيب المطلوب) ==================
// دالة initGame الأساسية (مضافة حسب طلب)
function initGame(selectedLevel = 1) {
  console.log(`🎮 بدء تهيئة اللعبة...`);

  // ***** التعديل: تهيئة سجل الحركات إذا لم يكن موجوداً *****
  if (!gameData.humanMovesHistory) {
    gameData.humanMovesHistory = [];
  }

  if (!gameData.lastHumanWord) {
    gameData.lastHumanWord = null;
  }

  if (!gameData.lastAiWord) {
    gameData.lastAiWord = null;
  }

  // ***** التعديل: تحميل التقدم أولاً *****
  loadProgressFromLocalStorage();

  const currentLevel = gameData.levelSystem.human.level;
  const currentXP = gameData.levelSystem.human.xp;

  console.log(`📊 حالة اللاعب - المستوى: ${currentLevel}, XP: ${currentXP}`);

  // ***** التعديل: التحقق من صحة المستوى المختار *****
  let targetLevel = currentLevel;

  if (selectedLevel !== null) {
    // التحقق إذا كان المستوى المختار مفتوحاً
    if (isLevelUnlocked(selectedLevel)) {
      targetLevel = selectedLevel;
      console.log(`✅ المستوى ${selectedLevel} مفتوح، سيتم البدء به`);
    } else {
      console.warn(
        `⚠️ المستوى ${selectedLevel} مقفل! سيتم استخدام المستوى الحالي ${currentLevel} بدلاً منه`,
      );
      targetLevel = currentLevel;
    }
  }

  // ***** التعديل: تحديث مستوى اللاعب فقط إذا كان مختلفاً *****
  if (targetLevel !== currentLevel) {
    console.log(`🔄 تغيير مستوى اللاعب من ${currentLevel} إلى ${targetLevel}`);
    gameData.levelSystem.human.level = targetLevel;

    // حفظ التغيير
    saveProgressToLocalStorage();
  }

  // ***** التعديل: تهيئة الكلمات بناءً على المستوى الجديد *****
  updateStartingWordsByLevel();

  try {
    // إنشاء عناصر نظام المستويات إذا كانت متاحة
    if (typeof createLevelUIElements === "function") {
      createLevelUIElements();
    }

    // تهيئة العناصر بأمان
    if (typeof initElementsSafely === "function") {
      initElementsSafely();
    }

    // تحميل التقدم السابق
    if (typeof loadProgressFromLocalStorage === "function") {
      loadProgressFromLocalStorage();
    }

    // بدء اللعبة بعد تأخير قصير
    setTimeout(() => {
      if (typeof startGameLogic === "function") {
        startGameLogic();
      } else {
        console.error("❌ دالة startGameLogic غير معرّفة");
        // بديل سريع
        quickStartGame();
      }
    }, 500);
  } catch (error) {
    console.error("❌ خطأ في initGame:", error);
    // بديل طارئ
    emergencyStart();
  }
}

// بديل سريع للعبة
function quickStartGame() {
  console.log("🚀 بدء اللعبة السريع...");
  try {
    if (!gameData || !gameData.levelSystem) {
      console.warn("⚠️ gameData غير مهيأ، سيتم تهيئته افتراضياً");
      window.gameData = window.gameData || {
        levelSystem: { human: { level: 1, xp: 0 } },
        humanPoints: 0,
        aiPoints: 0,
      };
    }

    gameData.levelSystem.human.level = 1;
    gameData.levelSystem.human.xp = 0;

    // إظهار اللوحة الرئيسية
    const gameContainer = safeGetElement("gameContainer");
    const introScreen = safeGetElement("introScreen");

    if (gameContainer && introScreen) {
      introScreen.style.display = "none";
      gameContainer.style.display = "flex";
    }

    // بدء الجولة الأولى
    if (typeof startNewRound === "function") {
      startNewRound();
    } else if (typeof startGameLogic === "function") {
      startGameLogic();
    }
  } catch (e) {
    console.error("❌ خطأ في quickStartGame:", e);
  }
}

function emergencyStart() {
  try {
    alert("🚨 حدث خطأ في بدء اللعبة. جارٍ البدء بالنمط الأساسي...");
    quickStartGame();
  } catch (e) {
    console.error("❌ emergencyStart failed:", e);
  }
}

// تأكد أن window.initGame يشير إلى initGame إذا لم يكن معرفاً
if (typeof window !== "undefined" && typeof window.initGame !== "function") {
  window.initGame = initGame;
}

function cleanupGame() {
  console.log("🧹 تنظيف ذاكرة اللعبة...");

  // إيقاف جميع المؤقتات
  stopAllTimers();

  // إيقاف أصوات المؤقت
  stopTimerSound();

  // إغلاق جميع النوافذ المفتوحة
  document.querySelectorAll(".modal.active").forEach((modal) => {
    modal.classList.remove("active");
  });

  // إعادة تعيين متغيرات التحكم
  gameData.aiTurnStarted = false;
  gameData.isAnimating = false;
  gameData.animationQueue = [];

  // إعادة تعيين حالة اللوحة المرئية
  if (elements.boardCells) {
    elements.boardCells.forEach((cell) => {
      cell.style.animation = "";
      cell.style.boxShadow = "";
    });
  }

  console.log("✅ تم تنظيف الذاكرة");
}

// تهيئة اللعبة عندما يتم تحميل الصفحة بالكامل
function initializeGame() {
  try {
    console.log("Initializing game...");

    // ── تحديد اللغة وتحميل قاعدة الكلمات المناسبة ──
    const urlParams = new URLSearchParams(window.location.search);
    const lang = urlParams.get('lang') || localStorage.getItem('selected_language') || 'arabic';
    wordlang(lang);
    console.log('🌐 Language loaded:', lang, '| Words:', Object.keys(gameData.wordDatabase).length);
    // ─────────────────────────────────────────────────

    // Wait for DOM to be ready
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        initializeGame();
      });
      return;
    }

    addEnhancedStyles();
    addEnhancedTimerStyles();

    // تهيئة نظام الصوت
    SoundManager.init();

    // إعداد تحكم الصوت
    setupSoundControl();

    // الحصول على العناصر الأساسية
    const introScreen = safeGetElement("introScreen");
    const gameContainer = safeGetElement("gameContainer");
    const closeBtn = safeGetElement("close");

    // التحقق من وجود العناصر الأساسية
    if (!introScreen || !gameContainer || !closeBtn) {
      console.error("❌ عناصر المقدمة غير موجودة، إعادة المحاولة...");
      setTimeout(initializeGame, 500);
      return;
    }

    console.log("✅ جميع العناصر الأساسية موجودة");

    // إضافة حدث النقر على زر البداية
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        console.log("🚀 بدء اللعبة...");

        // 🔥 تشغيل صوت البداية هنا بعد تفاعل المستخدم مباشرة
        SoundManager.playStart();

        // إخفاء شاشة المقدمة
        introScreen.style.display = "none";

        // إظهار حاوية اللعبة
        gameContainer.style.display = "flex";

        // عرض شاشة اختيار المستوى
        setTimeout(() => {
          if (typeof showLevelSelectionScreen === "function") {
            showLevelSelectionScreen();
          } else if (typeof initGame === "function") {
            initGame();
          }
        }, 700);
      });
    }

    setTimeout(() => {
      if (!elements.finalChallengeModal) {
        createFinalChallengeModal();
      }
    }, 1000);

    // تعريف الدوال الأساسية إذا لم تكن موجودة
    if (typeof window.playSound !== "function") {
      window.playSound = function (soundName) {
        return SoundManager.play(soundName);
      };
    }

    if (typeof window.initGame !== "function") {
      window.initGame = function (selectedLevel = 1) {
        console.log(`🎮 بدء تهيئة اللعبة الرئيسية للمستوى ${selectedLevel}...`);

        setTimeout(() => {
          try {
            // إنشاء عناصر نظام المستويات
            createLevelUIElements();

            // تهيئة العناصر بأمان
            initElementsSafely();

            // تحميل التقدم السابق أو استخدام المستوى المختار
            const savedProgress = loadProgressFromLocalStorage();
            if (!savedProgress) {
              // إذا لم يكن هناك تقدم محفوظ، استخدم المستوى المختار
              gameData.levelSystem.human.level = selectedLevel;
              gameData.levelSystem.human.xp =
                calculateXPForLevel(selectedLevel);
            }

            // تهيئة اللعبة الرئيسية
            startGameLogic();
          } catch (e) {
            console.error("❌ خطأ في تهيئة اللعبة:", e);
          }
        }, 200);
      };
    }

    setTimeout(addDrawLossModalStyles, 100);

    console.log("✅ تهيئة اللعبة اكتملت");
  } catch (error) {
    console.error("❌ خطأ في initializeGame:", error);
    // بديل احتياطي
    setTimeout(() => {
      const gameContainer = document.getElementById("gameContainer");
      const introScreen = document.getElementById("introScreen");
      if (gameContainer && introScreen) {
        introScreen.style.display = "none";
        gameContainer.style.display = "flex";
        startGameLogic();
      }
    }, 500);
  }
}
initializeGame();
// ================== تنفيذ اللعبة بحماية try-catch ==================
(function () {
  try {
    console.log("🚀 بدء تهيئة اللعبة بشكل آمن...");

    // استخدم التهيئة الآمنة بدلاً من initializeGame القديمة
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", safeInitializeGame);
    } else {
      safeInitializeGame();
    }
  } catch (error) {
    console.error("❌ حدث خطأ في تهيئة اللعبة:", error);

    // بديل طارئ
    setTimeout(() => {
      const introScreen = document.getElementById("introScreen");
      if (introScreen) {
        introScreen.style.display = "none";
        const gameContainer = document.getElementById("gameContainer");
        if (gameContainer) {
          gameContainer.style.display = "flex";
          if (typeof startGameLogic === "function") {
            startGameLogic();
          }
        }
      }
    }, 1000);
  }
})();
