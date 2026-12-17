const SENTENCE_BANK = [
  "Great things are done by a series of small efforts brought together.",
  "Consistent practice turns difficult skills into natural habits over time.",
  "Learning to write code means learning to solve problems one clear step at a time.",
  "Patience and curiosity make every challenge easier to understand.",
  "The best way to improve is to practice with purpose and notice small mistakes.",
  "A focused mind can turn a short practice session into meaningful progress.",
  "Keep your hands relaxed, watch the text, and let accuracy lead speed.",
  "Good software is built through clear thinking, useful feedback, and many small iterations.",
  "Every new project is a chance to become a better problem solver.",
  "Success is the result of showing up repeatedly and continuing when the first attempt is not perfect.",
  "When a task feels difficult, break it into smaller pieces and solve them in order.",
  "Simple steps create momentum, and momentum creates confidence.",
  "Typing quickly is useful, but typing accurately is the foundation.",
  "Build a steady rhythm first and speed will follow naturally with enough practice.",
  "Clear goals make it easier to measure progress and choose the next useful step.",
  "A thoughtful interface should make important actions easy to discover.",
  "Small improvements become powerful when they are repeated every day.",
  "Good developers test their ideas, learn from feedback, and keep refining the result.",
  "Focus on the character in front of you instead of worrying about the final score.",
  "Reliable progress comes from balancing ambition with a process you can repeat.",
  "The strongest solutions are often simple enough to explain and flexible enough to grow.",
  "Careful attention today can prevent a confusing problem tomorrow.",
  "Practice should feel challenging enough to teach you something without becoming overwhelming.",
  "Every completed attempt gives you information that can improve the next attempt."
];
const FALLBACK_WORDS = SENTENCE_BANK.join(" ").split(" ");

const quoteElement = document.querySelector("#quote");
const inputElement = document.querySelector("#quote-input");
const timerElement = document.querySelector("#timer");
const startButton = document.querySelector("#start-test");
const stopButton = document.querySelector("#stop-test");
const newTextButton = document.querySelector("#new-test");
const resultElement = document.querySelector("#result");
const wpmElement = document.querySelector("#wpm");
const accuracyElement = document.querySelector("#accuracy");
const mistakesElement = document.querySelector("#mistakes");
const charactersElement = document.querySelector("#characters");
const liveWpmElement = document.querySelector("#wpm-live");
const liveAccuracyElement = document.querySelector("#accuracy-live");
const highestSpeedElement = document.querySelector("#highest-speed");
const chartCanvas = document.querySelector("#wpm-chart");
const chartEmpty = document.querySelector("#chart-empty");
const chartTooltip = document.querySelector("#chart-tooltip");
const clearHistoryButton = document.querySelector("#clear-history");
const soundToggle = document.querySelector("#sound-toggle");
const wordChoices = document.querySelectorAll("[data-words]");
const timeChoices = document.querySelectorAll("[data-time]");
const modeButtons = document.querySelectorAll("[data-mode]");
const timeOptions = document.querySelector("#time-options");
const wordOptions = document.querySelector("#word-options");

const state = { quote: "", mode: "time", wordCount: 60, duration: 60, seconds: 60, mistakes: 0, intervalId: null, startedAt: 0, previousInputLength: 0, running: false, finished: false, lastText: "" };
let chartPoints = [];
let soundEnabled = localStorage.getItem("type2test-sound-enabled") !== "false";
let audioContext;

function syncSoundToggle() {
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.setAttribute("aria-label", soundEnabled ? "Turn sounds off" : "Turn sounds on");
  soundToggle.title = soundEnabled ? "Turn sounds off" : "Turn sounds on";
  soundToggle.querySelector(".sound-label").textContent = soundEnabled ? "Sound on" : "Sound off";
}

function playClickSound() {
  if (!soundEnabled) return;
  audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(620, audioContext.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(420, audioContext.currentTime + 0.045);
  gain.gain.setValueAtTime(0.045, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.055);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.055);
}

