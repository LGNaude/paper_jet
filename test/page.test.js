// The page as a Learner meets it: opened from disk in a real browser.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { openPage, until, sleep } = require('./browser.js');

const SILENT = 0.0005, AUDIBLE = 0.005; // about -66 and -46 decibels
const URL_ON_DISK = pathToFileURL(join(__dirname, '..', 'index.html')).href;

async function atOpening(options, check) {
  const page = await openPage(URL_ON_DISK, options);
  // Everything is found the way a Learner or a screen reader finds it: by name, role and announced text.
  const button = name => `[...document.querySelectorAll('button')].find(b => (b.ariaLabel ?? b.textContent).startsWith('${name}'))`;
  const learner = {
    ...page,
    sees: name => page.run(`!!${button(name)}`),
    click: name => page.run(`${button(name)}.click()`),
    // A real click, which lands on whatever is on top.
    tap: async name => page.drag([await page.run(`(() => { const b = ${button(name)}; b.scrollIntoView({ block: 'nearest' });
      const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`)]),
    focused: () => page.run(`document.activeElement.ariaLabel ?? document.activeElement.textContent`),
    tabTo: async name => { for (let i = 0; i < 20 && !(await page.run(`document.activeElement === ${button(name)}`)); i++) await page.press('Tab'); },
    // As if more Jets were finished: the Dart again, under other names and colours. Seen on the next visit to the opening screen.
    addJets: names => page.run(`${JSON.stringify(names)}.forEach((name, i) => {
      jets.push({ ...classicDart, id: name, back: [[.3, .7, .4], [.6, .4, .8], [.95, .7, .2]][i] });
      words.jets[name] = { ...words.jets['classic-dart'], name };
    })`),
    announced: () => page.run(`document.querySelector('[aria-live]').innerText`),
    togglePause: () => page.run(`document.querySelector('input[type=checkbox]').click()`),
    untilPaused: () => until(async () => !(await page.run(`!!${button('Pause')}`)), 'the pause after a Step', 15000),
    // The red dots to take hold of and the arrows showing where each one goes, in the order they are drawn.
    dots: () => page.run(`[...document.querySelectorAll('.stage circle')].map(c => { const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })`),
    arrows: () => page.run(`(() => { const { x, y } = document.querySelector('.stage').getBoundingClientRect();
      return [...document.querySelectorAll('.arrow:not(.under)')].map(a => [...a.points].map(p => [p.x + x, p.y + y])); })()`),
    sound: () => page.run(`document.querySelector('[role=switch]').innerText`),
    // Taps whatever the page sends to the speakers. Call it before the first press.
    listen: () => page.run(`(() => { const { connect } = AudioNode.prototype; window.heard = [];
      AudioNode.prototype.connect = function (to, ...rest) {
        if (to instanceof AudioDestinationNode) { const tap = this.context.createAnalyser(); tap.fftSize = 1024; connect.call(this, tap); heard.push(tap); }
        return connect.call(this, to, ...rest);
      }; })()`),
    // The loudest moment (RMS, full scale is 1) in the next so many milliseconds.
    loudest: ms => page.run(`(async () => { const wave = new Float32Array(1024); let most = 0;
      for (const end = performance.now() + ${ms}; performance.now() < end; await new Promise(r => setTimeout(r, 15)))
        for (const tap of heard) { tap.getFloatTimeDomainData(wave); most = Math.max(most, Math.hypot(...wave) / 32); }
      return most; })()`),
    // Gives a sound a moment to fade, however busy the computer is, but not long enough for a Fold to run its course.
    untilQuiet: what => until(async () => await learner.loudest(300) < SILENT, what, 1000),
    // How many frames of animation are asked for in five frames' time.
    frames: () => page.run(`(async () => {
      const ask = window.requestAnimationFrame; let asked = 0;
      window.requestAnimationFrame = f => { asked++; return ask(f); };
      for (let i = 0; i < 5; i++) await new Promise(ask);
      window.requestAnimationFrame = ask;
      return asked;
    })()`),
    // The stage alone. The browser does not always draw the page's background exactly the same way twice.
    stagePicture: async () => page.screenshot(await page.run(`(() => { const { x, y, width, height } = document.querySelector('.stage').getBoundingClientRect(); return { x, y, width, height }; })()`)),
    folded: step => page.run(`parseFloat(document.querySelectorAll('.timeline b')[${step - 1}].style.width) / 100`),
  };
  try {
    await check(learner);
    assert.deepEqual(page.errors, []);
    assert.deepEqual(page.requests.filter(u => !/^(file|data|about):/.test(u)), [], 'needs no internet');
  } finally { await page.close(); }
}

const REDUCED = { flags: ['--force-prefers-reduced-motion'] };

// Most checks are about the Theatre, so they start by choosing the Dart.
const withPage = (options, check) => atOpening(options, async page => { await page.tap('Classic Dart'); await check(page); });

