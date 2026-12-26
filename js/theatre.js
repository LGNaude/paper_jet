// The Theatre: plays a Jet's Steps on the stage, with captions, a play control and a timeline.
{
  const ICONS = { play: 'M6 3l15 9-15 9z', pause: 'M5 3h5v18H5zM14 3h5v18h-5z', throwAgain: 'M12 5V1L6 6l6 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z',
    soundOn: 'M3 9v6h4l5 5V4L7 9zM15 8a5 5 0 0 1 0 8zM15 3v2.2a7 7 0 0 1 0 13.6V21a9 9 0 0 0 0-18z', soundOff: 'M3 9v6h4l5 5V4L7 9zM14.6 9.4L16 8l2.5 2.5L21 8l1.4 1.4L19.9 12l2.5 2.6L21 16l-2.5-2.5L16 16l-1.4-1.4L17.1 12z' };
  const LOOK = 1; // seconds the paper holds still at the start of a Step, so the crease and arrow can be seen first
  const SLOW = 0.4; // how fast "Show me again" plays, against 1 for normal
  const SWING = 0.6; // seconds the camera takes to swing back after the Learner has spun or folded the paper
  const DONE = 0.7; // let go of the paper further on than this and the Fold finishes itself; before it, it falls back open
  const mix = (a, b, t) => a + (b - a) * t;

  const mixCamera = (from, to, k) => ({ yaw: mix(from.yaw, to.yaw, k), pitch: mix(from.pitch, to.pitch, k), roll: mix(from.roll ?? 0, to.roll ?? 0, k), fit: mix(from.fit, to.fit, k), at: from.at.map((v, i) => mix(v, to.at[i], k)) });
  const PACES = { speeding: t => t * t, slowing: t => t * (2 - t), gliding: t => t };

  // How far forward and up a thrown Jet has flown.
  function flownAt(flight, progress) {
    let from = { at: 0, forward: 0, up: 0 };
    for (const { at, forward, up = 0, pace } of flight) {
      if (progress <= at) {
        const t = (progress - from.at) / (at - from.at);
        return { forward: mix(from.forward, forward, PACES[pace](t)), up: mix(from.up, up, t * t * (3 - 2 * t)) };
      }
      from = { at, forward, up };
    }
    return from;
  }

  // The camera settles before the Fold finishes, so the end of each Fold is seen from a still angle.
  globalThis.cameraAt = function cameraAt(jet, step, progress, settled) {
    const from = step ? jet.steps[step - 1].camera : jet.startCamera, { camera: to, flight } = jet.steps[step];
    const t = settled ? 1 : Math.min(1, flight ? progress / flight[0].at : progress * 1.6), k = t * t * (3 - 2 * t);
    const camera = mixCamera(from, to, k);
    if (flight) { // looking further back is the same as the Jet flying forward, and lower the same as it rising
      const { forward, up } = flownAt(flight, progress);
      camera.at[1] -= forward; camera.at[2] -= up;
    }
    return camera;
  };

  // leave: called once the Learner has gone back to the other Jets and everything here has stopped.
  // another: whether there is another Jet to offer after the Throw.
  globalThis.theatre = function theatre(root, jet, { leave, another }) {
    const text = words.jets[jet.id], last = jet.steps.length - 1;
    document.title = `${text.name} | ${words.title}`;
    root.className = 'theatre';
    root.innerHTML = `
      <header><button class="back"></button><h1 tabindex="-1" aria-describedby="caption"></h1>
        <button class="sound" role="switch"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><span></span></button></header>
      <div class="stage"></div>
      <div class="caption" id="caption" aria-live="polite" aria-atomic="true"><p class="count"></p><h2></h2><p class="why"></p></div>
      <div class="trim" role="group"><p></p>${jet.steps[last].trim.map(() => '<button aria-pressed="false"></button>').join('')}</div>
      <div class="controls">
        <button class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><span></span></button>
        <button class="again"></button>
        <button class="again another" hidden></button>
        <div class="timeline" role="group">${jet.steps.map(() => '<button><i><b></b></i><span></span></button>').join('')}</div>
        <label><input type="checkbox" checked><span></span></label>
      </div>`;
    const $ = selector => root.querySelector(selector);
    const play = $('.play'), showAgain = $('.again'), pauses = $('input'), segments = [...root.querySelectorAll('.timeline button')];
    $('h1').textContent = text.name;
    $('.timeline').ariaLabel = words.timeline;
    showAgain.textContent = words.showAgain;
    $('.back').textContent = words.allJets;
    $('.another').textContent = words.foldAnother;
    $('label span').textContent = words.pauseAfterStep;
    const mute = $('.sound');
    mute.ariaLabel = words.sound;
    function showSound() {
      const is = sound.on ? 'soundOn' : 'soundOff';
      mute.ariaChecked = sound.on; // the name stays the same, or a screen reader would say "Sound off, off"
      mute.querySelector('span').textContent = words[is];
      mute.querySelector('path').setAttribute('d', ICONS[is]);
    }
    mute.onclick = () => { sound.on = !sound.on; showSound(); };
    showSound();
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
    // moved: when the paper last did.
    let moved = 0, step = 0, progress = 0, playing = false, ready = true, pressedPlay = false, look = LOOK, tip = null, again = false, frame, before, captioned, shown;

    // pace: 1, or SLOW while showing a Step again. held: while the Learner has hold of the paper, the stretch of the
    // Step they can fold, as progress. spin: how far they have spun it, in degrees. The camera swings from where it was
    // (swungFrom) to where it should be as swing goes from 1 to 0.
    let pace = 1, held = null, spin = { yaw: 0, pitch: 0 }, swungFrom, swing = 0;

    function camera() {
      const good = cameraAt(jet, step, progress, again);
      const to = { ...good, yaw: good.yaw + spin.yaw, pitch: good.pitch + spin.pitch };
      return swing ? mixCamera(to, swungFrom, swing * swing * (3 - 2 * swing)) : to;
    }

    // angle: how far from the good angle to end up; not at all, unless showing the same Step again.
    function goTo(n, angle = { yaw: 0, pitch: 0 }, repeat = false) {
      const turned = spin.yaw || spin.pitch || swing;
      swungFrom = camera(); step = n; progress = 0; look = LOOK; pace = 1; held = null; tip = null; again = repeat;
      spin = angle;
      swungFrom.yaw -= 360 * Math.round((swungFrom.yaw - cameraAt(jet, n, 0, again).yaw - spin.yaw) / 360); // the short way round
      swing = turned && pressedPlay && !waitsForThrow() ? 1 : 0; // only a running loop can swing it back
    }

    // With reduced motion on, reaching the Throw does not set it off; only "Throw it" does.
    const waitsForThrow = () => step === last && matchMedia('(prefers-reduced-motion: reduce)').matches;

    function paint() {
      draw(foldModel(jet, step, progress), camera());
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
      if (shown !== step) { // on a phone a long timeline scrolls, so keep this Step in view
        shown = step;
        const line = $('.timeline'), at = segments[step];
        line.scrollTo({ left: at.offsetLeft - line.offsetLeft - (line.clientWidth - at.offsetWidth) / 2 });
      }
      showAgain.disabled = ready;
      showAgain.hidden = step === last; // "Throw again" does it there
      $('.another').hidden = !another || step !== last || progress < 1;
      tips.hidden = step !== last;
      tipButtons.forEach((b, i) => { b.ariaPressed = tip === trim[i]; });
      const does = playing ? 'pause' : step !== last || (progress > 0 && progress < 1) ? 'play' : progress ? 'throwAgain' : 'throwIt';
      play.querySelector('span').textContent = step === last ? words[does] : '';
      if (play.ariaLabel !== words[does]) {
        play.ariaLabel = words[does];
        play.querySelector('path').setAttribute('d', ICONS[does] ?? ICONS.play);
      }
    }

    // A Fold that opens again lands twice: once shut, once open. Only paper pressed shut gets the sound of a crease.
    const landings = () => { const { via } = jet.steps[step]; return via ? [via.at, 1] : [1]; };
    function land(at) {
      const { crease, via } = jet.steps[step];
      if (crease && !(via && at === 1)) sound.fold(); else sound.turn();
    }

    // Moves the Step on, or back, and lets it be heard. Jumps to another Step do not come through here, so are silent.
    // rate: progress a second, to start the sound of a Fold just ahead of its landing; none while the paper is held.
    function moveTo(there, rate = 0) {
      const now = performance.now(), passed = Math.min(0.05, Math.max(0.008, (now - moved) / 1000)), { flight } = jet.steps[step];
      if (flight) sound.whoosh(Math.max(0, flownAt(flight, there).forward - flownAt(flight, progress).forward) / passed); // not while drawn back
      else {
        for (const at of rate ? landings() : []) {
          const cue = at - sound.lead * rate;
          if (progress < cue && there >= cue) land(at);
        }
      }
      moved = now; progress = there;
    }

    // Seconds since the last frame. A long gap means the page was hidden; carry on from where it was instead of leaping ahead.
    function sinceLast(now) {
      const passed = Math.min(0.05, (now - before) / 1000);
      before = now;
      swing = Math.max(0, swing - passed / SWING);
      return passed;
    }

    function tick(now) {
      const passed = sinceLast(now);
      const rate = pace / jet.steps[step].seconds;
      if (look > 0) look -= passed; else moveTo(Math.min(1, progress + passed * rate), rate);
      if (progress >= 1) {
        if (step === last || pauses.checked) stop();
        else { goTo(step + 1); playing = !waitsForThrow(); }
      }
      paint();
      if (playing) frame = requestAnimationFrame(tick);
    }

    // The only way a loop begins, so there is never more than one.
    function animate(loop) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(now => { before = now; loop(now); });
    }

    function start() {
      held = null;
      if (!playing) animate(tick);
      playing = true;
    }

    function stop() { playing = false; cancelAnimationFrame(frame); sound.hush(); }

    // The part of the Step the paper can be dragged through: all of it, or one way of a Fold that opens again.
    function stretch() {
      const { via } = jet.steps[step];
      return !via ? [0, 1] : progress < via.at ? [0, via.at] : [via.at, 1];
    }

    hands($('.stage'), {
      grabs() {
        if (!draw.project) return []; // no 3D, no paper
        const whole = foldModel(jet, step, stretch()[0]).guides;
        return foldModel(jet, step, progress).guides.map(({ path }, i) =>
          ({ dot: draw.project(path[0]), path: whole[i].path.map(draw.project) }));
      },
      hold() {
        stop();
        swungFrom = camera(); swing = 1; // the view holds still, so the paper stays under the finger
        held = stretch(); ready = false; look = 0; pace = 1;
        paint();
      },
      fold(along) {
        if (!held) return; // play has taken over
        moveTo(mix(...held, along));
        paint();
      },
      letGo() {
        if (!held) return;
        const [from, to] = held, { via } = jet.steps[step];
        // A Fold that opens again falls open by itself, whichever way it was going.
        const end = from > 0 || (progress - from) / (to - from) > DONE ? 1 : 0;
        const speed = via && end ? 0.5 : 2; // Steps per second
        held = null;
        if (!end) look = LOOK;
        else { // let go so late that the landing is already due
          const next = landings().find(at => at >= progress);
          if (progress >= next - sound.lead * speed) land(next);
        }
        animate(function settle(now) {
          const passed = sinceLast(now) * speed;
          moveTo(end ? Math.min(1, progress + passed) : Math.max(0, progress - passed), end ? speed : 0);
          paint();
          if (progress !== end || swing) frame = requestAnimationFrame(settle);
        });
      },
      spin(x, y) {
        // The view of a flight is set so that all of it can be drawn; the Jet can be turned round once it has landed.
        if (step === last && progress < 1) return;
        // Turn it from where it is seen now, which part-way through a swing is not yet where it was going.
        const good = cameraAt(jet, step, progress, again), seen = camera();
        const yaw = seen.yaw + x * 0.4, pitch = Math.min(170, Math.max(0, seen.pitch - y * 0.4));
        spin = { yaw: yaw - good.yaw, pitch: pitch - good.pitch };
        swungFrom = { ...swungFrom, yaw, pitch };
        paint();
      },
    });

    function toggle() {
      if (playing) stop();
      else {
        let hold = false;
        ready = false; pressedPlay = true;
        if (progress === 1 && step === last) { goTo(last, undefined, true); look = 0; }
        else if (progress === 1) { goTo(step + 1); hold = waitsForThrow(); }
        if (!hold) start();
      }
      paint();
    }

    play.onclick = toggle;
    showAgain.onclick = () => {
      pressedPlay = true;
      sound.hush();
      goTo(step, spin); // the Learner may have turned it to match their own sheet
      pace = SLOW;
      start();
      paint();
    };
    segments.forEach((s, i) => s.onclick = () => {
      sound.hush();
      goTo(i); ready = false;
      if (waitsForThrow() || !pressedPlay) stop(); // stop, as a Fold let go of may still be finishing
      else start();
      paint();
    });
    function onKey(e) {
      if (e.code === 'Space' && !e.repeat && !e.target.closest('button, input')) { e.preventDefault(); toggle(); }
    }
    addEventListener('keydown', onKey);
    const sizes = new ResizeObserver(paint);
    sizes.observe($('.stage'));

    // The only way out. Whatever would carry on without the Theatre is stopped here.
    $('.back').onclick = $('.another').onclick = () => {
      stop();
      removeEventListener('keydown', onKey);
      sizes.disconnect();
      draw.close?.();
      leave();
    };
    paint();
  };
}
