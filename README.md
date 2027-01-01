# Turncoat

A roguelike deckbuilder where every card has two ends: theirs and yours.

**Play it: https://ngtrhieu.github.io/turncoat/** (phone or desktop, nothing to install)

<p><img src="docs/doors.png" width="250" alt="Choosing between two doors"> <img src="docs/fight.png" width="250" alt="A row of four cards; the Wolf is about to turn the foes on both sides"> <img src="docs/reward.png" width="250" alt="Recruiting one of the foes you turned"></p>

## The idea

- **One pile.** Your ten cards are shuffled together with the floor's foes and dealt four to a row. Play three, in any order. The one you leave waits while the gaps around it fill up.
- **Red end up is a foe, blue end up is yours.** Your cards hit whoever stands next to them. Bring a foe to 0 and the card spins round and fights for you.
- **You can only recruit foes you turned**, and your deck is always ten cards, so recruiting one means cutting another.
- **Whoever you cut defects.** They're on the next floor with a grudge, and on floor 9 everyone you ever cut comes back at once, with the King.
- **The line across the screen is your health.** Red all the way down ends the run. You start the next one from scratch.

29 animals with two ends each, 12 laws, 10 kinds of room, three royals, endless floors after the King, and a daily court that is the same for everyone.

## Running it

There is no build step and there are no dependencies. Any static server will do:

```sh
npm start         # http://localhost:8080
npm test          # the rules
npm run deploy    # publish main to GitHub Pages
```

| File | What's in it |
| --- | --- |
| `js/cards.js` | Every card, law and room. Start here to add or tune one. |
| `js/engine.js` | The rules. No DOM, seeded, one plain JSON object per run. |
| `js/ui.js` | Everything you see, and the preview of what a card will do. |
| `js/art.js` | The portraits, drawn in code: left half, mirrored a shade darker. |
| `js/audio.js` | Synthesised sound. When you're losing, the minuet plays upside down in the minor. |

## Balancing

Bots play the real engine. The careful one solves each row but can't see what's coming.

```sh
npm run sim               # how far bots get, floor by floor
node tools/plans.mjs      # does one way of spending rewards beat the others?
node tools/cardstats.mjs  # is any card useless, or unbeatable?
```

In the current version the careful bot takes the crown in about a third of its runs, and playing at random never does. A bot that never changes its deck wins about 1 run in 100.

With Playwright installed and `npm start` running, `node tests/browser.cjs` plays whole runs through the page and checks the screen against the engine after every card.

## Credits

Typefaces: [Grenze Gotisch](https://github.com/Omnibus-Type/Grenze-Gotisch) and [Alegreya Sans](https://github.com/huertatipografica/Alegreya-Sans), both under the SIL Open Font License (see `fonts/`).