// For checks that listen. The Dart is chosen by script, so the Learner has not pressed anything yet.
const withSound = check => atOpening({}, async page => { await page.listen(); await page.click('Classic Dart'); await check(page); });

// Three browsers at a time: each check has its own, and playing the Dart takes as long as it takes.
describe('page', { concurrency: 3 }, () => {

test('opens on the finished Jets, and tapping one opens its first Step', () => atOpening({}, async page => {
  const jets = await page.run(`[...document.querySelectorAll('li')].map(li => li.innerText)`);
  assert.equal(jets.length, 2, 'only finished Jets');
  for (const says of [/Classic Dart/, /fast and straight/, /Easy/, /Start here/i]) assert.match(jets[0], says);
  for (const says of [/Nakamura Lock/, /Glides smoothly/, /harder/]) assert.match(jets[1], says);
  assert.doesNotMatch(jets[1], /Start here/i);
  assert.ok(await page.frames() > 0, 'the Jet is flying');
  await page.tap('Classic Dart');
  assert.equal(await page.frames(), 0, 'and stops once the Theatre opens');
  assert.match(await page.announced(), /A4/);
  assert.ok(await page.sees('Step 7'));
  await page.tap('Play');
  assert.match(await page.announced(), /Step 1 of 7/);
}));

test('credits say where the designs come from', () => atOpening({}, async page => {
  const credit = () => page.run(`[...document.querySelectorAll('p')].find(p => /Fold.N Fly/.test(p.textContent)).checkVisibility()`);
  assert.equal(await credit(), false);
  for (let i = 0; i < 9 && !/^Who designed/.test(await page.focused()); i++) await page.press('Tab');
  await page.press('Enter');
  assert.equal(await credit(), true);
}));

test('Jets fly on the opening screen, and hold still with reduced motion on', async () => {
  const pictures = async page => { const seen = new Set(); for (let i = 0; i < 6; i++) { seen.add(await page.screenshot()); await sleep(200); } return seen.size; };
  await atOpening({}, async page => assert.ok(await pictures(page) > 3, 'flying'));
  await atOpening(REDUCED, async page => assert.equal(await pictures(page), 1, 'still'));
});

test('goes in, out and in again from the keyboard, leaving nothing running behind', () => atOpening(REDUCED, async page => {
  await page.tabTo('Classic Dart');
  for (const visit of ['first', 'second']) {
    await page.press('Enter');
    assert.equal(await page.focused(), 'Classic Dart', 'lands on the heading');
    assert.match(await page.run(`document.getElementById(document.activeElement.getAttribute('aria-describedby')).innerText`), /A4/);
    await page.press(' ', 'Space');
    assert.ok(await page.sees('Pause'), `${visit} visit: the space bar plays`);
    await page.run(`window.old = document.querySelector('canvas').getContext('webgl')`);
    await page.tabTo('All jets');
    await page.press('Enter');
    assert.match(await page.focused(), /Pick a jet/);
    assert.equal(await page.run(`document.title`), 'Paper Jets');
    assert.equal(await page.run(`old.isContextLost()`), true, 'gives its drawing context back');
    await page.press(' ', 'Space');
    assert.equal(await page.frames(), 0, 'nothing is still being animated');
    await page.run(`window.old = document.querySelector('canvas').getContext('webgl')`);
    await page.tabTo('Classic Dart');
  }
  await page.press('Enter');
  assert.equal(await page.run(`old.isContextLost()`), true, 'so do the flying Jets');
}));

test('can leave while the paper is being held', () => withPage({}, async page => {
  await page.click('Step 2');
  const [path] = await page.arrows();
  const drop = await page.drag([path[0], path[17]], { hold: true });
  await page.tabTo('All jets');
  await page.press('Enter');
  await drop();
  await page.tap('Classic Dart');
  assert.match(await page.announced(), /A4/);
  assert.equal(await page.folded(1), 0);
}));

test('offers another Jet after the Throw, once there is one', () => atOpening(REDUCED, async page => {
  await page.run('jets.length = 1');
  await page.tap('Classic Dart');
  const offered = () => page.run(`[...document.querySelectorAll('button')].some(b => b.textContent === 'Fold another jet' && b.checkVisibility())`);
  const land = async () => { await page.click('Step 7'); assert.equal(await offered(), false); await page.click('Throw it'); await page.untilPaused(); };
  await land();
  assert.equal(await offered(), false, 'the Dart is the only Jet');
  await page.addJets(['Second Jet']);
  await page.tap('All jets');
  await page.tap('Second Jet');
  assert.equal(await page.focused(), 'Second Jet');
  await land();
  assert.equal(await offered(), true);
  await page.tap('Fold another jet');
  assert.ok(await page.sees('Second Jet') && await page.sees('Classic Dart'));
}));

test('holds still and says what paper to use until the Learner presses play', () => withPage({}, async page => {
  assert.match(await page.announced(), /A4/);
  assert.match(await page.announced(), /short edge/);
  const before = await page.screenshot();
  await page.click('Step 3');
  const jumped = await page.screenshot();
  await sleep(500);
  assert.equal(await page.screenshot(), jumped, 'a jump before play does not start the paper moving');
  assert.notEqual(jumped, before);
}));

test('plays the whole Dart from the keyboard, pausing after each Step', () => withPage({}, async page => {
  for (let i = 0; i < 20 && !(await page.run(`document.activeElement.ariaLabel === 'Play'`)); i++) await page.press('Tab');
  const pictures = new Set([await page.screenshot()]), sentences = new Set();
  for (let step = 1; step <= 7; step++) {
    await page.press('Enter');
    assert.ok(await page.sees('Pause'), `Step ${step} is playing`);
    assert.match(await page.announced(), new RegExp(`Step ${step} of 7`));
    sentences.add(await page.announced());
    await page.untilPaused();
    assert.match(await page.announced(), new RegExp(`Step ${step} of 7`), 'waits at the end of the Step');
    pictures.add(await page.screenshot());
  }
  assert.equal(sentences.size, 7);
  assert.equal(pictures.size, 8, 'the paper looks different after every Step');
  assert.ok(await page.sees('Throw again'));
}));

test('shows the crease and arrow on still paper before each Step folds', () => withPage({}, async page => {
  await page.click('Step 2');
  const still = await page.run(`document.querySelector('.stage svg').innerHTML`);
  await page.click('Play');
  await sleep(300);
  assert.ok(await page.sees('Pause'));
  assert.equal(await page.run(`document.querySelector('.stage svg').innerHTML`), still, 'waits a moment before folding');
  await page.untilPaused();
  assert.notEqual(await page.run(`document.querySelector('.stage svg').innerHTML`), still);
}));

test('the space bar plays and pauses, however fast it is pressed', () => withPage({}, async page => {
  await page.press(' ', 'Space');
  assert.ok(await page.sees('Pause'));
  await page.press(' ', 'Space');
  assert.ok(await page.sees('Play'));
  await page.run(`for (let i = 0; i < 9; i++) document.querySelector('.play').click()`);
  const loops = await page.frames() / 5;
  assert.ok(loops <= 1.2, `${loops} animations are running at once`);
}));

test('plays straight through when the pause is switched off', () => withPage({}, async page => {
  await page.togglePause();
  await page.click('Play');
  await until(async () => /Step 3 of 7/.test(await page.announced()), 'Step 3', 15000);
  await page.click('Pause');
  await sleep(100);
  const held = await page.screenshot();
  await sleep(300);
  assert.equal(await page.screenshot(), held, 'pausing mid-Step holds the paper still');
}));

test('the timeline jumps to a Step and shows progress', () => withPage({}, async page => {
  const progress = () => page.run(`[...document.querySelectorAll('[aria-label^="Step"] b')].map(b => b.getBoundingClientRect().width / b.parentElement.getBoundingClientRect().width)`);
  assert.deepEqual(await progress(), [0, 0, 0, 0, 0, 0, 0]);
  await page.click('Play');
  await page.click('Step 5');
  assert.match(await page.announced(), /Step 5 of 7/);
  await page.untilPaused();
  assert.deepEqual((await progress()).map(Math.round), [1, 1, 1, 1, 1, 0, 0]);
}));

test('"Show me again" replays the current Step, clearly slower', () => withPage({}, async page => {
  const playing = async name => { const from = Date.now(); await page.click(name); await page.untilPaused(); return Date.now() - from; };
  await page.click('Step 6');
  const normal = await playing('Play'), again = await playing('Show me again');
  assert.ok(again > normal * 1.6, `took ${again} ms, against ${normal} ms`);
  assert.match(await page.announced(), /Step 6 of 7/);
  assert.equal(await page.folded(6), 1);
  const { length } = await page.dots();
  assert.equal(length, 0, 'nothing left to fold');

  await page.click('Show me again');
  const [[x, y]] = await page.dots();
  await page.drag([[x, y], [x, y - 1]]);
  await until(async () => await page.folded(6) === 0, 'the paper to fall open', 3000);
  const after = await playing('Play');
  assert.ok(again > after * 1.6, `back to normal speed after a drag, but took ${after} ms`);
}));

// Steps 2 and 3 share one camera, so any turning seen here comes from the spin.
test('a spun view stays put through "Show me again" and a pause', () => withPage({}, async page => {
  const moved = (a, b) => Math.max(...a[0].map((p, i) => Math.hypot(p[0] - b[0][i][0], p[1] - b[0][i][1])));
  await page.click('Step 3');
  await page.drag([[60, 120], [560, 120]]);
  const spun = await page.arrows();
  await page.click('Show me again');
  for (let i = 0; i < 6; i++) { await sleep(100); assert.ok(moved(spun, await page.arrows()) < 2, 'does not whirl round'); }
  await page.click('Pause');

  await page.click('Step 3'); // swings back to the good angle, but is stopped on the way
  await page.click('Pause');
  await page.drag([[60, 120], [160, 120]]);
  const held = await page.arrows();
  await page.click('Play');
  await sleep(800);
  assert.ok(moved(held, await page.arrows()) < 2, 'stays where the Learner put it');
}));

test('jumping away stops a Fold that is finishing by itself', () => withPage({}, async page => {
  await page.drag([(await page.dots())[0], (await page.arrows())[0].at(-1)]);
  await page.click('Step 3');
  await sleep(500);
  assert.equal(await page.folded(3), 0, 'nothing moves before play');
}));

test('dragging empty space spins the paper, and the next Step returns to a good angle', () => withPage({}, async page => {
  const arrow = async () => JSON.stringify((await page.arrows())[0]);
  await page.click('Step 3');
  const good = await arrow();
  await page.click('Step 2');
  const still = await arrow();
  await page.drag([[60, 120], [160, 90], [260, 60]]);
  assert.equal(await page.folded(2), 0, 'spinning folds nothing');
  assert.notEqual(await arrow(), still);
  await page.click('Play');
  await sleep(1500);
  const before = await page.folded(2);
  assert.ok(before > 0 && before < 1, 'part-way through the Fold');
  await page.drag([[60, 120], [200, 120]]);
  assert.ok(await page.sees('Pause'), 'keeps folding while it is spun');
  await page.untilPaused();
  await page.press(' ', 'Space');
  await sleep(850); // the paper swings back while it holds still, before it folds
  assert.equal(await page.folded(3), 0);
  assert.equal(await arrow(), good);
}));

for (const [how, touch, size] of [['mouse', false, { width: 768, height: 600 }], ['touch', true, { width: 375, height: 553 }]]) {
  test(`every Step can be folded by hand in one quick movement, by ${how}`, () => withPage(size, async page => {
    for (let step = 1; step <= 6; step++) {
      await page.click(`Step ${step}`);
      const dots = await page.dots();
      assert.ok(dots.length, `Step ${step} has a dot to take hold of`);
      for (let i = 0; i < dots.length; i++) {
        await page.click(`Step ${step}`);
        await page.drag([dots[i], (await page.arrows())[i].at(-1)], { touch });
        await until(async () => await page.folded(step) === 1, `Step ${step} to finish folding`, 3000);
        assert.match(await page.announced(), new RegExp(`Step ${step} of 7`));
      }
    }
    assert.ok(await page.sees('Play'), 'on to the Throw');
  }));
}

test('the paper follows a slow drag, falls open if barely started and finishes if nearly done', () => withPage({}, async page => {
  await page.click('Step 2');
  const [path] = await page.arrows();
  // The same place on the way gives the same Fold, however it was reached.
  for (const [upTo, falls] of [[7, true], [17, false]]) {
    await page.click('Step 2');
    let drop = await page.drag([path[0], path[upTo]], { hold: true });
    const quick = await page.folded(2);
    assert.ok(Math.abs(quick - upTo / 20) < 0.03, `${quick} is where the pointer is`);
    const [x, y] = (await page.dots())[0];
    assert.ok(Math.hypot(x - path[upTo][0], y - path[upTo][1]) < 5, 'the dot is under the pointer');
    await drop();
    await until(async () => await page.folded(2) === (falls ? 0 : 1), falls ? 'the paper to fall open' : 'the Fold to finish', 3000);
    await page.click('Step 2');
    drop = await page.drag(path.slice(0, upTo + 1), { hold: true });
    assert.ok(Math.abs(await page.folded(2) - quick) < 0.01, 'slow and quick agree');
    await drop();
  }
}));

test('touching near a dot without really dragging folds nothing, however short the way', () => withPage({ width: 375, height: 553 }, async page => {
  await page.click('Step 6');
  const [[x, y]] = await page.dots(), tip = (await page.arrows())[0].at(-1), far = Math.hypot(tip[0] - x, tip[1] - y);
  const ahead = by => [x + (tip[0] - x) / far * by, y + (tip[1] - y) / far * by];
  await page.drag([ahead(25), ahead(27)], { touch: true });
  await until(async () => await page.folded(6) === 0, 'the paper to fall open', 3000);
  await sleep(700);
  assert.equal(await page.folded(6), 0);
}));

test('play takes over from a drag, and a drag takes over from play', () => withPage({}, async page => {
  await page.click('Step 2');
  const [path] = await page.arrows();
  const drop = await page.drag([path[0], path[8]], { hold: true });
  await page.press(' ', 'Space');
  assert.ok(await page.sees('Pause'));
  await page.untilPaused();
  await drop();
  assert.equal(await page.folded(2), 1);
  await page.click('Step 3');
  await sleep(200);
  await page.drag([(await page.dots())[0], (await page.arrows())[0].at(-1)]);
  assert.ok(await page.sees('Play'), 'the Learner is folding now');
  await until(async () => await page.folded(3) === 1, 'the Fold to finish', 3000);
}));

const SIZES = [[375, 667], [375, 553], [667, 375], [768, 1024], [1280, 800]];
for (const [width, height] of SIZES) {
  test(`the opening screen fits ${width} by ${height} with two Jets and with five`, () => atOpening({ width, height, ...REDUCED }, async page => {
    const check = async count => {
      const { cards, credits, ...seen } = await page.run(`(() => {
        const box = e => { const { left, right, top, bottom, width, height } = e.getBoundingClientRect(); return { left, right, top: top + scrollY, bottom: bottom + scrollY, width, height }; };
        return { cards: [...document.querySelectorAll('li button')].map(b => ({ ...box(b), sky: box(b.querySelector('canvas')), cut: b.scrollWidth > b.clientWidth })),
          credits: box(document.querySelector('summary')), sideways: document.documentElement.scrollWidth > ${width} };
      })()`);
      assert.equal(cards.length, count);
      assert.equal(seen.sideways, false, 'no sideways scrolling');
      cards.forEach((c, i) => {
        assert.ok(c.left >= 0 && c.right <= width && !c.cut, `Jet ${i + 1} fits across`);
        assert.ok(c.sky.height >= 130 && c.sky.width >= 200, `Jet ${i + 1} has room to fly: ${JSON.stringify(c.sky)}`);
        assert.ok(c.bottom <= credits.top, 'credits are clear of the Jets');
      });
      assert.ok(credits.height >= 48);
      if (height >= 800 && width > 1000) assert.ok(credits.bottom <= height, 'all in view without scrolling');
    };
    await check(2);
    await page.addJets(['The Buzz', 'Stunt Plane', 'Glider']);
    await page.tap('Classic Dart');
    await page.tap('All jets');
    await check(5);
    await page.tap('Nakamura Lock'); // the longest name
    assert.ok(await page.run(`document.querySelector('.sound').getBoundingClientRect().right <= ${width} && document.documentElement.scrollWidth <= ${width}`), 'a long name leaves room for the buttons');
    await page.tap('All jets');
    await page.tap('Glider');
    assert.equal(await page.focused(), 'Glider');
    assert.equal(await page.run('scrollY'), 0);
    await page.click('Step 7');
    await page.click('Throw it');
    await page.untilPaused();
    const offer = await page.run(`(() => { const r = [...document.querySelectorAll('button')].find(b => b.textContent === 'Fold another jet').getBoundingClientRect();
      return r.height >= 48 && r.left >= 0 && r.right <= ${width} && r.bottom <= innerHeight; })()`);
    assert.ok(offer, '"Fold another jet" fits too');
  }));
}

for (const [jet, ...steps] of [['Classic Dart', 'Step 5', 'Step 7'], ['Nakamura Lock', 'Step 1', 'Step 4', 'Step 8', 'Step 10']]) for (const [width, height] of SIZES) {
  test(`the ${jet} fits ${width} by ${height} with controls big enough for busy hands`, () => atOpening({ width, height }, async page => {
    await page.tap(jet);
    const heights = new Set();
    for (const go of [...steps, 'It dived', 'It stalled', 'It turned']) {
    await page.click(go);
    // A long timeline scrolls on a phone, so only the Step being shown has to be in view.
    const problems = await page.run(`[...document.querySelectorAll('button:not(.timeline button:not([aria-current])), label')].filter(e => e.checkVisibility()).map(e => [e.ariaLabel ?? e.textContent, e.getBoundingClientRect()])
      .filter(([, r]) => r.height < 48 || r.width < 44 || r.left < 0 || r.right > ${width} || r.bottom > innerHeight).map(([n, r]) => n + JSON.stringify(r))`);
    assert.deepEqual(problems, [], go);
    assert.ok(await page.run(`document.documentElement.scrollWidth <= ${width}`), 'no sideways scrolling');
    assert.ok(await page.run(`document.querySelector('canvas').clientHeight >= 190`), 'the paper has room');
    assert.ok(await page.run(`document.querySelector('.why').getBoundingClientRect().bottom <= document.querySelector('.controls').getBoundingClientRect().top`), `${go}: the words clear the controls`);
    heights.add(await page.run(`document.querySelector('.stage').clientHeight`));
    }
    assert.equal(heights.size, 1, 'the paper does not jump about when the words change');
    await page.tap('Sound');
    assert.ok(await page.sound() === 'Sound off', 'nothing lies over the sound button');
    assert.deepEqual(await page.run(`(() => { const b = document.querySelector('[role=switch]').getBoundingClientRect(), text = document.createRange();
      return [...document.querySelectorAll('h1, .count, h2')].filter(e => { text.selectNodeContents(e); const a = text.getBoundingClientRect(); return a.right > b.left && a.top < b.bottom; }).map(e => e.textContent); })()`), [], 'nor it over the words');
  }));
}

test('the Nakamura Lock can be folded by hand, replayed, paused, spun, heard and thrown', () => atOpening({ width: 768, height: 600 }, async page => {
  await page.listen();
  await page.tap('Nakamura Lock');
  for (const step of [1, 2, 3, 4, 5, 7, 8, 9]) {
    await page.click(`Step ${step}`);
    const landing = page.loudest(1200);
    await page.drag([(await page.dots())[0], (await page.arrows())[0].at(-1)]);
    await until(async () => await page.folded(step) === 1, `Step ${step} to finish folding`, 3000);
    assert.ok(await landing > AUDIBLE, `Step ${step} is heard`);
  }
  await page.click('Step 6');
  assert.equal((await page.dots()).length, 0, 'turning it over folds nothing');
  const under = await page.stagePicture();
  await page.click('Play');
  await page.untilPaused();
  assert.notEqual(await page.stagePicture(), under, 'but it does turn over');

  await page.click('Step 5');
  await page.untilPaused();
  await page.click('Show me again');
  await until(async () => { const now = await page.folded(5); return now > 0.3 && now < 0.9; }, 'the lock to lift', 6000);
  await page.click('Pause');
  const held = await page.folded(5), still = await page.stagePicture();
  await sleep(200);
  assert.equal(await page.folded(5), held, 'stays paused');
  await page.drag([[60, 120], [260, 120]]);
  assert.notEqual(await page.stagePicture(), still, 'spins');

  await page.click('Step 10');
  assert.match(await page.announced(), /gently/);
  await until(async () => await page.folded(10) > 0.25, 'the glide to start', 6000);
  assert.ok(await page.loudest(500) > SILENT, 'heard');
  await page.untilPaused();
  assert.ok(await page.sees('Throw again') && await page.sees('It dived') && await page.sees('It stalled'));
}));

test('the Throw flies fast and straight across the stage, and again when asked', () => withPage({}, async page => {
  await page.click('Step 7');
  assert.match(await page.announced(), /Pinch the body/);
  assert.match(await page.announced(), /hard/);
  // Follows the middle of the paper, as a share of the stage, for as long as it is in the air.
  const watch = name => page.run(`(async () => {
    const canvas = document.querySelector('canvas'), small = Object.assign(document.createElement('canvas'), { width: 160, height: 60 });
    const pen = small.getContext('2d', { willReadFrequently: true }), seen = [];
    [...document.querySelectorAll('button')].find(b => b.ariaLabel === '${name}').click();
    do {
      const time = await new Promise(requestAnimationFrame);
      pen.clearRect(0, 0, 160, 60); pen.drawImage(canvas, 0, 0, 160, 60);
      const { data } = pen.getImageData(0, 0, 160, 60);
      let n = 0, x = 0, y = 0;
      for (let i = 0; i < 9600; i++) if (data[i * 4 + 3] > 99) { n++; x += i % 160; y += Math.floor(i / 160); }
      seen.push({ time, n, x: x / n / 160, y: y / n / 60 });
    } while (document.querySelector('.play').ariaLabel === 'Pause');
    return seen;
  })()`);
  for (const name of ['Throw it', 'Throw again']) {
    const seen = await watch(name), gone = seen.findIndex(s => s.n === 0);
    assert.ok(gone > 0, 'it flies right off the stage');
    const farthestBack = seen.slice(0, gone).reduce((best, s, i) => s.x > seen[best].x ? i : best, 0);
    const flight = seen.slice(farthestBack, gone);
    assert.ok(flight.at(-1).time - flight[0].time < 1200, 'fast');
    assert.ok(flight[0].x - flight.at(-1).x > 0.4, 'across the stage');
    flight.forEach((s, i) => assert.ok(!i || s.x <= flight[i - 1].x + 0.01, 'never turns back'));
    const [a, b] = [flight[0], flight.at(-1)];
    for (const s of flight.filter(s => s.x > 0.2)) assert.ok(Math.abs(s.y - (a.y + (b.y - a.y) * (s.x - a.x) / (b.x - a.x))) < 0.08, 'straight');
    assert.ok(seen.at(-1).n > 0 && Math.abs(seen.at(-1).x - 0.5) < 0.1, 'comes back to rest in view');
    assert.ok(await page.sees('Throw again'));
  }
}));

test('the view stays put while the Dart flies, and can be spun once it has landed', () => withPage({}, async page => {
  await page.click('Step 7');
  assert.ok(!(await page.run(`[...document.querySelectorAll('button')].find(b => b.textContent === 'Show me again').checkVisibility()`)), '"Throw again" does it here');
  const before = await page.stagePicture();
  await page.drag([[60, 120], [260, 120]]);
  assert.equal(await page.stagePicture(), before);
  await page.click('Throw it');
  await page.untilPaused();
  const landed = await page.stagePicture();
  await page.drag([[60, 120], [260, 120]]);
  assert.notEqual(await page.stagePicture(), landed);
  await page.click('Throw again');
  await page.untilPaused();
  assert.equal(await page.stagePicture(), landed, 'back to the good angle');
}));

test('Trim tips say how to fix a Dart that dives, stalls or turns', () => withPage({}, async page => {
  assert.ok(!(await page.run(`document.querySelector('[aria-pressed]').checkVisibility()`)), 'only at the Throw');
  await page.click('Step 7');
  const how = await page.announced();
  for (const [name, fix] of [['It dived', /both wings up/], ['It stalled', /both wings down/], ['It turned', /wings match/]]) {
    await page.run(`[...document.querySelectorAll('button')].find(b => b.textContent === '${name}').focus()`);
    await page.press('Enter');
    assert.match(await page.announced(), fix);
    assert.equal(await page.run(`document.querySelector('[aria-pressed=true]').textContent`), name);
  }
  await page.press('Enter');
  assert.equal(await page.announced(), how, 'pressing a tip again brings back how to throw');
  await page.tap('It stalled');
  assert.match(await page.announced(), /both wings down/, 'nothing lies over the tips');
}));

async function holdsBeforeTheThrow(page, how) {
  assert.match(await page.announced(), /Step 7 of 7/, how);
  assert.ok(await page.sees('Throw it'), how);
  const still = await page.screenshot();
  await sleep(1300);
  assert.equal(await page.screenshot(), still, how);
}

test('with reduced motion, the Dart flies only when asked', () => withPage(REDUCED, async page => {
  assert.ok(await page.run(`matchMedia('(prefers-reduced-motion: reduce)').matches`));
  await page.click('Step 6');
  await page.click('Play');
  await page.untilPaused();
  await page.click('Play');
  await holdsBeforeTheThrow(page, 'after the last Fold');
  await page.click('Step 7');
  await holdsBeforeTheThrow(page, 'from the timeline');
  await page.click('Throw it');
  assert.ok(await page.sees('Pause'));
  await page.untilPaused();
  assert.ok(await page.sees('Throw again'));
}));

test('with reduced motion, playing straight through stops before the Throw', () => withPage(REDUCED, async page => {
  await page.togglePause();
  await page.click('Step 6');
  await page.click('Play');
  await page.untilPaused();
  await holdsBeforeTheThrow(page, 'playing straight through');
}));

test('each Fold makes one short sound as the paper lands, and is quiet otherwise', () => withSound(async page => {
  await page.click('Play'); // by script, so not a press by the Learner
  await until(async () => await page.folded(1) > 0.35, 'the paper to move');
  assert.ok(await page.loudest(800) < SILENT, 'no sound before the first press');
  await page.click('Pause');

  await page.press('Tab');
  assert.ok(await page.loudest(300) < SILENT, 'a press alone makes no sound');
  await page.click('Step 2'); // plays, now that play has been pressed
  assert.ok(await page.loudest(1800) < SILENT, 'quiet while the crease is shown and the paper sets off');
  assert.ok(await page.folded(2) > 0.1, 'though it is moving');
  await until(async () => await page.folded(2) > 0.9, 'the paper to land');
  const fold = await page.loudest(500);
  assert.ok(fold > AUDIBLE && fold < 0.2, `${fold} is soft but can be heard`);
  await sleep(600);
  assert.ok(await page.loudest(500) < SILENT, 'then it is over');

  await page.click('Show me again');
  await until(async () => await page.folded(2) > 0.98, 'the slow replay to land', 12000);
  assert.ok(await page.loudest(300) > AUDIBLE, 'the slow replay can be heard too');
  await page.click('Show me again');
  await sleep(100);
  assert.ok(await page.loudest(300) < SILENT, 'starting the Step again cuts it short');
}));

test('playing straight through does not cut the sound of a Fold short', () => withSound(async page => {
  await page.press('Tab');
  await page.togglePause();
  await page.click('Play');
  await page.click('Step 2');
  await until(async () => /Step 3/.test(await page.announced()), 'the next Step');
  assert.ok(await page.loudest(300) > AUDIBLE, 'the crease is still being pressed');
}));

test('folding by hand sounds once it is let go, and not while the paper is held', () => withSound(async page => {
  await page.click('Step 2');
  const [path] = await page.arrows();
  const held = page.loudest(500);
  const drop = await page.drag([path[0], ...path.slice(1, 18)], { hold: true });
  assert.ok(await held < SILENT, 'quiet in the hand');
  const landing = page.loudest(500);
  await drop();
  assert.ok(await landing > AUDIBLE, 'heard as it lands');
  await until(async () => await page.folded(2) === 1, 'the Fold to finish', 3000);
}));

test('the Throw whooshes as the Dart shoots off, and again when asked', () => withSound(async page => {
  await page.press('Tab');
  await page.click('Step 7');
  for (const name of ['Throw it', 'Throw again']) {
    await page.click(name);
    await until(async () => { const flown = await page.folded(7); return flown > 0 && flown < 0.2; }, 'the Dart to be drawn back');
    assert.ok(await page.loudest(200) < SILENT, 'quiet while it is drawn back');
    await until(async () => await page.folded(7) > 0.35, 'the Dart to shoot off');
    assert.ok(await page.loudest(500) > AUDIBLE, 'whoosh');
    await page.untilPaused();
    await page.untilQuiet('quiet once it has landed');
  }
  await page.click('Throw again');
  await until(async () => await page.folded(7) > 0.4, 'the Dart to shoot off');
  await page.click('Pause');
  await page.untilQuiet('pausing mid-flight to stop it');
}));

test('goes quiet when the page is hidden', () => withSound(async page => {
  await page.press('Tab');
  await page.click('Step 7');
  await page.click('Throw it');
  await until(async () => await page.folded(7) > 0.35, 'the Dart to shoot off');
  assert.ok(await page.loudest(100) > AUDIBLE);
  await page.press('Tab'); // a browser only opens a tab straight after a press
  await page.run(`window.open('about:blank'); 0`);
  await until(() => page.run('document.hidden'), 'the page to be hidden');
  const at = await page.folded(7);
  await page.untilQuiet('quiet once hidden');
  assert.ok(at < 0.9, `${at} is still in the air`);
}));

test('the sound can be switched off and on, and the button says which', () => withSound(async page => {
  assert.ok(await page.sound() === 'Sound on');
  await page.tap('Sound');
  assert.ok(await page.sound() === 'Sound off');
  assert.equal(await page.run(`document.querySelector('[role=switch]').ariaChecked`), 'false');
  await page.click('Step 7');
  await page.click('Throw it');
  await until(async () => await page.folded(7) > 0.35, 'the Dart to shoot off');
  assert.ok(await page.loudest(200) < SILENT, 'switched off');
  await page.untilPaused();
  await page.run(`document.querySelector('[role=switch]').focus()`);
  await page.press('Enter');
  assert.ok(await page.sound() === 'Sound on');
  assert.equal(await page.run(`document.querySelector('[role=switch]').ariaChecked`), 'true');
  await page.click('Throw again');
  await until(async () => await page.folded(7) > 0.35, 'the Dart to shoot off');
  assert.ok(await page.loudest(100) > AUDIBLE, 'back on');
  await page.press(' ', 'Space');
  assert.ok(await page.sees('Pause'), 'the space bar on the button works the button, not play');
  await page.untilQuiet('switching off to stop a sound part-way');
  assert.ok(await page.folded(7) < 1, 'the Dart is still flying');
}));

test('leaving the Theatre stops its sound, and coming back keeps the sound as it was set', () => withSound(async page => {
  await page.press('Tab');
  await page.click('Step 7');
  await page.click('Throw it');
  await until(async () => await page.folded(7) > 0.35, 'the Dart to shoot off');
  assert.ok(await page.loudest(100) > AUDIBLE);
  await page.tap('All jets');
  await page.untilQuiet('leaving to stop it');
  assert.ok(await page.loudest(1000) < SILENT, 'and the Jets on the opening screen make no sound');
  await page.tap('Classic Dart');
  await page.tap('Sound');
  await page.tap('All jets');
  await page.tap('Classic Dart');
  assert.equal(await page.sound(), 'Sound off');
}));

test('says so when 3D is lost part-way, and recovers when it returns', () => withPage({}, async page => {
  const message = () => page.run(`document.querySelector('[role=alert]')?.innerText ?? ''`);
  assert.equal(await message(), '');
  await page.run(`window.lose = document.querySelector('canvas').getContext('webgl').getExtension('WEBGL_lose_context'); lose.loseContext()`);
  await until(async () => /3D/.test(await message()), 'the message');
  await page.run(`lose.restoreContext()`);
  await until(async () => await message() === '', 'the paper to return');
}));

test('says so when the browser cannot draw 3D', () => atOpening({ flags: ['--disable-3d-apis'] }, async page => {
  assert.match(await page.run(`document.querySelector('li').innerText`), /3D/);
  await page.tap('Classic Dart');
  assert.match(await page.run(`document.querySelector('[role=alert]').innerText`), /3D/);
}));

});
