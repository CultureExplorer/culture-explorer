(function () {
  var detail = document.getElementById("day-detail");
  if (!detail) return;

  function tourLocked() {
    return (
      document.documentElement.classList.contains("ce-tour-gated") ||
      document.documentElement.classList.contains("ce-tour-pending")
    );
  }

  function plainLine(stops) {
    var names = stops.map(function (name) { return String(name || "").trim(); }).filter(Boolean);
    if (!names.length) return "";
    if (names.length === 1) return names[0];
    if (names.length === 2) return names[0] + " and " + names[1];
    return names.slice(0, -1).join(", ") + ", and " + names[names.length - 1];
  }

  function paint() {
    if (tourLocked()) return;
    var article = detail.querySelector("article");
    if (!article) return;
    var meta = article.querySelector(".meta");
    if (!meta) return;
    var stops = Array.prototype.map.call(detail.querySelectorAll(".stop-name"), function (el) {
      return (el.textContent || "").trim();
    });
    var line = plainLine(stops);
    if (!line) return;
    var existing = article.querySelector(".ce-day-plain");
    if (existing) {
      if (existing.textContent === line) return;
      existing.textContent = line;
      return;
    }
    var p = document.createElement("p");
    p.className = "ce-day-plain";
    p.textContent = line;
    meta.insertAdjacentElement("afterend", p);
  }

  var observer = new MutationObserver(function () { paint(); });
  observer.observe(detail, { childList: true, subtree: true });
  window.addEventListener("ce-tour-access", function () { setTimeout(paint, 40); });
  setTimeout(paint, 200);
})();
