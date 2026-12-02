/* Ahmed Nagi portfolio: menu, section highlight, copy email, and the checkout saga demo. No dependencies. */
{
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Mobile menu */
  const menuBtn = $('.menu-btn');
  const nav = $('#site-nav');
  if (menuBtn && nav) {
    const setOpen = (open) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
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
    chips.forEach((chip) => chip.addEventListener('click', () => {
      current = chip.dataset.scenario;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      run(current, true);
    }));
    if (runBtn) runBtn.addEventListener('click', () => run(current, true));

    const boardObserver = new ResizeObserver(() => drawWires());
    boardObserver.observe(board);
    drawWires();
    run('normal', false);
  }
}
