(function () {
  var SUBSCRIBE = "https://newsletter.thecultureexplorer.com/subscribe";
  var SIGN_IN = "/membership#sign-in";

  function cardHtml() {
    return (
      '<div class="earn-confirm" data-earn-confirm role="status">' +
        "<p><strong>Your observation is saved to your Inheritance collection.</strong></p>" +
        "<p>It is saved in this browser. It stays on this device unless you sign in with your Culture Explorer newsletter email.</p>" +
        '<div class="earn-confirm__actions">' +
          '<a class="btn btn-green" href="/inheritance">View your collection</a>' +
          '<a class="btn" href="' + SUBSCRIBE + '" target="_blank" rel="noopener">Subscribe for free</a>' +
        "</div>" +
        '<p class="earn-confirm__signin" data-ce-earn-session>Already a subscriber? <a href="' + SIGN_IN + '">Sign in</a>.</p>' +
      "</div>"
    );
  }

  function showCard(btn) {
    var existing = document.querySelector("[data-earn-confirm]");
    if (existing) existing.remove();
    var wrap = document.createElement("div");
    wrap.innerHTML = cardHtml();
    var card = wrap.firstChild;
    var anchor = btn.parentElement || btn;
    anchor.insertAdjacentElement("afterend", card);
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (window.ceMemory && typeof window.ceMemory.signedIn === "function") {
      window.ceMemory.signedIn().then(function (session) {
        window.dispatchEvent(new CustomEvent("ce-session", { detail: session }));
      }).catch(function () {});
    }
  }

  document.addEventListener("click", function (event) {
    var btn = event.target && event.target.closest ? event.target.closest("#earn-btn") : null;
    if (!btn) return;
    var tries = 0;
    var timer = window.setInterval(function () {
      tries += 1;
      var saved = false;
      try {
        var items = JSON.parse(localStorage.getItem("ce_inheritance") || "[]");
        saved = Array.isArray(items) && items.length > 0;
      } catch (err) {
        saved = false;
      }
      if (!saved && tries < 25) return;
      window.clearInterval(timer);
      if (!saved) return;
      btn.textContent = "In your Inheritance";
      btn.disabled = true;
      showCard(btn);
    }, 80);
  });
})();
