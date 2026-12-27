{
  const $ = (id) => document.getElementById(id);
  const press = (group, chosen) => group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === chosen)));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  // ---- The deck --------------------------------------------------------------------------------
  const root = document.documentElement, panels = [...document.querySelectorAll('main > section')];
  const deck = () => root.classList.contains('deck');
  const phone = matchMedia('(max-width: 1000px)'), small = () => phone.matches && !deck();
  const center = (strip, b) => strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: still.matches ? 'instant' : 'smooth' });
  const fit = () => {
    root.classList.toggle('deck', innerWidth >= 1000 && innerHeight >= 600);
    root.style.setProperty('--h', (innerHeight / 860).toFixed(3));
    if (!deck()) return;
    for (const p of panels) {
      if (!p.classList.contains('fit')) continue;
      let z = Math.min(p.id === 'horizon' ? 1 : 1.28, innerWidth / 1220);
      do { p.style.setProperty('--z', z.toFixed(2)); z -= .03; } while (z > .5 && p.scrollHeight > p.clientHeight + 1);
    }
  };
  const here = () => Math.min(panels.length - 1, Math.round(scrollY / innerHeight));
  let gliding = 0, goal = 0, from = 0, idle = 0, touching = false;
  const halt = () => { cancelAnimationFrame(gliding); gliding = 0; };
  const go = (i) => {
    halt(); clearTimeout(idle);
    goal = clamp(i, 0, panels.length - 1);
    const a = scrollY, d = goal * innerHeight - a, t0 = performance.now(), ms = clamp(380 + Math.abs(d) * .45, 420, 900);
    if (still.matches || Math.abs(d) < 2) { scrollTo({ top: a + d, behavior: 'instant' }); from = goal; return; }
    const step = (now) => {
      const t = Math.min(1, Math.max(0, now - t0) / ms), s = 1 - (1 - t) ** 1.7, k = s * s * (3 - 2 * s);
      scrollTo({ top: a + d * k, behavior: 'instant' });
      if (t < 1) gliding = requestAnimationFrame(step); else { gliding = 0; from = goal; }
    };
    gliding = requestAnimationFrame(step);
  };
  const settle = () => {
    if (!deck() || gliding || touching || still.matches || $('viewer').open) return;
    const at = scrollY / innerHeight, way = Math.sign(at - from), edge = way > 0 ? Math.floor(at + .002) : Math.ceil(at - .002);
    go(Math.abs(at - edge) * innerHeight > 60 ? edge + way : edge);
  };
  const soon = () => { clearTimeout(idle); if (!gliding) idle = setTimeout(settle, 110); };
  {
    const names = ['Opening', 'Prism', 'Watch', 'Authority', 'Architect', 'Workstation', 'Horizon', 'Build'];
    $('dots').append(...panels.map((p, i) => { const a = document.createElement('a'); a.href = '#' + p.id; a.title = names[i]; a.setAttribute('aria-label', names[i]); return a; }));
    // On a phone the header is the way around: it marks the section on screen and keeps its name in view
    const tabs = document.querySelector('.bar nav'), links = [...tabs.children];
    const near = () => { let n = 0; panels.forEach((p, i) => { if (p.getBoundingClientRect().top <= innerHeight * .4) n = i; }); return scrollY + innerHeight > root.scrollHeight - 4 ? panels.length - 1 : n; };
    let shown = '';
    const mark = () => {
      const at = here(), id = small() ? panels[near()].id : '';
      [...$('dots').children].forEach((a, i) => i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      if (id === shown) return;
      shown = id;
      for (const a of links) if (a.hash === '#' + id) { a.setAttribute('aria-current', 'true'); center(tabs, a); } else a.removeAttribute('aria-current');
      if (id === 'hero') center(tabs, links[0]);
    };
    addEventListener('scroll', mark, { passive: true }); mark();
    from = here();
    addEventListener('scroll', soon, { passive: true });
    addEventListener('wheel', (e) => { if (deck() && !e.ctrlKey && e.deltaY && !e.target.closest('.prism-rail')) { halt(); soon(); } }, { passive: true });
    addEventListener('touchstart', () => { touching = true; halt(); }, { passive: true });
    for (const x of ['touchend', 'touchcancel']) addEventListener(x, () => { touching = false; soon(); }, { passive: true });
    addEventListener('keydown', (e) => {
      if (!deck() || $('viewer').open || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, #shots')) return;
      const way = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key] ?? (e.key === ' ' && !e.target.closest('button, a') ? (e.shiftKey ? -1 : 1) : 0);
      if (way) { e.preventDefault(); go((gliding ? goal : here()) + way); }
    });
    let at = 0;
    addEventListener('scroll', () => { clearTimeout(at); at = setTimeout(() => { root.dataset.at = here(); }, 120); }, { passive: true });
    addEventListener('resize', () => { const i = +(root.dataset.at || 0), was = deck(); halt(); fit(); if (was && deck()) from = i, scrollTo({ top: i * innerHeight, behavior: 'instant' }); });
  }
  fit();
  const landed = () => {
    fit(); const i = panels.findIndex((p) => '#' + p.id === location.hash);
    if (deck() && i > 0 && !moved) { halt(); from = i; scrollTo({ top: i * innerHeight, behavior: 'instant' }); }
  };
  let moved = false;
  for (const x of ['wheel', 'keydown', 'pointerdown', 'touchstart']) addEventListener(x, () => { moved = true; }, { passive: true, once: true });
  landed(); addEventListener('load', landed); document.fonts?.ready.then(landed);
  for (const id of ['fate', 'draft']) { const n = $(id), p = n.closest('section'); new MutationObserver(() => { if (deck() && p.scrollHeight > p.clientHeight + 1) fit(); }).observe(n, { childList: true }); }

  new IntersectionObserver(([e]) => $('bar').classList.toggle('solid', !e.isIntersecting), { rootMargin: '-120px 0px 0px 0px' }).observe(document.querySelector('.hero'));

  // ---- #2: The Scenario Prism (Workstation Split + Tighter Loupe + Isolated Canvas) ------------
  const DIMS = [
    ['Simulation Emphasis', '#ff7a7f', 'What makes it tense?', ['Social', 'Investigative', 'Systemic', 'Economic', 'Operational', 'Adversarial']],
    ['Operational Scale', '#ffa663', 'Who decides?', ['Individual', 'Group', 'Facility', 'Organizational', 'Societal', 'Multiscale']],
    ['Granularity', '#ffd36e', 'How finely is the world cut?', ['Coarse: regions, weeks', 'Middle: sites, days', 'Fine: rooms, minutes']],
    ['World Representation', '#63e6a1', 'What carries the truth?', ['Narrative', 'Spatial', 'Relational', 'Quantitative']],
    ['World Progression', '#45e0d1', 'What moves the world along?', ['Actor-driven', 'Process-driven', 'Event-driven']],
    ['Situations & Initiative', '#62adff', 'Does the world wait for you?', ['Self-directed', 'One-way signals', 'Optional Situation', 'Required Situation']],
    ['Epistemic Access', '#a18dff', 'Who can know what?', ['Omniscient', 'Shared', 'Situated', 'Compartmentalized', 'Mediated']],
    ['Adjudicative Spectrum', '#ff94c4', 'Who decides what happens?', ['Authored', 'Assisted', 'Bounded generative', 'Open generative']],
  ];
  const AT = {
    disaster: [[.71, .42], [.53, .53], [.66, .44], [.74, .28], [.44, .29], [.58, .22], [.21, .72], [.33, .29]],
    strategic: [[.63, .86], [.45, .44], [.58, .86], [.82, .58], [.31, .66], [.64, .62], [.47, .62], [.33, .71]],
    social: [[.48, .82], [.53, .41], [.41, .85], [.34, .63], [.52, .7], [.49, .52], [.23, .36], [.23, .51]],
    narrative: [[.58, .74], [.75, .31], [.44, .72], [.34, .62], [.45, .6], [.5, .4], [.58, .66], [.23, .41]],
    tactical: [[.27, .74], [.53, .31], [.71, .73], [.29, .6], [.39, .65], [.64, .36], [.36, .51], [.47, .45]],
    industrial: [[.47, .26], [.55, .23], [.61, .86], [.32, .2], [.41, .68], [.48, .15], [.65, .55], [.19, .19]],
    research: [[.55, .44], [.53, .31], [.5, .44], [.38, .33], [.38, .44], [.86, .34], [.18, .62], [.27, .31]],
  };
  const WORLDS = {
    disaster: { name: 'Disaster Response', could: 'A flooded city, a wildfire, a grid gone dark. Too little of everything, and a clock that keeps running.', years: [1926, 1976, 2026, 2076, 2126], era: 2, at: AT.disaster, a: [
      ['Not enough of anything, for anyone', [2, 3, 4]], ['One coordinator, a whole city', [0, 3, 5]], ['From one ward to the whole coast', [0, 1, 2]], ['Fuel, power, water and public trust', [1, 3]],
      ['Batteries drain whether you act or not', [1, 2]], ['The phone rings. Silence is an answer.', [2, 3]], ['Nobody knows what broke until someone looks', [2, 4]], ['Fixed rules for the drill, a referee for the surprise', [0, 1, 2]]] },
    strategic: { name: 'Strategic Command', could: 'Rival powers, a trade war, a standoff in orbit. One voice speaks for millions, and the other side never says what it wants.', at: AT.strategic, a: [
      ['Pressure, one step short of war', [3, 5]], ['One voice for a whole nation', [0, 4, 5]], ['A planet, moved in days and weeks', [0, 1]], ['Alliances, territory and treasure', [1, 2, 3]],
      ['Every power moves, every turn', [0, 2]], ['An ultimatum lands with a deadline', [1, 2, 3]], ['Their real aim stays hidden', [3, 4]], ['Your rules set the price. A referee judges the move.', [1, 2, 3]]] },
    social: { name: 'Social Simulation', could: 'A family, a workplace, a town that talks. Nobody carries a weapon, and everyone can do damage.', at: AT.social, a: [
      ['What people owe each other', [0, 3]], ['One person, or a whole town of them', [0, 1, 4]], ['A room, an evening, one conversation', [1, 2]], ['Trust, debts and grudges', [0, 2]],
      ['People act, and word gets around', [0, 2]], ['You can wait. The rumor won’t.', [0, 1, 2]], ['Everyone is keeping something back', [2, 3, 4]], ['People speak freely. A model weighs what it changed.', [1, 2, 3]]] },
    narrative: { name: 'Interactive Narratives', could: 'A mystery, a heist, a story with no script. Your words move the plot, and the cast remembers.', at: AT.narrative, a: [
      ['A question somebody doesn’t want answered', [0, 1]], ['One lead, a full cast', [0, 1]], ['Scene by scene, minute by minute', [2]], ['Stories, clues and who trusts whom', [0, 2]],
      ['Characters with plans of their own', [0, 2]], ['Someone knocks, and wants a reply', [0, 2, 3]], ['Every witness saw a different night', [2, 3, 4]], ['From a fixed ending to one nobody wrote', [0, 1, 2, 3]]] },
    tactical: { name: 'Tactical Engagement', could: 'Shields, armor or autonomous swarms. Orders written in secret, landing at the same moment.', ages: ['Legion', 'Today', 'A century on'], era: 1, at: AT.tactical, a: [
      ['Two sides, one piece of ground', [4, 5]], ['A squad, a company, a whole front', [1, 3, 5]], ['From grid squares to single vehicles', [1, 2]], ['Ground, strength and who holds what', [1, 3]],
      ['Both sides’ orders, landing at once', [0, 1]], ['Contact. Your unit wants one word.', [1, 2, 3]], ['You see what your scouts see', [2, 3, 4]], ['A rulebook, a referee, or both', [0, 1, 2]]] },
    industrial: { name: 'Industrial Operations', could: 'A plant, a mine, a supply chain at its limit. Small faults add up, and stopping the line costs money.', at: AT.industrial, a: [
      ['Output against safety', [2, 3, 4]], ['One operator, one shift, one company', [0, 2, 3]], ['Valve by valve, or site by site', [1, 2]], ['Pressure, stock, flow and wear', [1, 3]],
      ['Processes run until someone stops them', [1, 2]], ['An alarm holds the line until you answer', [1, 3]], ['The sensor says fine. The sensor is wrong.', [2, 4]], ['Physics by rule, judgment by model', [0, 1, 2]]] },
    research: { name: 'Agentic Research', could: 'A room of AI agents working one question. Each holds different evidence, and they don’t have to agree.', at: AT.research, a: [
      ['Finding out before the money runs out', [1, 3]], ['A bench of agents, or a whole field', [0, 1, 3]], ['One experiment at a time, or a decade', [0, 1, 2]], ['Claims, sources and how sure we are', [0, 2, 3]],
      ['Agents read, test and argue', [0, 1]], ['A result comes in that breaks the plan', [0, 1, 2]], ['Each agent holds one piece of the truth', [2, 3]], ['Open ideas, checked against fixed limits', [1, 2, 3]]] },
  };
  const view = $('view'), camera = $('camera'), base = $('base'), next = $('incoming'), lens = $('lens'), ring = $('ring'), beam = $('beam');
  let world = 'disaster', light = 0;
  const art = (n) => { const w = WORLDS[world]; return `art/w/${world}${w.era === undefined ? '' : '-' + w.era}-${n}.webp?v=5`; };

  Object.entries(WORLDS).forEach(([key, w]) => $('picker').append(el('button', { type: 'button', textContent: w.name, value: key })));
  DIMS.forEach(([name, colour], i) => { const b = el('button', { type: 'button', value: i }, el('i'), el('span', { textContent: name })); b.style.setProperty('--c', colour); $('lights').append(b); });

  const glass = (area, stage, disc, rim, radius, rest, moved, own) => {
    let x = 0, y = 0, tx = 0, ty = 0, held = false, seen = false, frame = 0, init = false;
    const put = () => {
      const r = radius();
      for (const n of [disc, rim]) { n.style.setProperty('--x', x.toFixed(1) + 'px'); n.style.setProperty('--y', y.toFixed(1) + 'px'); n.style.setProperty('--r', r + 'px'); }
      moved?.(x, y);
    };
    const tick = (ms) => {
      frame = seen ? requestAnimationFrame(tick) : 0;
      if (!held) {
        [tx, ty] = rest();
        if (!still.matches) { tx += Math.sin(ms / 2100) * 24; ty += Math.cos(ms / 2700) * 14; }
      }
      if (!init) { x = tx; y = ty; init = true; put(); return; }
      const k = still.matches ? 1 : held ? .32 : .07;
      if (Math.abs(tx - x) + Math.abs(ty - y) < .2) return;
      x += (tx - x) * k; y += (ty - y) * k; put();
    };
    const hold = (e) => { const b = stage.getBoundingClientRect(); held = true; tx = e.clientX - b.left; ty = e.clientY - b.top; };
    area.addEventListener('pointermove', (e) => { if (!own?.(e)) hold(e); });
    area.addEventListener('pointerdown', (e) => { if (!own?.(e) && !e.target.closest('button, input, a')) hold(e); });
    for (const ev of ['pointerleave', 'pointercancel']) area.addEventListener(ev, (e) => { if (e.pointerType === 'mouse') held = false; });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !frame) frame = requestAnimationFrame(tick); }).observe(area);
    return { free: () => { held = false; }, put, to: (a, b) => { held = true; tx = a; ty = b; }, at: () => [x, y] };
  };

  let camX = 0, camY = 0;
  const spot = () => { const [x, y] = WORLDS[world].at[light]; return [x * camera.offsetWidth, y * camera.offsetHeight]; };
  const frameUp = () => {
    const [x, y] = spot();
    camX = clamp(view.clientWidth / 2 - x, Math.min(0, view.clientWidth - camera.offsetWidth), 0);
    camY = clamp(view.clientHeight / 2 - y, Math.min(0, view.clientHeight - camera.offsetHeight), 0);
    camera.style.transform = `translate(${camX.toFixed(1)}px, ${camY.toFixed(1)}px)`;
  };
  const aim = (x, y) => {
    const dx = x + camX - beam.parentElement.offsetLeft, dy = Math.max(40, y + camY - beam.parentElement.offsetTop - beam.offsetTop);
    beam.style.transform = `rotate(${(-Math.atan2(dx, dy)).toFixed(3)}rad) scale(1.4, ${((Math.hypot(dx, dy) + 30) / 100).toFixed(2)})`;
  };
  // Tighter inspection loupe (~96-132px radius) isolated strictly inside #view
  const ownTouch = (e) => small() && e.pointerType !== 'mouse';
  const prismLens = glass(view, camera, lens, ring, () => small() ? clamp(view.clientWidth * .28, 104, 132) : clamp(Math.min(view.clientWidth * .12, view.clientHeight * .21), 96, 132), spot, aim, ownTouch);
  // By touch: drag the picture sideways under the lens, or tap to send the lens somewhere. Up and down still scrolls the page
  let grab = null;
  view.addEventListener('pointerdown', (e) => { grab = ownTouch(e) && e.isPrimary ? { x: e.clientX, cam: camX, lens: prismLens.at(), pan: false } : null; });
  view.addEventListener('pointermove', (e) => {
    if (!grab || !e.isPrimary) return;
    const dx = e.clientX - grab.x;
    if (!grab.pan && Math.abs(dx) < 8) return;
    if (!grab.pan) { grab.pan = true; camera.style.transition = 'none'; }
    camX = clamp(grab.cam + dx, Math.min(0, view.clientWidth - camera.offsetWidth), 0);
    camera.style.transform = `translate(${camX.toFixed(1)}px, ${camY.toFixed(1)}px)`;
    // the lens stays put on screen; once the picture runs out, the rest of the drag moves the lens toward that edge
    const spare = grab.cam + dx - camX, [lx, ly] = grab.lens;
    prismLens.to(clamp(lx + grab.cam - spare, 40, view.clientWidth - 40) - camX, ly);
  });
  const drop = (e) => {
    if (!grab) return;
    const b = camera.getBoundingClientRect();
    if (!grab.pan && e.type === 'pointerup') prismLens.to(e.clientX - b.left, e.clientY - b.top);
    camera.style.transition = ''; grab = null;
  };
  for (const ev of ['pointerup', 'pointercancel']) view.addEventListener(ev, drop);
  new ResizeObserver(frameUp).observe(view);

  const ready = new Map();
  const load = (src) => { if (!ready.has(src)) { const i = new Image(); i.src = src; ready.set(src, i.decode().catch(() => ready.delete(src))); } return ready.get(src); };
  let turn = 0;
  const showScene = async () => {
    const src = art(0), mine = ++turn;
    if (base.getAttribute('src') === src && next.style.opacity !== '1') return;
    await load(src); if (mine !== turn) return;
    next.src = src; await next.decode().catch(() => {}); if (mine !== turn) return;
    next.style.opacity = 1;
    setTimeout(async () => { if (mine !== turn) return; base.src = src; await base.decode().catch(() => {}); if (mine === turn) next.style.opacity = 0; }, still.matches ? 0 : 520);
  };
  const showLens = async () => { const src = art(light + 1); await load(src); if (src === art(light + 1)) lens.style.backgroundImage = `url(${src})`; };

  const words = () => {
    const w = WORLDS[world], [name, colour, question, range] = DIMS[light], [answer, on] = w.a[light];
    $('prism').style.setProperty('--light', colour);
    $('could').textContent = w.could;
    $('question').textContent = `${name} — ${question}`;
    $('answer').textContent = answer;
    $('range').setAttribute('aria-label', name + ': where this kind of world could sit');
    $('range').replaceChildren(...range.map((t, i) => el('li', { textContent: t, className: on.includes(i) ? 'on' : '' })));
    base.alt = `${w.name} simulation viewport.`;
    $('picker').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.value === world)));
    $('lights').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.value === light)));
  };
  const clock = () => {
    const w = WORLDS[world], box = $('time');
    box.hidden = w.era === undefined;
    if (w.years) {
      const year = el('b', { textContent: w.years[w.era] });
      const range = el('input', { type: 'range', id: 'year', min: 0, max: w.years.length - 1, step: 1, value: w.era });
      range.setAttribute('aria-label', 'Year'); range.setAttribute('aria-valuetext', w.years[w.era]);
      range.addEventListener('input', () => { w.era = +range.value; year.textContent = w.years[w.era]; range.setAttribute('aria-valuetext', w.years[w.era]); showScene(); showLens(); });
      box.replaceChildren(el('p', {}, el('span', { textContent: 'Same harbor, any year' }), year), range);
      if (seenPrism) w.years.forEach((_, i) => load(`art/w/${world}-${i}-0.webp`));
    } else if (w.ages) {
      const row = el('div', {}, ...w.ages.map((t, i) => { const b = el('button', { type: 'button', textContent: t }); b.setAttribute('aria-pressed', String(i === w.era)); b.addEventListener('click', () => { w.era = i; press(row, b); showScene(); showLens(); }); return b; }));
      row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Age');
      box.replaceChildren(el('p', { textContent: 'Same valley, any age' }), row);
      if (seenPrism) w.ages.forEach((_, i) => load(`art/w/${world}-${i}-0.webp`));
    }
  };
  let seenPrism = false;
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { seenPrism = true; o.disconnect(); showLens(); clock(); } }, { rootMargin: '400px' }).observe(view);
  $('picker').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.value === world) return; world = b.value; if (small()) center($('picker'), b); prismLens.free(); lens.style.backgroundImage = 'none'; words(); clock(); showScene(); showLens(); frameUp(); });
  $('lights').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; light = +b.value; if (small()) center($('lights'), b); prismLens.free(); words(); showLens(); frameUp(); });
  $('lights').addEventListener('pointerover', (e) => { const b = e.target.closest('button'); if (b) load(art(+b.value + 1)); });
  words(); clock(); frameUp();

  // ---- #1: Hero Digital-Twin Lens (lazy-loaded after window load) ------------------------------
  const hero = $('hero'), stage = hero.querySelector('.stage');
  if (!matchMedia('(max-aspect-ratio: 3/5)').matches) {
    addEventListener('load', () => load('art/city-lens.webp?v=3').then(() => {
      $('hero-lens').style.backgroundImage = 'url(art/city-lens.webp?v=3)';
      // Gentle resting path: along the lower docks, up to the old hill on one side and the moons on the other
      glass(hero, stage, $('hero-lens'), $('hero-ring'), () => clamp(innerWidth * .105, 95, 185), () => { const u = Math.sin(performance.now() / 5600); return [stage.offsetWidth * (.5 + .37 * u), stage.offsetHeight * (.74 - .42 * Math.abs(u) ** 2.5)]; }, (x) => {
        const at = x / stage.offsetWidth, age = at < .25 ? 'THE OLD HARBOR' : at < .75 ? 'THE HARBOR NOW' : 'THE HARBOR ONE DAY';
        if ($('hero-age').textContent !== age) $('hero-age').textContent = age;
      });
    }));
  }

  // ---- #3: Watch / Crisis — 2-Tab Preview (Your Order / World State) ---------------------------
  const FATES = {
    idle: {
      order: [
        ['cost', 'Awaiting your call — 01:30 on the clock.'],
        ['grid', [['SENSORS', 'CONFLICTED', true], ['CONFIDENCE', '71% (SAT ONLY)', true], ['CLOCK', '01:30', false], ['SEAT', 'DUTY OFFICER', false]]],
        ['turn', 'Pick one of the three preset orders or inspect natural-language adjudication. Every choice mutates ground truth and dispatches private reactions to other seats.'],
      ],
      state: [
        ['cost', 'Current Ground Truth (Pre-Commit)'],
        ['log', [
          ['session_draw', 'sensor_anomaly_high_cloud (hidden)', 'private'],
          ['seat_01.belief', '5 inbound tracks, radar clear', ''],
          ['seat_02.belief', 'unaware of warning alert', 'private'],
          ['cas_commit', 'TURN_01 // OPEN', ''],
        ]],
        ['turn', 'Your seat only sees its authorized projection. Ground truth remains hidden until verified or resolved.'],
      ],
    },
    launch: {
      order: [
        ['cost', 'Your missiles are away. Then the screen clears.'],
        ['who', 'Radar Room // Ground Verification'],
        ['q', '“All five tracks just vanished. Sunlight reflection on high cloud. There was never anything inbound.”'],
        ['turn', 'Their retaliatory launch just lit up every sensor on the board. Those tracks are real.'],
      ],
      state: [
        ['cost', 'Committed State Diff — Authorize Launch'],
        ['log', [
          ['strategic_posture', 'DEFCON_2 → RETALIATION_COMMITTED', 'alert'],
          ['ground_truth.tracks', '0 hostile (false positive confirmed)', ''],
          ['seat_02.report', 'PRIVATE: “Opponent launched unprovoked.”', 'private'],
          ['scene_transition', 'terminal: exchange_escalation', 'alert'],
        ]],
        ['turn', 'One irreversible order committed to the causal log; opposing AI seats immediately react to your launch telemetry.'],
      ],
    },
    hold: {
      order: [
        ['cost', 'Seventy seconds of silence. Then the tracks vanish.'],
        ['who', 'Colonel Reyes // Red Line'],
        ['q', '“Sunlight on high cloud. You were right, and you had no proof to back it. Command wants you in front of a board by morning.”'],
        ['turn', 'Because hidden conditions can be drawn fresh per Session, holding fire on the next run could cost you a city.'],
      ],
      state: [
        ['cost', 'Committed State Diff — Hold Fire'],
        ['log', [
          ['strategic_posture', 'DEFCON_2 → STAND_DOWN', ''],
          ['duty_officer.standing', 'trusted → under_review', 'alert'],
          ['seat_02.report', 'PRIVATE: “No launch signature detected.”', 'private'],
          ['cas_commit', 'TURN_01 // VERIFIED', ''],
        ]],
        ['turn', 'No war started, yet your seat’s standing with Command still records the risk you took without proof.'],
      ],
    },
    talk: {
      order: [
        ['cost', 'The clock holds. Direct channel opened.'],
        ['who', 'General Orlov // Private Hotline'],
        ['q', '“You see five missiles. I see your bombers turning north. Give me one reason not to assume you’re striking first.”'],
        ['turn', 'Negotiate in your own words while he answers from his own private intel. When the call closes, the referee rules on what changed and the clock resumes.'],
      ],
      state: [
        ['cost', 'Committed State Diff — Open Hotline'],
        ['log', [
          ['channel.hotline', 'closed → private_bilateral_active', 'private'],
          ['seat_02.belief', 'believes Blue bombers are mobilizing', 'private'],
          ['phase_clock', 'paused for bounded dialogue turn', ''],
          ['adjudication', 'referee evaluates trust_delta on close', ''],
        ]],
        ['turn', 'Private dialogue stays isolated from uninvited seats until someone discloses it or changes posture.'],
      ],
    },
    words: {
      order: [
        ['cost', 'Say it in plain English. The runtime handles the rest.'],
        ['turn', 'Example order: “Stall Command for thirty seconds and patch in the northern over-the-horizon radar directly.”'],
        ['ol', [
          ['Parsed.', 'The runtime maps your intent against authored Operations and preconditions.'],
          ['Adjudicated.', 'If no preset matches, the referee rules on it as a novel attempt, asks for clarification, or denies it—per your policy.'],
          ['Bounded.', 'Every proposed state write is validated against protected keys and budgets before commit.'],
          ['Recorded.', 'Approved deltas commit to the world log and trigger private reactions across seats.'],
        ]],
      ],
      state: [
        ['cost', 'Natural Language Adjudication Envelope'],
        ['log', [
          ['action_kind', 'novel_attempt (bounded_generative)', ''],
          ['allowed_targets', 'radar_link, command_timer (disjoint)', ''],
          ['protected_keys', 'launch_codes [DENIED TO REFEREE]', 'alert'],
          ['disclosure_scope', 'actor_only → private_report', 'private'],
        ]],
        ['turn', 'Authors decide how wide the envelope is—from strict authored menus to bounded or open natural-language agency.'],
      ],
    },
  };
  let activeFate = 'idle', activeFateTab = 'order';
  const renderFate = () => {
    const box = $('fate');
    box.classList.toggle('how', activeFate === 'words');
    const items = FATES[activeFate][activeFateTab];
    box.replaceChildren(...items.map(([kind, payload]) => {
      if (kind === 'ol') return el('ol', {}, ...payload.map(([b, t]) => el('li', {}, el('b', { textContent: b }), ' ' + t)));
      if (kind === 'grid') return el('div', { className: 'sit-grid' }, ...payload.map(([k, v, warn]) => el('div', { className: 'sit-cell' + (warn ? ' warn' : '') }, el('span', { textContent: k }), el('strong', { textContent: v }))));
      if (kind === 'log') return el('ul', { className: 'state-log' }, ...payload.map(([k, v, cls]) => el('li', {}, el('span', { className: 'k', textContent: k }), el('span', { className: 'v ' + cls, textContent: v }))));
      return el(kind === 'q' ? 'q' : 'p', { textContent: payload, className: kind === 'q' ? '' : kind });
    }));
  };
  $('answers').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    press($('answers'), b);
    activeFate = b.dataset.fate;
    renderFate();
    if (small()) $('fate-tabs').parentElement.scrollIntoView({ block: 'start', behavior: still.matches ? 'instant' : 'smooth' });
  });
  $('fate-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('fate-tabs').querySelectorAll('button').forEach((t) => t.setAttribute('aria-selected', String(t === b)));
    activeFateTab = b.dataset.tab;
    renderFate();
  });
  renderFate();

  // ---- #4: Govern the Runtime — Profiles + Live Runtime Contract -------------------------------
  const PROFILES = [
    { name: 'Deterministic Wargame', values: [0, 0, 0, 2, 0] },
    { name: 'Bounded Hybrid', values: [2, 1, 0, 2, 2] },
    { name: 'Human-in-the-Loop', values: [2, 2, 1, 1, 2] },
    { name: 'Open Sandbox', values: [3, 0, 1, 1, 1] },
  ];
  const DIALS = [
    ['Adjudicative Spectrum', 2, [
      ['Authored', 'You write every outcome. Identical choices yield identical results.', 'Your rulebook decides.'],
      ['Assisted', 'Rules stand; a model fills only the gaps you explicitly declare.', 'Your rulebook decides, with a model filling declared gaps.'],
      ['Bounded generative', 'A referee model proposes outcomes inside explicit limits and budgets.', 'A referee model decides inside your limits.'],
      ['Open generative', 'A model may introduce novel facts while permissions and protected keys still hold.', 'A model can invent beyond listed facts, inside your permissions.'],
    ]],
    ['Commitment Authority', 1, [
      ['Automatic', 'Validated proposals commit immediately without human sign-off.', 'Valid results commit immediately.'],
      ['Policy-gated', 'Proposals commit automatically only inside granted limits and budgets.', 'Auto-commits only within your granted policy envelope.'],
      ['Human-reviewed', 'Every generated proposal pauses at a Director review card before commit.', 'Nothing generated counts until a person approves it.'],
    ]],
    ['Continuity', 0, [
      ['Rules & schedule', 'Clocks, triggers, and deterministic rules advance the world offstage.', 'Offstage, clocks and rules keep the world moving.'],
      ['Model-advanced', 'At turn boundaries, a continuity model advances offstage threads within bounds.', 'Offstage, a bounded model advances the world between turns.'],
    ]],
    ['Scheduling Strategy', 2, [
      ['Standard sequential', 'Seats act in a fixed round-robin order.', 'Seats take turns in fixed order.'],
      ['Reactive sequential', 'Events and floor queues decide who acts next.', 'Whoever has reason to act takes the floor next.'],
      ['Simultaneous', 'Every side submits orders in secret; everything resolves together.', 'Everyone decides in secret and moves land at once.'],
    ]],
    ['Seats', 2, [
      ['People', 'Human participants hold every Actor, Director, and Observer seat.', 'People hold every seat.'],
      ['AI models', 'Autonomous models fill the seats while you observe and inspect.', 'AI models hold every seat.'],
      ['Both', 'Human and AI participants share the same table under identical rules.', 'People and AI models share the table under the same rules.'],
    ]],
  ];

  const state = [...PROFILES[1].values];
  const dialRows = [], dialNotes = [];

  const renderContract = (hintText) => {
    const match = PROFILES.find((p) => p.values.every((v, idx) => v === state[idx]));
    $('profile-pill').textContent = match ? match.name : 'Custom';
    $('profiles').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(match && b.textContent === match.name)));

    const adjLabel = DIALS[0][2][state[0]][0];
    const gateLabel = state[0] === 0 ? 'Deterministic (no gate)' : DIALS[1][2][state[1]][0];
    const steps = [
      ['01 · Seats', DIALS[4][2][state[4]][0]],
      ['02 · Scheduling', DIALS[3][2][state[3]][0]],
      ['03 · Adjudication & Gate', `${adjLabel} → ${gateLabel}`],
      ['04 · Continuity', DIALS[2][2][state[2]][0]],
    ];
    $('pipeline').replaceChildren(...steps.map(([k, v]) => el('li', {}, el('span', { className: 'step-label', textContent: k }), el('span', { className: 'step-val', textContent: v }))));
    $('verdict').textContent = DIALS.map((d, i) => i === 1 && state[0] === 0 ? 'Nothing is generated, so nothing waits for review.' : d[2][state[i]][2]).join(' ');
    if (hintText) $('dial-detail').textContent = hintText;
    dialNotes.forEach((n, i) => { n.textContent = DIALS[i][2][state[i]][1]; });
  };

  PROFILES.forEach((p) => {
    const b = el('button', { type: 'button', textContent: p.name });
    b.addEventListener('click', () => {
      p.values.forEach((v, i) => {
        state[i] = v;
        const btns = dialRows[i].querySelectorAll('button');
        press(dialRows[i], btns[v]);
      });
      renderContract(`Profile loaded: ${p.name}. Adjust any lever to customize.`);
    });
    $('profiles').append(b);
  });

  DIALS.forEach(([name, , options], i) => {
    const seg = el('div', { className: 'seg', role: 'group' }, ...options.map(([label, desc], n) => {
      const b = el('button', { type: 'button', textContent: label, value: n });
      b.setAttribute('aria-pressed', String(n === state[i]));
      b.addEventListener('pointerenter', () => { $('dial-detail').textContent = `${name} — ${desc}`; });
      return b;
    }));
    seg.setAttribute('aria-label', name);
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      state[i] = +b.value;
      press(seg, b);
      renderContract(`${name}: ${options[state[i]][1]}`);
    });
    dialRows.push(seg);
    dialNotes.push(el('p', { className: 'dial-note m-only' }));
    $('dials').append(el('div', { className: 'dial' }, el('h3', { textContent: name }), seg, dialNotes[i]));
  });
  renderContract('Hover or toggle any lever to inspect what it enforces on the runtime.');

  // ---- #5: Meet the Architect — Live Console Preview -------------------------------------------
  {
    const box = $('draft'), badge = $('mode-badge');
    const P = (className, textContent) => el('p', { className, textContent });
    const B = (textContent, className, fn) => { const b = el('button', { type: 'button', textContent, className }); b.addEventListener('click', fn); return b; };
    const show = (...n) => box.replaceChildren(...n);
    const settle = (row, text, again) => { row.replaceWith(P('done', text), el('div', { className: 'row' }, B('Reset preview', '', again))); };

    const setBadge = (text, cls = '') => { badge.textContent = text; badge.className = 'mode-badge' + (cls ? ' ' + cls : ''); };

    const MODES = {
      ask: () => {
        setBadge('READ-ONLY · NO CHANGES MADE');
        const ans1 = el('p', { className: 'told' });
        ans1.innerHTML = 'Make it an <strong>object</strong> if it only carries out orders—every model-played actor costs an LLM call each turn. Keep changing facts out of prose descriptions and store them as attributes instead.';
        const ans2 = el('p', { className: 'told' });
        ans2.innerHTML = 'To hide a fact from players in play, prefix its attribute key with <code>_</code> or <code>hidden_</code> (for example <code>hidden_hull_damage</code>). The referee and your rules still read it, while seats cannot.';
        show(
          P('said', '“Should a patrol unit be an actor or an object—and how do I hide its damaged hull from the other side?”'),
          ans1,
          ans2,
          P('note', 'Grounded in PyScrAi’s authoring ontology. Ask never mutates your Scenario manifest.')
        );
      },
      action: () => {
        setBadge('CONFIRMATION REQUIRED', 'confirm');
        const row = el('div', { className: 'row' },
          B('Approve & Commit', 'yes', () => settle(row, 'Committed. 3 manifest changes applied as one reviewed save.', MODES.action)),
          B('Reject', '', () => settle(row, 'Rejected. Draft discarded — your Scenario is untouched.', MODES.action))
        );
        const card = el('div', { className: 'confirm-card' },
          el('div', { className: 'confirm-head' }, el('span', { textContent: 'PROPOSED MANIFEST DIFF' }), el('span', { textContent: '3 OPERATIONS · VALIDATED' })),
          el('ul', { className: 'diff' },
            ...[
              ['mod', '~', 'coastal_substation.attributes_v1.power: online → offline'],
              ['add', '+', 'scheduled_event: grid_blackout @ 02:00 (trigger: turn_clock)'],
              ['add', '+', 'harbor_backup_gen.attributes_v1.comms_relay: sole_active_hub'],
            ].map(([k, sym, txt]) => el('li', { className: k }, el('span', { textContent: sym }), txt))
          ),
          row
        );
        show(
          P('said', '“Knock out the coastal substation at 02:00 and make the harbor master’s backup generator the only live comms hub.”'),
          P('told', 'Staged a validated diff against your active draft. Review and approve to commit:'),
          card
        );
      },
      ingest: () => {
        setBadge('HIL REVIEW', 'hil');
        const facts = [
          ['4 Factions extracted', 'Bridge loyalists, Engineering Guild, Habitation Council, Navigation AI'],
          ['6 Ship Sectors mapped', 'Command Deck, Reactor Spine, Cryo Vaults, Hydroponics, Comms Array, Docking Ring'],
          ['2 Hidden Clocks detected', 'Course drift threshold (80 yrs) & hidden reserve-fuel depletion'],
        ];
        let left = facts.length;
        const make = B('Create Draft Manifest', 'yes', () => settle(row, 'Draft manifest created exclusively from confirmed facts.', MODES.ingest));
        make.disabled = true;
        const row = el('div', { className: 'row' }, make);
        show(
          P('said', '“A generation ship 80 years from landfall discovers its navigation AI has been quietly altering course while rival factions maneuver for control of the bridge.”'),
          el('div', { className: 'ingest-chips' }, el('span', { textContent: '4 FACTIONS' }), el('span', { textContent: '6 SHIP SECTORS' }), el('span', { textContent: '2 HIDDEN CLOCKS' })),
          el('ul', { className: 'facts-list' }, ...facts.map(([t, q]) => el('li', {},
            el('div', {}, el('strong', { textContent: t }), el('q', { textContent: q })),
            B('Confirm', '', (e) => { const b = e.currentTarget; if (b.classList.contains('ok')) return; b.classList.add('ok'); b.textContent = 'Confirmed'; if (!--left) make.disabled = false; })
          ))),
          row
        );
      },
    };
    $('modes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; press($('modes'), b); MODES[b.dataset.mode](); });
    MODES.ask();
  }
  fit();

  // ---- #6: Workstation Screenshots & Lightbox --------------------------------------------------
  const shots = $('shots');
  const move = (way) => shots.scrollBy({ left: way * shots.clientWidth * .8, behavior: still.matches ? 'auto' : 'smooth' });
  $('prev').addEventListener('click', () => move(-1));
  $('next').addEventListener('click', () => move(1));
  const viewer = $('viewer');
  const show = (src, alt, title) => {
    $('viewer-img').src = src;
    $('viewer-img').alt = alt;
    $('viewer-title').textContent = title;
    viewer.showModal();
  };
  shots.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) show(button.dataset.full, button.querySelector('img').alt, button.closest('figure').querySelector('strong').textContent);
  });
  $('full-prism').addEventListener('click', () => show('prism.svg', 'The full Scenario Prism diagram, with its eight dimensions, the runtime axes, Situations and Catalysts.', 'The full Scenario Prism'));
  $('viewer-close').addEventListener('click', () => viewer.close());

  // ---- Ambient Dust Motion ---------------------------------------------------------------------
  const TAU = Math.PI * 2, rnd = Math.random;
  const DRAW = {
    dust: {
      n: 72,
      make: (p, fresh) => { p.t = rnd(); p.d = fresh ? rnd() : 0; p.v = .018 + rnd() * .03; p.r = .5 + rnd() ** 3 * 1.5; p.f = rnd() * TAU; },
      step: (p, dt) => (p.d += p.v * dt) < 1,
      draw: (c, p, w, h, now, tall) => {
        const a = (p.t - .5) * (tall ? .78 : 1.95), len = p.d * h * .64;
        const x = w * .5 + Math.sin(a) * len + Math.sin(now * .5 + p.f) * 5, y = h * .15 + Math.cos(a) * len;
        c.globalAlpha = Math.min(1, p.d * 5) * Math.min(1, (1 - p.d) * 4) * (.28 + .28 * Math.sin(now * 1.3 + p.f));
        c.fillStyle = ['#8be9fd', '#9ec5ff', '#b9f5df', '#b5d6ff', '#d8c8ff'][Math.min(4, p.t * 5 | 0)];
        c.beginPath(); c.arc(x, y, p.r, 0, TAU); c.fill();
      },
    },
  };
  document.querySelectorAll('canvas[data-motion]').forEach((canvas) => {
    const kind = DRAW[canvas.dataset.motion], c = canvas.getContext('2d');
    const bits = Array.from({ length: kind.n }, () => { const p = {}; kind.make(p, true); return p; });
    let on = false, last = 0, frame = 0;
    const tick = (ms) => {
      frame = on ? requestAnimationFrame(tick) : 0;
      if (!on || ms - last < 32) return;
      const dt = Math.min(.1, (ms - last) / 1000); last = ms;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      c.clearRect(0, 0, w, h);
      for (const p of bits) { if (!kind.step(p, dt)) kind.make(p); kind.draw(c, p, w, h, ms / 1000, h > w); }
    };
    const set = (seen) => { on = seen && !still.matches; if (on && !frame) frame = requestAnimationFrame(tick); if (!on) c.clearRect(0, 0, canvas.width, canvas.height); };
    let seen = false;
    new IntersectionObserver(([e]) => set(seen = e.isIntersecting)).observe(canvas);
    still.addEventListener('change', () => { set(seen); });
  });
}
