(() => {
  if (window.ceMemory) return;

  const WORKER = "https://ce-work-guide.misty-wind-15e1.workers.dev";
  const TOKEN_KEY = "ce_guide_token";
  const EMAIL_KEY = "ce_guide_email";
  const LOCAL_KEY = "ce_inheritance";

  let cachedSession;

  function readStore(store, key) {
    try { return store.getItem(key) || ""; }
    catch { return ""; }
  }

  function writeStore(store, key, value) {
    try {
      if (value) store.setItem(key, value);
      else store.removeItem(key);
    } catch {}
  }

  function token() {
    return readStore(sessionStorage, TOKEN_KEY) || readStore(localStorage, TOKEN_KEY);
  }

  function storedEmail() {
    return readStore(sessionStorage, EMAIL_KEY) || readStore(localStorage, EMAIL_KEY);
  }

  function rememberToken(value) {
    const next = String(value || "").trim();
    writeStore(sessionStorage, TOKEN_KEY, next);
    writeStore(localStorage, TOKEN_KEY, next);
  }

  function rememberEmail(email) {
    const value = String(email || "").trim();
    if (!value) return;
    writeStore(sessionStorage, EMAIL_KEY, value);
    writeStore(localStorage, EMAIL_KEY, value);
  }

  function clearAuth() {
    writeStore(sessionStorage, TOKEN_KEY, "");
    writeStore(localStorage, TOKEN_KEY, "");
    writeStore(sessionStorage, EMAIL_KEY, "");
    writeStore(localStorage, EMAIL_KEY, "");
  }

  function localItems() {
    try {
      const rows = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
      return Array.isArray(rows) ? rows : [];
    } catch {
      return [];
    }
  }

  function saveLocal(items) {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(items || []));
    window.dispatchEvent(new Event("ce-inheritance"));
  }

  function tierLabel(session) {
    const quota = session && session.quota ? session.quota : {};
    const tier = String((session && session.tier) || quota.tier || "").toLowerCase();
    if (quota.founding || tier === "founding") return "Founding newsletter";
    if (tier === "paid" || tier === "comp") return "Paid newsletter";
    if (tier === "free" || quota.limit === 3) return "Free newsletter";
    return "";
  }

  function friendlyAccessError(message) {
    const text = String(message || "");
    if (/no substack subscription found/i.test(text)) {
      return "We could not find a Culture Explorer subscription for that email. It can take up to 10 hours after you subscribe for your website access to open. If you're still waiting after 10 hours, write to us at admin@thecultureexplorer.com.";
    }
    return text;
  }

  function normalizeSession(session) {
    if (!session || !session.ok) return null;
    const email = String(session.email || storedEmail() || "").trim();
    if (email) rememberEmail(email);
    return {
      ...session,
      ok: true,
      email,
      tierLabel: tierLabel(session),
    };
  }

  function publish(session) {
    cachedSession = session;
    window.dispatchEvent(new CustomEvent("ce-session", { detail: session }));
    return session;
  }

  async function api(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    const t = token();
    if (t) headers.Authorization = "Bearer " + t;
    const res = await fetch(WORKER + path, { credentials: "include", ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(friendlyAccessError(data.error || "Request failed"));
    return data;
  }

  window.ceMemory = {
    worker: WORKER,
    token,
    storedEmail,
    rememberEmail,
    tierLabel,
    signedIn: async function (force) {
      if (!force && cachedSession !== undefined) return cachedSession;
      try {
        const session = normalizeSession(await api("/api/guide/session", { method: "GET" }));
        return publish(session);
      } catch {
        return publish(null);
      }
    },
    requestCode: function (email) {
      rememberEmail(email);
      return api("/api/guide/request-access", { method: "POST", body: JSON.stringify({ email }) });
    },
    verify: async function (email, code) {
      const verified = await api("/api/guide/verify", { method: "POST", body: JSON.stringify({ email, code }) });
      if (verified.token) rememberToken(verified.token);
      rememberEmail(verified.email || email);
      cachedSession = undefined;
      await window.ceMemory.signedIn(true);
      return verified;
    },
    signOut: async function () {
      try { await api("/api/guide/logout", { method: "POST", body: "{}" }); } catch {}
      clearAuth();
      publish(null);
    },
    load: async function () {
      const session = await window.ceMemory.signedIn();
      if (!session) return { signedIn: false, items: localItems(), notes: {} };
      const remote = await api("/api/guide/memory", { method: "GET" });
      return {
        signedIn: true,
        email: session.email,
        items: remote.items || [],
        notes: remote.notes || {},
      };
    },
    saveItems: async function (items) {
      const session = await window.ceMemory.signedIn();
      if (!session) {
        saveLocal(items);
        return { stored: "local" };
      }
      await api("/api/guide/memory", { method: "POST", body: JSON.stringify({ items }) });
      return { stored: "account" };
    },
    addItem: async function (item) {
      const session = await window.ceMemory.signedIn();
      if (!session) {
        const items = localItems().filter((row) => row.id !== item.id);
        items.unshift(item);
        saveLocal(items);
        return { stored: "local", items };
      }
      await api("/api/guide/memory", { method: "POST", body: JSON.stringify({ items: [item] }) });
      return { stored: "account" };
    },
    saveNotes: async function (workId, text) {
      const session = await window.ceMemory.signedIn();
      if (!session) {
        const items = localItems().map((row) =>
          row.id === workId ? { ...row, notes: text } : row
        );
        saveLocal(items);
        return { stored: "local" };
      }
      await api("/api/guide/memory", {
        method: "POST",
        body: JSON.stringify({ notes: { [workId]: text } }),
      });
      return { stored: "account" };
    },
    noteFor: function (bundle, workId) {
      if (bundle?.signedIn) {
        const cloud = bundle.notes?.[workId];
        if (cloud && typeof cloud === "object") return cloud.text || "";
        if (typeof cloud === "string") return cloud;
        const row = (bundle.items || []).find((item) => item.id === workId);
        return row?.notes || "";
      }
      const local = localItems().find((row) => row.id === workId);
      return local?.notes || "";
    },
  };
})();
