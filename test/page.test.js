// The page as a Learner meets it: opened from disk in a real browser.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { openPage, until, sleep } = require('./browser.js');

const URL_ON_DISK = pathToFileURL(join(__dirname, '..', 'index.html')).href;

async function withPage(options, check) {
  const page = await openPage(URL_ON_DISK, options);
  // Everything is found the way a Learner or a screen reader finds it: by name, role and announced text.
  const button = name => `[...document.querySelectorAll('button')].find(b => (b.ariaLabel ?? b.textContent).startsWith('${name}'))`;
  const learner = {
    ...page,
    sees: name => page.run(`!!${button(name)}`),
    click: name => page.run(`${button(name)}.click()`),
    announced: () => page.run(`document.querySelector('[aria-live]').innerText`),
    togglePause: () => page.run(`document.querySelector('input[type=checkbox]').click()`),
    untilPaused: () => until(async () => !(await page.run(`!!${button('Pause')}`)), 'the pause after a Step', 15000),
    // The red dots to take hold of and the arrows showing where each one goes, in the order they are drawn.
    dots: () => page.run(`[...document.querySelectorAll('.stage circle')].map(c => { const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })`),
    arrows: () => page.run(`(() => { const { x, y } = document.querySelector('.stage').getBoundingClientRect();
      return [...document.querySelectorAll('.arrow:not(.under)')].map(a => [...a.points].map(p => [p.x + x, p.y + y])); })()`),
    folded: step => page.run(`parseFloat(document.querySelectorAll('.timeline b')[${step - 1}].style.width) / 100`),
  };
  try {
    await check(learner);
    assert.deepEqual(page.errors, []);
    assert.deepEqual(page.requests.filter(u => !/^(file|data|about):/.test(u)), [], 'needs no internet');
  } finally { await page.close(); }
}

// Three browsers at a time: each check has its own, and playing the Dart takes as long as it takes.
describe('page', { concurrency: 3 }, () => {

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
  for (let step = 1; step <= 6; step++) {
    await page.press('Enter');
    assert.ok(await page.sees('Pause'), `Step ${step} is playing`);
    assert.match(await page.announced(), new RegExp(`Step ${step} of 6`));
    sentences.add(await page.announced());
    await page.untilPaused();
    assert.match(await page.announced(), new RegExp(`Step ${step} of 6`), 'waits at the end of the Step');
    pictures.add(await page.screenshot());
  }
  assert.equal(sentences.size, 6);
  assert.equal(pictures.size, 7, 'the paper looks different after every Step');
  assert.ok(await page.sees('Start again'));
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
  const loops = await page.run(`(async () => {
    const ask = window.requestAnimationFrame; let asked = 0;
    for (let i = 0; i < 9; i++) document.querySelector('.play').click();
    window.requestAnimationFrame = f => { asked++; return ask(f); };
    for (let i = 0; i < 5; i++) await new Promise(ask);
    return asked / 5;
  })()`);
  assert.ok(loops <= 1.2, `${loops} animations are running at once`);
}));

test('plays straight through when the pause is switched off', () => withPage({}, async page => {
  await page.togglePause();
  await page.click('Play');
  await until(async () => /Step 3 of 6/.test(await page.announced()), 'Step 3', 15000);
  await page.click('Pause');
  await sleep(100);
  const held = await page.screenshot();
  await sleep(300);
  assert.equal(await page.screenshot(), held, 'pausing mid-Step holds the paper still');
}));

test('the timeline jumps to a Step and shows progress', () => withPage({}, async page => {
  const progress = () => page.run(`[...document.querySelectorAll('[aria-label^="Step"] b')].map(b => b.getBoundingClientRect().width / b.parentElement.getBoundingClientRect().width)`);
  assert.deepEqual(await progress(), [0, 0, 0, 0, 0, 0]);
  await page.click('Play');
  await page.click('Step 5');
  assert.match(await page.announced(), /Step 5 of 6/);
  await page.untilPaused();
  assert.deepEqual((await progress()).map(Math.round), [1, 1, 1, 1, 1, 0]);
}));

test('"Show me again" replays the current Step, clearly slower', () => withPage({}, async page => {
  const playing = async name => { const from = Date.now(); await page.click(name); await page.untilPaused(); return Date.now() - from; };
  await page.click('Step 6');
  const normal = await playing('Play'), again = await playing('Show me again');
  assert.ok(again > normal * 1.6, `took ${again} ms, against ${normal} ms`);
  assert.match(await page.announced(), /Step 6 of 6/);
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
        assert.match(await page.announced(), new RegExp(`Step ${step} of 6`));
      }
    }
    assert.ok(await page.sees('Start again'));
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

for (const [width, height] of [[375, 667], [375, 553], [667, 375], [768, 1024], [1280, 800]]) {
  test(`fits ${width} by ${height} with controls big enough for busy hands`, () => withPage({ width, height }, async page => {
    await page.click('Step 5');
    const problems = await page.run(`[...document.querySelectorAll('button, label')].map(e => [e.ariaLabel ?? e.textContent, e.getBoundingClientRect()])
      .filter(([, r]) => r.height < 48 || r.width < 44 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight).map(([n, r]) => n + JSON.stringify(r))`);
    assert.deepEqual(problems, []);
    assert.ok(await page.run(`document.documentElement.scrollWidth <= innerWidth`), 'no sideways scrolling');
    assert.ok(await page.run(`document.querySelector('canvas').clientHeight >= 190`), 'the paper has room');
  }));
}

test('says so when 3D is lost part-way, and recovers when it returns', () => withPage({}, async page => {
  const message = () => page.run(`document.querySelector('[role=alert]')?.innerText ?? ''`);
  assert.equal(await message(), '');
  await page.run(`window.lose = document.querySelector('canvas').getContext('webgl').getExtension('WEBGL_lose_context'); lose.loseContext()`);
  await until(async () => /3D/.test(await message()), 'the message');
  await page.run(`lose.restoreContext()`);
  await until(async () => await message() === '', 'the paper to return');
}));

test('says so when the browser cannot draw 3D', () => withPage({ flags: ['--disable-3d-apis'] }, async page => {
  assert.match(await page.run(`document.querySelector('[role=alert]').innerText`), /3D/);
}));

});
