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
    blurb: "Venus reaches the shore of Cyprus, classical myth recast for Renaissance Florence.",
    prompt: "Begin with Venus’s feet and follow the body upward. Where does her balance appear physically convincing, and where does Botticelli adjust anatomy for visual effect?",
    detail: "Venus covers herself while standing exposed. The borrowed ancient pose turns arrival, modesty, and welcome into one continuous line.",
  },
  {
    id: "botticelli-primavera",
    title: "Primavera",
    artist: "Sandro Botticelli",
    year: "c. 1480",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/fcf54fd9d686ffbeb0ecc074991d71cfe744c46c-1280x841.jpg",
    href: "/work-painting?id=botticelli-primavera",
    focus: "center center",
    blurb: "Nine mythological figures inhabit an orange grove where desire, fertility, restraint, and renewal meet.",
    prompt: "Compare Venus with every figure around her. How do her position, clothing, hands, and expression establish her role?",
    detail: "The quiet figure near the center controls the activity around her. Movement enters sharply at the right and settles into measured dance.",
  },
  {
    id: "calling-matthew",
    title: "The Calling of Saint Matthew",
    artist: "Caravaggio",
    year: "1599–1600",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/5645b250c048fbd788c879cbe542bbddf38d09f3-960x907.png",
    href: "/work-painting?id=calling-matthew",
    focus: "50% 22%",
    blurb: "Christ enters a dim room where men count money and points toward Matthew.",
    prompt: "Follow the beam of light from Christ to the table. Which faces does it catch, and which men remain bent over the coins?",
    detail: "The story depends on a silent exchange: Christ’s extended hand and the answering gesture at the table.",
  },
  {
    id: "fighting-temeraire",
    title: "The Fighting Temeraire",
    artist: "J. M. W. Turner",
    year: "1839",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/8fd7e072a3ac6cf0d57d7d91db77241f612a52f9-1024x742.jpg",
    href: "/works/fighting-temeraire",
    focus: "center center",
    blurb: "Turner’s elegy for the age of sail pairs a ghostly Trafalgar warship with the black steam tug pulling it toward the breaker’s yard.",
    prompt: "Compare the pale, almost weightless brushwork of the three-masted Temeraire with the dense black silhouette and fiery funnel of the steam tug.",
    detail: "Turner places the tug ahead of the great warship, reversing old hierarchies of scale and power.",
  },
  {
    id: "monalisa",
    title: "Mona Lisa",
    artist: "Leonardo da Vinci",
    year: "c. 1503–1519",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/3a406f7c10ae5d94577b2758f37eb277153f676f-960x1431.png",
    href: "/work-painting?id=monalisa",
    focus: "50% 18%",
    blurb: "Lisa Gherardini meets the viewer through sfumato, restraint, and an unsettled landscape.",
    prompt: "Look directly at the mouth, then shift your attention toward the eyes. Does the expression remain the same?",
    detail: "The eye repeatedly returns to the relationship between her eyes and mouth. Soft edges keep the expression from settling.",
  },
  {
    id: "raphael-cartoons",
    title: "The Raphael Cartoons",
    artist: "Raphael",
    year: "1515–1516",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/9be6db890b61ea524695e4c4700a917ae67a0bb1-1400x1114.jpg",
    href: "/works/raphael-cartoons",
    focus: "50% 35%",
    blurb: "Seven monumental Renaissance tapestry designs painted in distemper on paper for Pope Leo X’s Sistine Chapel.",
    prompt: "In The Miraculous Draught of Fishes, contrast the strained backs of the fishermen hauling nets with the calm, seated stillness of Christ.",
    detail: "Clear gesture and grouping make each Gospel scene legible across a vast room without clutter.",
  },
  {
    id: "school-of-athens",
    title: "The School of Athens",
    artist: "Raphael",
    year: "1509–1511",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/68efdefe1a2facc5e9f2f1fd40739e08ba83fcdb-1280x993.jpg",
    href: "/work-painting?id=school-of-athens",
    focus: "50% 35%",
    blurb: "Ancient philosophy assembled inside an ideal architecture for papal Rome.",
    prompt: "Compare Plato’s raised finger with Aristotle’s level hand. How does each gesture turn an abstract philosophy into a bodily argument?",
    detail: "The vanishing point falls between the two central thinkers. Architecture holds disagreement inside a shared intellectual order.",
  },
  {
    id: "sistine-creation",
    title: "The Creation of Adam",
    artist: "Michelangelo Buonarroti",
    year: "c. 1511",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/e46b3fdcd1af24f49da8e7a71683c93e7510092b-1280x581.png",
    href: "/work-painting?id=sistine-creation",
    focus: "center center",
    blurb: "Life crosses a narrow gap between the Creator’s energy and Adam’s waiting hand.",
    prompt: "Compare the two index fingers. What do the bend of Adam’s wrist and the tension in God’s hand tell you before the gap closes?",
    detail: "The small separation between the fingers holds the center of the composition. Power and dependence occupy the same interval.",
  },
  {
    id: "sistine-last-judgment",
    title: "The Last Judgment",
    artist: "Michelangelo",
    year: "1536–1541",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/42c4d03987b9a0276f6a0c81dc315c39fdee4e29-654x728.png",
    href: "/work-painting?id=sistine-last-judgment",
    focus: "50% 22%",
    blurb: "Michelangelo covered the Sistine Chapel’s altar wall with humanity circling the commanding figure of Christ.",
    prompt: "Begin at Christ’s raised hand and follow the direction of the bodies around him. Where does the circular movement begin to divide into ascent and descent?",
    detail: "Christ’s raised hand appears to control the movement of the entire wall.",
  },
  {
    id: "tintoretto-san-rocco",
    title: "Tintoretto’s Cycles at San Rocco",
    artist: "Jacopo Tintoretto",
    year: "1564–c. 1588",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/4d1dfcafd753aae14331477d0d4c54ea3d8e9a88-1280x720.jpg",
    href: "/work-painting?id=tintoretto-san-rocco",
    focus: "center center",
    blurb: "More than sixty canvases turn a confraternity’s rooms into an extended scriptural world.",
    prompt: "How does Tintoretto use areas of light to direct your attention through scenes crowded with figures?",
    detail: "Sacred meaning often emerges through a small gesture or a concentrated area of light.",
  },
  {
    id: "titian-assumption",
    title: "Assumption of the Virgin",
    artist: "Titian",
    year: "1516–1518",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/634a51fac298e0998b6b755116ef9c527a7f74a4-960x1766.png",
    href: "/work-painting?id=titian-assumption",
    focus: "50% 18%",
    blurb: "Color and ascent in the Frari’s great space.",
    prompt: "How is the painting stacked in three zones? Follow the raised arms from the apostles below toward Mary’s red figure.",
    detail: "The eye keeps returning to Mary’s red robe, suspended between the apostles below and God above.",
  },
  {
    id: "water-lilies-orangerie",
    title: "The Water Lilies",
    artist: "Claude Monet",
    year: "1914–1926",
    image: "https://cdn.sanity.io/images/s9zhmx70/production/15e8a38c0e97b6cb7b02bacc6a219f731d7027bb-1280x295.png",
    href: "/work-painting?id=water-lilies-orangerie",
    focus: "center center",
    blurb: "Eight monumental compositions turn two oval rooms into a horizonless field of water and light.",
    prompt: "Follow one dark reflection vertically through a panel. Where does it remain connected, and where does the brushwork interrupt it?",
    detail: "Water, reflection, and sky occupy the same painted surface. The rooms train a patient observer.",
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
