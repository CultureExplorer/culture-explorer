(() => {
  const mount = document.querySelector("[data-ce-guide]");
  if (!mount) return;

  const workerUrl = mount.dataset.workerUrl.replace(/\/$/, "");
  const subscribeUrl = mount.dataset.subscribeUrl;
  function workFromMount() {
    try { return JSON.parse(mount.dataset.work || "{}"); }
    catch { return {}; }
  }

  const TOKEN_KEY = "ce_guide_token";

  const state = {
    view: "loading",
    email: "",
    code: "",
    error: "",
    sending: false,
    messages: [],
    token: sessionStorage.getItem(TOKEN_KEY) || "",
    quota: null,
  };

  function isCityGuide() {
    const work = workFromMount();
    return String(work.medium || "").toLowerCase() === "city";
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

  async function boot() {
    try {
      const session = await api("/api/guide/session", { method: "GET" });
      state.view = session.ok ? "chat" : "gate";
      if (session.quota) state.quota = session.quota;
    } catch {
      state.view = "gate";
    }
    render();
  }

  function render() {
    if (state.view === "loading") {
      mount.innerHTML = shell("Work Guide", "Checking your subscription…", "");
      return;
    }
    if (state.view === "gate") {
      mount.innerHTML = shell(
        isCityGuide() ? "Ask about this city" : "Discuss this work",
        isCityGuide()
          ? "Subscribers can ask about places to see, cafes, and restaurants near today’s stops. Free members get 3 questions a day."
          : "Subscribers can talk through the work with a guide. Free members get 3 questions a day.",
        `
        <form data-step="email">
          <label for="ce-email">Substack email</label>
          <input id="ce-email" type="email" autocomplete="email" required
            placeholder="the email on your subscription" value="${escapeAttr(state.email)}">
          <button type="submit">Send a code</button>
          <p class="ce-guide__msg">${escapeHtml(state.error)}</p>
          <p class="ce-guide__hint">
            Use the address on your Culture Explorer subscription.
            Not subscribed?
            <a href="${escapeAttr(subscribeUrl)}" target="_blank" rel="noreferrer">Join on Substack</a>.
          </p>
        </form>`
      );
      bindGate();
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

    mount.innerHTML = shell(
      workFromMount().title || "Work Guide",
      [workFromMount().artist, workFromMount().year].filter(Boolean).join(", "),
      `
      <div class="ce-guide__bar">
        <span>${quotaLabel(state.quota)}</span>
        <button type="button" class="ce-guide__ghost" data-logout>Sign out</button>
      </div>
      <div class="ce-guide__thread" data-thread>${thread}</div>
      ${promptButtons}
      <form data-step="chat" class="ce-guide__composer">
        <textarea name="q" required placeholder="${isCityGuide() ? "Ask about this city or today’s stops" : "Ask about this work"}"></textarea>
        <button type="submit">Send</button>
      </form>
      <p class="ce-guide__msg">${escapeHtml(state.error)}</p>`
    );
    bindChat();
    const scroller = mount.querySelector("[data-thread]");
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }

  function shell(title, sub, body) {
    return `
      <section class="ce-guide">
        <header class="ce-guide__head">
          <p class="ce-guide__kicker">Culture Explorer</p>
          <h2 class="ce-guide__title">${escapeHtml(title)}</h2>
          <p class="ce-guide__sub">${escapeHtml(sub)}</p>
        </header>
        <div class="ce-guide__body">${body}</div>
      </section>`;
  }

  function bindGate() {
    mount.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      state.email = mount.querySelector("#ce-email").value.trim();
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
          sessionStorage.setItem(TOKEN_KEY, verified.token);
        }
        state.view = "chat";
      } catch (err) {
        state.error = err.message;
        state.view = "code";
      }
      render();
    });
  }

  function bindChat() {
    mount.querySelector("[data-logout]").addEventListener("click", async () => {
      try { await api("/api/guide/logout", { method: "POST", body: "{}" }); } catch {}
      sessionStorage.removeItem(TOKEN_KEY);
      try { localStorage.removeItem(TOKEN_KEY); } catch {}
      state.token = "";
      state.quota = null;
      state.email = "";
      state.code = "";
      state.view = "gate";
      state.messages = [];
      render();
    });
    mount.querySelectorAll("[data-prompt]").forEach((btn) => {
      btn.addEventListener("click", () => ask(btn.dataset.prompt));
    });
    mount.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = e.target.q.value.trim();
      if (q) ask(q);
    });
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
