/* Ahmed Nagi portfolio: menu, header, copy email, motion (GSAP + ScrollTrigger + SplitText), hero data flow and the checkout saga demo.
   Everything works without the animation libraries; they only add motion. */
{
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const motionOK = !reduceMotion.matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* Mobile menu */
  const menuBtn = $('.menu-btn');
  const nav = $('#site-nav');
  if (menuBtn && nav) {
    const setOpen = (open) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      if (open) $('.top').classList.remove('is-hidden');
    };
    menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  }

  /* Highlight the nav link of the section in view */
  const navLinks = $$('.nav a[href^="#"]');
  const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.removeAttribute('aria-current'));
        const link = navLinks.find((a) => a.getAttribute('href') === '#' + entry.target.id);
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => sectionObserver.observe(s));
  }

  /* Copy email */
  $$('.copy').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = 'Select and copy';
        const link = $('#email-link');
        if (link) window.getSelection().selectAllChildren(link);
      }
      setTimeout(() => { btn.textContent = 'Copy'; }, 2200);
    });
  });

  /* Header: scroll progress, hide on the way down, show on the way up */
  const header = $('.top');
  if (header) {
    let lastY = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      header.style.setProperty('--p', (y / max).toFixed(4));
      const menuOpen = menuBtn && menuBtn.getAttribute('aria-expanded') === 'true';
      if (y > lastY + 8 && y > 240 && !menuOpen && !header.contains(document.activeElement)) header.classList.add('is-hidden');
      else if (y < lastY - 8 || y < 80) header.classList.remove('is-hidden');
      lastY = y;
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
    onScroll();
  }

  /* Spotlight that follows the pointer on panels */
  $$('.spot').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* Hero: messages flowing along the blueprint grid behind the photo */
  const flow = $('#flow');
  if (flow && motionOK && flow.getContext) {
    const ctx = flow.getContext('2d');
    const STEP = 100;
    const pulses = [];
    let W = 0, H = 0, raf = 0, last = 0, acc = 0, visible = false;
    const resize = () => {
      const r = flow.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      flow.width = Math.round(W * dpr); flow.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = () => {
      const dir = Math.random() < 0.5 ? 1 : -1;
      if (Math.random() < 0.55) {
        const rows = Math.max(1, Math.floor(H / STEP));
        const y = (1 + Math.floor(Math.random() * rows)) * STEP - 0.5;
        pulses.push({ x: dir > 0 ? -20 : W + 20, y, vx: dir * (90 + Math.random() * 110), vy: 0, len: 50 + Math.random() * 80 });
      } else {
        const cols = Math.max(1, Math.floor(W / STEP));
        const x = (1 + Math.floor(Math.random() * cols)) * STEP - 0.5;
        pulses.push({ x, y: dir > 0 ? -20 : H + 20, vx: 0, vy: dir * (80 + Math.random() * 90), len: 40 + Math.random() * 70 });
      }
    };
    const frame = (t) => {
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      acc += dt;
      if (acc > 0.38) { acc = 0; if (pulses.length < 16) spawn(); }
      ctx.clearRect(0, 0, W, H);
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.x += p.vx * dt; p.y += p.vy * dt;
        const tx = p.x - Math.sign(p.vx) * p.len;
        const ty = p.y - Math.sign(p.vy) * p.len;
        const g = ctx.createLinearGradient(tx, ty, p.x, p.y);
        g.addColorStop(0, 'rgba(156, 240, 255, 0)');
        g.addColorStop(1, 'rgba(156, 240, 255, 0.85)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(p.x, p.y); ctx.stroke();
        ctx.fillStyle = 'rgba(225, 250, 255, 0.95)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
        if (p.x < -200 || p.x > W + 200 || p.y < -200 || p.y > H + 200) pulses.splice(i, 1);
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const flowSize = new ResizeObserver(resize);
    flowSize.observe(flow);
    resize();
    const flowSeen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); else stop(); });
    flowSeen.observe(flow);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  }

  /* Motion with GSAP. Without it (blocked, failed or reduced motion) the page simply shows everything. */
  if (!hasGsap || !motionOK) {
    root.classList.add('js-fallback');
  } else {
    const { gsap, ScrollTrigger } = window;
    const SplitText = window.SplitText;
    gsap.registerPlugin(ScrollTrigger);
    if (SplitText) gsap.registerPlugin(SplitText);
    gsap.defaults({ ease: 'power3.out', duration: 0.9 });

    const intro = $$('[data-intro]');
    gsap.set(intro, { autoAlpha: 0 });
    root.classList.add('js-ready');

    const heroTitle = $('#hero-h');
    const card = $('.event-card');
    const cardRows = card ? $$('.ec-list li', card) : [];
    if (card) gsap.set(card, { autoAlpha: 0, y: 18 });

    const playIntro = () => {
      const tl = gsap.timeline();
      tl.fromTo('.badge', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 0);
      if (heroTitle && SplitText) {
        gsap.set(heroTitle, { autoAlpha: 1 });
        const split = SplitText.create(heroTitle, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
        tl.from(split.lines, { yPercent: 110, duration: 1.05, stagger: 0.09, ease: 'expo.out', onComplete: () => split.revert() }, 0.08);
      } else if (heroTitle) {
        tl.fromTo(heroTitle, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0 }, 0.08);
      }
      tl.fromTo(['.hero .lead', '.hero .cta-row', '.hero .aside'], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, stagger: 0.08 }, 0.4)
        .fromTo('.hero-fig', { autoAlpha: 0, clipPath: 'inset(100% 0% 0% 0% round 18px 18px 0 0)' }, { autoAlpha: 1, clipPath: 'inset(0% 0% 0% 0% round 18px 18px 0 0)', duration: 1.3, ease: 'expo.out', clearProps: 'clipPath' }, 0.15)
        .fromTo('.hero-fig img', { scale: 1.08, y: 40 }, { scale: 1, y: 0, duration: 1.6, ease: 'expo.out' }, 0.2)
        .fromTo('.titleblock', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.7 }, 0.65)
        .from('.titleblock > div', { autoAlpha: 0, y: 10, stagger: 0.06, duration: 0.5 }, 0.75);
      if (card) tl.to(card, { autoAlpha: 1, y: 0, duration: 0.8, onComplete: loopCard }, 1.0);
    };

    /* The event card replays the checkout saga on a loop */
    const loopCard = () => {
      if (!cardRows.length) return;
      const codes = cardRows.map((li) => li.querySelector('code'));
      const marks = cardRows.map((li) => li.querySelector('span'));
      const loop = gsap.timeline({ repeat: -1, repeatDelay: 0.4 });
      loop.set(codes, { opacity: 0.35 }).set(marks, { autoAlpha: 0, x: -6 });
      cardRows.forEach((li, i) => {
        loop.to(codes[i], { opacity: 1, duration: 0.3 }, 0.25 + i * 0.75)
          .to(marks[i], { autoAlpha: 1, x: 0, duration: 0.4 }, 0.45 + i * 0.75);
      });
      loop.to([codes, marks], { opacity: 0.35, duration: 0.5 }, '+=2.2');
      ScrollTrigger.create({ trigger: card, start: 'top bottom', end: 'bottom top', onToggle: (self) => (self.isActive ? loop.play() : loop.pause()) });
    };

    const fontsReady = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]) : Promise.resolve();
    fontsReady.then(playIntro);

    /* Photo drifts slightly as the hero scrolls away */
    gsap.to('.hero-fig img', { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* Section headings rise in line by line */
    $$('main h2:not(#hero-h)').forEach((h) => {
      if (SplitText) {
        SplitText.create(h, {
          type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true,
          onSplit: (self) => gsap.from(self.lines, { yPercent: 110, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } }),
        });
      } else {
        gsap.from(h, { autoAlpha: 0, y: 24, scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
      }
    });

    /* Content reveals in small staggered groups */
    const revealSel = [
      '.sec-head p', '.prod', '.flag-head .lead', '.flag-head > div > p:not(.lead)', '.meta > div', '.sim', '.inside h3', '.status-list li',
      '.pitem', '.legend', '.crow', '.xp-item', '.skills > div', '.hire-copy .lead', '.hire-copy .cta-row', '.offer li', '.steps-h', '.steps li',
      '.contact-grid .lead', '.contact-grid > div > p:not(.lead)', '.contact-list li',
    ].join(',');
    const reveal = $$(revealSel);
    gsap.set(reveal, { autoAlpha: 0, y: 26 });
    ScrollTrigger.batch(reveal, {
      start: 'top 90%', once: true,
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.85, stagger: 0.07, overwrite: true }),
    });
    const rows = $$('.ptable tbody tr');
    gsap.set(rows, { autoAlpha: 0 });
    ScrollTrigger.batch(rows, { start: 'top 92%', once: true, onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, duration: 0.7, stagger: 0.06 }) });

    /* Counters */
    $$('[data-count]').forEach((el) => {
      const end = Number(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      const state = { v: 0 };
      el.textContent = '0' + suffix;
      gsap.to(state, {
        v: end, duration: 1.8, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        onUpdate: () => { el.textContent = Math.round(state.v).toLocaleString('en-US') + suffix; },
      });
    });

    /* Career bars grow along the time axis */
    gsap.from('.career .bar', { scaleX: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: '.career-rows', start: 'top 82%', once: true } });

    window.addEventListener('load', () => ScrollTrigger.refresh());
  }

  /* Keep the "today" end of ongoing bars current */
  const careerRows = $('#career');
  if (careerRows) {
    const now = new Date();
    const total = Number(getComputedStyle(careerRows).getPropertyValue('--total')) || 84;
    const monthsNow = (now.getFullYear() - 2020) * 12 + now.getMonth() + now.getDate() / 31;
    $$('.bar-now', careerRows).forEach((bar) => bar.style.setProperty('--e', String(Math.min(total, monthsNow).toFixed(2))));
  }

  /* Checkout saga demo */
  const board = $('#board');
  if (board) {
    const wires = $('#wires');
    const packet = $('#packet');
    const log = $('#sim-log');
    const logWrap = $('#log-wrap');
    const runBtn = $('#sim-run');
    const chips = $$('.chip');
    const SVG = 'http://www.w3.org/2000/svg';

    const INITIAL = {
      client: ['Cart ready', ''],
      gateway: ['Waiting', ''],
      keycloak: ['Issues tokens', ''],
      basket: ['1 item', ''],
      ordering: ['No order yet', ''],
      catalog: ['Stock: 3', ''],
      bus: ['Running', ''],
    };

    const step = {
      request: { from: 'client', to: 'gateway', msg: 'Checkout', hot: ['keycloak'], set: { client: ['Checkout sent', ''], gateway: ['Token valid', 'ok'] },
        text: 'The shopper checks out. The gateway validates the JWT signed by Keycloak and applies the rate limit.' },
      route: { from: 'gateway', to: 'basket', msg: 'Checkout', set: { gateway: ['Routed', ''] },
        text: 'The gateway routes the request to Basket.' },
      checkedOut: { from: 'basket', to: 'ordering', via: 'bus', msg: 'BasketCheckedOut', set: { basket: ['Checked out', ''] },
        text: 'Basket publishes <code>BasketCheckedOut</code> on RabbitMQ, and Ordering receives it.' },
      saveOrder: { at: 'ordering', set: { ordering: ['Pending\nOutbox: 1', 'warn'] },
        text: 'Ordering saves the order as Pending and a <code>ReserveStock</code> command in its outbox, in the same transaction.' },
      publishReserve: { from: 'ordering', to: 'catalog', via: 'bus', msg: 'ReserveStock', set: { ordering: ['Pending\nOutbox: 0', 'warn'] },
        text: 'The outbox relay publishes <code>ReserveStock</code>, and Catalog receives it.' },
      reserve: { at: 'catalog', set: { catalog: ['Stock: 2\n1 reserved', ''] },
        text: 'Catalog records the message ID in its inbox and reserves one unit.' },
      reserved: { from: 'catalog', to: 'ordering', via: 'bus', msg: 'StockReserved', set: { ordering: ['Confirmed\nOutbox: 0', 'ok'] }, tag: ['Order confirmed', 'ok'],
        text: 'Catalog publishes <code>StockReserved</code>. The saga confirms the order.' },
    };

    const SCENARIOS = {
      normal: [step.request, step.route, step.checkedOut, step.saveOrder, step.publishReserve, step.reserve, step.reserved],
      broker: [step.request, step.route, step.checkedOut, step.saveOrder,
        { at: 'bus', set: { bus: ['Down', 'fail'] }, tag: ['RabbitMQ down', 'fail'],
          text: 'RabbitMQ goes down. The relay cannot publish, so <code>ReserveStock</code> stays in the outbox. The order is already saved, so nothing is lost.' },
        { at: 'ordering', tag: ['Retrying', 'warn'],
          text: 'The relay keeps retrying. The command waits safely in the database until it can be sent.' },
        { at: 'bus', set: { bus: ['Running', 'ok'] }, tag: ['RabbitMQ back', 'ok'],
          text: 'RabbitMQ comes back.' },
        step.publishReserve, step.reserve, step.reserved],
      duplicate: [step.request, step.route, step.checkedOut, step.saveOrder, step.publishReserve, step.reserve,
        { from: 'bus', to: 'catalog', msg: 'ReserveStock', tag: ['Duplicate', 'warn'],
          text: 'RabbitMQ delivers <code>ReserveStock</code> a second time, for example because the first acknowledgement was lost.' },
        { at: 'catalog', set: { catalog: ['Stock: 2\nDuplicate skipped', 'ok'] }, tag: ['Skipped', 'ok'],
          text: 'The inbox already has this message ID, so Catalog skips it. Stock stays at 2, not 1.' },
        step.reserved],
      timeout: [step.request, step.route, step.checkedOut, step.saveOrder, step.publishReserve, step.reserve,
        { from: 'catalog', to: 'ordering', via: 'bus', msg: 'StockReserved', set: { ordering: ['Waiting\nOutbox: 0', 'warn'] },
          text: 'Catalog publishes <code>StockReserved</code>. The saga now waits for the order to be confirmed.' },
        { at: 'ordering', set: { ordering: ['Timed out\nOutbox: 1', 'fail'] }, tag: ['Timed out', 'fail'],
          text: 'Confirmation does not arrive in time. The saga times out and puts a <code>ReleaseStock</code> command in the outbox.' },
        { from: 'ordering', to: 'catalog', via: 'bus', msg: 'ReleaseStock', set: { ordering: ['Timed out\nOutbox: 0', 'fail'] }, tag: ['Compensation', 'warn'],
          text: 'The relay publishes <code>ReleaseStock</code>, the compensating step.' },
        { at: 'catalog', set: { catalog: ['Stock: 3\n0 reserved', 'ok'] },
          text: 'Catalog releases the reserved unit. Stock is back to 3.' },
        { at: 'ordering', set: { ordering: ['Cancelled\nOutbox: 0', 'ok'] }, tag: ['Consistent again', 'ok'],
          text: 'The order is cancelled. Orders and stock agree again.' }],
    };

    const nodeEl = (name) => board.querySelector(`[data-node="${name}"]`);

    const setState = (name, [text, kind]) => {
      const el = nodeEl(name);
      el.querySelector('.state').textContent = text;
      el.classList.remove('is-ok', 'is-warn', 'is-fail');
      if (kind) el.classList.add('is-' + kind);
    };

    const box = (name) => {
      const b = board.getBoundingClientRect();
      const r = nodeEl(name).getBoundingClientRect();
      const x = r.left - b.left;
      const y = r.top - b.top;
      return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2, right: x + r.width, bottom: y + r.height };
    };
    const busY = () => box('bus').y + 15;

    const pathD = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const addPath = (pts, cls) => {
      const p = document.createElementNS(SVG, 'path');
      p.setAttribute('d', pathD(pts));
      if (cls) p.setAttribute('class', cls);
      wires.appendChild(p);
      return p;
    };

    const drawWires = () => {
      wires.replaceChildren();
      const c = box('client'), g = box('gateway'), k = box('keycloak');
      addPath([[c.right, c.cy], [g.x, g.cy]]);
      addPath([[g.right, g.cy], [k.x, k.cy]], 'dash');
      const y = busY();
      ['basket', 'ordering', 'catalog'].forEach((n) => {
        const s = box(n);
        const midY = (g.bottom + s.y) / 2;
        addPath([[g.cx, g.bottom], [g.cx, midY], [s.cx, midY], [s.cx, s.y]]);
        addPath([[s.cx, s.bottom], [s.cx, y]]);
      });
    };

    const routeOf = (st) => {
      if (st.via === 'bus' || st.from === 'bus') {
        const y = busY();
        const t = box(st.to);
        const start = st.from === 'bus' ? [[box('ordering').cx, y]] : (() => { const a = box(st.from); return [[a.cx, a.bottom], [a.cx, y]]; })();
        return [...start, [t.cx, y], [t.cx, t.bottom]];
      }
      const a = box(st.from), t = box(st.to);
      if (a.cy === t.cy || Math.abs(a.cy - t.cy) < 2) return [[a.right, a.cy], [t.x, t.cy]];
      const midY = (a.bottom + t.y) / 2;
      return [[a.cx, a.bottom], [a.cx, midY], [t.cx, midY], [t.cx, t.y]];
    };

    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    const travel = (st, id) => new Promise((resolve) => {
      const pts = routeOf(st);
      const hot = addPath(pts, 'hot');
      const segs = [];
      let total = 0;
      for (let i = 1; i < pts.length; i++) {
        const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        segs.push({ a: pts[i - 1], b: pts[i], start: total, len });
        total += len;
      }
      packet.textContent = st.msg || '';
      packet.hidden = false;
      const pw = packet.offsetWidth, ph = packet.offsetHeight;
      const duration = Math.min(1400, 450 + total * 1.3);
      const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
      const place = (d) => {
        const s = segs.find((g) => d <= g.start + g.len) || segs[segs.length - 1];
        const f = s.len ? (d - s.start) / s.len : 1;
        const x = s.a[0] + (s.b[0] - s.a[0]) * f;
        const y = s.a[1] + (s.b[1] - s.a[1]) * f;
        packet.style.transform = `translate(${(x - pw / 2).toFixed(1)}px, ${(y - ph / 2).toFixed(1)}px)`;
      };
      const t0 = performance.now();
      const frame = (t) => {
        if (id !== runId) { hot.remove(); packet.hidden = true; resolve(); return; }
        const p = Math.min(1, (t - t0) / duration);
        place(ease(p) * total);
        if (p < 1) requestAnimationFrame(frame);
        else { setTimeout(() => { hot.remove(); packet.hidden = true; resolve(); }, 120); }
      };
      requestAnimationFrame(frame);
    });

    const reset = () => {
      Object.entries(INITIAL).forEach(([n, s]) => setState(n, s));
      $$('.is-active', board).forEach((el) => el.classList.remove('is-active'));
      $$('path.hot', wires).forEach((p) => p.remove());
      packet.hidden = true;
      log.replaceChildren();
      if (logWrap) logWrap.scrollTop = 0;
    };

    const addLog = (st) => {
      const li = document.createElement('li');
      const text = document.createElement('span');
      text.innerHTML = st.text; /* fixed strings defined above, never user input */
      li.appendChild(text);
      if (st.tag) {
        const tag = document.createElement('span');
        tag.className = 'tag tag-' + st.tag[1];
        tag.textContent = st.tag[0];
        li.appendChild(tag);
      }
      log.appendChild(li);
      return li;
    };

    const focusNodes = (st) => {
      $$('.is-active', board).forEach((el) => el.classList.remove('is-active'));
      [st.from, st.to, st.at, ...(st.hot || [])].filter(Boolean).forEach((n) => nodeEl(n).classList.add('is-active'));
    };

    let runId = 0;
    const run = async (name, animate) => {
      const id = ++runId;
      reset();
      const motion = animate && !reduceMotion.matches;
      for (const st of SCENARIOS[name]) {
        if (id !== runId) return;
        const li = addLog(st);
        if (motion) li.classList.add('is-new');
        $$('.is-current', log).forEach((el) => el.classList.remove('is-current'));
        if (motion && logWrap && logWrap.scrollHeight > logWrap.clientHeight + 1) {
          logWrap.scrollTo({ top: Math.max(0, li.offsetTop - logWrap.clientHeight + li.offsetHeight + 24), behavior: 'smooth' });
        }
        if (motion) {
          li.classList.add('is-current');
          focusNodes(st);
          if (st.from) await travel(st, id);
          else await wait(500);
          if (id !== runId) return;
        }
        Object.entries(st.set || {}).forEach(([n, s]) => setState(n, s));
        if (motion) await wait(st.from ? 500 : 900);
      }
      if (id !== runId) return;
      $$('.is-active', board).forEach((el) => el.classList.remove('is-active'));
      $$('.is-current', log).forEach((el) => el.classList.remove('is-current'));
    };

    let current = 'normal';
    let touched = false;
    chips.forEach((chip) => chip.addEventListener('click', () => {
      touched = true;
      current = chip.dataset.scenario;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      run(current, true);
    }));
    if (runBtn) runBtn.addEventListener('click', () => { touched = true; run(current, true); });

    /* Play the normal checkout once, the first time the demo comes into view */
    if (motionOK && 'IntersectionObserver' in window) {
      const simSeen = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        simSeen.disconnect();
        if (!touched) setTimeout(() => { if (!touched) run('normal', true); }, 500);
      }, { threshold: 0.45 });
      simSeen.observe(board);
    }

    const boardObserver = new ResizeObserver(() => drawWires());
    boardObserver.observe(board);
    drawWires();
    run('normal', false);
  }
}
