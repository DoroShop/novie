const scenes = {
  opening: "scene-opening",
  ch1: "scene-ch1",
  ch2: "scene-ch2",
  ch3: "scene-ch3",
  password: "scene-password",
  confession: "scene-confession",
  ch5: "scene-ch5",
  ch6: "scene-ch6",
  final: "scene-final"
};

const STATE_KEY = "missing-message-state-v1";
const PASSWORD = "IKNOWWHOLIKESME";

const defaultState = {
  currentScene: "opening",
  cluesSolved: 0,
  clues: [false, false, false, false],
  games: { hearts: false, butterfly: false, memory: false },
  butterfly: { target: null, misses: [], lives: 3 },
  foldersOpened: { normal: false, friends: false, nothing: false },
  letters: [],
  passwordHunt: { order: [], found: [] },
  passwordUnlocked: false,
  confessionRead: false,
  date: { activity: "", food: "", mood: "", generated: false },
  ending: ""
};

let state = loadState();
let terminalTimer = null;
let heartSpawner = null;
let memorySequence = [];
let memoryInput = [];
let memoryLocked = true;
let memoryPlaybackTimer = null;
let hiddenButterflyIndex = 0;
let confessionTimer = null;
let musicEngine = null;

const confessionText = `to be honest, matagal na kitang gusto bago pa tayo
nagsimulang mag-usap. kaya noong nagkaroon tayo ng pagkakataon na magkausap,
masaya na agad ako. hindi ko naman in-expect na magiging ganito tayo ka close sa
mga random nating kwentuhan at bardagulan pero somehow naging parte ka na ng
araw ko lagi ko na inaabangan message mo hahahaha.

gustong-gusto ko yung pagiging madaldal mo kaya hindi
nagiging boring yung usapan natin. i like your vibe, yung energy mo, at yung
way na parang kaya mong gawing masaya kahit simpleng conversation lang. isa rin
sa mga bagay na sobrang na-appreciate ko sa'yo ay yung energy na binibigay ko,
binabalik mo rin. parang ang natural lang ng flow ng mga usapan natin, at
sobrang gaan sa pakiramdam.

alam ko rin na kakagaling mo lang sa breakup, kaya honestly
wala naman akong ine-expect agad. at kailangan mo talaga ng oras para sa sarili
mo. pero gusto ko lang maging honest sa nararamdaman ko. i like you, and kahit
alam kong baka hindi ito yung tamang timing, i am hoping pa rin. kaya pag nag
balikan na kayo bii malulungkot ako, jk hahaha, pero yon always choose what you
feel. 

thank you, bii. gusto ko lang malaman mo na isa ka sa mga unexpected na naging
favorite kong kaaway hahaha. minsan may mga taong dumarating sa buhay natin
nang hindi natin inaasahan, tapos bigla na lang nilang nababago yung routine
natin nang hindi namamalayan. isa ka doon para sa akin. kaya kahit ayaw mo
sakin, eme hahaha, magiging grateful pa rin ako na nakilala kita at nagkaroon
tayo ng pagkakataon na magkwentuhan, mag-asaran, at gumawa ng mga simpleng
memories (marami pa sana to ayaw mo naman ako kasama hahahaha) na siguro hindi
mo alam, pero sobrang na-appreciate ko yung mga pagkikita natin nakraan. thank you
bii diba ang drama hanep hahahaha`;

const audioLinks = {
  click: "https://cdn.pixabay.com/download/audio/2021/08/04/audio_a8176ec0f0.mp3?filename=click-21156.mp3",
  sparkle: "https://cdn.pixabay.com/download/audio/2022/03/22/audio_d1718f2f8b.mp3?filename=magic-1203.mp3"
};

const clueData = [
  { text: "This person waits for your messages.", button: "Suspicious" },
  { text: "This person smiles at random times because of someone.", button: "Very Suspicious" },
  { text: "This person loses arguments in bardagulan.", button: "Skill Issue" },
  { text: "This person may or may not have created an entire website.", button: "That's Crazy" }
];

const folderData = {
  normal: {
    title: "Totally Normal Feelings",
    items: [
      { date: "Before We Even Talked", status: "Crush Detected" }
    ]
  },
  friends: {
    title: "Definitely Just Friends",
    items: [
      { date: "Every Bardagulan Session", status: "Feelings Increasing" }
    ]
  },
  nothing: {
    title: "Nothing To See Here",
    items: [
      { date: "Every Reply Received", status: "Happy" }
    ]
  }
};

