(() => {
  const mount = document.querySelector("[data-ce-guide]");
  if (!mount) return;

  const workerUrl = mount.dataset.workerUrl.replace(/\/$/, "");
  const subscribeUrl = mount.dataset.subscribeUrl;
  const bookingUrl = "https://ce-dining-bookings.misty-wind-15e1.workers.dev/api/dining-request";
  function workFromMount() {
    try { return JSON.parse(mount.dataset.work || "{}"); }
    catch { return {}; }
  }

  const TOKEN_KEY = "ce_guide_token";
  const EMAIL_KEY = "ce_guide_email";

  function readAuth(key) {
    try { return sessionStorage.getItem(key) || localStorage.getItem(key) || ""; }
    catch { return ""; }
  }

  function writeAuth(key, value) {
    try {
      if (value) {
        sessionStorage.setItem(key, value);
        localStorage.setItem(key, value);
      } else {
        sessionStorage.removeItem(key);
        localStorage.removeItem(key);
      }
    } catch {}
  }

  const state = {
    view: "loading",
    email: readAuth(EMAIL_KEY),
    code: "",
    error: "",
    sending: false,
    messages: [],
    token: readAuth(TOKEN_KEY),
    quota: null,
    mode: "ask",
    booking: emptyBooking(),
    demoQuestion: "",
  };

  const DEMO_ROME = {
    question: "Plan 3 unhurried days in Rome",
    answer: "Give Rome three slow days, with three stops each day, the same pacing as the Culture Explorer 3-day walk.\n\nDay 1 is the civic body. Start at the Roman Forum from a raised viewpoint and find the Via Sacra, Senate House, and speaking platforms before you walk among them. Then go to the Colosseum and notice how the arches, corridors, and seating sorted a crowd by rank. Finish at the Capitoline Museums on the hill, where Michelangelo’s piazza and the bronze Marcus Aurelius show Rome keeping its own public memory.\n\nDay 2 is the sacred machine. Enter the Pantheon and stand under the oculus until the circle of sky makes the room feel complete. Step into Piazza della Rotonda and watch ordinary street life hold the ancient building in place. Then cross to St. Peter’s and walk the nave slowly, letting the baldachin and the dome gather the distance.\n\nDay 3 is Baroque persuasion. In Santa Maria della Vittoria, stay with Bernini’s Teresa and the hidden window that lights the chapel. Give the Borghese Gallery a reserved visit rather than a rush. End at San Carlo alle Quattro Fontane, where Borromini made a cramped corner feel as if the walls could breathe.\n\nThis is a fixed illustrative sample, not a live itinerary. Signed-in members can ask the Guide for a plan shaped to their dates.",
  };

  const DEMO_PRIMAVERA = {
    question: "What's the hidden story in Primavera?",
    answer: "Look at the right-hand side first. The blue wind god Zephyrus rushes in from the trees and seizes the nymph Chloris. Flowers leave her mouth as she turns, and the richly dressed Flora steps forward scattering roses. Botticelli paints that change as one continuous motion: pursuit, transformation, then spring itself walking into the grove.\n\nOn the left, Mercury raises his staff and disperses the clouds. The Three Graces dance between him and the center, their hands linked, their veils thin enough to show the bodies underneath without hurry.\n\nVenus stands slightly behind the others and frames the whole picture. The dark trees open around her head. Cupid hovers above her, blindfolded, aiming toward the Graces. She barely moves, and that stillness is what holds the chase, the dance, and the flowers in one grove.\n\nThis is a fixed illustrative sample about Botticelli’s Primavera, not a live answer. Signed-in members can ask the Guide about the work in front of them.",
  };

  const DEMO_UFFIZI = {
    question: "Where should I eat near the Uffizi?",
    answer: "This is a fixed illustrative sample, not a live booking and not a promise of availability.\n\nIf you want a classic trattoria a short walk from the Uffizi, try Osteria Vini e Vecchi Sapori near Piazza della Signoria. It is a small room, mid-range, with Florentine plates rather than a tourist menu.\n\nFor something quicker and cheaper, All’Antico Vinaio on Via dei Neri is a few minutes on foot. It is a sandwich counter, budget to inexpensive, useful when you want lunch without sitting down for an hour.\n\nIf you can cross toward the Oltrarno, Il Santo Bevitore is a neighborhood enoteca and trattoria, mid-range to a little higher, with wine and a quieter table after the museum.\n\nStay in the same quarter that just asked you to look closely. Paid and Founding members can later ask Dining Concierge for a particular evening table.",
  };

  function normalizeQuestion(value) {
    return String(value || "")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function demoFor(question) {
    const key = normalizeQuestion(question);
    if (key === normalizeQuestion(DEMO_UFFIZI.question)) return DEMO_UFFIZI;
    if (key === normalizeQuestion(DEMO_PRIMAVERA.question) || key === normalizeQuestion("What's the hidden story in today's painting?")) return DEMO_PRIMAVERA;
    if (key === normalizeQuestion(DEMO_ROME.question) || key === normalizeQuestion("Plan 3 unhurried days in Florence")) return DEMO_ROME;
    return DEMO_ROME;
  }

  function emptyBooking() {
    return {
      status: "idle",
      error: "",
      guestName: "",
      email: "",
      phone: "",
      restaurantOrCuisine: "",
      date: "",
      time: "",
      partySize: "2",
      notes: "",
    };
  }

  function isCityGuide() {
    const work = workFromMount();
    return String(work.medium || "").toLowerCase() === "city";
  }

  function canBookTable(q) {
    if (!q) return false;
    if (q.tier === "free") return false;
    if (q.limit != null && Number(q.limit) <= 3) return false;
    return q.founding === true
      || q.tier === "founding"
      || q.tier === "paid"
      || q.tier === "comp"
      || q.limit == null
      || Number(q.limit) >= 30;
  }

  function rememberEmail(email) {
    const value = String(email || "").trim();
    if (!value) return;
    state.email = value;
    writeAuth(EMAIL_KEY, value);
    if (window.ceMemory && typeof window.ceMemory.rememberEmail === "function") {
      window.ceMemory.rememberEmail(value);
    }
  }

  function prompts() {
    if (isCityGuide()) {
      return [
        "Look for a cafe near today’s stops.",
        "Look for a restaurant near today’s stops.",
        "I have extra time. Find me another location in the area.",
        "What should I look for at these stops?",
      ];
    }
    return [
      "Where should my eye keep returning?",
      "What did making this demand of the artist?",
      "What did this work mean for the people who first saw it?",
      "What kind of person was this work trying to form?",
    ];
  }

  boot();
  window.addEventListener("ce-guide-demo", function (event) {
    if (state.view === "chat") return;
    const asked = (event.detail && event.detail.question) || state.demoQuestion || DEMO_ROME.question;
    state.demoQuestion = asked;
    state.view = "demo";
    state.error = "";
    render();
  });

  async function boot() {
    try {
      const session = await api("/api/guide/session", { method: "GET" });
      state.view = session.ok ? "chat" : "gate";
      if (session.quota) state.quota = session.quota;
      if (session.email) rememberEmail(session.email);
    } catch {
      state.view = "gate";
    }
    publishSession();
    render();
  }

  function publishSession() {
    window.dispatchEvent(new CustomEvent("ce-guide-session", {
      detail: {
        source: "guide",
        ok: state.view === "chat",
        email: state.email,
        quota: state.quota,
      },
    }));
  }

  window.addEventListener("ce-guide-session", (event) => {
    const detail = event.detail || {};
    if (!detail.source || detail.source === "guide") return;
    boot();
  });

  function render() {
    if (state.view === "loading") {
      mount.innerHTML = shell("Work Guide", "Checking your subscription…", "");
      return;
    }
    if (state.view === "demo") {
      const sample = demoFor(state.demoQuestion || DEMO_ROME.question);
      const asked = sample.question;
      const answer = sample.answer;
      mount.innerHTML = shell(
        asked,
        "Fixed illustrative demo from the Guide. Signed-in members get live tailored answers.",
        `
        <div class="ce-guide__thread" data-thread>
          <div class="ce-guide__bubble ce-guide__bubble--user">${escapeHtml(asked)}</div>
          <div class="ce-guide__bubble ce-guide__bubble--guide">${formatText(answer)}</div>
        </div>
        <div class="ce-guide__demo-note">
          <p>To ask your own questions, sign in with your Culture Explorer newsletter email. Free subscribers may ask 3 questions a day. Paid subscribers may ask 30. Founding subscribers may ask without a daily limit.</p>
          <p>
            <a href="/membership#sign-in">Sign in</a>
            ·
            <a href="${escapeAttr(subscribeUrl)}" target="_blank" rel="noreferrer">Subscribe for free</a>
          </p>
          <button type="button" class="ce-guide__ghost" data-demo-signin>Sign in with your newsletter email</button>
        </div>`
      );
      const signin = mount.querySelector("[data-demo-signin]");
      if (signin) {
        signin.addEventListener("click", function () {
          state.view = "gate";
          render();
          const email = mount.querySelector("#ce-email");
          if (email) email.focus();
        });
      }
      return;
    }
    if (state.view === "gate") {
      mount.innerHTML = shell(
        isCityGuide() ? "Ask about this city" : "Discuss this work",
        isCityGuide()
          ? "Subscribers can ask about places to see, cafés, and restaurants near today’s stops. Paid and Founding members can use Dining Concierge: send the city, date, party size, and dining style. Founding members receive priority. Typical reply within 24 hours, with confirmation by email."
          : "Subscribers can talk through the work with a guide. Free newsletter subscribers get 3 questions a day.",
        `
        <form data-step="email">
          <label for="ce-email">Newsletter email</label>
          <input id="ce-email" type="email" autocomplete="email" required
            placeholder="the email on your Culture Explorer subscription" value="${escapeAttr(state.email)}">
          <button type="submit">Send a code</button>
          <p class="ce-guide__msg">${escapeHtml(state.error)}</p>
          <p class="ce-guide__hint">
            Use the address on your Culture Explorer newsletter subscription.
            Not subscribed?
            <a href="${escapeAttr(subscribeUrl)}" target="_blank" rel="noreferrer">Subscribe for free</a>.
            Already know the Guide?
            <button type="button" class="ce-guide__textlink" data-show-demo>Read a sample answer</button>
          </p>
        </form>`
      );
      bindGate();
      const demoBtn = mount.querySelector("[data-show-demo]");
      if (demoBtn) {
        demoBtn.addEventListener("click", function () {
          state.demoQuestion = state.demoQuestion || DEMO_ROME.question;
          state.view = "demo";
          render();
        });
      }
      return;
    }
    if (state.view === "code") {
      mount.innerHTML = shell(
        "Enter the code",
        `Sent to ${escapeHtml(state.email)}. It expires in ten minutes.`,
        `
        <form data-step="code">
          <label for="ce-code">Six-digit code</label>
          <input id="ce-code" inputmode="numeric" pattern="[0-9]*" maxlength="6" required
            placeholder="000000" value="${escapeAttr(state.code)}">
          <button type="submit">Open the guide</button>
          <button type="button" class="ce-guide__ghost" data-back>Use another email</button>
          <p class="ce-guide__msg">${escapeHtml(state.error)}</p>
        </form>`
      );
      bindCode();
      return;
    }

    const city = isCityGuide();
    const modes = city ? modeBar() : "";
    const body = city && state.mode === "book" ? bookingPanel() : chatPanel();

    mount.innerHTML = shell(
      workFromMount().title || "Work Guide",
      city ? "" : [workFromMount().artist, workFromMount().year].filter(Boolean).join(", "),
      `
      <div class="ce-guide__bar">
        <div class="ce-guide__who">
          ${state.email ? `<span>Logged in as ${escapeHtml(state.email)}</span>` : ""}
          <span>${quotaLabel(state.quota)}</span>
        </div>
        <button type="button" class="ce-guide__ghost" data-logout>Sign out</button>
      </div>
      ${modes}
      ${body}`
    );
    bindChat();
    const scroller = mount.querySelector("[data-thread]");
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }

  function modeBar() {
    return `
      <div class="ce-guide__modes" role="tablist" aria-label="Guide">
        <button type="button" role="tab" data-mode="ask" aria-selected="${state.mode === "ask"}" class="${state.mode === "ask" ? "is-on" : ""}">Ask the Guide</button>
        <button type="button" role="tab" data-mode="book" aria-selected="${state.mode === "book"}" class="${state.mode === "book" ? "is-on" : ""}">Book a table</button>
      </div>`;
  }

  function chatPanel() {
    const thread = state.messages
      .map((m) => {
        const who = m.role === "user" ? "user" : "guide";
        return `<div class="ce-guide__bubble ce-guide__bubble--${who}">${formatText(m.content)}</div>`;
      })
      .join("");

    const promptButtons = state.messages.length
      ? ""
      : `<div class="ce-guide__prompts">${prompts()
          .map((p) => `<button type="button" data-prompt="${escapeAttr(p)}">${escapeHtml(p)}</button>`)
          .join("")}</div>`;

    return `
      <div class="ce-guide__thread" data-thread>${thread}</div>
      ${promptButtons}
      <form data-step="chat" class="ce-guide__composer">
        <textarea name="q" required placeholder="${isCityGuide() ? "Ask about this city or today’s stops" : "Ask about this work"}"></textarea>
        <button type="submit">Send</button>
      </form>
      <p class="ce-guide__msg">${escapeHtml(state.error)}</p>`;
  }

  function bookingPanel() {
    if (!canBookTable(state.quota)) {
      return `
        <div class="ce-book-lock">
          <p>Dining Concierge is for Paid and Founding Culture Explorer newsletter subscribers. Founding members receive priority. Send the city, date, party size, and dining style. Typical reply within 24 hours, with confirmation by email.</p>
          <button type="button" class="ce-guide__ghost" data-mode="ask">Back to Ask the Guide</button>
        </div>`;
    }

    if (state.booking.status === "sent") {
      return `
        <div class="ce-book-done">
          <p>Request received. Our concierge is checking availability and will confirm by email.</p>
          <div class="ce-book-done__actions">
            <button type="button" data-book-again>Request another table</button>
            <button type="button" class="ce-guide__ghost" data-mode="ask">Back to Ask the Guide</button>
          </div>
        </div>`;
    }

    const city = workFromMount().title || "this city";
    const b = state.booking;
    const email = b.email || state.email;
    const sending = b.status === "sending";
    const parties = Array.from({ length: 10 }, (_, i) => {
      const n = String(i + 1);
      return `<option value="${n}" ${b.partySize === n ? "selected" : ""}>${n}</option>`;
    }).join("");

    return `
      <p class="ce-book__intro">Paid and Founding members — tell us the city, date, party size, and dining style in ${escapeHtml(city)}. Founding members receive priority. We send neighborhood recommendations or a reservation request, then confirm by email. Typical reply within 24 hours. A table is not booked until that confirmation arrives.</p>
      <form data-step="book" class="ce-book">
        <div>
          <label for="ce-book-name">Your name</label>
          <input id="ce-book-name" name="guestName" autocomplete="name" required value="${escapeAttr(b.guestName)}">
        </div>
        <div>
          <label for="ce-book-email">Email</label>
          <input id="ce-book-email" name="email" type="email" autocomplete="email" required value="${escapeAttr(email)}">
        </div>
        <div class="ce-book__full">
          <label for="ce-book-place">Restaurant, cuisine, or neighborhood</label>
          <input id="ce-book-place" name="restaurantOrCuisine" required
            placeholder="Sorn, or a quiet Thai dinner near Rattanakosin" value="${escapeAttr(b.restaurantOrCuisine)}">
        </div>
        <div>
          <label for="ce-book-date">Date</label>
          <input id="ce-book-date" name="date" type="date" required value="${escapeAttr(b.date)}">
        </div>
        <div>
          <label for="ce-book-time">Preferred time</label>
          <input id="ce-book-time" name="time" type="time" required value="${escapeAttr(b.time)}">
        </div>
        <div>
          <label for="ce-book-party">Party size</label>
          <select id="ce-book-party" name="partySize" required>${parties}</select>
        </div>
        <div>
          <label for="ce-book-phone">Phone <span>optional</span></label>
          <input id="ce-book-phone" name="phone" type="tel" autocomplete="tel" value="${escapeAttr(b.phone)}">
        </div>
        <div class="ce-book__full">
          <label for="ce-book-notes">Notes <span>optional</span></label>
          <textarea id="ce-book-notes" name="notes" placeholder="Dietary needs, a window table, or flexible by half an hour">${escapeHtml(b.notes)}</textarea>
        </div>
        <div class="ce-book__full ce-book__submit">
          <button type="submit" ${sending ? "disabled" : ""}>${sending ? "Sending request…" : "Request table"}</button>
          <p class="ce-guide__msg">${escapeHtml(b.error)}</p>
        </div>
      </form>`;
  }

  function shell(title, sub, body) {
    return `
      <section class="ce-guide${isCityGuide() ? " ce-guide--city" : ""}">
        <header class="ce-guide__head">
          <p class="ce-guide__kicker">Culture Explorer</p>
          <h2 class="ce-guide__title">${escapeHtml(title)}</h2>
          ${sub ? `<p class="ce-guide__sub">${escapeHtml(sub)}</p>` : ""}
        </header>
        <div class="ce-guide__body">${body}</div>
      </section>`;
  }

  function bindGate() {
    mount.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      rememberEmail(mount.querySelector("#ce-email").value);
      state.error = "";
      renderBusy("Sending…");
      try {
        const res = await api("/api/guide/request-access", {
          method: "POST",
          body: JSON.stringify({ email: state.email }),
        });
        if (res.devCode) state.error = `Local test code: ${res.devCode}`;
        state.view = "code";
      } catch (err) {
        state.error = err.message;
        state.view = "gate";
      }
      render();
    });
  }

  function bindCode() {
    mount.querySelector("[data-back]").addEventListener("click", () => {
      state.view = "gate";
      state.error = "";
      render();
    });
    mount.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      state.code = mount.querySelector("#ce-code").value.trim();
      state.error = "";
      renderBusy("Checking…");
      try {
        const verified = await api("/api/guide/verify", {
          method: "POST",
          body: JSON.stringify({ email: state.email, code: state.code }),
        });
        if (verified.token) {
          state.token = verified.token;
          writeAuth(TOKEN_KEY, verified.token);
        }
        if (verified.quota) state.quota = verified.quota;
        rememberEmail(verified.email || state.email);
        if (window.ceMemory && typeof window.ceMemory.signedIn === "function") {
          try { await window.ceMemory.signedIn(true); } catch {}
        }
        state.view = "chat";
        state.mode = "ask";
        publishSession();
      } catch (err) {
        state.error = err.message;
        state.view = "code";
      }
      render();
    });
  }

  function bindChat() {
    mount.querySelector("[data-logout]").addEventListener("click", async () => {
      if (window.ceMemory && typeof window.ceMemory.signOut === "function") {
        await window.ceMemory.signOut();
      } else {
        try { await api("/api/guide/logout", { method: "POST", body: "{}" }); } catch {}
      }
      writeAuth(TOKEN_KEY, "");
      writeAuth(EMAIL_KEY, "");
      state.token = "";
      state.quota = null;
      state.email = "";
      state.code = "";
      state.view = "gate";
      state.messages = [];
      state.mode = "ask";
      state.booking = emptyBooking();
      publishSession();
      render();
    });
    mount.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode === "book" ? "book" : "ask";
        render();
      });
    });
    const again = mount.querySelector("[data-book-again]");
    if (again) {
      again.addEventListener("click", () => {
        const email = state.booking.email || state.email;
        state.booking = emptyBooking();
        state.booking.email = email;
        render();
      });
    }
    mount.querySelectorAll("[data-prompt]").forEach((btn) => {
      btn.addEventListener("click", () => ask(btn.dataset.prompt));
    });
    const chatForm = mount.querySelector("form[data-step=chat]");
    if (chatForm) {
      chatForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = e.target.q.value.trim();
        if (q) ask(q);
      });
    }
    const bookForm = mount.querySelector("form[data-step=book]");
    if (bookForm) {
      bookForm.addEventListener("submit", (e) => {
        e.preventDefault();
        submitBooking(bookForm);
      });
    }
  }

  function readBooking(form) {
    state.booking.guestName = form.guestName.value.trim();
    state.booking.email = form.email.value.trim();
    state.booking.phone = form.phone.value.trim();
    state.booking.restaurantOrCuisine = form.restaurantOrCuisine.value.trim();
    state.booking.date = form.date.value;
    state.booking.time = form.time.value;
    state.booking.partySize = form.partySize.value;
    state.booking.notes = form.notes.value.trim();
  }

  async function submitBooking(form) {
    readBooking(form);
    rememberEmail(state.booking.email);
    state.booking.status = "sending";
    state.booking.error = "";
    render();
    try {
      const res = await fetch(bookingUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({
          city: workFromMount().title,
          guestName: state.booking.guestName,
          email: state.booking.email,
          phone: state.booking.phone,
          restaurantOrCuisine: state.booking.restaurantOrCuisine,
          date: state.booking.date,
          time: state.booking.time,
          partySize: Number(state.booking.partySize),
          notes: state.booking.notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "The request could not be sent.");
      state.booking.status = "sent";
    } catch (err) {
      state.booking.status = "error";
      state.booking.error = err.message || "The request could not be sent.";
    }
    render();
  }

  async function ask(text) {
    state.messages.push({ role: "user", content: text });
    state.error = "";
    render();
    try {
      const res = await api("/api/guide/chat", {
        method: "POST",
        body: JSON.stringify({ work: workFromMount(), messages: state.messages }),
      });
      state.messages.push({ role: "assistant", content: res.reply });
      if (res.quota) state.quota = res.quota;
      if (Array.isArray(res.places) && res.places.length) {
        window.dispatchEvent(new CustomEvent("ce-guide-places", { detail: res.places }));
      }
    } catch (err) {
      state.error = err.message;
    }
    render();
  }

  function quotaLabel(q) {
    if (!q || q.founding || q.limit == null) return "Founding guide";
    if (q.tier === "free" || q.limit === 3) return `${q.remaining} of ${q.limit} free questions left today`;
    return `${q.remaining} of ${q.limit} questions left today`;
  }

  function renderBusy(label) {
    const btn = mount.querySelector("button[type=submit]");
    if (btn) {
      btn.disabled = true;
      btn.textContent = label;
    }
  }

  async function api(path, options) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
    const res = await fetch(workerUrl + path, {
      credentials: "include",
      ...options,
      headers,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeAttr(s) {
    return escapeHtml(s).replace(/"/g, "&quot;");
  }

  function formatText(s) {
    return escapeHtml(s)
      .split(/\n{2,}/)
      .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
      .join("");
  }
})();
