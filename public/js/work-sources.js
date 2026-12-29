(function () {
  var root = document.querySelector(".ritual-after .unlock") || document.querySelector(".unlock");
  if (!root) return;

  function slugFromPage() {
    var path = (location.pathname || "").replace(/\/$/, "");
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
    block.innerHTML =
      "<h2>" + escapeHtml(heading) + "</h2>" +
      '<p class="work-sources__lede">' + escapeHtml(intro) + "</p>" +
      "<ul>" + items + "</ul>";
    block.hidden = false;
  }

  function loadAndRender() {
    var slug = slugFromPage();
    if (!slug) return;
    fetch("/data/work-sources.json")
      .then(function (res) { return res.ok ? res.json() : {}; })
      .then(function (data) { render(data[slug] || null); })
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
