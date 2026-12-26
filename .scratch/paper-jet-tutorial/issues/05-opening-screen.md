# 05: Opening screen

Spec: `.scratch/paper-jet-tutorial/spec.md`

**What to build:** The page now opens on the finished Jets, each flying in its own style, with its name, how it flies and how hard it is.
Tapping one goes straight into the Theatre. Only finished Jets appear, so for now that is the Classic Dart, marked
"start here". Later Jets appear by adding their data.

**Blocked by:** 02 (Throw the Classic Dart)

**Status:** resolved

- [x] Each finished Jet flies in its own style and shows its name, flight description and difficulty
- [x] The Classic Dart is marked "start here"
- [x] Tapping a Jet opens it at its first Step
- [x] The Learner can return to the opening screen at any time, and is offered another Jet after the Throw once there is one
- [x] Unfinished Jets are not shown
- [x] With reduced motion on, Jets hold still
- [x] It looks right with one Jet and with five
- [x] Credits for the designs can be found from here
- [x] Every control added here works from the keyboard, and each Step's instruction is announced to screen readers
- [x] Works at phone width and at tablet or laptop size, with controls large enough to hit with busy hands
- [x] Works when the page is opened directly from disk with no internet

## Comments

- 2026-12-26: Built and reviewed; every check passes, and it was looked at in screenshots with one Jet and with five (the Dart under other
  names) at laptop and phone size. Not tried on a real tablet or phone, or with a real screen reader. A finished Jet appears once its
  script and name are in the list in `index.html` and its words are in `js/words.js`; the first in the list is marked "start here". Each
  picture repeats the Jet's own Throw, a little closer than in the Theatre, so check that the Stunt Plane's loop fits when it is added.
  "Fold another jet" appears once the Jet has landed, if there is another. All that stops when leaving the Theatre is in one place at the
  end of `js/theatre.js`. The browser's own Back button leaves the page rather than returning to the opening screen.
