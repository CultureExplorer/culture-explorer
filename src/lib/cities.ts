export type FlagshipCity = {
  slug: string
  name: string
  kicker: string
  title: string
  blurb: string
  image: string
  focus: string
  lat: number
  lon: number
}

export const OPEN_CITIES: FlagshipCity[] = [
  {
    slug: "rome",
    name: "Rome",
    kicker: "Italy",
    title: "The Eternal City",
    blurb: "Three thousand years stacked on top of each other — where a baroque church rests on a pagan temple.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/5f27401ed2f48153c7947730e94d439160671979-1800x1200.jpg",
    focus: "76% 32%",
    lat: 41.9028,
    lon: 12.4964,
  },
  {
    slug: "florence",
    name: "Florence",
    kicker: "Italy",
    title: "Birthplace of the Renaissance",
    blurb: "Walk fifteen minutes and pass the bronze doors, the dome, and the frescoes that remade European art.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/5c0d6997a4ddc7443333f472997d4f4669cdd97f-1200x884.png",
    focus: "center 40%",
    lat: 43.7696,
    lon: 11.2558,
  },
  {
    slug: "paris",
    name: "Paris",
    kicker: "France",
    title: "The City of Light",
    blurb: "Quiet courtyards, hidden chapels, and the everyday elegance tourists rush past.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/934e2f213beed41600dccaeb0c60e2721f12ea44-1800x1197.jpg",
    focus: "70% 22%",
    lat: 48.8566,
    lon: 2.3522,
  },
  {
    slug: "kyoto",
    name: "Kyoto",
    kicker: "Japan",
    title: "The Heart of Old Japan",
    blurb: "Wooden temples, mossy gardens, and crafts refined over five hundred years.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/31a0274656d1d41d828b1d0133dc8c74586b44d2-1800x1201.jpg",
    focus: "center 36%",
    lat: 35.0116,
    lon: 135.7681,
  },
  {
    slug: "venice",
    name: "Venice",
    kicker: "Italy",
    title: "The City of Water",
    blurb: "A republic that chose water, risk, and ornament.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/5c4be59d7d49078b8c2240578f64c1ca8cc5674f-1800x1200.jpg",
    focus: "64% 30%",
    lat: 45.4408,
    lon: 12.3155,
  },
  {
    slug: "london",
    name: "London",
    kicker: "United Kingdom",
    title: "Tradition and Reinvention",
    blurb: "Where the past still governs the street.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/7f15750e206c4797c76eb5c735274e868189a9c9-1400x977.jpg",
    focus: "72% 8%",
    lat: 51.5074,
    lon: -0.1278,
  },
  {
    slug: "istanbul",
    name: "Istanbul",
    kicker: "Türkiye",
    title: "Where Continents Meet",
    blurb: "Empires, mosques, and a city on two shores.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/0affc3a816dee215339c8b75ab5d36317a594eb9-1600x1067.jpg",
    focus: "center 34%",
    lat: 41.0082,
    lon: 28.9784,
  },
  {
    slug: "new-york-city",
    name: "New York City",
    kicker: "United States",
    title: "Harbor, Grid, and Skyline",
    blurb: "A city built by arrivals and ambition.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/2fb1f0c7e0d0e92bf7f01a4274c6d55a54b0e79b-1400x869.jpg",
    focus: "center center",
    lat: 40.7128,
    lon: -74.006,
  },
  {
    slug: "prague",
    name: "Prague",
    kicker: "Czechia",
    title: "Spires and the Crown of Bohemia",
    blurb: "A Gothic and Baroque capital on the Vltava.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/11411dfe575f4409630763229e54f0cbdadca5f1-2200x1467.jpg",
    focus: "50% 55%",
    lat: 50.0755,
    lon: 14.4378,
  },
  {
    slug: "agra",
    name: "Agra",
    kicker: "India",
    title: "City of the Taj",
    blurb: "Marble, gardens, and Mughal proportion.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/ad7a3ca0287ae4c59b668ba098686449a5fcfca4-1920x1262.png",
    focus: "center 40%",
    lat: 27.1767,
    lon: 78.0081,
  },
  {
    slug: "bangkok",
    name: "Bangkok",
    kicker: "Thailand",
    title: "River Kingdom and Gilded Temples",
    blurb: "A royal river capital of mural painting.",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/a3ca5e65b854c5c19a47a77a25706c9b66c9721d-2200x1138.jpg",
    focus: "92% 50%",
    lat: 13.7563,
    lon: 100.5018,
  },
]

export const FLAGSHIP_CITIES = OPEN_CITIES.filter((city) =>
  ["florence", "rome", "paris", "kyoto"].includes(city.slug),
)
