/** Cities whose 3-day tours stay open to every visitor, with no sign-in. */
export const OPEN_THREE_DAY_TOUR_CITIES = ["london", "paris", "rome"] as const

export const TOUR_WORKER_URL = "https://ce-work-guide.misty-wind-15e1.workers.dev"
export const TOUR_SUBSCRIBE_URL = "https://newsletter.thecultureexplorer.com/subscribe"

export type OpenThreeDayTourCity = (typeof OPEN_THREE_DAY_TOUR_CITIES)[number]

export function isOpenThreeDayTourCity(slug: string): boolean {
  return (OPEN_THREE_DAY_TOUR_CITIES as readonly string[]).includes(slug)
}

/** 5-day tours: Paid, Founding, and Comp. 7-day tours: Founding only. */
export const TOUR_TIER_COPY = {
  threeOpen: "The 3-day tour is open to everyone.",
  threeFree: "The 3-day tour is free for Culture Explorer newsletter subscribers.",
  five: "The 5-day itinerary is included with Paid, Founding, and Comp Culture Explorer newsletter subscriptions.",
  seven: "The 7-day itinerary is open to Founding Members only.",
} as const
