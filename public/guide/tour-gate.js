(() => {
  const mount = document.querySelector("[data-ce-tour-gate]");
  const tabs = document.querySelectorAll(".tour-tab");
  if (!mount || !tabs.length) {
    document.documentElement.classList.remove("ce-tour-pending");
    return;
  }

  const TOKEN_KEY = "ce_guide_token";
  const EMAIL_KEY = "ce_guide_email";
  const workerUrl = String(mount.dataset.workerUrl || "").replace(/\/$/, "");
  const subscribeUrl = mount.dataset.subscribeUrl || "https://newsletter.thecultureexplorer.com/subscribe";
  const citySlug = String(mount.dataset.city || cityFromPath());
  const cityName = cityLabel(citySlug);
  const openThreeDay = parseOpenCities(mount.dataset.openThreeDay);
  const tourPreview = readTourPreview();
  let longerCopy = {};
  let logistics = {};
  fetch("/data/tour-preview-copy.json")
    .then(function (res) { return res.ok ? res.json() : {}; })
    .then(function (data) {
      longerCopy = data || {};
      if (state.ready && !canOpen(state.days)) renderGate();
    })
    .catch(function () {});
  fetch("/data/trip-logistics.json")
    .then(function (res) { return res.ok ? res.json() : {}; })
    .then(function (data) {
      logistics = (data && data.cities) || {};
      if (state.ready && !canOpen(state.days)) renderGate();
    })
    .catch(function () {});

  const state = {
    ready: false,
    signedIn: false,
    paid: false,
    founding: false,
    email: readAuth(EMAIL_KEY),
    token: readAuth(TOKEN_KEY),
    quota: null,
    days: restoredDays(),
    step: "email",
    signInOpen: false,
    code: "",
    error: "",
    sending: false,
    applying: false,
  };

  const note = document.createElement("p");
  note.className = "ce-tour-note";
  const pending = document.createElement("p");
  pending.className = "ce-tour-pending-msg";
  pending.textContent = "Checking your subscription…";
  const gate = document.createElement("div");
  gate.className = "ce-tour-gate";
  gate.hidden = true;
  gate.setAttribute("role", "region");
  gate.setAttribute("aria-live", "polite");

  pending.hidden = !document.documentElement.classList.contains("ce-tour-pending");
  const tabWrap = document.querySelector(".tour-tabs");
  if (tabWrap) {
    tabWrap.insertAdjacentElement("afterend", note);
    note.insertAdjacentElement("afterend", pending);
    pending.insertAdjacentElement("afterend", gate);
  }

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

  bindTabs();
  window.addEventListener("ce-guide-session", (event) => {
    const detail = event.detail || {};
    if (detail.source === "tour") return;
    refreshSession().then(applyAccess);
  });

  boot();

  async function boot() {
    await refreshSession();
    state.ready = true;
    document.documentElement.dataset.ceTourReady = "1";
    applyAccess();
  }

  function bindTabs() {
    tabs.forEach((btn) => {
      btn.addEventListener(
        "click",
        (event) => {
          const days = btn.getAttribute("data-days") || "3";
          if (state.applying) {
            state.days = days;
            return;
          }
          if (!state.ready) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
          }
          if (!canOpen(days)) {
            event.preventDefault();
            event.stopImmediatePropagation();
            state.days = days;
            rememberDays(days);
            state.signInOpen = false;
            state.step = "email";
            paintTabs();
            applyAccess();
            return;
          }
          state.days = days;
          rememberDays(days);
          state.signInOpen = false;
          applyAccess();
        },
        true,
      );
    });
  }

  async function refreshSession() {
    try {
      const session = await api("/api/guide/session", { method: "GET" });
      state.signedIn = Boolean(session.ok);
      state.quota = session.quota || null;
      state.paid = isPaidQuota(session.quota);
      state.founding = isFoundingQuota(session.quota);
      if (session.email) rememberEmail(session.email);
      if (!session.ok) {
        state.paid = false;
        state.founding = false;
      }
    } catch {
      state.signedIn = false;
      state.paid = false;
      state.founding = false;
    }
  }

  function applyAccess() {
    const wasLocked =
      document.documentElement.classList.contains("ce-tour-pending") ||
      document.documentElement.classList.contains("ce-tour-gated");
    document.documentElement.classList.remove("ce-tour-pending");
    pending.hidden = true;
    paintNote();
    paintTabs();

    if (canOpen(state.days)) {
      document.documentElement.classList.remove("ce-tour-gated");
      gate.hidden = true;
      gate.innerHTML = "";
      if (wasLocked) revealItinerary();
      else window.dispatchEvent(new Event("resize"));
      window.dispatchEvent(new CustomEvent("ce-tour-access", { detail: { locked: false, days: state.days } }));
      return;
    }

    document.documentElement.classList.add("ce-tour-gated");
    gate.hidden = false;
    clearLockedRoute();
    renderGate();
    window.dispatchEvent(new CustomEvent("ce-tour-access", { detail: { locked: true, days: state.days } }));
  }

  function clearLockedRoute() {
    var box = document.getElementById("ce-route-fallback");
    if (box) {
      box.innerHTML = "";
      box.hidden = true;
    }
    var detail = document.getElementById("day-detail");
    if (detail) {
      detail.setAttribute("data-ce-locked-route", "1");
      detail.innerHTML = "";
    }
    var dayTabs = document.getElementById("day-tabs");
    if (dayTabs) dayTabs.innerHTML = "";
  }

  function revealItinerary() {
    const active = document.querySelector(`.tour-tab[data-days="${state.days}"]`);
    if (!active) return;
    state.applying = true;
    active.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    state.applying = false;
    window.dispatchEvent(new Event("resize"));
    setTimeout(() => window.dispatchEvent(new Event("resize")), 280);
  }

  function canOpen(days) {
    const length = String(days);
    if (length === "7") return state.signedIn && state.founding;
    if (length === "5") return state.signedIn && state.paid;
    if (openThreeDay.has(citySlug)) return true;
    return state.signedIn;
  }

  function paintTabs() {
    tabs.forEach((btn) => {
      btn.classList.toggle("is-on", btn.getAttribute("data-days") === String(state.days));
    });
  }

  function paintNote() {
    const three = openThreeDay.has(citySlug)
      ? "The 3-day tour is open to everyone."
      : "The 3-day tour is free for Culture Explorer newsletter subscribers.";
    note.textContent =
      three +
      " The 5-day itinerary is included with Paid and Founding Culture Explorer newsletter subscriptions. The 7-day itinerary is open to Founding Members only.";
  }

  function mountFiveDayOffer() {
    if (String(state.days) !== "5") return;
    const source = document.querySelector("[data-ce-new-year-offer-source] [data-ce-new-year-offer]");
    if (!source) return;
    const notice = source.cloneNode(true);
    notice.hidden = true;
    const copy = gate.querySelector(".ce-tour-gate__copy");
    if (copy) copy.insertAdjacentElement("afterend", notice);
    else gate.appendChild(notice);
  }

  function renderGate() {
    const length = String(state.days);
    const fiveGate = length === "5";
    const sevenGate = length === "7";
    const paidGate = fiveGate || sevenGate;
    const preview = previewBlock(length);

    if (state.step === "code") {
      gate.innerHTML = `
        <p class="ce-tour-gate__kicker">Culture Explorer</p>
        <h2 class="ce-tour-gate__title">Enter the code</h2>
        <p class="ce-tour-gate__copy">We sent a six-digit code to ${escapeHtml(state.email)}. It expires in ten minutes.</p>
        <form data-step="code">
          <label for="ce-tour-code">Six-digit code</label>
          <input id="ce-tour-code" inputmode="numeric" pattern="[0-9]*" maxlength="6" required
            placeholder="000000" value="${escapeAttr(state.code)}" autocomplete="one-time-code">
          <div class="ce-tour-gate__actions">
            <button class="btn btn-green" type="submit"${state.sending ? " disabled" : ""}>${state.sending ? "Checking…" : "Open the tour"}</button>
            <button class="btn" type="button" data-back>Use another email</button>
          </div>
          ${state.error ? `<p class="ce-tour-gate__msg">${escapeHtml(state.error)}</p>` : ""}
        </form>
        ${preview}`;
      bindCode();
      mountFiveDayOffer();
      revealGateTop();
      focusGateField("#ce-tour-code");
      return;
    }

    if (sevenGate && state.signedIn && !state.founding) {
      const current = state.paid
        ? "Your current Paid subscription opens the 3-day and 5-day tours."
        : "Your current subscription opens the 3-day tour.";
      gate.innerHTML = `
        <p class="ce-tour-gate__kicker">Founding Members only</p>
        <h2 class="ce-tour-gate__title">The 7-day ${escapeHtml(cityName)} itinerary</h2>
        <p class="ce-tour-gate__copy">${escapeHtml(current)} A Founding Culture Explorer newsletter subscription includes the website and the 7-day tours.</p>
        <div class="ce-tour-gate__actions">
          <a class="btn btn-green" href="/membership/">See Founding membership</a>
        </div>
        <p class="ce-tour-gate__status">Logged in as ${escapeHtml(state.email || "a subscriber")}.</p>
        ${preview}`;
      return;
    }

    if (fiveGate && state.signedIn && !state.paid) {
      gate.innerHTML = `
        <p class="ce-tour-gate__kicker">Paid and Founding</p>
        <h2 class="ce-tour-gate__title">A longer walk through ${escapeHtml(cityName)}</h2>
        <p class="ce-tour-gate__copy">Your current subscription opens the 3-day tour. Paid and Founding Culture Explorer newsletter subscriptions include this 5-day itinerary and the website, with Paid at $55 a year or $6 a month.</p>
        <div class="ce-tour-gate__actions">
          <a class="btn btn-green" href="/membership/">See Paid plans</a>
        </div>
        <p class="ce-tour-gate__status">Logged in as ${escapeHtml(state.email || "a free subscriber")}.</p>
        ${preview}`;
      mountFiveDayOffer();
      return;
    }

    const title = sevenGate
      ? `The 7-day ${cityName} itinerary`
      : fiveGate
        ? `The 5-day ${cityName} itinerary`
        : `The 3-day ${cityName} tour`;
    const kicker = sevenGate ? "Founding Members only" : fiveGate ? "Paid and Founding" : "For subscribers";
    const copy = sevenGate
      ? "The 7-day itinerary is open to Founding Members only. A Founding Culture Explorer newsletter subscription includes the website and the 7-day tours."
      : fiveGate
        ? "Paid and Founding Culture Explorer newsletter subscriptions include this 5-day itinerary. One Paid newsletter subscription, $55 a year or $6 a month, includes the website and 5-day tours in every city."
        : `The 3-day ${cityName} tour is free for Culture Explorer newsletter subscribers. A free subscription also opens the 3-day tours in the other cities.`;
    const primary = sevenGate
      ? `<a class="btn btn-green" href="/membership/">See Founding membership</a>`
      : fiveGate
        ? `<a class="btn btn-green" href="/membership/">See Paid plans</a>`
        : `<a class="btn btn-green" href="${escapeAttr(subscribeUrl)}" target="_blank" rel="noreferrer">Subscribe free</a>`;

    if (!state.signInOpen) {
      gate.innerHTML = `
        <p class="ce-tour-gate__kicker">${kicker}</p>
        <h2 class="ce-tour-gate__title">${escapeHtml(title)}</h2>
        <p class="ce-tour-gate__copy">${escapeHtml(copy)}</p>
        <div class="ce-tour-gate__actions">
          ${primary}
        </div>
        <p class="ce-tour-gate__signin">
          <button class="ce-tour-gate__signin-btn" type="button" data-open-signin>Already subscribe? Sign in</button>
        </p>
        ${preview}`;
      bindSignInOpen();
      mountFiveDayOffer();
      return;
    }

    const signInCopy = sevenGate
      ? "Enter the email on your Founding Culture Explorer newsletter subscription, and we will send a short code."
      : fiveGate
        ? "Enter the email on your Paid or Founding Culture Explorer newsletter subscription, and we will send a short code."
        : "Enter the email on your Culture Explorer newsletter subscription, and we will send a short code.";

    gate.innerHTML = `
      <p class="ce-tour-gate__kicker">${kicker}</p>
      <h2 class="ce-tour-gate__title">${escapeHtml(title)}</h2>
      <p class="ce-tour-gate__copy">${escapeHtml(signInCopy)}</p>
      <form data-step="email">
        <label for="ce-tour-email">Subscription email</label>
        <input id="ce-tour-email" type="email" autocomplete="email" required
          placeholder="the email on your subscription" value="${escapeAttr(state.email)}">
        <div class="ce-tour-gate__actions">
          <button class="btn btn-green" type="submit"${state.sending ? " disabled" : ""}>${state.sending ? "Sending…" : "Send a code"}</button>
        </div>
        ${state.error ? `<p class="ce-tour-gate__msg">${escapeHtml(state.error)}</p>` : ""}
      </form>
      <p class="ce-tour-gate__hint">
        ${sevenGate
          ? `After you subscribe, return here and sign in. It can take up to 10 hours after you subscribe for your website access to open. If you still can't sign in after 10 hours, email us at <a href="mailto:admin@thecultureexplorer.com">admin@thecultureexplorer.com</a>.`
          : paidGate
            ? `After you subscribe, return here and sign in. It can take up to 10 hours after you subscribe for your website access to open. If you still can't sign in after 10 hours, email us at <a href="mailto:admin@thecultureexplorer.com">admin@thecultureexplorer.com</a>.`
            : `After you subscribe, return here and sign in.`}
      </p>
      <p class="ce-tour-gate__signin">
        <button class="ce-tour-gate__signin-btn" type="button" data-close-signin>Back to subscription options</button>
      </p>
      ${preview}`;
    bindEmail();
    bindSignInClose();
    mountFiveDayOffer();
    revealGateTop();
    focusGateField("#ce-tour-email");
  }

  function previewBlock(length) {
    const days = (tourPreview && tourPreview[length]) || [];
    const compare = length === "5" || length === "7" ? comparisonStrip() : "";
    const practical = practicalSample(length);
    if (length === "3") {
      const sample = days[0];
      if (!sample && !practical) return "";
      const stops = (sample && sample.stops ? sample.stops : [])
        .map((stop) => `<li>${escapeHtml(stop.name)}</li>`)
        .join("");
      const dayLabel = sample
        ? `Day ${sample.day}${sample.title ? " · " + sample.title : ""}`
        : "";
      return `
        <div class="ce-tour-teaser">
          ${sample ? `
            <p class="ce-tour-teaser__kicker">From the first day</p>
            <h3 class="ce-tour-teaser__title">${escapeHtml(dayLabel)}</h3>
            ${sample.focus ? `<p class="ce-tour-teaser__focus">${escapeHtml(sample.focus)}</p>` : ""}
            <ol class="ce-tour-teaser__stops">${stops}</ol>
          ` : ""}
          ${practical}
          <p class="ce-tour-teaser__note">Subscribe free, then sign in, to open the full route, notes, map, and hours for every stop.</p>
        </div>`;
    }

    if (!days.length && !compare && !practical) return "";
    const outline = days.map((day) => {
      const stops = (day.stops || []).map((stop) => escapeHtml(stop.name)).join(" · ");
      const label = `Day ${day.day}${day.title ? " · " + day.title : ""}`;
      return `<li><strong>${escapeHtml(label)}</strong>${stops ? `<span>${stops}</span>` : ""}</li>`;
    }).join("");
    return `
      <div class="ce-tour-teaser">
        <p class="ce-tour-teaser__kicker">Day-by-day outline</p>
        <h3 class="ce-tour-teaser__title">The ${escapeHtml(length)}-day ${escapeHtml(cityName)} itinerary</h3>
        <ol class="ce-tour-teaser__outline">${outline}</ol>
        ${longerNote(length)}
        ${practical}
        ${compare}
        <p class="ce-tour-teaser__note">These are the day titles and stops. The matching subscription opens the full route, notes, map, and hours.</p>
      </div>`;
  }

  function practicalSample(length) {
    const stop = sampleStop(length);
    if (!stop) return "";
    const cityStops = ((logistics[citySlug] || {}).stops) || {};
    const info = cityStops[stop.id];
    if (!info) return "";
    const rows = [
      info.hours ? `<p><span>Hours</span> ${escapeHtml(info.hours)}</p>` : "",
      info.tickets ? `<p><span>Tickets</span> ${escapeHtml(info.tickets)}</p>` : "",
      info.time ? `<p><span>Time</span> ${escapeHtml(info.time)}</p>` : "",
    ].filter(Boolean).join("");
    if (!rows) return "";
    return `
      <div class="ce-tour-teaser__sample">
        <p class="ce-tour-teaser__kicker">Hours and tickets</p>
        <h4 class="ce-tour-teaser__sample-title">${escapeHtml(stop.name)}</h4>
        ${rows}
      </div>`;
  }

  function sampleStop(length) {
    const days = (tourPreview && tourPreview[length]) || [];
    const cityStops = ((logistics[citySlug] || {}).stops) || {};
    const threeIds = stopIds((tourPreview && tourPreview["3"]) || []);
    const pool = [];
    days.forEach((day) => (day.stops || []).forEach((stop) => pool.push(stop)));
    const preferred = length === "3"
      ? pool
      : pool.filter((stop) => stop.id && !threeIds.has(stop.id)).concat(pool);
    return preferred.find((stop) => stop.id && cityStops[stop.id]) || null;
  }

  function stopIds(days) {
    const ids = new Set();
    days.forEach((day) => (day.stops || []).forEach((stop) => {
      if (stop.id) ids.add(stop.id);
    }));
    return ids;
  }

  function bindSignInOpen() {
    const btn = gate.querySelector("[data-open-signin]");
    if (!btn) return;
    btn.addEventListener("click", function () {
      state.signInOpen = true;
      state.error = "";
      renderGate();
    });
  }

  function bindSignInClose() {
    const btn = gate.querySelector("[data-close-signin]");
    if (!btn) return;
    btn.addEventListener("click", function () {
      state.signInOpen = false;
      state.step = "email";
      state.error = "";
      renderGate();
    });
  }

  function focusGateField(selector) {
    const field = gate.querySelector(selector);
    if (field) field.focus();
  }

  function revealGateTop() {
    gate.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function comparisonStrip() {
    return `
      <div class="ce-tour-compare" aria-label="What each tour length unlocks">
        <div>
          <p class="ce-tour-compare__days">3 days</p>
          <p>${openThreeDay.has(citySlug) ? "Open to every visitor" : "Free newsletter subscribers"}</p>
        </div>
        <div>
          <p class="ce-tour-compare__days">5 days</p>
          <p>Paid and Founding</p>
        </div>
        <div>
          <p class="ce-tour-compare__days">7 days</p>
          <p>Founding Members only</p>
        </div>
      </div>`;
  }

  function longerNote(length) {
    if (length !== "5" && length !== "7") return "";
    const cityCopy = longerCopy[citySlug] || {};
    const text = cityCopy[length] || "";
    return text ? `<p class="ce-tour-teaser__longer">${escapeHtml(text)}</p>` : "";
  }

  function friendlyAccessError(message) {
    const text = String(message || "");
    if (/no substack subscription found/i.test(text)) {
      return "We could not find a Culture Explorer subscription for that email. It can take up to 10 hours after you subscribe for your website access to open. If you're still waiting after 10 hours, write to us at admin@thecultureexplorer.com.";
    }
    return text;
  }

  function readTourPreview() {
    const scripts = document.querySelectorAll("script");
    for (const script of scripts) {
      const text = script.textContent || "";
      const marker = "const tourData = ";
      const start = text.indexOf(marker);
      if (start === -1) continue;
      const json = extractJsonObject(text.slice(start + marker.length));
      if (!json) continue;
      try {
        const data = JSON.parse(json);
        const preview = {};
        ["3", "5", "7"].forEach((key) => {
          preview[key] = (data[key] || []).map((day) => ({
            day: day.day,
            title: day.title || "",
            focus: day.focus || "",
            stops: (day.stops || []).map((stop) => ({
              id: stop.id || "",
              name: stop.name || "",
            })).filter((stop) => stop.name),
          }));
        });
        return preview;
      } catch {
        return null;
      }
    }
    return null;
  }

  function extractJsonObject(source) {
    const start = source.indexOf("{");
    if (start === -1) return "";
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < source.length; i++) {
      const ch = source[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "{") depth += 1;
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0) return source.slice(start, i + 1);
      }
    }
    return "";
  }

  function bindEmail() {
    const form = gate.querySelector("form");
    if (!form) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      rememberEmail(gate.querySelector("#ce-tour-email").value);
      state.error = "";
      state.sending = true;
      renderGate();
      try {
        const res = await api("/api/guide/request-access", {
          method: "POST",
          body: JSON.stringify({ email: state.email }),
        });
        if (res.devCode) state.error = `Local test code: ${res.devCode}`;
        state.step = "code";
        state.signInOpen = true;
      } catch (err) {
        state.error = friendlyAccessError(err.message);
        state.step = "email";
        state.signInOpen = true;
      }
      state.sending = false;
      renderGate();
    });
  }

  function bindCode() {
    const back = gate.querySelector("[data-back]");
    if (back) {
      back.addEventListener("click", () => {
        state.step = "email";
        state.error = "";
        renderGate();
      });
    }
    const form = gate.querySelector("form");
    if (!form) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      state.code = gate.querySelector("#ce-tour-code").value.trim();
      state.error = "";
      state.sending = true;
      renderGate();
      try {
        const verified = await api("/api/guide/verify", {
          method: "POST",
          body: JSON.stringify({ email: state.email, code: state.code }),
        });
        if (verified.token) {
          state.token = verified.token;
          writeAuth(TOKEN_KEY, verified.token);
        }
        rememberEmail(verified.email || state.email);
        state.quota = verified.quota || null;
        state.signedIn = true;
        state.paid = isPaidQuota(verified.quota);
        state.founding = isFoundingQuota(verified.quota);
        state.step = "email";
        state.code = "";
        publishSession();
        await refreshSession();
        applyAccess();
      } catch (err) {
        state.error = err.message;
        state.step = "code";
        state.sending = false;
        renderGate();
        return;
      }
      state.sending = false;
    });
  }

  function publishSession() {
    window.dispatchEvent(
      new CustomEvent("ce-guide-session", {
        detail: {
          source: "tour",
          ok: state.signedIn,
          email: state.email,
          quota: state.quota,
        },
      }),
    );
  }

  function rememberEmail(email) {
    const value = String(email || "").trim();
    if (!value) return;
    state.email = value;
    writeAuth(EMAIL_KEY, value);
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
    if (!res.ok) throw new Error(friendlyAccessError(data.error || "Request failed"));
    return data;
  }

  function isFoundingQuota(quota) {
    if (!quota) return false;
    if (quota.founding === true) return true;
    return String(quota.tier || "").toLowerCase() === "founding";
  }

  function isPaidQuota(quota) {
    if (!quota) return false;
    if (isFoundingQuota(quota)) return true;
    const tier = String(quota.tier || "").toLowerCase();
    if (tier === "paid" || tier === "comp") return true;
    if (tier === "free") return false;
    if (quota.limit == null) return true;
    return Number(quota.limit) >= 30;
  }

  function daysKey() {
    return "ce_tour_days_" + citySlug;
  }

  function rememberDays(days) {
    try { sessionStorage.setItem(daysKey(), String(days || "3")); } catch {}
  }

  function restoredDays() {
    try {
      const saved = sessionStorage.getItem(daysKey());
      if (saved === "3" || saved === "5" || saved === "7") return saved;
    } catch {}
    return currentDays();
  }

  function currentDays() {
    const on = document.querySelector(".tour-tab.is-on");
    return (on && on.getAttribute("data-days")) || "3";
  }

  function cityFromPath() {
    const path = (window.cePagePath && window.cePagePath()) || location.pathname;
    const match = path.match(/\/cities\/([^/]+)\/tour\/?/);
    return match ? match[1] : "";
  }

  function parseOpenCities(raw) {
    try {
      const list = JSON.parse(raw || "[]");
      return new Set(Array.isArray(list) ? list : []);
    } catch {
      return new Set(["london", "paris", "rome"]);
    }
  }

  function cityLabel(slug) {
    const names = {
      agra: "Agra",
      bangkok: "Bangkok",
      boston: "Boston",
      edinburgh: "Edinburgh",
      florence: "Florence",
      istanbul: "Istanbul",
      jerusalem: "Jerusalem",
      kyoto: "Kyoto",
      london: "London",
      "new-york-city": "New York",
      paris: "Paris",
      prague: "Prague",
      rome: "Rome",
      "san-francisco": "San Francisco",
      venice: "Venice",
    };
    return names[slug] || "this city";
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
