# 03: Help when stuck

Spec: `.scratch/paper-jet-tutorial/spec.md`

**What to build:** A Learner who is lost can replay the current Step slowly, spin the paper to match how they are holding theirs, or drag
the paper and make the Fold themselves. All of it is optional: play alone still gets them through.

Use the prototype's Hands-on variant as the reference for dragging. Once this works, the prototype has answered its
question and can be retired.

**Blocked by:** 01 (Fold the Classic Dart in the Theatre)

**Status:** resolved

- [x] "Show me again" replays the current Step at a clearly slower speed
- [x] Dragging empty space spins the paper, including mid-Fold, and the next Step returns to a good angle
- [x] Dragging the grab point folds the paper along its real path, by mouse and by touch
- [x] One quick movement folds as reliably as a slow drag
- [x] A barely started drag falls back open; a nearly finished one completes
- [x] A browser check covers replay and one full drag
- [x] The prototype is preserved on a throwaway branch and removed from the main one, with the branch named under Comments here
- [x] Every control added here works from the keyboard, and each Step's instruction is announced to screen readers
- [x] Works at phone width and at tablet or laptop size, with controls large enough to hit with busy hands
- [x] Works when the page is opened directly from disk with no internet

## Comments

- 2026-12-22: Built and reviewed; 34 checks pass, and it was looked at in screenshots at laptop and phone size. Not tried on a real
  tablet or phone, or with a real screen reader. The prototype is kept on the local branch `prototype/fold-player`. The view holds
  still while the Learner has hold of the paper, and swings to the Step's own angle when they let go. "Show me again" keeps the angle
  they have spun to. Nothing on screen says in words that the paper can be dragged or spun; watch for that in ticket 06.
