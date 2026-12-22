# 03: Help when stuck

Spec: `.scratch/paper-jet-tutorial/spec.md`

**What to build:** A Learner who is lost can replay the current Step slowly, spin the paper to match how they are holding theirs, or drag
the paper and make the Fold themselves. All of it is optional: play alone still gets them through.

Use the prototype's Hands-on variant as the reference for dragging. Once this works, the prototype has answered its
question and can be retired.

**Blocked by:** 01 (Fold the Classic Dart in the Theatre)

**Status:** ready-for-agent

- [ ] "Show me again" replays the current Step at a clearly slower speed
- [ ] Dragging empty space spins the paper, including mid-Fold, and the next Step returns to a good angle
- [ ] Dragging the grab point folds the paper along its real path, by mouse and by touch
- [ ] One quick movement folds as reliably as a slow drag
- [ ] A barely started drag falls back open; a nearly finished one completes
- [ ] A browser check covers replay and one full drag
- [ ] The prototype is preserved on a throwaway branch and removed from the main one, with the branch named under Comments here
- [ ] Every control added here works from the keyboard, and each Step's instruction is announced to screen readers
- [ ] Works at phone width and at tablet or laptop size, with controls large enough to hit with busy hands
- [ ] Works when the page is opened directly from disk with no internet
