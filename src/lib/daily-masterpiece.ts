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
  {
    "id": "washington-crossing-the-delaware",
    "title": "Washington Crossing the Delaware",
    "artist": "Emanuel Leutze",
    "year": "1851",
    "image": "https://cdn.sanity.io/images/s9zhmx70/production/1779713eadbf6d96f1bf5f0b156ddd58396c88a1-1600x937.jpg",
    "href": "/work-painting?id=washington-crossing-the-delaware",
    "focus": "50% 28%",
    "blurb": "Leutze’s twenty-one-foot canvas turns a freezing Christmas night river crossing into a visual argument for democratic resolve.",
    "prompt": "Trace the diagonal line formed by the flagstaff, George Washington’s upright profile, and the oarsmen pushing jagged slabs of ice away from the bow.",
    "detail": "Look at the clothing and faces inside the boat—a Scottish bonnet, an African American rower near the front, a western rifleman, and a wounded soldier—gathered into one crew."
  },
  {
    "id": "skating-minister",
    "title": "The Skating Minister",
    "artist": "Henry Raeburn",
    "year": "c. 1790s",
    "image": "https://cdn.sanity.io/images/s9zhmx70/production/d045fb16dbcf7764fff9d1465b41a5378fb11d3e-1983x2400.jpg",
    "href": "/work-painting?id=skating-minister",
    "focus": "50% 16%",
    "blurb": "Henry Raeburn's portrait of the Reverend Robert Walker skating on Duddingston Loch, one of the best-loved paintings in Scotland.",
    "prompt": "Look at the skater's pose: arms folded, body leaning, one skate cutting forward.",
    "detail": "Notice how little is painted around him. The loch and the hills are pale bands, so the dark figure stands out."
  },
  {
    "id": "anastasis-fresco-chora",
    "title": "The Anastasis Fresco at Chora",
    "artist": "Anonymous Palaiologan Master",
    "year": "c. 1315–1321",
    "image": "https://cdn.sanity.io/images/s9zhmx70/production/a37e8bc0817d4e30039e723e9c4e631913765895-3840x2560.jpg",
    "href": "/work-painting?id=anastasis-fresco-chora",
    "focus": "50% 32%",
    "blurb": "In the funerary apse of Chora, a radiant Christ strides across the shattered gates of Hades, pulling Adam and Eve bodily from their tombs.",
    "prompt": "Look at Christ’s posture: his body twists in full stride while his hands grip Adam and Eve firmly by the wrists rather than waiting passively for them to rise.",
    "detail": "Inspect the dark abyss beneath Christ’s feet, scattered with broken locks, keys, hinges, and the bound figure of Satan pinned under the crossed doors of Hades."
  },
  {
    "id": "coit-tower-murals",
    "title": "The Coit Tower Murals",
    "artist": "Victor Arnautoff, Maxine Albro, Lucien Labaudt, and other artists of the Public Works of Art Project",
    "year": "1934",
    "image": "https://cdn.sanity.io/images/s9zhmx70/production/c6d0625feb98d47c113974556ee46c8dcfea42d6-2400x821.jpg",
    "href": "/work-painting?id=coit-tower-murals",
    "focus": "center center",
    "blurb": "Murals painted inside Coit Tower in 1934, showing the work, streets, and daily life of California during the Depression.",
    "prompt": "Start with Victor Arnautoff’s City Life, and pick out the newsstand, the street, and the people reading the headlines of the 1930s.",
    "detail": "Look for signs of the Depression in the murals, such as workers, newspapers, and crowds."
  },
  {
    "id": "sargent-daughters-of-edward-darley-boit",
    "title": "The Daughters of Edward Darley Boit",
    "artist": "John Singer Sargent",
    "year": "1882",
    "image": "https://cdn.sanity.io/images/s9zhmx70/production/ce324232cf8a4bb36fbf4b265e6a2e58c16d2923-2020x2026.jpg",
    "href": "/work-painting?id=sargent-daughters-of-edward-darley-boit",
    "focus": "50% 38%",
    "blurb": "Four sisters stand apart in a dim Paris apartment, beside two tall blue-and-white vases, in one of Sargent’s most memorable paintings of childhood.",
    "prompt": "Find each of the four girls. The youngest sits on the floor in front, one stands at the left in a red dress, and the two older sisters stand together in the shadow at the back.",
    "detail": "Compare the two huge blue-and-white Japanese vases with the girls beside them, and notice how much taller the vases are than the children."
  },
  {
    "id": "arnolfini-portrait",
    "title": "The Arnolfini Portrait",
    "artist": "Jan van Eyck",
    "year": "1434",
    "image": "https://cdn.sanity.io/images/s9zhmx70/production/cf534ba76df8fab03c234add0dd0f3caf662fa86-3840x5253.jpg",
    "href": "/work-painting?id=arnolfini-portrait",
    "focus": "50% 28%",
    "blurb": "A couple hold hands in a small bedroom, and a round mirror on the back wall shows two more people standing in the doorway.",
    "prompt": "Look at the joined hands first. How do the man’s raised right hand and the woman’s gathered green dress set the mood of the room?",
    "detail": "Find the round mirror on the back wall. What can you see in it, and how does it change the feeling that you are standing in the doorway?"
  },
  {
    "id": "liberty-leading-the-people",
    "title": "Liberty Leading the People",
    "artist": "Eugène Delacroix",
    "year": "1830",
    "image": "https://cdn.sanity.io/images/s9zhmx70/production/d9aa92e00c4a91b8cf6cfc30330b6151cd2c9ede-3840x3072.jpg",
    "href": "/work-painting?id=liberty-leading-the-people",
    "focus": "48% 28%",
    "blurb": "A barefoot woman with the French flag climbs a barricade of fallen bodies and turns back to urge the crowd on. Photo by Shonagon.",
    "prompt": "Start with the woman at the top of the barricade. Where is she looking, and what is she holding in each hand?",
    "detail": "Follow the bodies under her feet. How do they make the climb look steep and dangerous?"
  },
  {
    "id": "judith-beheading-holofernes-caravaggio",
    "title": "Judith Beheading Holofernes",
    "artist": "Caravaggio",
    "year": "c. 1598–1599",
    "image": "https://cdn.sanity.io/images/s9zhmx70/production/5c0a2673f981ef8ab8bb7b3503e789c611927d09-3840x2849.jpg",
    "href": "/work-painting?id=judith-beheading-holofernes-caravaggio",
    "focus": "50% 32%",
    "blurb": "A young woman grips a general’s hair and cuts his throat, while her old maid holds out a cloth to catch the head.",
    "prompt": "Look at Judith’s face and arms. Does she look calm, strained, or surprised by what her hands are doing?",
    "detail": "Compare Judith with the older woman beside her. Who leans in, and who seems to be directing the act?"
  },
  {
    "id": "judith-slaying-holofernes-gentileschi",
    "title": "Judith Slaying Holofernes",
    "artist": "Artemisia Gentileschi",
    "year": "c. 1620",
    "image": "https://cdn.sanity.io/images/s9zhmx70/production/61525577d8aecf65e06f33bc2cfcc0e5c4eef811-2670x3296.jpg",
    "href": "/work-painting?id=judith-slaying-holofernes-gentileschi",
    "focus": "50% 28%",
    "blurb": "Two women pin a sleeping general to the bed and finish the work together, sleeves rolled up.",
    "prompt": "Look at the two women’s arms. How do their grips and rolled sleeves show the effort of holding him down?",
    "detail": "Compare Judith’s face with the maid’s. Who looks at the task, and who looks out toward the door?"
  },
  {
    "id": "feast-in-the-house-of-levi",
    "title": "The Feast in the House of Levi",
    "artist": "Paolo Veronese",
    "year": "1573",
    "image": "https://cdn.sanity.io/images/s9zhmx70/production/befc366874f28b54ad27f6bc8f36c1d5b9a991d8-3840x1610.jpg",
    "href": "/work-painting?id=feast-in-the-house-of-levi",
    "focus": "center 42%",
    "blurb": "A huge banquet fills a palace of columns and arches, with servants, dogs, jesters, and soldiers mixed in among the guests.",
    "prompt": "Find Christ at the center of the long table. How do the columns and the bright opening behind him set him apart from the crowd?",
    "detail": "Walk your eye along the table. Which guests are eating, talking, or turning away from the meal?"
  }
]

const SCULPTURE_COUNT = 22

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
