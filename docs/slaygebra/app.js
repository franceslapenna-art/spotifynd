{
const $ = (s, e = document) => e.querySelector(s), app = $('#app');
const T = {
  fractions: { n: 'Fractions', sym: '½', a: '#f3a37c', b: '#c95a2b', sub: 'and percentages', intro: 'A fraction is a slice of something. A percentage is the same slice, cut from 100. Drag the sliders and watch them say the same thing.' },
  equations: { n: 'Equations', sym: 'x', a: '#ee7f9d', b: '#b01d4e', sub: 'finding x', intro: 'An equation is a balanced scale: both sides weigh the same. Your job is to get x alone without tipping it over.' },
  geometry: { n: 'Geometry', sym: '△', a: '#b98a72', b: '#6b4232', sub: 'shapes and angles', intro: 'Geometry is the maths of shapes: how big, how far around, how pointy. Start with the one rule every triangle obeys.' },
  pi: { n: 'Pi', sym: 'π', a: '#cf86b7', b: '#86306c', sub: 'and circles', intro: 'Pi is how many times a circle’s width fits around its edge. Roll the circle once and see where it lands.' },
};
const L = { bare: ['Bare', 'Easy. One step at a time.'], glazed: ['Glazed', 'Medium. Two or three steps.'], glam: ['Full glam', 'Hard. Bring snacks.'] };
const EX = {
  fractions: ['50% of 18', '⅗ of 20', '⅓ + ¾'], equations: ['x + 4 = 9', '3x + 2 = 14', '5x + 1 = 2x + 10'],
  geometry: ['Area of a rectangle', 'Volume of a box', 'Pythagoras'], pi: ['Radius and diameter', 'Around and inside', 'Slices and cylinders'] };
const YAY = [['YASSS', 'You did that. On purpose.'], ['PERIODT', 'No notes. Next.'], ['ATE THAT', 'And left no crumbs.'], ['SLAY', 'Pythagoras is shaking.'], ['TENS', 'Tens across the board.'], ['PURRR', 'Correct, and gorgeous about it.'], ['WERK', 'The category is: right answer.'], ['ICONIC', 'We will be talking about this one for years.'], ['GAGGED', 'We are gagged. That was clean.'], ['MOTHER', 'Mother is mothering, mathematically.'], ['SERVED', 'It’s giving genius.'], ['OKURRR', 'The numbers never stood a chance.']];
const NOPE = ['Not quite, babe.', 'Ooh, close but no wig.', 'The maths isn’t mathsing yet.', 'Hold that pose, let’s look again.', 'A plot twist. Try once more.'];

let S = { best: {}, round: null };
try { const o = JSON.parse(localStorage.slaygebra); if (o && o.best) S = o; } catch {}
const save = () => { try { localStorage.slaygebra = JSON.stringify(S); } catch {} };
const speak = t => { $('#say').textContent = ''; setTimeout(() => $('#say').textContent = t, 50); };
const plain = h => { const d = document.createElement('div'); d.innerHTML = h; d.querySelectorAll('[aria-label]').forEach(e => e.textContent = ' ' + e.getAttribute('aria-label') + ' '); return d.textContent; };

const tube = k => { const t = T[k]; return `<svg class="tube" viewBox="0 0 130 300" aria-hidden="true"><defs>
<linearGradient id="g${k}"><stop offset="0" stop-color="${t.b}"/><stop offset=".22" stop-color="${t.a}"/><stop offset=".6" stop-color="${t.a}"/><stop offset="1" stop-color="${t.b}"/></linearGradient>
<linearGradient id="h${k}" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient>
<linearGradient id="c${k}"><stop stop-color="#d8cdc6"/><stop offset=".3" stop-color="#fffaf7"/><stop offset="1" stop-color="#cbbdb5"/></linearGradient></defs>
<path d="M5 24H125C124 110 119 190 108 228Q104 242 90 243H40Q26 242 22 228C11 190 6 110 5 24Z" fill="url(#g${k})"/>
<path d="M5 24H125C124 110 119 190 108 228Q104 242 90 243H76C100 200 106 110 104 24Z" fill="${t.b}" opacity=".35"/>
<rect x="3" y="3" width="124" height="24" rx="4" fill="${t.a}"/><path d="M10 9V21M20 9V21M30 9V21M40 9V21M50 9V21M60 9V21M70 9V21M80 9V21M90 9V21M100 9V21M110 9V21M120 9V21" stroke="${t.b}" stroke-width="2" opacity=".45"/>
<path d="M18 38Q28 34 32 40C32 110 36 170 42 212Q36 220 32 210C22 160 18 100 18 38Z" fill="url(#h${k})"/>
<rect x="32" y="241" width="66" height="57" rx="9" fill="url(#c${k})"/><path d="M32 252H98" stroke="#b7a79e" stroke-width="1.5"/>
<text x="68" y="146" style="font-size:66px;font-weight:500;fill:#fff${k === 'equations' ? ';font-style:italic' : ''}">${t.sym}</text></svg>`; };

/* ---------- figures ---------- */
const svg = (label, body, h = 200) => `<svg viewBox="0 0 320 ${h}" role="img" aria-label="${label}">${body}</svg>`;
const tx = (x, y, t, a = '') => `<text x="${x}" y="${y}" ${a}>${t}</text>`;
const st = 'fill="none" stroke="var(--c)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const gel = 'fill="var(--g)" stroke="var(--c)" stroke-width="3" stroke-linejoin="round"';
const P = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy - r * Math.sin(deg * Math.PI / 180)];
const arc = (cx, cy, r, a, b) => { const [x1, y1] = P(cx, cy, r, a), [x2, y2] = P(cx, cy, r, b); return `<path d="M${x1} ${y1}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 0 ${x2} ${y2}" ${st}/>`; };
const tri3 = (a, b, l3) => {
  const A = a * Math.PI / 180, B = b * Math.PI / 180, k = 1 / (1 / Math.tan(A) + 1 / Math.tan(B)), w = Math.min(230, 150 / k), h = w * k;
  const x0 = 160 - w / 2, x1 = 160 + w / 2, yb = 188, ax = x0 + h / Math.tan(A), ay = yb - h;
  const G = [(x0 + x1 + ax) / 3, (yb + yb + ay) / 3], put = (x, y, t) => { const d = Math.hypot(G[0] - x, G[1] - y), k = Math.min(.62, 52 / d); return tx(x + (G[0] - x) * k, y + (G[1] - y) * k + 6, t); };
  return `<path d="M${x0} ${yb}H${x1}L${ax} ${ay}Z" ${gel}/>` + put(x0, yb, a + '°') + put(x1, yb, b + '°') + put(ax, ay, l3);
};
const FIG = {
  bar: (n, d) => { const w = 300 / d; return svg(`Bar cut into ${d} equal pieces, ${n} coloured`, [...Array(d)].map((_, i) => `<rect x="${10 + i * w + 2}" y="12" width="${w - 4}" height="66" rx="9" fill="${i < n ? 'var(--c)' : '#fff'}"/>${i < n ? `<rect x="${10 + i * w + 7}" y="18" width="${Math.max(w - 14, 3)}" height="8" rx="4" fill="#fff" opacity=".45"/>` : ''}`).join(''), 90); },
  scale: (l, r, tip = 0) => { const pan = (x, t) => `<path d="M${x} 58L${x - 44} 108M${x} 58L${x + 44} 108" stroke="var(--c)" stroke-width="2"/><path d="M${x - 58} 108H${x + 58}Q${x + 44} 130 ${x} 130Q${x - 44} 130 ${x - 58} 108Z" fill="var(--c)"/><rect x="${x - 52}" y="74" width="104" height="33" rx="16" fill="#fff" stroke="var(--c)" stroke-width="2"/>${tx(x, 97, t)}`;
    return svg(`Scale with ${l} on the left and ${r} on the right`, `<path d="M160 40V172" ${st}/><path d="M112 178Q160 156 208 178Z" fill="var(--c)"/><g transform="rotate(${tip} 160 46)"><path d="M82 58Q160 34 238 58" ${st}/></g><g transform="translate(0 ${-tip * 1.5})">${pan(82, l)}</g><g transform="translate(0 ${tip * 1.5})">${pan(238, r)}</g><circle cx="160" cy="44" r="8" fill="var(--c)"/>`, 184); },
  rect: (w, h) => { const k = Math.min(210 / w, 130 / h), W = w * k, H = h * k, x = 150 - W / 2, y = 82 - H / 2; return svg(`Rectangle, ${w} cm wide and ${h} cm tall`, `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="3" ${gel}/>` + tx(150, y + H + 24, w + ' cm') + tx(x + W + 34, 88, h + ' cm'), 180); },
  line: a => { const [x, y] = P(160, 130, 115, a); return svg(`Straight line split into two angles, one is ${a} degrees`, `<path d="M20 130H300M160 130L${x} ${y}" ${st}/>` + arc(160, 130, 26, 0, a) + arc(160, 130, 34, a, 180) + tx(...((p) => [p[0], p[1] + 6])(P(160, 130, 58, a / 2)), a + '°') + tx(...((p) => [p[0], p[1] + 6])(P(160, 130, 58, a / 2 + 90)), '?', 'style="font-size:22px"'), 145); },
  tri3: (a, b) => svg(`Triangle with angles ${a} degrees, ${b} degrees and one missing`, tri3(a, b, '?')),
  trih: (b, h) => { const k = Math.min(210 / b, 140 / h), W = b * k, H = h * k, x = 160 - W / 2, y = 164, m = x + W * .4; return svg(`Triangle with base ${b} cm and height ${h} cm`, `<path d="M${x} ${y}H${x + W}L${m} ${y - H}Z" ${gel}/><path d="M${m} ${y - H}V${y}" stroke="var(--c)" stroke-width="2" stroke-dasharray="6 6"/><path d="M${m} ${y - 11}h11v11" fill="none" stroke="var(--c)" stroke-width="2"/><path d="M${m + 8} ${y - H * .42}L${Math.min(x + W + 12, 268) - 5} ${y - H * .7}" stroke="var(--ink)" stroke-width="1"/>` + tx(160, 188, b + ' cm') + tx(Math.min(x + W + 12, 268), y - H * .7 + 5, h + ' cm', 'style="text-anchor:start"')); },
  cross: a => { const [x, y] = P(160, 95, 105, a), at = (d, t) => { const p = P(160, 95, a < 45 ? 70 : 52, d); return tx(p[0], p[1] + 6, t, t === '?' ? 'style="font-size:22px"' : ''); }; const [x2, y2] = P(160, 95, 105, a + 180); return svg(`Two crossing lines, one angle is ${a} degrees and the opposite one is missing`, `<path d="M30 95H290M${x} ${y}L${x2} ${y2}" ${st}/>` + arc(160, 95, 28, 0, a) + arc(160, 95, 28, 180, 180 + a) + at(a / 2, a + '°') + at(180 + a / 2, '?'), 200); },
  box: (a, b, c) => { const k = Math.min(170 / a, 100 / b, 18), W = a * k, H = b * k, D = c * k * .45, x = 150 - (W + D) / 2, y = 90 - (H - D) / 2; return svg(`Box ${a} cm long, ${b} cm tall and ${c} cm deep`, `<path d="M${x} ${y}l${D} ${-D}h${W}v${H}l${-D} ${D}" ${gel}/><rect x="${x}" y="${y}" width="${W}" height="${H}" ${gel}/><path d="M${x + W} ${y}l${D} ${-D}" ${st}/>` + tx(x + W / 2, y + H + 23, a + ' cm') + tx(x - 30, y + H / 2 + 6, b + ' cm') + tx(x + W + D / 2 + 32, y + H - D / 2 + 18, c + ' cm'), 190); },
  right: (a, b, c) => { const k = 140 / Math.max(a || 9, b || 12, 9) * 1.05, real = a && b ? [a, b] : [a, Math.sqrt(c * c - a * a)], s = Math.min(130 / real[0], 200 / real[1]), H = real[0] * s, W = real[1] * s, x = 160 - W / 2, y = 164, q = v => v ? v + ' cm' : '?'; return svg(`Right-angled triangle, upright side ${q(a)}, bottom side ${q(b)}, slanted side ${q(c)}`, `<path d="M${x} ${y}V${y - H}L${x + W} ${y}Z" ${gel}/><path d="M${x} ${y - 13}h13v13" fill="none" stroke="var(--c)" stroke-width="2"/>` + tx(x - 30, y - H / 2 + 6, q(a)) + tx(160, 188, q(b)) + tx(x + W / 2 + 30, y - H / 2 - 12, q(c))); },
  poly: n => { const p = [...Array(n)].map((_, i) => P(160, 96, 84, 90 + i * 360 / n)); return svg(`Shape with ${n} sides, cut into ${n - 2} triangles from one corner`, `<path d="M${p.map(v => v.join(' ')).join('L')}Z" ${gel}/>` + p.slice(2, -1).map(v => `<path d="M${p[0].join(' ')}L${v.join(' ')}" stroke="var(--c)" stroke-width="1.5" stroke-dasharray="5 5"/>`).join(''), 190); },
  sim: (w, h, k) => { const u = Math.min(150 / (w * k), 110 / (h * k)), W = w * u, H = h * u, X = 118 - 0, y = 150; return svg(`Small rectangle ${w} by ${h} cm, large one ${w * k} cm wide with the height missing`, `<rect x="${52 - W / 2 + 12}" y="${y - H}" width="${W}" height="${H}" ${gel}/><rect x="${X + 14}" y="${y - H * k}" width="${W * k}" height="${H * k}" ${gel}/>` + tx(64, y + 23, w + ' cm') + tx(64 , y - H - 10, h + ' cm tall') + tx(X + 14 + W * k / 2, y + 23, w * k + ' cm') + tx(X + 14 + W * k + 16, y - H * k / 2 + 6, '?', 'style="font-size:22px"'), 180); },
  circ: (m, v) => svg(`Circle with ${m === 'r' ? 'radius' : 'diameter'} ${v === 'd' ? '' : v + ' cm'}`, `<circle cx="160" cy="96" r="84" ${gel}/><path d="M${m === 'r' ? 160 : 76} 96H244" ${st}/><circle cx="160" cy="96" r="5" fill="var(--c)"/>` + tx(m === 'r' ? 202 : 160, 84, v === 'd' ? 'diameter' : v + ' cm'), 192),
  slice: (d, r) => svg(`${d === 2 ? 'Half' : 'Quarter'} circle with radius ${r} cm`, d === 2 ? `<path d="M50 130A110 110 0 0 1 270 130Z" ${gel}/><circle cx="160" cy="130" r="5" fill="var(--c)"/>` + tx(215, 153, r + ' cm') : `<path d="M95 150V20A130 130 0 0 1 225 150Z" ${gel}/><path d="M95 137h13v13" fill="none" stroke="var(--c)" stroke-width="2"/>` + tx(160, 173, r + ' cm'), 180),
  can: (r, h) => { const s = Math.min(24, 130 / h, 70 / r), Rr = r * s, H = Math.max(h * s, 40), y = 100 - H / 2, e = Rr * .3; return svg(`Cylinder with radius ${r} cm and height ${h} cm`, `<path d="M${160 - Rr} ${y}V${y + H}A${Rr} ${e} 0 0 0 ${160 + Rr} ${y + H}V${y}" ${gel}/><ellipse cx="160" cy="${y}" rx="${Rr}" ry="${e}" fill="#fff" stroke="var(--c)" stroke-width="3"/><path d="M160 ${y}h${Rr}" ${st}/>` + tx(160 + Rr + 8, y + 2, r + ' cm', 'style="text-anchor:start"') + tx(160 + Rr + 8, y + H / 2 + 22, h + ' cm tall', 'style="text-anchor:start"'), 200); },
};
const fig = q => q.fig ? `<div class="fig">${FIG[q.fig[0]](...q.fig.slice(1))}</div>` : '';

