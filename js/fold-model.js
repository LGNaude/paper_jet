// The Fold model: a Jet, a Step and progress from 0 to 1 in; positions out, in millimetres. No drawing or page code.
// The sheet is cut into flat faces along every crease the Jet will ever have, and each face is turned about the
// creases it lies beyond, so paper cannot stretch.
{
  const WIDTH = 210, HEIGHT = 297, TINY = 1e-6;
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);

  // One Fold on one half of the sheet: a point on the crease and the unit normal towards the part that moves.
  function hinge(name, { crease: [a, b], height, towards }, side) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nx = (b[1] - a[1]) / length, ny = (a[0] - b[0]) / length;
    if (nx < 0) { nx = -nx; ny = -ny; }
    return { name, side, x: a[0] * side, y: a[1], nx: nx * side, ny, height, towards };
  }
  const beyond = (h, p) => (p[0] - h.x) * h.nx + (p[1] - h.y) * h.ny;

  function turn(h, p, degrees) {
    const angle = degrees * h.towards * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
    const out = beyond(h, p), up = p[2] - h.height, moved = out * cos - up * sin - out;
    return [p[0] + moved * h.nx, p[1] + moved * h.ny, h.height + out * sin + up * cos];
  }

  // Each corner knows where it is on the sheet, where it is with every Fold so far pressed flat, and which Fold made
  // the edge that leaves it (none for the edge of the sheet).
  function cut(faces, h) {
    const result = [];
    for (const face of faces) {
      const { corners, hinges } = face;
      // Closing the right half presses it flat onto the left; the left half's hinge must not turn it again.
      if (hinges.some(other => other.name === h.name)) { result.push(face); continue; }
      const moving = [], still = [];
      corners.forEach((a, i) => {
        const b = corners[(i + 1) % corners.length], da = beyond(h, a.flat), db = beyond(h, b.flat);
        const onCrease = Math.abs(da) <= TINY;
        if (da >= -TINY) moving.push({ ...a, fold: onCrease && db < -TINY ? h.name : a.fold });
        if (da <= TINY) still.push({ ...a, fold: onCrease && db > TINY ? h.name : a.fold });
        if (Math.abs(da) > TINY && Math.abs(db) > TINY && da * db < 0) {
          const t = da / (da - db), between = key => a[key].map((v, k) => mix(v, b[key][k], t));
          const middle = { sheet: between('sheet'), flat: between('flat') };
          moving.push({ ...middle, fold: da > 0 ? h.name : a.fold });
          still.push({ ...middle, fold: da > 0 ? a.fold : h.name });
        }
      });
      const real = P => P.some(c => Math.abs(beyond(h, c.flat)) > 1e-3);
      if (real(still)) result.push({ corners: still, hinges });
      if (real(moving)) result.push({
        hinges: [...hinges, h],
        corners: moving.map(c => {
          const d = 2 * beyond(h, c.flat);
          return { ...c, flat: [c.flat[0] - d * h.nx, c.flat[1] - d * h.ny] };
        }),
      });
    }
    return result;
  }

  const sheets = new WeakMap();
  function facesOf(jet) {
    if (!sheets.has(jet)) {
      const x = WIDTH / 2, sheet = [[-x, 0], [x, 0], [x, HEIGHT], [-x, HEIGHT]].map(p => ({ sheet: p, flat: p }));
      const hinges = Object.entries(jet.folds).flatMap(([name, fold]) => [1, -1].map(side => hinge(name, fold, side)));
      sheets.set(jet, hinges.reduce(cut, [{ corners: sheet, hinges: [] }]));
    }
    return sheets.get(jet);
  }

  const anglesBefore = (jet, step) =>
    Object.assign(Object.fromEntries(Object.keys(jet.folds).map(f => [f, 0])), ...jet.steps.slice(0, step).map(s => s.angles));

  function anglesAt(jet, step, progress) {
    let from = anglesBefore(jet, step), to = anglesBefore(jet, step + 1), t = progress;
    const { via } = jet.steps[step];
    if (via) {
      const middle = { ...from, ...via.angles };
      if (progress < via.at) { to = middle; t = progress / via.at; }
      else { from = middle; t = (progress - via.at) / (1 - via.at); }
    }
    return Object.fromEntries(Object.keys(from).map(f => [f, mix(from[f], to[f], ease(t))]));
  }

  const place = (face, point, angles) => face.hinges.reduce((p, h) => turn(h, p, angles[h.name]), [...point, 0]);

  // A Fold has made its crease once it has been turned as far as it goes in the first Step that uses it.
  function creased(jet, fold, step, progress) {
    const first = jet.steps.findIndex(s => s.angles[fold] !== undefined);
    return step > first || (step === first && progress >= (jet.steps[step].via?.at ?? 1));
  }

  // faces:   sheet = corners on the flat sheet, at = the same corners now
  // creases: made so far; fold = its name, at = its two ends now
  // guides:  crease = ends of the dashed line (absent when no new crease is made), path = the rest of the arrow's
  //          journey, starting at the point to grab
  globalThis.foldModel = function foldModel(jet, step, progress) {
    const faces = facesOf(jet), angles = anglesAt(jet, step, progress), current = jet.steps[step];
    const placed = faces.map(f => f.corners.map(c => place(f, c.sheet, angles)));
    const edges = faces.flatMap((f, i) => f.corners.map((c, j) => {
      const k = (j + 1) % f.corners.length, next = f.corners[k];
      return { fold: c.fold, side: Math.sign(c.sheet[0] + next.sheet[0]), at: [placed[i][j], placed[i][k]],
        length: Math.hypot(next.sheet[0] - c.sheet[0], next.sheet[1] - c.sheet[1]) };
    })).filter(e => e.fold);

    const guides = progress >= 1 ? [] : current.sides.map(side => {
      const grab = [current.grab[0] * side, current.grab[1]];
      const face = faces.find(f => f.corners.some(c => Math.hypot(c.sheet[0] - grab[0], c.sheet[1] - grab[1]) < 1e-3));
      const stop = current.via && progress < current.via.at ? current.via.at : 1;
      const path = Array.from({ length: 21 }, (_, i) => place(face, grab, anglesAt(jet, step, mix(progress, stop, i / 20))));
      // A Fold can crease several layers at once; the longest piece runs the whole way.
      const crease = edges.filter(e => e.fold === current.crease && (e.side === side || e.side === 0))
        .reduce((best, e) => e.length > (best?.length ?? 0) ? e : best, null)?.at;
      return { crease, path };
    });

    return {
      faces: faces.map((f, i) => ({ sheet: f.corners.map(c => c.sheet), at: placed[i] })),
      creases: edges.filter(e => creased(jet, e.fold, step, progress)).map(({ fold, at }) => ({ fold, at })),
      guides,
    };
  };
}
