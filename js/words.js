// Every word the Learner sees or hears, for a reader of about 8. Translate this file and nothing else
// (and set lang in index.html).
globalThis.words = {
  title: 'Paper Jets',
  play: 'Play',
  pause: 'Pause',
  showAgain: 'Show me again',
  throwIt: 'Throw it',
  throwAgain: 'Throw again',
  sound: 'Sound',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
  pauseAfterStep: 'Pause after each step',
  timeline: 'Steps',
  stepCount: (n, of) => `Step ${n} of ${of}`,
  stepButton: (n, does) => `Step ${n}: ${does}`,
  no3d: 'Your browser cannot draw 3D, so the paper cannot be shown. Try another browser or device. You can still read the steps below.',
  howDidItFly: 'How did yours fly?',
  trim: {
    dives: { button: 'It dived', does: 'Bend the back of both wings up a tiny bit', why: 'That lifts the nose, so it stops diving.' },
    stalls: { button: 'It stalled', does: 'Bend the back of both wings down a tiny bit', why: 'That stops it climbing until it runs out of speed and drops.' },
    turns: { button: 'It turned', does: 'Bend up the back of the wing it turns away from', why: 'Check the wings match first, because a crooked wing makes it turn.' },
  },
  jets: {
    'classic-dart': {
      name: 'Classic Dart',
      picture: 'A sheet of paper being folded into a Classic Dart',
      ready: { does: 'Get one sheet of A4 paper', why: 'Turn it so a short edge is at the top. Then press play.' },
      steps: [
        { short: 'Crease', does: 'Fold it in half, long edges together, then open it', why: 'The line down the middle guides every fold after this one.' },
        { short: 'Corners', does: 'Fold both top corners in to the middle line', why: 'Extra paper at the nose helps your dart fly straight.' },
        { short: 'Sharpen', does: 'Fold the slanted edges in to the middle line too', why: 'A thin nose pushes less air out of the way, so your dart goes faster.' },
        { short: 'Close', does: 'Fold it in half with the flaps inside', why: 'This is the body, the part you hold when you throw.' },
        { short: 'Wings', does: 'Fold each slanted edge down to the bottom edge', why: 'Matching wings stop your dart from turning.' },
        { short: 'Open', does: 'Lift the wings out flat, tipped up a tiny bit', why: 'That small tilt keeps your dart level when it wobbles.' },
        { short: 'Throw', does: 'Pinch the body near the middle and throw it hard', why: 'A dart flies on speed, so aim it only just above level.' },
      ],
    },
  },
};
