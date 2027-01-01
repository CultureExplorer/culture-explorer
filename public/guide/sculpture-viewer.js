(function () {
  const img = document.getElementById("work-image");
  const ritual = img && img.closest(".ritual-art");
  if (!img || !ritual) return;

  let generation = 0;
  let active = null;
  let pendingReveal = false;

  const initialSlug = slugFromPath();
  if (initialSlug) show(initialSlug);

  window.ceSculptureViewer = {
    show: show,
    reveal: reveal,
    destroy: destroy,
  };

  function slugFromPath() {
    const parts = ((window.cePagePath && window.cePagePath()) || location.pathname).replace(/\/+$/, "").split("/");
    const worksAt = parts.lastIndexOf("works");
    if (worksAt >= 0) return decodeURIComponent(parts[worksAt + 1] || "");
    if (parts.lastIndexOf("work-statue") >= 0) {
      return new URLSearchParams(location.search).get("id") || ritual.getAttribute("data-sculpture-id") || "";
    }
    return "";
  }

  function unnamed() {
    return ritual.getAttribute("data-sculpture-unnamed") === "1" && !pendingReveal;
  }

  function show(id) {
    if (!id) return;
    const token = ++generation;
    destroy();
    pendingReveal = ritual.getAttribute("data-sculpture-unnamed") !== "1";
    ritual.setAttribute("data-sculpture-id", id);
    loadConfig(id).then(function (config) {
      if (token !== generation) return;
      if (!config || !Array.isArray(config.photos) || !config.photos.length) return;
      mountViewer(config);
    }).catch(function () {});
  }

  function reveal() {
    pendingReveal = true;
    ritual.removeAttribute("data-sculpture-unnamed");
    if (active && active.reveal) active.reveal();
  }

  function destroy() {
    if (active && active.destroy) active.destroy();
    active = null;
    ritual.classList.remove("sculpture-viewer", "sv-photos-only");
    ritual.querySelectorAll(".sv-toggle, .sv-photo-pane, .sv-scan-pane").forEach(function (node) {
      node.remove();
    });
    document.querySelectorAll(".sv-lightbox").forEach(function (node) { node.remove(); });
    document.body.classList.remove("sv-lightbox-open");
    if (img.parentNode !== ritual) ritual.appendChild(img);
    img.removeAttribute("data-sv-ready");
  }

  function loadConfig(id) {
    const inline = document.getElementById("sculpture-viewer-config");
    if (inline && inline.textContent && !ritual.hasAttribute("data-sculpture-unnamed") && ((window.cePagePath && window.cePagePath()) || location.pathname).indexOf("/work-statue") === -1) {
      try { return Promise.resolve(JSON.parse(inline.textContent)); }
      catch (err) { /* fall through to fetch */ }
    }
    return fetch("/guide/sculptures/" + encodeURIComponent(id) + ".json").then(function (res) {
      if (!res.ok) throw new Error("missing config");
      return res.json();
    });
  }

  function neutralLabel(photo, index) {
    const text = ((photo && (photo.label + " " + photo.caption)) || "").toLowerCase();
    if (/detail|head|face|hand|feet|foot|signature|closer|upper/.test(text)) return "Detail";
    if (/side|profile|rear|back|left|right|angled|three-quarter|corner|end/.test(text)) return "Side view";
    if (index === 0) return "Front view";
    return "View " + (index + 1);
  }

  function creditLine(photo, index) {
    const label = unnamed() ? neutralLabel(photo, index) : photo.label;
    return label + " · Photo: " + photo.credit + " (" + photo.license + ")";
  }

  function embedUrl(uid) {
    return "https://sketchfab.com/models/" + uid + "/embed?autostart=1&ui_theme=dark&ui_infos=0&ui_watermark=0&ui_hint=2";
  }

  function mountViewer(config) {
    const photos = config.photos;
    const title = config.title || img.alt || "Sculpture";
    const hasScan = !!(config.scan && config.scan.uid);
    let index = 0;
    let mode = "photos";
    let scanMounted = false;
    let photosBtn = null;
    let scanBtn = null;

    img.setAttribute("data-sv-ready", "1");
    ritual.classList.add("sculpture-viewer");
    if (!hasScan) ritual.classList.add("sv-photos-only");

    const photoPane = el("div", "sv-photo-pane");
    const frame = el("div", "sv-frame");
    const zoomBtn = el("button", "sv-zoom");
    zoomBtn.type = "button";
    zoomBtn.textContent = "Zoom";
    zoomBtn.setAttribute("aria-label", "Open zoom viewer");

    const caption = el("p", "sv-caption");
    caption.id = "sculpture-caption";

    const thumbs = el("div", "sv-thumbs");
    thumbs.setAttribute("role", "listbox");
    thumbs.setAttribute("aria-label", "Photograph angles");
    thumbs.style.setProperty("--sv-thumb-cols", String(Math.min(photos.length, 4)));

    photos.forEach(function (photo, i) {
      const btn = el("button", "sv-thumb");
      btn.type = "button";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-label", unnamed() ? neutralLabel(photo, i) : photo.label);
      const thumbImg = document.createElement("img");
      thumbImg.src = photo.url;
      thumbImg.alt = "";
      const label = document.createElement("span");
      label.textContent = unnamed() ? neutralLabel(photo, i) : photo.label;
      btn.append(thumbImg, label);
      btn.addEventListener("click", function () { showPhoto(i); });
      thumbs.appendChild(btn);
    });

    let scanPane = null;
    let scanFrame = null;
    if (hasScan) {
      const toggle = el("div", "sv-toggle");
      toggle.setAttribute("role", "tablist");
      toggle.setAttribute("aria-label", "View mode");
      photosBtn = toggleBtn("Photos (" + photos.length + ")", true);
      scanBtn = toggleBtn("3D View", false);
      scanBtn.insertAdjacentHTML("afterbegin", rotateIcon());
      toggle.append(photosBtn, scanBtn);
      ritual.insertBefore(toggle, img);

      scanPane = el("div", "sv-scan-pane");
      scanPane.hidden = true;
      scanFrame = el("div", "sv-scan-frame");
      const placeholder = el("p", "sv-scan-placeholder");
      placeholder.textContent = "Loading 3D scan…";
      scanFrame.appendChild(placeholder);
      const scanNote = el("p", "sv-scan-note");
      scanNote.textContent = unnamed()
        ? "Drag to rotate, scroll or pinch to zoom."
        : (config.scan.note || "");
      const scanLink = document.createElement("a");
      scanLink.className = "sv-scan-external";
      scanLink.href = "https://sketchfab.com/models/" + config.scan.uid;
      scanLink.target = "_blank";
      scanLink.rel = "noopener noreferrer";
      scanLink.textContent = "Open the model on Sketchfab";
      scanPane.append(scanFrame, scanNote, scanLink);
    }

    frame.append(img, zoomBtn);
    photoPane.append(frame, caption, thumbs);
    ritual.append(photoPane);
    if (scanPane) ritual.append(scanPane);

    var lightbox = null;
    lightbox = buildLightbox();
    document.body.appendChild(lightbox.root);
    showPhoto(0);

    if (photosBtn && scanBtn) {
      photosBtn.addEventListener("click", function () { setMode("photos"); });
      scanBtn.addEventListener("click", function () { setMode("scan"); });
    }
    zoomBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      openLightbox();
    });
    frame.addEventListener("click", function () { openLightbox(); });

    document.addEventListener("keydown", onKey);

    function toggleBtn(label, pressed) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", pressed ? "true" : "false");
      btn.textContent = label;
      return btn;
    }

    function setMode(next) {
      if (!hasScan || !photosBtn || !scanBtn || !scanPane) return;
      mode = next;
      const photosOn = mode === "photos";
      photosBtn.setAttribute("aria-selected", photosOn ? "true" : "false");
      scanBtn.setAttribute("aria-selected", photosOn ? "false" : "true");
      photoPane.hidden = !photosOn;
      scanPane.hidden = photosOn;
      if (!photosOn) mountScan();
    }

    function sketchfabUrl(uid) {
      return "https://sketchfab.com/models/" + uid;
    }

    function showScanFallback() {
      if (!scanFrame) return;
      scanMounted = false;
      scanFrame.innerHTML = "";
      const notice = el("div", "sv-scan-fallback");
      const copy = el("p", "sv-scan-fallback__copy");
      copy.textContent = "The 3D view could not load. You can open the model on Sketchfab or go back to the photographs.";
      const photosBack = document.createElement("button");
      photosBack.type = "button";
      photosBack.className = "sv-scan-fallback__photos";
      photosBack.textContent = "Back to photos";
      photosBack.addEventListener("click", function () { setMode("photos"); });
      const link = document.createElement("a");
      link.href = sketchfabUrl(config.scan.uid);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open the model on Sketchfab";
      notice.append(copy, photosBack, link);
      scanFrame.appendChild(notice);
    }

    function mountScan() {
      if (scanMounted || !hasScan || !scanFrame) return;
      scanMounted = true;

      let placeholder = scanFrame.querySelector(".sv-scan-placeholder");
      if (!placeholder) {
        scanFrame.innerHTML = "";
        placeholder = el("p", "sv-scan-placeholder");
        placeholder.textContent = "Loading 3D scan…";
        scanFrame.appendChild(placeholder);
      }

      const iframe = document.createElement("iframe");
      iframe.title = unnamed() ? "3D scan" : title + " 3D scan";
      iframe.setAttribute("aria-label", iframe.title);
      iframe.src = embedUrl(config.scan.uid);
      iframe.allow = "autoplay; fullscreen; xr-spatial-tracking";
      iframe.setAttribute("loading", "eager");
      iframe.classList.add("is-loading");
      scanFrame.appendChild(iframe);

      let settled = false;
      const slowTimer = window.setTimeout(function () {
        if (settled || !scanFrame || scanFrame.querySelector(".sv-scan-slow")) return;
        const slow = el("p", "sv-scan-slow");
        slow.textContent = "The 3D scan is taking longer than usual.";
        scanFrame.appendChild(slow);
      }, 15000);

      iframe.addEventListener("load", function () {
        if (settled) return;
        settled = true;
        window.clearTimeout(slowTimer);
        iframe.classList.remove("is-loading");
        const slow = scanFrame.querySelector(".sv-scan-slow");
        if (slow) slow.remove();
        if (placeholder && placeholder.parentNode) placeholder.remove();
      });
      iframe.addEventListener("error", function () {
        if (settled) return;
        settled = true;
        window.clearTimeout(slowTimer);
        showScanFallback();
      });
    }

    function showPhoto(next) {
      index = (next + photos.length) % photos.length;
      const photo = photos[index];
      img.src = photo.url;
      img.alt = unnamed()
        ? "Sculpture photograph, " + neutralLabel(photo, index).toLowerCase() + ", shown before the work is named"
        : title + " — " + photo.caption;
      caption.textContent = creditLine(photo, index);
      Array.prototype.forEach.call(thumbs.children, function (btn, i) {
        const on = i === index;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", on ? "true" : "false");
      });
      if (lightbox && lightbox.root && !lightbox.root.hidden) lightbox.show(photo);
    }

    function onKey(ev) {
      if (!lightbox || !lightbox.root) return;
      if (lightbox.root.hidden) {
        if (mode !== "photos") return;
        if (ev.key === "ArrowLeft") { ev.preventDefault(); showPhoto(index - 1); }
        if (ev.key === "ArrowRight") { ev.preventDefault(); showPhoto(index + 1); }
        return;
      }
      if (ev.key === "Escape") { ev.preventDefault(); closeLightbox(); }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); showPhoto(index - 1); }
      if (ev.key === "ArrowRight") { ev.preventDefault(); showPhoto(index + 1); }
      if (ev.key === "+" || ev.key === "=") { ev.preventDefault(); lightbox.zoomBy(0.25); }
      if (ev.key === "-" || ev.key === "_") { ev.preventDefault(); lightbox.zoomBy(-0.25); }
    }

    function openLightbox() {
      if (mode !== "photos") return;
      lightbox.open(photos[index]);
    }

    function closeLightbox() {
      lightbox.close();
    }

    function buildLightbox() {
      const root = el("div", "sv-lightbox");
      root.hidden = true;
      root.setAttribute("role", "dialog");
      root.setAttribute("aria-modal", "true");
      root.setAttribute("aria-label", "Zoomed photograph");

      const bar = el("div", "sv-lightbox__bar");
      const tools = el("div", "sv-lightbox__tools");
      const zoomOut = iconBtn("−", "Zoom out");
      const zoomIn = iconBtn("+", "Zoom in");
      tools.append(zoomOut, zoomIn);
      const meta = el("p", "sv-lightbox__meta");
      const closeBtn = iconBtn("×", "Close zoom viewer");
      closeBtn.classList.add("sv-lightbox__close");
      bar.append(tools, meta, closeBtn);

      const stage = el("div", "sv-lightbox__stage");
      const prev = iconBtn("‹", "Previous angle");
      prev.classList.add("sv-lightbox__nav", "sv-lightbox__nav--prev");
      const next = iconBtn("›", "Next angle");
      next.classList.add("sv-lightbox__nav", "sv-lightbox__nav--next");
      const view = document.createElement("img");
      view.alt = "";
      stage.append(prev, view, next);
      root.append(bar, stage);

      const state = {
        scale: 1,
        x: 0,
        y: 0,
        fit: 1,
        dragging: false,
        lastX: 0,
        lastY: 0,
        pinchStart: 0,
        pinchScale: 1,
      };

      zoomIn.addEventListener("click", function () { zoomBy(0.35); });
      zoomOut.addEventListener("click", function () { zoomBy(-0.35); });
      closeBtn.addEventListener("click", closeLightbox);
      prev.addEventListener("click", function () { showPhoto(index - 1); });
      next.addEventListener("click", function () { showPhoto(index + 1); });
      root.addEventListener("click", function (ev) {
        if (ev.target === root) closeLightbox();
      });

      stage.addEventListener("wheel", function (ev) {
        ev.preventDefault();
        zoomBy(ev.deltaY < 0 ? 0.18 : -0.18);
      }, { passive: false });

      stage.addEventListener("dblclick", function (ev) {
        ev.preventDefault();
        if (state.scale > 1.05) resetView();
        else {
          state.scale = 2.4;
          applyTransform();
        }
      });

      stage.addEventListener("pointerdown", function (ev) {
        if (ev.target.closest("button")) return;
        stage.setPointerCapture(ev.pointerId);
        state.dragging = state.scale > 1.01;
        state.lastX = ev.clientX;
        state.lastY = ev.clientY;
        if (state.dragging) stage.classList.add("is-panning");
      });
      stage.addEventListener("pointermove", function (ev) {
        if (!state.dragging) return;
        state.x += ev.clientX - state.lastX;
        state.y += ev.clientY - state.lastY;
        state.lastX = ev.clientX;
        state.lastY = ev.clientY;
        applyTransform();
      });
      function endDrag() {
        state.dragging = false;
        stage.classList.remove("is-panning");
      }
      stage.addEventListener("pointerup", endDrag);
      stage.addEventListener("pointercancel", endDrag);

      stage.addEventListener("touchstart", function (ev) {
        if (ev.touches.length === 2) {
          state.pinchStart = touchDist(ev.touches);
          state.pinchScale = state.scale;
        }
      }, { passive: true });
      stage.addEventListener("touchmove", function (ev) {
        if (ev.touches.length === 2 && state.pinchStart) {
          ev.preventDefault();
          const dist = touchDist(ev.touches);
          state.scale = clamp(state.pinchScale * (dist / state.pinchStart), 1, 6);
          if (state.scale === 1) { state.x = 0; state.y = 0; }
          applyTransform();
        }
      }, { passive: false });
      stage.addEventListener("touchend", function () {
        state.pinchStart = 0;
      });

      view.addEventListener("load", function () {
        fitImage();
        resetView();
      });
      window.addEventListener("resize", function () {
        if (root.hidden) return;
        fitImage();
        applyTransform();
      });

      function iconBtn(text, label) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = text;
        btn.setAttribute("aria-label", label);
        return btn;
      }

      function fitImage() {
        const sw = stage.clientWidth;
        const sh = stage.clientHeight;
        const nw = view.naturalWidth || 1;
        const nh = view.naturalHeight || 1;
        state.fit = Math.min(sw / nw, sh / nh, 1) * 0.92;
        view.style.width = nw + "px";
        view.style.height = nh + "px";
      }

      function resetView() {
        state.scale = 1;
        state.x = 0;
        state.y = 0;
        applyTransform();
      }

      function zoomBy(delta) {
        state.scale = clamp(state.scale + delta, 1, 6);
        if (state.scale === 1) { state.x = 0; state.y = 0; }
        applyTransform();
      }

      function applyTransform() {
        const s = state.fit * state.scale;
        view.style.transform = "translate(-50%, -50%) translate(" + state.x + "px, " + state.y + "px) scale(" + s + ")";
      }

      function show(photo) {
        meta.textContent = creditLine(photo, index);
        view.alt = unnamed()
          ? "Sculpture photograph, " + neutralLabel(photo, index).toLowerCase() + ", shown before the work is named"
          : title + " — " + photo.caption;
        if (view.getAttribute("src") !== photo.url) view.src = photo.url;
        if (view.complete && view.naturalWidth) {
          fitImage();
          resetView();
        }
      }

      active = {
        reveal: function () {
          Array.prototype.forEach.call(thumbs.children, function (btn, i) {
            const photo = photos[i];
            btn.setAttribute("aria-label", photo.label);
            const label = btn.querySelector("span");
            if (label) label.textContent = photo.label;
          });
          if (scanPane) {
            const note = scanPane.querySelector(".sv-scan-note");
            if (note) note.textContent = config.scan.note || "";
            const frameEl = scanPane.querySelector("iframe");
            if (frameEl) {
              frameEl.title = title + " 3D scan";
              frameEl.setAttribute("aria-label", frameEl.title);
            }
          }
          showPhoto(index);
        },
        destroy: function () {
          document.removeEventListener("keydown", onKey);
          closeLightbox();
        },
      };

      if (pendingReveal) active.reveal();

      return {
        root: root,
        zoomBy: zoomBy,
        show: show,
        open: function (photo) {
          root.hidden = false;
          document.body.classList.add("sv-lightbox-open");
          show(photo);
          closeBtn.focus();
        },
        close: function () {
          root.hidden = true;
          document.body.classList.remove("sv-lightbox-open");
          resetView();
        },
      };
    }
  }

  function el(tag, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function rotateIcon() {
    return '<svg class="sv-rotate-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 12a8 8 0 1 1-2.2-5.5"/><path d="M20 4v5h-5"/></svg>';
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function touchDist(touches) {
    const a = touches[0];
    const b = touches[1];
    const dx = a.clientX - b.clientX;
    const dy = a.clientY - b.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }
})();
