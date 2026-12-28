(function () {
  const unlock = document.querySelector(".unlock");
  if (!unlock) return;

  function instructionNodes() {
    return Array.prototype.filter.call(document.querySelectorAll("p.muted, .muted"), function (node) {
      return /unlocks after the timer/i.test(node.textContent || "");
    });
  }

  function hideInstructions() {
    instructionNodes().forEach(function (node) {
      node.hidden = true;
      node.setAttribute("data-look-instruction", "1");
    });
  }

  function guideHeading() {
    return Array.prototype.find.call(unlock.querySelectorAll(".guide-heading"), function (node) {
      return /ask the guide/i.test(node.textContent || "");
    });
  }

  function moveGuideBelowReading() {
    const heading = guideHeading();
    const slot = unlock.querySelector(".guide-slot");
    if (!heading || !slot) return;
    if (heading.getAttribute("data-look-moved") === "1") return;

    heading.setAttribute("data-look-moved", "1");
    const earn = document.getElementById("earn-btn");
    const anchor = earn && earn.closest("p") ? earn.closest("p") : earn;
    if (anchor && anchor.parentElement === unlock) {
      unlock.insertBefore(heading, anchor);
      unlock.insertBefore(slot, anchor);
      return;
    }

    const description = document.getElementById("stage-description");
    const story = document.getElementById("stage-story");
    const formed = document.getElementById("stage-formed");
    const asked = document.getElementById("stage-asked");
    const after = description || story || formed || asked;
    if (!after) return;
    after.insertAdjacentElement("afterend", heading);
    heading.insertAdjacentElement("afterend", slot);
  }

  function onReveal() {
    if (unlock.style.display === "none") return;
    hideInstructions();
    moveGuideBelowReading();
  }

  const observer = new MutationObserver(onReveal);
  observer.observe(unlock, { attributes: true, attributeFilter: ["style"] });
  document.querySelector("[data-unlock]")?.addEventListener("click", function () {
    window.setTimeout(onReveal, 0);
  });
  onReveal();
})();