function playTypingSound(isCorrect) {
  if (!soundEnabled) return;
  audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === "suspended") audioContext.resume();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = isCorrect ? "triangle" : "sawtooth";
  oscillator.frequency.setValueAtTime(isCorrect ? 720 : 145, now);
  if (isCorrect) oscillator.frequency.exponentialRampToValueAtTime(500, now + 0.035);
  else oscillator.frequency.exponentialRampToValueAtTime(85, now + 0.095);
  gain.gain.setValueAtTime(isCorrect ? 0.035 : 0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + (isCorrect ? 0.045 : 0.11));
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + (isCorrect ? 0.045 : 0.11));
}

function readHighestSpeed() { return Number(localStorage.getItem("type2test-highest-speed") || 0); }
function renderHighestSpeed() { highestSpeedElement.textContent = `${readHighestSpeed()} WPM`; }
function saveHighestSpeed(wpm) { if (wpm > readHighestSpeed()) localStorage.setItem("type2test-highest-speed", String(wpm)); renderHighestSpeed(); }
function readWpmHistory() { try { return JSON.parse(localStorage.getItem("type2test-wpm-history") || "[]"); } catch (error) { return []; } }
function saveWpmResult(wpm) {
  const history = readWpmHistory();
  history.push({ wpm, date: new Date().toLocaleDateString([], { month: "short", day: "numeric" }) });
  localStorage.setItem("type2test-wpm-history", JSON.stringify(history.slice(-12)));
  drawWpmChart();
}
function drawWpmChart() {
  const history = readWpmHistory();
  const context = chartCanvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const width = chartCanvas.clientWidth || 900;
  const height = 270;
  chartCanvas.width = width * ratio;
  chartCanvas.height = height * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  chartPoints = [];
  chartEmpty.hidden = history.length > 0;
  if (!history.length) return;
  const padding = { top: 24, right: 28, bottom: 38, left: 42 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxWpm = Math.max(20, Math.ceil(Math.max(...history.map((item) => item.wpm), 20) / 10) * 10);
  context.font = "11px JetBrains Mono, monospace";
  context.lineWidth = 1;
  context.strokeStyle = "#252a28";
  context.fillStyle = "#666d6a";
  for (let step = 0; step <= 4; step += 1) {
    const y = padding.top + (plotHeight * step) / 4;
    context.beginPath(); context.moveTo(padding.left, y); context.lineTo(width - padding.right, y); context.stroke();
    context.fillText(String(Math.round(maxWpm - (maxWpm * step) / 4)), 10, y + 4);
  }
  const points = history.map((item, index) => ({ x: history.length === 1 ? padding.left + plotWidth / 2 : padding.left + (plotWidth * index) / (history.length - 1), y: padding.top + plotHeight - (Math.min(item.wpm, maxWpm) / maxWpm) * plotHeight, wpm: item.wpm, date: item.date }));
  chartPoints = points;
  context.strokeStyle = "#18c7a2"; context.lineWidth = 2; context.beginPath();
  points.forEach((point, index) => index === 0 ? context.moveTo(point.x, point.y) : context.lineTo(point.x, point.y));
  context.stroke();
  points.forEach((point, index) => { context.fillStyle = "#b8f04b"; context.beginPath(); context.arc(point.x, point.y, 4, 0, Math.PI * 2); context.fill(); context.fillStyle = "#666d6a"; context.fillText(history[index].date, point.x - 16, height - 13); });
}

function makeWordCount(text, count) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  let index = 0;
  while (words.length < count) { words.push(FALLBACK_WORDS[index % FALLBACK_WORDS.length]); index += 1; }
  return words.slice(0, count).join(" ");
}

function renderQuote(text) {
  state.quote = makeWordCount(text, state.wordCount);
  let characterIndex = 0;
  quoteElement.innerHTML = state.quote.split(" ").map((word) => {
    const wordMarkup = [...word].map((character) => `<span data-index="${characterIndex++}">${character}</span>`).join("");
    return `<span class="word">${wordMarkup}</span>`;
  }).join(" ");
}

