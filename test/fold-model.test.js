// Physical facts about paper, checked for every Jet. No browser needed.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/fold-model.js');
require('../js/jets/classic-dart.js');
const { foldModel, classicDart } = globalThis;

const JETS = { 'Classic Dart': classicDart };
const TIMES = Array.from({ length: 21 }, (_, i) => i / 20);
const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const near = (a, b, by, what) => assert.ok(gap(a, b) <= by, `${what}: ${a} is not ${b}`);
const area = P => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

// Where a point of the flat sheet is now, according to one face (null if the point is not on that face).
function on(face, [x, y]) {
  const S = face.sheet;
  const turn = Math.sign(S.reduce((s, a, i) => { const b = S[(i + 1) % S.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0));
  const inside = S.every((a, i) => {
    const b = S[(i + 1) % S.length];
    return turn * ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) >= -1e-3 * gap(a, b);
  });
  if (!inside) return null;
  const [a, b, c] = S, [A, B, C] = face.at;
  const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  const s = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det;
  const t = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det;
  return A.map((v, i) => v + s * (B[i] - v) + t * (C[i] - v));
}
const where = (jet, step, progress, point) => foldModel(jet, step, progress).faces.map(f => on(f, point)).find(Boolean);

for (const [name, jet] of Object.entries(JETS)) {
  const everyMoment = check => jet.steps.forEach((_, step) => TIMES.forEach(u => check(foldModel(jet, step, u), `Step ${step + 1} at ${u}`)));

  test(`${name}: starts as a flat sheet of A4`, () => {
    const { faces } = foldModel(jet, 0, 0);
    const all = faces.flatMap(f => f.at);
    const span = i => Math.max(...all.map(p => p[i])) - Math.min(...all.map(p => p[i]));
    near([span(0), span(1), span(2)], [210, 297, 0], 1e-6, 'sheet size');
  });

  test(`${name}: paper is never lost, gained or stretched`, () => everyMoment(({ faces }, when) => {
    const total = faces.reduce((s, f) => s + area(f.sheet), 0);
    assert.ok(Math.abs(total - 210 * 297) < 0.01, `${when}: sheet area is ${total}`);
    for (const f of faces) f.sheet.forEach((p, i) => f.sheet.forEach((q, j) =>
      assert.ok(Math.abs(gap(p, q) - gap(f.at[i], f.at[j])) < 1e-6, `${when}: a face changed shape`)));
  }));

  // Layers stack at hinges of different heights, so a point shared by two faces may split by the paper's thickness.
  test(`${name}: paper never tears`, () => everyMoment(({ faces }, when) => {
    for (const a of faces) a.sheet.forEach((p, i) => {
      for (const b of faces) { const q = on(b, p); if (q) near(a.at[i], q, 1.5, `${when}: sheet point ${p} came apart`); }
    });
  }));

  test(`${name}: each Step starts where the last one ended`, () => {
    for (let i = 1; i < jet.steps.length; i++) {
      const end = foldModel(jet, i - 1, 1), start = foldModel(jet, i, 0);
      end.faces.forEach((f, j) => f.at.forEach((p, k) => near(p, start.faces[j].at[k], 1e-6, `Step ${i + 1}`)));
      assert.equal(end.creases.length, start.creases.length, `Step ${i + 1} starts with the creases already made`);
    }
  });

  test(`${name}: paper moves smoothly, with no jumps`, () => jet.steps.forEach((_, step) => {
    let last = foldModel(jet, step, 0);
    for (let u = 1; u <= 200; u++) {
      const now = foldModel(jet, step, u / 200);
      now.faces.forEach((f, j) => f.at.forEach((p, k) => near(p, last.faces[j].at[k], 8, `Step ${step + 1} at ${u / 200}`)));
      last = now;
    }
  }));

  test(`${name}: left and right mirror each other`, () => everyMoment(({ faces }, when) => {
    for (const f of faces) f.sheet.forEach(([x, y], i) => {
      const [X, Y, Z] = f.at[i];
      assert.ok(faces.some(g => g.sheet.some((q, j) => gap(q, [-x, y]) < 1e-6 && gap(g.at[j], [-X, Y, Z]) < 1e-6)), `${when}: ${x},${y} has no mirror image`);
    });
  }));

  test(`${name}: every Step but the Throw shows the way the paper travels, and it ends where the paper goes`, () => jet.steps.slice(0, -1).forEach((_, step) => {
    const { guides } = foldModel(jet, step, 0);
    assert.ok(guides.length, `Step ${step + 1} has a guide`);
    for (const g of guides) assert.ok(gap(g.path[0], g.path.at(-1)) > 20, `Step ${step + 1}: arrow goes somewhere`);
    assert.equal(foldModel(jet, step, 1).guides.length, 0, `Step ${step + 1}: guides go once it is folded`);
  }));

  test(`${name}: the Throw comes last and leaves the folded Jet as it was`, () => {
    const last = jet.steps.length - 1;
    assert.deepEqual(jet.steps.map(s => !!s.flight), jet.steps.map((_, i) => i === last));
    assert.ok(jet.steps[last].trim.length, 'has Trim tips');
    assert.deepEqual(foldModel(jet, last, 0.5).faces, foldModel(jet, last - 1, 1).faces);
    assert.equal(foldModel(jet, last, 0).guides.length, 0);
  });
}

// Classic Dart landmarks, from docs/research/paper-jets.md, in millimetres. The nose is at 0,297.
test('Classic Dart: the top corners land on the centre line', () => {
  for (const side of [1, -1]) near(where(classicDart, 1, 1, [105 * side, 297]), [0, 192, 0], 0.5, 'corner');
});

test('Classic Dart: the slanted edges land along the centre line', () => {
  for (const side of [1, -1]) near(where(classicDart, 2, 1, [105 * side, 192]), [0, 148.5, 0], 0.7, 'slanted edge');
});

test('Classic Dart: folding the wings brings the slanted edge down to the bottom of the body', () => {
  // 148.5 mm back from the nose, the edge that was at the top is now next to the spine.
  const spine = where(classicDart, 4, 1, [0, 148.5]), edge = where(classicDart, 4, 1, [105, 43.5]);
  assert.ok(edge[2] - spine[2] < 10, `edge is ${edge[2] - spine[2]} mm above the bottom`);
});

test('Classic Dart: the corner crease is shown before the Fold and runs from the nose to the side', () => {
  const { guides } = foldModel(classicDart, 1, 0);
  const right = guides.map(g => g.crease).find(c => c.some(p => p[0] > 1));
  const [nose, side] = right.toSorted((a, b) => a[0] - b[0]);
  near(nose, [0, 297, 0], 1, 'nose end'); near(side, [105, 192, 0], 1, 'side end');
});

test('Classic Dart: a crease appears only once it has been folded', () => {
  const made = (step, u) => new Set(foldModel(classicDart, step, u).creases.map(c => c.fold));
  assert.deepEqual([...made(0, 0)], []);
  assert.deepEqual([...made(0, 0.2)], []);
  assert.deepEqual([...made(0, 1)], ['half']);
  assert.ok(!made(1, 0.5).has('corner'));
  assert.ok(made(1, 1).has('corner') && !made(1, 1).has('edge') && !made(3, 1).has('wing'));
  assert.ok(made(4, 1).has('wing'));
});
