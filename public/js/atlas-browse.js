(function () {
  var grid = document.getElementById("gallery-grid");
  if (!grid) return;

  var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
  var kind = "all";
  var city = "all";
  var query = "";
  var sort = "curated";
  var total = cards.length;
  var YEARS = {
    "apollo-daphne": 1622,
    "titian-assumption": 1516,
    "baldacchino-st-peters": 1624,
    "ca-doro": 1428,
    "david-michelangelo": 1501,
    "brunelleschi-dome": 1420,
    "ecstasy-teresa": 1647,
    "ghiberti-gates": 1425,
    "katsura-imperial-villa": 1620,
    "kinkakuji": 1397,
    "kiyomizu-dera": 1633,
    "laocoon": -40,
    "monalisa": 1503,
    "st-marks-mosaics": 1080,
    "moses-michelangelo": 1513,
    "pieta-michelangelo": 1498,
    "botticelli-primavera": 1480,
    "ryoanji": 1490,
    "santa-maria-della-salute": 1631,
    "the-abduction-of-proserpina": 1621,
    "alexander-sarcophagus": -320,
    "anastasis-fresco-chora": 1315,
    "birth-of-venus": 1485,
    "calling-matthew": 1599,
    "grand-central-celestial-ceiling": 1913,
    "colosseum": 70,
    "sistine-creation": 1511,
    "dome-of-hagia-sophia": 532,
    "st-pauls-dome": 1675,
    "fighting-temeraire": 1839,
    "iznik-tiles-rustem-pasha": 1561,
    "lady-unicorn": 1500,
    "henry-vii-chapel": 1503,
    "sistine-last-judgment": 1536,
    "pantheon-rome": 118,
    "parthenon-sculptures": -447,
    "raphael-cartoons": 1515,
    "rose-main-reading-room": 1911,
    "school-of-athens": 1509,
    "guggenheim-rotunda": 1959,
    "suleymaniye-mosque-dome": 1550,
    "unicorn-defends-himself": 1495,
    "water-lilies-orangerie": 1914,
    "sanju-thousand": 1254,
    "tintoretto-san-rocco": 1564,
    "venus-milo": -150,
    "washington-crossing-the-delaware": 1851,
    "winged-victory": -190,
    "emerald-buddha": 1434,
    "reclining-buddha-wat-pho": 1832,
    "phra-prang-wat-arun": 1824,
    "loha-prasat": 1846,
    "golden-buddha-wat-traimit": 1300,
    "st-vitus-cathedral": 1344,
    "charles-bridge": 1357,
    "prague-astronomical-clock": 1410,
    "strahov-library": 1671,
    "st-nicholas-mala-strana": 1704,
    "edinburgh-castle": 1120,
    "scott-monument": 1840,
    "thistle-chapel": 1911,
    "skating-minister": 1790,
    "rosslyn-chapel": 1446,
    "dome-of-the-rock": 691,
    "church-of-the-holy-sepulchre": 326,
    "western-wall": -20,
    "dead-sea-scrolls": -220,
    "damascus-gate": 1537,
    "trinity-church-copley-square": 1872,
    "boston-public-library-bates-hall": 1888,
    "gardner-museum-courtyard": 1896,
    "sargent-daughters-of-edward-darley-boit": 1882,
    "old-north-church": 1723,
    "golden-gate-bridge": 1933,
    "palace-of-fine-arts": 1915,
    "city-hall-dome": 1915,
    "coit-tower-murals": 1934,
    "legion-of-honor": 1924,
    "arnolfini-portrait": 1434,
    "liberty-leading-the-people": 1830,
    "judith-beheading-holofernes-caravaggio": 1599,
    "judith-slaying-holofernes-gentileschi": 1620,
    "feast-in-the-house-of-levi": 1573,
    "seated-scribe": -2500,
    "the-kiss-rodin": 1882,
    "winged-lion-nimrud": -870,
    "amitabha-buddha-hancui": 550,
    "dying-gaul": 150,
    "medusa-bernini": 1644,
    "christ-and-saint-thomas-verrocchio": 1467,
    "drunkenness-of-noah": 1340,
    "appeal-to-the-great-spirit": 1909,
    "self-portrait-coysevox": 1702
  };

  cards.forEach(function (card, index) {
    var place = card.querySelector(".place");
    var cityName = ((place && place.textContent) || "").trim();
    if (cityName) card.setAttribute("data-city", cityName);
    var title = ((card.querySelector("h3") && card.querySelector("h3").textContent) || "").trim();
    var artistEl = card.querySelector(".body > p.muted:not(.place)");
    var artist = ((artistEl && artistEl.textContent) || "").trim();
    var slug = (card.getAttribute("href") || "").split("/").pop();
    card.setAttribute("data-title", title);
    card.setAttribute("data-artist", artist);
    card.setAttribute("data-order", String(index));
    card.setAttribute("data-year", String(YEARS[slug] != null ? YEARS[slug] : 0));
    var story = card.querySelector(".story");
    if (story) story.classList.add("is-clamped");
    var img = card.querySelector("img");
    if (img && !(img.getAttribute("style") || "").includes("object-position")) {
      var kindName = card.getAttribute("data-kind") || "";
      img.style.objectPosition = kindName === "architecture" ? "50% 42%" : "50% 18%";
    }
  });

  var cities = [];
  cards.forEach(function (card) {
    var name = card.getAttribute("data-city");
    if (name && cities.indexOf(name) === -1) cities.push(name);
  });
  cities.sort();

  var filters = document.querySelector(".gallery-filters");
  if (!filters) return;

  if (!document.querySelector(".gallery-heading")) {
    var heading = document.createElement("h2");
    heading.className = "gallery-heading";
    heading.textContent = "Works in the collection";
    filters.insertAdjacentElement("beforebegin", heading);
  }

  var kindCounts = { all: cards.length, sculpture: 0, painting: 0, architecture: 0, artifact: 0 };
  cards.forEach(function (card) {
    var name = card.getAttribute("data-kind") || "";
    if (kindCounts[name] != null) kindCounts[name] += 1;
  });
  document.querySelectorAll("[data-filter]").forEach(function (btn) {
    var key = btn.getAttribute("data-filter") || "all";
    var label = (btn.textContent || "").replace(/\s*\(\d+\)\s*$/, "").trim();
    btn.textContent = label + " (" + (kindCounts[key] || 0) + ")";
  });

  var tools = document.createElement("div");
  tools.className = "gallery-tools";
  tools.innerHTML =
    '<label class="gallery-search"><span>Search the gallery</span>' +
    '<input id="gallery-query" type="search" placeholder="Artist, title, city, or medium" autocomplete="off"></label>' +
    '<label class="gallery-city"><span>City</span><select id="gallery-city"><option value="all">All cities</option>' +
    cities.map(function (name) { return '<option value="' + name.replace(/"/g, "&quot;") + '">' + name + "</option>"; }).join("") +
    "</select></label>" +
    '<label class="gallery-sort"><span>Sort</span><select id="gallery-sort">' +
    '<option value="curated">Curated order</option>' +
    '<option value="oldest">Earliest to Latest</option>' +
    '<option value="newest">Latest to Earliest</option>' +
    '<option value="artist">Artist A–Z</option>' +
    '<option value="title">Title A–Z</option>' +
    "</select></label>" +
    '<div class="gallery-tools-foot">' +
    '<p class="gallery-count muted" id="gallery-count"></p>' +
    '<button class="btn gallery-clear" type="button" id="gallery-clear" hidden>Clear filters</button>' +
    "</div>";
  filters.insertAdjacentElement("afterend", tools);

  var empty = document.createElement("p");
  empty.className = "gallery-empty muted";
  empty.hidden = true;
  empty.textContent = "No works match that search. Try another city, medium, or word.";
  grid.insertAdjacentElement("afterend", empty);

  function textOf(card) {
    return (card.textContent || "").toLowerCase();
  }

  function titleOf(card) {
    return (card.getAttribute("data-title") || "").toLowerCase();
  }

  function artistOf(card) {
    return (card.getAttribute("data-artist") || "").toLowerCase();
  }

  function yearOf(card) {
    return Number(card.getAttribute("data-year") || 0);
  }

  function orderOf(card) {
    return Number(card.getAttribute("data-order") || 0);
  }

  function filtersActive() {
    return kind !== "all" || city !== "all" || !!query || sort !== "curated";
  }

  function sortCards() {
    var next = cards.slice();
    next.sort(function (a, b) {
      if (sort === "oldest") return yearOf(a) - yearOf(b) || titleOf(a).localeCompare(titleOf(b));
      if (sort === "newest") return yearOf(b) - yearOf(a) || titleOf(a).localeCompare(titleOf(b));
      if (sort === "artist") return artistOf(a).localeCompare(artistOf(b)) || titleOf(a).localeCompare(titleOf(b));
      if (sort === "title") return titleOf(a).localeCompare(titleOf(b));
      return orderOf(a) - orderOf(b);
    });
    next.forEach(function (card) { grid.appendChild(card); });
  }

  function apply() {
    sortCards();
    var shown = 0;
    cards.forEach(function (card) {
      var kindOk = kind === "all" || card.getAttribute("data-kind") === kind;
      var cityOk = city === "all" || card.getAttribute("data-city") === city;
      var queryOk = !query || textOf(card).indexOf(query) !== -1;
      var match = kindOk && cityOk && queryOk;
      card.classList.toggle("is-hidden", !match);
      if (match) shown += 1;
    });
    empty.hidden = shown !== 0;
    var count = document.getElementById("gallery-count");
    if (count) {
      count.textContent = "Showing " + shown + " of " + total + (total === 1 ? " work" : " works");
    }
    var clear = document.getElementById("gallery-clear");
    if (clear) clear.hidden = !filtersActive();
    remember();
  }

  function remember() {
    var state = { kind: kind, city: city, query: query, sort: sort };
    try { sessionStorage.setItem("ce_gallery_state", JSON.stringify(state)); } catch (err) {}
    var params = new URLSearchParams();
    if (kind !== "all") params.set("kind", kind);
    if (city !== "all") params.set("city", city);
    if (query) params.set("q", query);
    if (sort !== "curated") params.set("sort", sort);
    var next = params.toString();
    var url = location.pathname + (next ? "?" + next : "") + location.hash;
    try { history.replaceState(null, "", url); } catch (err) {}
  }

  function restore() {
    var params = new URLSearchParams(location.search);
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem("ce_gallery_state") || "null"); } catch (err) { saved = null; }
    kind = params.get("kind") || (saved && saved.kind) || "all";
    city = params.get("city") || (saved && saved.city) || "all";
    query = String(params.get("q") || (saved && saved.query) || "").trim().toLowerCase();
    sort = params.get("sort") || (saved && saved.sort) || "curated";
    setKind(kind);
    var search = document.getElementById("gallery-query");
    var citySelect = document.getElementById("gallery-city");
    var sortSelect = document.getElementById("gallery-sort");
    if (search) search.value = query;
    if (citySelect) citySelect.value = city;
    if (sortSelect) sortSelect.value = sort;
  }

  function setKind(next) {
    kind = next || "all";
    document.querySelectorAll("[data-filter]").forEach(function (btn) {
      var on = (btn.getAttribute("data-filter") || "all") === kind;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  document.querySelectorAll("[data-filter]").forEach(function (btn) {
    btn.setAttribute("aria-pressed", btn.classList.contains("is-on") ? "true" : "false");
    btn.addEventListener("click", function () {
      setKind(btn.getAttribute("data-filter") || "all");
      apply();
    });
  });
  document.getElementById("gallery-query").addEventListener("input", function (event) {
    query = String(event.target.value || "").trim().toLowerCase();
    apply();
  });
  document.getElementById("gallery-city").addEventListener("change", function (event) {
    city = event.target.value || "all";
    apply();
  });
  document.getElementById("gallery-sort").addEventListener("change", function (event) {
    sort = event.target.value || "curated";
    apply();
  });
  document.getElementById("gallery-clear").addEventListener("click", function () {
    query = "";
    city = "all";
    sort = "curated";
    setKind("all");
    var search = document.getElementById("gallery-query");
    var citySelect = document.getElementById("gallery-city");
    var sortSelect = document.getElementById("gallery-sort");
    if (search) search.value = "";
    if (citySelect) citySelect.value = "all";
    if (sortSelect) sortSelect.value = "curated";
    apply();
  });
  restore();
  apply();
  window.addEventListener("pageshow", function () {
    restore();
    apply();
  });
})();
