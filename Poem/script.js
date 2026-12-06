// Управление: вход со звуком, пауза, выключение звука.
// Стих и вся анимация остаются в CSS: скрипт только запускает и останавливает их.

const stage = document.getElementById("stage");
const song = document.getElementById("song");
const gate = document.getElementById("gate");
const enterBtn = document.getElementById("enter-btn");
const pauseBtn = document.getElementById("pause-btn");
const soundBtn = document.getElementById("sound-btn");

function enter() {
  gate.classList.add("is-hidden");
  stage.classList.add("is-playing"); // CSS снимает паузу с анимаций
  song.volume = 0.8;
  song.play().catch(() => {
    soundBtn.textContent = "Sound : off";
  });
}

function togglePause() {
  if (!stage.classList.contains("is-playing")) return;
  const paused = stage.classList.toggle("is-paused");
  pauseBtn.textContent = paused ? "Pause : run" : "Pause";
  if (paused) {
    song.pause();
  } else {
    song.play().catch(() => {});
  }
}

function toggleSound() {
  song.muted = !song.muted;
  soundBtn.textContent = song.muted ? "Sound : off" : "Sound : on";
}

enterBtn.addEventListener("click", enter);
pauseBtn.addEventListener("click", togglePause);
soundBtn.addEventListener("click", toggleSound);

document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && document.activeElement.tagName !== "BUTTON") {
    event.preventDefault();
    togglePause();
  }
});
