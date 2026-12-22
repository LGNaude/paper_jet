// The Learner's hands on the stage, by mouse, touch or pen: take hold of a red dot to fold, or anywhere else to spin.
{
  const REACH = 40; // pixels from the middle of a dot that still take hold of it
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  // How far along a path, from 0 to 1, the point nearest to p is. Only the place matters, not how it was reached, so
  // one quick movement does the same as a slow one.
  function along(path, p) {
    let best = 0, nearest = Infinity;
    for (let i = 0; i < path.length - 1; i++) {
      const [a, b] = [path[i], path[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1];
      const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      const away = gap([a[0] + dx * t, a[1] + dy * t], p);
      if (away < nearest) { nearest = away; best = (i + t) / (path.length - 1); }
    }
    return best;
  }

  // grabs:  asked at the start of each drag; the dots on show, each with the whole path it can be dragged along, in pixels
  // hold, fold, letGo: the dot was taken, dragged this far along its path (0 to 1), released
  // spin:   empty space was dragged by this many pixels
  globalThis.hands = function hands(element, { grabs, hold, fold, letGo, spin }) {
    let pointer = null, path, dot, first, last; // one pointer at a time; path is null when spinning
    const at = e => { const r = element.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

    element.addEventListener('pointerdown', e => {
      if (pointer !== null || e.button) return;
      pointer = e.pointerId; first = last = at(e);
      element.setPointerCapture(pointer);
      const near = grabs().filter(g => gap(g.dot, last) < REACH).sort((a, b) => gap(a.dot, last) - gap(b.dot, last))[0];
      path = near?.path ?? null; dot = near?.dot;
      if (path) hold();
    });
    function move(e) {
      if (e.pointerId !== pointer) return;
      const p = at(e);
      if (!gap(p, last)) return;
      // The finger rarely lands right on the dot. Bring the two together over the first REACH pixels, not at once, or
      // merely touching a short path could fold it.
      const apart = Math.max(0, 1 - gap(p, first) / REACH);
      if (path) fold(along(path, p.map((v, i) => v + (dot[i] - first[i]) * apart))); else spin(p[0] - last[0], p[1] - last[1]);
      last = p;
    }
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', move); // a flick can end further on than its last move
    element.addEventListener('lostpointercapture', e => { // released, or taken away by the browser
      if (e.pointerId !== pointer) return;
      pointer = null;
      if (path) letGo();
    });
  };
}
