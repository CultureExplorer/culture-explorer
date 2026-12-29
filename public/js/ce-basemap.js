(function () {
  var STYLE_URL = "/maps/english-liberty.json";
  var VECTOR_ATTR = "OpenFreeMap © OpenMapTiles Data from OpenStreetMap";
  var RASTER_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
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

  function syncWorldLabels(map) {
    if (!map) return;
  }

  function limitWorldCopies(map) {
    if (!map) return;
    map.options.worldCopyJump = false;
    map.options.maxBoundsViscosity = 1;
    if (map.options.maxBounds) return;
    if (map._loaded && map._lastCenter) map.setMaxBounds(WORLD_BOUNDS);
    else map.options.maxBounds = L.latLngBounds(WORLD_BOUNDS);
  }

  function addRaster(map, mark) {
    if (!window.L || !map) return null;
    var base = L.tileLayer(RASTER_URL, {
      attribution: RASTER_ATTR,
      maxZoom: 19,
      maxNativeZoom: 19,
      noWrap: true,
      bounds: WORLD_BOUNDS,
    }).addTo(map);
    if (mark !== false) map._ceBasemap = "raster";
    return base;
  }

  function addVector(map) {
    if (!window.L || !L.maplibreGL || !window.maplibregl || !webglAvailable()) return null;
    var underlay = addRaster(map, false);
    var layer = L.maplibreGL({
      style: STYLE_URL,
      attribution: VECTOR_ATTR,
      padding: 0,
      renderWorldCopies: false,
    }).addTo(map);
    var settled = false;
    function liveGl() {
      try {
        return layer.getMaplibreMap && layer.getMaplibreMap();
      } catch (err) {
        return null;
      }
    }
    function dropAttribution(text) {
      try {
        if (map.attributionControl) map.attributionControl.removeAttribution(text);
      } catch (err) {}
    }
    function failOver() {
      if (settled) return;
      settled = true;
      try { map.removeLayer(layer); } catch (err) {}
      dropAttribution(VECTOR_ATTR);
      if (!underlay || !map.hasLayer(underlay)) addRaster(map);
      map._ceBasemap = "raster";
      markFailed(map);
    }
    function keepVector() {
      if (settled && map._ceBasemap === "vector") return;
      settled = true;
      map._ceBasemap = "vector";
      if (underlay && map.hasLayer(underlay)) {
        try { map.removeLayer(underlay); } catch (err) {}
      }
      dropAttribution(RASTER_ATTR);
      var gl = liveGl();
      if (map.getContainer && map.getContainer().id === "city-map" && gl) {
        ["label_city", "label_city_capital"].forEach(function (id) {
          setLayerVisible(gl, id, false);
        });
      }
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
      if (settled) return;
      if (!mapVisible()) {
        setTimeout(armFailOver, 400);
        return;
      }
      var gl = liveGl();
      try { if (gl && gl.resize) gl.resize(); } catch (err) {}
      setTimeout(function () {
        if (settled || map._ceBasemap === "vector") return;
        var ready = liveGl();
        if (ready && ready.isStyleLoaded && ready.isStyleLoaded()) {
          keepVector();
          return;
        }
        failOver();
      }, 20000);
    }
    function watchVector() {
      if (settled) return;
      var gl = liveGl();
      if (gl && gl.isStyleLoaded && gl.isStyleLoaded() && (!gl.loaded || gl.loaded())) {
        keepVector();
        if (containerReady() && gl.resize) gl.resize();
        return;
      }
      if (gl && !gl._ceLoadHooked) {
        gl._ceLoadHooked = true;
        gl.on("load", function () {
          if (!settled) keepVector();
        });
        gl.on("idle", function () {
          if (!settled && gl.isStyleLoaded && gl.isStyleLoaded() && (!gl.loaded || gl.loaded())) keepVector();
        });
      }
      setTimeout(watchVector, 200);
    }
    watchVector();
    armFailOver();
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
      var pin = L.marker([p.lat, p.lon], {
        title: p.name,
        alt: p.name,
        keyboard: true,
        icon: L.divIcon({
          className: "ce-city-pin",
          html: "<span></span>",
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
      }).addTo(layer);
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
      }
    });
  };
})();
