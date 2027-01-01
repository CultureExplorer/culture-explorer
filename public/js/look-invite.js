(function () {
  var unlock = document.querySelector(".unlock");
  if (!unlock) return;

  var path = ((window.cePagePath && window.cePagePath()) || location.pathname || "").replace(/\/$/, "");
  if (path.indexOf("/works/") !== 0) return;

  var slug = path.split("/").pop();
  var subscribeUrl = "https://newsletter.thecultureexplorer.com/subscribe";
  var related = null;
  var signedIn = false;
  var sessionReady = false;

  function revealed() {
    return unlock.style.display !== "none" && getComputedStyle(unlock).display !== "none";
  }

  function existingInvite() {
    return document.querySelector("[data-ce-work-invite]");
  }

  function hideInvite() {
    var node = existingInvite();
    if (node) node.remove();
  }

  function relatedLinks(info) {
    if (!info) return "";
    var links = [];
    if (info.tourHref && !info.pageHasTourLink) {
      links.push('<a href="' + escapeAttr(info.tourHref) + '">Walk the ' + escapeHtml(info.cityName || "city") + " tour</a>");
    }
    if (info.essay && info.essay.href && !info.pageHasEssay) {
      links.push('<a href="' + escapeAttr(info.essay.href) + '" target="_blank" rel="noopener">' + escapeHtml(info.essay.title || "Related essay") + "</a>");
    }
    if (info.relatedWork && info.relatedWork.href) {
      links.push('<a href="' + escapeAttr(info.relatedWork.href) + '">' + escapeHtml(info.relatedWork.title || "Related work") + "</a>");
    }
    if (!links.length) return "";
    return '<p class="ce-work-invite__related">' + links.join(" · ") + "</p>";
  }

  function renderInvite() {
    if (!revealed() || signedIn) {
      hideInvite();
      return;
    }
    var info = related && related[slug] ? related[slug] : null;
    var box = existingInvite();
    if (!box) {
      box = document.createElement("aside");
      box.className = "ce-work-invite";
      box.setAttribute("data-ce-work-invite", "1");
      box.setAttribute("aria-label", "Free Culture Explorer newsletter");
      unlock.appendChild(box);
    }
    box.innerHTML =
      '<p class="ce-work-invite__copy">Subscribe free for Culture Explorer essays in your inbox.</p>' +
      '<p class="ce-work-invite__action"><a href="' + subscribeUrl + '" target="_blank" rel="noopener">Subscribe free</a></p>' +
      relatedLinks(info);
  }

  function apply() {
    if (!sessionReady) return;
    renderInvite();
  }

  function readSession() {
    if (!window.ceMemory || typeof window.ceMemory.signedIn !== "function") {
      signedIn = false;
      sessionReady = true;
      apply();
      return;
    }
    window.ceMemory.signedIn().then(function (session) {
      signedIn = Boolean(session && session.ok);
      sessionReady = true;
      apply();
    }).catch(function () {
      signedIn = false;
      sessionReady = true;
      apply();
    });
  }

  fetch("/data/work-related.json")
    .then(function (res) { return res.ok ? res.json() : {}; })
    .then(function (data) {
      related = data || {};
      apply();
    })
    .catch(function () {
      related = {};
      apply();
    });

  readSession();
  window.addEventListener("ce-session", function (event) {
    signedIn = Boolean(event.detail && event.detail.ok);
    sessionReady = true;
    apply();
  });
  window.addEventListener("ce-guide-session", function (event) {
    signedIn = Boolean(event.detail && event.detail.ok);
    sessionReady = true;
    apply();
  });

  new MutationObserver(apply).observe(unlock, { attributes: true, attributeFilter: ["style", "class"] });
  document.querySelector("[data-unlock]")?.addEventListener("click", function () {
    window.setTimeout(apply, 0);
  });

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
