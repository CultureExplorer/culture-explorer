(function () {
  var unlock = document.querySelector(".unlock");
  var timer = document.querySelector("[data-timer]");
  if (!unlock && !timer) return;

  function revealed() {
    if (!unlock) return false;
    return unlock.style.display !== "none" && getComputedStyle(unlock).display !== "none";
  }

  function markComplete() {
    if (!revealed()) return;
    if (timer) {
      timer.hidden = true;
      timer.setAttribute("data-look-complete", "1");
    }
    var status = document.querySelector("[data-look-status]");
    if (status && !(status.textContent || "").trim()) {
      status.hidden = false;
      status.style.display = "";
      status.textContent = "Looking complete. The reading is open below.";
    } else if (!status && timer && timer.parentNode && !document.querySelector("[data-look-complete-note]")) {
      var note = document.createElement("p");
      note.className = "muted";
      note.setAttribute("data-look-complete-note", "1");
      note.textContent = "Looking complete. The reading is open below.";
      timer.insertAdjacentElement("afterend", note);
    }
    var next = document.getElementById("next-work");
    if (next) {
      next.style.display = "";
      next.removeAttribute("hidden");
    }
    var extend = document.querySelector("[data-extend]");
    if (extend && (timer && (timer.textContent || "").trim() === "00:00")) {
      extend.style.display = "";
    }
  }

  markComplete();
  if (unlock) {
    new MutationObserver(markComplete).observe(unlock, { attributes: true, attributeFilter: ["style", "class"] });
  }
  document.querySelector("[data-unlock]")?.addEventListener("click", function () {
    window.setTimeout(markComplete, 0);
  });
})();
