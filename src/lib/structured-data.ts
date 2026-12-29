import { OPEN_CITIES } from "./cities"

const workHtml = import.meta.glob("../live/works/*.html", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>

function decode(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
}

function stripTags(value: string): string {
  return decode(value.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim()
}

function workMetaFromHtml(html: string) {
  const titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)
  const muted = [...html.matchAll(/<p class="muted"[^>]*>([\s\S]*?)<\/p>/g)].map((match) => stripTags(match[1]))
  const identity = muted.find((line) => line.includes("·")) || ""
  const [artistRaw, yearRaw] = identity.split("·").map((part) => part.trim())
  const imageMatch = html.match(/id="work-image"[^>]*src="([^"]+)"/)
  const dataWork = html.match(/data-work="([^"]+)"/)
  let parsed: { title?: string; artist?: string; year?: string; summary?: string; imageUrl?: string } = {}
  if (dataWork) {
    try {
      parsed = JSON.parse(decode(dataWork[1]))
    } catch {
      parsed = {}
    }
  }
  return {
    name: parsed.title || (titleMatch ? stripTags(titleMatch[1]) : ""),
    artist: parsed.artist || artistRaw || "",
    year: parsed.year || yearRaw || "",
    image: parsed.imageUrl || imageMatch?.[1] || "",
    description: parsed.summary || "",
  }
}

function workRecord(slug: string) {
  const key = Object.keys(workHtml).find((path) => path.endsWith(`/works/${slug}.html`))
  return key ? workMetaFromHtml(workHtml[key]) : null
}

function cityBySlug(slug: string) {
  return OPEN_CITIES.find((city) => city.slug === slug) || null
}

function pageName(title: string, fallback: string) {
  return title.replace(/\s*[|—-]\s*Culture Explorer.*$/, "").trim() || fallback
}

export function extraStructuredData(options: {
  path: string
  title: string
  description: string
  canonical: string
  image: string
}) {
  const { path, title, description, canonical, image } = options
  const extras: Record<string, unknown>[] = []
  const workMatch = path.match(/^\/works\/([^/]+)$/)
  if (workMatch) {
    const work = workRecord(workMatch[1])
    const artwork: Record<string, unknown> = {
      "@type": "VisualArtwork",
      name: work?.name || pageName(title, workMatch[1]),
      url: canonical,
      image: work?.image || image,
      description: description || work?.description || undefined,
    }
    if (work?.artist) artwork.creator = { "@type": "Person", name: work.artist }
    if (work?.year) artwork.dateCreated = work.year
    extras.push(artwork)
    return extras
  }

  const tourMatch = path.match(/^\/cities\/([^/]+)\/tour$/)
  if (tourMatch) {
    const city = cityBySlug(tourMatch[1])
    extras.push({
      "@type": "WebPage",
      name: pageName(title, `${city?.name || tourMatch[1]} tour`),
      url: canonical,
      description: description || undefined,
      image: image || city?.image,
    })
    extras.push({
      "@type": "TouristTrip",
      name: pageName(title, `${city?.name || tourMatch[1]} cultural itinerary`),
      description: description || city?.blurb,
      url: canonical,
      image: image || city?.image,
      touristType: "Cultural traveler",
      itinerary: city
        ? {
            "@type": "City",
            name: city.name,
            geo: { "@type": "GeoCoordinates", latitude: city.lat, longitude: city.lon },
          }
        : undefined,
    })
    return extras
  }

  const cityMatch = path.match(/^\/cities\/([^/]+)$/)
  if (cityMatch) {
    const city = cityBySlug(cityMatch[1])
    extras.push({
      "@type": "WebPage",
      name: pageName(title, city?.name || cityMatch[1]),
      url: canonical,
      description: description || city?.blurb,
      image: image || city?.image,
    })
    extras.push({
      "@type": "TouristDestination",
      name: city?.name || pageName(title, cityMatch[1]),
      description: description || city?.blurb,
      url: canonical,
      image: image || city?.image,
      geo: city ? { "@type": "GeoCoordinates", latitude: city.lat, longitude: city.lon } : undefined,
    })
    return extras
  }

  if (path === "/museum" || path === "/journeys") {
    extras.push({
      "@type": "CollectionPage",
      name: pageName(title, path === "/museum" ? "Art Gallery" : "City Guides"),
      url: canonical,
      description: description || undefined,
      image,
    })
  }

  if (path === "/about") {
    extras.push({
      "@type": "AboutPage",
      name: pageName(title, "About"),
      url: canonical,
      description: description || undefined,
      image,
    })
  }

  return extras
}