async function loadText() {
  newTextButton.disabled = true; startButton.disabled = true;
  let recentTexts = [];
  try { recentTexts = JSON.parse(localStorage.getItem("type2test-recent-texts") || "[]"); } catch (error) { recentTexts = []; }
  const targetWords = state.mode === "words" ? state.wordCount : 100;
  let nextText = "";
  try {
    const apiText = await fetchRandomApiText(targetWords);
    if (apiText && apiText !== state.lastText && !recentTexts.includes(apiText)) nextText = apiText;
  } catch (error) { /* Use the local generator when the free API is unavailable. */ }
  if (!nextText) nextText = generateLocalPassage();
  state.lastText = nextText;
  recentTexts.push(nextText);
  localStorage.setItem("type2test-recent-texts", JSON.stringify(recentTexts.slice(-30)));
  renderQuote(nextText);
  newTextButton.disabled = false; startButton.disabled = false;
}

async function fetchRandomApiText(targetWords) {
  const quotes = [];
  let wordTotal = 0;
  for (let request = 0; request < 20 && wordTotal < targetWords + 15; request += 1) {
    const response = await fetch(`https://dummyjson.com/quotes/random?type=typing&request=${Date.now()}-${request}`, { cache: "no-store" });
    if (!response.ok) throw new Error("Random text API unavailable");
    const quote = (await response.json()).quote?.trim();
    if (quote) { quotes.push(quote); wordTotal += quote.split(/\s+/).length; }
  }
  return quotes.join(" ");
}

function generateLocalPassage() {
  const shuffled = [...SENTENCE_BANK].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 10).join(" ");
}

function resetMetrics() {
  state.seconds = state.duration; state.mistakes = 0; state.finished = false;
  timerElement.textContent = state.mode === "time" ? `${state.duration}s` : `${state.wordCount} words`; mistakesElement.textContent = "0"; charactersElement.textContent = "0";
  wpmElement.textContent = "0 WPM"; accuracyElement.textContent = "0%"; liveWpmElement.textContent = "0"; liveAccuracyElement.textContent = "100%"; resultElement.hidden = true;
}

function calculateResults() {
  const typed = inputElement.value;
  const elapsedSeconds = state.mode === "time" ? Math.max(1, state.duration - state.seconds) : Math.max(1, (performance.now() - state.startedAt) / 1000);
  const minutes = elapsedSeconds / 60;
  const correctCharacters = [...typed].filter((character, index) => character === state.quote[index]).length;
  const wpm = Math.round((correctCharacters / 5) / minutes);
  const accuracy = typed.length ? Math.round((correctCharacters / typed.length) * 100) : 0;
  wpmElement.textContent = `${Math.max(0, wpm)} WPM`; accuracyElement.textContent = `${accuracy}%`;
  mistakesElement.textContent = state.mistakes; charactersElement.textContent = typed.length;
  liveWpmElement.textContent = Math.max(0, wpm); liveAccuracyElement.textContent = `${accuracy}%`;
  return Math.max(0, wpm);
}

function paintTypedCharacters() {
  const typed = inputElement.value;
  if (typed.length > state.previousInputLength && state.running) {
    playTypingSound(typed[typed.length - 1] === state.quote[typed.length - 1]);
  }
  state.previousInputLength = typed.length;
  const characters = quoteElement.querySelectorAll("span[data-index]");
  state.mistakes = 0;
  characters.forEach((character, index) => {
    character.classList.remove("correct", "wrong", "current");
    if (index < typed.length) {
      if (typed[index] === state.quote[index]) character.classList.add("correct");
      else { character.classList.add("wrong"); state.mistakes += 1; }
    }
  });
  const current = quoteElement.querySelector(`[data-index="${typed.length}"]`);
  if (current) current.classList.add("current");
  mistakesElement.textContent = state.mistakes; charactersElement.textContent = typed.length;
  calculateResults();
  if (typed.length >= state.quote.length) finishTest();
}