const activities = ["Coffee Date", "Milk Tea Date", "Arcade Date", "Picnic Date", "Movie Date", "Bookstore Date", "Surprise Me"];
const foods = ["Pizza", "Burger", "Pasta", "Korean Food", "Ramen", "Dessert"];
const moods = ["Chaotic", "Cozy", "Funny", "Romantic", "Adventure"];

const terminalLines = [
  "Searching...",
  "Finding target...",
  "Target located.",
  "Novie Ann Domincil detected.",
  "Opening confidential file...",
  "WARNING",
  "This file contains classified information.",
  "This file was hidden by someone who is very torpe."
];

init();

function init() {
  registerServiceWorker();
  setupMusic();
  wireButtons();
  renderClues();
  renderFolders();
  renderOptions("activity-options", activities, "activity");
  renderOptions("food-options", foods, "food");
  renderOptions("mood-options", moods, "mood");
  setupButterflyGame();
  setupLetterHunt();
  showScene(state.currentScene);
  refreshUI();
  startOpeningTerminal();
  spawnAmbientParticles();
}

function wireButtons() {
  document.getElementById("continue-anyway").addEventListener("click", () => {
    playSfx("click");
    state.currentScene = "ch1";
    saveAndRender();
  });

  document.getElementById("to-trials").addEventListener("click", () => {
    state.currentScene = "ch2";
    startHeartGame();
    saveAndRender();
  });

  document.getElementById("to-secret-files").addEventListener("click", () => {
    state.currentScene = "ch3";
    saveAndRender();
  });

  document.getElementById("to-password").addEventListener("click", () => {
    state.currentScene = "password";
    saveAndRender();
  });

  document.getElementById("submit-password").addEventListener("click", submitPassword);

  document.getElementById("envelope").addEventListener("click", openEnvelope);

  document.getElementById("to-plot-twist").addEventListener("click", () => {
    state.currentScene = "ch5";
    saveAndRender();
  });

  document.getElementById("to-date-builder").addEventListener("click", () => {
    state.currentScene = "ch6";
    saveAndRender();
  });

  document.getElementById("generate-date").addEventListener("click", generateDatePlan);

  document.getElementById("to-final").addEventListener("click", () => {
    state.currentScene = "final";
    saveAndRender();
  });

  document.getElementById("yes-ending").addEventListener("click", () => setEnding("yes"));
  document.getElementById("maybe-ending").addEventListener("click", () => setEnding("maybe"));
  document.getElementById("restart").addEventListener("click", restartStory);

  document.getElementById("toggle-music").addEventListener("click", toggleMusic);

  document.getElementById("start-memory").addEventListener("click", startMemoryRound);

  document.querySelectorAll("#memory-pad button").forEach((btn) => {
    btn.addEventListener("click", () => memoryPress(Number(btn.dataset.pad), btn));
  });
}

function showScene(key) {
  Object.entries(scenes).forEach(([sceneKey, id]) => {
    const isActive = sceneKey === key;
    document.getElementById(id).classList.toggle("active", isActive);
  });

  if (key === "ch2" && !state.games.hearts) {
    startHeartGame();
  }
}

function refreshUI() {
  const solved = state.clues.filter(Boolean).length;
  document.getElementById("to-trials").disabled = solved < 4;

  document.getElementById("reward-heart").classList.toggle("show", state.games.hearts);
  document.getElementById("heart-surprise").classList.toggle("hidden", !state.games.hearts);
  document.getElementById("reward-butterfly").classList.toggle("show", state.games.butterfly);
  document.getElementById("reward-memory").classList.toggle("show", state.games.memory);
  document.getElementById("to-secret-files").disabled = !(state.games.hearts && state.games.butterfly && state.games.memory);

  const openedAll = Object.values(state.foldersOpened).every(Boolean);
  document.getElementById("to-password").disabled = !openedAll;

  document.getElementById("letters-progress").textContent = `Letters Found: ${getFoundPasswordLetters()}`;

  if (state.passwordUnlocked) {
    document.getElementById("password-feedback").textContent = "Password accepted. Opening file...";
  }

  if (state.confessionRead) {
    document.getElementById("to-plot-twist").classList.remove("hidden");
  }

  const canFinishDate = state.date.generated;
  document.getElementById("to-final").disabled = !canFinishDate;

  if (state.ending) {
    applyEndingResult();
  }

  highlightSelections();
}

function saveAndRender() {
  showScene(state.currentScene);
  refreshUI();
  saveState();
}

