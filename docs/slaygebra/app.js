{
const $ = (s, e = document) => e.querySelector(s), app = $('#app');
const T = {
  fractions: { n: 'Fractions', sub: 'Slices and percentages. A fraction and a percent are the same thing in different outfits.', learn: 'Cut a bar into pieces and keep some. That\'s a fraction. Out of 100, it\'s a percentage.' },
  equations: { n: 'Equations', sub: 'Finding x. It\'s a mystery number, and your job is to get it alone.', learn: 'An equation is a scale in balance. Get x alone without tipping it.' },
  geometry: { n: 'Geometry', sub: 'Shapes, angles, and how much fits inside them.', learn: 'One rule to know first: the angles in a triangle always add up to 180.' },
  pi: { n: 'Pi', sub: 'Everything about circles comes down to one number.', learn: 'Roll a circle one full turn. How many of its own widths does it travel?' },
};
const TK = Object.keys(T), LK = ['easy', 'medium', 'hard'];
const WHAT = {
  fractions: ['Read them, compare them', 'Add them, turn into %', 'Discounts, mixed bottoms'], equations: ['One move', 'Two moves', 'x on both sides, x²'],
  geometry: ['Area, outline, angles', 'Triangles and boxes', 'Pythagoras and friends'], pi: ['Radius, diameter, π', 'Around and inside', 'Slices and cans'] };
const YAY = [['YASS', 'You ate.'], ['PERIODT', 'Nothing to add.'], ['SLAY', 'Effortless.'], ['ATE', 'No crumbs.'], ['PURR', 'She knows her maths.'], ['SERVED', 'On a plate.'], ['MOTHER', 'You\'re mothering.'], ['ICONIC', 'Next question.'], ['TENS', 'Across the board.'], ['CLOCKED IT', 'Nothing gets past you.'], ['WERK', 'Keep walking.'], ['GAGGED', 'We didn\'t see that coming.']];
const NOPE = ['Not that one', 'Diva down', 'Almost', 'Girl, no', 'So close'];
const RANK = [[1000, 'Icon'], [650, 'Legend'], [350, 'Statement'], [150, 'Star'], [0, 'New face']];
const PASS = 3, TEST = 4;

let S = { best: {}, open: {}, pts: 0, days: 0, last: '', seen: {}, round: null };
try { const o = JSON.parse(localStorage.slaygebra2); if (o && o.best) S = { ...S, ...o }; } catch {}
const save = () => { try { localStorage.slaygebra2 = JSON.stringify(S); } catch {} };
const day = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
const streak = () => S.last === day() || S.last === day(-1) ? S.days : 0;
const rank = p => RANK.find(r => p >= r[0]);
const speak = t => { const s = $('#say'); s.textContent = ''; setTimeout(() => s.textContent = t, 50); };
const plain = h => { const d = document.createElement('div'); d.innerHTML = h; d.querySelectorAll('[aria-label]').forEach(e => e.textContent = ' ' + e.getAttribute('aria-label') + ' '); return d.textContent; };

/* The path, in order. A level opens when the one before it is passed; the next topic opens after "easy". */
const STEPS = [...TK.flatMap(t => LK.map(l => [t, l])), ['finale', 'hard']];
const id = (t, l) => t === 'finale' ? 'finale' : t + '-' + l;
const passed = (t, l) => S.best[id(t, l)] >= PASS;
const isOpen = (t, l) => S.open[id(t, l)] || S.best[id(t, l)] >= PASS || (t === 'finale' ? TK.every(k => passed(k, 'hard')) : l === 'easy' ? t === TK[0] || passed(TK[TK.indexOf(t) - 1], 'easy') : passed(t, LK[LK.indexOf(l) - 1]));
const nextUp = () => STEPS.find(([t, l]) => isOpen(t, l) && !passed(t, l)) || null;
const name = (t, l) => t === 'finale' ? 'The finale' : `${T[t].n}, ${l}`;

/* ---------- figures ---------- */
const svg = (label, body, h = 200) => `<svg viewBox="0 0 320 ${h}" role="img" aria-label="${label}">${body}</svg>`;
const tx = (x, y, t, a = '') => `<text x="${x}" y="${y}" ${a}>${t}</text>`;
const big = 'style="font-size:22px"', start = 'style="text-anchor:start"';
const st = 'fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
const gel = 'fill="var(--g)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"';
const dash = 'stroke="var(--ink)" stroke-width="1" stroke-dasharray="4 5"';
const P = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy - r * Math.sin(deg * Math.PI / 180)];
const arc = (cx, cy, r, a, b) => { const [x1, y1] = P(cx, cy, r, a), [x2, y2] = P(cx, cy, r, b); return `<path d="M${x1} ${y1}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 0 ${x2} ${y2}" ${st}/>`; };
const tri3 = (a, b, l3) => {
  const A = a * Math.PI / 180, B = b * Math.PI / 180, k = 1 / (1 / Math.tan(A) + 1 / Math.tan(B)), w = Math.min(230, 150 / k), h = w * k;
  const x0 = 160 - w / 2, x1 = 160 + w / 2, yb = 188, ax = x0 + h / Math.tan(A), ay = yb - h;
  const G = [(x0 + x1 + ax) / 3, (yb + yb + ay) / 3], put = (x, y, t) => { const d = Math.hypot(G[0] - x, G[1] - y), k = Math.min(.62, 52 / d); return tx(x + (G[0] - x) * k, y + (G[1] - y) * k + 6, t); };
  return `<path d="M${x0} ${yb}H${x1}L${ax} ${ay}Z" ${gel}/>` + put(x0, yb, a + '°') + put(x1, yb, b + '°') + put(ax, ay, l3);
};
const FIG = {
  bar: (n, d) => { const w = 300 / d; return svg(`Bar cut into ${d} equal pieces, ${n} coloured`, `<rect x="10" y="12" width="300" height="60" rx="16" fill="#fff"/><clipPath id="bc"><rect x="10" y="12" width="300" height="60" rx="16"/></clipPath><rect x="10" y="12" width="${n * w}" height="60" fill="var(--g)" clip-path="url(#bc)"/>${[...Array(d - 1)].map((_, i) => `<path d="M${10 + (i + 1) * w} 12V72" ${st}/>`).join('')}<rect x="10" y="12" width="300" height="60" rx="16" ${st}/>`, 84); },
  scale: (l, r, tip = 0) => { const pan = (x, t) => `<path d="M${x} 58L${x - 44} 112M${x} 58L${x + 44} 112" ${st}/><rect x="${x - 54}" y="78" width="108" height="34" rx="17" fill="#fff" stroke="var(--ink)" stroke-width="1.5"/><path d="M${x - 62} 112H${x + 62}Q${x + 46} 132 ${x} 132Q${x - 46} 132 ${x - 62} 112Z" ${gel}/>${tx(x, 101, t)}`;
    return svg(`Scale with ${l} on the left and ${r} on the right`, `<path d="M160 58V172M118 172H202" ${st}/><g transform="rotate(${tip} 160 58)"><path d="M82 58H238" ${st}/></g><g transform="translate(0 ${-tip * 1.4})">${pan(82, l)}</g><g transform="translate(0 ${tip * 1.4})">${pan(238, r)}</g><circle cx="160" cy="58" r="4" fill="var(--ink)"/>`, 184).replace('0 0 320 184', '0 46 320 130'); },
  rect: (w, h) => { const k = Math.min(210 / w, 130 / h), W = w * k, H = h * k, x = 150 - W / 2, y = 82 - H / 2; return svg(`Rectangle, ${w} cm wide and ${h} cm tall`, `<rect x="${x}" y="${y}" width="${W}" height="${H}" ${gel}/>` + tx(150, y + H + 24, w + ' cm') + tx(x + W + 34, 88, h + ' cm'), 180); },
  line: a => { const [x, y] = P(160, 130, 115, a), at = (d, t, s) => { const p = P(160, 130, 58, d); return tx(p[0], p[1] + 6, t, s); }; return svg(`Straight line split into two angles, one is ${a} degrees`, `<path d="M20 130H300M160 130L${x} ${y}" ${st}/>` + arc(160, 130, 26, 0, a) + arc(160, 130, 34, a, 180) + at(a / 2, a + '°') + at(a / 2 + 90, '?', big), 145); },
  tri3: (a, b) => svg(`Triangle with angles ${a} degrees, ${b} degrees and one missing`, tri3(a, b, '?')),
  trih: (b, h) => { const k = Math.min(210 / b, 140 / h), W = b * k, H = h * k, x = 160 - W / 2, y = 164, m = x + W * .4, X = Math.min(x + W + 12, 268); return svg(`Triangle with base ${b} cm and height ${h} cm`, `<path d="M${x} ${y}H${x + W}L${m} ${y - H}Z" ${gel}/><path d="M${m} ${y - H}V${y}" ${dash}/><path d="M${m} ${y - 11}h11v11" ${st}/><path d="M${m + 8} ${y - H * .42}L${X - 5} ${y - H * .7}" stroke="var(--ink)" stroke-width=".75"/>` + tx(160, 188, b + ' cm') + tx(X, y - H * .7 + 5, h + ' cm', start)); },
  cross: a => { const [x, y] = P(160, 95, 105, a), [x2, y2] = P(160, 95, 105, a + 180), at = (d, t, s) => { const p = P(160, 95, a < 45 ? 70 : 52, d); return tx(p[0], p[1] + 6, t, s); }; return svg(`Two crossing lines, one angle is ${a} degrees and the opposite one is missing`, `<path d="M30 95H290M${x} ${y}L${x2} ${y2}" ${st}/>` + arc(160, 95, 28, 0, a) + arc(160, 95, 28, 180, 180 + a) + at(a / 2, a + '°') + at(180 + a / 2, '?', big), 200); },
  box: (a, b, c) => { const k = Math.min(170 / a, 100 / b, 18), W = a * k, H = b * k, D = c * k * .45, x = 150 - (W + D) / 2, y = 90 - (H - D) / 2; return svg(`Box ${a} cm long, ${b} cm tall and ${c} cm deep`, `<path d="M${x} ${y}l${D} ${-D}h${W}v${H}l${-D} ${D}" ${gel}/><rect x="${x}" y="${y}" width="${W}" height="${H}" ${gel}/><path d="M${x + W} ${y}l${D} ${-D}" ${st}/>` + tx(x + W / 2, y + H + 23, a + ' cm') + tx(x - 30, y + H / 2 + 6, b + ' cm') + tx(x + W + D / 2 + 32, y + H - D / 2 + 18, c + ' cm'), 190); },
  right: (a, b, c) => { const real = a && b ? [a, b] : [a, Math.sqrt(c * c - a * a)], s = Math.min(130 / real[0], 200 / real[1]), H = real[0] * s, W = real[1] * s, x = 160 - W / 2, y = 164, q = v => v ? v + ' cm' : '?'; return svg(`Right-angled triangle, upright side ${q(a)}, bottom side ${q(b)}, slanted side ${q(c)}`, `<path d="M${x} ${y}V${y - H}L${x + W} ${y}Z" ${gel}/><path d="M${x} ${y - 13}h13v13" ${st}/>` + tx(x - 30, y - H / 2 + 6, q(a), a ? '' : big) + tx(160, 188, q(b), b ? '' : big) + tx(x + W / 2 + 30, y - H / 2 - 12, q(c), c ? '' : big)); },
  poly: n => { const p = [...Array(n)].map((_, i) => P(160, 96, 84, 90 + i * 360 / n)); return svg(`Shape with ${n} sides, cut into ${n - 2} triangles from one corner`, `<path d="M${p.map(v => v.join(' ')).join('L')}Z" ${gel}/>` + p.slice(2, -1).map(v => `<path d="M${p[0].join(' ')}L${v.join(' ')}" ${dash}/>`).join(''), 190); },
  sim: (w, h, k) => { const u = Math.min(150 / (w * k), 110 / (h * k)), W = w * u, H = h * u, X = 132, y = 150; return svg(`Small rectangle ${w} by ${h} cm, large one ${w * k} cm wide with the height missing`, `<rect x="${64 - W / 2}" y="${y - H}" width="${W}" height="${H}" ${gel}/><rect x="${X}" y="${y - H * k}" width="${W * k}" height="${H * k}" ${gel}/>` + tx(64, y + 23, w + ' cm') + tx(64, y - H - 10, h + ' cm tall') + tx(X + W * k / 2, y + 23, w * k + ' cm') + tx(X + W * k + 16, y - H * k / 2 + 6, '?', big), 180); },
  circ: (m, v) => svg(`Circle with ${m === 'r' ? 'radius' : 'diameter'} ${v === 'd' ? '' : v + ' cm'}`, `<circle cx="160" cy="96" r="84" ${gel}/><path d="M${m === 'r' ? 160 : 76} 96H244" ${st}/><circle cx="160" cy="96" r="3.5" fill="var(--ink)"/>` + tx(m === 'r' ? 202 : 160, 84, v === 'd' ? 'width' : v + ' cm'), 192),
  slice: (d, r) => svg(`${d === 2 ? 'Half' : 'Quarter'} circle with radius ${r} cm`, d === 2 ? `<path d="M50 130A110 110 0 0 1 270 130Z" ${gel}/><circle cx="160" cy="130" r="3.5" fill="var(--ink)"/>` + tx(215, 153, r + ' cm') : `<path d="M95 150V20A130 130 0 0 1 225 150Z" ${gel}/><path d="M95 137h13v13" ${st}/>` + tx(160, 173, r + ' cm'), 180),
  can: (r, h) => { const s = Math.min(24, 130 / h, 70 / r), W = r * s, H = Math.max(h * s, 40), y = 100 - H / 2, e = W * .3; return svg(`Cylinder with radius ${r} cm and height ${h} cm`, `<path d="M${160 - W} ${y}V${y + H}A${W} ${e} 0 0 0 ${160 + W} ${y + H}V${y}" ${gel}/><ellipse cx="160" cy="${y}" rx="${W}" ry="${e}" fill="#fff" stroke="var(--ink)" stroke-width="1.5"/><path d="M160 ${y}h${W}" ${st}/>` + tx(168 + W, y + 2, r + ' cm', start) + tx(168 + W, y + H / 2 + 22, h + ' cm tall', start), 200); },
};
const fig = q => q.fig ? `<div class="fig">${FIG[q.fig[0]](...q.fig.slice(1))}</div>` : '';

