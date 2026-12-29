{
  const $ = (id) => document.getElementById(id);
  const press = (group, chosen) => group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === chosen)));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  // ---- The deck --------------------------------------------------------------------------------
  const root = document.documentElement, panels = [...document.querySelectorAll('main > section')];
  const deck = () => root.classList.contains('deck'), slides = () => root.classList.contains('slides'), stack = $('main');
  const phone = matchMedia('(max-width: 1000px)'), small = () => phone.matches && !deck();
  const center = (strip, b) => strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: still.matches ? 'instant' : 'smooth' });
  let mark = () => {};
  const fit = () => {
    // Every section is one screen: the deck on a computer, slides on a phone. Only a very low window scrolls freely
    const wide = innerWidth >= 1000;
    root.classList.toggle('deck', wide && innerHeight >= 520); root.classList.toggle('slides', !wide && innerHeight >= 460);
    root.style.setProperty('--h', (innerHeight / 860).toFixed(3));
    if (!deck() && !slides()) return;
    for (const p of panels) {
      if (!p.classList.contains('fit')) continue;
      let z = slides() ? clamp(Math.min(innerWidth / 430, innerHeight / 780), 1, 1.4) : Math.min(1.28, innerWidth / 1220);
      const least = slides() ? .82 : .5, over = () => p.scrollHeight > p.clientHeight + 1;
      p.classList.remove('over');
      do { p.style.setProperty('--z', z.toFixed(2)); z -= .03; } while (z > least && over());
      p.classList.toggle('over', slides() && over());
      // The Horizon's arc runs just under its opening lines, wherever they end on this screen
      const dawn = deck() && p.querySelector('.dawn');
      if (dawn) p.style.setProperty('--arc', Math.round(dawn.getBoundingClientRect().bottom - p.getBoundingClientRect().top + 14) + 'px');
    }
  };
  const here = () => Math.min(panels.length - 1, Math.round(scrollY / innerHeight));
  let landedAt = 0, gliding = 0, goal = 0, from = 0, idle = 0, touching = false;
  let leaving = null;
  const halt = () => { cancelAnimationFrame(gliding); gliding = 0; leaving?.cancel(); leaving = null; };
  const go = (i) => {
    halt(); clearTimeout(idle);
    goal = clamp(i, 0, panels.length - 1);
    const a = scrollY, d = goal * innerHeight - a, t0 = performance.now(), ms = clamp(800 + Math.abs(d) * .65, 1000, 1950);
    const land = () => { scrollTo({ top: a + d, behavior: 'instant' }); from = goal; landedAt = performance.now() + (still.matches ? 900 : 0); }; // a fade is short: the rest of the same flick must not count as another
    if (Math.abs(d) < 2 || (still.matches && !stack.animate)) return land();
    // A visitor whose system asks for less motion gets a soft fade from one section to the next instead of the glide
    if (still.matches) {
      gliding = 1; leaving = stack.animate({ opacity: [1, 0] }, { duration: 170, easing: 'ease-in', fill: 'forwards' });
      leaving.onfinish = () => { land(); halt(); stack.animate({ opacity: [0, 1] }, { duration: 340, easing: 'ease-out' }); };
      return;
    }
    const step = (now) => {
      const t = Math.min(1, Math.max(0, now - t0) / ms), k = t * t * t * (t * (t * 6 - 15) + 10); // starts and lands softly
      scrollTo({ top: a + d * k, behavior: 'instant' });
      if (t < 1) gliding = requestAnimationFrame(step); else { gliding = 0; from = goal; landedAt = performance.now(); }
    };
    gliding = requestAnimationFrame(step);
  };
  const settle = () => {
    if (!deck() || gliding || touching || $('viewer').open) return;
    const at = scrollY / innerHeight, way = Math.sign(at - from), edge = way > 0 ? Math.floor(at + .002) : Math.ceil(at - .002);
    go(Math.abs(at - edge) * innerHeight > 60 ? edge + way : edge);
  };
  const soon = () => { clearTimeout(idle); if (!gliding) idle = setTimeout(settle, 110); };
  {
    const names = ['Opening', 'Prism', 'Architect', 'Authority', 'Decide', 'Interface', 'Horizon', 'Build'];
    // The dots start at the Prism; the logo is the way back to the opening
    $('dots').append(...panels.map((p, i) => { const a = document.createElement('a'); a.href = '#' + p.id; a.title = names[i]; a.setAttribute('aria-label', names[i]); return a; }).slice(1));
    // On a phone the header is the way around: it marks the section on screen and keeps its name in view
    const tabs = document.querySelector('.bar nav'), links = [...tabs.children];
    const near = () => { let n = 0; panels.forEach((p, i) => { if (p.getBoundingClientRect().top <= innerHeight * .4) n = i; }); const box = slides() ? stack : root; return (slides() ? stack.scrollTop : scrollY) + box.clientHeight > box.scrollHeight - 4 ? panels.length - 1 : n; };
    let shown = '';
    mark = () => {
      // The first screen says "In development"; every other one shows the small logo
      $('bar').classList.toggle('solid', deck() ? scrollY > innerHeight * .5 : panels[0].getBoundingClientRect().bottom < 120);
      const at = here(), id = small() ? panels[near()].id : deck() ? panels[at].id : '';
      [...$('dots').children].forEach((a, i) => i + 1 === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      if (id === shown) return;
      shown = id;
      for (const a of links) if (a.hash === '#' + id) { a.setAttribute('aria-current', 'true'); if (small()) center(tabs, a); } else a.removeAttribute('aria-current');
      if (id === 'hero' && small()) center(tabs, links[0]);
    };
    addEventListener('scroll', mark, { passive: true }); stack.addEventListener('scroll', mark, { passive: true });
    from = here();
    addEventListener('scroll', soon, { passive: true });
    // One turn of the wheel, or one flick, is one section: a single glide with nothing jerking underneath it
    let turned = 0, sum = 0, armed = true;
    addEventListener('wheel', (e) => {
      if (!deck() || e.ctrlKey || $('viewer').open || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY || e.target.closest('.menu')) return;
      e.preventDefault();
      const now = performance.now(), quiet = now - turned > 180; turned = now;
      if (gliding) return;
      if (quiet || now - landedAt > 320) { if (!armed || quiet) sum = 0; armed = true; }
      if (!armed) return;
      sum += e.deltaY * (e.deltaMode ? 30 : 1);
      if (Math.abs(sum) >= 12) { const way = Math.sign(sum); sum = 0; armed = false; go(here() + way); }
    }, { passive: false });
    addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]'); if (!a || !deck() || e.defaultPrevented || a.classList.contains('skip')) return;
      const i = a.hash === '#main' ? 0 : panels.findIndex((p) => '#' + p.id === a.hash); if (i < 0) return;
      e.preventDefault(); history.replaceState(null, '', a.hash); go(i);
    });
    addEventListener('touchstart', () => { touching = true; halt(); }, { passive: true });
    for (const x of ['touchend', 'touchcancel']) addEventListener(x, () => { touching = false; soon(); }, { passive: true });
    addEventListener('keydown', (e) => {
      if (!deck() || $('viewer').open || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, #shots')) return;
      const way = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key] ?? (e.key === ' ' && !e.target.closest('button, a') ? (e.shiftKey ? -1 : 1) : 0);
      if (way) { e.preventDefault(); go((gliding ? goal : here()) + way); }
    });
    let at = 0;
    addEventListener('scroll', () => { clearTimeout(at); at = setTimeout(() => { root.dataset.at = here(); }, 120); }, { passive: true });
    addEventListener('resize', () => { const i = +(root.dataset.at || 0), was = deck(); halt(); fit(); mark(); if (was && deck()) from = i, scrollTo({ top: i * innerHeight, behavior: 'instant' }); });
  }
  fit();
  const landed = () => {
    fit(); mark(); const i = panels.findIndex((p) => '#' + p.id === location.hash);
    if (slides() && i > 0 && !moved) panels[i].scrollIntoView({ behavior: 'instant' });
    if (deck() && i > 0 && !moved) { halt(); from = i; scrollTo({ top: i * innerHeight, behavior: 'instant' }); }
  };
  let moved = false;
  for (const x of ['wheel', 'keydown', 'pointerdown', 'touchstart']) addEventListener(x, () => { moved = true; }, { passive: true, once: true });
  landed(); addEventListener('load', landed); document.fonts?.ready.then(landed);
  for (const id of ['fate', 'draft']) { const n = $(id), p = n.closest('section'); new MutationObserver(() => { if ((deck() || slides()) && p.scrollHeight > p.clientHeight + 1) fit(); }).observe(n, { childList: true }); }


  // ---- #2: The Scenario Prism: a world in a sentence -----------------------------------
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
  // One sentence, six phrases. Each phrase carries where it puts the world: [text, { dimension: positions on it }]
  const SAY = [
    ['Who or what it is about', '#ffa663', [
      ['A night nurse', { 1: [0] }], ['A harbor pilot', { 1: [0] }], ['A village priest', { 1: [0] }], ['A family of five', { 1: [1] }], ['A crew of thieves', { 1: [1] }], ['A platoon sergeant', { 1: [1] }],
      ['A jury of strangers', { 1: [1] }], ['A plant manager', { 1: [2] }], ['A ship’s computer', { 1: [2] }], ['A union organizer', { 1: [3] }], ['A lab full of AI agents', { 1: [3] }], ['A rival trading house', { 1: [3] }],
      ['A prime minister', { 1: [4] }], ['An unmanned assembly line', { 1: [2] }], ['A rising empire', { 1: [4, 5] }], ['A species nobody has met', { 1: [4, 5] }], ['The voices of one mind', { 1: [0] }]]],
    ['Where and when', '#63e6a1', [
      ['in one apartment, tonight', { 3: [0, 2] }], ['in a flooded city', { 3: [1, 3] }], ['in Athens, 431 BC', { 3: [1, 2] }], ['in Halifax, 1917', { 3: [1] }], ['in Berlin, 1948', { 3: [1, 2] }], ['in orbit, 2190', { 3: [1, 3] }],
      ['in a mining town, this winter', { 3: [2, 3] }], ['at a power plant, night shift', { 3: [3] }], ['on a trading floor, Monday', { 3: [3] }], ['on a frozen border', { 3: [1] }], ['in a small-town courtroom', { 3: [0, 2] }],
      ['in a school, last week of term', { 3: [0, 2] }], ['on a generation ship', { 3: [0, 3] }], ['in a kingdom that never existed', { 3: [0, 1] }], ['on a factory floor, third shift', { 3: [1, 3] }]]],
    ['What is happening', '#ff7a7f', [
      ['The only bridge is failing', { 0: [2, 4], 5: [1] }], ['The food runs out in nine days', { 0: [2, 3], 5: [1] }], ['The reactor will not cool', { 0: [2, 4], 5: [3] }], ['An old friend wants a favor', { 0: [0], 5: [2] }], ['Someone in the room is lying', { 0: [0, 1], 5: [2] }],
      ['A body has turned up', { 0: [1], 5: [2] }], ['Everyone just got a vote', { 0: [0], 5: [3] }], ['The strike starts tomorrow', { 0: [0, 3], 5: [2] }], ['The market opens in an hour', { 0: [3], 5: [3] }], ['Two heirs claim one crown', { 0: [0, 5], 5: [2] }],
      ['The signal came from inside', { 0: [1, 5], 5: [1] }], ['The map is wrong', { 0: [1, 4], 5: [0] }], ['The ceasefire ends at noon', { 0: [4, 5], 5: [3] }], ['The fleet is already moving', { 0: [4, 5], 5: [1] }], ['One bearing is running hot', { 0: [2, 4], 5: [1] }]]],
    ['Who knows what', '#a18dff', [
      ['nobody else knows yet', { 6: [3] }], ['four people hold the answer', { 6: [3] }], ['no two witnesses agree', { 6: [2, 4] }], ['every report is two days old', { 6: [4] }], ['the sensors disagree', { 6: [2, 4] }],
      ['the other side has its own plan', { 6: [2] }], ['the whole city is watching', { 6: [1] }], ['everybody can see everything', { 6: [0] }]]],
    ['How time moves', '#ffd36e', [
      ['minute by minute', { 2: [2], 4: [1] }], ['hour by hour', { 2: [2], 4: [1] }], ['day by day', { 2: [1], 4: [0, 1] }], ['season by season', { 2: [0], 4: [1] }], ['a year at a time', { 2: [0], 4: [1] }], ['scene by scene', { 2: [2], 4: [2] }],
      ['only when someone acts', { 2: [2], 4: [0] }], ['with every phone call', { 2: [1], 4: [2] }]]],
    ['Who settles it', '#ff94c4', [
      ['your rulebook', { 7: [0] }], ['your rulebook with a model filling gaps', { 7: [1] }], ['a model inside your limits', { 7: [2] }], ['an open-ended model', { 7: [3] }]]],
  ];
  const STARTS = {
    'Disaster Response': [[0, 1, 0, 3, 1, 1], [1, 3, 0, 0, 0, 2]],
    'Strategic Command': [[12, 4, 12, 5, 2, 2], [14, 2, 13, 2, 3, 2]],
    'Social Simulation': [[3, 0, 3, 0, 0, 2], [9, 6, 7, 6, 2, 2], [6, 11, 6, 7, 2, 1]],
    'Interactive Narratives': [[4, 13, 9, 2, 5, 3], [2, 10, 5, 1, 6, 3]],
    'Tactical Engagement': [[5, 9, 11, 5, 0, 0], [5, 9, 12, 3, 1, 1]],
    'Industrial Operations': [[13, 14, 14, 4, 0, 0], [7, 7, 2, 4, 0, 1], [11, 8, 8, 1, 1, 0]],
    'Agentic Research': [[16, 0, 4, 5, 6, 2], [10, 12, 10, 1, 6, 2], [15, 5, 11, 0, 3, 3]],
  };
  const box = $('saying'), line = $('sentence'), menu = $('menu'), threads = $('threads'), door = $('door');
  const said = STARTS['Disaster Response'][0].map((n, i) => ({ n, text: SAY[i][2][n][0], at: SAY[i][2][n][1] }));
  let open = -1;
  const slots = SAY.map(([label, colour], i) => {
    // A span, not a button element: only then does a long phrase wrap inside the sentence like the words around it
    const b = el('span', { className: 'slot', tabIndex: 0 }); b.setAttribute('role', 'button');
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); b.click(); } });
    b.style.setProperty('--c', colour); b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => { hush(); open === i ? shut() : unfold(i); });
    for (const [on, off] of [['pointerenter', 'pointerleave'], ['focus', 'blur']]) { b.addEventListener(on, () => glow(i)); b.addEventListener(off, () => glow(open)); }
    return b;
  });
  line.append(slots[0], ' ', slots[1], '. ', slots[2], ', and ', slots[3], '. Time moves ', slots[4], ', and ', slots[5], ' decides what happens.');
  const kinds = Object.keys(STARTS).map((name) => { const b = el('button', { type: 'button', textContent: name }); b.addEventListener('click', () => { hush(); start(name); if (small()) center($('starts'), b); }); return b; });
  $('starts').append(...kinds);
  const columns = DIMS.map(([name, colour, question, range]) => {
    const li = el('li', { title: `${question} ${range.join(' · ')}` }, el('i', {}, ...range.map(() => el('b'))), el('span', { textContent: name }), el('strong'));
    li.style.setProperty('--c', colour); return li;
  });
  $('dims').append(...columns);