function renderClues() {
  const clueGrid = document.getElementById("clue-grid");
  clueGrid.innerHTML = "";

  clueData.forEach((clue, idx) => {
    const card = document.createElement("article");
    card.className = "folder-box";
    const p = document.createElement("p");
    p.textContent = clue.text;
    const btn = document.createElement("button");
    btn.className = "pill";
    btn.textContent = clue.button;
    btn.disabled = state.clues[idx];
    btn.addEventListener("click", () => {
      state.clues[idx] = true;
      popParticles("✨", 10);
      playSfx("sparkle");
      saveAndRender();
      renderClues();
    });
    card.appendChild(p);
    card.appendChild(btn);
    clueGrid.appendChild(card);
  });
}

function startOpeningTerminal() {
  if (state.currentScene !== "opening") {
    return;
  }

  const out = document.getElementById("terminal-output");
  out.textContent = "";
  let i = 0;
  clearInterval(terminalTimer);
  terminalTimer = setInterval(() => {
    if (i >= terminalLines.length) {
      clearInterval(terminalTimer);
      return;
    }
    out.textContent += `${terminalLines[i]}\n`;
    i += 1;
  }, 900);
}

function startHeartGame() {
  if (state.games.hearts) {
    return;
  }

  const arena = document.getElementById("heart-arena");
  const scoreEl = document.getElementById("heart-score");
  let score = Number(scoreEl.textContent) || 0;

  clearInterval(heartSpawner);
  heartSpawner = setInterval(() => {
    if (state.games.hearts) {
      clearInterval(heartSpawner);
      return;
    }
    const heart = document.createElement("button");
    heart.className = "heart-token";
    heart.textContent = "❤";
    heart.style.left = `${Math.random() * 86}%`;
    heart.style.bottom = "-8px";
    heart.addEventListener("click", () => {
      heart.remove();
      score += 1;
      scoreEl.textContent = String(score);
      playSfx("click");
      if (score >= 20) {
        state.games.hearts = true;
        document.getElementById("reward-heart").classList.add("show");
        document.getElementById("heart-surprise").classList.remove("hidden");
        popParticles("💗", 18);
        saveAndRender();
      }
    });
    arena.appendChild(heart);
    setTimeout(() => heart.remove(), 3000);
  }, 420);
}

function setupButterflyGame() {
  const grid = document.getElementById("butterfly-grid");
  const livesEl = document.getElementById("butterfly-lives");
  grid.innerHTML = "";
  const totalTiles = 12;

  if (state.games.butterfly) {
    livesEl.textContent = "3";
    const done = document.createElement("p");
    done.textContent = "Butterfly found. Case file updated.";
    grid.appendChild(done);
    return;
  }

  if (typeof state.butterfly?.target !== "number" || typeof state.butterfly?.lives !== "number") {
    state.butterfly = createButterflyRound(totalTiles);
    saveState();
  }

  livesEl.textContent = String(state.butterfly.lives);
  hiddenButterflyIndex = state.butterfly.target;

  for (let i = 0; i < totalTiles; i += 1) {
    const btn = document.createElement("button");
    btn.className = "butterfly-option";
    btn.textContent = "🌸";
    btn.setAttribute("aria-label", "flower tile");

    if (state.butterfly.misses.includes(i)) {
      btn.textContent = "❌";
      btn.disabled = true;
    }

    btn.addEventListener("click", () => {
      if (state.games.butterfly) {
        return;
      }

      if (i === hiddenButterflyIndex) {
        btn.textContent = "🦋";
        state.games.butterfly = true;
        state.butterfly = { target: hiddenButterflyIndex, misses: [], lives: 3 };
        livesEl.textContent = "3";
        document.getElementById("reward-butterfly").classList.add("show");
        popParticles("🦋", 14);
        playSfx("sparkle");
        saveAndRender();
      } else {
        btn.textContent = "❌";
        btn.disabled = true;
        if (!state.butterfly.misses.includes(i)) {
          state.butterfly.misses.push(i);
        }
        state.butterfly.lives -= 1;
        livesEl.textContent = String(state.butterfly.lives);

        if (state.butterfly.lives <= 0) {
          document.getElementById("reward-butterfly").classList.remove("show");
          state.butterfly = createButterflyRound(totalTiles);
          saveState();
          setTimeout(() => {
            setupButterflyGame();
          }, 650);
          return;
        }

        saveState();
      }
    });
    grid.appendChild(btn);
  }
}

