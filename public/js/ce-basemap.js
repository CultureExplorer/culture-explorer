(function () {
  var STYLE_URL = "/maps/english-positron.json";
  var VECTOR_ATTR = "OpenFreeMap © OpenMapTiles Data from OpenStreetMap";

  function markFailed(map) {
    if (!map || map._ceBasemapFailed) return;
    map._ceBasemapFailed = true;
    try { map.fire("ce-basemap-failed"); } catch (err) {}
    window.dispatchEvent(new CustomEvent("ce-basemap-failed", { detail: { map: map } }));
  }

  function addVector(map) {
    if (!window.L || !L.maplibreGL || !window.maplibregl) return null;
    var layer = L.maplibreGL({
      style: STYLE_URL,
      attribution: VECTOR_ATTR,
    }).addTo(map);
    var gl = layer.getMaplibreMap && layer.getMaplibreMap();
    if (gl) {
      var settled = false;
      gl.on("load", function () {
        settled = true;
        map._ceBasemap = "vector";
      });
      gl.on("error", function () {
        if (!settled) markFailed(map);
      });
      setTimeout(function () {
        if (!settled) markFailed(map);
      }, 8000);
    } else {
      setTimeout(function () {
        if (map._ceBasemap !== "vector") markFailed(map);
      }, 8000);
    }
    return layer;
  }

  window.ceAddBasemap = function (map) {
    if (!map) return null;
    try {
      var vector = addVector(map);
      if (vector) return vector;
    } catch (err) {}
    markFailed(map);
    return null;
  };

  function wrapLeaflet() {
    if (!window.L || !L.map || L.map._ceWrapped) return Boolean(window.L && L.map);
    var original = L.map;
    var wrapped = function () {
      var map = original.apply(this, arguments);
      window.ceLeafletMaps = window.ceLeafletMaps || [];
      window.ceLeafletMaps.push(map);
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
})();