/* ---------- little lessons ---------- */
const range = (id, label, min, max, v, step = 1) => `<label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" value="${v}" step="${step}">`;
const PLAY = {
  fractions(el) {
    el.innerHTML = `<div id="pf"></div><p class="say" id="ps"></p>${range('d', 'Cut it into', 2, 12, 4)}${range('n', 'Keep', 0, 12, 3)}`;
    const go = () => { const d = +$('#d').value; $('#n').max = d; const n = +$('#n').value, p = +(n / d * 100).toFixed(1);
      $('#pf').innerHTML = FIG.bar(n, d); $('#ps').innerHTML = `<b>${n} out of ${d} = ${Slay.fr(n, d)} = ${p}%</b><br>${n === 0 ? 'Nothing kept. Generous of you.' : n === d ? 'That’s the whole thing: 100%. Main character.' : p === 50 ? 'Exactly half. Sharing is caring.' : p < 50 ? 'Less than half: a little treat.' : 'More than half: somebody was hungry.'}`; };
    el.oninput = go; go();
  },
  equations(el) {
    const ST = [['2x + 3', '11', 'There’s a +3 hanging around x. Which move gets rid of it fairly?'], ['2x', '8', 'Still level! Now two x’s weigh 8. What is one x?'], ['x', '4', 'x is alone, out and thriving. x = 4. That’s solving an equation.'], ['2x', '11', 'Tipped over! You only changed one side. Whatever you do to one side, do to the other.']];
    let s = 0;
    const go = f => { const [l, r, t] = ST[s];
      el.innerHTML = FIG.scale(l, r, s === 3 ? 9 : 0) + `<p class="say" id="ps">${t}</p><div class="row">${s === 0 ? '<button class="btn" data-s="1">Take 3 off both sides</button><button class="btn alt" data-s="3">Take 3 off the left only</button>' : s === 1 ? '<button class="btn" data-s="2">Halve both sides</button>' : `<button class="btn alt" data-s="0">${s === 3 ? 'Put it back' : 'Do it again'}</button>`}</div>`;
      if (f) { $('button', el).focus(); speak(t); } };
    el.onclick = e => { const b = e.target.closest('[data-s]'); if (b) { s = +b.dataset.s; go(1); } };
    go();
  },
  geometry(el) {
    el.innerHTML = `<div id="pf"></div><p class="say" id="ps"></p>${range('a', 'Left angle', 30, 75, 60)}${range('b', 'Right angle', 30, 75, 45)}`;
    const go = () => { const a = +$('#a').value, b = +$('#b').value, c = 180 - a - b;
      $('#pf').innerHTML = svg(`Triangle with angles ${a}, ${b} and ${c} degrees`, tri3(a, b, c + '°')); $('#ps').innerHTML = `<b>${a}° + ${b}° + ${c}° = 180°</b><br>Pull it about all you like. The three angles always add up to 180.`; };
    el.oninput = go; go();
  },
  pi(el) {
    el.innerHTML = `<div id="pf"></div><p class="say" id="ps"></p>${range('t', 'Roll it', 0, 100, 60)}`;
    const go = () => { const f = $('#t').value / 100, d = 68, far = f * Math.PI, x = 44 + far * d, a = f * 360, [px, py] = P(x, 80, 34, 270 - a);
      $('#pf').innerHTML = svg(`Circle rolled ${far.toFixed(2)} diameters along a line`, `<path d="M44 116H316" stroke="#cbbdb5" stroke-width="3"/><path d="M44 116H${x}" stroke="var(--c)" stroke-width="8" stroke-linecap="round"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${44 + i * d} 122v9" stroke="var(--ink)" stroke-width="2"/>` + tx(44 + i * d, 150, i)).join('')}<circle cx="${x}" cy="80" r="34" ${gel}/><path d="M${x} 80L${px} ${py}" ${st}/><circle cx="${px}" cy="${py}" r="6" fill="var(--c)"/>`, 160);
      $('#ps').innerHTML = `<b>${far.toFixed(2)} widths along</b><br>${f === 1 ? 'One full turn, and it lands just past 3, at 3.14. That number is π. Every circle does this.' : 'Each mark is one circle-width. Roll it a full turn to see how far around it is.'}`; };
    el.oninput = go; go();
  },
};

/* ---------- pages ---------- */
const best = (t, l) => S.best[t + '-' + l];
const home = () => {
  app.innerHTML = `<section class="hero"><h1 tabindex="-1">Maths, but make it gay</h1><p>Short lessons, endless practice, and explanations that sound like your funniest friend. Pick a tube.</p>
<div class="shelfbg"><div class="shelf">${Object.keys(T).map(k => { const n = Object.keys(L).filter(l => best(k, l) != null).length; return `<a href="#${k}" data-t="${k}">${tube(k)}<div class="lab">${T[k].n}<small>${n ? n + ' of 3 levels done' : T[k].sub}</small></div></a>`; }).join('')}</div></div></section>
<section class="band"><div class="in"><h2>Three levels, start on any of them</h2><div class="levels">
${[['bare', '#f6dcd6', 'x + 4 = 9'], ['glazed', '#dd8fa2', '3x + 2 = 14'], ['glam', '#7e1338;color:#fff', '5x + 1 = 2x + 10']].map(([l, c, e]) => `<div><div class="blob" style="background:${c}">${e}</div><h3>${L[l][0]}</h3><p>${L[l][1]}</p></div>`).join('')}</div></div></section>
<section class="band berry"><div class="in"><h2>Maths words, translated</h2><dl class="lingo">
${[['x', 'A number we haven’t met yet. Mysterious, but always a number.'], ['Equals sign', 'Both sides are worth the same. It’s a promise, not a “here comes the answer”.'], ['Numerator and denominator', 'The top and the bottom of a fraction. The bottom says how many pieces, the top says how many you’ve got.'], ['Squared', 'A number times itself. 5² is 5 × 5, not 5 × 2.'], ['Perimeter and area', 'The feather trim around the edge, and the fabric in the middle.'], ['Radius and diameter', 'Middle to edge, and all the way across. Diameter is always double.'], ['π', 'How many times a circle’s width fits around it. About 3.14, forever.'], ['Square root', 'Undoes squaring. √49 asks “who times themselves is 49?” It’s 7.']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></section>
<footer class="band"><div class="in"><p>Much of this slang comes from Black and Latino ballroom culture, drag and Black women. They said it first, and they said it best.</p><p>Your progress is saved in this browser only.</p></div></footer>`;
};
const topic = t => {
  app.innerHTML = `<section class="band topic" data-t="${t}"><div class="in two"><div class="side"><div><h1 tabindex="-1">${T[t].n}</h1><p style="margin-top:14px">${T[t].intro}</p></div><div style="margin-top:20px">${tube(t)}</div></div><div class="play" id="play"></div></div></section>
<section class="band" data-t="${t}"><div class="in"><h2>Now you try</h2><div class="pick">${Object.keys(L).map((l, i) => { const b = best(t, l), on = S.round && S.round.t === t && S.round.l === l && !S.round.end; return `<a href="#${t}-${l}"><b>${L[l][0]}</b><span>${L[l][1]}</span><span>${EX[t][i]}</span><span>${on ? 'Carry on, question ' + (S.round.i + 1) : b != null ? `Best: ${b} of 5` : 'Start 5 questions'}</span></a>`; }).join('')}</div></div></section>`;
  PLAY[t]($('#play'));
};
const fresh = (t, l) => { S.round = { t, l, qs: Slay.round(t, l), i: 0, res: [], tries: [], tea: 0, done: 0, draft: '', msg: null, end: 0 }; save(); };
const practice = focus => {
  const r = S.round, q = r.qs[r.i], dis = r.done ? 'disabled' : '';
  if (r.end) return finish();
  const all = r.tea >= q.steps.length;
  app.innerHTML = `<section class="band prac" data-t="${r.t}"><div class="in">
<div class="bar"><a href="#${r.t}">${T[r.t].n}, ${L[r.l][0].toLowerCase()}</a><div class="dots" role="img" aria-label="Question ${r.i + 1} of ${r.qs.length}">${r.qs.map((_, i) => `<i class="${r.res[i] != null ? (r.res[i] ? 'yes' : 'help') : i === r.i ? 'now' : ''}"></i>`).join('')}</div></div>
<h1 class="ask" tabindex="-1">${q.ask}</h1>${q.sum ? `<p class="sum">${q.sum}</p>` : ''}${fig(q)}
${q.opts ? `<div class="opts">${q.opts.map((o, i) => { const ok = r.done && Slay.right(q, o.v), no = r.tries.includes(o.v) && !Slay.right(q, o.v); return `<button data-o="${i}" class="${ok ? 'ok' : no ? 'no' : ''}" ${r.done || no ? 'disabled' : ''}>${o.h}</button>`; }).join('')}</div>`
    : `<form class="ans"><div class="box">${q.pre || ''}<input id="answer" aria-label="Your answer${q.unit ? ' in ' + q.unit : ''}" inputmode="decimal" autocomplete="off" placeholder="Your answer" ${dis}>${q.unit || ''}</div>${r.done ? '' : '<button class="btn">Check</button>'}</form>`}
${r.msg ? `<div class="msg ${r.msg.win ? 'win' : ''}"><b>${r.msg.h}</b>${r.msg.t}</div>` : ''}
${r.done ? `<div class="next"><button class="btn" id="next">${r.i + 1 < r.qs.length ? 'Next question' : 'See how you did'}</button></div>` : ''}
<div class="tea">${r.tea ? `<h2 style="font-size:26px">The tea</h2><ol>${q.steps.slice(0, r.tea).map(([m, t]) => `<li><b>${m}</b>${t}</li>`).join('')}</ol>` : ''}
${all ? '' : `<button class="btn alt" id="tea" style="margin-top:14px">${r.tea ? 'And then?' : r.done ? 'Show me why' : 'Spill the tea (get a hint)'}</button>`}</div></div></section>`;
  const inp = $('#answer'); if (inp) { inp.value = r.draft; inp.oninput = () => { r.draft = inp.value; save(); }; }
  const f = focus && $(focus); if (f) f.focus({ preventScroll: focus === 'h1' });
};
const check = v => {
  const r = S.round, q = r.qs[r.i];
  if (Number.isNaN(v)) { r.msg = { h: 'Numbers only, gorgeous.', t: 'Type something like 12, 4.5 or 3/4.' }; speak(r.msg.h); return practice('#answer'); }
  if (Slay.right(q, v)) {
    const [w, t] = Slay.pick(YAY), own = !r.tries.length && !r.tea;
    r.done = 1; r.res[r.i] = own ? 1 : 0; r.msg = { win: 1, h: w, t: own ? t : 'You got there, and getting there counts.' };
    save(); practice('#next'); yass(w, r.t); speak(`Correct. ${r.msg.t}`); return;
  }
  r.tries.push(v);
  const o = Slay.oops(q, v), last = r.tries.length > 1;
  if (last) { r.done = 1; r.res[r.i] = 0; r.tea = q.steps.length;
    const a = q.opts ? q.opts.find(k => Slay.right(q, k.v)).h : (q.pre || '') + q.ans + (q.unit ? (/^[%°π]/.test(q.unit) ? '' : ' ') + q.unit : '');
    r.msg = { h: `The answer is ${a}`, t: `${o ? o + ' ' : ''}No shame, that’s how it sticks. The full story is just below.` };
  } else { if (!o) r.tea = Math.max(r.tea, 1); r.msg = { h: Slay.pick(NOPE), t: o || 'Here’s the first step to get you going. You have one more try.' }; }
  save(); practice(last ? '#next' : q.opts ? '.opts button:enabled' : '#answer'); speak(plain(r.msg.h + ' ' + r.msg.t));
};
const finish = () => {
  const r = S.round, n = r.res.filter(Boolean).length, k = r.t + '-' + r.l, ls = Object.keys(L), up = ls[ls.indexOf(r.l) + 1];
  const [h, p] = n === 5 ? ['Five for five. MOTHER.', 'Perfect round, no help. Somebody alert the mathematicians.'] : n >= 3 ? ['You ate that', 'Strong round. The ones you needed a hand with are the ones you just learned.'] : ['Rehearsal complete', 'Every legend has one. Read the tea, run it again, and watch what happens.'];
  app.innerHTML = `<section class="band prac end" data-t="${r.t}"><div class="in">${tube(r.t)}<h1 tabindex="-1">${h}</h1><p><b>${n} of 5 on your own.</b> ${p}</p><div class="row">
${up && n >= 3 ? `<a class="btn" href="#${r.t}-${up}">Go up to ${L[up][0].toLowerCase()}</a><button class="btn alt" id="again">Five more like these</button>` : '<button class="btn" id="again">Five more like these</button>'}<a class="btn alt" href="#${r.t}">Back to ${T[r.t].n.toLowerCase()}</a></div></div></section>`;
  $('h1').focus();
};
let yt;
const yass = (w, t) => { const y = $('#yass'); y.dataset.t = t; clearTimeout(yt);
  y.innerHTML = [...Array(16)].map(() => { const s = 14 + Math.random() * 26; return `<i style="left:${Math.random() * 100}%;width:${s}px;height:${s * 1.25}px;animation-delay:${Math.random() * .4}s"></i>`; }).join('') + `<strong>${w}</strong>`;
  yt = setTimeout(() => y.innerHTML = '', 2000); };

app.addEventListener('submit', e => { e.preventDefault(); if (!S.round.done) check(Slay.parse($('#answer').value)); });
app.addEventListener('click', e => {
  const b = e.target.closest('button'), r = S.round; if (!b) return;
  if (b.dataset.o) check(r.qs[r.i].opts[b.dataset.o].v);
  else if (b.id === 'tea') { r.tea = r.done ? r.qs[r.i].steps.length : r.tea + 1; save(); practice('#tea'); speak(plain(r.qs[r.i].steps.slice(r.done ? 0 : r.tea - 1, r.tea).flat().join('. '))); }
  else if (b.id === 'next') {
    $('#yass').innerHTML = '';
    if (r.i + 1 < r.qs.length) Object.assign(r, { i: r.i + 1, tries: [], tea: 0, done: 0, draft: '', msg: null });
    else { r.end = 1; const k = r.t + '-' + r.l; S.best[k] = Math.max(S.best[k] || 0, r.res.filter(Boolean).length); }
    save(); practice('h1'); scrollTo(0, 0);
  } else if (b.id === 'again') { fresh(r.t, r.l); practice('h1'); scrollTo(0, 0); }
});
const route = first => {
  const [t, l] = location.hash.slice(1).split('-'); $('#yass').innerHTML = '';
  if (T[t] && L[l]) { const r = S.round; if (!r || r.t !== t || r.l !== l || r.end) fresh(t, l); practice(); }
  else if (T[t]) topic(t); else home();
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + t ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  if (first !== true) { scrollTo(0, 0); $('h1')?.focus({ preventScroll: true }); }
};
addEventListener('hashchange', route); route(true);
}
