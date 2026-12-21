export type DailyMasterpiece = {
  id: string
  title: string
  artist: string
  year: string
  image: string
  href: string
  focus: string
  blurb: string
  prompt: string
  detail: string
}

const PAINTINGS: DailyMasterpiece[] = [
  {
    id: "birth-of-venus",
    title: "The Birth of Venus",
    artist: "Sandro Botticelli",
    year: "c. 1485",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/b89326dce8496b9bbf2e21e1d36115dac4c02265-1280x804.jpg",
    href: "/work-painting?id=birth-of-venus",
    focus: "center center",
    blurb: "Botticelli sets a goddess coming ashore on a scallop shell — wind at her back, a robe waiting, and Florence’s idea of beauty standing in the middle.",
    prompt: "Start at her feet and travel upward. Where does she look steady on the shell, and where does the line of her body feel more like a drawing than a real stance?",
    detail: "She covers herself and stands fully seen at the same time. That old pose turns arrival, shyness, and welcome into one long curve.",
  },
  {
    id: "botticelli-primavera",
    title: "Primavera",
    artist: "Sandro Botticelli",
    year: "c. 1480",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/fcf54fd9d686ffbeb0ecc074991d71cfe744c46c-1280x841.jpg",
    href: "/work-painting?id=botticelli-primavera",
    focus: "center center",
    blurb: "Nine figures share an orange grove: desire rushing in from the right, a quiet woman at the center, and a dance that slows everything down.",
    prompt: "Find Venus. How do her place, her dress, and her hands tell you she is the still point while everyone else moves?",
    detail: "The figure near the center barely moves, and that is the point. The story enters hard on the right and settles into a measured dance.",
  },
  {
    id: "calling-matthew",
    title: "The Calling of Saint Matthew",
    artist: "Caravaggio",
    year: "1599–1600",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/5645b250c048fbd788c879cbe542bbddf38d09f3-960x907.png",
    href: "/work-painting?id=calling-matthew",
    focus: "50% 22%",
    blurb: "Christ steps into a dim counting house and points. The men at the table are still bent over their coins.",
    prompt: "Follow the light from Christ’s hand to the table. Whose face does it catch, and who never looks up from the money?",
    detail: "The whole story is a silent exchange: one hand reaching in, and the answering gesture at the table.",
  },
  {
    id: "fighting-temeraire",
    title: "The Fighting Temeraire",
    artist: "J. M. W. Turner",
    year: "1839",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/8fd7e072a3ac6cf0d57d7d91db77241f612a52f9-1024x742.jpg",
    href: "/works/fighting-temeraire",
    focus: "center center",
    blurb: "Turner sends a pale warship of Trafalgar to the breaker’s yard, towed by a small black steam tug.",
    prompt: "Set the ghostly sails of the Temeraire beside the tug’s black hull and fiery funnel. Which one feels heavier?",
    detail: "The little tug leads, and the great ship follows. Turner quietly reverses who has the power now.",
  },
  {
    id: "monalisa",
    title: "Mona Lisa",
    artist: "Leonardo da Vinci",
    year: "c. 1503–1519",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/3a406f7c10ae5d94577b2758f37eb277153f676f-960x1431.png",
    href: "/work-painting?id=monalisa",
    focus: "50% 18%",
    blurb: "Leonardo’s sitter meets you through a soft haze, a held smile, and a landscape that will not sit still.",
    prompt: "Look at her mouth, then shift to her eyes. Does the expression stay the same?",
    detail: "Your eye keeps traveling between the eyes and the mouth. The soft edges never let the smile settle.",
  },
  {
    id: "raphael-cartoons",
    title: "The Raphael Cartoons",
    artist: "Raphael",
    year: "1515–1516",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/9be6db890b61ea524695e4c4700a917ae67a0bb1-1400x1114.jpg",
    href: "/works/raphael-cartoons",
    focus: "50% 35%",
    blurb: "Seven huge designs Raphael painted for tapestries in the Sistine Chapel — Gospel scenes made to be read across a crowded room.",
    prompt: "In The Miraculous Draught of Fishes, set the fishermen hauling their nets against Christ sitting still in the boat.",
    detail: "A clear gesture and a tight group of bodies let each story stay readable, even from across the chapel.",
  },
  {
    id: "school-of-athens",
    title: "The School of Athens",
    artist: "Raphael",
    year: "1509–1511",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/68efdefe1a2facc5e9f2f1fd40739e08ba83fcdb-1280x993.jpg",
    href: "/work-painting?id=school-of-athens",
    focus: "50% 35%",
    blurb: "Raphael painted the greatest minds of antiquity in one Vatican room — and hid the whole debate of Western philosophy in two hands.",
    prompt: "Look at the two men at the center. Plato points straight to heaven; Aristotle holds his palm level toward the earth. Two gestures, two ways of understanding reality.",
    detail: "Notice where every architectural line in the room converges: right between them. Raphael built the entire hall to hold two rival visions of truth side by side.",
  },
  {
    id: "sistine-creation",
    title: "The Creation of Adam",
    artist: "Michelangelo Buonarroti",
    year: "c. 1511",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/e46b3fdcd1af24f49da8e7a71683c93e7510092b-1280x581.png",
    href: "/work-painting?id=sistine-creation",
    focus: "center center",
    blurb: "Two hands almost meet. On one side, God surges forward. On the other, Adam waits, barely lifting a finger.",
    prompt: "Compare the two index fingers. What do the slack bend of Adam’s wrist and the reach of God’s hand tell you before they touch?",
    detail: "That small gap is the center of the painting. All the power, and all the waiting, live in the space between them.",
  },
  {
    id: "sistine-last-judgment",
    title: "The Last Judgment",
    artist: "Michelangelo",
    year: "1536–1541",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/42c4d03987b9a0276f6a0c81dc315c39fdee4e29-654x728.png",
    href: "/work-painting?id=sistine-last-judgment",
    focus: "50% 22%",
    blurb: "Michelangelo fills the altar wall of the Sistine Chapel with bodies rising and falling around a Christ who lifts one hand.",
    prompt: "Start at that raised hand and follow the bodies. Where does the circle split into people climbing and people being pulled down?",
    detail: "One gesture seems to move the entire wall.",
  },
  {
    id: "tintoretto-san-rocco",
    title: "Tintoretto’s Cycles at San Rocco",
    artist: "Jacopo Tintoretto",
    year: "1564–c. 1588",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/4d1dfcafd753aae14331477d0d4c54ea3d8e9a88-1280x720.jpg",
    href: "/work-painting?id=tintoretto-san-rocco",
    focus: "center center",
    blurb: "More than sixty canvases turn the rooms of a Venetian confraternity into one long biblical story told in light and shadow.",
    prompt: "Find the brightest patch of light in a crowded scene. Who does Tintoretto want you to see first?",
    detail: "The meaning often arrives as a small gesture, or a single pool of light in a dark room.",
  },
  {
    id: "titian-assumption",
    title: "Assumption of the Virgin",
    artist: "Titian",
    year: "1516–1518",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/634a51fac298e0998b6b755116ef9c527a7f74a4-960x1766.png",
    href: "/work-painting?id=titian-assumption",
    focus: "50% 18%",
    blurb: "In the great space of the Frari, Mary rises in red between the apostles below and heaven above.",
    prompt: "The painting is stacked in three bands. Follow the raised arms from the apostles up toward Mary’s red robe.",
    detail: "Your eye keeps returning to that red, hung between the crowd below and God above.",
  },
  {
    id: "water-lilies-orangerie",
    title: "The Water Lilies",
    artist: "Claude Monet",
    year: "1914–1926",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/15e8a38c0e97b6cb7b02bacc6a219f731d7027bb-1280x295.png",
    href: "/work-painting?id=water-lilies-orangerie",
    focus: "center center",
    blurb: "Monet wraps two oval rooms in water, sky, and lilies, until the horizon disappears.",
    prompt: "Follow one dark reflection upward through a panel. Where does it stay whole, and where does the brush break it?",
    detail: "Water, reflection, and sky share the same surface. The rooms ask you to stay and keep looking.",
  },
]

const SCULPTURE_COUNT = 12

function utcDay(now = new Date()): number {
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000)
}

function gcd(a: number, b: number): number {
  while (b) {
    const t = a % b
    a = b
    b = t
  }
  return a
}

export function todaysMasterpiece(now = new Date()): DailyMasterpiece {
  const day = utcDay(now)
  const paintingCount = PAINTINGS.length
  let step = 0
  while (gcd(SCULPTURE_COUNT + step, paintingCount) !== 1) step += 1
  const index = (day + Math.floor(day / SCULPTURE_COUNT) * step) % paintingCount
  return PAINTINGS[index]
}
