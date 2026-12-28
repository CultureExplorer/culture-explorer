(function () {
  var BASE_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
  var LABEL_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}";
  var ATTR = "Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors";

  function addRaster(map) {
    if (!window.L || !map) return null;
    var base = L.tileLayer(BASE_URL, {
      attribution: ATTR,
      maxZoom: 14,
      maxNativeZoom: 14,
    }).addTo(map);
    L.tileLayer(LABEL_URL, {
      attribution: ATTR,
      maxZoom: 14,
      maxNativeZoom: 14,
      opacity: 1,
    }).addTo(map);
    map._ceBasemap = "raster";
    return base;
  }

  window.ceAddBasemap = function (map) {
    try {
      return addRaster(map);
    } catch (err) {
      try { map.fire("ce-basemap-failed"); } catch (ignore) {}
      window.dispatchEvent(new CustomEvent("ce-basemap-failed", { detail: { map: map } }));
      return null;
    }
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
