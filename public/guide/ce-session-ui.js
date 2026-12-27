(function () {
  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function emailOf(session) {
    return String((session && session.email) || "").trim();
  }

  function paintSignInLinks(session) {
    const email = emailOf(session);
    const signedIn = Boolean(session && session.ok);
    document.querySelectorAll("[data-ce-signin]").forEach(function (link) {
      if (signedIn) {
        const label = email ? "Logged in as " + email : "Logged in";
        link.classList.add("is-signed-in");
        link.setAttribute("title", label);
        link.setAttribute("aria-label", label);
        link.innerHTML = email
          ? '<span class="nav-session__text">Logged in as </span>' +
            '<span class="nav-session__email">' + escapeHtml(email) + "</span>"
          : '<span class="nav-session__text">Logged in</span>';
      } else {
        link.classList.remove("is-signed-in");
        link.removeAttribute("title");
        link.setAttribute("aria-label", "Sign In");
        link.textContent = "Sign In";
      }
    });
  }

  function paintHomeNotes(session) {
    const email = emailOf(session);
    const signedIn = Boolean(session && session.ok);
    document.querySelectorAll("[data-ce-home-session]").forEach(function (note) {
      if (signedIn) {
        note.innerHTML =
          (email ? "Logged in as " + escapeHtml(email) : "Logged in") +
          ' · <a href="/membership">Membership benefits</a>';
      } else if (note.dataset.ceHomeSession === "footer") {
        note.innerHTML =
          'Already a subscriber? <a href="/membership#sign-in">Sign in with your newsletter email</a>.';
      } else {
        note.innerHTML =
          'Already a subscriber? <a href="/membership#sign-in">Sign in</a> or see <a href="/membership">membership benefits</a>.';
      }
    });
  }

  function paintGuideLede(session) {
    const email = emailOf(session);
    const signedIn = Boolean(session && session.ok);
    document.querySelectorAll("[data-ce-guide-lede]").forEach(function (lede) {
      lede.textContent = signedIn
        ? (email
            ? "Logged in as " + email + ". Ask about a painting, a city, or a table worth booking."
            : "You are signed in. Ask about a painting, a city, or a table worth booking.")
        : "Think of it as a well-traveled friend who knows art history, hidden neighborhoods, and where to eat near the museum. Tap a question to see a sample answer, then sign in with your newsletter email to ask your own.";
    });
  }

  function paintEarnNotes(session) {
    const email = emailOf(session);
    const signedIn = Boolean(session && session.ok && email);
    document.querySelectorAll("[data-ce-earn-session]").forEach(function (note) {
      if (signedIn) {
        note.innerHTML = "Logged in as " + escapeHtml(email) + ". This observation stays with that email.";
      } else {
        note.innerHTML =
          'Already a subscriber? <a href="/membership#sign-in">Sign in</a>.';
      }
    });
  }

  function paint(session) {
    paintSignInLinks(session);
    paintHomeNotes(session);
    paintGuideLede(session);
    paintEarnNotes(session);
  }

  function boot() {
    if (!window.ceMemory || typeof window.ceMemory.signedIn !== "function") return;
    window.ceMemory.signedIn().then(paint).catch(function () { paint(null); });
  }

  window.addEventListener("ce-session", function (event) {
    paint(event.detail || null);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
