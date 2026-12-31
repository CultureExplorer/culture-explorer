const EBOOKS = {
  "the-first-questions": {
    title: "The First Questions",
    pdf: "https://newsletter.thecultureexplorer.com/f/2d4ea091-1cd8-46c0-b3ee-68c922a9e7af.pdf",
  },
  "scars-of-glory": {
    title: "Scars of Glory",
    pdf: "https://newsletter.thecultureexplorer.com/f/a5d6d92c-3c4c-4120-9cfc-1e536bf565c0.pdf",
  },
  "12-gifts": {
    title: "12 Gifts of Christian Theology",
    pdf: "https://newsletter.thecultureexplorer.com/f/a6190357-fc14-4e86-938c-af1215f6a95f.pdf",
  },
};

const STATS_PATHS = new Set(["/internal/ebook-downloads", "/internal/ebook-downloads/"]);

const BOT_UA =
  /bot\b|crawler|spider|crawling|preview|facebookexternalhit|facebot|twitterbot|linkedinbot|slackbot|discordbot|whatsapp|telegrambot|googlebot|bingbot|applebot|duckduckbot|baiduspider|yandex|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|anthropic|chatgpt|google-inspectiontool|skypeuripreview|redditbot|pinterest|embedly|quora link|vkshare|w3c_validator|curl\/|wget\/|python-requests|go-http-client|axios\/|node-fetch|headlesschrome|phantomjs|linkexpander|iframely|metainspector|outlook|microsoft office|barracuda|proofpoint|mimecast|urlscan|scanner|slurp|ia_archiver/i;

const SOURCE_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/;

let schemaReady = false;

function ebookSlug(pathname) {
  const match = pathname.match(/^\/ebooks\/([^/]+)\/?$/);
  return match ? match[1] : null;
}

function downloadSource(url) {
  const raw = (url.searchParams.get("from") || "").trim().toLowerCase();
  if (!raw) return "unknown";
  return SOURCE_PATTERN.test(raw) ? raw : "unknown";
}

function utcDay() {
  return new Date().toISOString().slice(0, 10);
}

function shouldCount(request) {
  if (request.method !== "GET") return false;

  const purpose = `${request.headers.get("Sec-Purpose") || ""} ${request.headers.get("Purpose") || ""}`.toLowerCase();
  if (purpose.includes("prefetch") || purpose.includes("preview")) return false;

  const ua = request.headers.get("User-Agent") || "";
  if (!ua.trim()) return false;
  if (BOT_UA.test(ua)) return false;
  return true;
}

async function ensureSchema(db) {
  if (schemaReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ebook_downloads (
        book TEXT NOT NULL,
        source TEXT NOT NULL,
        day TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (book, source, day)
      )`,
    )
    .run();
  schemaReady = true;
}

async function recordDownload(db, book, source, day) {
  await ensureSchema(db);
  await db
    .prepare(
      `INSERT INTO ebook_downloads (book, source, day, count)
       VALUES (?, ?, ?, 1)
       ON CONFLICT(book, source, day) DO UPDATE SET count = count + 1`,
    )
    .bind(book, source, day)
    .run();
}

function redirectToPdf(pdfUrl) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: pdfUrl,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

async function tokensMatch(provided, expected) {
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(providedHash, expectedHash);
}

function presentedToken(request) {
  const header = request.headers.get("Authorization") || "";
  if (header.toLowerCase().startsWith("bearer ")) {
    return header.slice(7).trim();
  }
  return (request.headers.get("X-Ebook-Stats-Token") || "").trim();
}

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

async function readCounts(db) {
  await ensureSchema(db);
  const { results } = await db
    .prepare(
      `SELECT book, source, day, count
       FROM ebook_downloads
       ORDER BY book, source, day`,
    )
    .all();

  const books = {};
  for (const [slug, meta] of Object.entries(EBOOKS)) {
    books[slug] = {
      title: meta.title,
      total: 0,
      bySource: {},
      byDay: {},
    };
  }

  const rows = [];
  for (const row of results || []) {
    const book = books[row.book];
    if (!book) continue;
    const count = Number(row.count) || 0;
    book.total += count;
    book.bySource[row.source] = (book.bySource[row.source] || 0) + count;
    book.byDay[row.day] = (book.byDay[row.day] || 0) + count;
    rows.push({
      book: row.book,
      title: book.title,
      source: row.source,
      day: row.day,
      count,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    books,
    rows,
  };
}

async function handleStats(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const expected = env.EBOOK_STATS_TOKEN;
  if (!expected) {
    return jsonResponse({ error: "Stats token is not configured" }, 503);
  }

  const provided = presentedToken(request);
  if (!provided || !(await tokensMatch(provided, expected))) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  if (!env.EBOOK_DOWNLOADS) {
    return jsonResponse({ error: "Download storage is not configured" }, 503);
  }

  const payload = await readCounts(env.EBOOK_DOWNLOADS);
  if (request.method === "HEAD") {
    return new Response(null, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }
  return jsonResponse(payload, 200);
}

async function handleDownload(request, env, slug) {
  const book = EBOOKS[slug];
  if (!book) return null;

  if (shouldCount(request) && env.EBOOK_DOWNLOADS) {
    try {
      const url = new URL(request.url);
      await recordDownload(env.EBOOK_DOWNLOADS, slug, downloadSource(url), utcDay());
    } catch (error) {
      console.error("ebook download count failed", error);
    }
  }

  return redirectToPdf(book.pdf);
}

export async function handleEbookRequest(request, env) {
  const url = new URL(request.url);

  if (STATS_PATHS.has(url.pathname)) {
    return handleStats(request, env);
  }

  if (url.pathname === "/ebooks" || url.pathname === "/ebooks/") {
    return env.ASSETS.fetch(request);
  }

  const slug = ebookSlug(url.pathname);
  if (!slug) {
    if (url.pathname === "/ebooks" || url.pathname.startsWith("/ebooks/")) {
      return env.ASSETS.fetch(request);
    }
    return null;
  }

  const download = await handleDownload(request, env, slug);
  if (download) return download;
  return env.ASSETS.fetch(request);
}
