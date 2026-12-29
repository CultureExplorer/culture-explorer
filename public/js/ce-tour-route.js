(function () {
  var mapEl = document.getElementById("city-map");
  if (!mapEl) return;

  var pagePath = (window.cePagePath && window.cePagePath()) || location.pathname;
  var city = (pagePath.match(/\/cities\/([^/]+)\/tour/) || [])[1] || "city";
  var dayKey = "ce_tour_day_" + city;
  var selectedIndex = 0;
  var restoring = false;
  var binding = false;
  var labelLayer = null;
  var labelsBound = false;

  function currentMap() {
    if (mapEl && mapEl._ceMap) return mapEl._ceMap;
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

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function labelWidth(text) {
    var canvas = labelWidth.canvas || (labelWidth.canvas = document.createElement("canvas"));
    var ctx = canvas.getContext("2d");
    ctx.font = '600 11px Georgia, "Times New Roman", serif';
    var cap = (mapEl && mapEl.clientWidth && mapEl.clientWidth < 520) ? 124 : 156;
    return Math.min(cap, Math.ceil(ctx.measureText(text).width) + 12);
  }

  function labelHeight(text, width) {
    var canvas = labelWidth.canvas || (labelWidth.canvas = document.createElement("canvas"));
    var ctx = canvas.getContext("2d");
    ctx.font = '600 11px Georgia, "Times New Roman", serif';
    var full = Math.ceil(ctx.measureText(text).width) + 12;
    return full > width ? 30 : 18;
  }

  function readStops() {
    return Array.prototype.map.call(document.querySelectorAll("#day-detail .day-stop"), function (el, i) {
      var name = ((el.querySelector(".stop-name") || {}).textContent || "Stop " + (i + 1)).trim();
      return { el: el, name: name, index: i, id: el.getAttribute("data-stop-id") || "" };
    });
  }

  function readTourData() {
    if (readTourData.cache) return readTourData.cache;
    var scripts = document.scripts;
    for (var i = 0; i < scripts.length; i++) {
      var text = scripts[i].textContent || "";
      var marker = "const tourData = ";
      var at = text.indexOf(marker);
      if (at < 0) continue;
      var start = text.indexOf("{", at);
      var end = text.indexOf(";\n", start);
      if (start < 0 || end < 0) continue;
      try {
        readTourData.cache = JSON.parse(text.slice(start, end));
        return readTourData.cache;
      } catch (err) {}
    }
    return null;
  }

  function currentDayStops() {
    var data = readTourData();
    if (!data) return null;
    var lengthBtn = document.querySelector(".tour-tab.is-on");
    var length = (lengthBtn && lengthBtn.getAttribute("data-days")) || "3";
    var days = data[length] || [];
    var index = 0;
    document.querySelectorAll("#day-tabs .day-tab").forEach(function (tab, i) {
      if (tab.classList.contains("is-on")) index = i;
    });
    var day = days[index] || null;
    return day && day.stops ? day.stops : null;
  }

  function coordsFromTour(stops) {
    var dayStops = currentDayStops();
    if (!dayStops || !stops.length || dayStops.length !== stops.length) return null;
    var coords = [];
    for (var i = 0; i < stops.length; i++) {
      var src = dayStops[i];
      if (!src || src.lat == null || src.lon == null) return null;
      if (stops[i].id && src.id && stops[i].id !== src.id) return null;
      if (!stops[i].id && src.name && stops[i].name !== src.name) return null;
      var lat = Number(src.lat);
      var lon = Number(src.lon);
      if (!isFinite(lat) || !isFinite(lon)) return null;
      coords.push([lat, lon]);
    }
    return coords;
  }

  function markerTitle(marker) {
    return String((marker && marker.options && (marker.options.title || marker.options.alt)) || "");
  }

  function coordsFromMarkers(stops) {
    var markers = markerList(currentMap());
    if (!stops.length || markers.length !== stops.length) return null;
    var used = {};
    var coords = [];
    for (var i = 0; i < stops.length; i++) {
      var found = -1;
      for (var m = 0; m < markers.length; m++) {
        if (used[m]) continue;
        if (markerTitle(markers[m]).indexOf(stops[i].name) !== -1) {
          found = m;
          break;
        }
      }
      if (found < 0) return null;
      used[found] = true;
      var ll = markers[found].getLatLng();
      coords.push([ll.lat, ll.lng]);
    }
    return coords;
  }

  var markerWatch = null;

  function stopMarkerWatch() {
    if (!markerWatch) return;
    clearInterval(markerWatch);
    markerWatch = null;
  }

  function watchForMarkers() {
    if (markerWatch) return;
    markerWatch = setInterval(function () {
      if (tourLocked()) {
        stopMarkerWatch();
        hideFallback();
        return;
      }
      var stops = readStops();
      var coords = coordsFromTour(stops) || coordsFromMarkers(stops);
      if (!coords) return;
      stopMarkerWatch();
      paintFallback(stops, coords);
    }, 200);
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

  function mapsWalkUrl(coords) {
    var points = (coords || []).filter(function (pair) {
      return pair && pair.length >= 2 && isFinite(pair[0]) && isFinite(pair[1]);
    });
    if (points.length < 2) return "";
    var origin = points[0][0] + "," + points[0][1];
    var dest = points[points.length - 1][0] + "," + points[points.length - 1][1];
    var mid = points.slice(1, -1).map(function (pair) { return pair[0] + "," + pair[1]; });
    var url = "https://www.google.com/maps/dir/?api=1&origin=" + encodeURIComponent(origin) +
      "&destination=" + encodeURIComponent(dest) + "&travelmode=walking";
    if (mid.length) url += "&waypoints=" + encodeURIComponent(mid.join("|"));
    return url;
  }

  function tourLocked() {
    return document.documentElement.classList.contains("ce-tour-gated")
      || document.documentElement.classList.contains("ce-tour-pending");
  }

  function hideFallback() {
    var box = document.getElementById("ce-route-fallback");
    if (!box) return;
    box.innerHTML = "";
    box.hidden = true;
  }

  function paintFallback(stops, coords) {
    if (tourLocked()) {
      hideFallback();
      return;
    }
    var box = routeBox();
    box.hidden = false;
    var dayUrl = mapsWalkUrl(coords);
    var items = stops.map(function (stop, i) {
      var pair = coords[i];
      var next = coords[i + 1];
      var links = [];
      if (pair) {
        links.push('<a href="https://www.google.com/maps/search/?api=1&query=' + pair[0] + "," + pair[1] + '" target="_blank" rel="noopener">Open in Maps</a>');
      }
      if (pair && next) {
        links.push('<a href="' + mapsWalkUrl([pair, next]) + '" target="_blank" rel="noopener">Walk to the next stop</a>');
      }
      var dir = links.length ? '<span class="ce-route-links">' + links.join("") + "</span>" : "";
      return "<li><button type=\"button\" class=\"ce-route-stop" + (i === selectedIndex ? " is-on" : "") + "\" data-stop-index=\"" + i + "\">" +
        "<span class=\"ce-route-num\">" + (i + 1) + "</span> " + stop.name + "</button>" + dir + "</li>";
    }).join("");
    var dayLink = dayUrl
      ? '<p class="ce-route-day"><a href="' + dayUrl + '" target="_blank" rel="noopener">Open today’s walking route in Google Maps</a></p>'
      : "";
    var intro = dayUrl
      ? "Open any stop in Google Maps, or follow the walking links from one stop to the next. You can use this list if the map is slow to load."
      : "Each stop is numbered with the day. Use this list if the map is slow to load.";
    box.innerHTML = "<h2>Today’s walk, in order</h2><p class=\"muted\">" + intro + "</p>" + dayLink + "<ol>" + items + "</ol>";
    box.querySelectorAll("[data-stop-index]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectStop(Number(btn.getAttribute("data-stop-index")));
      });
    });
  }

  function isStopMarker(layer) {
    if (!layer || !(layer instanceof L.Marker) || !layer.getLatLng) return false;
    if (layer.options && (layer.options.ceStopLabel || layer.options.ceNearbyLabel)) return false;
    var el = layer.getElement && layer.getElement();
    if (el && (el.classList.contains("ce-stop-label") || el.classList.contains("ce-nearby-label") || el.classList.contains("ce-map-label"))) return false;
    return true;
  }

  function markerList(map) {
    var found = [];
    if (!map) return found;
    map.eachLayer(function (layer) {
      if (isStopMarker(layer)) found.push(layer);
    });
    return found;
  }

  function bindLabelRedraw(map) {
    if (!map || labelsBound) return;
    labelsBound = true;
    map.on("zoomend moveend resize", function () {
      paintStopLabels(map, readStops());
      scheduleNearby(map);
    });
  }

  function paintStopLabels(map, stops) {
    if (!map || !window.L) return;
    var mapSize = map.getSize();
    if (!mapSize || mapSize.x < 40 || mapSize.y < 40) return;
    bindLabelRedraw(map);
    if (labelLayer) labelLayer.clearLayers();
    else labelLayer = L.layerGroup().addTo(map);

    var markers = markerList(map);
    var placed = markers.map(function (marker) {
      var pin = map.latLngToContainerPoint(marker.getLatLng());
      return { left: pin.x - 16, top: pin.y - 16, right: pin.x + 16, bottom: pin.y + 16 };
    });
    stops.forEach(function (stop, i) {
      var marker = markers[i];
      if (!marker) return;
      var ll = marker.getLatLng();
      var point = map.latLngToContainerPoint(ll);
      var label = (i + 1) + ". " + stop.name;
      var width = labelWidth(label);
      var height = labelHeight(label, width);
      var size = map.getSize();
      var options = [
        { left: point.x + 28, top: point.y - height / 2, anchor: [-28, height / 2] },
        { left: point.x - width - 28, top: point.y - height / 2, anchor: [width + 28, height / 2] },
        { left: point.x - width / 2, top: point.y - height - 28, anchor: [width / 2, height + 28] },
        { left: point.x - width / 2, top: point.y + 28, anchor: [width / 2, -28] },
        { left: point.x + 28, top: point.y - height - 20, anchor: [-28, height + 20] },
        { left: point.x + 28, top: point.y + 20, anchor: [-28, -20] },
        { left: point.x - width - 28, top: point.y - height - 20, anchor: [width + 28, height + 20] },
        { left: point.x - width - 28, top: point.y + 20, anchor: [width + 28, -20] },
      ];
      function inside(candidate) {
        return candidate.left >= 6 && candidate.top >= 6 && candidate.right <= size.x - 6 && candidate.bottom <= size.y - 6;
      }

      function box(option) {
        return {
          left: option.left,
          top: option.top,
          right: option.left + width,
          bottom: option.top + height,
        };
      }

      function overlapArea(a, b) {
        var widthOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        var heightOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (widthOverlap <= 0 || heightOverlap <= 0) return 0;
        return widthOverlap * heightOverlap;
      }

      function hits(candidate) {
        return placed.some(function (other) {
          return overlapArea(candidate, other) > 0;
        });
      }

      var chosen = {
        left: options[0].left,
        top: options[0].top,
        anchor: options[0].anchor.slice(),
      };
      var bestScore = Infinity;
      for (var n = 0; n < options.length; n++) {
        var candidate = box(options[n]);
        if (!hits(candidate) && inside(candidate)) {
          chosen = { left: options[n].left, top: options[n].top, anchor: options[n].anchor.slice() };
          bestScore = 0;
          break;
        }
        var score = placed.reduce(function (sum, other) {
          return sum + overlapArea(candidate, other);
        }, 0) + (inside(candidate) ? 0 : 4000);
        if (score < bestScore) {
          bestScore = score;
          chosen = { left: options[n].left, top: options[n].top, anchor: options[n].anchor.slice() };
        }
      }
      var guard = 0;
      while (guard < 10 && hits(box(chosen))) {
        chosen.top += 16;
        chosen.anchor[1] -= 16;
        guard += 1;
      }
      var chosenBox = box(chosen);
      var shiftX = 0;
      var shiftY = 0;
      if (chosenBox.left < 6) shiftX = 6 - chosenBox.left;
      else if (chosenBox.right > size.x - 6) shiftX = size.x - 6 - chosenBox.right;
      if (chosenBox.top < 6) shiftY = 6 - chosenBox.top;
      else if (chosenBox.bottom > size.y - 6) shiftY = size.y - 6 - chosenBox.bottom;
      if (shiftX || shiftY) {
        chosen = {
          left: chosen.left + shiftX,
          top: chosen.top + shiftY,
          anchor: [chosen.anchor[0] - shiftX, chosen.anchor[1] - shiftY],
        };
      }
      placed.push(box(chosen));

      var icon = L.divIcon({
        className: "ce-stop-label" + (i === selectedIndex ? " is-on" : ""),
        html: "<span>" + escapeHtml(label) + "</span>",
        iconSize: [width, height],
        iconAnchor: chosen.anchor,
      });
      var labelMarker = L.marker(ll, {
        icon: icon,
        interactive: false,
        keyboard: false,
        zIndexOffset: 800,
        ceStopLabel: true,
        title: "",
        alt: "",
      }).addTo(labelLayer);
      var labelEl = labelMarker.getElement && labelMarker.getElement();
      if (labelEl) {
        labelEl.setAttribute("aria-hidden", "true");
        labelEl.removeAttribute("title");
        if (labelEl.tagName === "IMG") labelEl.alt = "";
      }
    });
  }

  function frameDay(map, markers) {
    if (!map || !window.L) return;
    try { map.invalidateSize(); } catch (err) {}
    var size = map.getSize();
    if (!size || size.x < 40 || size.y < 40) return;
    var points = [];
    var stops = readStops();
    var coords = coordsFromTour(stops);
    if (coords && coords.length) {
      points = coords.map(function (pair) { return L.latLng(pair[0], pair[1]); });
    } else if (markers && markers.length) {
      points = markers.map(function (marker) { return marker.getLatLng(); });
    }
    if (!points.length) return;
    if (points.length === 1) {
      map.setView(points[0], Math.min(16, map.getMaxZoom() || 16), { animate: false });
      return;
    }
    var bounds = L.latLngBounds(points);
    var narrow = size.x < 520;
    map.fitBounds(bounds, {
      paddingTopLeft: narrow ? [56, 44] : [64, 48],
      paddingBottomRight: narrow ? [56, 44] : [120, 48],
      maxZoom: 16,
      animate: false,
    });
  }

  function highlightMarkers(map, options) {
    var stops = readStops();
    var markers = markerList(map);
    var shouldPan = !options || options.pan !== false;
    markers.forEach(function (marker, i) {
      var name = (stops[i] && stops[i].name) || ("Stop " + (i + 1));
      if (marker.setIcon) marker.setIcon(numberedIcon(i + 1, i === selectedIndex));
      if (marker.setZIndexOffset) marker.setZIndexOffset(i === selectedIndex ? 600 : 0);
      nameStopMarker(marker, (i + 1) + ". " + name);
      if (marker.bindTooltip) {
        marker.unbindTooltip();
        marker.bindTooltip((i + 1) + ". " + name, {
          direction: "top",
          offset: [0, -12],
          opacity: 1,
          className: "ce-stop-tooltip",
        });
      }
    });
    paintStopLabels(map, stops);
    scheduleNearby(map);
    var chosen = markers[selectedIndex];
    if (chosen && map && shouldPan) {
      map.panTo(chosen.getLatLng(), { animate: true });
      if (chosen.closePopup) chosen.closePopup();
    }
  }

  function selectStop(index, options) {
    selectedIndex = index;
    document.querySelectorAll("#day-detail .day-stop").forEach(function (el, i) {
      el.classList.toggle("is-on", i === index);
      el.setAttribute("tabindex", "0");
    });
    document.querySelectorAll(".ce-route-stop").forEach(function (btn, i) {
      btn.classList.toggle("is-on", i === index);
    });
    highlightMarkers(currentMap(), options);
    setTimeout(function () {
      var stops = readStops();
      markerList(currentMap()).forEach(function (marker, i) {
        var stopName = (stops[i] && stops[i].name) || ("Stop " + (i + 1));
        nameStopMarker(marker, (i + 1) + ". " + stopName);
      });
    }, 0);
    var card = document.querySelectorAll("#day-detail .day-stop")[index];
    if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function nameStopMarker(marker, label) {
    if (!marker) return;
    if (marker.options) {
      marker.options.title = label;
      marker.options.alt = label;
    }
    var el = marker.getElement && marker.getElement();
    if (!el) return;
    el.setAttribute("title", label);
    el.setAttribute("aria-label", label);
    el.setAttribute("alt", label);
    if (el.tagName === "IMG") el.alt = label;
    el.setAttribute("role", "button");
  }

  function bindStops() {
    if (tourLocked()) {
      hideFallback();
      return;
    }
    if (binding) return;
    binding = true;
    var stops = readStops();
    stops.forEach(function (stop) {
      if (stop.el.dataset.ceBound === "1") return;
      stop.el.dataset.ceBound = "1";
      stop.el.setAttribute("tabindex", "0");
      stop.el.setAttribute("role", "button");
      stop.el.addEventListener("click", function () { selectStop(stop.index); });
      stop.el.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectStop(stop.index);
        }
      });
    });
    var coords = coordsFromTour(stops) || coordsFromMarkers(stops);
    if (coords) {
      stopMarkerWatch();
      paintFallback(stops, coords);
    } else {
      paintFallback(stops, []);
      watchForMarkers();
    }
    if (stops.length) {
      var map = currentMap();
      frameDay(map, markerList(map));
      selectStop(Math.min(selectedIndex, stops.length - 1), { pan: false });
    }
    binding = false;
  }

  function saveDay() {
    if (tourLocked() || restoring) return;
    var tabs = document.querySelectorAll("#day-tabs .day-tab");
    var index = 0;
    tabs.forEach(function (tab, i) {
      if (tab.classList.contains("is-on")) index = i;
    });
    try { sessionStorage.setItem(dayKey, String(index)); } catch (err) {}
  }

  function restoreDay() {
    if (tourLocked()) return;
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
    stopMarkerWatch();
    hideFallback();
    setTimeout(function () {
      if (!restoring) bindStops();
    }, 40);
  }

  document.addEventListener("click", function (event) {
    // Day tabs are rebuilt on click, so match the class alone. A detached
    // button is no longer inside #day-tabs, and an ancestor selector would miss it.
    var dayTab = event.target && event.target.closest && event.target.closest(".day-tab");
    if (dayTab) {
      setTimeout(onDayChange, 50);
      return;
    }
    var tourTab = event.target && event.target.closest && event.target.closest(".tour-tab");
    if (!tourTab || tourLocked()) return;
    selectedIndex = 0;
    setTimeout(function () {
      restoreDay();
      bindStops();
    }, 80);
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
    if (tourLocked()) return;
    var box = routeBox();
    box.classList.add("is-needed");
  });

  var lastMapW = 0;
  var lastMapH = 0;
  function refreshMapSize() {
    var map = currentMap();
    if (!map || !mapEl) return;
    var w = mapEl.clientWidth;
    var h = mapEl.clientHeight;
    if (w < 40 || h < 40) return;
    var becameVisible = !map._ceSized || lastMapW < 40 || lastMapH < 40;
    if (!becameVisible && w === lastMapW && h === lastMapH) return;
    lastMapW = w;
    lastMapH = h;
    map._ceSized = true;
    if (window.ceRefreshMap) window.ceRefreshMap(map);
    else map.invalidateSize();
    if (!tourLocked()) {
      bindStops();
      frameDay(map, markerList(map));
      paintStopLabels(map, readStops());
      scheduleNearby(map);
    }
  }

  window.addEventListener("ce-tour-access", function (event) {
    var locked = event.detail && event.detail.locked;
    if (locked) {
      hideFallback();
      return;
    }
    setTimeout(function () {
      var opened = currentMap();
      if (opened) opened._ceSized = false;
      refreshMapSize();
      restoreDay();
      bindStops();
    }, 120);
    setTimeout(function () {
      if (!tourLocked()) {
        refreshMapSize();
        bindStops();
      }
    }, 500);
  });

  if (window.ResizeObserver && mapEl) {
    var sizeWatch = new ResizeObserver(function () { refreshMapSize(); });
    sizeWatch.observe(mapEl);
  }

  setTimeout(function () {
    restoreDay();
    bindStops();
  }, 400);
  setTimeout(function () {
    if (!tourLocked()) bindStops();
  }, 1200);
  setTimeout(function () {
    if (!tourLocked()) bindStops();
  }, 2400);
  var nearbyLayer = null;
  var nearbyTimer = 0;
  var nearbySeq = 0;
  var tileTemplatePromise = null;
  var tileCache = {};

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) {
        if (existing.dataset.loaded === "1") resolve();
        else existing.addEventListener("load", function () { resolve(); });
        return;
      }
      var script = document.createElement("script");
      script.src = src;
      script.onload = function () {
        script.dataset.loaded = "1";
        resolve();
      };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  function latinPlaceName(props) {
    var keys = ["name:en", "name:latin", "name:ja-Latn", "name"];
    for (var i = 0; i < keys.length; i++) {
      var value = props[keys[i]];
      if (!value) continue;
      if (/[^\u0000-\u024F]/.test(value)) continue;
      if (/^(gap|gap kids)$/i.test(value)) continue;
      if (/^(cours|course)\b/i.test(value)) continue;
      if (/\b(shop|store|bookshop|libreria|hydrochronometer|measurement|spark|lampstandard|sewer)\b/i.test(value)) continue;
      if (/^mea\b/i.test(value)) continue;
      if (/^rue\b/i.test(value)) continue;
      if (value.length > 28) continue;
      if (/^[a-zà-ÿ]/.test(value)) value = value.charAt(0).toUpperCase() + value.slice(1);
      return value;
    }
    return "";
  }

  function tilePoint(lat, lon, z) {
    var n = Math.pow(2, z);
    var x = ((lon + 180) / 360) * n;
    var latRad = (lat * Math.PI) / 180;
    var y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
    return { x: x, y: y, z: z };
  }

  function tileTemplate() {
    if (!tileTemplatePromise) {
      tileTemplatePromise = fetch("https://tiles.openfreemap.org/planet")
        .then(function (res) { return res.json(); })
        .then(function (meta) { return meta.tiles && meta.tiles[0]; });
    }
    return tileTemplatePromise;
  }

  function readTile(url) {
    if (tileCache[url]) return tileCache[url];
    tileCache[url] = fetch(url).then(function (res) {
      if (!res.ok) throw new Error("tile");
      return res.arrayBuffer();
    });
    return tileCache[url];
  }

  function scheduleNearby(map) {
    clearTimeout(nearbyTimer);
    nearbyTimer = setTimeout(function () { paintNearbyPlaces(map); }, 180);
  }

  function paintNearbyPlaces(map) {
    if (!map || !window.L || tourLocked()) return;
    if (!nearbyLayer) nearbyLayer = L.layerGroup().addTo(map);
    if (map.getZoom() >= 15) {
      nearbyLayer.clearLayers();
      return;
    }
    var seq = ++nearbySeq;
    var bounds = map.getBounds();
    Promise.all([
      loadScript("/js/ce-vector-tile.js"),
      tileTemplate(),
    ]).then(function (parts) {
      var template = parts[1];
      var decoder = window.CEVectorTile;
      if (!template || !decoder || !decoder.VectorTile || !decoder.Pbf) return null;
      var z = 14;
      var nw = tilePoint(bounds.getNorth(), bounds.getWest(), z);
      var se = tilePoint(bounds.getSouth(), bounds.getEast(), z);
      var minX = Math.floor(Math.min(nw.x, se.x));
      var maxX = Math.floor(Math.max(nw.x, se.x));
      var minY = Math.floor(Math.min(nw.y, se.y));
      var maxY = Math.floor(Math.max(nw.y, se.y));
      var tiles = [];
      for (var x = minX; x <= maxX; x++) {
        for (var y = minY; y <= maxY; y++) tiles.push({ x: x, y: y });
      }
      var center = map.getCenter();
      var mid = tilePoint(center.lat, center.lng, z);
      tiles.sort(function (a, b) {
        var da = Math.abs(a.x + 0.5 - mid.x) + Math.abs(a.y + 0.5 - mid.y);
        var db = Math.abs(b.x + 0.5 - mid.x) + Math.abs(b.y + 0.5 - mid.y);
        return da - db;
      });
      tiles = tiles.slice(0, 8);
      return Promise.all(tiles.map(function (tile) {
        var url = template.replace("{z}", z).replace("{x}", tile.x).replace("{y}", tile.y);
        return readTile(url).then(function (buf) {
          var vt = new decoder.VectorTile(new decoder.Pbf(buf));
          var layer = vt.layers.poi;
          var places = [];
          if (!layer) return places;
          for (var i = 0; i < layer.length; i++) {
            var feature = layer.feature(i);
            var props = feature.properties || {};
            var kind = props.class;
            if (["attraction", "castle", "historic", "museum", "place_of_worship", "monument", "theatre"].indexOf(kind) < 0) continue;
            if (props.subclass === "viewpoint") continue;
            if (Number(props.rank) > 12) continue;
            var name = latinPlaceName(props);
            if (!name) continue;
            var geom = feature.loadGeometry();
            if (!geom.length || !geom[0].length) continue;
            var point = geom[0][0];
            var size = feature.extent || 4096;
            var lon = ((tile.x + point.x / size) / Math.pow(2, z)) * 360 - 180;
            var n = Math.PI - (2 * Math.PI * (tile.y + point.y / size)) / Math.pow(2, z);
            var lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
            if (!bounds.contains([lat, lon])) continue;
            places.push({ name: name, lat: lat, lon: lon, rank: Number(props.rank) || 99 });
          }
          return places;
        }).catch(function () { return []; });
      }));
    }).then(function (groups) {
      if (!groups || seq !== nearbySeq || !nearbyLayer) return;
      if (map.getZoom() >= 15) {
        nearbyLayer.clearLayers();
        return;
      }
      var places = [];
      var seen = {};
      groups.forEach(function (group) { places = places.concat(group); });
      places.sort(function (a, b) { return a.rank - b.rank; });
      places = places.filter(function (place) {
        var key = place.name.toLowerCase();
        if (seen[key]) return false;
        seen[key] = true;
        return true;
      });
      nearbyLayer.clearLayers();
      var placed = [];
      var stopBoxes = Array.prototype.map.call(document.querySelectorAll(".ce-stop-label, .ce-stop-pin"), function (el) {
        return el.getBoundingClientRect();
      });
      var mapRect = map.getContainer().getBoundingClientRect();
      places.forEach(function (place) {
        if (placed.length >= 10) return;
        var pt = map.latLngToContainerPoint([place.lat, place.lon]);
        var width = Math.ceil(place.name.length * 5.6) + 8;
        if (width > 132) return;
        var box = {
          left: mapRect.left + pt.x - width / 2,
          top: mapRect.top + pt.y + 4,
          right: mapRect.left + pt.x + width / 2,
          bottom: mapRect.top + pt.y + 18,
        };
        var hits = placed.concat(stopBoxes).some(function (other) {
          return !(box.right < other.left || box.left > other.right || box.bottom < other.top || box.top > other.bottom);
        });
        if (hits) return;
        placed.push(box);
        var icon = L.divIcon({
          className: "ce-nearby-label",
          html: "<span>" + escapeHtml(place.name) + "</span>",
          iconSize: [width, 14],
          iconAnchor: [width / 2, -2],
        });
        L.marker([place.lat, place.lon], { icon: icon, interactive: false, keyboard: false, zIndexOffset: 200, ceNearbyLabel: true }).addTo(nearbyLayer);
      });
    }).catch(function () {});
  }

  var labelWatch = setInterval(function () {
    if (tourLocked()) return;
    var map = currentMap();
    if (!map) return;
    var markers = markerList(map);
    if (!markers.length) return;
    var labelsReady = document.querySelectorAll(".ce-stop-label").length === markers.length;
    var numbered = markers.every(function (marker) {
      var el = marker.getElement && marker.getElement();
      return Boolean(el && el.classList.contains("ce-stop-pin"));
    });
    if (labelsReady && numbered) return;
    var stops = readStops();
    if (stops.some(function (stop) { return stop.el.dataset.ceBound !== "1"; })) bindStops();
    else highlightMarkers(map, { pan: false });
  }, 350);
  setTimeout(function () { clearInterval(labelWatch); }, 8000);
})();
