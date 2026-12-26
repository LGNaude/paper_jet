# Paper Jet

A web page that teaches someone to fold paper jets from a single sheet of A4. So far: the Classic Dart and the Nakamura Lock.

Open `index.html` in a browser. There is nothing to install or build, and it works without internet.

## Checks

You need Node 22 or later, and Chrome or Edge.

```
node --test
```

- `test/fold-model.test.js` checks the folding itself, without a browser. Takes under a second.
- `test/page.test.js` opens the page from disk in a hidden browser and uses it as a Learner would. Takes a minute or two.

Add a file name to run one of them. If the browser is not found, set `CHROME_PATH` to it.

## Where things are

- `js/words.js`: every word on the page
- `js/jets/`: each Jet as data. To show a finished one, add its script and its name to the list in `index.html`,
  and its words to `js/words.js`
- `js/fold-model.js`: works out where the paper is
- `js/stage.js`: draws it
- `js/hands.js`: dragging the paper, to fold it or to spin it
- `js/sound.js`: makes the paper sounds and the whoosh
- `js/opening.js`: the opening screen, where a Jet is chosen
- `js/theatre.js`: play, pause, replay, timeline, captions, sound on and off, the Throw and Trim tips
