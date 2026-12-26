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

  const fractions = {
    bare: [
      () => { const d = R(3, 8), n = R(1, d - 1);
        return { ask: 'What fraction of this bar is glazed?', fig: ['bar', n, d], ans: n / d,
          opts: choose(F(n, d), F(d - n, d), F(n, d + 1), F(n + 1, d + 2), F(1, d + 3)),
          steps: [[`${d} pieces in total`, `Count every piece. That number goes on the bottom: it's the whole friend group.`],
            [`${n} glazed`, `Count the coloured ones. That goes on top: it's who actually showed up to brunch.`],
            [fr(n, d), `Top over bottom: ${n} out of ${d}. That's all a fraction is, babe.`]],
          oops: [[(d - n) / d, `That's the pieces that aren't glazed. Count the coloured ones.`]] }; },
      () => { const [a, b] = shuffle([2, 3, 4, 5, 6, 8, 10]).slice(0, 2), m = Math.min(a, b), M = Math.max(a, b);
        return { ask: 'Which slice of cake is bigger?', ans: 1 / m, opts: [F(1, a), F(1, b)],
          steps: [[`${m} slices or ${M} slices`, `The bottom number says how many people are sharing the cake.`],
            [`${fr(1, m)} is bigger than ${fr(1, M)}`, `Fewer people sharing means more cake each. Small guest list, big slice.`]],
          oops: [[1 / M, `Sneaky one: a bigger bottom number means more people sharing, so each slice shrinks.`]] }; },
      () => { const [p, k, name] = pick([[50, 2, 'half'], [25, 4, 'a quarter'], [10, 10, 'a tenth']]), a = R(2, 12), N = a * k;
        return { ask: `What is ${p}% of ${N}?`, fig: ['bar', 1, k], ans: a,
          steps: [[`${p}% = ${fr(1, k)}`, `Percent means "out of 100". ${p}% is just ${name} wearing a little outfit.`],
            [`${N} ÷ ${k} = ${a}`, `So share ${N} into ${k} equal parts and keep one. Done, gorgeous.`]],
          oops: [[N - a, `That's what's left over. We want the ${p}% part itself.`]] }; },
    ],
    glazed: [
      () => { const p = pick([5, 15, 20, 30, 40, 60, 70]), N = R(2, 12) * 20, t = N / 10;
        return { ask: `What is ${p}% of ${N}?`, ans: rd(N * p / 100),
          steps: [[`10% of ${N} = ${t}`, `Find 10% first by dividing by 10. She's the friend who gets you into every party.`],
            [`${p}% = ${p / 10} × 10%`, `${p}% is ${p / 10} lots of that 10%.`],
            [`${p / 10} × ${t} = ${rd(N * p / 100)}`, `Multiply and strut away.`]],
          oops: [[t, `That's 10%. Lovely start! Now scale it up or down to ${p}%.`], [N - N * p / 100, `That's what's left after taking ${p}% away. We want the ${p}% itself.`]] }; },
      () => { const d = R(5, 12), a = R(1, d - 3), b = R(1, d - a - 1), s = a + b, g = gcd(s, d);
        return { ask: 'Add these two up.', sum: `${fr(a, d)} + ${fr(b, d)}`, ans: s / d,
          opts: choose(F(s / g, d / g), F(s, 2 * d), F(s + 1, d), F(Math.abs(a - b) || s + 2, d), F(1, d)),
          steps: [[`The bottoms match`, `Both are cut into ${d} pieces, so they already speak the same language.`],
            [`${a} + ${b} = ${s}`, `Add only the tops. The bottom stays put: the size of a slice hasn't changed.`],
            [g > 1 ? `${fr(s, d)} = ${fr(s / g, d / g)}` : fr(s, d), g > 1 ? `Divide top and bottom by ${g} to tidy up. Same amount, cleaner look.` : `No tidying needed. Woke up like this.`]],
          oops: [[s / (2 * d), `You added the bottoms too. Leave them alone: the slices are still the same size.`]] }; },
      () => { const d = R(3, 8), n = R(2, d - 1), a = R(2, 9), N = d * a;
        return { ask: `What is ${fr(n, d)} of ${N}?`, fig: ['bar', n, d], ans: n * a,
          steps: [[`${N} ÷ ${d} = ${a}`, `Split ${N} into ${d} equal groups. One group is ${a}.`],
            [`${n} × ${a} = ${n * a}`, `We want ${n} of those groups. Divide by the bottom, times by the top. Yes, there are tops and bottoms in maths.`]],
          oops: [[a, `That's just ${fr(1, d)}. You need ${n} of those.`]] }; },
      () => { const d = pick([4, 5, 10, 20]), n = R(1, d - 1), k = 100 / d;
        return { ask: `Turn ${fr(n, d)} into a percentage.`, ans: n * k, unit: '%',
          steps: [[`100 ÷ ${d} = ${k}`, `Percent wants the bottom to be 100. ${d} fits into 100 exactly ${k} times.`],
            [`${n} × ${k} = ${n * k}%`, `Whatever the bottom gets, the top gets too. Equality, honey.`]],
          oops: [[k, `That's ${fr(1, d)}. Now times it by ${n}.`]] }; },
    ],
    glam: [
      () => { const [b, d] = pick([[2, 3], [3, 4], [2, 5], [4, 5], [3, 5], [4, 6], [6, 8], [3, 8]]), a = R(1, b - 1), c = R(1, d - 1);
        const L = b * d / gcd(b, d), A = a * L / b, C = c * L / d, s = A + C, g = gcd(s, L);
        return { ask: 'Add these two up.', sum: `${fr(a, b)} + ${fr(c, d)}`, ans: s / L,
          opts: choose(F(s / g, L / g), F(a + c, b + d), F(a + c, L), F(s + 1, L), F(s + 2, L), F(a * c, b * d)),
          steps: [[`Both fit into ${L}`, `Different bottoms, so the slices are different sizes. ${L} is the smallest number both ${b} and ${d} go into. Compromise is sexy.`],
            [`${fr(a, b)} = ${fr(A, L)} and ${fr(c, d)} = ${fr(C, L)}`, `Times top and bottom by the same number. New outfit, same person.`],
            [`${A} + ${C} = ${s}, so ${fr(s, L)}`, `Matching bottoms at last. Add the tops.`],
            ...(g > 1 ? [[`${fr(s, L)} = ${fr(s / g, L / g)}`, `Divide both by ${g} for a cleaner look.`]] : [])],
          oops: [[(a + c) / (b + d), `Adding straight across is the classic trap. The slices are different sizes, so make the bottoms match first.`]] }; },
      () => { const p = pick([10, 20, 25, 30, 40]), P = R(2, 12) * 20, off = P * p / 100;
        return { ask: `Platform boots are £${P}, and today they're ${p}% off. What do you pay?`, pre: '£', ans: P - off,
          steps: [[`${p}% of ${P} = ${off}`, `Work out the discount first. That's the money staying in your purse.`],
            [`${P} − ${off} = ${P - off}`, `Take it off the price. Boots secured.`]],
          oops: [[off, `That's how much you save. What do you hand over at the till?`]] }; },
      () => { const p = pick([10, 20, 25, 50]), O = R(2, 12) * 20, S = O * (100 - p) / 100;
        return { ask: `After ${p}% off, a wig costs £${S}. What was the price before?`, pre: '£', ans: O,
          steps: [[`100% − ${p}% = ${100 - p}%`, `The sale price isn't the whole story. It's ${100 - p}% of the original.`],
            [`${S} ÷ ${100 - p} = ${rd(S / (100 - p))}`, `Divide to find what 1% is worth.`],
            [`${rd(S / (100 - p))} × 100 = ${O}`, `Times by 100 to get the full price back. A reveal under a reveal.`]],
          oops: [[rd(S * (100 + p) / 100), `You added ${p}% of the sale price. But the ${p}% came off the original price, which was bigger.`]] }; },
      () => { const b = R(3, 7), d = R(3, 7), a = R(1, b - 1), c = R(1, d - 1), g = gcd(a * c, b * d);
        return { ask: 'Multiply these two.', sum: `${fr(a, b)} × ${fr(c, d)}`, ans: a * c / (b * d),
          opts: choose(F(a * c / g, b * d / g), F(a + c, b + d), F(a * d, b * c), F(a * c + 1, b * d), F(a * c, b + d), F(a * c + 2, b * d)),
          steps: [[`${a} × ${c} = ${a * c}`, `Times the tops together.`], [`${b} × ${d} = ${b * d}`, `Times the bottoms together. No matching needed: multiplying is the low-drama one.`],
            [g > 1 ? `${fr(a * c, b * d)} = ${fr(a * c / g, b * d / g)}` : fr(a * c, b * d), g > 1 ? `Divide both by ${g} to tidy up.` : `Already as simple as it gets. Iconic.`]],
          oops: [[(a + c) / (b + d), `You added. This one is times: tops together, bottoms together.`]] }; },
    ],
  };

  const eq = (l, r) => ({ sum: `${l} = ${r}`, fig: ['scale', l.replace(/<\/?i>/g, ''), String(r)] });
  const findx = `Find ${x}.`;
  const equations = {
    bare: [
      () => { const v = R(2, 15), a = R(2, 12), b = v + a;
        return { ask: findx, ...eq(`${x} + ${a}`, b), ans: v,
          steps: [[`${x} + ${a} = ${b}`, `${x} is just a number we haven't met yet. She wants to be alone, but +${a} keeps tagging along.`],
            [`${b} − ${a} = ${v}`, `Undo a plus with a minus. Take ${a} off both sides so it stays fair.`],
            [`${x} = ${v}`, `${x} is alone and finally living as herself. Check: ${v} + ${a} = ${b}.`]],
          oops: [[b + a, `You added ${a}. To undo a plus, do the opposite: minus.`]] }; },
      () => { const b = R(2, 12), a = R(2, 12), v = a + b;
        return { ask: findx, ...eq(`${x} − ${a}`, b), ans: v,
          steps: [[`${x} − ${a} = ${b}`, `Something stole ${a} from ${x}. Rude.`], [`${b} + ${a} = ${v}`, `Give it back. Undo a minus by adding ${a} to both sides.`],
            [`${x} = ${v}`, `Restored to full glory. Check: ${v} − ${a} = ${b}.`]],
          oops: [[Math.abs(b - a), `You took ${a} away again. To undo a minus, add.`]] }; },
      () => { const v = R(2, 10), a = R(2, 9), b = a * v;
        return { ask: findx, ...eq(`${a}${x}`, b), ans: v,
          steps: [[`${a}${x} means ${a} × ${x}`, `A number stuck to a letter means times. They're so close they dropped the × sign.`],
            [`${b} ÷ ${a} = ${v}`, `Undo times with divide, on both sides.`], [`${x} = ${v}`, `Check: ${a} × ${v} = ${b}. Flawless.`]],
          oops: [[b - a, `You took ${a} away, but ${a}${x} means ${a} times ${x}. Undo it by dividing.`]] }; },
      () => { const b = R(2, 10), a = R(2, 6), v = a * b;
        return { ask: findx, sum: `${fr(x, a)} = ${b}`.replace(/aria-label="[^"]*"/, `aria-label="x over ${a}"`), fig: ['scale', `x ÷ ${a}`, String(b)], ans: v,
          steps: [[`${x} ÷ ${a} = ${b}`, `${x} got split into ${a} parts, and each part is ${b}.`], [`${b} × ${a} = ${v}`, `Undo a divide with a times. Get the band back together.`],
            [`${x} = ${v}`, `Reunion tour sold out. Check: ${v} ÷ ${a} = ${b}.`]],
          oops: [[rd(b / a), `You divided again. To undo a divide, multiply.`]] }; },
    ],
    glazed: [
      () => { const v = R(2, 10), a = R(2, 7), b = R(1, 12), c = a * v + b;
        return { ask: findx, ...eq(`${a}${x} + ${b}`, c), ans: v,
          steps: [[`${c} − ${b} = ${a * v}`, `Two things are clinging to ${x}. Remove the loosest first, like taking off earrings before the dress. Minus ${b} on both sides.`],
            [`${a}${x} = ${a * v}`, `Now it's only the ${a} holding on.`], [`${a * v} ÷ ${a} = ${v}`, `Divide both sides by ${a}.`], [`${x} = ${v}`, `Check: ${a} × ${v} + ${b} = ${c}. She's free.`]],
          oops: [[a * v, `So close! That's ${a}${x}. Now divide by ${a} to get one ${x}.`], [rd((c + b) / a), `Undo the +${b} by taking it away, not adding it.`]] }; },
      () => { const v = R(3, 10), a = R(2, 7), b = R(1, a * v - 1 > 12 ? 12 : a * v - 1), c = a * v - b;
        return { ask: findx, ...eq(`${a}${x} − ${b}`, c), ans: v,
          steps: [[`${c} + ${b} = ${a * v}`, `Undo the −${b} by adding ${b} to both sides. What one side gets, the other gets.`],
            [`${a}${x} = ${a * v}`, `Halfway through the makeover.`], [`${a * v} ÷ ${a} = ${v}`, `Divide both sides by ${a}.`], [`${x} = ${v}`, `Check: ${a} × ${v} − ${b} = ${c}. Perfection.`]],
          oops: [[a * v, `So close! That's ${a}${x}. Divide by ${a} to finish.`], [rd((c - b) / a), `Undo the −${b} by adding it back.`]] }; },
      () => { const v = R(1, 9), a = R(2, 6), b = R(1, 8), c = a * (v + b);
        return { ask: findx, ...eq(`${a}(${x} + ${b})`, c), ans: v,
          steps: [[`${a} × (${x} + ${b}) = ${c}`, `The brackets are a VIP area, and ${a} is on the door.`], [`${c} ÷ ${a} = ${v + b}`, `Deal with the door first: divide both sides by ${a}.`],
            [`${x} + ${b} = ${v + b}`, `We're in.`], [`${v + b} − ${b} = ${v}, so ${x} = ${v}`, `Take ${b} off both sides. Check: ${a} × (${v} + ${b}) = ${c}.`]],
          oops: [[v + b, `That's everything in the brackets. Now take ${b} away.`], [rd((c - b) / a), `The ${a} times everything in the brackets, so divide by ${a} first, then take ${b} away.`]] }; },
    ],
    glam: [
      () => { const v = R(2, 9), c = R(2, 5), k = R(2, 5), a = c + k, b = R(1, 10), d = k * v + b, l = `${a}${x} + ${b}`, r = `${c}${x} + ${d}`;
        return { ask: findx, sum: `${l} = ${r}`, fig: ['scale', `${a}x + ${b}`, `${c}x + ${d}`], ans: v,
          steps: [[`${a}${x} − ${c}${x} = ${k}${x}`, `There's an ${x} on both sides, and we're not doing long distance. Take ${c}${x} off each side.`],
            [`${k}${x} + ${b} = ${d}`, `Now every ${x} lives together on the left.`], [`${d} − ${b} = ${k * v}`, `Take ${b} off both sides.`],
            [`${k * v} ÷ ${k} = ${v}, so ${x} = ${v}`, `Divide by ${k}. Check: both sides come to ${a * v + b}. Twins.`]],
          oops: [[k * v, `That's ${k}${x}. Divide by ${k} for a single ${x}.`], [rd((d - b) / (a + c)), `When you move ${c}${x} across, take it away from ${a}${x} rather than adding it.`]] }; },
      () => { const v = R(3, 12), b = R(1, 20), n = v * v + b;
        return { ask: `Find the positive value of ${x}.`, ...eq(`${x}² + ${b}`, n), ans: v,
          steps: [[`${x}² = ${n} − ${b} = ${v * v}`, `Take ${b} off both sides first.`], [`${v} × ${v} = ${v * v}`, `${x}² means ${x} times itself. Ask: which number, paired with its own twin, makes ${v * v}?`],
            [`${x} = ${v}`, `That's the square root. −${v} works too, because two minuses make a plus, but we asked for the positive queen.`]],
          oops: [[v * v, `That's ${x}². Now find the number that times itself makes ${v * v}.`], [v * v / 2, `Squaring isn't doubling. Look for a number times itself.`]] }; },
      () => { const v = R(5, 15), w = R(1, v - 1), S = v + w, D = v - w;
        return { ask: `Both of these are true. Find ${x}.`, sum: `${x} + ${y} = ${S}<br>${x} − ${y} = ${D}`, ans: v,
          steps: [[`Add the two equations`, `One has +${y}, the other −${y}. Put them in a room together and the ${y}s cancel. Messy, but useful.`],
            [`2${x} = ${S} + ${D} = ${2 * v}`, `Only ${x} is left standing.`], [`${x} = ${2 * v} ÷ 2 = ${v}`, `And ${y} = ${S} − ${v} = ${w}. Check: ${v} − ${w} = ${D}.`]],
          oops: [[2 * v, `That's 2${x}. Halve it.`], [w, `That's ${y}! Right couple, wrong partner.`]] }; },
      () => { const p = R(1, 6), q = R(p + 1, 9), s = p + q, m = p * q;
        return { ask: `This has two answers. What's the bigger one?`, sum: `${x}² − ${s}${x} + ${m} = 0`, ans: q,
          steps: [[`Find two numbers that times to ${m} and add to ${s}`, `This is matchmaking. We need the pair that passes both tests.`], [`${p} × ${q} = ${m} and ${p} + ${q} = ${s}`, `It's a match: ${p} and ${q}.`],
            [`(${x} − ${p})(${x} − ${q}) = 0`, `If two things times to make zero, one of them must be zero.`], [`${x} = ${p} or ${x} = ${q}`, `Two answers, both valid. The bigger one is ${q}.`]],
          oops: [[p, `That is a real answer, just the smaller one. Who's the other half?`]] }; },
    ],
  };

  const geometry = {
    bare: [
      () => { const w = R(4, 12), h = R(2, w - 1);
        return { ask: 'What is the area of this rectangle?', fig: ['rect', w, h], unit: 'cm²', ans: w * h,
          steps: [[`Area is the space inside`, `Think of it as how much glitter you'd need to cover the whole floor.`], [`${w} × ${h} = ${w * h} cm²`, `Width times height. It's ${h} rows of ${w} little squares.`]],
          oops: [[2 * (w + h), `That's the perimeter, the walk around the edge. Area is the inside: multiply.`], [w + h, `Adding gives you a length. For the space inside, multiply.`]] }; },
      () => { const w = R(4, 12), h = R(2, w - 1);
        return { ask: 'What is the perimeter of this rectangle?', fig: ['rect', w, h], unit: 'cm', ans: 2 * (w + h),
          steps: [[`Perimeter is the edge`, `It's the feather trim you'd need to go all the way around.`], [`${w} + ${h} + ${w} + ${h} = ${2 * (w + h)} cm`, `Four sides, so add all four. The two without labels match their opposites.`]],
          oops: [[w * h, `That's the area, the space inside. The perimeter is the walk around: add up the sides.`], [w + h, `That's two sides. She has four.`]] }; },
      () => { const a = R(5, 31) * 5;
        return { ask: 'What is the missing angle?', fig: ['line', a], unit: '°', ans: 180 - a,
          steps: [[`Angles on a straight line add up to 180°`, `A flat line is half of a full 360° twirl. It's the only straight thing on this page.`], [`180 − ${a} = ${180 - a}°`, `Take away the one you know, and the other gets the rest.`]],
          oops: [[360 - a, `360° is the full twirl. A straight line is only half: 180°.`]] }; },
      () => { const a = R(6, 16) * 5, b = R(6, 16) * 5, c = 180 - a - b;
        return { ask: 'What is the missing angle in this triangle?', fig: ['tri3', a, b], unit: '°', ans: c,
          steps: [[`Angles in a triangle add up to 180°`, `Every triangle, every time. It's a throuple with a strict budget of 180.`], [`${a} + ${b} = ${a + b}°`, `See what the first two have spent.`], [`180 − ${a + b} = ${c}°`, `The third one gets whatever is left.`]],
          oops: [[a + b, `That's what the two you know add up to. Now take it away from 180.`], [360 - a - b, `Triangles add up to 180°. It's four-sided shapes that get 360°.`]] }; },
    ],
    glazed: [
      () => { const b = R(2, 7) * 2, h = R(3, 10);
        return { ask: 'What is the area of this triangle?', fig: ['trih', b, h], unit: 'cm²', ans: b * h / 2,
          steps: [[`${b} × ${h} = ${b * h}`, `Pretend it's a full rectangle: base times height.`], [`${b * h} ÷ 2 = ${b * h / 2} cm²`, `A triangle is exactly half of that rectangle. Half the size, all of the attitude.`]],
          oops: [[b * h, `That's the whole rectangle. A triangle is half of it.`]] }; },
      () => { const a = R(6, 16) * 5;
        return { ask: 'Two straight lines cross. What is the angle marked with a question mark?', fig: ['cross', a], unit: '°', ans: a,
          steps: [[`Opposite angles are equal`, `When two lines cross, the angles facing each other are identical. Mirror selfie.`], [`? = ${a}°`, `So copy it across. No sums required, and we love that for us.`]],
          oops: [[180 - a, `That's the angle next door. The question mark is directly opposite ${a}°, so it matches.`]] }; },
      () => { const a = R(3, 9), b = R(2, 6), c = R(2, 6);
        return { ask: 'What is the volume of this box?', fig: ['box', a, b, c], unit: 'cm³', ans: a * b * c,
          steps: [[`Volume is how much fits inside`, `As in: how many wigs can we get in this suitcase?`], [`${a} × ${c} = ${a * c}`, `Length times depth gives you the bottom layer.`], [`${a * c} × ${b} = ${a * b * c} cm³`, `Times the height, because we stack ${b} of those layers.`]],
          oops: [[a + b + c, `You added. For the space inside, multiply all three.`], [a * b, `That's just the front face. Times by the depth, ${c}, too.`]] }; },
      () => { const a = R(12, 22) * 5, b = R(12, 20) * 5, c = R(8, 16) * 5;
        return { ask: `A four-sided shape has angles of ${a}°, ${b}° and ${c}°. What is the fourth?`, unit: '°', ans: 360 - a - b - c,
          steps: [[`Four-sided shapes add up to 360°`, `Slice one corner to corner and you get two triangles: 180° + 180°. A double date.`], [`${a} + ${b} + ${c} = ${a + b + c}°`, `Add the three you know.`], [`360 − ${a + b + c} = ${360 - a - b - c}°`, `The rest belongs to the fourth.`]],
          oops: [[a + b + c, `That's the three you know. Take it away from 360.`]] }; },
    ],
    glam: [
      () => { const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20]]);
        return { ask: 'How long is the longest side?', fig: ['right', a, b, null], unit: 'cm', ans: c,
          steps: [[`a² + b² = c²`, `Pythagoras: in a right-angled triangle, square the two short sides, add them, and you get the long side squared.`], [`${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}`, `Squaring means times itself. ${a} × ${a}, then ${b} × ${b}.`], [`√${c * c} = ${c} cm`, `Square root to undo the squaring. The long side is the slanted diva opposite the right angle.`]],
          oops: [[a + b, `Adding the sides is the long way round. The slanted side is a shortcut. Square them first.`], [c * c, `That's the side squared. Take the square root to finish.`]] }; },
      () => { const [a, b, c] = pick([[3, 4, 5], [8, 6, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 5, 13]]);
        return { ask: 'How long is the missing side?', fig: ['right', a, null, c], unit: 'cm', ans: b,
          steps: [[`c² − a² = b²`, `We already have the long side this time, so run Pythagoras backwards: take away.`], [`${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b}`, `Square both, then subtract.`], [`√${b * b} = ${b} cm`, `Square root, and there she is.`]],
          oops: [[c - a, `Subtract the squares, not the sides themselves.`], [b * b, `That's the side squared. One square root to go.`], [rd(Math.hypot(a, c)), `You added the squares. The long side is already known, so subtract.`]] }; },
      () => { const n = R(5, 10), nm = { 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon' }[n];
        return { ask: `What do all the inside angles of ${n === 8 ? 'an' : 'a'} ${nm} add up to?`, fig: ['poly', n], unit: '°', ans: (n - 2) * 180,
          steps: [[`${n} − 2 = ${n - 2} triangles`, `Pick one corner and draw lines to all the others. It cuts into ${n - 2} triangles. Everything is triangles if you gossip enough.`], [`${n - 2} × 180 = ${(n - 2) * 180}°`, `Each triangle brings 180° to the party.`]],
          oops: [[n * 180, `Close! It's 2 fewer triangles than sides.`], [360, `360° is the outside turns. The inside angles depend on the number of sides.`]] }; },
      () => { const w = R(3, 6), h = R(2, w - 1), k = R(2, 4);
        return { ask: 'These rectangles are the same shape, just different sizes. What is the missing side?', fig: ['sim', w, h, k], unit: 'cm', ans: h * k,
          steps: [[`${w * k} ÷ ${w} = ${k}`, `Compare the two widths to see how much bigger the big sister is: ${k} times.`], [`${h} × ${k} = ${h * k} cm`, `Every side grows by the same amount. Same look, plus size, just as stunning.`]],
          oops: [[h + w * k - w, `Similar shapes grow by multiplying, not adding. How many times bigger is the width?`]] }; },
    ],
  };

  const pi = {
    bare: [
      () => { const r = R(2, 15);
        return { ask: `The radius is ${r} cm. What is the diameter?`, fig: ['circ', 'r', r], unit: 'cm', ans: 2 * r,
          steps: [[`Diameter = 2 × radius`, `The radius goes from the middle to the edge. The diameter goes all the way across, like a runway.`], [`2 × ${r} = ${2 * r} cm`, `Two radiuses end to end make one diameter.`]],
          oops: [[r / 2, `Other way: the diameter is the bigger one. Double it.`]] }; },
      () => { const r = R(2, 15);
        return { ask: `The diameter is ${2 * r} cm. What is the radius?`, fig: ['circ', 'd', 2 * r], unit: 'cm', ans: r,
          steps: [[`Radius = diameter ÷ 2`, `The diameter crosses the whole circle. The radius stops in the middle for a pose.`], [`${2 * r} ÷ 2 = ${r} cm`, `Half the runway.`]],
          oops: [[4 * r, `Other way: the radius is the smaller one. Halve it.`]] }; },
      () => ({ ask: 'What does π actually tell you?', fig: ['circ', 'd', 'd'], ans: 1,
          opts: words('How many times the diameter fits around the circle', 'How big the radius is', 'How many degrees are in a circle', 'The area of every circle'),
          steps: [[`Around ÷ across = π`, `Take any circle, measure around it, and divide by how wide it is. You always get the same number.`], [`π ≈ 3.14`, `Coin, plate or disco ball: it's three diameters and a little bit. Never changes for anybody.`]], oops: [] }),
      () => ({ ask: 'Which number is closest to π?', ans: 3.14, opts: shuffle([3.14, 3.41, 4.13, 2.14].map(v => ({ h: String(v), v }))),
          steps: [[`π = 3.14159…`, `The digits go on forever and never settle into a repeating pattern. Commitment issues, but make it beautiful.`], [`π ≈ 3.14`, `For everyday sums, 3.14 is plenty.`]], oops: [[3.41, `Right digits, wrong order. Three point one four.`]] }),
      () => { const d = R(2, 9) * 10;
        return { ask: `A disco ball is ${d} cm across. Roughly how far is it around the middle?`, fig: ['circ', 'd', d], ans: d * 3, opts: shuffle([d * 3, d, d * 2, d * 10].map(v => ({ h: `About ${v} cm`, v }))),
          steps: [[`Around ≈ 3 × across`, `π is a bit more than 3, so the distance around is a bit more than 3 times the width.`], [`3 × ${d} = ${3 * d} cm`, `A quick estimate for when you don't have a calculator in your clutch.`]],
          oops: [[2 * d, `Going there and back across is 2 diameters. Going around the curve is longer: about 3.`]] }; },
    ],
    glazed: [
      () => { const d = R(3, 20);
        return { ask: `What is the circumference? Leave π in your answer.`, fig: ['circ', 'd', d], unit: 'π cm', ans: d,
          steps: [[`Circumference = π × diameter`, `Circumference is the walk around the edge. It's always π diameters long.`], [`π × ${d} = ${d}π cm`, `Leave π as a symbol and it's exact. Just type ${d}, the π is already on the end.`]],
          oops: [[d / 2, `That's the radius. This formula uses the full width across.`], [rd(d * PI), `That's the decimal version, so your maths is right! Here we keep π as a symbol. How many πs is it?`], [rd(d * 3.14), `That's the decimal version, so your maths is right! Here we keep π as a symbol. How many πs is it?`]] }; },
      () => { const r = R(3, 12);
        return { ask: `What is the area? Leave π in your answer.`, fig: ['circ', 'r', r], unit: 'π cm²', ans: r * r,
          steps: [[`Area = π × r²`, `Area is everything inside the circle. Radius times itself, then times π.`], [`${r} × ${r} = ${r * r}`, `Square the radius first.`], [`${r * r}π cm²`, `Pop the π on the end and leave it there. Effortless.`]],
          oops: [[2 * r, `That gives you the circumference, the walk around. For area, times the radius by itself.`]] }; },
      () => { const d = R(2, 20);
        return { ask: `What is the circumference? Use 3.14 for π.`, fig: ['circ', 'd', d], unit: 'cm', ans: rd(d * 3.14), tol: piTol(d),
          steps: [[`Circumference = π × diameter`, `The width, three and a bit times over.`], [`3.14 × ${d} = ${rd(3.14 * d)} cm`, `Split it if you like: 3 × ${d} = ${3 * d}, and 0.14 × ${d} = ${rd(.14 * d)}. Then add them.`]],
          oops: [[d * 3, `Nice estimate! Now include the .14 as well.`], [rd(d * 6.28), `You doubled it, but ${d} is already the full width across.`]] }; },
      () => { const r = R(2, 10);
        return { ask: `What is the circumference? Leave π in your answer.`, fig: ['circ', 'r', r], unit: 'π cm', ans: 2 * r,
          steps: [[`2 × ${r} = ${2 * r}`, `Watch out: they've given you the radius. Double it to get the diameter.`], [`π × ${2 * r} = ${2 * r}π cm`, `Now times by π. That's all "2πr" means. She has a stage name.`]],
          oops: [[r, `You used the radius. Double it first to get all the way across.`], [r * r, `Squaring the radius gives the area. For the walk around, double it.`]] }; },
    ],
    glam: [
      () => { const r = R(2, 10);
        return { ask: `What is the area? Use 3.14 for π.`, fig: ['circ', 'r', r], unit: 'cm²', ans: rd(r * r * 3.14), tol: piTol(r * r),
          steps: [[`Area = π × r²`, `Square first, then π. Order matters, like primer before foundation.`], [`${r} × ${r} = ${r * r}`, `The radius times itself.`], [`3.14 × ${r * r} = ${rd(3.14 * r * r)} cm²`, `Times by π and take a bow.`]],
          oops: [[rd(6.28 * r), `That's the circumference. For area, square the radius.`], [rd((3.14 * r) ** 2), `Only the radius gets squared, not π.`]] }; },
      () => { const [d, nm] = pick([[2, 'half'], [4, 'a quarter']]), k = R(1, 5) * 2, r = k;
        return { ask: `What is the area of this slice? It's ${nm} of a circle. Leave π in your answer.`, fig: ['slice', d, r], unit: 'π cm²', ans: r * r / d,
          steps: [[`Whole circle: ${r} × ${r} = ${r * r}, so ${r * r}π`, `Pretend the pizza is still whole and find its area.`], [`${r * r} ÷ ${d} = ${r * r / d}`, `We only have ${nm} of it.`], [`${r * r / d}π cm²`, `One slice, served.`]],
          oops: [[r * r, `That's the whole circle. This is only ${nm} of it.`]] }; },
      () => { const r = R(2, 6), h = R(3, 12);
        return { ask: `What is the volume of this can of hairspray? Leave π in your answer.`, fig: ['can', r, h], unit: 'π cm³', ans: r * r * h,
          steps: [[`Circle on the bottom: ${r} × ${r} = ${r * r}, so ${r * r}π`, `Find the area of the round base first.`], [`${r * r} × ${h} = ${r * r * h}`, `Stack that circle ${h} cm high.`], [`${r * r * h}π cm³`, `The higher the can, the closer to God.`]],
          oops: [[r * r, `That's just the base. Now times by the height.`], [2 * r * h, `Square the radius rather than doubling it.`]] }; },
      () => { const r = R(3, 12);
        return { ask: `A circle has an area of ${r * r}π cm². What is its radius?`, unit: 'cm', ans: r,
          steps: [[`π × r² = ${r * r}π`, `There's a π on both sides, so they cancel out. Exes who agreed to be civil.`], [`r² = ${r * r}`, `So some number times itself makes ${r * r}.`], [`r = √${r * r} = ${r} cm`, `Square root, and we've found her.`]],
          oops: [[r * r, `That's the radius squared. Take the square root.`], [r * r / 2, `r² isn't 2 × r. Find the number that times itself makes ${r * r}.`], [2 * r, `That's the diameter. Halve it.`]] }; },
    ],
  };

  const topics = { fractions, equations, geometry, pi };
  const make = (t, l, i) => { const q = topics[t][l][i](); q.oops = q.oops.filter(([v]) => !same(v, q.ans)); return q; };
  // A round of n questions that uses every kind once before repeating one.
  const round = (t, l, n = 5) => {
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
