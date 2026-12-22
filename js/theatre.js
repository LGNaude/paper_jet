// The Theatre: plays a Jet's Steps on the stage, with captions, a play control and a timeline.
{
  const ICONS = { play: 'M6 3l15 9-15 9z', pause: 'M5 3h5v18H5zM14 3h5v18h-5z', throwAgain: 'M12 5V1L6 6l6 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z' };
  const LOOK = 1; // seconds the paper holds still at the start of a Step, so the crease and arrow can be seen first
  const mix = (a, b, t) => a + (b - a) * t;

  const PACES = { speeding: t => t * t, slowing: t => t * (2 - t) };

  // How far forward a thrown Jet has flown.
  function forwardAt(flight, progress) {
    let from = { at: 0, forward: 0 };
    for (const to of flight) {
      if (progress <= to.at) return mix(from.forward, to.forward, PACES[to.pace]((progress - from.at) / (to.at - from.at)));
      from = to;
    }
    return from.forward;
  }

  // The camera settles before the Fold finishes, so the end of each Fold is seen from a still angle.
  function cameraAt(jet, step, progress, settled) {
    const from = step ? jet.steps[step - 1].camera : jet.startCamera, { camera: to, flight } = jet.steps[step];
    const t = settled ? 1 : Math.min(1, flight ? progress / flight[0].at : progress * 1.6), k = t * t * (3 - 2 * t);
    const at = from.at.map((v, i) => mix(v, to.at[i], k));
    if (flight) at[1] -= forwardAt(flight, progress); // looking further back is the same as the Jet flying forward
    return { yaw: mix(from.yaw, to.yaw, k), pitch: mix(from.pitch, to.pitch, k), fit: mix(from.fit, to.fit, k), at };
  }

  globalThis.theatre = function theatre(root, jet) {
    const text = words.jets[jet.id], last = jet.steps.length - 1;
    document.title = `${text.name} | ${words.title}`;
    root.className = 'theatre';
    root.innerHTML = `
      <header><h1></h1></header>
      <div class="stage"></div>
      <div class="caption" aria-live="polite" aria-atomic="true"><p class="count"></p><h2></h2><p class="why"></p></div>
      <div class="trim" role="group"><p></p>${jet.steps[last].trim.map(() => '<button aria-pressed="false"></button>').join('')}</div>
      <div class="controls">
        <button class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><span></span></button>
        <div class="timeline" role="group">${jet.steps.map(() => '<button><i><b></b></i><span></span></button>').join('')}</div>
        <label><input type="checkbox" checked><span></span></label>
      </div>`;
    const $ = selector => root.querySelector(selector);
    const play = $('.play'), pauses = $('input'), segments = [...root.querySelectorAll('.timeline button')];
    $('h1').textContent = text.name;
    $('.timeline').ariaLabel = words.timeline;
    $('label span').textContent = words.pauseAfterStep;
    segments.forEach((s, i) => {
      s.ariaLabel = words.stepButton(i + 1, text.steps[i].does);
      s.querySelector('span').textContent = text.steps[i].short;
    });
    const { trim } = jet.steps[last], tips = $('.trim'), tipButtons = [...tips.querySelectorAll('button')];
    tips.ariaLabel = tips.querySelector('p').textContent = words.howDidItFly;
    tipButtons.forEach((b, i) => {
      b.textContent = words.trim[trim[i]].button;
      b.onclick = () => { tip = tip === trim[i] ? null : trim[i]; paint(); };
    });
    const draw = stage($('.stage'), { back: jet.back, picture: text.picture, no3d: words.no3d });

    // again: this is a repeat Throw, so the camera is already in place.
    // ready: before the first Step, saying which paper to use. pressedPlay: until then, nothing moves.
    let step = 0, progress = 0, playing = false, ready = true, pressedPlay = false, look = LOOK, tip = null, again = false, frame, before, captioned;

    function goTo(n) { step = n; progress = 0; look = LOOK; tip = null; again = false; }
    // With reduced motion on, reaching the Throw does not set it off; only "Throw it" does.
    const waitsForThrow = () => step === last && matchMedia('(prefers-reduced-motion: reduce)').matches;

    function paint() {
      draw(foldModel(jet, step, progress), cameraAt(jet, step, progress, again));
      const caption = ready ? text.ready : tip ? words.trim[tip] : text.steps[step];
      if (captioned !== caption) { // only when it changes, so screen readers say it once
        captioned = caption;
        $('.count').textContent = ready ? '' : words.stepCount(step + 1, jet.steps.length);
        $('h2').textContent = caption.does;
        $('.why').textContent = caption.why;
      }
      segments.forEach((s, i) => {
        s.querySelector('b').style.width = `${(i < step ? 1 : i > step ? 0 : progress) * 100}%`;
        if (i === step && !ready) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
      });
      tips.hidden = step !== last;
      tipButtons.forEach((b, i) => { b.ariaPressed = tip === trim[i]; });
      const does = playing ? 'pause' : step !== last || (progress > 0 && progress < 1) ? 'play' : progress ? 'throwAgain' : 'throwIt';
      play.querySelector('span').textContent = step === last ? words[does] : '';
      if (play.ariaLabel !== words[does]) {
        play.ariaLabel = words[does];
        play.querySelector('path').setAttribute('d', ICONS[does] ?? ICONS.play);
      }
    }

    function tick(now) {
      // A long gap means the page was hidden; carry on from where it was instead of leaping ahead.
      const passed = Math.min(0.05, (now - before) / 1000);
      if (look > 0) look -= passed; else progress += passed / jet.steps[step].seconds;
      before = now;
      if (progress >= 1) {
        if (step === last || pauses.checked) { progress = 1; playing = false; }
        else { goTo(step + 1); playing = !waitsForThrow(); }
      }
      paint();
      if (playing) frame = requestAnimationFrame(tick);
    }

    function start() {
      if (!playing) frame = requestAnimationFrame(now => { before = now; tick(now); });
      playing = true;
    }

    function stop() { playing = false; cancelAnimationFrame(frame); }

    function toggle() {
      if (playing) stop();
      else {
        let hold = false;
        if (progress === 1 && step === last) { goTo(last); look = 0; again = true; }
        else if (progress === 1) { goTo(step + 1); hold = waitsForThrow(); }
        ready = false; pressedPlay = true;
        if (!hold) start();
      }
      paint();
    }

    play.onclick = toggle;
    segments.forEach((s, i) => s.onclick = () => {
      goTo(i); ready = false;
      if (waitsForThrow()) stop();
      else if (pressedPlay) start();
      paint();
    });
    addEventListener('keydown', e => {
      if (e.code === 'Space' && !e.repeat && !e.target.closest('button, input')) { e.preventDefault(); toggle(); }
    });
    new ResizeObserver(paint).observe($('.stage'));
    paint();
  };
}
