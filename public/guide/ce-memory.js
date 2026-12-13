(() => {
  const WORKER = "https://ce-work-guide.misty-wind-15e1.workers.dev";
  const TOKEN_KEY = "ce_guide_token";
  const LOCAL_KEY = "ce_inheritance";

  function token() {
    try { return sessionStorage.getItem(TOKEN_KEY) || ""; }
    catch { return ""; }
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

  async function api(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    const t = token();
    if (t) headers.Authorization = "Bearer " + t;
    const res = await fetch(WORKER + path, { credentials: "include", ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  window.ceMemory = {
    worker: WORKER,
    signedIn: async function () {
      try {
        const s = await api("/api/guide/session", { method: "GET" });
        return s.ok ? s : null;
      } catch {
        return null;
      }
    },
    requestCode: function (email) {
      return api("/api/guide/request-access", { method: "POST", body: JSON.stringify({ email }) });
    },
    verify: async function (email, code) {
      const verified = await api("/api/guide/verify", { method: "POST", body: JSON.stringify({ email, code }) });
      if (verified.token) sessionStorage.setItem(TOKEN_KEY, verified.token);
      return verified;
    },
    signOut: async function () {
      try { await api("/api/guide/logout", { method: "POST", body: "{}" }); } catch {}
      try { sessionStorage.removeItem(TOKEN_KEY); } catch {}
      try { localStorage.removeItem(TOKEN_KEY); } catch {}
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
