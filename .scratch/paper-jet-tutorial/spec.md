# Spec: Paper Jet tutorial

Status: ready-for-agent

Terms (Jet, Learner, Fold, Step, Theatre, Throw, Trim) are defined in `CONTEXT.md`.
Fold sequences, measurements and sources are in `docs/research/paper-jets.md`.

## Problem Statement

Paper jet instructions are cold and technical. Flat diagrams and terse text make the Learner guess what the paper does
between one picture and the next, and a filmed video runs ahead while their hands are full of paper. People give up, or
end up with a jet that does not fly and no idea why.

## Solution

A web page that opens on five Jets, each flying in its own style. The Learner taps one and enters the Theatre: an
animated sheet of A4 folds itself, pausing after each Step while the Learner copies it on a real sheet. They can replay a
Step slowly, spin the paper to see it from another side, jump around the timeline, or drag the paper and make the Fold
themselves. The last Step is the Throw, where the finished Jet flies in its own style, followed by Trim tips for fixing a
bad flight.

The five Jets: Classic Dart, Nakamura Lock, The Buzz, Stunt Plane, Glider.

## User Stories

Choosing a Jet

1. As a Learner, I want to see all five Jets flying when I open the page, so that I am excited to make one.
2. As a Learner, I want each Jet to fly in its own style, so that I can pick by what it does.
3. As a Learner, I want each Jet's name and a few words on how it flies, so that I know what I am choosing.
4. As a Learner, I want to see how hard each Jet is, so that I can pick one I can manage.
5. As a first-time Learner, I want the Classic Dart marked "start here", so that I do not have to decide.
6. As a Learner, I want to tap a Jet to start folding straight away, so that nothing stands between me and the paper.
7. As a Learner, I want to know I need one sheet of A4, and which way to turn it, so that I start correctly.
8. As a Learner, I want to get back to the opening screen at any time, so that I can switch Jets.

Following the Folds

9. As a Learner, I want to watch the sheet fold in motion, so that I see what happens between one state and the next.
10. As a Learner, I want the animation to pause after every Step, so that I can copy it without rushing.
11. As a Learner, I want to turn that pause off, so that I can watch the whole Jet being folded first.
12. As a Learner, I want one large play and pause control, so that I can hit it with my hands full.
13. As a Learner, I want one short sentence per Step, so that I can read it at a glance.
14. As a Learner, I want a dashed line where the crease goes, so that I know where to fold.
15. As a Learner, I want an arrow showing the path the paper travels, so that I know which way it moves.
16. As a Learner, I want the two sides of the paper in different colours, so that I can tell which side I am looking at.
17. As a Learner, I want creases to appear only once they have been folded, so that the screen matches my sheet.
18. As a Learner, I want to know what each Fold does for the flight, so that it feels like more than following orders.
19. As a Learner, I want measurements in centimetres where a Fold needs one, so that my Jet is the right shape.
20. As a Learner, I want repeated Folds shown once slowly and then counted, so that rolling the Glider's nose is not tedious.

When I am stuck

21. As a Learner, I want "Show me again" to replay the current Step slowly, so that I can catch what I missed.
22. As a Learner, I want to spin the paper mid-Fold, so that I can match the angle I am holding mine at.
23. As a Learner, I want the view to return to a good angle on the next Step, so that I never get lost after spinning.
24. As a Learner, I want to jump to any Step on the timeline, so that I can go back to where I went wrong.
25. As a Learner, I want to see how many Steps there are and where I am, so that I know how much is left.
26. As a Learner, I want to drag the paper and make the Fold myself, so that I understand it by doing it.
27. As a Learner, I want a half-finished drag to fall back open and a nearly finished one to complete, so that dragging is forgiving.
28. As a Learner, I want dragging to be optional, so that I can finish a Jet using only play.

Throwing and fixing

29. As a Learner, I want to see my finished Jet fly in its own style, so that finishing feels like a reward.
30. As a Learner, I want to know how to hold and throw this Jet, so that my first throw works.
31. As a Learner, I want Trim tips matched to what went wrong (dives, stalls, turns), so that I can fix my Jet.
32. As a Stunt Plane folder, I want to be shown the bend that makes it loop, so that I get the trick I was promised.
33. As a folder of The Buzz, I want to be shown the tail bend that makes it spiral, so that I get the trick I was promised.
34. As a Learner, I want to throw the on-screen Jet again, so that I can enjoy it.
35. As a Learner, I want to go from a finished Jet to another one, so that I keep folding.

Sound

36. As a Learner, I want soft paper and whoosh sounds, so that folding feels real.
37. As a Learner, I want to mute the sound, so that I can use it in a quiet room.
38. As a Learner, I want no sound until I have pressed something, so that the page never startles me.

Devices and access

39. As a Learner with a tablet or laptop on the table, I want large text and controls, so that I can follow from arm's length.
40. As a Learner with only a phone, I want the same tutorial to fit my screen, so that I am not left out.
41. As a Learner without internet, I want it to work from a file on my device, so that I can use it anywhere.
42. As a Learner, I want no sign-up and nothing to install, so that I can start at once.
43. As a keyboard user, I want to do everything except dragging and spinning from the keyboard, so that I can use the tutorial.
44. As a screen reader user, I want each Step's instruction announced, so that I can follow in words.
45. As a Learner who is bothered by motion, I want Jets to hold still until I press play, so that the page is comfortable.
46. As a Learner whose browser cannot draw 3D, I want to be told so clearly, so that I am not left with a blank stage.

People looking after the tutorial

