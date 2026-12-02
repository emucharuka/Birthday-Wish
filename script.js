(function () {
  const cfg = window.BIRTHDAY_CONFIG || {};

  // ============================================================
  // 1. POPULATE PERSONALIZED CONTENT
  // ============================================================
  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el && value) el.textContent = value;
  };

  setText("gate-name", cfg.envelopeName || cfg.herName);
  setText("hero-name", cfg.herName);
  setText("footer-name", cfg.envelopeName || cfg.herName);
  setText("occasion-badge", cfg.occasionDate);
  setText("hero-subtitle", cfg.heroSubtitle);
  setText("letter-title", cfg.letterTitle);
  setText("signoff-name", cfg.yourName);
  setText("secret-wish-title", cfg.secretWishTitle);
  setText("secret-wish-message", cfg.secretWishMessage);

  if (cfg.herName) {
    document.title = `For ${cfg.envelopeName || cfg.herName} — Happy Birthday ${cfg.herName} ♥`;
  }

  const letterBody = document.getElementById("letter-body");
  if (letterBody && Array.isArray(cfg.letterParagraphs)) {
    letterBody.innerHTML = "";
    cfg.letterParagraphs.forEach((p) => {
      const el = document.createElement("p");
      el.textContent = p;
      letterBody.appendChild(el);
    });
  }

  // Reasons flip cards
  const reasonsGrid = document.getElementById("reasons-grid");
  if (reasonsGrid && Array.isArray(cfg.reasons)) {
    cfg.reasons.forEach((item) => {
      const card = document.createElement("div");
      card.className = "flip-card";
      card.innerHTML = `
        <div class="flip-card-inner">
          <div class="flip-card-front">
            <h3>${escapeHtml(item.front)}</h3>
            <span>Tap to reveal ♥</span>
          </div>
          <div class="flip-card-back">
            <p>${escapeHtml(item.back)}</p>
          </div>
        </div>
      `;
      card.addEventListener("click", () => card.classList.toggle("flipped"));
      reasonsGrid.appendChild(card);
    });
  }

  // ============================================================
  // 2. CANVAS PARTICLES (FLOATING PETALS + CONFETTI BURSTS)
  // ============================================================
  const canvas = document.getElementById("particles-canvas");
  const ctx = canvas.getContext("2d");
  let petals = [];
  let confetti = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function createPetal() {
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      size: 4 + Math.random() * 6,
      speedY: 0.5 + Math.random() * 1.1,
      speedX: (Math.random() - 0.5) * 0.6,
      opacity: 0.25 + Math.random() * 0.45,
      color: Math.random() > 0.35 ? "#f47296" : "#f5c97b",
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.03
    };
  }

  for (let i = 0; i < 36; i++) {
    const p = createPetal();
    p.y = Math.random() * canvas.height;
    petals.push(p);
  }

  function launchConfetti(count = 90) {
    const colors = ["#f47296", "#fbc2d3", "#f5c97b", "#ffffff", "#ff8fab"];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 7;
      confetti.push({
        x: canvas.width / 2,
        y: canvas.height / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        life: 1,
        decay: 0.008 + Math.random() * 0.008,
        rotation: Math.random() * Math.PI * 2
      });
    }
  }

  function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Ambient floating petals
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.y += p.speedY;
      p.x += p.speedX + Math.sin(p.angle) * 0.3;
      p.angle += p.spin;

      if (p.y > canvas.height + 20) {
        petals[i] = createPetal();
      }

      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Confetti bursts
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.x += c.vx;
      c.y += c.vy;
      c.vy += 0.14;
      c.life -= c.decay;
      c.rotation += 0.1;

      if (c.life <= 0) {
        confetti.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = c.life;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rotation);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.6);
      ctx.restore();
    }

    requestAnimationFrame(animateParticles);
  }
  animateParticles();

  // ============================================================
  // 3. FLOWER KEYPAD PASSCODE GATE
  // ============================================================
  const envelopeGate = document.getElementById("envelope-gate");
  const mainContent = document.getElementById("main-content");
  const musicBtn = document.getElementById("music-toggle");
  const pinDotsWrap = document.getElementById("pin-dots");
  const keypadGrid = document.getElementById("keypad-grid");
  const passcodeHint = document.getElementById("passcode-hint");
  const passcodeError = document.getElementById("passcode-error");

  const expectedPin = String(cfg.passcode || "").trim();
  let enteredPin = "";
  let isUnlocked = !expectedPin;

  if (passcodeHint && cfg.passcodeHint) {
    passcodeHint.textContent = cfg.passcodeHint;
  }

  function renderPinDots() {
    if (!pinDotsWrap) return;
    pinDotsWrap.innerHTML = "";
    for (let i = 0; i < expectedPin.length; i++) {
      const dot = document.createElement("span");
      dot.className = `pin-dot${i < enteredPin.length ? " filled" : ""}`;
      pinDotsWrap.appendChild(dot);
    }
  }

  function unlockWish() {
    if (isUnlocked && !envelopeGate.classList.contains("opening")) {
      // Allow immediate unlock if no pin
    }
    isUnlocked = true;
    launchConfetti(110);
    if (!isPlaying) toggleMusic();

    setTimeout(() => {
      envelopeGate.classList.add("opening");
      mainContent.classList.remove("hidden");
      musicBtn.classList.remove("hidden");
      observeReveals();
      startShowcase();
    }, 350);
  }

  function handlePinKey(key) {
    if (isUnlocked) return;
    if (passcodeError) passcodeError.classList.add("hidden");

    if (key === "back") {
      enteredPin = enteredPin.slice(0, -1);
      renderPinDots();
      return;
    }

    if (enteredPin.length >= expectedPin.length) return;
    enteredPin += key;
    renderPinDots();

    if (enteredPin.length === expectedPin.length) {
      if (enteredPin === expectedPin) {
        unlockWish();
      } else {
        if (passcodeError) passcodeError.classList.remove("hidden");
        if (pinDotsWrap) {
          pinDotsWrap.classList.remove("shake");
          void pinDotsWrap.offsetWidth;
          pinDotsWrap.classList.add("shake");
        }
        setTimeout(() => {
          enteredPin = "";
          renderPinDots();
        }, 450);
      }
    }
  }

  if (isUnlocked) {
    unlockWish();
  } else {
    renderPinDots();
  }

  if (keypadGrid) {
    keypadGrid.addEventListener("click", (e) => {
      const btn = e.target.closest(".key-btn");
      if (!btn) return;
      handlePinKey(btn.dataset.key);
    });
  }

  document.addEventListener("keydown", (e) => {
    if (isUnlocked) return;
    if (/^[0-9]$/.test(e.key)) {
      handlePinKey(e.key);
    } else if (e.key === "Backspace") {
      handlePinKey("back");
    }
  });

  // ============================================================
  // 4. MUSIC PLAYER (CUSTOM MP3 OR BUILT-IN MUSIC BOX)
  // ============================================================
  const bgAudio = document.getElementById("bg-audio");
  const musicLabel = musicBtn.querySelector(".music-label");
  let isPlaying = false;
  let audioCtx = null;
  let melodyTimer = null;

  if (cfg.customMusicSrc) {
    bgAudio.src = cfg.customMusicSrc;
    bgAudio.volume = 1.0;
  }

  // Gentle "Happy Birthday" music-box notes (Hz, duration beats)
  const melody = [
    [261.63, 0.35], [261.63, 0.25], [293.66, 0.6], [261.63, 0.6], [349.23, 0.6], [329.63, 1.1],
    [261.63, 0.35], [261.63, 0.25], [293.66, 0.6], [261.63, 0.6], [392.0, 0.6], [349.23, 1.1],
    [261.63, 0.35], [261.63, 0.25], [523.25, 0.6], [440.0, 0.6], [349.23, 0.6], [329.63, 0.6], [293.66, 1.0],
    [466.16, 0.35], [466.16, 0.25], [440.0, 0.6], [349.23, 0.6], [392.0, 0.6], [349.23, 1.2]
  ];
  let noteIndex = 0;

  function playNextNote() {
    if (!isPlaying || !audioCtx) return;
    const [freq, dur] = melody[noteIndex];
    const now = audioCtx.currentTime;

    // Warm triangle-wave music-box voice with gentle low-pass warmth
    const osc = audioCtx.createOscillator();
    const sub = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    sub.type = "sine";
    sub.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2600, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.15);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    sub.start(now);
    osc.stop(now + dur * 1.2);
    sub.stop(now + dur * 1.2);

    noteIndex = (noteIndex + 1) % melody.length;
    melodyTimer = setTimeout(playNextNote, dur * 780);
  }

  function toggleMusic() {
    isPlaying = !isPlaying;
    musicBtn.classList.toggle("playing", isPlaying);
    musicLabel.textContent = isPlaying ? "Pause Music" : "Play Music";

    if (cfg.customMusicSrc) {
      if (isPlaying) bgAudio.play().catch(() => {});
      else bgAudio.pause();
      return;
    }

    if (isPlaying) {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      playNextNote();
    } else {
      clearTimeout(melodyTimer);
    }
  }

  musicBtn.addEventListener("click", toggleMusic);

  // ============================================================
  // 5. FRONT-PAGE FEATURED MEMORY SHOWCASE + FULL GALLERY
  // ============================================================
  let mediaItems = Array.isArray(cfg.mediaItems) ? [...cfg.mediaItems] : [];
  let activeFilter = "all";
  let filteredItems = [];
  let currentLightboxIndex = 0;

  // Featured reel on the front page: 3 video clips + first 5 photos
  const featuredVideos = mediaItems.filter((m) => m.type === "video").slice(0, 3);
  const featuredPhotos = mediaItems.filter((m) => m.type === "image").slice(0, 5);
  const showcaseItems = [];
  const maxLen = Math.max(featuredVideos.length, featuredPhotos.length);
  for (let i = 0; i < maxLen; i++) {
    if (featuredVideos[i]) showcaseItems.push(featuredVideos[i]);
    if (featuredPhotos[i]) showcaseItems.push(featuredPhotos[i]);
  }

  let showcaseIndex = 0;
  let showcaseTimer = null;
  let collageTimers = [];
  const collageStage = document.getElementById("collage-stage");
  const collageGrid = document.getElementById("collage-grid");
  const collagePolaroids = document.getElementById("collage-polaroids");
  const montageHeart = document.getElementById("montage-heart");
  const reelAmbientBg = document.getElementById("reel-ambient-bg");
  const replayReelBtn = document.getElementById("replay-reel-btn");
  const showcaseMedia = document.getElementById("showcase-media");
  const showcaseCaption = document.getElementById("showcase-caption");
  const showcaseDots = document.getElementById("showcase-dots");
  const showcasePrev = document.getElementById("showcase-prev");
  const showcaseNext = document.getElementById("showcase-next");

  function clearCollageTimers() {
    collageTimers.forEach((t) => clearTimeout(t));
    collageTimers = [];
    clearTimeout(showcaseTimer);
  }

  function renderShowcaseDots() {
    if (!showcaseDots) return;
    showcaseDots.innerHTML = "";
    showcaseItems.forEach((_, idx) => {
      const dot = document.createElement("button");
      dot.className = `showcase-dot${idx === showcaseIndex ? " active" : ""}`;
      dot.setAttribute("aria-label", `Memory ${idx + 1}`);
      dot.addEventListener("click", () => {
        showMontageMode();
        goToShowcase(idx);
      });
      showcaseDots.appendChild(dot);
    });
  }

  function showMontageMode() {
    if (collageStage) collageStage.classList.add("hidden");
    if (showcaseMedia) showcaseMedia.classList.remove("hidden");
    if (montageHeart) montageHeart.classList.remove("hidden");
  }

  function renderShowcaseItem() {
    if (!showcaseMedia || !showcaseItems.length) return;
    clearTimeout(showcaseTimer);

    const item = showcaseItems[showcaseIndex];
    showcaseMedia.innerHTML = "";
    if (showcaseCaption) showcaseCaption.textContent = item.caption || "Happy Birthday Suduu";
    if (reelAmbientBg) {
      const bgSrc = item.type === "image" ? item.src : (featuredPhotos[0] && featuredPhotos[0].src) || "";
      if (bgSrc) reelAmbientBg.style.backgroundImage = `url("${bgSrc}")`;
    }

    if (item.type === "video") {
      const vid = document.createElement("video");
      vid.src = item.src;
      vid.autoplay = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.addEventListener("ended", () => goToShowcase(showcaseIndex + 1));
      showcaseMedia.appendChild(vid);
      showcaseTimer = setTimeout(() => goToShowcase(showcaseIndex + 1), 11000);
    } else {
      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.caption || "Our Memory";
      showcaseMedia.appendChild(img);
      showcaseTimer = setTimeout(() => goToShowcase(showcaseIndex + 1), 4500);
    }

    renderShowcaseDots();
  }

  function goToShowcase(idx) {
    if (!showcaseItems.length) return;
    showcaseIndex = (idx + showcaseItems.length) % showcaseItems.length;
    renderShowcaseItem();
  }

  function startShowcase() {
    if (!showcaseItems.length) return;
    clearCollageTimers();
    showcaseIndex = 0;

    // Phase 1: Animated Scrapbook Collage Wall (like the reference reel)
    const allPhotos = mediaItems.filter((m) => m.type === "image");
    const wallCount = window.innerWidth <= 720 ? 9 : 8;
    const wallPhotos = allPhotos.slice(0, wallCount);
    const polaroidPhotos = allPhotos.slice(wallCount, wallCount + 2);

    if (collageStage && collageGrid && collagePolaroids && wallPhotos.length) {
      collageStage.classList.remove("hidden");
      collageStage.style.opacity = "1";
      showcaseMedia.classList.add("hidden");
      if (montageHeart) montageHeart.classList.add("hidden");
      if (showcaseCaption) showcaseCaption.textContent = "Happy Birthday Suduu";

      collageGrid.innerHTML = "";
      collagePolaroids.innerHTML = "";
      renderShowcaseDots();

      wallPhotos.forEach((photo, idx) => {
        const tile = document.createElement("div");
        tile.className = "collage-tile";
        tile.innerHTML = `<img src="${photo.src}" alt="Memory" />`;
        collageGrid.appendChild(tile);

        collageTimers.push(
          setTimeout(() => tile.classList.add("in"), 250 + idx * 450)
        );
      });

      polaroidPhotos.forEach((photo, idx) => {
        const pol = document.createElement("div");
        pol.className = `mini-polaroid pos-${idx + 1}`;
        pol.innerHTML = `<img src="${photo.src}" alt="Memory" />`;
        collagePolaroids.appendChild(pol);

        collageTimers.push(
          setTimeout(() => pol.classList.add("in"), 4600 + idx * 900)
        );
      });

      // Transition to Phase 2: Full-frame beat montage
      collageTimers.push(
        setTimeout(() => {
          collageStage.style.opacity = "0";
          collageTimers.push(
            setTimeout(() => {
              showMontageMode();
              renderShowcaseItem();
            }, 600)
          );
        }, 7200)
      );
    } else {
      showMontageMode();
      renderShowcaseItem();
    }
  }

  if (showcasePrev) {
    showcasePrev.addEventListener("click", () => {
      clearCollageTimers();
      showMontageMode();
      goToShowcase(showcaseIndex - 1);
    });
  }
  if (showcaseNext) {
    showcaseNext.addEventListener("click", () => {
      clearCollageTimers();
      showMontageMode();
      goToShowcase(showcaseIndex + 1);
    });
  }
  if (replayReelBtn) {
    replayReelBtn.addEventListener("click", startShowcase);
  }

  const galleryGrid = document.getElementById("gallery-grid");
  const galleryEmpty = document.getElementById("gallery-empty");
  const filterBtns = document.querySelectorAll(".filter-btn");

  function renderGallery() {
    if (!galleryGrid || !galleryEmpty) return;
    filteredItems = mediaItems.filter((item) =>
      activeFilter === "all" ? true : item.type === activeFilter
    );

    galleryGrid.innerHTML = "";
    if (filteredItems.length === 0) {
      galleryEmpty.classList.remove("hidden");
      return;
    }
    galleryEmpty.classList.add("hidden");

    filteredItems.forEach((item, index) => {
      const card = document.createElement("article");
      card.className = "media-card";
      card.tabIndex = 0;

      const thumbContent =
        item.type === "video"
          ? `<video src="${item.src}" muted playsinline preload="metadata"></video>
             <div class="video-badge" aria-hidden="true">&#9658;</div>`
          : `<img src="${item.src}" alt="${escapeHtml(item.caption || "Memory")}" loading="lazy" />`;

      card.innerHTML = `
        <div class="media-thumb-wrap">${thumbContent}</div>
        <div class="media-meta">
          <p class="media-caption">${escapeHtml(item.caption || "Our Memory")}</p>
          ${item.date ? `<span class="media-date">${escapeHtml(item.date)}</span>` : ""}
        </div>
      `;

      card.addEventListener("click", () => openLightbox(index));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(index);
        }
      });

      galleryGrid.appendChild(card);
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      renderGallery();
    });
  });

  renderGallery();

  // ============================================================
  // 6. LIGHTBOX MODAL
  // ============================================================
  const lightbox = document.getElementById("lightbox");
  const lightboxMediaWrap = document.getElementById("lightbox-media-wrap");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxDate = document.getElementById("lightbox-date");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");

  function openLightbox(index) {
    currentLightboxIndex = index;
    updateLightbox();
    lightbox.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.add("hidden");
    lightboxMediaWrap.innerHTML = "";
    document.body.style.overflow = "";
  }

  function updateLightbox() {
    const item = filteredItems[currentLightboxIndex];
    if (!item) return;

    lightboxMediaWrap.innerHTML =
      item.type === "video"
        ? `<video src="${item.src}" controls autoplay playsinline></video>`
        : `<img src="${item.src}" alt="${escapeHtml(item.caption || "Memory")}" />`;

    lightboxCaption.textContent = item.caption || "";
    lightboxDate.textContent = item.date || "";
  }

  function showNext() {
    if (!filteredItems.length) return;
    currentLightboxIndex = (currentLightboxIndex + 1) % filteredItems.length;
    updateLightbox();
  }

  function showPrev() {
    if (!filteredItems.length) return;
    currentLightboxIndex =
      (currentLightboxIndex - 1 + filteredItems.length) % filteredItems.length;
    updateLightbox();
  }

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxNext.addEventListener("click", showNext);
  lightboxPrev.addEventListener("click", showPrev);

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (lightbox.classList.contains("hidden")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") showNext();
    if (e.key === "ArrowLeft") showPrev();
  });

  // ============================================================
  // 7. INTERACTIVE BIRTHDAY CAKE
  // ============================================================
  const candles = document.getElementById("candles");
  const blowBtn = document.getElementById("blow-candles-btn");
  const cakeStage = document.getElementById("cake-stage");
  const secretWish = document.getElementById("secret-wish");
  const cakeInstruction = document.getElementById("cake-instruction");
  let candlesOut = false;

  function blowOutCandles() {
    if (candlesOut) return;
    candlesOut = true;
    candles.classList.add("blown-out");
    blowBtn.textContent = "Wish Made ♥";
    blowBtn.disabled = true;
    cakeInstruction.textContent = "Happy Birthday! May all your dreams come true.";
    secretWish.classList.remove("hidden");
    launchConfetti(140);
  }

  blowBtn.addEventListener("click", blowOutCandles);
  cakeStage.addEventListener("click", blowOutCandles);
  cakeStage.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      blowOutCandles();
    }
  });

  // ============================================================
  // 8. LIVE LOVE COUNTER (SINCE 2026-02-04) & SCROLL REVEAL
  // ============================================================
  const startDate = new Date("2026-02-04T00:00:00");
  const cntDays = document.getElementById("cnt-days");
  const cntHours = document.getElementById("cnt-hours");
  const cntMins = document.getElementById("cnt-mins");
  const cntSecs = document.getElementById("cnt-secs");

  function updateLoveCounter() {
    if (!cntDays) return;
    const diff = Math.max(0, Date.now() - startDate.getTime());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    cntDays.textContent = String(days);
    cntHours.textContent = String(hours).padStart(2, "0");
    cntMins.textContent = String(mins).padStart(2, "0");
    cntSecs.textContent = String(secs).padStart(2, "0");
  }

  updateLoveCounter();
  setInterval(updateLoveCounter, 1000);

  function observeReveals() {
    const reveals = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      reveals.forEach((el) => el.classList.add("visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    reveals.forEach((el) => observer.observe(el));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
})();
