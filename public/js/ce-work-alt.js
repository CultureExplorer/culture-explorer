(function () {
  var img = document.getElementById("work-image");
  if (!img) return;

  function applyAlt(map) {
    var src = img.getAttribute("src") || "";
    var slug = "";
    var path = location.pathname.replace(/\/$/, "");
    var workMatch = path.match(/\/works\/([^/]+)$/);
    if (workMatch) slug = workMatch[1];
    if (!slug) slug = new URLSearchParams(location.search).get("id") || "";
    var entry = (slug && map[slug]) || null;
    if (!entry) {
      Object.keys(map).some(function (key) {
        if (map[key].image && src.indexOf(map[key].image) !== -1) {
          entry = map[key];
          slug = key;
          return true;
        }
        return false;
      });
    }
    if (entry && entry.alt) img.alt = entry.alt;
  }

  window.ceWorkAlt = function (work) {
    if (!work || !window.__ceWorkAlts) return "";
    var entry = window.__ceWorkAlts[work.id] || null;
    return (entry && entry.alt) || "";
  };

  fetch("/data/work-alts.json")
    .then(function (res) { return res.json(); })
    .then(function (map) {
      window.__ceWorkAlts = map;
      applyAlt(map);
    })
    .catch(function () {});

  var observer = new MutationObserver(function () {
    fetch("/data/work-alts.json")
      .then(function (res) { return res.json(); })
      .then(applyAlt)
      .catch(function () {});
  });
  observer.observe(img, { attributes: true, attributeFilter: ["src"] });
})();
