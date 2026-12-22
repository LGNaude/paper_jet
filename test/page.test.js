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

for (const [width, height] of [[375, 667], [375, 553], [667, 375], [768, 1024], [1280, 800]]) {
  test(`fits ${width} by ${height} with controls big enough for busy hands`, () => withPage({ width, height }, async page => {
    const heights = new Set();
    for (const go of ['Step 5', 'Step 7', 'It dived', 'It stalled', 'It turned']) {
    await page.click(go);
    const problems = await page.run(`[...document.querySelectorAll('button, label')].filter(e => e.checkVisibility()).map(e => [e.ariaLabel ?? e.textContent, e.getBoundingClientRect()])
      .filter(([, r]) => r.height < 48 || r.width < 44 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight).map(([n, r]) => n + JSON.stringify(r))`);
    assert.deepEqual(problems, [], go);
    assert.ok(await page.run(`document.documentElement.scrollWidth <= innerWidth`), 'no sideways scrolling');
    assert.ok(await page.run(`document.querySelector('canvas').clientHeight >= 190`), 'the paper has room');
    assert.ok(await page.run(`document.querySelector('.why').getBoundingClientRect().bottom <= document.querySelector('.controls').getBoundingClientRect().top`), `${go}: the words clear the controls`);
    heights.add(await page.run(`document.querySelector('.stage').clientHeight`));
    }
    assert.equal(heights.size, 1, 'the paper does not jump about when the words change');
  }));
}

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
}));

const REDUCED = { flags: ['--force-prefers-reduced-motion'] };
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
