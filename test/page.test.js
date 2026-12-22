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