// Every sentence has a number of its own, counted through the phrases in order; one written by the visitor is the next in line
  const worlds = SAY.reduce((n, s) => n * s[2].length, 1), count = (n) => n.toLocaleString('en-US');
  const reels = Array.from({ length: 6 }, () => el('i', {}, el('b', { textContent: '0\n1\n2\n3\n4\n5\n6\n7\n8\n9' })));
  const reading = el('span', { className: 'sr' }), odds = el('span', { className: 'of' }), reel = el('span', { className: 'reel' }, ...reels.slice(0, 3), ',', ...reels.slice(3));
  reel.setAttribute('aria-hidden', 'true'); odds.setAttribute('aria-hidden', 'true');
  $('tally').append(reading, reel, odds);
  const number = () => {
    const yours = said.some((s) => s.n < 0), n = yours ? worlds + 1 : said.reduce((t, s, i) => t * SAY[i][2].length + s.n, 0) + 1;
    [...String(n).padStart(6, '0')].forEach((c, i) => reels[i].firstChild.style.setProperty('--n', c));
    $('tally').classList.toggle('yours', yours);
    odds.textContent = yours ? 'one more, and it’s yours' : 'of ' + count(worlds);
    reading.textContent = `World ${count(n)}${yours ? ', one more, and it’s yours' : ' of ' + count(worlds)}`;
  };

  // Eight threads: each leaves the phrase that sets a dimension, goes in at the top of the prism and comes out at its base towards that dimension
  const NS = 'http://www.w3.org/2000/svg', owner = DIMS.map((_, d) => SAY.findIndex((s) => d in s[2][0][1]));
  const thread = DIMS.map(([, colour], d) => {
    const g = document.createElementNS(NS, 'linearGradient'), p = document.createElementNS(NS, 'path'), q = document.createElementNS(NS, 'path');
    g.id = 'th' + d; g.setAttribute('gradientUnits', 'userSpaceOnUse');
    for (const o of [.12, .55, .95]) { const s = document.createElementNS(NS, 'stop'); s.setAttribute('stop-color', colour); s.setAttribute('stop-opacity', o); g.append(s); }
    p.setAttribute('stroke', `url(#th${d})`); q.setAttribute('stroke', colour); q.setAttribute('class', 'spark'); q.setAttribute('pathLength', '100');
    threads.append(g, p, q); return { g, p, q };
  });
  const weave = () => {
    const f = threads.getBoundingClientRect(); if (!f.width || !f.height) return;
    threads.setAttribute('viewBox', `0 0 ${f.width} ${f.height}`);
    const share = {}; owner.forEach((o) => { share[o] = (share[o] || 0) + 1; }); const used = {}, n1 = (v) => v.toFixed(1);
    const zoom = f.width / box.offsetWidth || 1, Y = f.height, floor = line.getBoundingClientRect().bottom - f.top, room = Math.max(60, Y - floor), tall = clamp(room * .56, 56, 104 * zoom), mid = f.width / 2;
    const top = floor + (room - tall) * .4, base = top + tall * .92, side = tall / 88 * 42;
    door.style.top = top / zoom + 'px'; door.style.height = tall / zoom + 'px';
    thread.forEach(({ g, p, q }, d) => {
      const o = owner[d], parts = slots[o].getClientRects(), r = parts[parts.length - 1], c = columns[d].getBoundingClientRect(); if (!r) return;
      const k = used[o] = (used[o] || 0) + 1, x = r.left - f.left + r.width * k / (share[o] + 1), y = r.bottom - f.top, X = c.left - f.left + c.width / 2, tip = top + tall * .2, foot = mid + side * (d / 3.5 - 1) * .92;
      const path = `M${n1(x)} ${n1(y)}C${n1(x)} ${n1(floor + (tip - floor) * .8)} ${n1(mid + (x - mid) * .3)} ${n1(tip - 6)} ${n1(mid + (d - 3.5) * .8)} ${n1(tip)}L${n1(foot)} ${n1(base)}C${n1(foot)} ${n1(base + (Y - base) * .95)} ${n1(X)} ${n1(base + (Y - base) * .1)} ${n1(X)} ${n1(Y)}`;
      p.setAttribute('d', path); q.setAttribute('d', path);
      for (const [a, v] of [['x1', 0], ['x2', 0], ['y1', y], ['y2', Y]]) g.setAttribute(a, v);
      [0, (tip - y) / (Y - y), (base - y) / (Y - y)].forEach((v, i) => g.children[i].setAttribute('offset', n1(v * 100) + '%'));
    });
  };
  const glow = (i) => { thread.forEach(({ p }, d) => p.classList.toggle('lit', owner[d] === i)); columns.forEach((c, d) => c.classList.toggle('lit', owner[d] === i)); };
  const again = (n, cls) => { n.classList.remove(cls); void n.getBoundingClientRect(); n.classList.add(cls); };
  const tell = (changed) => {
    for (const i of changed) { slots[i].textContent = said[i].text; slots[i].setAttribute('aria-label', `${said[i].text}. ${SAY[i][0]}, press to change`); again(slots[i], 'new'); }
    DIMS.forEach(([, , , range], d) => {
      const at = said[owner[d]].at[d], c = columns[d];
      [...c.firstChild.children].forEach((b, n) => b.classList.toggle('on', at.includes(n)));
      c.lastChild.textContent = at.map((n) => range[n].split(':')[0]).join(' + ');
      if (changed.includes(owner[d])) { again(c, 'new'); again(thread[d].q, 'go-now'); }
    });
    number();
    const p = $('prism'); if ((deck() || slides()) && p.scrollHeight > p.clientHeight + 1) fit();
    weave();
  };
  const put = (i, n) => { said[i] = { n, text: SAY[i][2][n][0], at: SAY[i][2][n][1] }; };
  const take = (set) => { shut(); const changed = set.flatMap((n, i) => said[i].n === n ? [] : [i]); set.forEach((n, i) => put(i, n)); tell(changed); };
  const turns = {};
  const start = (name) => {
    const all = STARTS[name]; take(all[(turns[name] = (turns[name] ?? -1) + 1) % all.length]);
    kinds.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === name)));
  };
  const other = () => { const names = Object.keys(STARTS), now = kinds.findIndex((b) => b.getAttribute('aria-pressed') === 'true'); start(names[(now + 1 + Math.floor(Math.random() * (names.length - 1))) % names.length]); };
  $('another').addEventListener('click', () => { hush(); other(); });

  // The choices for one phrase, with a line to write your own
  const shut = (back) => { if (open < 0) return; const b = slots[open]; b.setAttribute('aria-expanded', 'false'); menu.hidden = true; open = -1; glow(-1); if (back) b.focus(); };
  const choose = (i) => { kinds.forEach((b) => b.setAttribute('aria-pressed', 'false')); shut(true); tell([i]); };
  const unfold = (i) => {
    shut(); open = i; glow(i); slots[i].setAttribute('aria-expanded', 'true');
    const own = el('input', { type: 'text', maxLength: 60, placeholder: 'Or write your own', autocomplete: 'off', value: said[i].n < 0 ? said[i].text : '' }); own.setAttribute('aria-label', SAY[i][0] + ', in your own words');
    const form = el('form', {}, own, el('button', { type: 'submit', textContent: 'Use it' }));
    form.addEventListener('submit', (e) => {
      e.preventDefault(); let t = own.value.trim().replace(/[.,;]+$/, ''); if (!t) return own.focus();
      if (i === 0 || i === 2) t = t[0].toUpperCase() + t.slice(1);
      said[i] = { n: -1, text: t, at: said[i].at }; choose(i);
    });
    menu.style.setProperty('--c', SAY[i][1]);
    menu.replaceChildren(el('p', { textContent: SAY[i][0] }), el('div', {}, ...SAY[i][2].map(([t], n) => { const b = el('button', { type: 'button', textContent: t }); b.setAttribute('aria-pressed', String(said[i].n === n)); b.addEventListener('click', () => { put(i, n); choose(i); }); return b; })), form);
    menu.hidden = false;
    const f = box.getBoundingClientRect(), k = f.width / box.offsetWidth || 1, r = slots[i].getClientRects()[0] || f;
    menu.style.left = clamp((r.left - f.left) / k, 0, Math.max(0, box.offsetWidth - menu.offsetWidth)) + 'px';
    menu.style.top = (r.bottom - f.top) / k + 10 + 'px';
    const spare = menu.getBoundingClientRect().bottom - $('prism').getBoundingClientRect().bottom + 10;
    if (deck() && spare > 0) menu.style.top = parseFloat(menu.style.top) - spare / k + 'px';
    menu.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
  };
  menu.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') return shut(true);
    const way = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!way) return;
    e.preventDefault(); const all = [...menu.querySelectorAll('div button, input')]; all[(all.indexOf(document.activeElement) + way + all.length) % all.length].focus();
  });
  addEventListener('pointerdown', (e) => { if (open >= 0 && !e.target.closest('#menu, .slot')) shut(); });

  // Left alone, it says four more worlds and then stops. Any press stops it for good
  let left = still.matches ? 0 : 4, timer = 0, near = false;
  const hush = () => { left = 0; clearInterval(timer); };
  timer = setInterval(() => { if (!near || document.hidden || box.matches(':hover, :focus-within')) return; if (!left--) return hush(); other(); }, 6500);
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) weave(); }, { threshold: .4 }).observe(box);
  new ResizeObserver(weave).observe(box); document.fonts?.ready.then(weave);
  kinds[0].setAttribute('aria-pressed', 'true'); turns['Disaster Response'] = 0;
  tell([0, 1, 2, 3, 4, 5]);

  // The lens in the opening: a second picture, cut to a circle that follows the pointer
  const ready = new Map();
  const load = (src) => { if (!ready.has(src)) { const i = new Image(); i.src = src; ready.set(src, i.decode().catch(() => ready.delete(src))); } return ready.get(src); };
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

  // ---- #1: Hero Digital-Twin Lens (lazy-loaded after window load) ------------------------------
  const hero = $('hero'), stage = hero.querySelector('.stage');
  if (!matchMedia('(max-aspect-ratio: 3/5)').matches) {
    addEventListener('load', () => load('art/city-lens.webp?v=3').then(() => {
      $('hero-lens').style.backgroundImage = 'url(art/city-lens.webp?v=3)';
      // Gentle resting path: along the lower docks, up to the old hill on one side and the moons on the other
      glass(hero, stage, $('hero-lens'), $('hero-ring'), () => clamp(innerWidth * .105, 95, 185), () => { const u = Math.sin(performance.now() / 5600); const low = hero.offsetHeight - (hero.offsetHeight - 68 - stage.offsetHeight) * .2 - 68 - clamp(innerWidth * .105, 95, 185) - 62; return [stage.offsetWidth * (.5 + .37 * u), Math.min(deck() ? low : 1e4, stage.offsetHeight * .74) - stage.offsetHeight * .42 * Math.abs(u) ** 2.5]; }, (x) => {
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
        ['who', 'Colonel Reyes'],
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
          ['Parsed.', 'Your intent is mapped to the Operations the author allows.'],
          ['Adjudicated.', 'With no match, the referee rules on it, asks for clarity, or denies it.'],
          ['Bounded.', 'Every change is validated against protected keys and budgets.'],
          ['Recorded.', 'Approved changes commit, and other seats react in private.'],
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
    $('answers').closest('.call').classList.add('chosen'); if (slides()) fit();
    if (small() && !slides()) $('fate-tabs').parentElement.scrollIntoView({ block: 'start', behavior: still.matches ? 'instant' : 'smooth' });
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
  const HUES = ['#ff7a7f', '#ffc46b', '#63e6a1', '#62adff', '#b08dff'];
  // In each statement, the words in brackets are the ones that change with the lever
  const DIALS = [
    ['Adjudicative Spectrum', 2, [
      ['Authored', 'You write every outcome. Identical choices yield identical results.', 'Your [rulebook] adjudicates.'],
      ['Assisted', 'Rules stand; a model fills only the gaps you explicitly declare.', 'Your [rulebook] adjudicates, with a [model] filling [declared gaps].'],
      ['Bounded generative', 'A referee model proposes outcomes inside explicit limits and budgets.', 'A [referee model] adjudicates [within your limits].'],
      ['Open generative', 'A model may introduce novel facts while permissions and protected keys still hold.', 'A [model] may introduce [novel facts] within your permissions.'],
    ]],
    ['Commitment Authority', 1, [
      ['Automatic', 'Validated proposals commit immediately without human sign-off.', 'Valid results commit [immediately].'],
      ['Policy-gated', 'Proposals commit automatically only inside granted limits and budgets.', '[Auto-commits] only within your granted [policy envelope].'],
      ['Human-reviewed', 'Every generated proposal pauses at a Director review card before commit.', 'Nothing generated takes effect without [human approval].'],
    ]],
    ['Continuity', 0, [
      ['Rules & schedule', 'Clocks, triggers, and deterministic rules advance the world offstage.', 'Offstage, [clocks] and [rules] advance the world.'],
      ['Model-advanced', 'At turn boundaries, a continuity model advances offstage threads within bounds.', 'Offstage, a [bounded model] advances the world between turns.'],
    ]],
    ['Scheduling Strategy', 2, [
      ['Standard sequential', 'Seats act in a fixed round-robin order.', 'Seats take turns in [fixed order].'],
      ['Reactive sequential', 'Events and floor queues decide who acts next.', '[Events] determine who acts next.'],
      ['Simultaneous', 'Every side submits orders in secret; everything resolves together.', 'Orders are submitted [in secret] and resolve [together].'],
    ]],
    ['Seats', 2, [
      ['People', 'Human participants hold every Actor, Director, and Observer seat.', '[Humans] hold every seat.'],
      ['AI models', 'Autonomous models fill the seats while you observe and inspect.', '[AI models] hold every seat.'],
      ['Both', 'Human and AI participants share the same table under identical rules.', '[Humans] and [AI] act under identical rules.'],
    ]],
  ];

  const state = [...PROFILES[1].values];
  const dialRows = [], dialNotes = []; let stated = [];

  const renderContract = (hintText) => {
    const match = PROFILES.find((p) => p.values.every((v, idx) => v === state[idx]));
    $('profile-pill').textContent = match ? match.name : 'Custom';
    $('profiles').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(match && b.textContent === match.name)));

    const adjLabel = DIALS[0][2][state[0]][0];
    const gateLabel = state[0] === 0 ? 'Deterministic (no gate)' : DIALS[1][2][state[1]][0];
    const hue = (i, textContent, className = '') => { const b = el('b', { textContent, className }); b.style.setProperty('--c', HUES[i]); return b; };
    const steps = [
      ['01 · Seats', hue(4, DIALS[4][2][state[4]][0])],
      ['02 · Scheduling', hue(3, DIALS[3][2][state[3]][0])],
      ['03 · Adjudication & Gate', hue(0, adjLabel), ' → ', hue(1, gateLabel)],
      ['04 · Continuity', hue(2, DIALS[2][2][state[2]][0])],
    ];
    $('pipeline').replaceChildren(...steps.map(([k, ...v]) => el('li', {}, el('span', { className: 'step-label', textContent: k }), el('span', { className: 'step-val' }, ...v))));
    const lines = DIALS.map((d, i) => i === 1 && state[0] === 0 ? 'Nothing is generated, so [nothing waits] for review.' : d[2][state[i]][2]);
    $('verdict').replaceChildren(...lines.flatMap((line, i) => [...line.split(/[[\]]/).map((part, n) => n % 2 ? hue(i, part, stated[i] && stated[i] !== line ? 'new' : '') : part), ' ']));
    stated = lines;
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
    const dial = el('div', { className: 'dial' }, el('h3', { textContent: name }), seg, dialNotes[i]); dial.style.setProperty('--c', HUES[i]);
    $('dials').append(dial);
  });
  renderContract('Hover or toggle any lever to inspect what it enforces on the runtime.');

  // ---- #5: Meet the Architect — Live Console Preview -------------------------------------------
  {
    const box = $('draft'), badge = $('mode-badge');
    const P = (className, textContent) => el('p', { className, textContent });
    const B = (textContent, className, fn) => { const b = el('button', { type: 'button', textContent, className }); b.addEventListener('click', fn); return b; };
    const show = (...n) => box.replaceChildren(...n);
    // Two voices: the visitor on the right, the Architect on the left
    const you = (text) => el('div', { className: 'msg you' }, P('from', 'You'), P('said', text));
    const architect = (...n) => el('div', { className: 'msg bot' }, P('from', 'Architect'), ...n);
    const settle = (row, text, again) => { row.replaceWith(P('done', text), el('div', { className: 'row' }, B('Reset preview', '', again))); };

    const setBadge = (text, cls = '') => { badge.textContent = text; badge.className = 'mode-badge' + (cls ? ' ' + cls : ''); };

    const MODES = {
      ask: () => {
        setBadge('READ-ONLY · NO CHANGES MADE');
        const kind = (hue, name, what, such) => { const li = el('li', {}, el('b', { textContent: name }), el('p', { textContent: what }), el('span', { textContent: such })); li.style.setProperty('--c', hue); return li; };
        show(
          you('When should something be an actor, and when is it just part of the world?'),
          architect(
            P('lead', 'Ask whether it decides anything.'),
            el('ul', { className: 'kinds' },
              kind('#ff7a7f', 'Actor', 'Decides and speaks for itself.', 'A commander, a ship’s AI, one voice inside a mind'),
              kind('#ffc46b', 'Object', 'Is moved, used or damaged, and decides nothing.', 'A pump, a letter, a convoy'),
              kind('#63e6a1', 'Location', 'Holds everything else.', 'A kitchen, a hillside, a factory floor'),
              kind('#62adff', 'Polity', 'A whole with facts of its own that others speak for.', 'A nation, a union, a family firm')),
            P('told', 'The subject doesn’t settle it; what play needs does. One assembly line can be an object a manager repairs, an actor guarding its own output, or a polity whose machines are the actors.')
          ),
          P('note', 'Answered from the authoring guide. Asking never changes your Scenario.')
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
          you('Knock out the coastal substation at 02:00, and make the harbor master’s backup generator the only live comms hub.'),
          architect(P('told', 'Staged a validated diff against your active draft. Review and approve to commit:'), card)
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
          you('A generation ship 80 years from landfall discovers its navigation AI has been quietly altering course while rival factions maneuver for control of the bridge.'),
          architect(
          el('div', { className: 'ingest-chips' }, el('span', { textContent: '4 FACTIONS' }), el('span', { textContent: '6 SHIP SECTORS' }), el('span', { textContent: '2 HIDDEN CLOCKS' })),
          el('ul', { className: 'facts-list' }, ...facts.map(([t, q]) => el('li', {},
            el('div', {}, el('strong', { textContent: t }), el('q', { textContent: q })),
            B('Confirm', '', (e) => { const b = e.currentTarget; if (b.classList.contains('ok')) return; b.classList.add('ok'); b.textContent = 'Confirmed'; if (!--left) make.disabled = false; })
          ))),
          row)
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
  for (const b of document.querySelectorAll('.door')) b.addEventListener('click', () => show('prism.svg', 'The full Scenario Prism diagram, with its eight dimensions, the runtime axes, Situations and Catalysts.', 'The full Scenario Prism'));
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
