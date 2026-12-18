(() => {
  'use strict';

  const PRODUCTS = {
    'cropped-wool-jacket': {
      id: 'cropped-wool-jacket',
      category: 'OUTERWEAR',
      title: 'Kuro Cropped Box Jacket',
      price: 890,
      color: 'Obsidian Black',
      image: 'assets/look-outerwear.jpg',
      desc: 'Cut from 420gsm double-faced Kyoto virgin wool with hand-pressed seams, concealed horn closure, and articulated sleeves for fluid movement.'
    },
    'brera-blazer': {
      id: 'brera-blazer',
      category: 'TAILORING',
      title: 'Brera Double-Breasted Blazer',
      price: 1120,
      color: 'Roasted Espresso',
      image: 'assets/look-tailoring.jpg',
      desc: 'Architectural full-canvas blazer milled in Biella, featuring an elongated lapel roll, natural roped shoulders, and horn buttons.'
    },
    'ribbed-cashmere-knit': {
      id: 'ribbed-cashmere-knit',
      category: 'KNITWEAR',
      title: 'Sora Sculpted Rib Turtleneck',
      price: 640,
      color: 'Raw Ivory',
      image: 'assets/look-knitwear.jpg',
      desc: 'Whole-garment 5-gauge Inner Mongolian cashmere knit with dropped saddle shoulders and lofty architectural ribbing.'
    },
    'vesper-coat': {
      id: 'vesper-coat',
      category: 'OUTERWEAR',
      title: 'Vesper Pleated Belted Coat',
      price: 1380,
      color: 'Mineral Slate',
      image: 'assets/look-silhouette.jpg',
      desc: 'Full-length silk-wool gabardine trench engineered with deep back knife pleats and an elongated self-tie belt.'
    }
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

  /* -------------------------------------------------------------
   * 0. LIGHT / DARK THEME PREFERENCE
   * ----------------------------------------------------------- */
  const THEME_KEY = 'maison_kova_theme_v1';
  const themeToggle = document.getElementById('themeToggle');
  const mobileThemeToggle = document.getElementById('mobileThemeToggle');
  const mobileThemeText = document.getElementById('mobileThemeText');
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function getInitialTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage read error
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme, notify = false) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#0e0e0d' : '#f5f2ed');
    }
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(isDark));
      const label = themeToggle.querySelector('.theme-toggle__label');
      if (label) label.textContent = isDark ? 'Light' : 'Dark';
    }
    if (mobileThemeText) {
      mobileThemeText.textContent = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage write error
    }
    if (notify) {
      showToast(isDark ? 'Dark mode enabled' : 'Light mode enabled');
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark', true);
  }

  if (themeToggle) themeToggle.addEventListener('click', toggleTheme);
  if (mobileThemeToggle) mobileThemeToggle.addEventListener('click', toggleTheme);

  /* -------------------------------------------------------------
   * 1. RESPONSIVE PARALLAX & SCROLL-DRIVEN ANIMATION ENGINE
   * ----------------------------------------------------------- */
  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('scrollProgress');
  const parallaxEls = Array.from(document.querySelectorAll('[data-parallax]'));
  const imgParallaxEls = Array.from(document.querySelectorAll('[data-img-parallax]'));
  const scrollXEls = Array.from(document.querySelectorAll('[data-scroll-x]'));
  const fadeScrollEls = Array.from(document.querySelectorAll('[data-fade-scroll]'));

  let targetScroll = window.scrollY;
  let currentScroll = window.scrollY;
  let rafId = null;
  let stableWidth = window.innerWidth;
  let stableHeight = window.innerHeight;

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function updateScrollEffects() {
    const isMobileView = isCoarsePointer || stableWidth <= 860;

    // On iOS/Android touch momentum scroll, track scrollY directly to prevent rubbery lag;
    // on desktop fine pointers, apply smooth lerp damping.
    if (isMobileView) {
      currentScroll = targetScroll;
    } else {
      currentScroll += (targetScroll - currentScroll) * 0.14;
      if (Math.abs(targetScroll - currentScroll) < 0.25) {
        currentScroll = targetScroll;
      }
    }

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? clamp(currentScroll / docHeight, 0, 1) : 0;

    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress})`;
    }

    if (header) {
      header.classList.toggle('is-scrolled', currentScroll > 40);
    }

    if (!prefersReducedMotion) {
      const vh = stableHeight;
      const isDesktop = stableWidth > 860;
      const mobileScaleFactor = isMobileView ? 0.55 : 1;

      // Layer parallax (Hero media, headline, lookbook columns, atelier bg)
      parallaxEls.forEach((el) => {
        const speed = parseFloat(el.dataset.parallax || '0') * mobileScaleFactor;
        const baseScale = parseFloat(el.dataset.parallaxScale || '1');
        const isLookCard = el.classList.contains('look-card');
        const isSalonVisual = el.classList.contains('salon__visual');

        // Keep stacked mobile layouts cleanly aligned without vertical card overlap
        if ((isLookCard || isSalonVisual) && !isDesktop) {
          el.style.transform = '';
          return;
        }

        if (el.classList.contains('hero__media') || el.classList.contains('hero__headline-wrap')) {
          const maxShift = isMobileView ? 64 : 160;
          const heroShift = clamp(currentScroll * speed, -maxShift, maxShift);
          const dynamicScale = el.classList.contains('hero__media')
            ? baseScale + Math.min(currentScroll / 2600, 0.06)
            : baseScale;
          el.style.transform = `translate3d(0, ${heroShift.toFixed(2)}px, 0) scale(${dynamicScale.toFixed(4)})`;
        } else {
          const parent = el.parentElement;
          const rect = parent ? parent.getBoundingClientRect() : el.getBoundingClientRect();
          const centerOffset = rect.top + rect.height * 0.5 - vh * 0.5;
          const maxShift = isMobileView ? 56 : 120;
          const shift = clamp(centerOffset * speed * -0.5, -maxShift, maxShift);
          el.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0) scale(${baseScale})`;
        }
      });

      // Inner image parallax inside clipped frames
      imgParallaxEls.forEach((el) => {
        const speed = parseFloat(el.dataset.imgParallax || '0.1') * mobileScaleFactor;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) return;

        const norm = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
        const maxImgShift = isMobileView ? 22 : 40;
        const y = clamp(norm * speed * -170, -maxImgShift, maxImgShift);
        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(1.12)`;
      });

      // Horizontal kinetic marquee tracks
      scrollXEls.forEach((el, idx) => {
        const speed = parseFloat(el.dataset.scrollX || '0') * (isMobileView ? 0.65 : 1);
        const baseOffset = idx === 0 ? -10 : -22;
        const shiftPx = currentScroll * speed;
        el.style.transform = `translate3d(calc(${baseOffset}% + ${shiftPx.toFixed(1)}px), 0, 0)`;
      });

      // Fade out hero metadata & scroll cue on scroll down
      const fadeOpacity = clamp(1 - currentScroll / 240, 0, 1);
      fadeScrollEls.forEach((el) => {
        el.style.opacity = fadeOpacity.toFixed(3);
        el.style.transform = `translate3d(0, ${(currentScroll * 0.1).toFixed(1)}px, 0)`;
      });
    }

    if (!isMobileView && Math.abs(targetScroll - currentScroll) >= 0.25) {
      rafId = requestAnimationFrame(updateScrollEffects);
    } else {
      rafId = null;
    }
  }

  function requestTick() {
    targetScroll = window.scrollY;
    if (!rafId) {
      rafId = requestAnimationFrame(updateScrollEffects);
    }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener(
    'resize',
    () => {
      // Ignore mobile browser URL-bar show/hide height-only resizes to avoid parallax jump
      if (window.innerWidth !== stableWidth) {
        stableWidth = window.innerWidth;
        stableHeight = window.innerHeight;
        requestTick();
      }
    },
    { passive: true }
  );
  updateScrollEffects();

  /* -------------------------------------------------------------
   * 2. SCROLL REVEALS & STICKY SILHOUETTE STUDY
   * ----------------------------------------------------------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  const studyFrames = Array.from(document.querySelectorAll('.study-frame'));
  const studyPanel = document.getElementById('studyPanel');
  const studyIndex = document.getElementById('studyIndex');
  const studyTitle = document.getElementById('studyTitle');
  const studyCopy = document.getElementById('studyCopy');
  const studyWeight = document.getElementById('studyWeight');
  const studyOrigin = document.getElementById('studyOrigin');
  const studyConstruct = document.getElementById('studyConstruct');
  const studyDots = Array.from(document.querySelectorAll('.study__dot'));
  let activeStudyStep = -1;

  function setStudyChapter(stepIdx, frameEl) {
    if (stepIdx === activeStudyStep || !frameEl || !studyPanel) return;
    activeStudyStep = stepIdx;

    studyPanel.classList.add('is-switching');
    setTimeout(() => {
      if (studyIndex) studyIndex.textContent = `0${stepIdx + 1}`;
      if (studyTitle) studyTitle.textContent = frameEl.dataset.title || '';
      if (studyCopy) studyCopy.textContent = frameEl.dataset.copy || '';
      if (studyWeight) studyWeight.textContent = frameEl.dataset.weight || '';
      if (studyOrigin) studyOrigin.textContent = frameEl.dataset.origin || '';
      if (studyConstruct) studyConstruct.textContent = frameEl.dataset.construct || '';
      studyPanel.classList.remove('is-switching');
    }, 130);

    studyDots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === stepIdx);
    });
  }

  if (studyFrames.length && 'IntersectionObserver' in window) {
    const studyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const stepIdx = parseInt(entry.target.dataset.studyStep || '0', 10);
            setStudyChapter(stepIdx, entry.target);
          }
        });
      },
      { threshold: 0.45 }
    );
    studyFrames.forEach((frame) => studyObserver.observe(frame));
  }

  /* -------------------------------------------------------------
   * 3. CATEGORY FILTERING
   * ----------------------------------------------------------- */
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const productCards = Array.from(document.querySelectorAll('.product-card'));

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const category = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      productCards.forEach((card) => {
        const match = category === 'all' || card.dataset.category === category;
        card.classList.toggle('is-hidden', !match);
        if (match) card.classList.add('is-visible');
      });
    });
  });

  /* -------------------------------------------------------------
   * 4. SHOPPING BAG, QUICK VIEW & DRAWERS
   * ----------------------------------------------------------- */
  const STORAGE_KEY = 'maison_kova_bag_v1';
  let bag = [];
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) bag = saved;
  } catch {
    bag = [];
  }

  const bagDrawer = document.getElementById('bagDrawer');
  const bagTrigger = document.getElementById('bagTrigger');
  const bagCount = document.getElementById('bagCount');
  const bagItems = document.getElementById('bagItems');
  const bagSubtotal = document.getElementById('bagSubtotal');
  const shippingText = document.getElementById('shippingText');
  const shippingFill = document.getElementById('shippingFill');
  const checkoutBtn = document.getElementById('checkoutBtn');

  const mobileDrawer = document.getElementById('mobileDrawer');
  const menuToggle = document.getElementById('menuToggle');

  const modal = document.getElementById('quickViewModal');
  const modalImage = document.getElementById('modalImage');
  const modalCategory = document.getElementById('modalCategory');
  const modalTitle = document.getElementById('modalTitle');
  const modalPrice = document.getElementById('modalPrice');
  const modalDesc = document.getElementById('modalDesc');
  const modalAddBtn = document.getElementById('modalAddBtn');
  const sizePills = Array.from(document.querySelectorAll('.size-pill'));
  const toast = document.getElementById('toast');

  let activeModalProductId = null;
  let selectedSize = 'S';
  let toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
  }

  function formatEuro(amount) {
    return `€${amount.toLocaleString('en-US')}`;
  }

  function saveBag() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // Ignore storage quota errors
    }
  }

  function renderBag() {
    const totalCount = bag.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = bag.reduce((sum, item) => {
      const product = PRODUCTS[item.id];
      return sum + (product ? product.price * item.qty : 0);
    }, 0);

    if (bagCount) bagCount.textContent = String(totalCount);
    if (bagSubtotal) bagSubtotal.textContent = formatEuro(totalPrice);

    const threshold = 1000;
    const ratio = clamp((totalPrice / threshold) * 100, 0, 100);
    if (shippingFill) shippingFill.style.width = `${ratio}%`;
    if (shippingText) {
      shippingText.textContent =
        totalPrice >= threshold
          ? 'Complimentary express courier unlocked'
          : `${formatEuro(threshold - totalPrice)} away from complimentary express courier`;
    }

    if (!bagItems) return;
    if (bag.length === 0) {
      bagItems.innerHTML = '<p class="bag-empty">Your selection is currently empty.</p>';
      return;
    }

    bagItems.innerHTML = bag
      .map((item, idx) => {
        const product = PRODUCTS[item.id];
        if (!product) return '';
        return `
          <div class="bag-item">
            <div class="bag-item__img">
              <img src="${product.image}" alt="${product.title}" />
            </div>
            <div>
              <h3 class="bag-item__title">${product.title}</h3>
              <p class="bag-item__meta">SIZE ${item.size} &middot; ${formatEuro(product.price)}</p>
              <div class="bag-item__controls">
                <div class="qty-box">
                  <button type="button" data-qty-delta="-1" data-idx="${idx}" aria-label="Decrease quantity">&minus;</button>
                  <span>${item.qty}</span>
                  <button type="button" data-qty-delta="1" data-idx="${idx}" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="bag-item__remove" data-remove-idx="${idx}">Remove</button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function addToBag(productId, size = 'M') {
    const product = PRODUCTS[productId];
    if (!product) return;

    const existing = bag.find((item) => item.id === productId && item.size === size);
    if (existing) {
      existing.qty += 1;
    } else {
      bag.push({ id: productId, size, qty: 1 });
    }
    saveBag();
    renderBag();
    showToast(`Added ${product.title} (${size}) to bag`);
  }

  function toggleOverlay(el, open) {
    if (!el) return;
    el.classList.toggle('is-open', open);
    el.setAttribute('aria-hidden', String(!open));
    const anyOpen =
      (bagDrawer && bagDrawer.classList.contains('is-open')) ||
      (mobileDrawer && mobileDrawer.classList.contains('is-open')) ||
      (modal && modal.classList.contains('is-open'));
    document.documentElement.classList.toggle('is-locked', Boolean(anyOpen));
    document.body.classList.toggle('is-locked', Boolean(anyOpen));
  }

  if (bagTrigger) {
    bagTrigger.addEventListener('click', () => toggleOverlay(bagDrawer, true));
  }

  document.querySelectorAll('[data-close-bag]').forEach((el) => {
    el.addEventListener('click', () => toggleOverlay(bagDrawer, false));
  });

  if (bagItems) {
    bagItems.addEventListener('click', (e) => {
      const qtyBtn = e.target.closest('[data-qty-delta]');
      const removeBtn = e.target.closest('[data-remove-idx]');

      if (qtyBtn) {
        const idx = parseInt(qtyBtn.dataset.idx, 10);
        const delta = parseInt(qtyBtn.dataset.qtyDelta, 10);
        if (bag[idx]) {
          bag[idx].qty += delta;
          if (bag[idx].qty <= 0) bag.splice(idx, 1);
          saveBag();
          renderBag();
        }
      } else if (removeBtn) {
        const idx = parseInt(removeBtn.dataset.removeIdx, 10);
        bag.splice(idx, 1);
        saveBag();
        renderBag();
      }
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (bag.length === 0) {
        showToast('Add a garment before proceeding to checkout');
        return;
      }
      toggleOverlay(bagDrawer, false);
      showToast('Private concierge checkout request prepared');
    });
  }

  // Mobile Drawer
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.contains('is-open');
      menuToggle.setAttribute('aria-expanded', String(!isOpen));
      toggleOverlay(mobileDrawer, !isOpen);
    });
  }

  document.querySelectorAll('[data-close-drawer]').forEach((el) => {
    el.addEventListener('click', () => {
      if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
      toggleOverlay(mobileDrawer, false);
    });
  });

  // Quick View Modal
  document.querySelectorAll('[data-quick-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.quickView;
      const product = PRODUCTS[id];
      if (!product) return;

      activeModalProductId = id;
      if (modalImage) {
        modalImage.src = product.image;
        modalImage.alt = product.title;
      }
      if (modalCategory) modalCategory.textContent = `${product.category} // ${product.color}`;
      if (modalTitle) modalTitle.textContent = product.title;
      if (modalPrice) modalPrice.textContent = formatEuro(product.price);
      if (modalDesc) modalDesc.textContent = product.desc;
      toggleOverlay(modal, true);
    });
  });

  document.querySelectorAll('[data-add-bag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      addToBag(btn.dataset.addBag, 'M');
      toggleOverlay(bagDrawer, true);
    });
  });

  sizePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      selectedSize = pill.dataset.size || 'S';
      sizePills.forEach((p) => p.classList.toggle('is-selected', p === pill));
    });
  });

  if (modalAddBtn) {
    modalAddBtn.addEventListener('click', () => {
      if (!activeModalProductId) return;
      addToBag(activeModalProductId, selectedSize);
      toggleOverlay(modal, false);
      toggleOverlay(bagDrawer, true);
    });
  }

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => toggleOverlay(modal, false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      toggleOverlay(modal, false);
      toggleOverlay(bagDrawer, false);
      toggleOverlay(mobileDrawer, false);
    }
  });

  // Newsletter form
  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterEmail = document.getElementById('newsletterEmail');
  const newsletterStatus = document.getElementById('newsletterStatus');

  if (newsletterForm && newsletterEmail && newsletterStatus) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = newsletterEmail.value.trim();
      if (!email || !email.includes('@')) {
        newsletterStatus.textContent = 'Please enter a valid email address.';
        return;
      }
      newsletterStatus.textContent = `Invitation confirmed for ${email}.`;
      newsletterForm.reset();
      showToast('Private archive access confirmed');
    });
  }

  /* -------------------------------------------------------------
   * 5. VIDEO PLAYER & TOPOGRAPHY CURSOR ENGINE
   * ----------------------------------------------------------- */
  const videoStage = document.getElementById('videoStage');
  const campaignVideo = document.getElementById('campaignVideo');
  const videoPlayBtn = document.getElementById('videoPlayBtn');
  const videoMuteBtn = document.getElementById('videoMuteBtn');
  const videoTopoCanvas = document.getElementById('videoTopoCanvas');

  function updateVideoUI() {
    if (!campaignVideo || !videoStage) return;
    const playing = !campaignVideo.paused && !campaignVideo.ended;
    videoStage.classList.toggle('is-playing', playing);
    if (videoPlayBtn) videoPlayBtn.textContent = playing ? 'Pause' : 'Play Film';
    if (videoMuteBtn) videoMuteBtn.textContent = campaignVideo.muted ? 'Unmute' : 'Mute';
  }

  function toggleVideoPlayback() {
    if (!campaignVideo) return;
    if (campaignVideo.paused) {
      const playPromise = campaignVideo.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          showToast('Add assets/campaign-film.mp4 to play your video');
        });
      }
    } else {
      campaignVideo.pause();
    }
    updateVideoUI();
  }

  if (videoStage && campaignVideo) {
    videoStage.addEventListener('click', (e) => {
      if (e.target.closest('.video-ctrl-btn')) return;
      toggleVideoPlayback();
    });

    campaignVideo.addEventListener('play', updateVideoUI);
    campaignVideo.addEventListener('pause', updateVideoUI);
  }

  if (videoPlayBtn) {
    videoPlayBtn.addEventListener('click', toggleVideoPlayback);
  }

  if (videoMuteBtn && campaignVideo) {
    videoMuteBtn.addEventListener('click', () => {
      campaignVideo.muted = !campaignVideo.muted;
      updateVideoUI();
    });
  }

  // Real-time topographic contour waves painted under cursor on the video stage
  if (videoStage && videoTopoCanvas && !prefersReducedMotion) {
    const ctx = videoTopoCanvas.getContext('2d');
    const topoNodes = [];
    let topoActive = false;

    function resizeTopoCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = videoStage.getBoundingClientRect();
      videoTopoCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      videoTopoCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeTopoCanvas();
    window.addEventListener('resize', resizeTopoCanvas, { passive: true });

    videoStage.addEventListener('pointermove', (e) => {
      const rect = videoStage.getBoundingClientRect();
      topoNodes.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        life: 1,
        seed: performance.now() * 0.002 + topoNodes.length * 0.35
      });
      if (topoNodes.length > 26) topoNodes.shift();
      if (!topoActive) {
        topoActive = true;
        requestAnimationFrame(renderTopography);
      }
    });

    function drawOrganicContour(cx, cy, baseRadius, seed, alpha, isAccent) {
      if (!ctx) return;
      const steps = 42;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const harmonic =
          Math.sin(angle * 3 + seed) * (baseRadius * 0.16) +
          Math.cos(angle * 5 - seed * 1.3) * (baseRadius * 0.09) +
          Math.sin(angle * 2 + seed * 0.7) * (baseRadius * 0.12);
        const r = baseRadius + harmonic;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r * 0.86;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = isAccent
        ? `rgba(211, 112, 76, ${(alpha * 0.9).toFixed(3)})`
        : `rgba(249, 247, 243, ${(alpha * 0.65).toFixed(3)})`;
      ctx.lineWidth = isAccent ? 1.25 : 0.9;
      ctx.stroke();
    }

    function renderTopography() {
      if (!ctx) return;
      const rect = videoStage.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      for (let i = topoNodes.length - 1; i >= 0; i--) {
        const node = topoNodes[i];
        node.life -= 0.022;
        if (node.life <= 0) {
          topoNodes.splice(i, 1);
          continue;
        }
        const expand = (1 - node.life) * 58;
        const rings = 4;
        for (let rIdx = 0; rIdx < rings; rIdx++) {
          const radius = 16 + rIdx * 16 + expand;
          drawOrganicContour(
            node.x,
            node.y,
            radius,
            node.seed + rIdx * 0.7,
            node.life * (1 - rIdx * 0.16),
            rIdx === 1
          );
        }
      }

      if (topoNodes.length > 0) {
        requestAnimationFrame(renderTopography);
      } else {
        topoActive = false;
      }
    }
  }

  /* -------------------------------------------------------------
   * 6. GRAPHICAL CONTEXTUAL CURSOR ([ SCROLL ] / [ READ ] / [ PLAY ])
   * ----------------------------------------------------------- */
  const customCursor = document.getElementById('customCursor');
  const customCursorLabel = document.getElementById('customCursorLabel');
  const supportsCustomCursor =
    !isCoarsePointer &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !prefersReducedMotion &&
    customCursor;

  if (supportsCustomCursor) {
    document.body.classList.add('has-custom-cursor');

    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.5;
    let cursorX = mouseX;
    let cursorY = mouseY;
    let idleTimer = null;
    let isIdle = false;
    let hoveredTarget = null;
    let cursorRaf = null;

    function resolveCursorContext(target) {
      if (!target || !(target instanceof Element)) {
        return { state: 'default', label: '' };
      }

      if (target.closest('#videoMuteBtn')) {
        return { state: 'action', label: '[ AUDIO ]' };
      }

      if (target.closest('#videoStage')) {
        const isPlaying = campaignVideo && !campaignVideo.paused && !campaignVideo.ended;
        return { state: 'video', label: isPlaying ? '[ PAUSE ]' : '[ PLAY ]' };
      }

      const addBtn = target.closest('[data-add-bag]');
      if (addBtn) return { state: 'action', label: '[ ADD ]' };

      const quickBtn = target.closest('[data-quick-view]');
      if (quickBtn) return { state: 'action', label: '[ VIEW ]' };

      if (target.closest('#themeToggle, #mobileThemeToggle')) {
        return { state: 'action', label: '[ THEME ]' };
      }

      if (target.closest('a, button, .filter-btn, .size-pill')) {
        return { state: 'action', label: '[ OPEN ]' };
      }

      if (target.closest('#heroTitle, .morph-word')) {
        return { state: 'text', label: '[ TYPE ]' };
      }

      if (target.closest('h1, h2, h3, h4, p, .mono-tag, .spec-row, .study-frame__caption')) {
        return { state: 'text', label: '[ READ ]' };
      }

      return { state: 'default', label: '' };
    }

    function applyCursorState() {
      const ctx = resolveCursorContext(hoveredTarget);
      const onDarkSection =
        hoveredTarget instanceof Element &&
        Boolean(hoveredTarget.closest('.hero, .atelier, .site-footer, #videoStage'));
      customCursor.dataset.surface = onDarkSection ? 'dark' : 'light';

      if (hoveredTarget instanceof Element && hoveredTarget.closest('input, textarea')) {
        customCursor.classList.remove('is-active');
        return;
      }

      if (isIdle && ctx.state !== 'video') {
        customCursor.dataset.state = 'idle';
        if (customCursorLabel) customCursorLabel.textContent = '[ SCROLL ]';
        customCursor.classList.add('has-label');
        return;
      }

      customCursor.dataset.state = ctx.state;
      if (ctx.label && customCursorLabel) {
        customCursorLabel.textContent = ctx.label;
        customCursor.classList.add('has-label');
      } else {
        customCursor.classList.remove('has-label');
      }
    }

    function resetIdleTimer() {
      isIdle = false;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        isIdle = true;
        applyCursorState();
      }, 950);
    }

    function renderCursor() {
      cursorX += (mouseX - cursorX) * 0.22;
      cursorY += (mouseY - cursorY) * 0.22;
      customCursor.style.transform = `translate3d(${cursorX.toFixed(2)}px, ${cursorY.toFixed(2)}px, 0)`;

      if (Math.abs(mouseX - cursorX) > 0.2 || Math.abs(mouseY - cursorY) > 0.2) {
        cursorRaf = requestAnimationFrame(renderCursor);
      } else {
        cursorRaf = null;
      }
    }

    window.addEventListener(
      'mousemove',
      (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        hoveredTarget = e.target;
        customCursor.classList.add('is-active');
        resetIdleTimer();
        applyCursorState();
        if (!cursorRaf) cursorRaf = requestAnimationFrame(renderCursor);
      },
      { passive: true }
    );

    window.addEventListener(
      'scroll',
      () => {
        if (isIdle) {
          isIdle = false;
          applyCursorState();
        }
        resetIdleTimer();
      },
      { passive: true }
    );

    document.addEventListener('mouseleave', () => {
      customCursor.classList.remove('is-active');
      clearTimeout(idleTimer);
    });

    if (videoStage) {
      videoStage.addEventListener('click', () => {
        setTimeout(applyCursorState, 20);
      });
    }

    // Show initial [ SCROLL ] hint briefly until user moves cursor
    resetIdleTimer();
  }

  /* -------------------------------------------------------------
   * 7. FRONT PAGE HERO FONT-MORPH HOVER ANIMATION (TEXT-ONLY)
   * ----------------------------------------------------------- */
  const heroTitle = document.getElementById('heroTitle');
  const morphWords = Array.from(document.querySelectorAll('[data-morph-word]'));

  if (heroTitle && morphWords.length && !prefersReducedMotion) {
    const TOTAL_FONTS = 5;
    let heroHoverCycle = null;
    let wordCursor = 0;

    function triggerWordFont(wordEl, nextFontIdx) {
      const idx =
        typeof nextFontIdx === 'number'
          ? nextFontIdx
          : ((parseInt(wordEl.dataset.font || '0', 10) + 1) % (TOTAL_FONTS - 1)) + 1;

      wordEl.dataset.font = String(idx);
      wordEl.classList.remove('is-swapping');
      void wordEl.offsetWidth;
      wordEl.classList.add('is-swapping');
    }

    function resetHeroFonts() {
      clearInterval(heroHoverCycle);
      heroHoverCycle = null;
      heroTitle.classList.remove('is-hovering');
      morphWords.forEach((wordEl) => {
        if (wordEl.dataset.font && wordEl.dataset.font !== '0') {
          triggerWordFont(wordEl, 0);
        }
      });
    }

    function startHeroFontCycle(intervalMs) {
      clearInterval(heroHoverCycle);
      heroTitle.classList.add('is-hovering');
      heroHoverCycle = setInterval(() => {
        const targetWord = morphWords[wordCursor % morphWords.length];
        triggerWordFont(targetWord);
        wordCursor += 1;
      }, intervalMs);
    }

    heroTitle.addEventListener('mouseenter', () => {
      morphWords.forEach((w, i) => {
        setTimeout(() => {
          if (heroTitle.classList.contains('is-hovering')) {
            triggerWordFont(w);
          }
        }, i * 90);
      });
      wordCursor = 0;
      startHeroFontCycle(420);
    });

    heroTitle.addEventListener('mouseleave', resetHeroFonts);

    morphWords.forEach((wordEl) => {
      wordEl.addEventListener('mouseenter', () => {
        if (heroTitle.classList.contains('is-hovering')) {
          triggerWordFont(wordEl);
        }
      });
    });
  }

  applyTheme(getInitialTheme(), false);
  renderBag();
})();
