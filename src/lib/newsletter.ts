import popularFallback from "../data/popular-essays.json"
import recentFallback from "../data/recent-essays.json"

export type NewsletterPost = {
  title: string
  href: string
  date: string
  image: string
  imageWidth: number
  imageHeight: number
  subtitle: string
  popular: boolean
}

const ARCHIVE = "https://newsletter.thecultureexplorer.com/api/v1/archive"
const FEED = "https://newsletter.thecultureexplorer.com/feed"

type RawPost = {
  title: string
  href: string
  time: number
  image: string
  subtitle: string
}

async function getText(url: string, accept: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        accept,
        "user-agent": "CultureExplorer/1.0 (static homepage build)",
      },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

function formatDate(time: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(time))
}

function imageSize(url: string): { width: number; height: number } {
  const match = decodeURIComponent(url).match(/(\d{2,5})x(\d{2,5})/)
  if (!match) return { width: 1200, height: 750 }
  return { width: Number(match[1]), height: Number(match[2]) }
}

function toCard(post: RawPost, popular: boolean): NewsletterPost {
  const size = imageSize(post.image)
  return {
    title: post.title,
    href: post.href,
    date: formatDate(post.time),
    image: post.image,
    imageWidth: size.width,
    imageHeight: size.height,
    subtitle: post.subtitle,
    popular,
  }
}

function publicPost(post: Record<string, unknown>): RawPost | null {
  const type = String(post.type || "")
  // Podcasts are a separate feed. Paid essays stay: Substack marks the newest
  // public archive post `only_paid` even when it is the publication's latest article.
  if (type === "podcast") return null
  const title = String(post.title || "").trim()
  const href = String(post.canonical_url || "").trim()
  const image = String(post.cover_image || "").trim()
  const when = Date.parse(String(post.post_date || ""))
  if (!title || !href.startsWith("http") || !image.startsWith("http") || Number.isNaN(when)) return null
  return {
    title,
    href,
    time: when,
    image,
    subtitle: String(post.subtitle || "").replace(/\s+/g, " ").trim(),
  }
}

async function archive(sort: "new" | "top", limit = 20): Promise<RawPost[] | null> {
  const text = await getText(`${ARCHIVE}?sort=${sort}&limit=${limit}`, "application/json")
  if (!text) return null
  try {
    const data = JSON.parse(text) as { posts?: Record<string, unknown>[] }
    if (!Array.isArray(data.posts)) return null
    const posts: RawPost[] = []
    for (const post of data.posts) {
      const item = publicPost(post)
      if (item) posts.push(item)
    }
    return posts
  } catch {
    return null
  }
}

function decode(raw: string): string {
  let text = raw.trim()
  const cdata = text.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/)
  if (cdata) text = cdata[1]
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim()
}

function tag(block: string, name: string): string {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"))
  return match ? decode(match[1]) : ""
}

function fromFeed(xml: string): RawPost[] {
  const posts: RawPost[] = []
  for (const item of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const block = item[1]
    const title = tag(block, "title")
    const href = tag(block, "link")
    const when = Date.parse(tag(block, "pubDate"))
    const image = block.match(/<enclosure[^>]*\burl="([^"]+)"/i)?.[1] || ""
    if (!title || !href.startsWith("http") || !image.startsWith("http") || Number.isNaN(when)) continue
    posts.push({ title, href, time: when, image: decode(image), subtitle: "" })
  }
  return posts.sort((a, b) => b.time - a.time)
}

function samePost(a: RawPost, b: RawPost): boolean {
  return a.href === b.href
}

export async function loadNewsletter(): Promise<NewsletterPost[]> {
  const [newest, top] = await Promise.all([archive("new"), archive("top")])
  let recent = newest
  if (!recent) {
    const xml = await getText(FEED, "application/rss+xml, application/xml, text/xml")
    recent = xml ? fromFeed(xml) : null
  }
  // The RSS feed has no popularity ranking, so the two most-read cards come only from sort=top.
  const popular = top
  if (!recent || !popular) return []

  const chosen: RawPost[] = []
  const byDate = [...recent].sort((a, b) => b.time - a.time)
  for (const post of byDate) {
    if (chosen.length >= 3) break
    if (chosen.some((item) => samePost(item, post))) continue
    chosen.push(post)
  }
  const popularPicks: RawPost[] = []
  for (const post of popular) {
    if (popularPicks.length >= 2) break
    if (chosen.some((item) => samePost(item, post))) continue
    if (popularPicks.some((item) => samePost(item, post))) continue
    popularPicks.push(post)
  }
  if (chosen.length < 3 || popularPicks.length < 2) return []
  return [...chosen.map((post) => toCard(post, false)), ...popularPicks.map((post) => toCard(post, true))]
}

function fromSaved(
  posts: { title: string; href: string; date: string; image: string; subtitle: string }[],
  popular: boolean,
): NewsletterPost[] {
  return posts.map((post) =>
    toCard(
      {
        title: post.title,
        href: post.href,
        time: Date.parse(post.date) || Date.now(),
        image: post.image,
        subtitle: post.subtitle,
      },
      popular,
    ),
  )
}

export async function loadPopularEssays(limit = 10): Promise<NewsletterPost[]> {
  const top = await archive("top", limit)
  if (top && top.length >= 2) return top.slice(0, limit).map((post) => toCard(post, true))
  return fromSaved(popularFallback, true).slice(0, limit)
}

export async function loadRecentEssays(limit = 10): Promise<NewsletterPost[]> {
  const newest = await archive("new", limit)
  let recent = newest
  if (!recent?.length) {
    const xml = await getText(FEED, "application/rss+xml, application/xml, text/xml")
    recent = xml ? fromFeed(xml) : null
  }
  if (recent?.length) {
    return [...recent]
      .sort((a, b) => b.time - a.time)
      .slice(0, limit)
      .map((post) => toCard(post, false))
  }
  return fromSaved(recentFallback, false).slice(0, limit)
}