function setupMusic() {
  const btn = document.getElementById("toggle-music");
  btn.textContent = "Play Romantic Music";
}

function createButterflyRound(totalTiles) {
  return { target: Math.floor(Math.random() * totalTiles), misses: [], lives: 3 };
}

function startMemoryRound() {
  if (state.games.memory) {
    return;
  }

  clearTimeout(memoryPlaybackTimer);
  memorySequence = Array.from({ length: 4 }, () => Math.floor(Math.random() * 4));
  memoryInput = [];
  memoryLocked = true;
  document.getElementById("memory-status").textContent = "Status: Watch carefully...";

  let idx = 0;
  const labels = ["A", "B", "C", "D"];

  function showNextPad() {
    const padIndex = memorySequence[idx];
    document.getElementById("memory-status").textContent = `Status: Watch ${labels[padIndex]} (${idx + 1}/4)`;
    flashPad(padIndex);
    idx += 1;

    if (idx >= memorySequence.length) {
      memoryPlaybackTimer = setTimeout(() => {
        memoryLocked = false;
        document.getElementById("memory-status").textContent = "Status: Your turn.";
      }, 850);
      return;
    }

    memoryPlaybackTimer = setTimeout(showNextPad, 950);
  }

  memoryPlaybackTimer = setTimeout(showNextPad, 500);
}

function flashPad(index) {
  const btn = document.querySelector(`#memory-pad button[data-pad='${index}']`);
  if (!btn) {
    return;
  }
  btn.classList.add("flash");
  setTimeout(() => btn.classList.remove("flash"), 600);
}

function memoryPress(index, btn) {
  if (memoryLocked || state.games.memory) {
    return;
  }

  flashPad(index);
  memoryInput.push(index);
  const current = memoryInput.length - 1;
  if (memoryInput[current] !== memorySequence[current]) {
    memoryInput = [];
    memoryLocked = true;
    document.getElementById("memory-status").textContent = "Status: Wrong sequence. Try again.";
    setTimeout(() => {
      memoryLocked = false;
      document.getElementById("memory-status").textContent = "Status: Your turn.";
    }, 700);
    return;
  }

  if (memoryInput.length === memorySequence.length) {
    state.games.memory = true;
    state.currentScene = "ch2";
    memoryLocked = true;
    document.getElementById("memory-status").textContent = "Status: Completed!";
    document.getElementById("reward-memory").classList.add("show");
    btn.blur();
    popParticles("⭐", 16);
    saveAndRender();
  }
}

function renderFolders() {
  const grid = document.getElementById("folder-grid");
  const panel = document.getElementById("evidence-panel");
  grid.innerHTML = "";

  Object.keys(folderData).forEach((key) => {
    const folder = folderData[key];
    const btn = document.createElement("button");
    btn.className = "folder-btn pill";
    btn.textContent = folder.title;
    btn.addEventListener("click", () => {
      state.foldersOpened[key] = true;
      panel.innerHTML = "";
      folder.items.forEach((item, idx) => {
        const block = document.createElement("div");
        block.className = "evidence-item";
        block.innerHTML = `<strong>Evidence #${idx + 1}</strong><br>Date: ${item.date}<br>Status: ${item.status}`;
        panel.appendChild(block);
      });
      popParticles("📁", 8);
      saveAndRender();
    });
    grid.appendChild(btn);
  });
}

function setupLetterHunt() {
  const holder = document.getElementById("letter-hunt");
  holder.innerHTML = "";
  ensurePasswordHunt();

  state.passwordHunt.order.forEach((passwordIndex, displayIndex) => {
    const letter = PASSWORD[passwordIndex];
    const chip = document.createElement("button");
    chip.className = "letter-chip";
    chip.textContent = "?";
    chip.style.left = `${(displayIndex * 29 + 7) % 90}%`;
    chip.style.top = `${(displayIndex * 37 + 11) % 85}%`;
    chip.addEventListener("click", () => {
      if (state.passwordHunt.found.includes(displayIndex)) {
        return;
      }
      state.passwordHunt.found.push(displayIndex);
      chip.textContent = letter;
      chip.disabled = true;
      playSfx("click");
      refreshUI();
      saveState();
    });
    holder.appendChild(chip);
  });

  state.passwordHunt.found.forEach((displayIndex) => {
    const chip = holder.children[displayIndex];
    const passwordIndex = state.passwordHunt.order[displayIndex];
    if (chip && typeof passwordIndex === "number") {
      chip.textContent = PASSWORD[passwordIndex];
      chip.disabled = true;
    }
  });
}

