'use strict';

document.addEventListener('DOMContentLoaded', () => {

  // ── Elements ────────────────────────────────────────────
  const menuToggle     = document.getElementById('menuToggle');
  const nav            = document.getElementById('nav');
  const themeToggle    = document.getElementById('themeToggle');
  const winterToggle   = document.getElementById('winterToggle');
  const snowCanvas     = document.getElementById('snowCanvas');
  const scrollProgress = document.getElementById('scrollProgress');
  const yearEl         = document.getElementById('year');
  const contactForm    = document.getElementById('contactForm');
  const formStatus     = document.getElementById('formStatus');
  const miniCharts     = document.getElementById('miniCharts');
  const cursorDot      = document.getElementById('cursorDot');
  const cursorRing     = document.getElementById('cursorRing');

  const isFinePointer  = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
  const reducedMotion  = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Year ────────────────────────────────────────────────
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ── Custom Cursor ───────────────────────────────────────
  if (cursorDot && cursorRing && isFinePointer) {
    let ringX = 0, ringY = 0;
    let dotX  = 0, dotY  = 0;

    document.addEventListener('mousemove', e => {
      dotX = e.clientX;
      dotY = e.clientY;
    }, { passive: true });

    const tickCursor = () => {
      cursorDot.style.transform = `translate(calc(-50% + ${dotX}px), calc(-50% + ${dotY}px))`;
      ringX += (dotX - ringX) * 0.14;
      ringY += (dotY - ringY) * 0.14;
      cursorRing.style.transform = `translate(calc(-50% + ${ringX}px), calc(-50% + ${ringY}px))`;
      requestAnimationFrame(tickCursor);
    };
    tickCursor();

    document.addEventListener('mouseleave', () => {
      cursorDot.style.opacity  = '0';
      cursorRing.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
      cursorDot.style.opacity  = '1';
      cursorRing.style.opacity = '1';
    });
  } else {
    if (cursorDot)  cursorDot.style.display  = 'none';
    if (cursorRing) cursorRing.style.display = 'none';
    document.body.style.cursor = 'auto';
  }

  // ── Mobile Menu ─────────────────────────────────────────
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuToggle.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // ── Smooth Scroll ───────────────────────────────────────
  document.querySelectorAll('.nav-link, a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('#') || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (nav && nav.classList.contains('open')) {
        nav.classList.remove('open');
        menuToggle?.classList.remove('open');
        menuToggle?.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // ── Theme Toggle (Dark / Light) ─────────────────────────
  const STORAGE_KEY = 'aurora-theme';
  let mode = localStorage.getItem(STORAGE_KEY) || 'dark';
  applyTheme(mode, false);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      mode = mode === 'dark' ? 'light' : 'dark';
      localStorage.setItem(STORAGE_KEY, mode);
      applyTheme(mode, true);
    });
  }

  function applyTheme(m, animate) {
    if (animate) document.body.style.transition = 'background .4s, color .4s';
    if (m === 'light') {
      document.body.classList.add('light');
      if (themeToggle) themeToggle.innerHTML = '☾ Dark';
    } else {
      document.body.classList.remove('light');
      if (themeToggle) themeToggle.innerHTML = '☀ Light';
    }
    setTimeout(() => { if (animate) document.body.style.transition = ''; }, 400);
  }

  // ── Winter / Frost Toggle & Snowfall Canvas ─────────────
  const WINTER_KEY = 'aurora-winter';
  let winterOn = (localStorage.getItem(WINTER_KEY) || 'on') === 'on';
  let snowRaf = null;

  function setWinterMode(active) {
    winterOn = active;
    document.body.classList.toggle('winter-active', active);
    if (winterToggle) {
      winterToggle.classList.toggle('active', active);
      winterToggle.setAttribute('aria-pressed', active ? 'true' : 'false');
      winterToggle.innerHTML = active ? '❄ Frost' : '❄ Off';
    }
    if (active && !reducedMotion) {
      startSnow();
    } else if (snowRaf) {
      cancelAnimationFrame(snowRaf);
      snowRaf = null;
    }
  }

  if (winterToggle) {
    winterToggle.addEventListener('click', () => {
      const next = !winterOn;
      localStorage.setItem(WINTER_KEY, next ? 'on' : 'off');
      setWinterMode(next);
    });
  }

  function startSnow() {
    if (!snowCanvas || snowRaf) return;
    const ctx = snowCanvas.getContext('2d');
    let width = (snowCanvas.width = window.innerWidth);
    let height = (snowCanvas.height = window.innerHeight);
    let mouseWind = 0;
    let targetWind = 0;

    const onResize = () => {
      width = snowCanvas.width = window.innerWidth;
      height = snowCanvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize, { passive: true });

    if (isFinePointer) {
      window.addEventListener('mousemove', e => {
        targetWind = (e.clientX / width - 0.5) * 0.9;
      }, { passive: true });
    }

    const flakeCount = width < 768 ? 45 : 85;
    const flakes = Array.from({ length: flakeCount }, () => {
      const depth = Math.random(); // 0 = far, 1 = close
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: depth * 2.4 + 0.9,
        speedY: depth * 0.85 + 0.35,
        drift: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        opacity: depth * 0.45 + 0.22
      };
    });

    const renderSnow = () => {
      if (!winterOn) { snowRaf = null; return; }
      ctx.clearRect(0, 0, width, height);
      mouseWind += (targetWind - mouseWind) * 0.04;

      const isLight = document.body.classList.contains('light');
      const rgb = isLight ? '95, 155, 210' : '215, 240, 255';

      for (const f of flakes) {
        f.phase += 0.012;
        f.y += f.speedY;
        f.x += f.drift + Math.sin(f.phase) * 0.35 + mouseWind * (f.r * 0.55);

        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x > width + 8) f.x = -8;
        if (f.x < -8) f.x = width + 8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${f.opacity})`;
        ctx.fill();
      }

      snowRaf = requestAnimationFrame(renderSnow);
    };

    renderSnow();
  }

  setWinterMode(winterOn);

  // ── Kinetic Split-Word Hero Reveal ──────────────────────
  const heroTitle = document.querySelector('.hero .title');
  if (heroTitle && !reducedMotion) {
    let wordIndex = 0;
    const wrapTextNodes = node => {
      const children = Array.from(node.childNodes);
      children.forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              const mask = document.createElement('span');
              mask.className = 'word-mask';
              const span = document.createElement('span');
              span.className = 'word';
              span.style.animationDelay = `${0.14 + wordIndex * 0.1}s`;
              span.textContent = part;
              wordIndex++;
              mask.appendChild(span);
              frag.appendChild(mask);
            }
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
          wrapTextNodes(child);
        }
      });
    };
    wrapTextNodes(heroTitle);
    heroTitle.classList.add('is-split');
  }

  // ── Cursor-Tracking Card Spotlight ──────────────────────
  if (isFinePointer && !reducedMotion) {
    const spotlightCards = document.querySelectorAll(
      '.feat-card, .price-card, .testi-card, .card-visual, .contact-form'
    );
    spotlightCards.forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        card.style.setProperty('--spot-opacity', '1');
      });
      card.addEventListener('mouseleave', () => {
        card.style.setProperty('--spot-opacity', '0');
      });
    });

    // ── 3D Perspective Tilt on Hero Dashboard Card ────────
    const heroCard = document.querySelector('.card-visual');
    if (heroCard) {
      heroCard.addEventListener('mousemove', e => {
        const rect = heroCard.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        heroCard.style.transition = 'transform 0.1s ease-out';
        heroCard.style.transform =
          `rotateY(${x * 11}deg) rotateX(${-y * 11}deg) translateY(-4px)`;
      });
      heroCard.addEventListener('mouseleave', () => {
        heroCard.style.transition = 'transform 0.55s var(--ease)';
        heroCard.style.transform = '';
      });
    }

    // ── Magnetic Buttons ──────────────────────────────────
    document.querySelectorAll('.btn.primary, .btn.outline').forEach(btn => {
      btn.addEventListener('mousemove', e => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - rect.left - rect.width / 2) * 0.18;
        const dy = (e.clientY - rect.top - rect.height / 2) * 0.22;
        btn.style.transform = `translate(${dx}px, ${dy - 2}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // ── Scroll-Reveal (IntersectionObserver) ────────────────
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  // ── Scroll-Spy Active Nav Links ─────────────────────────
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('main section[id]');
  const spyObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
        });
      }
    });
  }, { rootMargin: '-40% 0px -50% 0px' });

  sections.forEach(sec => spyObserver.observe(sec));

  // ── Animated Chart Bars ─────────────────────────────────
  if (miniCharts) {
    const barObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('bars-loaded');
          barObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    barObserver.observe(miniCharts);
  }

  // ── Sticky Header & Scroll Progress Bar ─────────────────
  const siteHeader = document.querySelector('.site-header');
  const updateScroll = () => {
    const y = window.scrollY;
    if (siteHeader) siteHeader.classList.toggle('scrolled', y > 40);

    if (scrollProgress) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const pct = maxScroll > 0 ? Math.min((y / maxScroll) * 100, 100) : 0;
      scrollProgress.style.width = `${pct}%`;
    }
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  // ── Contact Form ────────────────────────────────────────
  if (contactForm && formStatus) {
    contactForm.addEventListener('submit', async e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(contactForm));
      const name    = data.name?.trim();
      const email   = data.email?.trim();
      const message = data.message?.trim();

      if (!name || !email || !message) {
        showStatus('Please complete all required fields.', 'error');
        shakeForm();
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showStatus('Please enter a valid email address.', 'error');
        return;
      }

      showStatus('Sending…', 'loading');
      const submitBtn = contactForm.querySelector('[type="submit"]');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }

      try {
        await delay(1100);
        contactForm.reset();
        showStatus('Message sent — we\'ll reply within 24h.', 'success');
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send Message'; }
      } catch {
        showStatus('Something went wrong. Please try again.', 'error');
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send Message'; }
      }
    });
  }

  function showStatus(msg, type) {
    if (!formStatus) return;
    formStatus.textContent = msg;
    const colors = { error: '#e8637a', success: '#37d9c4', loading: '#7b65f4' };
    formStatus.style.color = colors[type] || 'var(--muted)';
  }

  function shakeForm() {
    if (!contactForm) return;
    contactForm.animate([
      { transform: 'translateX(0)' },
      { transform: 'translateX(-8px)' },
      { transform: 'translateX(8px)' },
      { transform: 'translateX(-6px)' },
      { transform: 'translateX(0)' },
    ], { duration: 380, easing: 'ease-in-out' });
  }

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  // ── Keyboard Accessibility ──────────────────────────────
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav?.classList.contains('open')) {
      nav.classList.remove('open');
      menuToggle?.classList.remove('open');
      menuToggle?.setAttribute('aria-expanded', 'false');
      menuToggle?.focus();
    }
  });

  // ── Parallax on Hero Glow Layers (Mouse Only) ───────────
  if (isFinePointer && !reducedMotion) {
    const glows = document.querySelectorAll('.glow-layer');
    window.addEventListener('mousemove', e => {
      const cx = e.clientX / window.innerWidth  - 0.5;
      const cy = e.clientY / window.innerHeight - 0.5;
      glows.forEach((g, i) => {
        const depth = (i + 1) * 18;
        g.style.transform = `translate(${cx * depth}px, ${cy * depth}px)`;
      });
    }, { passive: true });
  }

  // ── Number Counter Animation for Stats ──────────────────
  const statsObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.querySelectorAll('strong').forEach(el => animateCount(el));
        statsObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.8 });

  const statsEl = document.querySelector('.stats');
  if (statsEl) statsObserver.observe(statsEl);

  function animateCount(el) {
    const raw = el.textContent;
    const num = parseFloat(raw.replace(/[^\d.]/g, ''));
    if (isNaN(num) || num > 9999) return;
    const prefix = raw.match(/^[^\d]*/)?.[0] || '';
    const suffix = raw.match(/[^\d.]+$/)?.[0] || '';
    const start = performance.now();
    const dur   = 1200;
    const tick  = now => {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = num < 10 ? (num * eased).toFixed(1) : Math.round(num * eased);
      el.textContent = prefix + val + suffix;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

});
