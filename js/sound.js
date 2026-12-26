// Soft paper sounds and the whoosh of a Throw, made here from random noise, so there is nothing to load.
// Movement makes the sound: each call says how fast something is moving now, and without another call soon after, it
// fades out by itself. So nothing that stops the paper, or the page, can leave a sound running.
{
  const HOLD = 0.1; // seconds a sound carries on after the last movement; long enough to bridge a slow frame
  let context, paper, air, on = true;

  // Two seconds of noise, played round and round through a filter that lets one band of it by. crackles: how many
  // times a second it jumps and dies away, as paper does; none for a steady rush of air.
  function voice({ crackles, pitch, width }) {
    const rate = context.sampleRate, buffer = context.createBuffer(1, rate * 2, rate), wave = buffer.getChannelData(0);
    let crackle = 0;
    for (let i = 0; i < wave.length; i++) {
      crackle = Math.random() < crackles / rate ? Math.random() ** 2 : crackle * (1 - 60 / rate);
      wave[i] = (Math.random() * 2 - 1) * (crackles ? 0.15 + crackle : 1);
    }
    const source = new AudioBufferSourceNode(context, { buffer, loop: true });
    const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: pitch, Q: width });
    const volume = new GainNode(context, { gain: 0 });
    source.connect(filter).connect(volume).connect(context.destination);
    source.start();
    return { filter, volume: volume.gain };
  }

  // Browsers allow sound only from a press, and may take it away again later (a phone call, say), so every press asks.
  function wake(e) {
    if (!e.isTrusted || !globalThis.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      paper = voice({ crackles: 45, pitch: 2600, width: 0.6 });
      air = voice({ crackles: 0, pitch: 500, width: 0.8 });
    }
    if (context.state !== 'running') context.resume().catch(() => {}); // refused: stay silent and ask at the next press
  }
  for (const press of ['mousedown', 'pointerup', 'click', 'keydown']) addEventListener(press, wake, true);

  const ready = () => on && context?.state === 'running';
  function play({ volume }, loudness) {
    const now = context.currentTime;
    volume.cancelScheduledValues(now);
    volume.setTargetAtTime(loudness, now, 0.03);
    volume.setTargetAtTime(0, now + HOLD, 0.03);
  }

  globalThis.sound = {
    // speed: millimetres a second. The square root keeps a slow replay loud enough to hear.
    paper(speed) {
      if (ready()) play(paper, 0.5 * Math.sqrt(Math.min(1, speed / 250)));
    },
    whoosh(speed) {
      if (!ready()) return;
      const rush = Math.min(1, speed / 5000);
      play(air, 0.35 * rush ** 1.5);
      air.filter.frequency.setTargetAtTime(400 + 1000 * rush, context.currentTime, 0.05);
    },
    // Silences everything at once, until something moves again.
    hush() {
      for (const { volume } of context ? [paper, air] : []) {
        volume.cancelScheduledValues(context.currentTime);
        volume.setTargetAtTime(0, context.currentTime, 0.015);
      }
    },
    get on() { return on; },
    set on(value) { on = value; if (!on) this.hush(); },
  };
}