47. As the owner, I want all wording in one place, so that it can be translated without touching anything else.
48. As the owner, I want each Jet described as data, so that correcting a Fold after a test-fold is a small edit.
49. As the owner, I want designs credited to their creators, so that the tutorial is fair to them.

## Implementation Decisions

- **Theatre is animated live, not filmed.** This is what makes spinning, dragging, slow replay and exact crease lines
  possible. The prototype's Theatre variant is the reference for layout and feel; its Hands-on variant is the reference
  for dragging. The Scroll story variant is dropped.
- **Plain web page.** HTML, CSS and JavaScript with no framework, no dependencies and no build step. It must run when
  opened directly from disk, so it cannot rely on script modules or on fetching files, which browsers block there.
- **Fold model.** A pure module with no drawing or page code. Input: a Jet, a Step and progress from 0 to 1. Output: the
  position of every face of the sheet, plus the crease line, the grab point and the path that point travels. It treats
  the sheet as flat faces split by crease lines and rotated about them. The prototype proved this on the Classic Dart.
- **The Fold model needs three things the prototype lacks:** Folds that move only some layers (the Nakamura Lock's
  locking flap), rolled Folds (Stunt Plane and Glider noses), and a landscape sheet (Stunt Plane).
- **A Jet is data:** name, flight description, difficulty, sheet orientation, back colour, Steps, Throw style, Trim tips
  and credit. Each Step names its Folds, camera angle and duration. Shape from the prototype, trimmed:

  ```
  Fold: crease line (point + direction), side that moves, layer height, direction (towards or away from the Learner)
  Step: angle of each Fold at the end of the Step; everything between Steps is interpolated
  ```

- **Fold order and turning order can differ.** Wings are folded after the body is closed, but must be applied before it
  when positions are calculated. The prototype handles this and the real model must too.
- **Stage.** Draws whatever the Fold model returns, with the crease line, arrow and grab point on top. Handles spinning.
- **Theatre controls.** Play and pause, a timeline with one segment per Step, the pause-after-each-Step setting (on by
  default), Show me again, mute, and back to the opening screen.
- **Dragging.** Progress follows the point on the travel path nearest the pointer. It must work for one quick movement as
  well as a slow drag; the prototype got this wrong at first.
- **Rolled noses are one Step** with a counter: 1 to 8 for the Glider, 1 to 4 for the Stunt Plane.
- **Throw styles:** Classic Dart fast and straight; Nakamura Lock a smooth glide; The Buzz spirals; Stunt Plane loops;
  Glider floats slowly.
- **Look.** Dark stage, white paper with a coloured back, a different back colour per Jet. Colour is never the only cue.
- **Wording** lives in one place, in English, written by us for a reader of about 8.
- **Sound** is generated in the page or shipped with it, never loaded from elsewhere. It starts only after a first tap.
- **Nothing is stored** about the Learner.
- **Sheet is A4 only.** Measurements in centimetres.
- **Build order:** Classic Dart complete end to end, then the opening screen with the Jets that exist, then Nakamura
  Lock, The Buzz, Stunt Plane, Glider. Unfinished Jets are not shown as if they work.
- **The prototype is throwaway.** Rewrite rather than promote it, then move it off the main branch.

## Testing Decisions

A good test checks what a Learner would notice, or a physical fact about paper. It does not check how the code is arranged.

Two seams, both new, since there is no code or test in the repo yet:

1. **The Fold model's single entry point** (Jet, Step, progress in; positions out), run without a browser. For every Jet:
   - paper is never lost, gained or stretched, at any point in any Step
   - each Step starts exactly where the previous one ended
   - the landmarks in the research notes hold, for example both Stunt Plane corners landing on the centre line 14.85 cm
     above the bottom edge, and the Glider's flap corners ending about 3 mm short of it
   - left and right mirror each other
2. **The page itself in a browser,** opened from disk. For each Jet: choose it, play through to the Throw with pauses,
   replay a Step, jump on the timeline, drag one Fold, and finish using only the keyboard. Also at phone width.

Paper overlapping itself wrongly is hard to test automatically, so every Step of every Jet is also checked by eye.

**A Jet is finished only when** someone who has not folded it before follows the screen unaided and ends up with a Jet
that flies as promised. No automated test replaces this.

Prior art: the prototype's built-in check that paper area is preserved and corners reach the centre line.

## Out of Scope

- Filmed video, spoken voice, and languages other than English
- US Letter or any other paper size
- More than five Jets, or designs needing scissors
- Accounts, saved progress, scores, sharing
- Checking the Learner's real Jet through a camera
- Printable instructions
- Realistic flight physics; Throws are animations
- Choosing where to publish

## Further Notes

- **Blocked on test-folding:** the Stunt Plane and Glider must not be animated until the owner has folded one of each
  from the research notes. The Glider's A4 sizes are our own adaptation of a US Letter design, and its sources disagree
  on strip width and on which side the rolled nose sits.
- **Still to be measured:** our sources for the Nakamura Lock and The Buzz leave some positions open (how far the tip
  comes down, where the wing creases go). Settle these, in centimetres on A4, before animating each one.
- **The Buzz may want tape.** Its source suggests a piece to hold the body shut. Find out in the test-fold whether it
  flies without; if not, say so before the Learner starts. It also rests on a single source. If it disappoints, The
  Stable is the spare.
- **Rights:** use our own words and visuals only. Fold'N Fly forbids republishing its material. Credit Ken Blackburn for
  the Glider and CSIRO for the Stunt Plane. Check the rights position again before publishing widely.
