# 04: Sound and mute

Spec: `.scratch/paper-jet-tutorial/spec.md`

**What to build:** Folding and throwing sound real: soft paper sounds as the sheet moves and a whoosh on the Throw. The page is silent
until the Learner has pressed something, and can be muted at any time.

**Blocked by:** 02 (Throw the Classic Dart)

**Status:** resolved

- [x] Paper sounds follow the Folds and stop when the animation pauses
- [x] The Throw has a whoosh
- [x] No sound before the Learner's first tap or key press
- [x] A mute button is always visible in the Theatre and says whether sound is on
- [x] Sounds are generated in the page or shipped with it, with a licence that allows it
- [x] Every control added here works from the keyboard, and each Step's instruction is announced to screen readers
- [x] Works at phone width and at tablet or laptop size, with controls large enough to hit with busy hands
- [x] Works when the page is opened directly from disk with no internet

## Comments

- 2026-12-26: Built and reviewed, and the button was looked at in screenshots at laptop and phone size. **Nobody has listened to it yet.**
  The checks measure when there is sound and how loud, not whether it sounds like paper or a whoosh, so a person still needs to
  listen; loudness and pitch are numbers in `js/sound.js`. Not tried on a real tablet or phone, or with a real screen reader. The sound
  follows how fast the paper moves and fades out by itself once it stops. Browsers may keep the very first drag by touch
  silent until the finger lifts. The choice of sound on or off lasts until the page is reloaded.

- 2026-12-26: The owner found the continuous crackle wrong and asked for something like an ebook page turn. From four
  prototyped sounds they chose a mix: a swish, a soft pat as the paper lands, then the crease being pressed. Each Fold
  now makes that one short sound; opening or lifting paper makes only the swish. The whoosh is unchanged.
