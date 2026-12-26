// Question generators for Slaygebra. Each returns plain JSON, so a round can be saved and resumed:
// { ask, sum, fig:[kind,...args], ans, opts:[{h,v}], pre, unit, tol, steps:[[maths, talk]], oops:[[wrongAnswer, hint]] }
const Slay = (() => {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[R(0, a.length - 1)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const rd = n => +n.toFixed(2);
  const x = '<i>x</i>', y = '<i>y</i>';
  const fr = (n, d) => `<span class="fr" role="img" aria-label="${n} over ${d}"><b>${n}</b><b>${d}</b></span>`;
  const F = (n, d) => ({ h: fr(n, d), v: n / d });
  const same = (a, b) => Math.abs(a - b) < 1e-9;
  // The right answer first, then up to three wrong ones with different values.
  const choose = (...o) => {
    const out = [];
    for (const c of o) if (out.length < 4 && c.v > 0 && !out.some(k => same(k.v, c.v))) out.push(c);
    return shuffle(out);
  };
  const words = (right, ...wrong) => shuffle([{ h: right, v: 1 }, ...wrong.map((h, i) => ({ h, v: i + 2 }))]);
  const PI = Math.PI;
  // Accepts an answer worked out with 3.14 as well as with the full pi.
  const piTol = k => Math.abs(k * (PI - 3.14)) + 0.06;

  // Each step is one plain line of maths, then one line of talk that says why.
  const fractions = {
    easy: [
      () => { const d = R(3, 8), n = R(1, d - 1);
        return { ask: 'What fraction of the bar is coloured?', fig: ['bar', n, d], ans: n / d,
          opts: choose(F(n, d), F(d - n, d), F(n, d + 1), F(n + 1, d + 2), F(1, d + 3)),
          steps: [[`${d} pieces in total`, `Count every piece. That's your bottom.`], [`${n} coloured in`, `Count the coloured ones. That's your top.`], [fr(n, d), `Top over bottom. ${n} out of ${d}. It's not that deep.`]],
          oops: [[(d - n) / d, `You counted the empty ones. Clock the coloured ones.`]] }; },
      () => { const [a, b] = shuffle([2, 3, 4, 5, 6, 8, 10]).slice(0, 2), m = Math.min(a, b), M = Math.max(a, b);
        return { ask: 'Which one is bigger?', ans: 1 / m, opts: [F(1, a), F(1, b)],
          steps: [[`One cake: ${m} people or ${M} people`, `The bottom is how many people you're sharing with.`], [`${fr(1, m)} is bigger than ${fr(1, M)}`, `Small group chat, big slice. Bigger bottom, smaller piece.`]],
          oops: [[1 / M, `Plot twist: a bigger bottom means more people sharing, so you get less.`]] }; },
      () => { const [p, k] = pick([[50, 2], [25, 4], [10, 10]]), a = R(2, 12), N = a * k;
        return { ask: `What is ${p}% of ${N}?`, fig: ['bar', 1, k], ans: a,
          steps: [[`${p}% = ${fr(1, k)}`, `Percent means out of 100. ${p}% is ${fr(1, k)} in drag.`], [`${N} ÷ ${k} = ${a}`, `Split ${N} into ${k}. Keep one. Done.`]],
          oops: [[N - a, `That's what's left over. We want the ${p}% herself.`]] }; },
    ],
    medium: [
      () => { const p = pick([5, 15, 20, 30, 40, 60, 70]), N = R(2, 12) * 20, t = N / 10;
        return { ask: `What is ${p}% of ${N}?`, ans: rd(N * p / 100),
          steps: [[`10% of ${N} = ${t}`, `Always find 10% first: divide by 10. She does all the work.`], [`${p}% = ${p / 10} × 10%`, `How many 10%s do you need? ${p / 10}.`], [`${p / 10} × ${t} = ${rd(N * p / 100)}`, `Multiply. And that's that.`]],
          oops: [[t, `That's 10%. You ate the first half, now turn it into ${p}%.`], [N - N * p / 100, `That's what's left after ${p}% goes. We want the ${p}%.`]] }; },
      () => { const d = R(5, 12), a = R(1, d - 3), b = R(1, d - a - 1), s = a + b, g = gcd(s, d);
        return { ask: 'Add them up.', sum: `${fr(a, d)} + ${fr(b, d)}`, ans: s / d,
          opts: choose(F(s / g, d / g), F(s, 2 * d), F(s + 1, d), F(Math.abs(a - b) || s + 2, d), F(1, d)),
          steps: [[`Both bottoms are ${d}`, `The bottoms match, so there's no drama.`], [`${a} + ${b} = ${s}`, `Add the tops. Leave the bottom alone, she's unbothered.`],
            [g > 1 ? `${fr(s, d)} = ${fr(s / g, d / g)}` : fr(s, d), g > 1 ? `Divide both by ${g} to simplify. Same girl, less makeup.` : `Can't get simpler. Natural beauty.`]],
          oops: [[s / (2 * d), `You added the bottoms too. They stay put, only the tops add up.`]] }; },
      () => { const d = R(3, 8), n = R(2, d - 1), a = R(2, 9), N = d * a;
        return { ask: `What is ${fr(n, d)} of ${N}?`, fig: ['bar', n, d], ans: n * a,
          steps: [[`${N} ÷ ${d} = ${a}`, `Divide by the bottom. That's one piece.`], [`${n} × ${a} = ${n * a}`, `Times by the top. That's ${n} pieces. Everyone had a job.`]],
          oops: [[a, `That's only one piece. You need ${n}.`]] }; },
      () => { const d = pick([4, 5, 10, 20]), n = R(1, d - 1), k = 100 / d;
        return { ask: `Turn ${fr(n, d)} into a percentage.`, ans: n * k, unit: '%',
          steps: [[`100 ÷ ${d} = ${k}`, `Percent needs a bottom of 100. ${d} goes in ${k} times.`], [`${n} × ${k} = ${n * k}%`, `Do the same to the top. We support equality here.`]],
          oops: [[k, `That's ${fr(1, d)}. Times it by ${n}.`]] }; },
    ],
    hard: [
      () => { const [b, d] = pick([[2, 3], [3, 4], [2, 5], [4, 5], [3, 5], [4, 6], [6, 8], [3, 8]]), a = R(1, b - 1), c = R(1, d - 1);
        const L = b * d / gcd(b, d), A = a * L / b, C = c * L / d, s = A + C, g = gcd(s, L);
        return { ask: 'Add them up.', sum: `${fr(a, b)} + ${fr(c, d)}`, ans: s / L,
          opts: choose(F(s / g, L / g), F(a + c, b + d), F(a + c, L), F(s + 1, L), F(s + 2, L), F(a * c, b * d)),
          steps: [[`${b} and ${d} both go into ${L}`, `Two different bottoms? Not compatible. Find a number they both go into.`], [`${fr(a, b)} = ${fr(A, L)} and ${fr(c, d)} = ${fr(C, L)}`, `Times top and bottom by the same number. New look, same worth.`],
            [`${A} + ${C} = ${s}, so ${fr(s, L)}`, `Now they match. Add the tops.`], ...(g > 1 ? [[`${fr(s, L)} = ${fr(s / g, L / g)}`, `Divide both by ${g}. Less is more.`]] : [])],
          oops: [[(a + c) / (b + d), `Adding straight across never works. Straight never does. Make the bottoms match first.`]] }; },
      () => { const p = pick([10, 20, 25, 30, 40]), P = R(2, 12) * 20, off = P * p / 100;
        return { ask: `A £${P} jacket is ${p}% off. What do you pay?`, pre: '£', ans: P - off,
          steps: [[`${p}% of ${P} = ${off}`, `First, the discount.`], [`${P} − ${off} = ${P - off}`, `Take it off the price. Now it's giving bargain.`]],
          oops: [[off, `That's what you save. What are you paying?`]] }; },
      () => { const p = pick([10, 20, 25, 50]), O = R(2, 12) * 20, S = O * (100 - p) / 100;
        return { ask: `After ${p}% off, a wig is £${S}. What was it before?`, pre: '£', ans: O,
          steps: [[`100% − ${p}% = ${100 - p}%`, `£${S} is ${100 - p}% of the old price.`], [`${S} ÷ ${100 - p} = ${rd(S / (100 - p))}`, `Divide to get 1%.`], [`${rd(S / (100 - p))} × 100 = ${O}`, `Times 100 for the full price. Wig: snatched.`]],
          oops: [[rd(S * (100 + p) / 100), `Close, but the ${p}% came off the old price, not the sale price.`]] }; },
      () => { const b = R(3, 7), d = R(3, 7), a = R(1, b - 1), c = R(1, d - 1), g = gcd(a * c, b * d);
        return { ask: 'Multiply them.', sum: `${fr(a, b)} × ${fr(c, d)}`, ans: a * c / (b * d),
          opts: choose(F(a * c / g, b * d / g), F(a + c, b + d), F(a * d, b * c), F(a * c + 1, b * d), F(a * c, b + d), F(a * c + 2, b * d)),
          steps: [[`${a} × ${c} = ${a * c}`, `Top times top.`], [`${b} × ${d} = ${b * d}`, `Bottom times bottom. No matching needed, everyone stays in their lane.`],
            [g > 1 ? `${fr(a * c, b * d)} = ${fr(a * c / g, b * d / g)}` : fr(a * c, b * d), g > 1 ? `Divide both by ${g} to simplify.` : `Already simple. Love that for her.`]],
          oops: [[(a + c) / (b + d), `You added. This one is times: top times top, bottom times bottom.`]] }; },
    ],
  };

  const eq = (l, r) => ({ sum: `${l} = ${r}`, fig: ['scale', l.replace(/<\/?i>/g, ''), String(r)] });
  const findx = `Find ${x}.`;
  const equations = {
    easy: [
      () => { const v = R(2, 15), a = R(2, 12), b = v + a;
        return { ask: findx, ...eq(`${x} + ${a}`, b), ans: v,
          steps: [[`${x} + ${a} = ${b}`, `${x} is a number in disguise. +${a} is the clingy ex. Get ${x} alone.`], [`${b} − ${a} = ${v}`, `Opposite of plus is minus. Do it to both sides, or it's not fair.`], [`${x} = ${v}`, `${x} is out. ${v} + ${a} = ${b}, so it checks.`]],
          oops: [[b + a, `You added. The opposite of plus is minus.`]] }; },
      () => { const b = R(2, 12), a = R(2, 12), v = a + b;
        return { ask: findx, ...eq(`${x} − ${a}`, b), ans: v,
          steps: [[`${x} − ${a} = ${b}`, `Somebody took ${a} from ${x}. We're getting it back.`], [`${b} + ${a} = ${v}`, `Opposite of minus is plus. Both sides, always.`], [`${x} = ${v}`, `Fully restored. ${v} − ${a} = ${b}.`]],
          oops: [[Math.abs(b - a), `You took ${a} away again. Leave ${x} something. Add it back.`]] }; },
      () => { const v = R(2, 10), a = R(2, 9), b = a * v;
        return { ask: findx, ...eq(`${a}${x}`, b), ans: v,
          steps: [[`${a}${x} means ${a} × ${x}`, `Number next to a letter means times. They're together, they just don't label it.`], [`${b} ÷ ${a} = ${v}`, `Opposite of times is divide.`], [`${x} = ${v}`, `${a} × ${v} = ${b}. Clocked it.`]],
          oops: [[b - a, `You took ${a} away. But ${a}${x} is ${a} times ${x}, so divide.`]] }; },
      () => { const b = R(2, 10), a = R(2, 6), v = a * b;
        return { ask: findx, sum: `${fr(x, a)} = ${b}`.replace(/aria-label="[^"]*"/, `aria-label="x over ${a}"`), fig: ['scale', `x ÷ ${a}`, String(b)], ans: v,
          steps: [[`${x} ÷ ${a} = ${b}`, `${x} got split ${a} ways, and each part is ${b}.`], [`${b} × ${a} = ${v}`, `Opposite of divide is times. Put her back together.`], [`${x} = ${v}`, `${v} ÷ ${a} = ${b}. She's whole.`]],
          oops: [[rd(b / a), `You divided again. To undo a divide, times.`]] }; },
    ],
    medium: [
      () => { const v = R(2, 10), a = R(2, 7), b = R(1, 12), c = a * v + b;
        return { ask: findx, ...eq(`${a}${x} + ${b}`, c), ans: v,
          steps: [[`${c} − ${b} = ${a * v}`, `Two things to lose. +${b} goes first. Lashes off before the wig.`], [`${a}${x} = ${a * v}`, `Now it's just ${a} times ${x}.`], [`${a * v} ÷ ${a} = ${v}`, `Divide by ${a}. ${x} = ${v}.`]],
          oops: [[a * v, `So close. That's ${a}${x}. Divide by ${a}.`], [rd((c + b) / a), `Take the ${b} away, don't add it.`]] }; },
      () => { const v = R(3, 10), a = R(2, 7), b = R(1, a * v - 1 > 12 ? 12 : a * v - 1), c = a * v - b;
        return { ask: findx, ...eq(`${a}${x} − ${b}`, c), ans: v,
          steps: [[`${c} + ${b} = ${a * v}`, `Undo the −${b} first: add it to both sides.`], [`${a}${x} = ${a * v}`, `Halfway through the transformation.`], [`${a * v} ÷ ${a} = ${v}`, `Divide by ${a}. ${x} = ${v}. The reveal.`]],
          oops: [[a * v, `So close. That's ${a}${x}. Divide by ${a}.`], [rd((c - b) / a), `Add the ${b} back, don't take it off again.`]] }; },
      () => { const v = R(1, 9), a = R(2, 6), b = R(1, 8), c = a * (v + b);
        return { ask: findx, ...eq(`${a}(${x} + ${b})`, c), ans: v,
          steps: [[`${a} × (${x} + ${b}) = ${c}`, `The brackets are the VIP. ${a} is the bouncer.`], [`${c} ÷ ${a} = ${v + b}`, `Get past the bouncer first: divide by ${a}.`], [`${v + b} − ${b} = ${v}`, `Then lose the ${b}. ${x} = ${v}. We're in.`]],
          oops: [[v + b, `That's the whole bracket. Now take off the ${b}.`], [rd((c - b) / a), `Divide by ${a} first, then take away ${b}. Order matters.`]] }; },
    ],
    hard: [
      () => { const v = R(2, 9), c = R(2, 5), k = R(2, 5), a = c + k, b = R(1, 10), d = k * v + b, l = `${a}${x} + ${b}`, r = `${c}${x} + ${d}`;
        return { ask: findx, sum: `${l} = ${r}`, fig: ['scale', `${a}x + ${b}`, `${c}x + ${d}`], ans: v,
          steps: [[`${a}${x} − ${c}${x} = ${k}${x}`, `${x} is on both sides. Playing both teams, valid, but pick one for now. Take ${c}${x} off each.`], [`${k}${x} + ${b} = ${d}`, `Now she's all on the left.`], [`${d} − ${b} = ${k * v}`, `Lose the ${b}.`], [`${k * v} ÷ ${k} = ${v}`, `Divide by ${k}. ${x} = ${v}, and both sides make ${a * v + b}.`]],
          oops: [[k * v, `That's ${k}${x}. Divide by ${k}.`], [rd((d - b) / (a + c)), `Take ${c}${x} away from ${a}${x}, don't add it.`]] }; },
      () => { const v = R(3, 12), b = R(1, 20), n = v * v + b;
        return { ask: `Find the positive value of ${x}.`, ...eq(`${x}² + ${b}`, n), ans: v,
          steps: [[`${x}² = ${n} − ${b} = ${v * v}`, `Lose the ${b} first.`], [`${v} × ${v} = ${v * v}`, `${x}² is ${x} times herself. Who, times herself, is ${v * v}?`], [`${x} = ${v}`, `That's a square root. −${v} works too, but we only want positivity here.`]],
          oops: [[v * v, `That's ${x}². Which number times itself makes ${v * v}?`], [v * v / 2, `Squared isn't doubled. It's times itself.`]] }; },
      () => { const v = R(5, 15), w = R(1, v - 1), S = v + w, D = v - w;
        return { ask: `Both are true. Find ${x}.`, sum: `${x} + ${y} = ${S}<br>${x} − ${y} = ${D}`, ans: v,
          steps: [[`Add the two lines together`, `+${y} and −${y} cancel each other. We love a cancellation that works.`], [`2${x} = ${S} + ${D} = ${2 * v}`, `Only ${x} is left.`], [`${2 * v} ÷ 2 = ${v}`, `${x} = ${v}, and ${y} = ${w}. ${v} − ${w} = ${D}, so it checks.`]],
          oops: [[2 * v, `That's 2${x}. Halve it.`], [w, `That's ${y}. Right couple, wrong one.`]] }; },
      () => { const p = R(1, 6), q = R(p + 1, 9), s = p + q, m = p * q;
        return { ask: `There are two answers. Give the bigger one.`, sum: `${x}² − ${s}${x} + ${m} = 0`, ans: q,
          steps: [[`Times to ${m}, add to ${s}`, `Matchmaking. Find two numbers that do both.`], [`${p} × ${q} = ${m} and ${p} + ${q} = ${s}`, `It's a match.`], [`(${x} − ${p})(${x} − ${q}) = 0`, `Two things times to zero? One of them is zero.`], [`${x} = ${p} or ${x} = ${q}`, `Both valid. The bigger one is ${q}.`]],
          oops: [[p, `That's a real answer, just the smaller one.`]] }; },
    ],
  };

  const geometry = {
    easy: [
      () => { const w = R(4, 12), h = R(2, w - 1);
        return { ask: 'What is the area?', fig: ['rect', w, h], unit: 'cm²', ans: w * h,
          steps: [[`Area is the inside`, `Full coverage. How much would fill the whole shape?`], [`${w} × ${h} = ${w * h} cm²`, `Width times height. That's the coverage.`]],
          oops: [[2 * (w + h), `That's the outline. For the inside, times.`], [w + h, `Don't add, times. We want the inside.`]] }; },
      () => { const w = R(4, 12), h = R(2, w - 1);
        return { ask: 'What is the perimeter?', fig: ['rect', w, h], unit: 'cm', ans: 2 * (w + h),
          steps: [[`Perimeter is the outline`, `Like lip liner: all the way round the edge.`], [`${w} + ${h} + ${w} + ${h} = ${2 * (w + h)} cm`, `Four sides, add all four. Opposite sides match.`]],
          oops: [[w * h, `That's the inside. The outline is the sides added up.`], [w + h, `That's two sides. There are four.`]] }; },
      () => { const a = R(5, 31) * 5;
        return { ask: 'What is the missing angle?', fig: ['line', a], unit: '°', ans: 180 - a,
          steps: [[`A straight line is 180°`, `The only straight thing in this app.`], [`180 − ${a} = ${180 - a}°`, `Take off the one you know. The other gets the rest.`]],
          oops: [[360 - a, `360° is the full spin. A straight line is half: 180°.`]] }; },
      () => { const a = R(6, 16) * 5, b = R(6, 16) * 5, c = 180 - a - b;
        return { ask: 'What is the missing angle?', fig: ['tri3', a, b], unit: '°', ans: c,
          steps: [[`A triangle is always 180°`, `A throuple that shares 180. Every time.`], [`${a} + ${b} = ${a + b}°`, `See what the first two took.`], [`180 − ${a + b} = ${c}°`, `The third gets what's left.`]],
          oops: [[a + b, `That's the two you know. Take it away from 180.`], [360 - a - b, `Triangles share 180°, not 360°.`]] }; },
    ],
    medium: [
      () => { const b = R(2, 7) * 2, h = R(3, 10);
        return { ask: 'What is the area?', fig: ['trih', b, h], unit: 'cm²', ans: b * h / 2,
          steps: [[`${b} × ${h} = ${b * h}`, `Pretend it's a rectangle. Base times height.`], [`${b * h} ÷ 2 = ${b * h / 2} cm²`, `A triangle is half of that. She's petite.`]],
          oops: [[b * h, `That's the full rectangle. Halve it.`]] }; },
      () => { const a = R(6, 16) * 5;
        return { ask: 'What is the missing angle?', fig: ['cross', a], unit: '°', ans: a,
          steps: [[`Opposite angles match`, `Two lines cross, and the angles facing each other are twins.`], [`? = ${a}°`, `Copy it across. No maths, just vibes.`]],
          oops: [[180 - a, `That's the one next to it. The one facing ${a}° is her twin.`]] }; },
      () => { const a = R(3, 9), b = R(2, 6), c = R(2, 6);
        return { ask: 'What is the volume?', fig: ['box', a, b, c], unit: 'cm³', ans: a * b * c,
          steps: [[`Volume is what fits inside`, `How much can you pack for one weekend?`], [`${a} × ${c} = ${a * c}`, `Length times depth. That's the bottom layer.`], [`${a * c} × ${b} = ${a * b * c} cm³`, `Times the height. Zip it up.`]],
          oops: [[a + b + c, `Don't add. Times all three.`], [a * b, `That's only the front. Times by the depth, ${c}.`]] }; },
      () => { const a = R(12, 22) * 5, b = R(12, 20) * 5, c = R(8, 16) * 5;
        return { ask: `A four-sided shape has angles of ${a}°, ${b}° and ${c}°. What's the fourth?`, unit: '°', ans: 360 - a - b - c,
          steps: [[`Four sides share 360°`, `It's two triangles in a trench coat: 180 + 180.`], [`${a} + ${b} + ${c} = ${a + b + c}°`, `Add the three you know.`], [`360 − ${a + b + c} = ${360 - a - b - c}°`, `The fourth gets the rest.`]],
          oops: [[a + b + c, `That's the three you know. Take it away from 360.`]] }; },
    ],
    hard: [
      () => { const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20]]);
        return { ask: 'How long is the missing side?', fig: ['right', a, b, null], unit: 'cm', ans: c,
          steps: [[`a² + b² = c²`, `Pythagoras. Square the two short sides, add them, and you get the long one squared.`], [`${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}`, `Squared means times itself.`], [`√${c * c} = ${c} cm`, `Square root to undo it. Legs for days.`]],
          oops: [[a + b, `Square them first, then add.`], [c * c, `That's the side squared. Take the square root.`]] }; },
      () => { const [a, b, c] = pick([[3, 4, 5], [8, 6, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 5, 13]]);
        return { ask: 'How long is the missing side?', fig: ['right', a, null, c], unit: 'cm', ans: b,
          steps: [[`c² − a² = b²`, `You already have the long side, so do Pythagoras in reverse.`], [`${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b}`, `Square both, then take away.`], [`√${b * b} = ${b} cm`, `Square root. There she is.`]],
          oops: [[c - a, `Square them first, then take away.`], [b * b, `That's the side squared. Take the square root.`], [rd(Math.hypot(a, c)), `You added. You have the long side already, so take away.`]] }; },
      () => { const n = R(5, 10), nm = { 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon' }[n];
        return { ask: `What do the inside angles of ${n === 8 ? 'an' : 'a'} ${nm} add up to?`, fig: ['poly', n], unit: '°', ans: (n - 2) * 180,
          steps: [[`${n} − 2 = ${n - 2} triangles`, `Draw lines from one corner. Every shape is just triangles underneath.`], [`${n - 2} × 180 = ${(n - 2) * 180}°`, `Each triangle brings 180.`]],
          oops: [[n * 180, `So close. It's two fewer triangles than sides.`], [360, `That's the outside angles. Inside depends on the number of sides.`]] }; },
      () => { const w = R(3, 6), h = R(2, w - 1), k = R(2, 4);
        return { ask: 'Same shape, different size. What is the missing side?', fig: ['sim', w, h, k], unit: 'cm', ans: h * k,
          steps: [[`${w * k} ÷ ${w} = ${k}`, `Compare the widths. The big one is ${k} times bigger.`], [`${h} × ${k} = ${h * k} cm`, `Every side grows the same. Same body, more of her.`]],
          oops: [[h + w * k - w, `Shapes grow by times, not plus. How many times wider is it?`]] }; },
    ],
  };

  const pi = {
    easy: [
      () => { const r = R(2, 15);
        return { ask: `What is the diameter?`, fig: ['circ', 'r', r], unit: 'cm', ans: 2 * r,
          steps: [[`Diameter = 2 × radius`, `Radius goes to the middle. Diameter goes all the way.`], [`2 × ${r} = ${2 * r} cm`, `Double it. Done.`]],
          oops: [[r / 2, `Other way. The diameter is the longer one.`]] }; },
      () => { const r = R(2, 15);
        return { ask: `What is the radius?`, fig: ['circ', 'd', 2 * r], unit: 'cm', ans: r,
          steps: [[`Radius = diameter ÷ 2`, `Radius only goes halfway. She has boundaries.`], [`${2 * r} ÷ 2 = ${r} cm`, `Halve it. Done.`]],
          oops: [[4 * r, `Other way. The radius is the shorter one.`]] }; },
      () => ({ ask: 'What does π tell you?', fig: ['circ', 'd', 'd'], ans: 1,
          opts: words('How many times the width fits around the circle', 'How big the radius is', 'How many degrees are in a circle', 'The area of every circle'),
          steps: [[`Around ÷ across = π`, `Measure around any circle, divide by how wide it is. Same number every time.`], [`π ≈ 3.14`, `Tiny circle, huge circle, doesn't matter. She never switches up.`]], oops: [] }),
      () => ({ ask: 'Which one is closest to π?', ans: 3.14, opts: shuffle([3.14, 3.41, 4.13, 2.14].map(v => ({ h: String(v), v }))),
          steps: [[`π = 3.14159…`, `The digits never end and never settle down. Relatable.`], [`π ≈ 3.14`, `3.14 is all you need day to day.`]], oops: [[3.41, `Right digits, wrong order.`]] }),
      () => { const d = R(2, 9) * 10;
        return { ask: `A disco ball is ${d} cm across. Roughly how far is it around?`, fig: ['circ', 'd', d], ans: d * 3, opts: shuffle([d * 3, d, d * 2, d * 10].map(v => ({ h: `About ${v} cm`, v }))),
          steps: [[`Around is about 3 × across`, `π is 3 and a bit, so around is 3 and a bit widths.`], [`3 × ${d} = ${3 * d} cm`, `Rough maths. Still correct.`]],
          oops: [[2 * d, `2 widths is there and back. Going around is longer: about 3.`]] }; },
    ],
    medium: [
      () => { const d = R(3, 20);
        return { ask: `What is the circumference? Keep the π.`, fig: ['circ', 'd', d], unit: 'π cm', ans: d,
          steps: [[`Circumference = π × diameter`, `Circumference is just the long word for all the way around.`], [`π × ${d} = ${d}π cm`, `Leave π as she is. Type ${d}, the π is already there.`]],
          oops: [[d / 2, `That's the radius. Use the full width.`], [rd(d * PI), `Your maths is right, but we're keeping the π. How many πs?`], [rd(d * 3.14), `Your maths is right, but we're keeping the π. How many πs?`]] }; },
      () => { const r = R(3, 12);
        return { ask: `What is the area? Keep the π.`, fig: ['circ', 'r', r], unit: 'π cm²', ans: r * r,
          steps: [[`Area = π × r²`, `Area is the inside. Radius times itself, then π.`], [`${r} × ${r} = ${r * r}`, `Square the radius.`], [`${r * r}π cm²`, `Add the π like an accessory.`]],
          oops: [[2 * r, `That's for going around. For the inside, do ${r} × ${r}.`]] }; },
      () => { const d = R(2, 20);
        return { ask: `What is the circumference? Use 3.14 for π.`, fig: ['circ', 'd', d], unit: 'cm', ans: rd(d * 3.14), tol: piTol(d),
          steps: [[`Circumference = π × diameter`, `Around is 3 and a bit widths.`], [`3.14 × ${d} = ${rd(3.14 * d)} cm`, `Do 3 × ${d} = ${3 * d}, then 0.14 × ${d} = ${rd(.14 * d)}. Add them.`]],
          oops: [[d * 3, `Good estimate. Now do the .14 too.`], [rd(d * 6.28), `You doubled it, but ${d} is already the full width.`]] }; },
      () => { const r = R(2, 10);
        return { ask: `What is the circumference? Keep the π.`, fig: ['circ', 'r', r], unit: 'π cm', ans: 2 * r,
          steps: [[`2 × ${r} = ${2 * r}`, `They gave you the radius. Sneaky. Double it first.`], [`π × ${2 * r} = ${2 * r}π cm`, `Then times π. That's all 2πr ever meant.`]],
          oops: [[r, `That's using the radius. Double it first.`], [r * r, `Squaring is for area. For around, double it.`]] }; },
    ],
    hard: [
      () => { const r = R(2, 10);
        return { ask: `What is the area? Use 3.14 for π.`, fig: ['circ', 'r', r], unit: 'cm²', ans: rd(r * r * 3.14), tol: piTol(r * r),
          steps: [[`Area = π × r²`, `Square first, π second. Skincare before makeup.`], [`${r} × ${r} = ${r * r}`, `Radius times itself.`], [`3.14 × ${r * r} = ${rd(3.14 * r * r)} cm²`, `Times π. Finished look.`]],
          oops: [[rd(6.28 * r), `That's around. For the inside, square the radius.`], [rd((3.14 * r) ** 2), `Only the radius gets squared, not π.`]] }; },
      () => { const [d, nm] = pick([[2, 'half'], [4, 'a quarter']]), r = R(1, 5) * 2;
        return { ask: `This is ${nm} of a circle. What is its area? Keep the π.`, fig: ['slice', d, r], unit: 'π cm²', ans: r * r / d,
          steps: [[`Full circle: ${r} × ${r} = ${r * r}, so ${r * r}π`, `Start with the whole thing.`], [`${r * r} ÷ ${d} = ${r * r / d}`, `We only get ${nm}.`], [`${r * r / d}π cm²`, `Portion control.`]],
          oops: [[r * r, `That's the full circle. This is only ${nm}.`]] }; },
      () => { const r = R(2, 6), h = R(3, 12);
        return { ask: `What is the volume of this can? Keep the π.`, fig: ['can', r, h], unit: 'π cm³', ans: r * r * h,
          steps: [[`${r} × ${r} = ${r * r}, so ${r * r}π`, `Start with the circle at the bottom.`], [`${r * r} × ${h} = ${r * r * h}`, `Stack it ${h} high.`], [`${r * r * h}π cm³`, `That's a full can of hairspray.`]],
          oops: [[r * r, `That's the circle. Times by the height.`], [2 * r * h, `Square the radius, don't double it.`]] }; },
      () => { const r = R(3, 12);
        return { ask: `A circle's area is ${r * r}π cm². What is its radius?`, unit: 'cm', ans: r,
          steps: [[`π × r² = ${r * r}π`, `π on both sides. They cancel. No hard feelings.`], [`r² = ${r * r}`, `Which number times itself is ${r * r}?`], [`√${r * r} = ${r} cm`, `Square root. Found her.`]],
          oops: [[r * r, `That's r². Take the square root.`], [r * r / 2, `Squared isn't doubled. Which number times itself is ${r * r}?`], [2 * r, `That's the diameter. Halve it.`]] }; },
    ],
  };

  const topics = { fractions, equations, geometry, pi };
  const make = (t, l, i) => { const q = topics[t][l][i](); q.oops = q.oops.filter(([v]) => !same(v, q.ans)); return q; };
  // A round of n questions that uses every kind once before repeating one.
  const round = (t, l, n = 5) => {
    if (t === 'finale') return shuffle(Object.keys(topics)).concat(pick(Object.keys(topics))).map(k => round(k, 'hard', 1)[0]);
    const k = topics[t][l].length, out = [], seen = new Set();
    let order = shuffle([...Array(k).keys()]);
    for (let g = 0; out.length < n && g < 200; g++) {
      const q = make(t, l, order[g % k]), key = q.ask + (q.sum || '') + JSON.stringify(q.fig || '');
      if (!seen.has(key)) { seen.add(key); out.push(q); }
    }
    return out;
  };
  const parse = s => {
    s = String(s).trim().replace(/[£$°%π\s]|cm[²³]?$/g, '').replace(/−/g, '-');
    s = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    const f = s.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    if (f) return +f[2] ? f[1] / f[2] : NaN;
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN;
  };
  const right = (q, v) => Math.abs(v - q.ans) <= (q.tol || 1e-6);
  const oops = (q, v) => (q.oops.find(([w]) => Math.abs(w - v) < 0.011) || [])[1];
  return { topics, make, round, parse, right, oops, pick, shuffle, fr };
})();
if (typeof module !== 'undefined') module.exports = Slay;
