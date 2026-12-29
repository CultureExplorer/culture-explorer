(function () {
  var OPEN_THREE_DAY = { london: true, paris: true, rome: true };
  var TOKEN_KEY = "ce_guide_token";
  var DATA_URL = "/data/trip-logistics.json";
  var NOTE =
    "Full practical trip logistics across 5-day, 7-day, and all other city tours are included with Paid and Founding Culture Explorer newsletter subscriptions.";

  var mount = document.querySelector("[data-ce-tour-gate]");
  var detail = document.getElementById("day-detail");
  if (!mount || !detail) return;

  var city = String(mount.dataset.city || cityFromPath() || "");
  var workerUrl = String(mount.dataset.workerUrl || "").replace(/\/$/, "");
  var catalog = null;
  var paid = false;
  var sessionReady = false;
  var painting = false;

  boot();

  async function boot() {
    try {
      var res = await fetch(DATA_URL, { credentials: "same-origin" });
      catalog = res.ok ? await res.json() : null;
    } catch (err) {
      catalog = null;
    }
    await refreshPaid();
    sessionReady = true;
    paint();
  }

  var observer = new MutationObserver(function () {
    if (painting) return;
    paint();
  });
  observer.observe(detail, { childList: true, subtree: true });

  window.addEventListener("ce-tour-access", function () {
    paint();
  });
  window.addEventListener("ce-guide-session", function () {
    refreshPaid().then(paint);
  });
  window.addEventListener("ce-session", function () {
    refreshPaid().then(paint);
  });

  async function refreshPaid() {
    try {
      var headers = { "Content-Type": "application/json" };
      var token = readAuth(TOKEN_KEY);
      if (token) headers.Authorization = "Bearer " + token;
      var res = await fetch(workerUrl + "/api/guide/session", {
        method: "GET",
        credentials: "include",
        headers: headers,
      });
      var session = await res.json().catch(function () {
        return {};
      });
      paid = Boolean(session && session.ok) && isPaidQuota(session.quota);
    } catch (err) {
      paid = false;
    }
  }

  function paint() {
    if (!sessionReady || !catalog) return;
    if (tourLocked()) {
      clearNote();
      return;
    }
    var stops = detail.querySelectorAll(".day-stop");
    if (!stops.length) {
      clearNote();
      return;
    }

    var days = currentDays();
    var cityData = (catalog.cities && catalog.cities[city]) || null;
    var hasCityData = Boolean(cityData && cityData.stops);
    var unlocked = logisticsOpen(days);
    var showUi = hasCityData;

    painting = true;
    try {
      paintNote(days, unlocked, hasCityData);
      if (!showUi) {
        clearStopLogistics(stops);
        return;
      }
      Array.prototype.forEach.call(stops, function (stopEl, index) {
        paintStop(stopEl, index, stops, cityData, unlocked, hasCityData);
      });
    } finally {
      painting = false;
    }
  }

  function paintNote(days, unlocked, hasCityData) {
    var openSample = OPEN_THREE_DAY[city] && String(days) === "3";
    if (!openSample || !hasCityData) {
      clearNote();
      return;
    }
    var note = document.getElementById("ce-logistics-note");
    if (!note) {
      note = document.createElement("p");
      note.id = "ce-logistics-note";
      note.className = "ce-logistics-note";
      var tabs = document.getElementById("day-tabs");
      if (tabs && tabs.parentNode) tabs.parentNode.insertBefore(note, tabs.nextSibling);
      else detail.parentNode.insertBefore(note, detail);
    }
    note.hidden = false;
    note.textContent = NOTE;
  }

  function paintStop(stopEl, index, stops, cityData, unlocked, hasCityData) {
    var existing = stopEl.querySelector(".ce-logistics");
    var stopId = stopEl.getAttribute("data-stop-id") || "";
    var nextEl = stops[index + 1] || null;
    var nextId = nextEl ? nextEl.getAttribute("data-stop-id") || "" : "";
    var nextName = nextEl
      ? ((nextEl.querySelector(".stop-name") || {}).textContent || "").trim()
      : "";

    if (!unlocked) {
      if (existing && existing.classList.contains("ce-logistics--locked")) return;
      if (existing) existing.remove();
      stopEl.insertAdjacentHTML("beforeend", lockedMarkup());
      return;
    }

    if (!hasCityData) {
      if (existing) existing.remove();
      return;
    }

    var stop = (cityData.stops && cityData.stops[stopId]) || null;
    if (!stop) {
      if (existing) existing.remove();
      return;
    }
    var walk = walkText(cityData, stopId, nextId, nextName);
    var html = unlockedMarkup(stop, walk, stopId, cityData.reviewed);
    if (existing && existing.getAttribute("data-ce-logistics-for") === stopId + ">" + nextId) return;
    if (existing) existing.remove();
    stopEl.insertAdjacentHTML("beforeend", html);
  }

  function officialUrl(stop) {
    return String((stop && (stop.url || stop.official)) || "").trim();
  }

  function formatReviewed(value) {
    var raw = String(value || "").trim();
    var match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return raw;
    var months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    var month = months[Number(match[2]) - 1];
    if (!month) return raw;
    return Number(match[3]) + " " + month + " " + match[1];
  }

  function unlockedMarkup(stop, walk, stopId, cityReviewed) {
    var href = officialUrl(stop);
    var official = href
      ? '<p class="ce-logistics__official"><a href="' +
        escapeAttr(href) +
        '" target="_blank" rel="noopener noreferrer">Official hours and tickets</a></p>'
      : "";
    var access = stop.access
      ? "<div><dt>Access</dt><dd>" + escapeHtml(stop.access) + "</dd></div>"
      : "";
    var reviewed = formatReviewed(stop.reviewed || cityReviewed || "");
    return (
      '<aside class="ce-logistics" data-ce-logistics-for="' +
      escapeAttr((stopId || "") + ">" + (walk.nextId || "")) +
      '">' +
      '<p class="ce-logistics__kicker">Practical trip logistics</p>' +
      "<dl>" +
      "<div><dt>Hours &amp; closed days</dt><dd>" +
      escapeHtml(stop.hours) +
      "</dd></div>" +
      "<div><dt>Tickets &amp; timing</dt><dd>" +
      escapeHtml(stop.tickets) +
      "</dd></div>" +
      "<div><dt>Time &amp; walking connection</dt><dd>" +
      escapeHtml(stop.time) +
      (walk.text ? " " + escapeHtml(walk.text) : "") +
      "</dd></div>" +
      access +
      "</dl>" +
      official +
      (reviewed
        ? '<p class="ce-logistics__reviewed">Last reviewed ' + escapeHtml(reviewed) + ".</p>"
        : "") +
      '<p class="ce-logistics__confirm">Confirm seasonal and holiday hours before you visit.</p>' +
      "</aside>"
    );
  }

  function lockedMarkup() {
    return (
      '<aside class="ce-logistics ce-logistics--locked">' +
      '<p class="ce-logistics__kicker">Practical trip logistics</p>' +
      "<p>Opening hours, ticket and booking tips, and walking times between stops are included with Paid and Founding Culture Explorer newsletter subscriptions. " +
      '<a href="/membership/">See membership</a> or <a href="/membership/#sign-in">sign in</a>.</p>' +
      "</aside>"
    );
  }

  function walkText(cityData, stopId, nextId, nextName) {
    if (!nextId) {
      return { nextId: "", text: "This is the last stop of the day." };
    }
    var key = stopId + ">" + nextId;
    var mapped = cityData.walks && cityData.walks[key];
    if (mapped) return { nextId: nextId, text: mapped };
    return {
      nextId: nextId,
      text: nextName ? "Continue to " + nextName + "." : "Continue to the next stop.",
    };
  }

  function logisticsOpen(days) {
    if (OPEN_THREE_DAY[city] && String(days) === "3") return true;
    return paid;
  }

  function currentDays() {
    var on = document.querySelector(".tour-tab.is-on");
    return (on && on.getAttribute("data-days")) || "3";
  }

  function tourLocked() {
    return (
      document.documentElement.classList.contains("ce-tour-gated") ||
      document.documentElement.classList.contains("ce-tour-pending")
    );
  }

  function clearNote() {
    var note = document.getElementById("ce-logistics-note");
    if (note) note.remove();
  }

  function clearStopLogistics(stops) {
    Array.prototype.forEach.call(stops, function (stopEl) {
      var existing = stopEl.querySelector(".ce-logistics");
      if (existing) existing.remove();
    });
  }

  function isPaidQuota(quota) {
    if (!quota) return false;
    if (quota.founding === true) return true;
    var tier = String(quota.tier || "").toLowerCase();
    if (tier === "founding" || tier === "paid" || tier === "comp") return true;
    if (tier === "free") return false;
    if (quota.limit == null) return true;
    return Number(quota.limit) >= 30;
  }

  function readAuth(key) {
    try {
      return sessionStorage.getItem(key) || localStorage.getItem(key) || "";
    } catch (err) {
      return "";
    }
  }

  function cityFromPath() {
    var path = (window.cePagePath && window.cePagePath()) || location.pathname;
    var match = path.match(/\/cities\/([^/]+)\/tour\/?/);
    return match ? match[1] : "";
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/"/g, "&quot;");
  }
})();
