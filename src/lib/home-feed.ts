export type NewsItem = {
  title: string
  source: string
  date: string
  href: string
  time: number
  image: string
  imageWidth: number
  imageHeight: number
}

export type StudioVideo = {
  id: string
  title: string
  channelName: string
  channelUrl: string
  date: string
  thumb: string
  thumbWidth: number
  thumbHeight: number
  summary: string
}

const FEEDS = [
  { source: "The Art Newspaper", url: "https://www.theartnewspaper.com/rss.xml" },
  { source: "Smithsonian Magazine", url: "https://www.smithsonianmag.com/rss/arts-culture/" },
  { source: "Smithsonian Magazine", url: "https://www.smithsonianmag.com/rss/smart-news/" },
  { source: "designboom", url: "https://www.designboom.com/feed/" },
  { source: "Archaeology Magazine", url: "https://www.archaeology.org/feed/" },
]

const CHANNEL_ID = "UC0wTn5OZv1q4BgoPTQtF1_g"
const CHANNEL_FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`
const CHANNEL_URL = "https://www.youtube.com/@cultureexplorerstudios"
const MIN_IMAGE_WIDTH = 800
const MAX_AGE_MS = 21 * 24 * 60 * 60 * 1000
const ARCHIVE_AGE_MS = 180 * 24 * 60 * 60 * 1000
const MAX_PER_SOURCE = 3
const HOMEPAGE_NEWS_LIMIT = 5

const ALLOW =
  /\b(heritage|archaeolog\w*|ancient|antiquit\w*|civilization|civilisation|old masters?|classical|renaissance|baroque|medieval|byzantine|restor\w*|conserv\w*|sacred|cathedral|basilica|chapel|monastery|temple|mosque|excavation|artifacts?|artefacts?|fresco|mosaic|pharaohs?|egypt\w*|romans?|greek|ottoman|rubens|tombs?|ruins|reopen\w*|printing presses?|national gallery|hagia|parthenon)\b/i

const DENY =
  /\b(contemporary|conceptual|auction|biennial|biennale|art fair|nft|election|presidential|harassment|murder(?:ed|s)?|killing|killed|shooting|crime|criminal|police|traffick\w*|terror\w*|protest|sanction\w*|invasion|lawsuit|collectors['’] week|art market|art prize|charity law|human rights|palestine|under fire)\b|^\s*comment\s*\|/i

const STOP = new Set(
  "with from that this after their into over under about first world which while where when have been were was were into the and for its are not but".split(" "),
)

async function getText(url: string, accept = "application/rss+xml, application/xml, text/xml, text/html, */*"): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        accept,
        "user-agent":
          "Mozilla/5.0 (compatible; CultureExplorer/1.0; +https://thecultureexplorer.com) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(10000),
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

function servedSize(url: string): { width: number; height: number } | null {
  const decoded = url.replace(/&amp;/g, "&")
  const fit = decoded.match(/fit-in\/(\d+)x(\d+)/i)
  if (fit) {
    const width = Number(fit[1])
    const height = Number(fit[2]) > 0 ? Number(fit[2]) : Math.round(width * 9 / 16)
    return { width, height }
  }
  const w = decoded.match(/[?&]w=(\d+)/i)
  const h = decoded.match(/[?&]h=(\d+)/i)
  if (w) {
    const width = Number(w[1])
    return { width, height: h ? Number(h[1]) : Math.round(width * 2 / 3) }
  }
  const wh = decoded.match(/(\d{3,5})x(\d{3,5})/)
  if (wh) return { width: Number(wh[1]), height: Number(wh[2]) }
  return null
}

function feedImages(item: string): string[] {
  const urls: string[] = []
  for (const match of item.matchAll(/(?:media:content|media:thumbnail|enclosure)[^>]*\burl="([^"]+)"/gi)) {
    urls.push(decode(match[1]))
  }
  return urls
}

function imageChoices(urls: string[]): { url: string; width: number; height: number }[] {
  const choices: { url: string; width: number; height: number }[] = []
  for (const url of urls) {
    const size = servedSize(url)
    if (size && size.width >= MIN_IMAGE_WIDTH) choices.push({ url, ...size })
    const parts = url.split(/\/(?=https?:\/\/)/)
    if (parts.length > 1) {
      const original = parts[parts.length - 1]
      const focal = url.match(/focal\((\d+)x(\d+)/i)
      const width = focal ? Number(focal[1]) : 1600
      const height = focal ? Number(focal[2]) : Math.round(width * 2 / 3)
      if (width >= MIN_IMAGE_WIDTH) choices.push({ url: original, width, height })
    }
  }
  return choices.sort((a, b) => b.width - a.width)
}

function pageImages(html: string): string[] {
  const urls: string[] = []
  for (const pattern of [
    /property="og:image"\s+content="([^"]+)"/gi,
    /content="([^"]+)"\s+property="og:image"/gi,
    /name="twitter:image"\s+content="([^"]+)"/gi,
    /content="([^"]+)"\s+name="twitter:image"/gi,
  ]) {
    for (const match of html.matchAll(pattern)) urls.push(decode(match[1]))
  }
  return urls
}

function onTheme(text: string): boolean {
  return ALLOW.test(text) && !DENY.test(text)
}

function tokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length >= 4 && !STOP.has(word)),
  )
}

function sameStory(a: string, b: string): boolean {
  const left = tokens(a)
  let shared = 0
  for (const word of tokens(b)) {
    if (left.has(word)) shared += 1
  }
  return shared >= 2
}

async function chooseImage(itemXml: string, href: string): Promise<{ url: string; width: number; height: number } | null> {
  const fromFeed = imageChoices(feedImages(itemXml))
  if (fromFeed[0]) return fromFeed[0]
  const html = await getText(href, "text/html")
  const fromPage = imageChoices(html ? pageImages(html) : [])
  return fromPage[0] || null
}

type Candidate = Omit<NewsItem, "image" | "imageWidth" | "imageHeight"> & { xml: string }

function readItems(xml: string, source: string, now: number, maxAgeMs = MAX_AGE_MS): Candidate[] {
  const out: Candidate[] = []
  for (const item of blocks(xml, "item")) {
    const title = tagText(item, "title")
    const href = tagText(item, "link") || tagText(item, "guid")
    const when = Date.parse(tagText(item, "pubDate"))
    if (!title || !href.startsWith("http") || Number.isNaN(when)) continue
    if (now - when > maxAgeMs || when > now + 48 * 60 * 60 * 1000) continue
    const categories = [...item.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map((m) => decode(m[1])).join(" ")
    const blob = `${title} ${tagText(item, "description")} ${categories}`
    if (!onTheme(blob)) continue
    out.push({ title, source, href, time: when, date: formatDate(when), xml: item })
  }
  return out
}

type NewsLoadOptions = {
  limit?: number
  maxAgeMs?: number
  maxPerSource?: number
  imagesOnly?: boolean
}

async function collectNews(options: NewsLoadOptions = {}): Promise<NewsItem[]> {
  const limit = options.limit ?? HOMEPAGE_NEWS_LIMIT
  const maxAgeMs = options.maxAgeMs ?? MAX_AGE_MS
  const maxPerSource = options.maxPerSource ?? MAX_PER_SOURCE
  const imagesOnly = options.imagesOnly ?? false
  const now = Date.now()
  const lists = await Promise.all(
    FEEDS.map(async (feed) => {
      const xml = await getText(feed.url)
      if (!xml) return []
      try {
        return readItems(xml, feed.source, now, maxAgeMs)
      } catch {
        return []
      }
    }),
  )
  const ranked = lists.flat().sort((a, b) => b.time - a.time)
  const picked: NewsItem[] = []
  const counts = new Map<string, number>()
  const withImage: NewsItem[] = []
  const withoutImage: Candidate[] = []

  for (const item of ranked) {
    let image: { url: string; width: number; height: number } | null = null
    try {
      image = await chooseImage(item.xml, item.href)
    } catch {
      image = null
    }
    if (image) {
      withImage.push({
        title: item.title,
        source: item.source,
        date: item.date,
        href: item.href,
        time: item.time,
        image: image.url,
        imageWidth: image.width,
        imageHeight: image.height,
      })
    } else {
      withoutImage.push(item)
    }
  }

  const take = (item: { title: string; source: string }) => {
    if ((counts.get(item.source) || 0) >= maxPerSource) return false
    if (picked.some((chosen) => sameStory(chosen.title, item.title))) return false
    return true
  }

  for (const item of withImage) {
    if (picked.length >= limit) break
    if (!take(item)) continue
    counts.set(item.source, (counts.get(item.source) || 0) + 1)
    picked.push(item)
  }

  if (!imagesOnly && picked.length < limit) {
    for (const item of withoutImage) {
      if (picked.length >= limit) break
      if (!take(item)) continue
      counts.set(item.source, (counts.get(item.source) || 0) + 1)
      picked.push({
        title: item.title,
        source: item.source,
        date: item.date,
        href: item.href,
        time: item.time,
        image: "",
        imageWidth: 0,
        imageHeight: 0,
      })
    }
  }

  return picked
}

export async function loadNews(): Promise<NewsItem[]> {
  const imaged = await collectNews({ limit: HOMEPAGE_NEWS_LIMIT, imagesOnly: true })
  if (imaged.length >= 3) return imaged
  return collectNews({ limit: HOMEPAGE_NEWS_LIMIT })
}

function newsKey(item: Pick<NewsItem, "href">): string {
  return item.href.replace(/\/$/, "").toLowerCase()
}

function mergeNews(lists: NewsItem[][]): NewsItem[] {
  const seen = new Set<string>()
  const merged: NewsItem[] = []
  for (const item of lists.flat().sort((a, b) => b.time - a.time)) {
    const key = newsKey(item)
    if (!item.href || seen.has(key)) continue
    seen.add(key)
    merged.push(item)
  }
  return merged
}

export async function loadNewsArchive(): Promise<{ current: NewsItem[]; previous: NewsItem[]; all: NewsItem[] }> {
  const stored = await readStoredArchive()
  let live: NewsItem[] = []
  try {
    live = await collectNews({
      limit: 36,
      maxAgeMs: ARCHIVE_AGE_MS,
      maxPerSource: 12,
      imagesOnly: true,
    })
  } catch {
    live = []
  }
  const all = mergeNews([live, stored]).filter((item) => item.image)
  await persistArchive(all)
  const current = (await loadNews()).filter((item) => item.image)
  const currentKeys = new Set(current.map(newsKey))
  const previous = all.filter((item) => !currentKeys.has(newsKey(item)))
  return { current, previous, all }
}

async function persistArchive(items: NewsItem[]) {
  try {
    const { writeFile } = await import("node:fs/promises")
    const { join } = await import("node:path")
    const path = join(process.cwd(), "src/data/news-archive.json")
    await writeFile(path, `${JSON.stringify(items, null, 2)}\n`)
  } catch {
    /* Keep the in-memory archive if the snapshot cannot be written. */
  }
}

async function readStoredArchive(): Promise<NewsItem[]> {
  try {
    const archive = await import("../data/news-archive.json")
    const items = (archive.default || archive) as NewsItem[]
    return Array.isArray(items) ? items.filter((item) => item?.href && item?.title) : []
  } catch {
    return []
  }
}

function entryHref(entry: string): string {
  return (
    entry.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i)?.[1] ||
    entry.match(/<link[^>]*href="([^"]+)"/i)?.[1] ||
    ""
  )
}

function videoBlurb(entry: string): string {
  const match = entry.match(/<media:description>([\s\S]*?)<\/media:description>/i)
  if (!match) return ""
  const raw = match[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim()
  const first = raw.split(/\n\s*\n/)[0] || raw
  return decode(first)
}

function polishTitle(title: string): string {
  return title
    .trim()
    .replace(
      /Why Rumi['’]s Death is Celebrated as a Wedding\??/i,
      "Why Rumi’s Death Is Celebrated as a Wedding",
    )
}

function skipVideo(title: string, href: string): boolean {
  if (/\bhighlights$/i.test(title.trim())) return true
  if (/\/shorts\//i.test(href)) return true
  return false
}

async function videoThumb(id: string): Promise<{ url: string; width: number; height: number }> {
  const max = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`
  try {
    const res = await fetch(max, { method: "HEAD", signal: AbortSignal.timeout(8000) })
    if (res.ok) return { url: max, width: 1280, height: 720 }
  } catch {
    /* use the smaller poster */
  }
  return { url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, width: 480, height: 360 }
}

export async function loadVideo(): Promise<StudioVideo | null> {
  const xml = await getText(CHANNEL_FEED)
  if (!xml) return null
  try {
    const channelName = tagText(xml, "title") || "The Culture Explorer"
    for (const entry of blocks(xml, "entry")) {
      const id = tagText(entry, "yt:videoId")
      const title = polishTitle(tagText(entry, "title"))
      const href = entryHref(entry)
      const when = Date.parse(tagText(entry, "published"))
      if (!/^[a-zA-Z0-9_-]{11}$/.test(id) || !title) continue
      if (skipVideo(title, href)) continue
      const thumb = await videoThumb(id)
      return {
        id,
        title,
        channelName,
        channelUrl: CHANNEL_URL,
        date: Number.isNaN(when) ? "" : formatDate(when),
        thumb: thumb.url,
        thumbWidth: thumb.width,
        thumbHeight: thumb.height,
        summary: videoBlurb(entry),
      }
    }
    return null
  } catch {
    return null
  }
}
