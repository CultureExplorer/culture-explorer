(function () {
  function paintIfBlank() {
    var detail = document.getElementById("day-detail");
    if (!detail) return;
    if (detail.textContent && detail.textContent.trim()) return;
    var firstDay = document.querySelector(".day-tab");
    if (firstDay) firstDay.click();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      window.setTimeout(paintIfBlank, 50);
      window.setTimeout(paintIfBlank, 400);
    });
  } else {
    window.setTimeout(paintIfBlank, 50);
    window.setTimeout(paintIfBlank, 400);
  }
})();
