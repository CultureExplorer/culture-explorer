(function () {
  var root = document.querySelector(".ritual-after .unlock") || document.querySelector(".unlock");
  if (!root) return;

  function slugFromPage() {
    var path = ((window.cePagePath && window.cePagePath()) || location.pathname || "").replace(/\/$/, "");
    var match = path.match(/\/works\/([^/]+)$/);
    if (match) return decodeURIComponent(match[1]);
    try {
      var wanted = new URLSearchParams(location.search).get("id");
      if (wanted) return wanted;
    } catch (err) {}
    var guide = document.querySelector("[data-ce-guide][data-work]");
    if (!guide) return "";
    try {
      var work = JSON.parse(guide.getAttribute("data-work") || "{}");
      return work.slug || work.id || "";
    } catch (err) {
      return "";
    }
  }

  function ensureBlock() {
    var block = document.getElementById("work-sources");
    if (block) return block;
    block = document.createElement("section");
    block.id = "work-sources";
    block.className = "work-sources";
    block.hidden = true;
    var story = document.getElementById("stage-story");
    if (story && story.parentNode) story.parentNode.insertBefore(block, story.nextSibling);
    else {
      var earn = document.getElementById("earn-btn");
      var anchor = earn && earn.closest("p");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(block, anchor);
      else root.appendChild(block);
    }
    return block;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function render(entry) {
    var block = ensureBlock();
    if (!entry || !entry.links || !entry.links.length) {
      block.hidden = true;
      block.innerHTML = "";
      return;
    }
    var items = entry.links.map(function (link) {
      return (
        '<li><a href="' + link.href + '" target="_blank" rel="noopener noreferrer">' +
        link.label +
        "</a>" +
        (link.note ? '<span class="work-sources__note">' + link.note + "</span>" : "") +
        "</li>"
      );
    }).join("");
    var heading = entry.heading || "Museum Record & Sources";
    var intro = entry.intro || entry.lede || "Where this work lives, and a trusted place to read more.";
    var credits = creditBlock(entry.credits || []);
    block.innerHTML =
      "<h2>" + escapeHtml(heading) + "</h2>" +
      '<p class="work-sources__lede">' + escapeHtml(intro) + "</p>" +
      "<ul>" + items + "</ul>" +
      credits;
    block.hidden = false;
  }

  function creditBlock(credits) {
    if (!credits.length) return "";
    var lines = credits.map(function (row) {
      return "<li>" + escapeHtml(row) + "</li>";
    }).join("");
    return '<p class="work-sources__credits-label">Photograph credits</p><ul class="work-sources__credits">' + lines + "</ul>";
  }

  function uniqueCredits(rows) {
    var seen = {};
    var out = [];
    rows.forEach(function (row) {
      var text = String(row || "").trim();
      if (!text || seen[text]) return;
      seen[text] = true;
      out.push(text);
    });
    return out;
  }

  function creditsFromSculpture(config) {
    var photos = (config && config.photos) || [];
    return uniqueCredits(photos.map(function (photo) {
      if (!photo || !photo.credit || !photo.license) return "";
      var label = photo.label ? photo.label + ": " : "";
      return label + photo.credit + " (" + photo.license + ")";
    }));
  }

  function creditFromText(text) {
    var match = String(text || "").match(/Photo by [^.]+(?:\.[0-9])?[^.]*\./);
    return match ? match[0].replace(/\.$/, "") : "";
  }

  function creditsFromPage() {
    var found = [];
    var blurb = document.getElementById("work-blurb");
    var visible = creditFromText(blurb && blurb.textContent);
    if (visible) found.push(visible);
    var slug = slugFromPage();
    document.querySelectorAll("script").forEach(function (script) {
      var source = script.textContent || "";
      var marker = "const pool = ";
      var at = source.indexOf(marker);
      if (at < 0 || !slug) return;
      var start = source.indexOf("[", at);
      var end = source.indexOf("];", start);
      if (start < 0 || end < 0) return;
      try {
        var pool = JSON.parse(source.slice(start, end + 1));
        var work = pool.find(function (row) { return row && row.id === slug; });
        var credit = creditFromText(work && work.cardBlurb);
        if (credit) found.push(credit);
      } catch (err) {}
    });
    return uniqueCredits(found);
  }

  function loadAndRender() {
    var slug = slugFromPage();
    if (!slug) return;
    Promise.all([
      fetch("/data/work-sources.json").then(function (res) { return res.ok ? res.json() : {}; }),
      document.getElementById("sculpture-viewer-config") || document.querySelector('script[src="/guide/sculpture-viewer.js"]')
        ? fetch("/guide/sculptures/" + encodeURIComponent(slug) + ".json").then(function (res) { return res.ok ? res.json() : null; }).catch(function () { return null; })
        : Promise.resolve(null),
    ])
      .then(function (pair) {
        var entry = (pair[0] && pair[0][slug]) || null;
        if (!entry) {
          render(null);
          return;
        }
        var credits = uniqueCredits(creditsFromSculpture(pair[1]).concat(creditsFromPage()));
        render(Object.assign({}, entry, { credits: credits }));
      })
      .catch(function () { render(null); });
  }

  loadAndRender();

  var guide = document.querySelector("[data-ce-guide][data-work]");
  if (guide && window.MutationObserver) {
    var last = guide.getAttribute("data-work");
    new MutationObserver(function () {
      var next = guide.getAttribute("data-work");
      if (next !== last) {
        last = next;
        loadAndRender();
      }
    }).observe(guide, { attributes: true, attributeFilter: ["data-work"] });
  }
})();
