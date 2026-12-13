export type NewsItem = {
  title: string
  source: string
  date: string
  href: string
  time: number
}

export type StudioVideo = {
  id: string
  title: string
  channelName: string
  channelUrl: string
}

const FEEDS = [
  { source: "The Art Newspaper", url: "https://www.theartnewspaper.com/rss.xml" },
  { source: "Smithsonian Magazine", url: "https://www.smithsonianmag.com/rss/arts-culture/" },
  { source: "Dezeen", url: "https://www.dezeen.com/feed/" },
  { source: "ArchDaily", url: "https://www.archdaily.com/feed" },
]

/** @cultureexplorerstudios — channel title on YouTube is "The Culture Explorer". */
const CHANNEL_ID = "UC0wTn5OZv1q4BgoPTQtF1_g"
const CHANNEL_FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`

const SKIP =
  /\b(murder(?:ed|s)?|killing|killed|shooting|shot dead|arrested|assault|harassment|rape|crime|criminal|police|sentenced|traffick\w*|terror\w*|election|presidential|parliament|senator|minister|campaign|protest|sanction\w*|invasion|lawsuit|sued|dismissed amid|charity law)\b/i

async function getText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
        "user-agent": "CultureExplorer/1.0 (static homepage build)",
      },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

function decode(raw: string): string {
  let s = raw.trim()
  const cdata = s.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/)
  if (cdata) s = cdata[1]
  s = s.replace(/<[^>]+>/g, " ")
  s = s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => safeChar(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => safeChar(parseInt(n, 16)))
  return s.replace(/\s+/g, " ").trim()
}

function safeChar(code: number): string {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return ""
  try {
    return String.fromCodePoint(code)
  } catch {
    return ""
  }
}

function tagText(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i"))
  return m ? decode(m[1]) : ""
}

function blocks(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "gi")
  return [...xml.matchAll(re)].map((m) => m[1])
}

function formatDate(time: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(time))
}

function newestFromFeed(xml: string, source: string): NewsItem | null {
  for (const item of blocks(xml, "item").slice(0, 12)) {
    const title = tagText(item, "title")
    const href = tagText(item, "link") || tagText(item, "guid")
    const when = Date.parse(tagText(item, "pubDate"))
    if (!title || !href.startsWith("http") || Number.isNaN(when)) continue
    if (SKIP.test(title)) continue
    return { title, source, href, time: when, date: formatDate(when) }
  }
  return null
}

export async function loadNews(): Promise<NewsItem[]> {
  const picked = await Promise.all(
    FEEDS.map(async (feed) => {
      const xml = await getText(feed.url)
      if (!xml) return null
      try {
        return newestFromFeed(xml, feed.source)
      } catch {
        return null
      }
    }),
  )
  return picked
    .filter((item): item is NewsItem => item !== null)
    .sort((a, b) => b.time - a.time)
    .slice(0, 4)
}

export async function loadVideo(): Promise<StudioVideo | null> {
  const xml = await getText(CHANNEL_FEED)
  if (!xml) return null
  try {
    const channelName = tagText(xml, "title") || "The Culture Explorer"
    const channelUrl =
      xml.match(/<link[^>]*rel="alternate"[^>]*href="(https:\/\/www\.youtube\.com\/channel\/[^"]+)"/i)?.[1] ||
      `https://www.youtube.com/channel/${CHANNEL_ID}`
    const entry = blocks(xml, "entry")[0]
    if (!entry) return null
    const id = tagText(entry, "yt:videoId")
    const title = tagText(entry, "title")
    if (!/^[a-zA-Z0-9_-]{11}$/.test(id) || !title) return null
    return { id, title, channelName, channelUrl }
  } catch {
    return null
  }
}
