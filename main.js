/**
 * NOCTIS — Main Application Script
 * Handles preloading, sequential frame decoding, single-rAF scroll-scrubbed
 * canvas rendering, HUD telemetry, word/line reveals, headlight cursor,
 * dismantle callouts, and lineup accordion.
 */

(() => {
  'use strict';

  const cfg = window.NOCTIS_CONFIG;
  if (!cfg) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

  const clamp = (val, min, max) => Math.min(Math.max(val, min), max);
  const lerp = (a, b, t) => a + (b - a) * t;
  const padNum = (n, len) => String(n).padStart(len, '0');

  const isMobileViewport = () => window.innerWidth < cfg.mobileBreakpoint;

  function buildFrameUrl(seqCfg, oneBasedIndex, mobile) {
    const template = mobile ? seqCfg.mobilePath : seqCfg.desktopPath;
    return template.replace('{index}', padNum(oneBasedIndex, seqCfg.padLength));
  }

  /* ========================================================================
     1. SECTION HEIGHTS & INITIAL DOM HYDRATION
     ======================================================================== */
  const heroSection = document.getElementById('hero');
  const statementSection = document.getElementById('statement');
  const dismantleSection = document.getElementById('dismantle');
  const lineupSection = document.getElementById('lineup');
  const reserveSection = document.getElementById('reserve');

  if (!prefersReducedMotion) {
    heroSection.style.height = `${cfg.sections.hero.heightVh}vh`;
    statementSection.style.minHeight = `${cfg.sections.statement.heightVh}vh`;
    dismantleSection.style.height = `${cfg.sections.dismantle.heightVh}vh`;
    lineupSection.style.minHeight = `${cfg.sections.lineup.heightVh}vh`;
    reserveSection.style.minHeight = `${cfg.sections.reserve.heightVh}vh`;
  }

  // Split Statement headline into per-word spans for scroll-driven opacity
  const statementTextEl = document.getElementById('statement-text');
  const statementWords = [];
  if (statementTextEl) {
    const rawWords = statementTextEl.textContent.trim().split(/\s+/);
    statementTextEl.textContent = '';
    rawWords.forEach((word) => {
      const span = document.createElement('span');
      span.className = 'statement-word';
      span.textContent = word;
      statementTextEl.appendChild(span);
      statementWords.push(span);
    });
  }

  // Build Dismantle callouts from config.js
  const dismantleLinesSvg = document.getElementById('dismantle-lines');
  const dismantleNodesEl = document.getElementById('dismantle-nodes');
  const calloutEls = [];

  if (dismantleLinesSvg && dismantleNodesEl) {
    const svgNS = 'http://www.w3.org/2000/svg';
    cfg.sections.dismantle.callouts.forEach((c) => {
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', String(c.dotX));
      line.setAttribute('y1', String(c.dotY));
      line.setAttribute('x2', String(c.labelX));
      line.setAttribute('y2', String(c.labelY));
      line.setAttribute('class', 'dismantle-line');
      dismantleLinesSvg.appendChild(line);

      const dot = document.createElement('span');
      dot.className = 'dismantle-dot';
      dot.style.left = `${c.dotX}%`;
      dot.style.top = `${c.dotY}%`;
      dot.setAttribute('aria-hidden', 'true');
      dismantleNodesEl.appendChild(dot);

      const card = document.createElement('div');
      card.className = 'dismantle-label-card';
      card.style.left = `${c.labelX}%`;
      card.style.top = `${c.labelY}%`;

      const title = document.createElement('div');
      title.className = 'dismantle-label-title mono';
      title.textContent = c.label;

      const detail = document.createElement('p');
      detail.className = 'dismantle-label-detail';
      detail.textContent = c.detail;

      card.appendChild(title);
      card.appendChild(detail);
      dismantleNodesEl.appendChild(card);

      calloutEls.push({ config: c, line, dot, card });
    });
  }

  /* ========================================================================
     2. LINEUP ACCORDION (HYDRATED FROM CONFIG.JS)
     ======================================================================== */
  const accordionEl = document.getElementById('lineup-accordion');
  const slides = [];
  let activeSlideIdx = 0;
  let hoverDebounceTimer = null;

  function setActiveSlide(nextIdx, focusTrigger = false) {
    if (nextIdx === activeSlideIdx && !focusTrigger) return;
    activeSlideIdx = nextIdx;

    slides.forEach((slide, idx) => {
      const isOpen = idx === activeSlideIdx;
      slide.root.classList.toggle('is-open', isOpen);
      slide.trigger.setAttribute('aria-expanded', String(isOpen));
      slide.root.dataset.cursor = isOpen ? 'CONFIGURE' : 'OPEN';
      slide.trigger.dataset.cursor = isOpen ? 'CONFIGURE' : 'OPEN';

      // Re-trigger drive-in animation cleanly when opening on desktop
      if (isOpen && !prefersReducedMotion) {
        slide.img.style.animation = 'none';
        void slide.img.offsetWidth;
        slide.img.style.animation = '';
      }

      if (isOpen && focusTrigger) {
        slide.trigger.focus();
      }
    });
  }

  function openReservationForModel(modelName) {
    const reserveBtn = document.getElementById('reserve-button');
    const reservePanel = document.getElementById('reserve-panel');
    const reserveModelSelect = document.getElementById('reserve-model');
    if (reserveModelSelect) {
      reserveModelSelect.value = modelName;
    }
    if (reservePanel && reservePanel.hidden) {
      reservePanel.hidden = false;
      if (reserveBtn) reserveBtn.setAttribute('aria-expanded', 'true');
    }
    reserveSection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  if (accordionEl) {
    cfg.lineup.forEach((item, idx) => {
      const slide = document.createElement('article');
      slide.className = `lineup-slide${idx === 0 ? ' is-open' : ''}`;
      slide.dataset.modelId = item.id;
      slide.dataset.cursor = idx === 0 ? 'CONFIGURE' : 'OPEN';

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'slide-trigger';
      trigger.setAttribute('aria-expanded', String(idx === 0));
      trigger.setAttribute('aria-controls', `slide-panel-${item.id}`);
      trigger.dataset.cursor = idx === 0 ? 'CONFIGURE' : 'OPEN';

      const numSpan = document.createElement('span');
      numSpan.className = 'slide-number mono';
      numSpan.textContent = item.number;

      const closedName = document.createElement('span');
      closedName.className = 'slide-closed-name mono';
      closedName.textContent = item.name;

      trigger.appendChild(numSpan);
      trigger.appendChild(closedName);

      // Media wrapper
      const media = document.createElement('div');
      media.className = 'slide-media';

      const img = document.createElement('img');
      img.className = 'slide-car-img';
      img.src = item.image;
      img.alt = item.alt;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 1600;
      img.height = 900;
      img.addEventListener('error', () => {
        if (item.fallbackImage && !img.dataset.fallbackApplied) {
          img.dataset.fallbackApplied = '1';
          img.src = item.fallbackImage;
        }
      });
      media.appendChild(img);

      // Open details panel
      const panel = document.createElement('div');
      panel.id = `slide-panel-${item.id}`;
      panel.className = 'slide-panel';

      const top = document.createElement('div');
      top.className = 'slide-panel-top';
      const title = document.createElement('h3');
      title.className = 'slide-model-title display-type';
      title.textContent = item.name;
      top.appendChild(title);

      const bottom = document.createElement('div');
      bottom.className = 'slide-panel-bottom';

      const tagline = document.createElement('p');
      tagline.className = 'slide-tagline slide-reveal-item';
      tagline.textContent = item.tagline;

      const specsRow = document.createElement('div');
      specsRow.className = 'slide-specs-row slide-reveal-item';
      item.specs.forEach((s) => {
        const cell = document.createElement('div');
        const lbl = document.createElement('span');
        lbl.className = 'slide-spec-label mono';
        lbl.textContent = s.label;
        const val = document.createElement('span');
        val.className = 'slide-spec-value mono';
        val.textContent = s.value;
        cell.appendChild(lbl);
        cell.appendChild(val);
        specsRow.appendChild(cell);
      });

      const actionsRow = document.createElement('div');
      actionsRow.className = 'slide-actions-row slide-reveal-item';

      const swatchesWrap = document.createElement('div');
      swatchesWrap.className = 'slide-swatches';
      const swatchNameEl = document.createElement('span');
      swatchNameEl.className = 'swatch-name mono';
      swatchNameEl.textContent = item.swatches[0].name;

      item.swatches.forEach((sw, swIdx) => {
        const swBtn = document.createElement('button');
        swBtn.type = 'button';
        swBtn.className = `swatch-btn${swIdx === 0 ? ' is-active' : ''}`;
        swBtn.style.backgroundColor = sw.hex;
        swBtn.setAttribute('aria-label', `${item.name} finish: ${sw.name}`);
        swBtn.setAttribute('aria-pressed', String(swIdx === 0));
        swBtn.dataset.cursor = 'CONFIGURE';
        swBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          swatchesWrap.querySelectorAll('.swatch-btn').forEach((b, bIdx) => {
            const active = bIdx === swIdx;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });
          swatchNameEl.textContent = sw.name;
        });
        swatchesWrap.appendChild(swBtn);
      });
      swatchesWrap.appendChild(swatchNameEl);

      const cfgLink = document.createElement('a');
      cfgLink.href = '#reserve';
      cfgLink.className = 'configure-link mono';
      cfgLink.textContent = 'Configure \u2192';
      cfgLink.dataset.cursor = 'CONFIGURE';
      cfgLink.addEventListener('click', (e) => {
        e.preventDefault();
        openReservationForModel(item.name);
      });

      actionsRow.appendChild(swatchesWrap);
      actionsRow.appendChild(cfgLink);

      bottom.appendChild(tagline);
      bottom.appendChild(specsRow);
      bottom.appendChild(actionsRow);

      panel.appendChild(top);
      panel.appendChild(bottom);

      slide.appendChild(trigger);
      slide.appendChild(media);
      slide.appendChild(panel);
      accordionEl.appendChild(slide);

      // Events: hover (desktop, debounced 80ms), click/tap, keyboard arrows
      slide.addEventListener('mouseenter', () => {
        if (isMobileViewport() || !hasFinePointer) return;
        clearTimeout(hoverDebounceTimer);
        hoverDebounceTimer = setTimeout(() => {
          setActiveSlide(idx);
        }, cfg.lineupHoverDelayMs);
      });

      slide.addEventListener('mouseleave', () => {
        clearTimeout(hoverDebounceTimer);
      });

      trigger.addEventListener('click', () => {
        clearTimeout(hoverDebounceTimer);
        setActiveSlide(idx);
      });

      trigger.addEventListener('focus', () => {
        if (!isMobileViewport()) {
          setActiveSlide(idx);
        }
      });

      trigger.addEventListener('keydown', (e) => {
        let next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          next = (idx + 1) % cfg.lineup.length;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          next = (idx - 1 + cfg.lineup.length) % cfg.lineup.length;
        } else if (e.key === 'Home') {
          next = 0;
        } else if (e.key === 'End') {
          next = cfg.lineup.length - 1;
        }
        if (next !== null) {
          e.preventDefault();
          setActiveSlide(next, true);
        }
      });

      slides.push({ root: slide, trigger, img });
    });
  }

  // Footer model links open matching lineup slide before scrolling
  document.querySelectorAll('.footer-list a[data-model]').forEach((link) => {
    link.addEventListener('click', () => {
      const idx = cfg.lineup.findIndex((m) => m.id === link.dataset.model);
      if (idx >= 0) setActiveSlide(idx);
    });
  });

  const discoverGteLink = document.getElementById('discover-gte-link');
  if (discoverGteLink) {
    discoverGteLink.addEventListener('click', () => setActiveSlide(0));
  }

  /* ========================================================================
     3. RESERVE PANEL INTERACTION
     ======================================================================== */
  const reserveButton = document.getElementById('reserve-button');
  const reservePanel = document.getElementById('reserve-panel');
  const reserveModel = document.getElementById('reserve-model');
  const reserveEmail = document.getElementById('reserve-email');
  const reserveStatus = document.getElementById('reserve-status');

  if (reserveButton && reservePanel) {
    reserveButton.addEventListener('click', () => {
      const willOpen = reservePanel.hidden;
      reservePanel.hidden = !willOpen;
      reserveButton.setAttribute('aria-expanded', String(willOpen));
      if (willOpen && reserveEmail) {
        reserveEmail.focus();
      }
    });

    reservePanel.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!reserveEmail.value || !reserveEmail.checkValidity()) {
        reserveStatus.textContent = 'ENTER A VALID EMAIL ADDRESS.';
        reserveEmail.focus();
        return;
      }
      reserveStatus.textContent = `ALLOCATION REGISTERED \u2014 NOCTIS ${reserveModel.value}.`;
      reserveEmail.value = '';
    });
  }

  /* ========================================================================
     4. INTERSECTION OBSERVERS (LINE REVEALS + LINEUP ENTRANCE)
     ======================================================================== */
  const revealTargets = document.querySelectorAll('.reveal-lines, #lineup-accordion');
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.18 }
    );
    revealTargets.forEach((el) => revealObserver.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  }

  /* ========================================================================
     5. NAVIGATION SHOW / HIDE ON SCROLL
     ======================================================================== */
  const navEl = document.getElementById('nav');
  let lastScrollY = window.scrollY;

  function updateNav() {
    const y = window.scrollY;
    if (y > 80 && y > lastScrollY + 4) {
      navEl.classList.add('is-hidden');
    } else if (y < lastScrollY - 4 || y <= 80) {
      navEl.classList.remove('is-hidden');
    }
    lastScrollY = y;
  }

  /* ========================================================================
     6. REDUCED MOTION PATH (STATIC CHAPTERS, NO PINNING)
     ======================================================================== */
  if (prefersReducedMotion) {
    const preloader = document.getElementById('preloader');
    if (preloader) preloader.classList.add('is-done');
    document.body.classList.remove('is-loading');

    const mobile = isMobileViewport();

    // Populate Hero static chapters (0%, 35%, 65%, 100%)
    const heroReduced = document.getElementById('hero-reduced');
    const heroCopy = [
      { title: 'NOCTIS', text: 'The city is asleep.' },
      { title: '02', text: "It doesn't need the city's light." },
      { title: '03', text: 'It brings its own.' },
      { title: 'GT-E', text: '0–100 KM/H 3.1S · 640 KM RANGE · DUAL MOTOR' },
    ];
    if (heroReduced) {
      heroReduced.hidden = false;
      cfg.sequences.hero.reducedMotionFractions.forEach((frac, i) => {
        const frameIdx = Math.round(frac * (cfg.sequences.hero.count - 1)) + 1;
        const card = document.createElement('div');
        card.className = 'reduced-card';

        const img = document.createElement('img');
        img.src = buildFrameUrl(cfg.sequences.hero, frameIdx, mobile);
        img.alt = `NOCTIS GT-E chapter ${i + 1}`;
        img.loading = i === 0 ? 'eager' : 'lazy';

        const meta = document.createElement('div');
        meta.className = 'reduced-card-meta';
        const h = document.createElement('h2');
        h.className = 'display-type section-display-title';
        h.textContent = heroCopy[i].title;
        const p = document.createElement('p');
        p.textContent = heroCopy[i].text;

        meta.appendChild(h);
        meta.appendChild(p);
        card.appendChild(img);
        card.appendChild(meta);
        heroReduced.appendChild(card);
      });
    }

    // Populate Dismantle static first + last frames
    const dismantleReduced = document.getElementById('dismantle-reduced');
    if (dismantleReduced) {
      dismantleReduced.hidden = false;
      const header = document.createElement('h2');
      header.className = 'display-type section-display-title';
      header.textContent = 'Look closer.';
      dismantleReduced.appendChild(header);

      cfg.sequences.dismantle.reducedMotionFractions.forEach((frac, i) => {
        const frameIdx = Math.round(frac * (cfg.sequences.dismantle.count - 1)) + 1;
        const card = document.createElement('div');
        card.className = 'reduced-card';

        const img = document.createElement('img');
        img.src = buildFrameUrl(cfg.sequences.dismantle, frameIdx, mobile);
        img.alt = i === 0 ? 'NOCTIS GT-E assembled vehicle' : 'NOCTIS GT-E exploded engineering view';
        img.loading = 'lazy';
        card.appendChild(img);

        if (i === 1) {
          const specs = document.createElement('div');
          specs.className = 'reduced-card-specs';
          cfg.sections.dismantle.callouts.forEach((c) => {
            const box = document.createElement('div');
            const lbl = document.createElement('div');
            lbl.className = 'mono';
            lbl.style.color = 'var(--xenon)';
            lbl.textContent = c.label;
            const dsc = document.createElement('p');
            dsc.textContent = c.detail;
            box.appendChild(lbl);
            box.appendChild(dsc);
            specs.appendChild(box);
          });
          card.appendChild(specs);
        }
        dismantleReduced.appendChild(card);
      });
    }

    window.addEventListener('scroll', updateNav, { passive: true });
    return;
  }

  /* ========================================================================
     7. CANVAS SEQUENCE MANAGER + SEQUENTIAL PRELOADER
     ======================================================================== */
  document.body.classList.add('is-loading');

  let activeMobileSet = isMobileViewport();
  const heroFrames = new Array(cfg.sequences.hero.count).fill(null);
  const dismantleFrames = new Array(cfg.sequences.dismantle.count).fill(null);

  const heroCanvas = document.getElementById('hero-canvas');
  const heroCtx = heroCanvas.getContext('2d', { alpha: false });
  const dismantleCanvas = document.getElementById('dismantle-canvas');
  const dismantleCtx = dismantleCanvas.getContext('2d', { alpha: false });

  function sizeCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, cfg.maxDpr);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      return true;
    }
    return false;
  }

  function getNearestLoadedFrame(frames, idx) {
    const clamped = clamp(idx, 0, frames.length - 1);
    const direct = frames[clamped];
    if (direct && direct.complete && direct.naturalWidth > 0) return direct;

    for (let offset = 1; offset < frames.length; offset++) {
      const prev = clamped - offset;
      if (prev >= 0 && frames[prev] && frames[prev].complete && frames[prev].naturalWidth > 0) {
        return frames[prev];
      }
      const next = clamped + offset;
      if (next < frames.length && frames[next] && frames[next].complete && frames[next].naturalWidth > 0) {
        return frames[next];
      }
    }
    return null;
  }

  /**
   * Draws an image to canvas:
   * - Landscape screens: cover-fit centered
   * - Portrait screens: contain-fit vertically centered on --asphalt
   */
  function drawSequenceFrame(ctx, canvas, img) {
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.fillStyle = '#07080A';
    ctx.fillRect(0, 0, cw, ch);

    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const isPortrait = ch > cw;

    const scale = isPortrait
      ? Math.min(cw / iw, ch / ih)   // contain-fit
      : Math.max(cw / iw, ch / ih);  // cover-fit

    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;

    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function loadSingleFrame(seqCfg, targetArray, zeroIdx, mobile) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = buildFrameUrl(seqCfg, zeroIdx + seqCfg.startIndex, mobile);

      const finish = () => {
        targetArray[zeroIdx] = img;
        resolve(img);
      };

      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(finish, finish);
        } else {
          finish();
        }
      };
      img.onerror = finish;
    });
  }

  function loadRangeInOrder(seqCfg, targetArray, startZero, endExclusive, mobile, concurrency = 6) {
    let cursor = startZero;
    function worker() {
      if (cursor >= endExclusive) return Promise.resolve();
      const idx = cursor++;
      return loadSingleFrame(seqCfg, targetArray, idx, mobile).then(worker);
    }
    const workers = [];
    for (let i = 0; i < concurrency; i++) {
      workers.push(worker());
    }
    return Promise.all(workers);
  }

  // Preloader flow: Hero frames 1..40 first, then reveal page, then rest of Hero -> Dismantle
  const preloaderEl = document.getElementById('preloader');
  const preloaderBar = document.getElementById('preloader-bar');
  const preloaderPercent = document.getElementById('preloader-percent');

  let heroDrawnFrame = -1;
  let dismantleDrawnFrame = -1;

  function preloadSequences(mobile) {
    const initialCount = Math.min(cfg.preloader.heroInitialBatch, cfg.sequences.hero.count);
    let loadedInitial = 0;
    let cursor = 0;
    const concurrency = 6;

    function updateProgressUI() {
      const ratio = loadedInitial / initialCount;
      const pct = Math.round(ratio * 100);
      if (preloaderBar) preloaderBar.style.transform = `scaleX(${ratio})`;
      if (preloaderPercent) preloaderPercent.textContent = padNum(pct, 3);
    }

    function initialWorker() {
      if (cursor >= initialCount) return Promise.resolve();
      const idx = cursor++;
      return loadSingleFrame(cfg.sequences.hero, heroFrames, idx, mobile).then(() => {
        loadedInitial++;
        updateProgressUI();
        if (idx === 0) {
          sizeCanvas(heroCanvas);
          drawSequenceFrame(heroCtx, heroCanvas, heroFrames[0]);
          heroDrawnFrame = 0;
        }
        return initialWorker();
      });
    }

    const initialWorkers = [];
    for (let i = 0; i < concurrency; i++) {
      initialWorkers.push(initialWorker());
    }

    Promise.all(initialWorkers).then(() => {
      // Flash xenon line brighter briefly, then reveal page
      if (preloaderEl) preloaderEl.classList.add('is-flash');
      setTimeout(() => {
        if (preloaderEl) preloaderEl.classList.add('is-done');
        document.body.classList.remove('is-loading');
      }, 180);

      // Background sequential loading: remaining hero frames, then dismantle frames
      loadRangeInOrder(cfg.sequences.hero, heroFrames, initialCount, cfg.sequences.hero.count, mobile, 6)
        .then(() => loadRangeInOrder(cfg.sequences.dismantle, dismantleFrames, 0, cfg.sequences.dismantle.count, mobile, 6));
    });
  }

  preloadSequences(activeMobileSet);

  /* ========================================================================
     8. FILM GRAIN OVERLAY (OFFSCREEN TILE SHIFTED AT ~8 FPS)
     ======================================================================== */
  const grainCanvas = document.getElementById('film-grain');
  const grainCtx = grainCanvas ? grainCanvas.getContext('2d') : null;
  let grainPattern = null;

  if (grainCanvas && grainCtx) {
    const tile = document.createElement('canvas');
    tile.width = 128;
    tile.height = 128;
    const tctx = tile.getContext('2d');
    const imgData = tctx.createImageData(128, 128);
    const buf = imgData.data;
    for (let i = 0; i < buf.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      buf[i] = v;
      buf[i + 1] = v;
      buf[i + 2] = v;
      buf[i + 3] = 255;
    }
    tctx.putImageData(imgData, 0, 0);
    grainPattern = grainCtx.createPattern(tile, 'repeat');
  }

  function resizeGrainCanvas() {
    if (!grainCanvas) return;
    grainCanvas.width = window.innerWidth;
    grainCanvas.height = window.innerHeight;
  }
  resizeGrainCanvas();

  let lastGrainTime = 0;
  const grainIntervalMs = 1000 / (cfg.grainFps || 8);

  function renderGrain(now) {
    if (!grainCtx || !grainPattern) return;
    if (now - lastGrainTime < grainIntervalMs) return;
    lastGrainTime = now;

    const ox = Math.floor(Math.random() * 128);
    const oy = Math.floor(Math.random() * 128);
    grainCtx.save();
    grainCtx.clearRect(0, 0, grainCanvas.width, grainCanvas.height);
    grainCtx.translate(-ox, -oy);
    grainCtx.fillStyle = grainPattern;
    grainCtx.fillRect(ox, oy, grainCanvas.width + 128, grainCanvas.height + 128);
    grainCtx.restore();
  }

  /* ========================================================================
     9. CUSTOM HEADLIGHT CURSOR (DESKTOP POINTER:FINE ONLY)
     ======================================================================== */
  const cursorEl = document.getElementById('cursor');
  const cursorLabelEl = document.getElementById('cursor-label');
  const cursorActive = hasFinePointer && cursorEl;

  let mouseX = -100;
  let mouseY = -100;
  let cursorX = -100;
  let cursorY = -100;
  let cursorInitialized = false;
  let pressTimer = null;

  if (cursorActive) {
    document.documentElement.classList.add('has-custom-cursor');

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!cursorInitialized) {
        cursorX = mouseX;
        cursorY = mouseY;
        cursorInitialized = true;
        cursorEl.classList.add('is-ready');
      }

      const target = e.target && e.target.closest ? e.target.closest('[data-cursor], a, button') : null;
      if (target) {
        const label = target.dataset.cursor || 'VIEW';
        cursorEl.classList.add('is-action');
        if (cursorLabelEl.textContent !== label) {
          cursorLabelEl.textContent = label;
        }
      } else {
        cursorEl.classList.remove('is-action');
      }
    }, { passive: true });

    window.addEventListener('mousedown', () => {
      cursorEl.classList.add('is-pressed');
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => cursorEl.classList.remove('is-pressed'), 120);
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      cursorEl.classList.remove('is-ready');
      cursorInitialized = false;
    });
  }

  /* ========================================================================
     10. SCROLL PROGRESS CALCULATION & SINGLE RAF LOOP
     ======================================================================== */
  const heroProgressBar = document.getElementById('hero-progress');
  const dismantleProgressBar = document.getElementById('dismantle-progress');
  const heroFadeVeil = document.getElementById('hero-fade-veil');
  const hudChapterNum = document.getElementById('hud-chapter-num');
  const hudSpeed = document.getElementById('hud-speed');
  const hudDistance = document.getElementById('hud-distance');

  const heroChapters = Array.from(document.querySelectorAll('.hero-chapter')).map((el) => {
    const chCfg = cfg.sections.hero.chapters.find((c) => c.id === el.dataset.chapter);
    return { el, cfg: chCfg };
  });

  let heroCurrent = 0;
  let heroTarget = 0;
  let dismantleCurrent = 0;
  let dismantleTarget = 0;
  let lastHeroChapterIdx = '01';

  function getPinnedProgress(wrapper) {
    const rect = wrapper.getBoundingClientRect();
    const scrollable = wrapper.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    return clamp(-rect.top / scrollable, 0, 1);
  }

  function updateHeroHUDAndChapters(progress) {
    // Progress line
    if (heroProgressBar) {
      heroProgressBar.style.transform = `scaleX(${progress})`;
    }

    // Final 5% fade to solid black
    if (heroFadeVeil) {
      const start = cfg.sections.hero.fadeOutStart;
      const end = cfg.sections.hero.fadeOutEnd;
      const fadeOpacity = progress <= start ? 0 : clamp((progress - start) / (end - start), 0, 1);
      heroFadeVeil.style.opacity = String(fadeOpacity);
    }

    // Speed & distance counters
    const hudCfg = cfg.sections.hero.hud;
    const speedVal = Math.round(lerp(hudCfg.speedMin, hudCfg.speedMax, progress));
    const distVal = lerp(hudCfg.distanceMin, hudCfg.distanceMax, progress);

    if (hudSpeed) hudSpeed.textContent = padNum(speedVal, 3);
    if (hudDistance) hudDistance.textContent = distVal.toFixed(1);

    // Chapter visibility & active HUD chapter index
    let activeChapterIndex = lastHeroChapterIdx;
    heroChapters.forEach(({ el, cfg: c }) => {
      if (!c) return;
      const inRange = progress >= c.start && (c.stayAtEnd ? progress <= c.end : progress <= c.end);
      el.classList.toggle('is-active', inRange);
      if (progress >= c.start) {
        activeChapterIndex = c.index;
      }
    });

    if (activeChapterIndex !== lastHeroChapterIdx) {
      lastHeroChapterIdx = activeChapterIndex;
      if (hudChapterNum) hudChapterNum.textContent = activeChapterIndex;
    }
  }

  function updateStatementWords() {
    if (!statementSection || statementWords.length === 0) return;
    const rect = statementSection.getBoundingClientRect();
    const vh = window.innerHeight;
    // Map section entry (top at 85% vh) to centered/past (top at 10% vh)
    const progress = clamp((vh * 0.82 - rect.top) / (vh * 0.72), 0, 1);
    const total = statementWords.length;

    for (let i = 0; i < total; i++) {
      const start = (i / total) * 0.82;
      const span = 0.22;
      const wordProgress = clamp((progress - start) / span, 0, 1);
      statementWords[i].style.opacity = (0.15 + wordProgress * 0.85).toFixed(3);
    }
  }

  function updateDismantleOverlays(progress) {
    if (dismantleProgressBar) {
      dismantleProgressBar.style.transform = `scaleX(${progress})`;
    }

    calloutEls.forEach(({ config: c, line, dot, card }) => {
      const visible = progress >= c.revealAt;
      line.classList.toggle('is-visible', visible);
      dot.classList.toggle('is-visible', visible);
      card.classList.toggle('is-visible', visible);
    });
  }

  function onScroll() {
    updateNav();
    const heroP = getPinnedProgress(heroSection);
    heroTarget = heroP * (cfg.sequences.hero.count - 1);
    updateHeroHUDAndChapters(heroP);

    updateStatementWords();

    const dismantleP = getPinnedProgress(dismantleSection);
    dismantleTarget = dismantleP * (cfg.sequences.dismantle.count - 1);
    updateDismantleOverlays(dismantleP);
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  window.addEventListener('resize', () => {
    resizeGrainCanvas();
    if (sizeCanvas(heroCanvas)) heroDrawnFrame = -1;
    if (sizeCanvas(dismantleCanvas)) dismantleDrawnFrame = -1;

    const nowMobile = isMobileViewport();
    if (nowMobile !== activeMobileSet) {
      activeMobileSet = nowMobile;
      loadRangeInOrder(cfg.sequences.hero, heroFrames, 0, cfg.sequences.hero.count, activeMobileSet, 6);
      loadRangeInOrder(cfg.sequences.dismantle, dismantleFrames, 0, cfg.sequences.dismantle.count, activeMobileSet, 6);
      heroDrawnFrame = -1;
      dismantleDrawnFrame = -1;
    }
    onScroll();
  }, { passive: true });

  // Initial sync
  sizeCanvas(heroCanvas);
  sizeCanvas(dismantleCanvas);
  onScroll();

  // Single requestAnimationFrame loop driving canvas smoothing, cursor lerp, and grain shift
  function tick(now) {
    // 1. Hero canvas
    heroCurrent += (heroTarget - heroCurrent) * cfg.scrollLerp;
    const heroRounded = Math.round(heroCurrent);
    if (heroRounded !== heroDrawnFrame) {
      sizeCanvas(heroCanvas);
      const img = getNearestLoadedFrame(heroFrames, heroRounded);
      if (img) {
        drawSequenceFrame(heroCtx, heroCanvas, img);
        heroDrawnFrame = heroRounded;
      }
    }

    // 2. Dismantle canvas
    dismantleCurrent += (dismantleTarget - dismantleCurrent) * cfg.scrollLerp;
    const dismantleRounded = Math.round(dismantleCurrent);
    if (dismantleRounded !== dismantleDrawnFrame) {
      sizeCanvas(dismantleCanvas);
      const img = getNearestLoadedFrame(dismantleFrames, dismantleRounded);
      if (img) {
        drawSequenceFrame(dismantleCtx, dismantleCanvas, img);
        dismantleDrawnFrame = dismantleRounded;
      }
    }

    // 3. Headlight cursor
    if (cursorActive && cursorInitialized) {
      cursorX += (mouseX - cursorX) * cfg.cursorLerp;
      cursorY += (mouseY - cursorY) * cfg.cursorLerp;
      cursorEl.style.transform = `translate3d(${cursorX.toFixed(2)}px, ${cursorY.toFixed(2)}px, 0)`;
    }

    // 4. Film grain (~8 fps)
    renderGrain(now);

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
