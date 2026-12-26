// The sounds of a Fold and the whoosh of a Throw, made here from random noise, so there is nothing to load.
{
  const HOLD = 0.1; // seconds the whoosh carries on after the last movement; long enough to bridge a slow frame
  const PAT = 0.24; // seconds from the start of a Fold's swish to the pat of the paper landing
  let context, paper, air, on = true;

  const noise = seconds => {
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate), wave = buffer.getChannelData(0);
    for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1;
    return buffer;
  };

  // A steady rush of air, silent until it is turned up.
  function rush() {
    const source = new AudioBufferSourceNode(context, { buffer: noise(2), loop: true });
    const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: 500, Q: 0.8 });
    const volume = new GainNode(context, { gain: 0 });
    source.connect(filter).connect(volume).connect(context.destination);
    source.start();
    return { filter, volume: volume.gain };
  }

  // One short puff, so many seconds from now. shape: points of [seconds, loudness, pitch in hertz], joined by smooth curves.
  function puff(wait, { shape, type = 'bandpass', Q = 0.7 }) {
    const start = context.currentTime + wait, seconds = shape.at(-1)[0];
    const curve = k => Float32Array.from({ length: 200 }, (_, i) => {
      const t = i / 199 * seconds, n = Math.max(1, shape.findIndex(p => p[0] >= t)), a = shape[n - 1], b = shape[n];
      const u = (t - a[0]) / (b[0] - a[0]);
      return a[k] + (b[k] - a[k]) * u * u * (3 - 2 * u);
    });
    const source = new AudioBufferSourceNode(context, { buffer: noise(seconds) });
    const filter = new BiquadFilterNode(context, { type, Q }), volume = new GainNode(context, { gain: 0 });
    volume.gain.setValueCurveAtTime(curve(1), start, seconds);
    filter.frequency.setValueCurveAtTime(curve(2), start, seconds);
    source.connect(filter).connect(volume).connect(paper);
    source.start(start);
  }
  const swish = () => puff(0, { shape: [[0, 0, 900], [0.09, 0.26, 2200], [0.3, 0, 1300]] });
  const pat = () => puff(PAT, { type: 'lowpass', shape: [[0, 0, 500], [0.015, 0.55, 420], [0.14, 0, 180]] });
  const press = () => puff(PAT + 0.16, { Q: 1.2, shape: [[0, 0, 2200], [0.12, 0.2, 3000], [0.42, 0, 4200]] }); // a thumb along the crease

  // Everything paper goes through here, so that one volume can silence it.
  function newPaper() {
    paper = new GainNode(context);
    paper.connect(context.destination);
  }

  // Browsers allow sound only from a press, and may take it away again later (a phone call, say), so every press asks.
  function wake(e) {
    if (!e.isTrusted || !globalThis.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      newPaper();
      air = rush();
    }
    if (context.state !== 'running') context.resume().catch(() => {}); // refused: stay silent and ask at the next press
  }
  for (const press of ['mousedown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(press, wake, true);

  const ready = () => on && context?.state === 'running';

  globalThis.sound = {
    lead: PAT, // how long before the paper lands to call fold() or turn()
    // Paper folded shut: a swish, a soft pat as it lands, and the crease pressed.
    fold() {
      if (ready()) { swish(); pat(); press(); }
    },
    // Paper opened or lifted: just the swish.
    turn() {
      if (ready()) swish();
    },
    // speed: millimetres a second. Fades out by itself unless called again soon, so a Throw that stops cannot leave it running.
    whoosh(speed) {
      if (!ready()) return;
      const rush = Math.min(1, speed / 5000), now = context.currentTime;
      air.volume.cancelScheduledValues(now);
      air.volume.setTargetAtTime(0.35 * rush ** 1.5, now, 0.03);
      air.volume.setTargetAtTime(0, now + HOLD, 0.03);
      air.filter.frequency.setTargetAtTime(400 + 1000 * rush, now, 0.05);
    },
    // Silences everything at once, until the next sound.
    hush() {
      if (!context) return;
      for (const volume of [paper.gain, air.volume]) {
        volume.cancelScheduledValues(context.currentTime);
        volume.setTargetAtTime(0, context.currentTime, 0.015);
      }
      newPaper(); // what was playing fades with the old one
    },
    get on() { return on; },
    set on(value) { on = value; if (!on) this.hush(); },
  };
}
