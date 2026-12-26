// Drives an installed Chrome or Edge over its debugging port, so the checks need nothing from npm.
const { spawn } = require('node:child_process');
const { existsSync, mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const sleep = ms => new Promise(done => setTimeout(done, ms));
const executable = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(path => path && existsSync(path));

async function until(check, what, ms = 10000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) {
    const value = await check();
    if (value) return value;
  }
  throw new Error(`Gave up waiting for ${what}`);
}

async function openPage(url, { width = 1280, height = 800, flags = [] } = {}) {
  if (!executable) throw new Error('No Chrome or Edge found. Set CHROME_PATH to one.');
  const profile = mkdtempSync(join(tmpdir(), 'paper-jet-'));
  const browser = spawn(executable, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--enable-unsafe-swiftshader', ...flags, 'about:blank'], { stdio: 'ignore' });
  const exited = new Promise(done => browser.once('exit', done));
  let socket;
  const close = async () => {
    socket?.close();
    browser.kill();
    await exited;
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* Windows may still hold a lock; it is a temp folder */ }
  };
  try {
    const portFile = join(profile, 'DevToolsActivePort');
    const port = await until(() => { try { return readFileSync(portFile, 'utf8').split('\n')[0]; } catch { return null; } }, 'the browser');
    const target = await until(async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'), 'a tab');
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });

    let id = 0;
    const waiting = new Map(), errors = [], requests = [];
    socket.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) {
        const { done, fail } = waiting.get(m.id);
        m.error ? fail(new Error(m.error.message)) : done(m.result);
      }
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url);
    };
    const send = (method, params = {}) => new Promise((done, fail) => { waiting.set(++id, { done, fail }); socket.send(JSON.stringify({ id, method, params })); });
    const run = async expression => {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const press = async (key, code = key) => {
      const text = { Enter: '\r', Space: ' ' }[code], windowsVirtualKeyCode = { Enter: 13, Space: 32, Tab: 9 }[code];
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, windowsVirtualKeyCode });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode });
    };
    // Down at the first point, through the rest, and up at the last, as fast as the browser will take them.
    const drag = async (points, { touch = false, hold = false } = {}) => {
      const [first, ...rest] = points;
      const at = ([x, y], mouse, finger) => touch
        ? send('Input.dispatchTouchEvent', { type: finger, touchPoints: finger === 'touchEnd' ? [] : [{ x, y }] })
        : send('Input.dispatchMouseEvent', { type: mouse, x, y, button: 'left', buttons: 1, clickCount: 1 });
      await at(first, 'mousePressed', 'touchStart');
      for (const point of rest) await at(point, 'mouseMoved', 'touchMove');
      const drop = () => at(points.at(-1), 'mouseReleased', 'touchEnd');
      return hold ? drop : drop();
    };
    // clip: only this part of the page, as { x, y, width, height }.
    const screenshot = async clip => (await send('Page.captureScreenshot', clip && { clip: { ...clip, scale: 1 } })).data;

    for (const domain of ['Runtime', 'Page', 'Network']) await send(`${domain}.enable`);
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
    await send('Page.navigate', { url });
    await until(() => run(`location.href !== 'about:blank' && document.readyState === 'complete'`), 'the page');
    return { run, press, drag, screenshot, close, errors, requests };
  } catch (error) { await close(); throw error; }
}

module.exports = { openPage, until, sleep };
