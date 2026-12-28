(function () {
  var startBtn = document.querySelector("[data-start]");
  var lookedBtn = document.querySelector("[data-unlock]");
  if (!startBtn || !lookedBtn) return;

  var timer = document.querySelector("[data-timer]");
  var seconds = timer ? Number(timer.getAttribute("data-seconds") || 0) : 0;
  if (seconds === 180 || ((timer && timer.textContent) || "").trim() === "03:00") {
    startBtn.textContent = "Start 3-minute look";
  }

  lookedBtn.classList.add("look-skip");
  lookedBtn.style.display = "";
  lookedBtn.removeAttribute("hidden");
  lookedBtn.textContent = "I have looked";
  lookedBtn.setAttribute("aria-label", "I have looked. Open the reading now.");

  startBtn.addEventListener("click", function () {
    lookedBtn.style.display = "";
  });
})();