/* ---------- lessons ---------- */
const range = (i, label, min, max, v) => `<label class="lab" for="${i}">${label}</label><input type="range" id="${i}" min="${min}" max="${max}" value="${v}">`;
const frame = c => `<div class="fig" id="pf"></div><p class="say" id="ps"></p>${c}`;
const PLAY = {
  fractions(el) {
    el.innerHTML = frame(range('d', 'Cut it into', 2, 12, 4) + range('n', 'Keep', 0, 12, 3));
    const go = () => { const d = +$('#d').value; $('#n').max = d; const n = +$('#n').value, p = +(n / d * 100).toFixed(1);
      $('#pf').innerHTML = FIG.bar(n, d); $('#ps').innerHTML = `<b>${n} out of ${d} = ${Slay.fr(n, d)} = ${p}%</b><br>${n === 0 ? 'You kept nothing. Saintly.' : n === d ? 'The whole thing. 100%.' : p === 50 ? 'Exactly half.' : p < 50 ? 'Less than half.' : 'More than half.'}`; };
    el.oninput = go; go();
  },
  equations(el) {
    const ST = [['2x + 3', '11', 'Balanced. But +3 won\'t leave x alone. Which move is fair?'], ['2x', '8', 'Still balanced. Two x\'s make 8, so what is one?'], ['x', '4', 'x = 4. x is out, and that\'s the whole game.'], ['2x', '11', 'Now it\'s tipping. What you do to one side, you do to the other.']];
    let s = 0;
    const go = f => { const [l, r, t] = ST[s];
      el.innerHTML = `<div class="fig">${FIG.scale(l, r, s === 3 ? 9 : 0)}</div><p class="say">${t}</p><div class="row">${s === 0 ? '<button class="btn alt" data-s="1">Take 3 off both sides</button><button class="btn alt" data-s="3">Take 3 off the left</button>' : s === 1 ? '<button class="btn alt" data-s="2">Halve both sides</button>' : `<button class="btn alt" data-s="0">${s === 3 ? 'Put it back' : 'Again'}</button>`}</div>`;
      if (f) { $('button', el).focus(); speak(t); } };
    el.onclick = e => { const b = e.target.closest('[data-s]'); if (b) { s = +b.dataset.s; go(1); } };
    go();
  },
  geometry(el) {
    el.innerHTML = frame(range('a', 'Left angle', 30, 75, 60) + range('b', 'Right angle', 30, 75, 45));
    const go = () => { const a = +$('#a').value, b = +$('#b').value, c = 180 - a - b;
      $('#pf').innerHTML = svg(`Triangle with angles ${a}, ${b} and ${c} degrees`, tri3(a, b, c + '°')); $('#ps').innerHTML = `<b>${a} + ${b} + ${c} = 180</b><br>Change it all you want. Always 180.`; };
    el.oninput = go; go();
  },
  pi(el) {
    el.innerHTML = frame(range('t', 'Roll it', 0, 100, 60));
    const go = () => { const f = $('#t').value / 100, d = 68, far = f * Math.PI, x = 40 + far * d, [px, py] = P(x, 80, 34, 270 - f * 360);
      $('#pf').innerHTML = svg(`Circle rolled ${far.toFixed(2)} widths along a line`, `<path d="M40 114.5H312" stroke="var(--line)" stroke-width="1.5"/><path d="M40 114.5H${x}" stroke="var(--ink)" stroke-width="3"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${40 + i * d} 120v7" ${st}/>` + tx(40 + i * d, 146, i)).join('')}<circle cx="${x}" cy="80" r="34" ${gel}/><path d="M${x} 80L${px} ${py}" ${st}/><circle cx="${px}" cy="${py}" r="3.5" fill="var(--ink)"/>`, 156);
      $('#ps').innerHTML = `<b>${far.toFixed(2)} widths</b><br>${f === 1 ? 'One full turn: 3.14 widths. That\'s π. Every circle, every time.' : 'Each mark is one circle-width. Go for the full turn.'}`; };
    el.oninput = go; go();
  },
};

/* ---------- the path ---------- */
const node = (t, l, what, img, up) => { const b = S.best[id(t, l)], open = isOpen(t, l), cur = up && up[0] === t && up[1] === l;
  return `<li><a href="#${id(t, l)}" class="${open ? cur ? 'cur' : '' : 'lock'}"><img src="${img}" alt="" width="70" height="70"><span><b>${t === 'finale' ? 'Five hard ones' : l}</b><small>${what}</small></span>${cur ? '<span class="go">Play</span>' : `<span class="st">${b >= PASS ? b + '/5' : open ? 'Open' : 'Locked'}</span>`}</a></li>`; };
const home = () => {
  const up = nextUp(), st = streak(), new_ = !S.pts;
  app.innerHTML = `<section class="hero"><header class="top gut"><a class="logo" href="#home">slaygebra</a><div class="stat"><span>${st} day streak</span><span>${S.pts} points</span><span>${rank(S.pts)[1]}</span></div></header>
<div class="low gut"><h1 tabindex="-1">${new_ ? 'Maths, but gorgeous' : up ? 'Welcome back' : 'You finished it'}</h1>${up ? `<a class="btn" href="#${id(...up)}">${new_ ? 'Start' : 'Continue: ' + name(...up)}</a>` : ''}</div></section>
<main>${TK.map(t => `<section class="chap" data-t="${t}"><img src="${t}.webp" alt="" loading="lazy"><div><h2>${T[t].n}</h2><p>${T[t].sub} <a href="#${t}">See how it works</a></p><ol class="path">${LK.map((l, i) => node(t, l, WHAT[t][i], t + '-gel.webp', up)).join('')}</ol></div></section>`).join('')}
<section class="fin gut"><h2>The finale</h2><ol class="path">${node('finale', 'hard', 'One from everything', 'hero.webp', up)}</ol></section></main>
<footer class="foot gut"><p>Get ${PASS} of 5 to open the next level. Already know it? Tap a locked one and get ${TEST} of 5 to skip ahead.</p><p>The slang and the ranks come from Black and Latino ballroom, drag and Black women. Credit where it's due.</p><p>Your progress stays in this browser.</p></footer>`;
};
const learn = (t, then) => {
  app.innerHTML = `<div class="play" data-t="${t}"><header class="gut"><a href="#home" aria-label="Close">×</a><span>${T[t].n}</span></header>
<main class="mainq gut"><h1 tabindex="-1">${T[t].learn}</h1><div id="lesson"></div></main><div class="sheet"><div class="gut"><div class="row"><span></span><a class="btn" id="go" href="#${then}">Got it, start</a></div></div></div></div>`;
  S.seen[t] = 1; save(); PLAY[t]($('#lesson'));
  $('#go').onclick = e => { if (location.hash === '#' + then) { e.preventDefault(); route(); } };
};

/* ---------- a round ---------- */
const fresh = (t, l) => { S.round = { t, l, test: !isOpen(t, l), qs: Slay.round(t, l), i: 0, res: [], tries: [], tea: 0, done: 0, draft: '', msg: null, end: null }; save(); };
const topicOf = (r, q) => r.t !== 'finale' ? r.t : q.fig && /circ|slice|can/.test(q.fig[0]) || (q.unit || '').includes('π') || /π/.test(q.ask) ? 'pi' : q.sum && /<i>/.test(q.sum) ? 'equations' : q.fig ? 'geometry' : 'fractions';
const show = focus => {
  const r = S.round; if (r.end) return finish();
  const q = r.qs[r.i], all = r.tea >= q.steps.length, bar = (r.i + (r.done ? 1 : 0)) / r.qs.length * 100;
  const next = r.done ? `<button class="btn" id="next">${r.i + 1 < r.qs.length ? 'Next' : 'Finish'}</button>` : q.opts ? '<span></span>' : '<button class="btn" id="check">Check</button>';
  app.innerHTML = `<div class="play" data-t="${topicOf(r, q)}"><header class="gut"><a href="#home" aria-label="Close, your place is saved">×</a><div class="prog" role="img" aria-label="Question ${r.i + 1} of ${r.qs.length}"><i style="width:${bar}%"></i></div><span>${r.test ? 'Test to skip ahead' : `${r.i + 1} of ${r.qs.length}`}</span></header>
<main class="mainq gut"><h1 tabindex="-1">${q.ask}</h1>${q.sum ? `<p class="sum">${q.sum}</p>` : ''}${fig(q)}
${q.opts ? `<div class="opts">${q.opts.map((o, i) => { const ok = r.done && Slay.right(q, o.v), no = !ok && r.tries.includes(o.v); return `<button data-o="${i}" class="${ok ? 'ok' : no ? 'no' : ''}" ${r.done || no ? 'disabled' : ''}>${o.h}</button>`; }).join('')}</div>`
    : `<form id="f"><div class="box">${q.pre || ''}<input id="answer" aria-label="Your answer${q.unit ? ' in ' + q.unit : ''}" inputmode="decimal" autocomplete="off" placeholder="Your answer" ${r.done ? 'disabled' : ''}>${q.unit || ''}</div></form>`}</main>
<div class="sheet ${r.msg ? r.msg.win ? 'win' : 'miss' : ''}"><div class="gut">${r.msg ? `<h2>${r.msg.h}</h2><p>${r.msg.t}</p>` : ''}
${r.tea ? `<ol class="tea">${q.steps.slice(0, r.tea).map(([m, t]) => `<li><b>${m}</b>${t}</li>`).join('')}</ol>` : ''}
<div class="row">${all ? '<span></span>' : `<button class="btn alt" id="tea">${r.done ? 'Explain it' : r.tea ? 'More' : 'Spill the tea'}</button>`}${next}</div></div></div></div>`;
  const inp = $('#answer'); if (inp) { inp.value = r.draft; inp.oninput = () => { r.draft = inp.value; save(); }; }
  const f = focus && $(focus); if (f) f.focus({ preventScroll: true });
  const a = $('.box, .opts'), over = r.msg && a.getBoundingClientRect().bottom + 16 - $('.sheet').getBoundingClientRect().top; if (over > 0) scrollBy(0, over);
};
const check = v => {
  const r = S.round, q = r.qs[r.i];
  if (Number.isNaN(v)) { r.msg = { h: 'Numbers only', t: 'Like 12, 4.5 or 3/4.' }; speak(r.msg.h); return show('#answer'); }
  if (Slay.right(q, v)) {
    const [w, t] = Slay.pick(YAY), own = !r.tries.length && !r.tea;
    r.done = 1; r.res[r.i] = own ? 1 : 0; r.msg = { win: 1, h: w, t: own ? t : 'Got there. That counts.' }; r.tea = 0;
    save(); show('#next'); speak(`Correct. ${w}. ${r.msg.t}`); return;
  }
  r.tries.push(v);
  const o = Slay.oops(q, v), last = r.tries.length > 1;
  if (last) { r.done = 1; r.res[r.i] = 0; r.tea = q.steps.length;
    const a = q.opts ? q.opts.find(k => Slay.right(q, k.v)).h : (q.pre || '') + q.ans + (q.unit ? (/^[%°π]/.test(q.unit) ? '' : ' ') + q.unit : '');
    r.msg = { h: `It's ${a}`, t: o || 'Here\'s why. You\'ll get the next one.' };
  } else { if (!o) r.tea = Math.max(r.tea, 1); r.msg = { h: Slay.pick(NOPE), t: o || 'Here\'s a start. One more go.' }; }
  save(); show(last ? '#next' : q.opts ? '.opts button:enabled' : '#answer'); speak(plain(r.msg.h + '. ' + r.msg.t));
};
const close = () => {
  const r = S.round, n = r.res.filter(Boolean).length, k = id(r.t, r.l), before = rank(S.pts)[1], was = STEPS.filter(s => isOpen(...s)).map(s => id(...s));
  const gain = r.res.reduce((a, x) => a + (x ? 10 : 5), 0) + (n === 5 ? 20 : 0);
  if (r.test ? n >= TEST : true) { S.best[k] = Math.max(S.best[k] || 0, n); if (r.test) S.open[k] = 1; }
  S.pts += gain; if (S.last !== day()) { S.days = streak() + 1; S.last = day(); }
  r.end = { n, gain, rank: rank(S.pts)[1] !== before ? rank(S.pts)[1] : '', opened: STEPS.filter(s => isOpen(...s) && !was.includes(id(...s))) };
  save();
};
const finish = () => {
  const r = S.round, e = r.end, ok = e.n >= (r.test ? TEST : PASS), up = nextUp();
  const h = e.n === 5 ? 'MOTHER' : ok ? 'YOU ATE' : 'So close', op = e.opened.map(s => name(...s));
  const p = (e.n === 5 ? 'Five for five, no notes.' : ok ? 'Passed.' : r.test ? `You need ${TEST} of 5 to skip ahead. Do the levels before it first, or try again.` : `You need ${PASS} of 5 on your own to move on. Run it back.`) + (op.length ? ` Unlocked: ${op.join(' and ')}.` : '') + (e.rank ? ` New rank: ${e.rank}.` : '');
  app.innerHTML = `<div class="end" data-t="${r.t}"><img src="${r.t === 'finale' ? 'hero' : r.t}.webp" alt=""><div><h1 tabindex="-1"${ok ? '' : ' style="text-transform:lowercase"'}>${h}</h1><p>${p}</p>
<dl><div><dt>On your own</dt><dd>${e.n}/5</dd></div><div><dt>Points</dt><dd>+${e.gain}</dd></div><div><dt>Streak</dt><dd>${streak()} day${streak() === 1 ? '' : 's'}</dd></div></dl>
<div class="row">${ok && up ? `<a class="btn" href="#${id(...up)}">Next: ${name(...up)}</a>` : ''}<button class="btn ${ok && up ? 'alt' : ''}" id="again">Go again</button><a class="btn alt" href="#home">Back to the path</a></div></div></div>`;
  $('h1').focus({ preventScroll: true });
};

app.addEventListener('submit', e => { e.preventDefault(); if (!S.round.done) check(Slay.parse($('#answer').value)); });
app.addEventListener('click', e => {
  const b = e.target.closest('button'), r = S.round; if (!b || b.disabled) return;
  if (b.dataset.o) check(r.qs[r.i].opts[b.dataset.o].v);
  else if (b.id === 'check') check(Slay.parse($('#answer').value));
  else if (b.id === 'tea') { const s = r.qs[r.i].steps, from = r.done ? 0 : r.tea; r.tea = r.done ? s.length : r.tea + 1; save(); show($('#next') ? '#next' : '#tea'); speak(plain(s.slice(from, r.tea).flat().join('. '))); }
  else if (b.id === 'next') { if (r.i + 1 < r.qs.length) { Object.assign(r, { i: r.i + 1, tries: [], tea: 0, done: 0, draft: '', msg: null }); save(); } else close(); show('h1'); scrollTo(0, 0); }
  else if (b.id === 'again') { fresh(r.t, r.l); show('h1'); scrollTo(0, 0); }
});
const route = first => {
  const h = location.hash.slice(1), [t, l] = h === 'finale' ? ['finale', 'hard'] : h.split('-'), lv = h === 'finale' || (T[t] && LK.includes(l));
  if (lv) { const r = S.round; if (r && r.t === t && r.l === l && !r.end) show(); else if (T[t] && !S.seen[t] && l === 'easy') learn(t, h); else { fresh(t, l); show(); } }
  else if (T[t]) learn(t, isOpen(t, 'easy') ? t + '-' + (LK.find(k => isOpen(t, k) && !passed(t, k)) || 'easy') : t + '-easy');
  else home();
  scrollTo(0, 0); if (first !== true) $('h1')?.focus({ preventScroll: true });
};
addEventListener('hashchange', route); route(true);
}
