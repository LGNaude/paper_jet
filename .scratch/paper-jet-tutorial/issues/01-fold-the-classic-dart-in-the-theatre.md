# 01: Fold the Classic Dart in the Theatre

Spec: `.scratch/paper-jet-tutorial/spec.md`

**What to build:** The Learner opens the page and folds a Classic Dart along with the animation. A sheet of A4 folds itself from flat to
finished, pausing after each Step. One short sentence says what to do and another says what the Fold does for the flight.
A timeline shows every Step and lets the Learner jump to any of them.

This ticket also sets up what every later Jet relies on: the Fold model (Jet, Step and progress in; positions out), the
Jet described as data, the stage that draws it, and the first checks at both seams in the spec. Use the prototype's
Theatre variant as the reference for look and feel, but rewrite it rather than copying it across.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Playing from the start folds the whole Dart, pausing after each Step
- [x] The pause can be switched off, and is on by default
- [x] Each timeline segment jumps to its Step and shows progress
- [x] A dashed crease line and a travel arrow show each Fold before and during it
- [x] Creases appear only once folded; the two sides of the paper have different colours
- [x] The Learner is told to use one sheet of A4 and which way to turn it
- [x] Fold model checks run without a browser: paper never stretches, Steps join up, left and right mirror, corners land on the centre line
- [x] A browser check opens the page from disk and plays the Dart to the end
- [x] If the browser cannot draw 3D, a clear message appears instead of a blank stage
- [x] Nothing moves until the Learner presses play
- [x] How to run the checks is written down in the repo
- [x] Every control added here works from the keyboard, and each Step's instruction is announced to screen readers
- [x] Works at phone width and at tablet or laptop size, with controls large enough to hit with busy hands
- [x] Works when the page is opened directly from disk with no internet

## Comments

- 2026-12-22: Built and reviewed; 26 checks pass and every Step was looked at. Not tried on a real tablet or phone, or with a real
  screen reader. Each Step now holds still for a second before folding, so the crease and arrow can be seen first.
