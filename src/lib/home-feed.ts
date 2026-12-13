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
  { source: "designboom", url: "https://www.designboom.com/feed/" },
  { source: "The Art Newspaper", url: "https://www.theartnewspaper.com/rss.xml" },
  { source: "Smithsonian Magazine", url: "https://www.smithsonianmag.com/rss/arts-culture/" },
]

/** https://www.youtube.com/@cultureexplorerstudios */
const CHANNEL_ID = "UC0wTn5OZv1q4BgoPTQtF1_g"
const CHANNEL_FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`
const CHANNEL_URL = "https://www.youtube.com/@cultureexplorerstudios"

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

function itemsFromFeed(xml: string, source: string): NewsItem[] {
  const out: NewsItem[] = []
  for (const item of blocks(xml, "item").slice(0, 20)) {
    const title = tagText(item, "title")
    const href = tagText(item, "link") || tagText(item, "guid")
    const when = Date.parse(tagText(item, "pubDate"))
    if (!title || !href.startsWith("http") || Number.isNaN(when)) continue
    if (SKIP.test(title)) continue
    out.push({ title, source, href, time: when, date: formatDate(when) })
    if (out.length >= 8) break
  }
  return out
}

export async function loadNews(): Promise<NewsItem[]> {
  const lists = await Promise.all(
    FEEDS.map(async (feed) => {
      const xml = await getText(feed.url)
      if (!xml) return []
      try {
        return itemsFromFeed(xml, feed.source)
      } catch {
        return []
      }
    }),
  )
  const seen = new Set<string>()
  const picked: NewsItem[] = []
  for (const list of lists) {
    const first = list[0]
    if (!first || seen.has(first.href)) continue
    seen.add(first.href)
    picked.push(first)
  }
  for (const item of lists.flat().sort((a, b) => b.time - a.time)) {
    if (picked.length >= 4) break
    if (seen.has(item.href)) continue
    seen.add(item.href)
    picked.push(item)
  }
  return picked.sort((a, b) => b.time - a.time).slice(0, 4)
}

function entryHref(entry: string): string {
  return (
    entry.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i)?.[1] ||
    entry.match(/<link[^>]*href="([^"]+)"/i)?.[1] ||
    ""
  )
}

function skipVideo(title: string, href: string): boolean {
  if (/\bhighlights$/i.test(title.trim())) return true
  if (/\/shorts\//i.test(href)) return true
  return false
}

export async function loadVideo(): Promise<StudioVideo | null> {
  const xml = await getText(CHANNEL_FEED)
  if (!xml) return null
  try {
    const channelName = tagText(xml, "title") || "The Culture Explorer"
    for (const entry of blocks(xml, "entry")) {
      const id = tagText(entry, "yt:videoId")
      const title = tagText(entry, "title")
      const href = entryHref(entry)
      if (!/^[a-zA-Z0-9_-]{11}$/.test(id) || !title) continue
      if (skipVideo(title, href)) continue
      return { id, title, channelName, channelUrl: CHANNEL_URL }
    }
    return null
  } catch {
    return null
  }
}
