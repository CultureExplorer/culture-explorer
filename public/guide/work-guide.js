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
    answer: "Give Rome three slow days, with three stops a day, and let each day keep one clear subject.\n\nDay 1 is The civic body: Roman Forum, Colosseum, and Capitoline Museums. Start on the Forum from a raised viewpoint, find the Via Sacra, then walk the Colosseum as a machine for sorting a crowd. Finish on the Capitoline, where Michelangelo’s piazza holds the museums.\n\nDay 2 is The sacred machine: Pantheon, Piazza della Rotonda, and St. Peter’s Basilica. Enter the Pantheon and watch the oculus, then stand in the square long enough to see ordinary Roman life around the portico. Cross the river for St. Peter’s and take the nave slowly.\n\nDay 3 is Baroque persuasion: Santa Maria della Vittoria, Borghese Gallery, and San Carlo alle Quattro Fontane. In the Cornaro Chapel, look for Teresa, the angel, and the hidden window. Give the Borghese a timed visit. End at Borromini’s small church on the corner, where the walls seem to breathe.\n\nThis is a written sample of the open Rome 3-day walk, not a live itinerary. Leave one unplanned hour each day. Rome is kinder to people who linger.",
  };

  const DEMO_FLORENCE = {
    question: "Plan 3 unhurried days in Florence",
    answer: "Give Florence three slow days, and let the city teach you in the order it was built.\n\nOn the first morning, stand in Piazza del Duomo before the crowds thicken. Walk around the Baptistery, look at the bronze doors, then step back far enough to see Brunelleschi’s dome rise behind the marble. After lunch, cross to Piazza della Signoria. Stay with the square: Palazzo Vecchio, the Loggia dei Lanzi, and the copy of David at the palace door. This is Florence as a public argument about beauty and power.\n\nOn the second day, give the Uffizi a morning, not a sprint. Choose a few rooms and stay with them. Botticelli’s Birth of Venus and Primavera reward a long look more than a checklist. In the afternoon, walk to the Accademia and meet Michelangelo’s David in the Tribune, then wander the streets toward Santa Croce if your feet still want stone and quiet.\n\nOn the third day, cross the Arno. Walk Ponte Vecchio, then climb through the Oltrarno toward Palazzo Pitti and the Boboli Gardens. End, if you can, at San Miniato al Monte, where the whole city sits below you in one view.\n\nEat near where you already are. A simple lunch by the river or in the Oltrarno will serve you better than chasing a famous table across town. Leave one hour each day with nothing planned. Florence is generous to people who linger.",
  };

  const DEMO_UFFIZI = {
    question: "Where should I eat near the Uffizi?",
    answer: "This is a written sample, not a live check of who has a table. I last looked at these places on 29 December 2026.\n\nStay close to the Uffizi and eat in the same streets you have just been looking at.\n\nI Due Fratellini, Via dei Cimatori 38/r, is a tiny sandwich window a few minutes north of the gallery. It is inexpensive. Order a filled roll and eat standing if the counter is busy. I could not find an official page for booking.\n\nCantinetta dei Verrazzano, Via dei Tavolini 18/r, is a bakery, café, and wine bar. Their own page lists Monday to Saturday, 8:00 to 16:00, and closed on Sunday. It is inexpensive to moderate. https://www.verrazzano.com/en/the-cantinetta-in-florence/\n\nOsteria del Cinghiale Bianco, Borgo San Jacopo 43/r, is across the river, a short walk from Ponte Vecchio. Their own page lists dinner every day from 18:00 to 22:30, and lunch on Saturday and Sunday from 12:00 to 14:30. It is moderate. https://www.cinghialebianco.net/\n\nPaid and Founding members can later ask the Dining Concierge for a particular evening table. For this afternoon, a modest lunch nearby is the kinder plan.",
  };

  const DEMO_PRIMAVERA = {
    question: "What's the hidden story in Primavera?",
    answer: "Look first, and let Primavera keep its secret for a few quiet minutes.\n\nOn the right, Zephyrus, the blue-skinned wind, rushes in and seizes the nymph Chloris. Flowers leave her mouth as she turns, and the same passage becomes Flora, richly dressed, scattering roses on the ground. Read that right-hand group as one metamorphosis: pursuit, change, then spring walking forward.\n\nOn the left, Mercury raises his staff and disperses the clouds. The Three Graces dance in a linked circle between him and the center.\n\nVenus stands slightly behind the others, framed by the dark opening in the orange grove. Her quiet pose holds the picture while desire, dance, and weather move around her.\n\nThis is a written sample, not a live answer. Signed-in members get a reply to the question they ask.",
  };

  function normalizeQuestion(value) {
    return String(value || "")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function paintingDemo() {
    const work = workFromMount();
    const slug = String(work.slug || "").toLowerCase();
    const title = String(work.title || "");
    if (slug === "botticelli-primavera" || /primavera/i.test(title)) return DEMO_PRIMAVERA;
    const artist = work.artist ? " by " + work.artist : "";
    const summary = work.summary || "";
    return {
      question: "What's the hidden story in today's painting?",
      answer: "Look first, and let the picture keep its secret for a few quiet minutes.\n\nToday’s painting is " + (title || "today’s painting") + artist + "." + (summary ? " " + summary : "") + "\n\nThe hidden story is rarely a code. It is usually a decision: where the light falls, what the hands are doing, how much empty space surrounds the figures, and which small object the painter refused to leave out. Start at the edges. A window, a fold of cloth, a distant road, or a shadow under a chair can tell you more than the title on the wall.\n\nThen return to the face, if there is one, and ask what the expression is doing while the rest of the picture stays still. Write only what you can see. The history can wait until after that slower looking. This sample is a written demonstration of the Guide’s voice, not a live answer.",
    };
  }

  function demoFor(question) {
    const key = normalizeQuestion(question);
    if (key === normalizeQuestion(DEMO_UFFIZI.question)) return DEMO_UFFIZI;
    if (key === normalizeQuestion("What's the hidden story in Primavera?") || key === normalizeQuestion("What's the hidden story in today's painting?")) return DEMO_PRIMAVERA;
    if (key === normalizeQuestion(DEMO_ROME.question) || key.indexOf("3 unhurried days in rome") !== -1) return DEMO_ROME;
    if (key === normalizeQuestion(DEMO_FLORENCE.question) || key.indexOf("3 unhurried days in florence") !== -1) return DEMO_FLORENCE;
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

  function isHomeGuide() {
    return mount.getAttribute("data-guide-place") === "home";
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
    const asked = (event.detail && event.detail.question) || state.demoQuestion || DEMO_FLORENCE.question;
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
      const sample = demoFor(state.demoQuestion || DEMO_FLORENCE.question);
      const asked = sample.question;
      const answer = sample.answer;
      mount.innerHTML = shell(
        asked,
        "This is a written sample, not a live answer. Signed-in members get a reply to the question they ask.",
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
        isHomeGuide() ? "Ask the Guide" : isCityGuide() ? "Ask about this city" : "Discuss this work",
        isHomeGuide()
          ? "Sign in with your newsletter email to ask about a painting, a city, or a place to eat. Free subscribers may ask 3 questions a day."
          : isCityGuide()
          ? "Subscribers can ask about places to see, cafés, and restaurants near today’s stops. Paid and Founding members can use the Dining Concierge for neighborhood recommendations and reservation requests. Founding Members receive priority."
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
          state.demoQuestion = state.demoQuestion || DEMO_FLORENCE.question;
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
          <p>The Dining Concierge is for Paid and Founding members, with priority for Founding Members. It covers neighborhood restaurant recommendations and reservation booking requests in Culture Explorer cities. Submit city, date, party size, and dining style here. Typical response is within 24 hours, with confirmation sent by email.</p>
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
      <p class="ce-book__intro">Paid and Founding members — tell us the city, date, party size, and dining style for ${escapeHtml(city)}. Founding Members receive priority. Typical response is within 24 hours, with confirmation sent by email. A table is not booked until that confirmation arrives.</p>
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
      .map((p) => `<p>${linkify(p.replace(/\n/g, "<br>"))}</p>`)
      .join("");
  }

  function linkify(html) {
    return String(html || "").replace(/https:\/\/[^\s<]+/g, function (url) {
      return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + "</a>";
    });
  }
})();
