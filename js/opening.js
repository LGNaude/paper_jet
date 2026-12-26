// The opening screen: every finished Jet flying in its own style. Choosing one opens it in the Theatre.
{
  const APART = 0.7; // seconds between one Jet setting off and the next, so they do not fly in step
  const LENGTH = 300; // millimetres, a little more than the longest Jet
  const HURRY = 4; // how many times faster a Jet flies while it is out of sight, so the sky is not empty for long

  const CLOSEST = 0.65; // of the Throw's own height shown at least, as the pictures here are small

  // Shows one Jet flying its Throw over and over. Returns stop().
  function fly(sky, jet, delay) {
    const last = jet.steps.length - 1, { seconds, camera: rest } = jet.steps[last];
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const draw = stage(sky, { back: jet.back, picture: '', no3d: words.no3dHere });
    let progress = 0, wait = delay, before, frame;

    // Draws the Jet, and says whether it has flown out of sight.
    function paint() {
      const camera = cameraAt(jet, last, progress, true);
      // As close as the picture's shape allows with the Throw's own width still in it.
      const closer = Math.min(1, Math.max(CLOSEST, sky.clientHeight / sky.clientWidth)), fit = camera.fit * closer;
      draw(foldModel(jet, last, progress), { ...camera, fit });
      const halfWidth = fit * sky.clientWidth / Math.min(sky.clientWidth, sky.clientHeight) / 2;
      return Math.abs(camera.at[1] - rest.at[1]) > halfWidth + LENGTH;
    }
    function tick(now) {
      const passed = Math.min(0.05, (now - (before ?? now)) / 1000); // after the page was hidden, carry on from where it was
      before = now;
      const gone = paint();
      if (wait > 0) wait -= passed; else progress = (progress + passed * (gone ? HURRY : 1) / seconds) % 1;
      frame = requestAnimationFrame(tick);
    }
    // With reduced motion on, the Jet rests in view. The setting can be changed while the page is open.
    function begin() {
      cancelAnimationFrame(frame);
      progress = 0; before = undefined;
      if (still.matches) paint(); else frame = requestAnimationFrame(tick);
    }

    const sizes = new ResizeObserver(paint);
    sizes.observe(sky);
    still.addEventListener('change', begin);
    begin();
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      still.removeEventListener('change', begin);
      draw.close?.();
    };
  }

  // jets: the finished ones, in the order shown. The first is where to start.
  globalThis.opening = function opening(root, jets) {
    document.title = words.title;
    root.className = 'opening';
    root.innerHTML = `
      <header><h1 tabindex="-1"></h1><p></p></header>
      <ul role="list">${jets.map(() => '<li><button><strong></strong><span class="flies"></span><span class="hard"></span><span class="sky"></span></button></li>').join('')}</ul>
      <details><summary></summary>${jets.map(() => '<p></p>').join('')}<p></p></details>`;
    const $ = selector => root.querySelector(selector);
    $('h1').textContent = words.pickAJet;
    $('header p').textContent = words.youNeed;
    $('summary').textContent = words.credits;

    const credits = root.querySelectorAll('details p');
    credits[jets.length].textContent = words.ourOwn;
    const stops = [...root.querySelectorAll('li button')].map((button, i) => {
      const jet = jets[i], text = words.jets[jet.id];
      button.querySelector('strong').textContent = text.name;
      button.querySelector('.flies').textContent = text.flies;
      button.querySelector('.hard').textContent = words.difficulty[jet.difficulty];
      if (i === 0) {
        const badge = Object.assign(document.createElement('span'), { className: 'start', textContent: words.startHere });
        button.querySelector('strong').after(badge);
      }
      credits[i].textContent = text.credit;
      button.onclick = () => {
        stops.forEach(stop => stop());
        theatre(root, jet, { another: jets.length > 1, leave() { opening(root, jets); arrive(); } });
        arrive();
      };
      return fly(button.querySelector('.sky'), jet, i * APART);
    });

    // Each screen replaces the other, so start at its top and let a screen reader say where the Learner is now.
    function arrive() { scrollTo(0, 0); root.querySelector('h1').focus(); }
  };
}
