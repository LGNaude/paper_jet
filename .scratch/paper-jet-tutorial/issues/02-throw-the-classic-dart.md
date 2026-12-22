# 02: Throw the Classic Dart

Spec: `.scratch/paper-jet-tutorial/spec.md`

**What to build:** The last Step becomes a reward. The finished Dart flies fast and straight across the stage. The Learner sees how to
hold and throw the real one, and gets Trim tips that match what went wrong.

**Blocked by:** 01 (Fold the Classic Dart in the Theatre)

**Status:** resolved

- [x] The Throw follows the last Fold and flies fast and straight
- [x] It says how to hold the Jet and how hard to throw
- [x] Trim tips cover diving, stalling and turning
- [x] "Throw again" replays the flight
- [x] Throw style and Trim tips are part of the Jet's data, so other Jets can differ
- [x] With reduced motion on, the flight plays only when asked for
- [x] Every control added here works from the keyboard, and each Step's instruction is announced to screen readers
- [x] Works at phone width and at tablet or laptop size, with controls large enough to hit with busy hands
- [x] Works when the page is opened directly from disk with no internet

## Comments

- 2026-12-22: Built and reviewed; every check passes, and the Throw was looked at in screenshots at laptop and phone size. Not tried on a real
  tablet or phone, or with a real screen reader. The hold, throw and Trim advice is general knowledge, not from the research
  notes, so check it in ticket 06. After flying off the stage the Dart comes back from the other side to rest in view. "Throw
  again" takes the place of "Start again"; the timeline goes back to Step 1. On narrow screens the pause setting is hidden during the Throw.
