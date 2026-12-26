// The Nakamura Lock as data. What each part means is written in classic-dart.js; the sizes are worked out in
// docs/research/paper-jets.md. Millimetres on A4: 0,0 is the middle of the bottom edge.
{
  const TOP = 182; // where the tip is folded down, which is then the front of the Jet
  const LOCK = 91; // where the end of the tip is folded back up, with the tip lying at 67
  const NOSE = [18.095, TOP], SIDE = [105, 74.647]; // the crease that brings the new top corners to 0,97
  const BODY = 25; // how tall the body is

  globalThis.nakamuraLock = {
    id: 'nakamura-lock',
    back: [0.16, 0.52, 0.86],
    difficulty: 'medium',

    folds: {
      corner: { crease: [[0, 297], [105, 192]], height: 0.025, towards: 1 },
      tip: { crease: [[105, TOP], [0, TOP]], height: 0.075, towards: 1 },
      shoulder: { crease: [NOSE, SIDE], height: 0.175, towards: 1 },
      lock: { crease: [[0, LOCK], [105, LOCK]], height: 0.275, towards: 1, only: 'tip' },
      wing: { crease: [[BODY, 0], [BODY, TOP]], height: 0.5, towards: 1, late: true },
      half: { crease: [[0, TOP], [0, 0]], height: -0.025, towards: -1 },
    },

    startCamera: { yaw: 12, pitch: 30, at: [0, 148, 0], fit: 390 },

    steps: [
      { angles: { half: 0 }, via: { at: 0.55, angles: { half: -84 } }, seconds: 3.2,
        crease: 'half', grab: [105, 0], sides: [1], camera: { yaw: 14, pitch: 46, at: [0, 148, 20], fit: 390 } },
      { angles: { corner: 180 }, seconds: 2.6,
        crease: 'corner', grab: [105, 297], sides: [1, -1], camera: { yaw: 10, pitch: 26, at: [0, 148, 0], fit: 390 } },
      { angles: { tip: 180 }, seconds: 2.8,
        crease: 'tip', grab: [0, 297], sides: [1], camera: { yaw: 14, pitch: 40, at: [0, 120, 20], fit: 360 } },
      { angles: { shoulder: 180 }, seconds: 2.6,
        crease: 'shoulder', grab: [105, TOP], sides: [1, -1], camera: { yaw: 10, pitch: 26, at: [0, 95, 0], fit: 300 } },
      { angles: { lock: 180 }, seconds: 2.4,
        crease: 'lock', grab: [0, 297], sides: [1], camera: { yaw: 16, pitch: 44, at: [0, 95, 0], fit: 190 } },
      { angles: {}, seconds: 2,
        sides: [], camera: { yaw: 10, pitch: 30, roll: 180, at: [0, 95, 0], fit: 340 } },
      { angles: { half: 87 }, seconds: 2.4,
        crease: 'half', grab: SIDE, sides: [-1], camera: { yaw: 58, pitch: 58, roll: 180, at: [0, 92, 35], fit: 270 } },
      { angles: { wing: 172 }, seconds: 2.8,
        crease: 'wing', grab: SIDE, sides: [1], camera: { yaw: 58, pitch: 64, roll: 180, at: [0, 92, 25], fit: 270 } },
      { angles: { wing: 74, half: 80 }, seconds: 2,
        grab: SIDE, sides: [1], camera: { yaw: 38, pitch: 52, roll: 180, at: [0, 92, 25], fit: 290 } },
      // The Throw: let go gently, it sails off and comes back the other way at one easy pace, rising and sinking a little.
      { angles: {}, seconds: 7, sides: [], trim: ['dives', 'stalls', 'turns'],
        flight: [
          { at: 0.16, forward: -70, pace: 'slowing' },
          { at: 0.3, forward: 260, up: 25, pace: 'gliding' },
          { at: 0.55, forward: 1500, up: -20, pace: 'gliding' },
          { at: 0.55, forward: -1500, up: 60 },
          { at: 1, forward: 0, up: 0, pace: 'gliding' },
        ],
        camera: { yaw: 84, pitch: 60, roll: 180, at: [0, 92, 15], fit: 600 } },
    ],
  };
}
