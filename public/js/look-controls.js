(function () {
  var startBtn = document.querySelector("[data-start]");
  var lookedBtn = document.querySelector("[data-unlock]");
  if (!startBtn || !lookedBtn) return;

  var timer = document.querySelector("[data-timer]");
  if (timer) {
    timer.setAttribute("data-seconds", "180");
    if (((timer.textContent || "").trim() === "05:00") || ((timer.textContent || "").trim() === "01:00")) {
      timer.textContent = "03:00";
    }
  }
  startBtn.textContent = "Start 3-minute look";

  lookedBtn.classList.add("look-skip");
  lookedBtn.style.display = "";
  lookedBtn.removeAttribute("hidden");
  lookedBtn.textContent = "I have looked";
  lookedBtn.setAttribute("aria-label", "I have looked. Open the reading now.");

  startBtn.addEventListener("click", function () {
    lookedBtn.style.display = "";
  });
})();
