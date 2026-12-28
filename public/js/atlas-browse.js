(function () {
  var grid = document.getElementById("gallery-grid");
  if (!grid) return;

  var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
  var kind = "all";
  var city = "all";
  var query = "";

  cards.forEach(function (card) {
    var place = card.querySelector(".place");
    var cityName = ((place && place.textContent) || "").trim();
    if (cityName) card.setAttribute("data-city", cityName);
    var story = card.querySelector(".story");
    if (story) story.classList.add("is-clamped");
  });

  var cities = [];
  cards.forEach(function (card) {
    var name = card.getAttribute("data-city");
    if (name && cities.indexOf(name) === -1) cities.push(name);
  });
  cities.sort();

  var filters = document.querySelector(".gallery-filters");
  if (!filters) return;

  var tools = document.createElement("div");
  tools.className = "gallery-tools";
  tools.innerHTML =
    '<label class="gallery-search"><span>Search the gallery</span>' +
    '<input id="gallery-query" type="search" placeholder="Artist, title, city, or medium" autocomplete="off"></label>' +
    '<label class="gallery-city"><span>City</span><select id="gallery-city"><option value="all">All cities</option>' +
    cities.map(function (name) { return '<option value="' + name.replace(/"/g, "&quot;") + '">' + name + "</option>"; }).join("") +
    "</select></label>" +
    '<p class="gallery-count muted" id="gallery-count"></p>';
  filters.insertAdjacentElement("afterend", tools);

  var empty = document.createElement("p");
  empty.className = "gallery-empty muted";
  empty.hidden = true;
  empty.textContent = "No works match that search. Try another city, medium, or word.";
  grid.insertAdjacentElement("afterend", empty);

  function textOf(card) {
    return (card.textContent || "").toLowerCase();
  }

  function apply() {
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
    if (count) count.textContent = shown + (shown === 1 ? " work" : " works");
  }

  document.querySelectorAll("[data-filter]").forEach(function (btn) {
    btn.setAttribute("aria-pressed", btn.classList.contains("is-on") ? "true" : "false");
    btn.addEventListener("click", function () {
      kind = btn.getAttribute("data-filter") || "all";
      document.querySelectorAll("[data-filter]").forEach(function (other) {
        var on = other === btn;
        other.classList.toggle("is-on", on);
        other.setAttribute("aria-pressed", on ? "true" : "false");
      });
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
  apply();
})();
