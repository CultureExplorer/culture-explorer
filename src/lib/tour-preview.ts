export type TourPreviewDay = {
  day: number
  title: string
  focus: string
  stops: string[]
}

export type TourPreview = {
  "3": TourPreviewDay[]
  "5": TourPreviewDay[]
  "7": TourPreviewDay[]
}

function asDays(raw: unknown): TourPreviewDay[] {
  if (!Array.isArray(raw)) return []
  return raw.map((entry, index) => {
    const day = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {}
    const stops = Array.isArray(day.stops)
      ? day.stops
          .map((stop) => {
            if (!stop || typeof stop !== "object") return ""
            return String((stop as Record<string, unknown>).name || "").trim()
          })
          .filter(Boolean)
      : []
    return {
      day: Number(day.day) || index + 1,
      title: String(day.title || "").trim(),
      focus: String(day.focus || "").trim(),
      stops,
    }
  })
}

export function tourPreviewFromTail(tail: string): TourPreview | null {
  const marker = "const tourData = "
  const start = tail.indexOf(marker)
  if (start < 0) return null
  const jsonStart = start + marker.length
  const jsonEnd = tail.indexOf("};", jsonStart)
  if (jsonEnd < 0) return null
  try {
    const parsed = JSON.parse(tail.slice(jsonStart, jsonEnd + 1)) as Record<string, unknown>
    return {
      "3": asDays(parsed["3"]),
      "5": asDays(parsed["5"]),
      "7": asDays(parsed["7"]),
    }
  } catch {
    return null
  }
}