function ensurePasswordHunt() {
  const total = PASSWORD.length;
  const hunt = state.passwordHunt;
  const hasValidOrder = hunt
    && Array.isArray(hunt.order)
    && hunt.order.length === total
    && new Set(hunt.order).size === total
    && hunt.order.every((idx) => Number.isInteger(idx) && idx >= 0 && idx < total);

  if (!hasValidOrder) {
    state.passwordHunt = { order: createShuffledIndexes(total), found: [] };
    return;
  }

  if (!Array.isArray(state.passwordHunt.found)) {
    state.passwordHunt.found = [];
  }

  state.passwordHunt.found = state.passwordHunt.found.filter((idx) => (
    Number.isInteger(idx) && idx >= 0 && idx < total
  ));
}

function getFoundPasswordLetters() {
  ensurePasswordHunt();
  return state.passwordHunt.found.map((displayIndex) => {
    const passwordIndex = state.passwordHunt.order[displayIndex];
    return PASSWORD[passwordIndex];
  }).join(" ");
}

function createShuffledIndexes(total) {
  const indexes = Array.from({ length: total }, (_, idx) => idx);

  for (let i = indexes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
  }

  const stillInOrder = indexes.every((value, idx) => value === idx);
  if (stillInOrder && indexes.length > 1) {
    [indexes[0], indexes[indexes.length - 1]] = [indexes[indexes.length - 1], indexes[0]];
  }

  return indexes;
}

function submitPassword() {
  const input = document.getElementById("password-input");
  const feedback = document.getElementById("password-feedback");
  const value = input.value.trim().toUpperCase();
  if (value !== PASSWORD) {
    feedback.textContent = "Access denied. Keep investigating.";
    popParticles("❌", 6);
    return;
  }

  state.passwordUnlocked = true;
  feedback.textContent = "Password accepted. Initiating glitch...";
  document.body.classList.add("glitch");
  playSfx("sparkle");
  setTimeout(() => {
    document.body.classList.remove("glitch");
    state.currentScene = "confession";
    saveAndRender();
  }, 1300);
}

function openEnvelope() {
  const card = document.getElementById("confession-card");
  const typewriter = document.getElementById("typewriter");
  const continueBtn = document.getElementById("to-plot-twist");

  if (confessionTimer) {
    return;
  }

  if (state.confessionRead) {
    card.classList.remove("hidden");
    typewriter.textContent = confessionText;
    continueBtn.classList.remove("hidden");
    return;
  }

  card.classList.remove("hidden");
  typewriter.textContent = "";
  continueBtn.classList.add("hidden");

  let index = 0;
  const speed = 24;
  confessionTimer = setInterval(() => {
    typewriter.textContent += confessionText[index];
    index += 1;
    if (index >= confessionText.length) {
      clearInterval(confessionTimer);
      confessionTimer = null;
      state.confessionRead = true;
      continueBtn.classList.remove("hidden");
      popParticles("💖", 24);
      saveState();
    }
  }, speed);
}

function renderOptions(containerId, options, category) {
  const wrap = document.getElementById(containerId);
  wrap.innerHTML = "";
  options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.textContent = opt;
    btn.addEventListener("click", () => {
      state.date[category] = opt;
      highlightSelections();
      saveState();
    });
    wrap.appendChild(btn);
  });
}

function highlightSelections() {
  highlightGroup("activity-options", state.date.activity);
  highlightGroup("food-options", state.date.food);
  highlightGroup("mood-options", state.date.mood);
}

function highlightGroup(containerId, selectedValue) {
  const buttons = document.querySelectorAll(`#${containerId} button`);
  buttons.forEach((btn) => {
    btn.classList.toggle("selected", btn.textContent === selectedValue);
  });
}

function generateDatePlan() {
  if (!state.date.activity || !state.date.food || !state.date.mood) {
    document.getElementById("date-result").textContent = "Choose activity, food, and mood first.";
    return;
  }

  const plans = {
    Chaotic: "We start with a random challenge and end with an unexpected adventure selfie.",
    Cozy: "We take our time, talk about life, and enjoy calm moments.",
    Funny: "We roast each other in a friendly way and collect inside jokes.",
    Romantic: "We slow down and make the whole date feel cinematic.",
    Adventure: "We explore new spots and make spontaneous side quests."
  };

  state.date.generated = true;
  document.getElementById("date-result").textContent = `Date Plan: ${state.date.activity}, with ${state.date.food}, in a ${state.date.mood.toLowerCase()} mood. ${plans[state.date.mood]}`;
  popParticles("✨", 16);
  saveAndRender();
}

