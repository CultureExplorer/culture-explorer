(function () {
  var STYLE_URL = "/maps/english-positron.json";
  var VECTOR_ATTR = "OpenFreeMap © OpenMapTiles Data from OpenStreetMap";
  var RASTER_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
  var RASTER_ATTR = "Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors";
  var WORLD_BOUNDS = [[-85.05112878, -180], [85.05112878, 180]];

  function markFailed(map) {
    if (!map || map._ceBasemapFailed) return;
    map._ceBasemapFailed = true;
    try { map.fire("ce-basemap-failed"); } catch (err) {}
    window.dispatchEvent(new CustomEvent("ce-basemap-failed", { detail: { map: map } }));
  }

  function webglAvailable() {
    try {
      var canvas = document.createElement("canvas");
      return Boolean(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
    } catch (err) {
      return false;
    }
  }

  function setLayerVisible(gl, id, visible) {
    try {
      if (gl.getLayer(id)) gl.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
    } catch (err) {}
  }

  function hideCityNameLabels(gl) {
    ["label_city", "label_city_capital"].forEach(function (id) {
      setLayerVisible(gl, id, false);
    });
  }

  function hideWorldPlaceLabels(gl, zoom) {
    ["label_city", "label_city_capital", "label_town", "label_village", "label_other", "poi-landmark"].forEach(function (id) {
      setLayerVisible(gl, id, false);
    });
    var showCountries = typeof zoom === "number" && zoom >= 3.6;
    ["label_country_1", "label_country_2", "label_country_3", "label_state"].forEach(function (id) {
      setLayerVisible(gl, id, showCountries);
    });
  }

  function syncWorldLabels(map) {
    if (!map) return;
    var zoom = map.getZoom ? map.getZoom() : 0;
    map.eachLayer(function (layer) {
      var gl = layer.getMaplibreMap && layer.getMaplibreMap();
      if (!gl) return;
      if (gl.isStyleLoaded && gl.isStyleLoaded()) hideWorldPlaceLabels(gl, zoom);
      else gl.on("load", function () { hideWorldPlaceLabels(gl, map.getZoom()); });
    });
  }

  function limitWorldCopies(map) {
    if (!map) return;
    map.options.worldCopyJump = false;
    map.options.maxBoundsViscosity = 1;
    if (map.options.maxBounds) return;
    if (map._loaded && map._lastCenter) map.setMaxBounds(WORLD_BOUNDS);
    else map.options.maxBounds = L.latLngBounds(WORLD_BOUNDS);
  }

  function addRaster(map) {
    if (!window.L || !map) return null;
    var base = L.tileLayer(RASTER_URL, {
      attribution: RASTER_ATTR,
      maxZoom: 18,
      maxNativeZoom: 16,
      noWrap: true,
      bounds: WORLD_BOUNDS,
    }).addTo(map);
    map._ceBasemap = "raster";
    return base;
  }

  function addVector(map) {
    if (!window.L || !L.maplibreGL || !window.maplibregl || !webglAvailable()) return null;
    var layer = L.maplibreGL({
      style: STYLE_URL,
      attribution: VECTOR_ATTR,
      renderWorldCopies: false,
    }).addTo(map);
    var gl = layer.getMaplibreMap && layer.getMaplibreMap();
    var settled = false;
    function failOver() {
      if (settled || map._ceBasemap === "raster") return;
      settled = true;
      try { map.removeLayer(layer); } catch (err) {}
      try {
        if (map.attributionControl) map.attributionControl.removeAttribution(VECTOR_ATTR);
      } catch (err2) {}
      addRaster(map);
      markFailed(map);
    }
    function containerReady() {
      var el = map.getContainer && map.getContainer();
      return Boolean(el && el.clientWidth > 40 && el.clientHeight > 40);
    }
    function mapVisible() {
      var el = map.getContainer && map.getContainer();
      if (!el || !containerReady()) return false;
      var rect = el.getBoundingClientRect();
      var viewH = window.innerHeight || document.documentElement.clientHeight || 0;
      var viewW = window.innerWidth || document.documentElement.clientWidth || 0;
      return rect.bottom > 0 && rect.right > 0 && rect.top < viewH && rect.left < viewW;
    }
    function armFailOver() {
      if (settled || map._ceBasemap === "raster") return;
      if (!mapVisible()) {
        setTimeout(armFailOver, 400);
        return;
      }
      try { if (gl && gl.resize) gl.resize(); } catch (err) {}
      setTimeout(function () {
        if (settled || map._ceBasemap === "vector") return;
        if (gl && gl.isStyleLoaded && gl.isStyleLoaded()) {
          settled = true;
          map._ceBasemap = "vector";
          if (map._ceWorldMap) hideWorldPlaceLabels(gl, map.getZoom());
          else hideCityNameLabels(gl);
          return;
        }
        failOver();
      }, 20000);
    }
    if (gl) {
      gl.on("load", function () {
        settled = true;
        map._ceBasemap = "vector";
        if (map._ceWorldMap) hideWorldPlaceLabels(gl, map.getZoom());
        else hideCityNameLabels(gl);
        if (containerReady() && gl.resize) gl.resize();
      });
      armFailOver();
    } else {
      armFailOver();
    }
    return layer;
  }

  window.ceRefreshMap = function (map) {
    if (!map) return;
    try { map.invalidateSize(); } catch (err) {}
    map.eachLayer(function (layer) {
      var gl = layer.getMaplibreMap && layer.getMaplibreMap();
      if (!gl) return;
      try { if (gl.resize) gl.resize(); } catch (err2) {}
      try { if (gl.triggerRepaint) gl.triggerRepaint(); } catch (err3) {}
    });
  };

  window.ceAddBasemap = function (map) {
    if (!map) return null;
    limitWorldCopies(map);
    try {
      var vector = addVector(map);
      if (vector) return vector;
    } catch (err) {}
    try {
      var raster = addRaster(map);
      markFailed(map);
      return raster;
    } catch (err2) {
      markFailed(map);
      return null;
    }
  };

  function worldMinZoom(map) {
    var size = map.getSize();
    var px = Math.max(size.x || 0, size.y || 0, 1);
    return Math.log((px + 1) / 256) / Math.LN2;
  }

  function mapHasView(map) {
    return Boolean(map && map._loaded && map._lastCenter);
  }

  function applyWorldLimit(map) {
    if (!map || !window.L) return;
    var minZ = worldMinZoom(map);
    map.setMinZoom(minZ);
    if (!mapHasView(map)) return;
    if (map.getZoom() < minZ) map.setZoom(minZ, { animate: false });
    if (map.options.maxBounds) map.panInsideBounds(map.options.maxBounds, { animate: false });
  }

  window.ceConstrainWorldMap = function (map) {
    if (!map || !window.L) return;
    map._ceWorldMap = true;
    syncWorldLabels(map);
    map.options.zoomSnap = 0;
    map.options.maxBoundsViscosity = 1;
    map.options.worldCopyJump = false;
    if (mapHasView(map)) map.setMaxBounds(WORLD_BOUNDS);
    else map.options.maxBounds = L.latLngBounds(WORLD_BOUNDS);
    applyWorldLimit(map);
    if (!map._ceWorldConstrained) {
      map._ceWorldConstrained = true;
      map.on("resize", function () {
        applyWorldLimit(map);
      });
      map.on("zoomend", function () {
        syncWorldLabels(map);
      });
    }
  };

  function wrapLeaflet() {
    if (!window.L || !L.map || L.map._ceWrapped) return Boolean(window.L && L.map);
    var original = L.map;
    var wrapped = function () {
      var map = original.apply(this, arguments);
      window.ceLeafletMaps = window.ceLeafletMaps || [];
      window.ceLeafletMaps.push(map);
      var host = arguments[0];
      if (typeof host === "string") host = document.getElementById(host);
      if (host && host.nodeType === 1) host._ceMap = map;
      return map;
    };
    wrapped._ceWrapped = true;
    L.map = wrapped;
    Object.keys(original).forEach(function (key) {
      wrapped[key] = original[key];
    });
    wrapped.prototype = original.prototype;
    return true;
  }

  if (!wrapLeaflet()) {
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      if (wrapLeaflet() || tries > 80) clearInterval(timer);
    }, 50);
  }

  function escapeLabel(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  window.cePaintWorldCityLabels = function (map, layer, pins, opts) {
    if (!map || !layer || !window.L || !pins) return;
    opts = opts || {};
    layer.clearLayers();
    var mapSize = map.getSize();
    if (!mapSize || mapSize.x < 40 || mapSize.y < 40) return;
    var narrow = mapSize.x < 520;
    var fontPx = narrow ? 10 : 11;
    var canvas = window.cePaintWorldCityLabels.canvas || (window.cePaintWorldCityLabels.canvas = document.createElement("canvas"));
    var ctx = canvas.getContext("2d");
    ctx.font = '600 ' + fontPx + 'px Georgia, "Times New Roman", serif';
    var pinPts = pins.map(function (p) {
      return map.latLngToContainerPoint([p.lat, p.lon]);
    });
    var placed = [];

    pins.forEach(function (p, index) {
      var pin = L.marker([p.lat, p.lon], { title: p.name, alt: p.name, keyboard: true }).addTo(layer);
      var pinEl = pin.getElement && pin.getElement();
      if (pinEl) {
        pinEl.setAttribute("aria-label", p.name);
      }
      pin.bindTooltip(p.name, {
        direction: "top",
        offset: [0, -10],
        opacity: 1,
        className: "ce-city-tooltip",
      });
      if (p.href) {
        var linkLabel = opts.linkLabel || "Open the city tour";
        pin.bindPopup("<strong>" + escapeLabel(p.name) + "</strong><br><a href='" + escapeLabel(p.href) + "'>" + escapeLabel(linkLabel) + "</a>");
        pin.on("click", function () {
          window.location.href = p.href;
        });
      }
      var pinPt = pinPts[index];
      placed.push({ left: pinPt.x - 12, top: pinPt.y - 36, right: pinPt.x + 12, bottom: pinPt.y + 2 });
    });

    function nearestOther(index) {
      var best = Infinity;
      var pt = pinPts[index];
      for (var i = 0; i < pinPts.length; i++) {
        if (i === index) continue;
        var dx = pt.x - pinPts[i].x;
        var dy = pt.y - pinPts[i].y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < best) best = dist;
      }
      return best;
    }

    function overlapArea(a, b) {
      var widthOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      var heightOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (widthOverlap <= 0 || heightOverlap <= 0) return 0;
      return widthOverlap * heightOverlap;
    }

    var crowdPx = narrow ? 54 : mapSize.x < 900 ? 62 : 74;
    pins.forEach(function (p, index) {
      if (nearestOther(index) < crowdPx) return;
      var pt = pinPts[index];
      var w = Math.ceil(ctx.measureText(p.name).width) + 12;
      var h = narrow ? 16 : 17;
      var gap = 11;
      var options = [
        [-gap, Math.round(h / 2)],
        [w + gap, Math.round(h / 2)],
        [Math.round(w / 2), -gap],
        [Math.round(w / 2), h + gap + 8],
      ];
      var chosen = null;
      var anchor = null;
      for (var i = 0; i < options.length; i++) {
        var left = pt.x - options[i][0];
        var top = pt.y - options[i][1];
        var box = { left: left, top: top, right: left + w, bottom: top + h };
        if (box.left < 3 || box.top < 3 || box.right > mapSize.x - 3 || box.bottom > mapSize.y - 3) continue;
        if (placed.some(function (other) { return overlapArea(box, other) > 0; })) continue;
        var cx = (box.left + box.right) / 2;
        var cy = (box.top + box.bottom) / 2;
        var own = Math.sqrt((cx - pt.x) * (cx - pt.x) + (cy - pt.y) * (cy - pt.y));
        if (own > 28) continue;
        var stolen = pinPts.some(function (other, otherIndex) {
          if (otherIndex === index) return false;
          var dist = Math.sqrt((cx - other.x) * (cx - other.x) + (cy - other.y) * (cy - other.y));
          return dist <= own + 6;
        });
        if (stolen) continue;
        chosen = box;
        anchor = options[i];
        break;
      }
      if (!chosen) return;
      placed.push(chosen);
      var icon = L.divIcon({
        className: "ce-map-label",
        html: "<span>" + escapeLabel(p.name) + "</span>",
        iconSize: [w, h],
        iconAnchor: anchor,
      });
      L.marker([p.lat, p.lon], { icon: icon, interactive: false, keyboard: false }).addTo(layer);
    });
  };
})();
