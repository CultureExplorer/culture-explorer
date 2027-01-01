(function () {
  const timerEl = document.querySelector("[data-timer]");
  if (!timerEl) return;

  const tagEl = document.querySelector(".page-hero .tag") || document.querySelector(".tag");
  const kind = ((tagEl && tagEl.textContent) || "").trim();
  if (!/^(Painting|Sculpture|Architecture|Artifact|Living traditions)\b/i.test(kind)) return;

  const initialSeconds = Number(timerEl.getAttribute("data-seconds") || 0);
  const initialLabel = (timerEl.textContent || "").trim();
  if (initialSeconds !== 180 && initialLabel !== "03:00") return;

  const startBtn = document.querySelector("[data-start]");
  const controls = startBtn && startBtn.parentElement;
  if (!controls) return;

  const extendBtn = document.createElement("button");
  extendBtn.className = "btn";
  extendBtn.type = "button";
  extendBtn.setAttribute("data-extend", "");
  extendBtn.textContent = "Extend to 10 minutes";
  extendBtn.style.display = "none";
  controls.appendChild(extendBtn);

  const status = document.createElement("p");
  status.className = "muted look-extend-status";
  status.setAttribute("data-look-status", "");
  status.setAttribute("aria-live", "polite");
  status.style.display = "none";
  controls.insertAdjacentElement("afterend", status);

  let lookingStarted = false;
  let offered = false;
  let extended = false;
  let extendInterval = null;

  function render(seconds) {
    const safe = Math.max(0, seconds);
    const m = String(Math.floor(safe / 60)).padStart(2, "0");
    const s = String(safe % 60).padStart(2, "0");
    timerEl.textContent = m + ":" + s;
  }

  function setStatus(text) {
    status.textContent = text;
    status.style.display = "";
  }

  function offerExtend() {
    if (offered || extended || !lookingStarted) return;
    if ((timerEl.textContent || "").trim() !== "00:00") return;
    offered = true;
    extendBtn.style.display = "";
  }

  if (startBtn) {
    startBtn.addEventListener("click", function () {
      lookingStarted = true;
    });
  }

  const observer = new MutationObserver(offerExtend);
  observer.observe(timerEl, { childList: true, characterData: true, subtree: true });

  extendBtn.addEventListener("click", function (ev) {
    ev.preventDefault();
    if (extended) return;
    extended = true;
    extendBtn.style.display = "none";
    setStatus("Extended to 10 minutes — take your time.");

    let remaining = 420;
    render(remaining);
    extendInterval = setInterval(function () {
      remaining -= 1;
      render(remaining);
      if (remaining <= 0) {
        clearInterval(extendInterval);
        extendInterval = null;
        setStatus("10 minutes complete.");
      }
    }, 1000);
  });
})();
