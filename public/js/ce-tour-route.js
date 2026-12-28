(function () {
  var mapEl = document.getElementById("city-map");
  if (!mapEl) return;

  var city = (location.pathname.match(/\/cities\/([^/]+)\/tour/) || [])[1] || "city";
  var dayKey = "ce_tour_day_" + city;
  var selectedIndex = 0;
  var restoring = false;
  var binding = false;

  function currentMap() {
    var maps = window.ceLeafletMaps || [];
    for (var i = maps.length - 1; i >= 0; i--) {
      if (maps[i] && maps[i].getContainer && maps[i].getContainer() === mapEl) return maps[i];
    }
    return maps[maps.length - 1] || null;
  }

  function numberedIcon(n, active) {
    return L.divIcon({
      className: "ce-stop-pin" + (active ? " is-on" : ""),
      html: "<span>" + n + "</span>",
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }

  function readStops() {
    return Array.prototype.map.call(document.querySelectorAll("#day-detail .day-stop"), function (el, i) {
      var name = ((el.querySelector(".stop-name") || {}).textContent || "Stop " + (i + 1)).trim();
      return { el: el, name: name, index: i };
    });
  }

  function routeBox() {
    var box = document.getElementById("ce-route-fallback");
    if (box) return box;
    box = document.createElement("section");
    box.id = "ce-route-fallback";
    box.className = "ce-route-fallback";
    box.setAttribute("aria-label", "Ordered route");
    var map = document.getElementById("city-map");
    if (map && map.parentNode) map.parentNode.insertBefore(box, map.nextSibling);
    return box;
  }

  function paintFallback(stops, coords) {
    var box = routeBox();
    var items = stops.map(function (stop, i) {
      var pair = coords[i];
      var dir = pair
        ? ' <a href="https://www.openstreetmap.org/?mlat=' + pair[0] + "&mlon=" + pair[1] + "#map=17/" + pair[0] + "/" + pair[1] + '" target="_blank" rel="noopener">Directions</a>'
        : "";
      return "<li><button type=\"button\" class=\"ce-route-stop" + (i === selectedIndex ? " is-on" : "") + "\" data-stop-index=\"" + i + "\">" +
        "<span class=\"ce-route-num\">" + (i + 1) + "</span> " + stop.name + "</button>" + dir + "</li>";
    }).join("");
    box.innerHTML = "<h2>Today’s walk, in order</h2><p class=\"muted\">Each stop is numbered with the day. Use this list if the map is slow to load.</p><ol>" + items + "</ol>";
    box.querySelectorAll("[data-stop-index]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectStop(Number(btn.getAttribute("data-stop-index")));
      });
    });
  }

  function markerList(map) {
    var found = [];
    if (!map) return found;
    map.eachLayer(function (layer) {
      if (layer instanceof L.Marker && layer.getLatLng) found.push(layer);
    });
    return found;
  }

  function highlightMarkers(map) {
    var markers = markerList(map);
    markers.forEach(function (marker, i) {
      if (marker.setIcon) marker.setIcon(numberedIcon(i + 1, i === selectedIndex));
      if (marker.setZIndexOffset) marker.setZIndexOffset(i === selectedIndex ? 600 : 0);
    });
    var chosen = markers[selectedIndex];
    if (chosen && map) {
      map.panTo(chosen.getLatLng(), { animate: true });
      if (chosen.openPopup) chosen.openPopup();
    }
  }

  function selectStop(index) {
    selectedIndex = index;
    document.querySelectorAll("#day-detail .day-stop").forEach(function (el, i) {
      el.classList.toggle("is-on", i === index);
      el.setAttribute("tabindex", "0");
    });
    document.querySelectorAll(".ce-route-stop").forEach(function (btn, i) {
      btn.classList.toggle("is-on", i === index);
    });
    highlightMarkers(currentMap());
    var card = document.querySelectorAll("#day-detail .day-stop")[index];
    if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function bindStops() {
    if (binding) return;
    binding = true;
    var stops = readStops();
    stops.forEach(function (stop) {
      if (stop.el.dataset.ceBound === "1") return;
      stop.el.dataset.ceBound = "1";
      stop.el.setAttribute("tabindex", "0");
      stop.el.setAttribute("role", "button");
      stop.el.setAttribute("aria-label", "Stop " + (stop.index + 1) + ": " + stop.name);
      stop.el.addEventListener("click", function () { selectStop(stop.index); });
      stop.el.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectStop(stop.index);
        }
      });
    });
    var map = currentMap();
    var coords = markerList(map).map(function (marker) {
      var ll = marker.getLatLng();
      return [ll.lat, ll.lng];
    });
    paintFallback(stops, coords);
    if (stops.length) selectStop(Math.min(selectedIndex, stops.length - 1));
    binding = false;
  }

  function saveDay() {
    var tabs = document.querySelectorAll("#day-tabs .day-tab");
    var index = 0;
    tabs.forEach(function (tab, i) {
      if (tab.classList.contains("is-on")) index = i;
    });
    try { sessionStorage.setItem(dayKey, String(index)); } catch (err) {}
  }

  function restoreDay() {
    if (restoring) return;
    var raw = "0";
    try { raw = sessionStorage.getItem(dayKey) || "0"; } catch (err) {}
    var index = Number(raw) || 0;
    var tabs = document.querySelectorAll("#day-tabs .day-tab");
    if (!tabs.length || !tabs[index] || tabs[index].classList.contains("is-on")) return;
    restoring = true;
    tabs[index].click();
    restoring = false;
  }

  function onDayChange() {
    selectedIndex = 0;
    saveDay();
    setTimeout(bindStops, 40);
  }

  document.addEventListener("click", function (event) {
    var tab = event.target && event.target.closest && event.target.closest("#day-tabs .day-tab, .tour-tab");
    if (!tab) return;
    setTimeout(onDayChange, 50);
  });

  var detail = document.getElementById("day-detail");
  if (detail) {
    var observer = new MutationObserver(function () {
      if (binding) return;
      setTimeout(bindStops, 30);
    });
    observer.observe(detail, { childList: true });
  }

  window.addEventListener("ce-basemap-failed", function () {
    var box = routeBox();
    box.classList.add("is-needed");
  });

  setTimeout(function () {
    restoreDay();
    bindStops();
  }, 400);
})();
