// The Theatre: plays a Jet's Steps on the stage, with captions, a play control and a timeline.
{
  const ICONS = { play: 'M6 3l15 9-15 9z', pause: 'M5 3h5v18H5zM14 3h5v18h-5z', startAgain: 'M12 5V1L6 6l6 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z' };
  const LOOK = 1; // seconds the paper holds still at the start of a Step, so the crease and arrow can be seen first
  const SLOW = 0.4; // how fast "Show me again" plays, against 1 for normal
  const SWING = 0.6; // seconds the camera takes to swing back after the Learner has spun or folded the paper
  const DONE = 0.7; // let go of the paper further on than this and the Fold finishes itself; before it, it falls back open
  const mix = (a, b, t) => a + (b - a) * t;

  const mixCamera = (from, to, k) => ({ yaw: mix(from.yaw, to.yaw, k), pitch: mix(from.pitch, to.pitch, k), fit: mix(from.fit, to.fit, k), at: from.at.map((v, i) => mix(v, to.at[i], k)) });

  // The camera settles before the Fold finishes, so the end of each Fold is seen from a still angle.
  function cameraAt(jet, step, progress) {
    const from = step ? jet.steps[step - 1].camera : jet.startCamera, to = jet.steps[step].camera;
    const t = Math.min(1, progress * 1.6), k = t * t * (3 - 2 * t);
    return mixCamera(from, to, k);
  }

  globalThis.theatre = function theatre(root, jet) {
    const text = words.jets[jet.id], last = jet.steps.length - 1;
    document.title = `${text.name} | ${words.title}`;
    root.className = 'theatre';
    root.innerHTML = `
      <header><h1></h1></header>
      <div class="stage"></div>
      <div class="caption" aria-live="polite" aria-atomic="true"><p class="count"></p><h2></h2><p class="why"></p></div>
      <div class="controls">
        <button class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button>
        <button class="again"></button>
        <div class="timeline" role="group">${jet.steps.map(() => '<button><i><b></b></i><span></span></button>').join('')}</div>
        <label><input type="checkbox" checked><span></span></label>
      </div>`;
    const $ = selector => root.querySelector(selector);
    const play = $('.play'), again = $('.again'), pauses = $('input'), segments = [...root.querySelectorAll('.timeline button')];
    $('h1').textContent = text.name;
    $('.timeline').ariaLabel = words.timeline;
    again.textContent = words.showAgain;
    $('label span').textContent = words.pauseAfterStep;
    segments.forEach((s, i) => {
      s.ariaLabel = words.stepButton(i + 1, text.steps[i].does);
      s.querySelector('span').textContent = text.steps[i].short;
    });
    const draw = stage($('.stage'), { back: jet.back, picture: text.picture, no3d: words.no3d });

    // ready: before the first Step, saying which paper to use. pressedPlay: until then, nothing moves.
    let step = 0, progress = 0, playing = false, ready = true, pressedPlay = false, look = LOOK, frame, before, captioned;

    // pace: 1, or SLOW while showing a Step again. held: while the Learner has hold of the paper, the stretch of the
    // Step they can fold, as progress. spin: how far they have spun it, in degrees. The camera swings from where it was
    // (swungFrom) to where it should be as swing goes from 1 to 0.
    let pace = 1, held = null, spin = { yaw: 0, pitch: 0 }, swungFrom, swing = 0;

    function camera() {
      const good = cameraAt(jet, step, progress);
      const to = { ...good, yaw: good.yaw + spin.yaw, pitch: good.pitch + spin.pitch };
      return swing ? mixCamera(to, swungFrom, swing * swing * (3 - 2 * swing)) : to;
    }

    // angle: how far from the good angle to end up; not at all, unless showing the same Step again.
    function goTo(n, angle = { yaw: 0, pitch: 0 }) {
      swungFrom = camera(); step = n; progress = 0; look = LOOK; pace = 1; held = null;
      spin = angle;
      swungFrom.yaw -= 360 * Math.round((swungFrom.yaw - cameraAt(jet, n, 0).yaw - spin.yaw) / 360); // the short way round
      swing = pressedPlay ? 1 : 0;
    }

    function paint() {
      draw(foldModel(jet, step, progress), camera());
      const caption = ready ? text.ready : text.steps[step];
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
      again.disabled = ready;
      const does = playing ? 'pause' : step === last && progress === 1 ? 'startAgain' : 'play';
      if (play.ariaLabel !== words[does]) {
        play.ariaLabel = words[does];
        play.querySelector('path').setAttribute('d', ICONS[does]);
      }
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
      if (look > 0) look -= passed; else progress += passed * pace / jet.steps[step].seconds;
      if (progress >= 1) {
        if (step === last || pauses.checked) { progress = 1; playing = false; }
        else goTo(step + 1);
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
        cancelAnimationFrame(frame);
        swungFrom = camera(); swing = 1; // the view holds still, so the paper stays under the finger
        held = stretch(); playing = ready = false; look = 0; pace = 1;
        paint();
      },
      fold(along) {
        if (!held) return; // play has taken over
        progress = mix(...held, along);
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
        animate(function settle(now) {
          const passed = sinceLast(now) * speed;
          progress = end ? Math.min(1, progress + passed) : Math.max(0, progress - passed);
          paint();
          if (progress !== end || swing) frame = requestAnimationFrame(settle);
        });
      },
      spin(x, y) {
        // Turn it from where it is seen now, which part-way through a swing is not yet where it was going.
        const good = cameraAt(jet, step, progress), seen = camera();
        const yaw = seen.yaw + x * 0.4, pitch = Math.min(170, Math.max(0, seen.pitch - y * 0.4));
        spin = { yaw: yaw - good.yaw, pitch: pitch - good.pitch };
        swungFrom = { ...swungFrom, yaw, pitch };
        paint();
      },
    });

    function toggle() {
      if (playing) { playing = false; cancelAnimationFrame(frame); }
      else {
        ready = false; pressedPlay = true;
        if (progress === 1) goTo(step === last ? 0 : step + 1);
        start();
      }
      paint();
    }

    play.onclick = toggle;
    again.onclick = () => {
      pressedPlay = true;
      goTo(step, spin); // the Learner may have turned it to match their own sheet
      pace = SLOW;
      start();
      paint();
    };
    segments.forEach((s, i) => s.onclick = () => {
      goTo(i); ready = false;
      if (pressedPlay) start(); else cancelAnimationFrame(frame); // a Fold let go of may still be finishing
      paint();
    });
    addEventListener('keydown', e => {
      if (e.code === 'Space' && !e.repeat && !e.target.closest('button, input')) { e.preventDefault(); toggle(); }
    });
    new ResizeObserver(paint).observe($('.stage'));
    paint();
  };
}
