// The Classic Dart as data. Millimetres on A4: 0,0 is the middle of the bottom edge, 0,297 the middle of the top edge.
{
  const NOSE = [0, 297];
  // Where a line leaving the nose, this many degrees off the centre line, reaches the side of the sheet.
  const edgeAt = degrees => [105, 297 - 105 / Math.tan(degrees * Math.PI / 180)];

  globalThis.classicDart = {
    id: 'classic-dart',
    back: [0.92, 0.34, 0.23],
    difficulty: 'easy', // by its name in js/words.js

    // Every Fold happens on both halves of the sheet. Listed in turning order, not folding order: the wings are folded
    // after the body is closed, but must be turned before it.
    //   crease:  two points on the right half; the part outside the crease moves. For a crease straight across, the part
    //            below it moves if the points run outwards from the centre line, the part above it if they run inwards
    //   height:  where the hinge sits, so that layers of paper stack instead of sharing a plane
    //   towards: 1 folds towards the Learner, -1 away
    //   late:    made after the Folds listed below it, so their creases run where they do with this one still open
    //   only:    another Fold; just the layers which that one moved are turned (left out: every layer)
    folds: {
      corner: { crease: [NOSE, edgeAt(45)], height: 0.05, towards: 1 },
      edge: { crease: [NOSE, edgeAt(22.5)], height: 0.15, towards: 1 },
      wing: { crease: [NOSE, edgeAt(11.25)], height: -0.05, towards: -1, late: true },
      half: { crease: [NOSE, [0, 0]], height: 0.35, towards: 1 },
    },

    startCamera: { yaw: 12, pitch: 30, at: [0, 148, 0], fit: 390 },

    // angles:  degrees each Fold has turned by the end of the Step; Folds not named stay as they were
    // via:     a pose to pass through on the way
    // crease:  the Fold whose dashed line is shown
    // grab:    the point of the sheet to take hold of; the arrow shows its journey
    // sides:   which halves show guides: 1 right, -1 left
    // flight:  the Throw only: how far forward the Jet has flown and how far up (none if left out), in millimetres, by
    //          each share of the Step; the same share twice is a jump, made out of sight. The camera has turned by the
    //          first of them
    // trim:    the Throw only: which Trim tips suit this Jet, by their names in js/words.js
    // camera:  yaw and pitch in degrees, the point looked at, and the width in millimetres that fits the stage.
    //          roll: how far the Jet is turned about its own length first; 180 is upside down
    steps: [
      { angles: { half: 0 }, via: { at: 0.55, angles: { half: 84 } }, seconds: 3.2,
        crease: 'half', grab: [105, 0], sides: [1], camera: { yaw: 14, pitch: 46, at: [0, 148, 20], fit: 390 } },
      { angles: { corner: 180 }, seconds: 2.6,
        crease: 'corner', grab: [105, 297], sides: [1, -1], camera: { yaw: 10, pitch: 26, at: [0, 148, 0], fit: 390 } },
      { angles: { edge: 180 }, seconds: 2.6,
        crease: 'edge', grab: edgeAt(45), sides: [1, -1], camera: { yaw: 10, pitch: 26, at: [0, 148, 0], fit: 390 } },
      { angles: { half: 87 }, seconds: 2.4,
        crease: 'half', grab: edgeAt(22.5), sides: [1], camera: { yaw: 58, pitch: 58, at: [0, 150, 45], fit: 350 } },
      { angles: { wing: 172 }, seconds: 2.8,
        crease: 'wing', grab: edgeAt(22.5), sides: [-1], camera: { yaw: 58, pitch: 64, at: [0, 150, 45], fit: 350 } },
      { angles: { wing: 74, half: 80 }, seconds: 2,
        grab: edgeAt(22.5), sides: [-1], camera: { yaw: 38, pitch: 52, at: [0, 150, 50], fit: 360 } },
      // The Throw: drawn back, thrown fast and straight off the stage, then round again from the other side to rest.
      { angles: {}, seconds: 4, sides: [], trim: ['dives', 'stalls', 'turns'],
        flight: [
          { at: 0.28, forward: -130, pace: 'slowing' },
          { at: 0.5, forward: 2400, pace: 'speeding' },
          { at: 0.5, forward: -2400 },
          { at: 1, forward: 0, pace: 'slowing' },
        ],
        // Nearly side-on, so that a long flight stays within the depth the stage draws.
        camera: { yaw: 84, pitch: 60, at: [0, 150, 20], fit: 600 } },
    ],
  };
}
