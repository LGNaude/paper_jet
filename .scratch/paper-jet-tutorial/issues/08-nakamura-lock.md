# 08: Nakamura Lock

Spec: `.scratch/paper-jet-tutorial/spec.md`

**What to build:** The Learner can fold a Nakamura Lock and watch it glide smoothly. The satisfying moment is the small flap that folds up
and locks the nose shut, so the animation should make it easy to see.

The sources leave some positions open, so settle them first, in centimetres on A4, and add them to the research notes.
This Jet needs Folds that move only some of the layers, which the Fold model cannot do yet.

**Blocked by:** 06 (Try out the Dart)

**Status:** resolved

- [x] Tip, lock and wing positions are settled on A4 and recorded with how they were worked out
- [x] The lock flap moves on its own, without the layers beneath it
- [x] The Throw is a smooth glide, with Trim tips for diving and stalling
- [x] Fold model checks pass for this Jet: paper never stretches, Steps join up, left and right mirror, landmarks hold
- [x] Every Step has been looked at, and no paper passes through other paper
- [x] Pause, Show me again, spinning, dragging and sound all work on this Jet
- [x] It appears on the opening screen in its own back colour, flying in its own style
- [x] All wording is our own, in the one place wording lives

## Comments

- 2026-12-26: Built at the owner's choice before the Dart try-out (06), so findings there may mean changes here too. Every check passes, and
  every Step was looked at in screenshots at laptop and phone size. **Nobody has folded this from real paper yet.** The source gives the
  order of the folds and one size, about 1 in for the lock; the other sizes are our own calculation, in `docs/research/paper-jets.md`.
  By that calculation the Jet is only just nose-heavy, so a test-fold should look for stalling. Not tried on a real phone or tablet.
  The Fold model can now fold straight across the sheet, and turn only the layers another Fold moved (`only`). A new check on every Jet
  makes sure paper never passes through other paper. Creases are now drawn on the paper itself, so layers on top hide them. With ten
  Steps the timeline scrolls sideways on a phone and keeps the current Step in view.