function tick() { if (state.mode !== "time") return; state.seconds -= 1; timerElement.textContent = `${state.seconds}s`; if (state.seconds <= 0) finishTest(); }
function setSettingsDisabled(disabled) { wordChoices.forEach((choice) => { choice.disabled = disabled; }); timeChoices.forEach((choice) => { choice.disabled = disabled; }); modeButtons.forEach((choice) => { choice.disabled = disabled; }); }
function updateMode(mode) { state.mode = mode; timeOptions.hidden = mode !== "time"; wordOptions.hidden = mode !== "words"; modeButtons.forEach((button) => button.classList.toggle("active", button.dataset.mode === mode)); resetTest(); }

function startTest() {
  if (state.running || !state.quote || startButton.disabled) return;
  resetMetrics(); state.running = true; state.startedAt = performance.now(); state.previousInputLength = 0; inputElement.disabled = false; inputElement.value = ""; inputElement.focus();
  startButton.hidden = true; stopButton.hidden = false; newTextButton.disabled = true; setSettingsDisabled(true);
  state.intervalId = state.mode === "time" ? window.setInterval(tick, 1000) : null;
}

function finishTest() {
  if (!state.running && state.finished) return;
  state.running = false; state.finished = true; window.clearInterval(state.intervalId); inputElement.disabled = true;
  timerElement.textContent = "done";
  startButton.hidden = false; stopButton.hidden = true; newTextButton.disabled = false; setSettingsDisabled(false);
  const finalWpm = calculateResults(); saveHighestSpeed(finalWpm); saveWpmResult(finalWpm); resultElement.hidden = false;
}

function resetTest() {
  window.clearInterval(state.intervalId); state.running = false; state.previousInputLength = 0; inputElement.disabled = true; inputElement.value = "";
  startButton.hidden = false; stopButton.hidden = true; newTextButton.disabled = false; setSettingsDisabled(false); resetMetrics(); loadText();
}

inputElement.addEventListener("input", paintTypedCharacters);
startButton.addEventListener("click", startTest);
stopButton.addEventListener("click", finishTest);
newTextButton.addEventListener("click", resetTest);
modeButtons.forEach((button) => button.addEventListener("click", () => updateMode(button.dataset.mode)));
wordChoices.forEach((button) => button.addEventListener("click", () => { wordChoices.forEach((choice) => choice.classList.remove("active")); button.classList.add("active"); state.wordCount = Number(button.dataset.words); resetTest(); }));
timeChoices.forEach((button) => button.addEventListener("click", () => { timeChoices.forEach((choice) => choice.classList.remove("active")); button.classList.add("active"); state.duration = Number(button.dataset.time); resetTest(); }));

clearHistoryButton.addEventListener("click", () => { localStorage.removeItem("type2test-wpm-history"); drawWpmChart(); });
window.addEventListener("resize", drawWpmChart);
chartCanvas.addEventListener("mousemove", (event) => {
  const bounds = chartCanvas.getBoundingClientRect();
  const scaleX = chartCanvas.clientWidth / bounds.width;
  const scaleY = chartCanvas.clientHeight / bounds.height;
  const x = (event.clientX - bounds.left) * scaleX;
  const y = (event.clientY - bounds.top) * scaleY;
  const point = chartPoints.find((candidate) => Math.hypot(candidate.x - x, candidate.y - y) <= 11);
  if (!point) { chartTooltip.hidden = true; return; }
  chartTooltip.textContent = `${point.wpm} WPM · ${point.date}`;
  chartTooltip.style.left = `${Math.min(x + 12, chartCanvas.clientWidth - 130)}px`;
  chartTooltip.style.top = `${Math.max(8, y - 38)}px`;
  chartTooltip.hidden = false;
});
chartCanvas.addEventListener("mouseleave", () => { chartTooltip.hidden = true; });

document.addEventListener("click", (event) => {
  if (event.target.closest("#sound-toggle")) return;
  if (event.target.closest("button, a")) playClickSound();
});
soundToggle.addEventListener("click", () => {
  if (soundEnabled) playClickSound();
  soundEnabled = !soundEnabled;
  localStorage.setItem("type2test-sound-enabled", String(soundEnabled));
  syncSoundToggle();
});

syncSoundToggle();
renderHighestSpeed();
drawWpmChart();
resetMetrics();
loadText();
