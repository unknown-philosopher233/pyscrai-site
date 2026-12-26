{
  const $ = (id) => document.getElementById(id);
  const press = (group, chosen) => group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === chosen)));
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  // ---- The deck --------------------------------------------------------------------------------
  // On a desktop-sized window every section fills the screen. Scrolling is free; when it stops, the page
  // glides on to the section you were heading for.
  const root = document.documentElement, panels = [...document.querySelectorAll('main > section')];
  const deck = () => root.classList.contains('deck');
  const fit = () => { // the largest scale at which each section's content is all on screen
    root.classList.toggle('deck', innerWidth >= 1000 && innerHeight >= 600);
    root.style.setProperty('--h', (innerHeight / 860).toFixed(3));
    if (!deck()) return;
    for (const p of panels) {
      if (!p.classList.contains('fit')) continue;
      let z = Math.min(p.id === 'horizon' ? 1 : 1.4, innerWidth / 1180);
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
  const settle = () => { // a real push carries on to the next section; a small nudge drifts back
    if (!deck() || gliding || touching || still.matches || $('viewer').open) return;
    const at = scrollY / innerHeight, way = Math.sign(at - from), edge = way > 0 ? Math.floor(at + .002) : Math.ceil(at - .002);
    go(Math.abs(at - edge) * innerHeight > 60 ? edge + way : edge);
  };
  const soon = () => { clearTimeout(idle); if (!gliding) idle = setTimeout(settle, 110); };
  {
    const names = ['Opening', 'Prism', 'Watch', 'Authority', 'Architect', 'Workstation', 'Horizon', 'Build'];
    $('dots').append(...panels.map((p, i) => { const a = document.createElement('a'); a.href = '#' + p.id; a.title = names[i]; a.setAttribute('aria-label', names[i]); return a; }));
    const mark = () => [...$('dots').children].forEach((a, i) => i === here() ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    addEventListener('scroll', mark, { passive: true }); mark();
    from = here();
    addEventListener('scroll', soon, { passive: true });
    addEventListener('wheel', (e) => { if (deck() && !e.ctrlKey && e.deltaY) { halt(); soon(); } }, { passive: true });
    addEventListener('touchstart', () => { touching = true; halt(); }, { passive: true });
    for (const x of ['touchend', 'touchcancel']) addEventListener(x, () => { touching = false; soon(); }, { passive: true });
    addEventListener('keydown', (e) => {
      if (!deck() || $('viewer').open || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, #shots')) return;
      const way = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key] ?? (e.key === ' ' && !e.target.closest('button, a') ? (e.shiftKey ? -1 : 1) : 0);
      if (way) { e.preventDefault(); go((gliding ? goal : here()) + way); }
    });
    let at = 0; // keep the same section on screen while the window changes size
    addEventListener('scroll', () => { clearTimeout(at); at = setTimeout(() => { root.dataset.at = here(); }, 120); }, { passive: true });
    addEventListener('resize', () => { const i = +(root.dataset.at || 0), was = deck(); halt(); fit(); if (was && deck()) from = i, scrollTo({ top: i * innerHeight, behavior: 'instant' }); });
  }
  fit();
  addEventListener('load', fit); document.fonts?.ready.then(fit);
  // An answer longer than the space kept for it shrinks its section to match.
  for (const id of ['fate', 'draft']) { const n = $(id), p = n.closest('section'); new MutationObserver(() => { if (deck() && p.scrollHeight > p.clientHeight + 1) fit(); }).observe(n, { childList: true }); }

  new IntersectionObserver(([e]) => $('bar').classList.toggle('solid', !e.isIntersecting), { rootMargin: '-120px 0px 0px 0px' }).observe(document.querySelector('.hero'));

  // ---- The prism -------------------------------------------------------------------------------
  // Eight dimensions, named as in the Scenario Prism diagram. Each has a question and a range.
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
  // Where each lens rests, across and down (0 to 1).
  const AT = {
    disaster: [[.54, .58], [.55, .42], [.54, .50], [.54, .42], [.52, .60], [.54, .39], [.62, .46], [.45, .42]],
    strategic: [[.39, .57], [.30, .55], [.42, .52], [.54, .56], [.37, .44], [.40, .50], [.42, .40], [.39, .45]],
    social: [[.65, .55], [.42, .56], [.46, .50], [.44, .60], [.55, .58], [.44, .60], [.80, .48], [.42, .46]],
    narrative: [[.47, .55], [.53, .56], [.48, .50], [.59, .56], [.53, .62], [.48, .56], [.47, .44], [.52, .48]],
    tactical: [[.48, .57], [.55, .50], [.49, .50], [.87, .55], [.38, .60], [.50, .54], [.24, .52], [.44, .49]],
    industrial: [[.48, .36], [.60, .58], [.55, .51], [.62, .58], [.52, .62], [.54, .30], [.55, .24], [.56, .38]],
    research: [[.52, .52], [.44, .40], [.52, .48], [.40, .54], [.46, .50], [.53, .34], [.44, .28], [.50, .30]],
  };
  // Each answer: the words, then which parts of the range it could sit on. "at" is where each lens rests (0 to 1).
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
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const view = $('view'), camera = $('camera'), base = $('base'), next = $('incoming'), lens = $('lens'), ring = $('ring'), beam = $('beam');
  let world = 'disaster', light = 0;
  const art = (n) => { const w = WORLDS[world]; return `art/w/${world}${w.era === undefined ? '' : '-' + w.era}-${n}.webp${n === 1 || n === 3 ? '?v=2' : ''}`; };

  Object.entries(WORLDS).forEach(([key, w]) => $('picker').append(el('button', { type: 'button', textContent: w.name, value: key })));
  DIMS.forEach(([name, colour], i) => { const b = el('button', { type: 'button', value: i }, el('i'), el('span', { textContent: name })); b.style.setProperty('--c', colour); $('lights').append(b); });

  // A lens glides towards its target; it follows the pointer, and drifts when nobody is holding it.
  const glass = (area, stage, disc, rim, radius, rest, moved) => {
    let x = 0, y = 0, tx = 0, ty = 0, held = false, seen = false, frame = 0;
    const put = () => {
      const r = radius();
      for (const n of [disc, rim]) { n.style.setProperty('--x', x.toFixed(1) + 'px'); n.style.setProperty('--y', y.toFixed(1) + 'px'); n.style.setProperty('--r', r + 'px'); }
      moved?.(x, y);
    };
    const tick = (ms) => {
      frame = seen ? requestAnimationFrame(tick) : 0;
      if (!held) { [tx, ty] = rest(); if (!still.matches) { tx += Math.sin(ms / 1900) * 34; ty += Math.cos(ms / 2500) * 18; } }
      const k = still.matches ? 1 : held ? .32 : .07;
      if (Math.abs(tx - x) + Math.abs(ty - y) < .2) return;
      x += (tx - x) * k; y += (ty - y) * k; put();
    };
    const hold = (e) => { const b = stage.getBoundingClientRect(); held = true; tx = e.clientX - b.left; ty = e.clientY - b.top; };
    area.addEventListener('pointermove', hold);
    area.addEventListener('pointerdown', (e) => { if (!e.target.closest('button, input, a')) hold(e); });
    for (const x of ['pointerleave', 'pointercancel']) area.addEventListener(x, (e) => { if (e.pointerType === 'mouse') held = false; });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !frame) frame = requestAnimationFrame(tick); }).observe(area);
    return { free: () => { held = false; }, put };
  };

  let camX = 0, camY = 0;
  const spot = () => { const [x, y] = WORLDS[world].at[light]; return [x * camera.offsetWidth, y * camera.offsetHeight]; };
  const frameUp = () => { // slide the wide picture so the lit part is in view
    const [x, y] = spot();
    camX = clamp(view.clientWidth / 2 - x, view.clientWidth - camera.offsetWidth, 0);
    camY = clamp(view.clientHeight * (deck() ? .47 : .40) - y, view.clientHeight - camera.offsetHeight, 0);
    camera.style.transform = `translate(${camX.toFixed(1)}px, ${camY.toFixed(1)}px)`;
  };
  const aim = (x, y) => { // point the crystal's beam at the lens
    const dx = x + camX - view.clientWidth / 2, dy = Math.max(40, y + camY - beam.parentElement.offsetTop - 58);
    beam.style.transform = `rotate(${(-Math.atan2(dx, dy)).toFixed(3)}rad) scale(1.5, ${((Math.hypot(dx, dy) + 30) / 100).toFixed(2)})`;
  };
  const prismLens = glass(view, camera, lens, ring, () => clamp(Math.min(view.clientWidth * .155, view.clientHeight * .25), 118, 290), spot, aim);

  const ready = new Map();
  const load = (src) => { if (!ready.has(src)) { const i = new Image(); i.src = src; ready.set(src, i.decode().catch(() => ready.delete(src))); } return ready.get(src); };
  let turn = 0;
  const showScene = async () => {
    const src = art(0), mine = ++turn;
    if (base.getAttribute('src') === src && next.style.opacity !== '1') return;
    await load(src); if (mine !== turn) return;
    next.src = src; await next.decode().catch(() => {}); if (mine !== turn) return;
    next.style.opacity = 1;
    setTimeout(async () => { if (mine !== turn) return; base.src = src; await base.decode().catch(() => {}); if (mine === turn) next.style.opacity = 0; }, still.matches ? 0 : 580);
  };
  const showLens = async () => { const src = art(light + 1); await load(src); if (src === art(light + 1)) lens.style.backgroundImage = `url(${src})`; };

  const words = () => {
    const w = WORLDS[world], [name, colour, question, range] = DIMS[light], [answer, on] = w.a[light];
    $('prism').style.setProperty('--light', colour);
    $('could').textContent = w.could;
    $('question').textContent = question;
    $('answer').textContent = answer;
    $('range').setAttribute('aria-label', name + ': where this kind of world could sit');
    $('range').replaceChildren(...range.map((t, i) => el('li', { textContent: t, className: on.includes(i) ? 'on' : '' })));
    base.alt = `${w.name}, drawn like a simulator display.`;
    $('picker').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.value === world)));
    $('lights').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.value === light)));
  };
  const clock = () => { // time runs both ways in the worlds that have ages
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
      w.ages.forEach((_, i) => load(`art/w/${world}-${i}-0.webp`));
    }
  };
  let seenPrism = false;
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { seenPrism = true; o.disconnect(); showLens(); clock(); } }, { rootMargin: '500px' }).observe(view);
  $('picker').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.value === world) return; world = b.value; prismLens.free(); lens.style.backgroundImage = 'none'; words(); clock(); showScene(); showLens(); frameUp(); });
  $('lights').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; light = +b.value; prismLens.free(); words(); showLens(); frameUp(); });
  $('lights').addEventListener('pointerover', (e) => { const b = e.target.closest('button'); if (b) load(art(+b.value + 1)); });
  addEventListener('resize', frameUp);
  words(); clock(); frameUp();

  // The opening has a lens of its own: every slice seen under another light.
  const hero = $('hero'), stage = hero.querySelector('.stage');
  if (!matchMedia('(max-aspect-ratio: 3/5)').matches) {
    addEventListener('load', () => load('art/hero-lens.webp').then(() => {
      $('hero-lens').style.backgroundImage = 'url(art/hero-lens.webp)';
      glass(hero, stage, $('hero-lens'), $('hero-ring'), () => clamp(innerWidth * .105, 90, 200), () => [stage.offsetWidth * (.5 + .36 * Math.sin(performance.now() / 5200)), stage.offsetHeight * .77]);
    }));
  }

  // ---- Ninety seconds --------------------------------------------------------------------------
  const FATES = {
    launch: [['cost', 'Your missiles are away. Then the screen goes clear.'], ['who', 'Radar room'], ['q', '“The tracks are gone. All of them. It was sunlight on high cloud. There was never anything there.”'], ['turn', 'Theirs are launching now. Those ones are real.']],
    hold: [['cost', 'Seventy seconds of nothing. Then the tracks vanish.'], ['who', 'Colonel Reyes'], ['q', '“It was sunlight on high cloud. You were right, and you had no way to know it. Command wants you in front of a board by morning.”'], ['turn', 'What’s true can be drawn fresh for every Session. Next time, they could be real.']],
    talk: [['cost', 'The world stops. It’s just the two of you.'], ['who', 'General Orlov'], ['q', '“You see five missiles. I see your bombers turning. Tell me why I shouldn’t believe you are about to strike.”'], ['turn', 'Talk it out in your own words, and he answers as himself. When you hang up, a referee rules on what you settled, and the clock starts again.']],
    silence: [['cost', 'Zero. Silence was your answer.'], ['who', 'Colonel Reyes'], ['q', '“No word from the watch. Command is going with the standing order.”'], ['turn', 'A Situation with a deadline doesn’t wait for you. Ignoring it has consequences of its own.']],
    words: [['cost', 'You’re not stuck with the buttons.'], ['turn', 'Say what you do in plain language, like “Stall Command for thirty seconds and get a second radar site on the phone.” Here’s what happens to it:'],
      ['ol', [['It’s read.', 'A model works out what you mean and looks for an action the Scenario allows.'], ['It’s judged.', 'If nothing fits, a referee can rule on it as something new, ask what you meant, or turn it down. The author picks which.'], ['It’s checked.', 'Every change has to stay inside the author’s limits before it counts.'], ['It’s real.', 'The result goes on the record, and the world reacts to it.']]],
      ['turn', 'How free your words are is up to the author, from set actions only to open invention.']],
  };
  let left = 90, running = false, started = false, timer = 0;
  const face = () => { $('clock').textContent = `0${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`; };
  const stop = (note) => { running = false; clearInterval(timer); $('clock-note').textContent = note; $('again').hidden = false; };
  const tell = (fate) => {
    $('fate').classList.toggle('how', fate === 'words');
    $('fate').replaceChildren(...FATES[fate].map(([kind, text]) => {
      if (kind === 'ol') return el('ol', {}, ...text.map(([b, t]) => el('li', {}, el('b', { textContent: b }), ' ' + t)));
      return el(kind === 'q' ? 'q' : 'p', { textContent: text, className: kind === 'q' ? '' : kind });
    }));
  };
  const begin = () => {
    clearInterval(timer); left = 90; running = started = true; face(); $('clock-note').textContent = 'to answer'; $('again').hidden = true;
    timer = setInterval(() => { if (!running || document.hidden) return; left--; face(); if (left <= 0) { stop('no answer given'); press($('answers'), null); tell('silence'); } }, 1000);
  };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) begin(); }, { threshold: .6 }).observe($('answers'));
  $('again').addEventListener('click', () => { press($('answers'), null); $('fate').classList.remove('how'); $('fate').replaceChildren(...openingFate.map((n) => n.cloneNode(true))); begin(); });
  const openingFate = [...$('fate').children].map((n) => n.cloneNode(true));
  $('answers').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; press($('answers'), b); if (running || !started) { started = true; stop(b.dataset.fate === 'words' ? 'clock paused' : 'left when you answered'); } tell(b.dataset.fate); });

  // ---- Who gets the last word ------------------------------------------------------------------
  // Name, what it sets, colour, options: label, what it means, how it reads in the summary.
  const DIALS = [
    ['Adjudicative Spectrum', 'Who decides what an action leads to.', '#ff94c4', 2, [
      ['Authored', 'You write every outcome. The same choices bring the same ending.', 'Your rulebook decides.'], ['Assisted', 'Your rules stand. A model fills only the gaps you marked.', 'Your rulebook decides, and a model fills the gaps you left.'],
      ['Bounded generative', 'A model proposes what happens, inside limits you set.', 'A referee model decides, inside your limits.'], ['Open generative', 'A model can add facts nobody listed. Your permissions still hold.', 'A model can invent what you never wrote.']]],
    ['Commitment Authority', 'What it takes for a generated result to count.', '#62adff', 1, [
      ['Automatic', 'Valid results count at once.', 'What passes the checks counts at once.'], ['Policy-gated', 'Results count on their own only while they stay inside the limits and budget you granted.', 'It counts only inside the limits you granted.'], ['Human-reviewed', 'Nothing generated counts until a person approves it.', 'Nothing generated counts until a person says so.']]],
    ['Continuity', 'What happens in the world when nobody is looking.', '#45e0d1', 0, [
      ['Rules and schedule', 'Clocks, scheduled events and your rules move the world between actions.', 'Offstage, the world keeps to your schedule.'], ['Model-advanced', 'At the end of each turn a model moves the world on too, within your limits.', 'Offstage, a model keeps the world moving.']]],
    ['Scheduling Strategy', 'When each seat gets to act.', '#ffd36e', 2, [
      ['Standard sequential', 'Seats act one after another, in a set order.', 'Seats take turns.'], ['Reactive sequential', 'Who acts next depends on what just happened.', 'Whoever has reason to act goes next.'], ['Simultaneous', 'Everyone decides in secret. It all lands at once.', 'Everyone moves at once.']]],
    ['Seats', 'Who plays the Actors, Directors and Observers.', '#a18dff', 2, [
      ['People', 'A person in every seat, each with their own view of the world.', 'People hold every seat.'], ['AI models', 'Models fill the seats, and you watch what they do to each other.', 'Models hold every seat.'], ['Both', 'People and models at the same table, held to the same rules.', 'People and models share the table.']]],
  ];
  const set = DIALS.map((d) => d[3]);
  const sum = () => { $('verdict').textContent = DIALS.map((d, i) => i === 1 && set[0] === 0 ? 'Nothing is generated, so nothing waits for approval.' : d[4][set[i]][2]).join(' '); };
  DIALS.forEach(([name, what, colour, start, options], i) => {
    const said = el('p', { className: 'said', textContent: options[start][1] });
    const row = el('div', {}, ...options.map(([label], n) => { const b = el('button', { type: 'button', textContent: label, value: n }); b.setAttribute('aria-pressed', String(n === start)); return b; }));
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', name);
    row.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; set[i] = +b.value; press(row, b); said.textContent = options[set[i]][1]; sum(); });
    const dial = el('section', { className: 'dial' }, el('h3', { textContent: name }), el('p', { textContent: what }), row, said);
    dial.style.setProperty('--c', colour); $('dials').append(dial);
  });
  sum();
  // The picture: exact gears at the authored end, loose drifting lines at the generative end.
  {
    const cv = $('mind'), c = cv.getContext('2d'), W = cv.width, H = cv.height;
    let g = 0, on = false, frame = 0, last = 0;
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const paint = (s) => {
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
      const rgb = mix([92, 232, 208], [214, 148, 255], g).join(), N = 34;
      for (let k = 0; k < N; k++) {
        const f = (k + 1) / N, gear = k === N - 1 || k === 26 || k === 8 || k === 4;
        const alpha = gear ? .95 - .3 * g : g * (.22 + .5 * f); if (alpha < .02) continue;
        c.strokeStyle = `rgba(${rgb},${alpha})`; c.lineWidth = gear ? 2.6 - g : 1.3; c.beginPath();
        for (let i = 0; i <= 288; i++) {
          const a = i / 288 * Math.PI * 2, tooth = k === N - 1 ? 15 * clamp(Math.sin(a * 24 + s * .3 * 24 * .12) * 3, -1, 1) : 0;
          const wild = 74 * f * (Math.sin(a * 2 + s * .5 + f * 2.6) * .6 + Math.sin(a * 3 - s * .37 + f * 4) * .5 + Math.sin(a * 5 + s * .23) * .22);
          const r = 218 * f + tooth * (1 - g) + wild * g, x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r * (1 - .06 * g);
          i ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.stroke();
      }
      c.strokeStyle = `rgba(${rgb},${.9 * (1 - g)})`; c.lineWidth = 2.4;
      if (g < .97) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - s * .036; for (const d of [-.05, .05]) { c.beginPath(); c.moveTo(W / 2 + Math.cos(a + d * 3) * 58, H / 2 + Math.sin(a + d * 3) * 58); c.lineTo(W / 2 + Math.cos(a + d) * 173, H / 2 + Math.sin(a + d) * 173); c.stroke(); } }
      const q = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 70); q.addColorStop(0, 'rgba(255,240,205,.95)'); q.addColorStop(.18, 'rgba(255,214,140,.5)'); q.addColorStop(1, 'rgba(255,196,107,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H);
    };
    const tick = (ms) => { frame = on ? requestAnimationFrame(tick) : 0; if (ms - last < 32) return; last = ms; const goal = set[0] / 3; g = still.matches ? goal : g + (goal - g) * .09; paint(still.matches ? 0 : ms / 1000); };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !frame) frame = requestAnimationFrame(tick); }).observe(cv);
  }

  // ---- The Architect ---------------------------------------------------------------------------
  {
    const box = $('draft');
    const P = (className, textContent) => el('p', { className, textContent });
    const B = (textContent, className, go) => { const b = el('button', { type: 'button', textContent, className }); b.addEventListener('click', go); return b; };
    const show = (...n) => box.replaceChildren(...n);
    const settle = (row, text, again) => { row.replaceWith(P('done', text), el('div', { className: 'row' }, B('Start over', '', again))); };
    const MODES = {
      ask: () => show(
        P('said', '“How do I stop two commanders from seeing each other’s orders?”'),
        P('told', 'Set the Scheduling Strategy to Simultaneous. Everyone decides before anything is revealed, and it all lands at once.'),
        P('told', 'Then give each side a private report, written on its own, so neither one learns more than it could have seen.'),
        P('note', 'Ask only reads. It never changes your Scenario.')),
      action: () => {
        const row = el('div', { className: 'row' }, B('Accept', 'yes', () => settle(row, 'Accepted. Three changes, saved as one.', MODES.action)), B('Discard', '', () => settle(row, 'Discarded. Your Scenario is exactly as it was.', MODES.action)));
        show(P('said', '“Add a night ferry between the harbor and the island. And make everyone act at once.”'), P('told', 'Here’s what I’d change:'),
          el('ul', { className: 'diff' }, ...[['add', 'New place: Night ferry'], ['add', 'Links: Harbor to Night ferry to Island'], ['cut', 'Turn order: Standard sequential'], ['add', 'Turn order: Simultaneous']]
            .map(([k, t]) => el('li', { className: k }, el('span', { textContent: k === 'add' ? '+' : '−' }), t))), row);
      },
      ingest: () => {
        const facts = [['The mother’s house is a place, and three siblings are there', 'Three siblings meet at their mother’s house'], ['Nora wants the house', 'Nora wants to keep the house'], ['Ida has a secret: the letters', 'Ida found a box of letters and told nobody']];
        let left = facts.length;
        const make = B('Create Scenario', 'yes', () => settle(row, 'Created. Built only from facts you confirmed.', MODES.ingest)); make.disabled = true;
        const row = el('div', { className: 'row' }, make);
        show(P('said', '“Three siblings meet at their mother’s house. Nora wants to keep the house. Ida found a box of letters and told nobody.”'), P('told', 'Here’s what I read, with the line each fact came from. Confirm what’s right.'),
          el('ul', { className: 'facts-list' }, ...facts.map(([t, q]) => el('li', {}, el('div', {}, el('strong', { textContent: t }), el('q', { textContent: q })),
            B('Confirm', '', (e) => { const b = e.currentTarget; if (b.classList.contains('ok')) return; b.classList.add('ok'); b.textContent = 'Confirmed'; if (!--left) make.disabled = false; })))), row);
      },
    };
    $('modes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; press($('modes'), b); MODES[b.dataset.mode](); });
    MODES.action();
  }
  fit();

  // Screenshots: scroll, arrows and full size.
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

  // Dust in the light, rain on the glass. Drawn small, about 30 times a second, and only while on screen.
  const TAU = Math.PI * 2, rnd = Math.random;
  const DRAW = {
    dust: {
      n: 80,
      make: (p, fresh) => { p.t = rnd(); p.d = fresh ? rnd() : 0; p.v = .02 + rnd() * .035; p.r = .5 + rnd() ** 3 * 1.7; p.f = rnd() * TAU; },
      step: (p, dt) => (p.d += p.v * dt) < 1,
      draw: (c, p, w, h, now, tall) => {
        const a = (p.t - .5) * (tall ? .78 : 1.95), len = p.d * h * .66;
        const x = w * .5 + Math.sin(a) * len + Math.sin(now * .5 + p.f) * 5, y = h * .15 + Math.cos(a) * len;
        c.globalAlpha = Math.min(1, p.d * 5) * Math.min(1, (1 - p.d) * 4) * (.35 + .35 * Math.sin(now * 1.3 + p.f));
        c.fillStyle = ['#ffb3a1', '#ffd9a0', '#b9f5df', '#b5d6ff', '#d8c8ff'][Math.min(4, p.t * 5 | 0)];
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
