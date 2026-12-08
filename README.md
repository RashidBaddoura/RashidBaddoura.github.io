# Wordle

Static game at https://rashidbaddoura.github.io/wordle/ with six attempts, keyboard input, duplicate-letter scoring, hard mode, themes, local progress, statistics, and sharing.

## Hidden answer

Every day's answer is `zeina`, (:D whaaaaaat) a plain five-letter word that wins like any normal guess. It isn't in the real dictionary, but the game special-cases it so it's always accepted and only it wins.

### Hidden sixth letter (disabled)

An earlier version of this game hid a six-letter secret (`rashid`) behind a secret sixth tile, revealed only by typing the five-letter draft `rashi` and pressing D. That mechanic doesn't apply to a five-letter word, so it's commented out — not deleted — in `wordle/lib/game.mjs` and `wordle/app.mjs`, in case a future word needs six letters again.

Drag the connecting bar with a mouse or finger to swing D. Repeated fast swings break the bar and release the tile with its momentum. The loose tile falls, bounces against viewport edges, and can be picked up and thrown repeatedly. Keyboard users can focus the bar and swing with arrow keys, then focus the loose D and toss it with arrow keys. This toy is visual only: moving D does not change the typed answer. Reloading or deleting and retyping D reattaches it. Physics is paused during a drag and time steps are capped after tab suspension.

Each local date still starts a fresh round, with midnight calculated using the player's calendar and timezone, including DST changes. The fixed puzzle is generated locally, with no external answer feed or scheduled updates. Old puzzle records have a different ID, so today's former daily answer will not be resumed. Previous days' statistics are retained.

## Development

Serve the repository using `python -m http.server 8765`, then open `/wordle/`. Run `node --test tests/wordle.test.mjs tests/letter-physics.test.mjs`.

The dictionary is from https://github.com/tabatkins/wordle-list under the MIT license in `wordle/data/WORDS-LICENSE.txt`.
