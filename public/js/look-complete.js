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
      status.textContent = "The story is below.";
    } else if (!status && timer && timer.parentNode && !document.querySelector("[data-look-complete-note]")) {
      var note = document.createElement("p");
      note.className = "muted";
      note.setAttribute("data-look-complete-note", "1");
      note.textContent = "The story is below.";
      timer.insertAdjacentElement("afterend", note);
    }
    var next = document.getElementById("next-work");
    if (next) {
      next.style.display = "";
      next.removeAttribute("hidden");
      var slug = ((window.cePagePath && window.cePagePath()) || location.pathname || "").replace(/\/$/, "").split("/").pop();
      document.querySelectorAll("script").forEach(function (script) {
        var source = script.textContent || "";
        var marker = "const pool = ";
        var at = source.indexOf(marker);
        if (at < 0 || !slug) return;
        var start = source.indexOf("[", at);
        var end = source.indexOf("];", start);
        if (start < 0 || end < 0) return;
        try {
          var pool = JSON.parse(source.slice(start, end + 1));
          var index = pool.findIndex(function (row) { return row && row.id === slug; });
          if (index < 0) return;
          var nxt = pool[(index + 1) % pool.length];
          if (nxt && nxt.id) next.setAttribute("href", "/works/" + encodeURIComponent(nxt.id));
        } catch (err) {}
      });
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
