(function () {
  var unlock = document.querySelector(".unlock");
  if (!unlock) return;

  function instructionNodes() {
    return Array.prototype.slice.call(document.querySelectorAll("aside .muted, .page-hero .muted"));
  }

  function hideInstructions() {
    instructionNodes().forEach(function (node) {
      var text = (node.textContent || "").toLowerCase();
      if (text.indexOf("unlocks after the timer") !== -1) {
        node.hidden = true;
        node.setAttribute("data-look-instruction", "1");
      }
    });
  }

  function moveGuide() {
    var heading = null;
    unlock.querySelectorAll(".guide-heading").forEach(function (node) {
      if (!heading && /ask the guide/i.test(node.textContent || "")) heading = node;
    });
    var slot = unlock.querySelector(".guide-slot");
    if (!heading || !slot) return;

    var description = document.getElementById("stage-description");
    var story = document.getElementById("stage-story");
    var formed = document.getElementById("stage-formed");
    var asked = document.getElementById("stage-asked");
    var anchor = description || story || formed || asked;
    if (anchor && anchor.parentNode === unlock) {
      if (anchor.nextSibling) {
        unlock.insertBefore(heading, anchor.nextSibling);
        unlock.insertBefore(slot, heading.nextSibling);
      } else {
        unlock.appendChild(heading);
        unlock.appendChild(slot);
      }
      return;
    }

    var earn = document.getElementById("earn-btn");
    var earnWrap = earn && (earn.closest("p") || earn);
    if (earnWrap && earnWrap.parentNode === unlock) {
      unlock.insertBefore(heading, earnWrap);
      unlock.insertBefore(slot, earnWrap);
    }
  }

  function revealed() {
    return unlock.style.display !== "none" && getComputedStyle(unlock).display !== "none";
  }

  function apply() {
    if (!revealed()) return;
    hideInstructions();
    moveGuide();
  }

  apply();
  var observer = new MutationObserver(apply);
  observer.observe(unlock, { attributes: true, attributeFilter: ["style", "class"] });
  document.querySelector("[data-unlock]")?.addEventListener("click", function () {
    window.setTimeout(apply, 0);
  });
})();