function setEnding(type) {
  state.ending = type;
  applyEndingResult();
  saveState();
}

function applyEndingResult() {
  const msg = document.getElementById("ending-message");
  const ach = document.getElementById("achievement");
  if (state.ending === "yes") {
    msg.textContent = "Confetti. Fireworks. Celebration.";
    ach.textContent = 'Achievement Unlocked: "The Good Ending"';
    popParticles("🎉", 50);
  } else if (state.ending === "maybe") {
    msg.textContent = "No worries. Some stories take a little more time.";
    ach.textContent = 'Achievement Unlocked: "To Be Continued..."';
    popParticles("⭐", 40);
  }
}

async function toggleMusic() {
  const btn = document.getElementById("toggle-music");

  if (musicEngine?.playing) {
    stopRomanticMusic();
    btn.textContent = "Play Romantic Music";
    return;
  }

  try {
    await startRomanticMusic();
    btn.textContent = "Pause Romantic Music";
  } catch (error) {
    btn.textContent = "Tap Again for Music";
  }
}

async function startRomanticMusic() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) {
    throw new Error("Web Audio is not supported.");
  }

  if (!musicEngine) {
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0.18;
    master.connect(context.destination);
    musicEngine = {
      context,
      master,
      step: 0,
      timer: null,
      playing: false
    };
  }

  if (musicEngine.context.state === "suspended") {
    await musicEngine.context.resume();
  }

  musicEngine.playing = true;
  playRomanticStep();
  musicEngine.timer = setInterval(playRomanticStep, 620);
}

function stopRomanticMusic() {
  if (!musicEngine) {
    return;
  }

  clearInterval(musicEngine.timer);
  musicEngine.timer = null;
  musicEngine.playing = false;
}

function playRomanticStep() {
  if (!musicEngine?.playing) {
    return;
  }

  const chords = [
    [261.63, 329.63, 392.00],
    [220.00, 261.63, 349.23],
    [174.61, 220.00, 329.63],
    [196.00, 246.94, 392.00]
  ];
  const melody = [523.25, 493.88, 440.00, 392.00, 440.00, 493.88, 523.25, 659.25];
  const chord = chords[Math.floor(musicEngine.step / 4) % chords.length];
  const melodyNote = melody[musicEngine.step % melody.length];
  const now = musicEngine.context.currentTime;

  chord.forEach((frequency) => {
    playTone(frequency, now, 1.25, 0.035, "sine");
  });

  playTone(melodyNote, now, 0.42, 0.075, "triangle");
  musicEngine.step += 1;
}

function playTone(frequency, startTime, duration, volume, type) {
  const oscillator = musicEngine.context.createOscillator();
  const gain = musicEngine.context.createGain();

  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(gain);
  gain.connect(musicEngine.master);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.05);
}

function playSfx(kind) {
  const sfx = document.getElementById("sfx");
  const src = kind === "sparkle" ? audioLinks.sparkle : audioLinks.click;
  sfx.src = src;
  sfx.currentTime = 0;
  sfx.play().catch(() => {});
}

function popParticles(icon, count) {
  for (let i = 0; i < count; i += 1) {
    setTimeout(() => {
      const node = document.createElement("div");
      node.className = "particle";
      node.textContent = icon;
      node.style.left = `${Math.random() * 95}%`;
      node.style.top = `${65 + Math.random() * 25}%`;
      document.body.appendChild(node);
      setTimeout(() => node.remove(), 4000);
    }, i * 28);
  }
}

function spawnAmbientParticles() {
  const layer = document.getElementById("fx-layer");
  const icons = ["🦋", "✨", "⭐", "💗"];
  setInterval(() => {
    const node = document.createElement("div");
    node.className = "particle";
    node.textContent = icons[Math.floor(Math.random() * icons.length)];
    node.style.left = `${Math.random() * 100}%`;
    node.style.top = "105%";
    layer.appendChild(node);
    setTimeout(() => node.remove(), 4500);
  }, 850);
}

function restartStory() {
  state = JSON.parse(JSON.stringify(defaultState));
  saveState();
  location.reload();
}

function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) {
      return JSON.parse(JSON.stringify(defaultState));
    }
    return { ...JSON.parse(JSON.stringify(defaultState)), ...JSON.parse(raw) };
  } catch (error) {
    return JSON.parse(JSON.stringify(defaultState));
  }
}

function saveState() {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}
