# Wordle

Static game at https://rashidbaddoura.github.io/wordle/ with six attempts, keyboard input, duplicate-letter scoring, hard mode, themes, local progress, statistics, and sharing.

## Two game modes

The site opens in normal Daily Wordle mode, using the actual daily five-letter answer. The Rashid mode switch on the welcome screen and above the board enables the Easter egg version. Switching slides the old board out to the left and brings the other board in from the right, respecting reduced-motion preferences. Each mode keeps its own drafts, guesses, statistics, and streaks; switching back resumes that mode's game. Reloading always opens normal mode. Existing saved games are migrated into the appropriate mode.

Daily puzzles come from `wordle/data/puzzles.json`, refreshed hourly by `.github/workflows/update-wordle.yml` using `scripts/update-wordle.mjs`. The updater fetches dated NYT puzzle data, including a buffer of upcoming dates when available. The browser selects only the player's local calendar date, trying the repository feed and bundled copy. If today's answer is unavailable, it offers a retry rather than substituting another answer. A new round unlocks at local midnight, including across DST changes. GitHub schedule delays or upstream changes can temporarily interrupt daily updates.

## Rashid mode's hidden sixth letter

In Rashid mode, every day's answer is `rashid`. The board initially shows only five tiles per row, and the original dictionary remains unchanged. `rashi` is the only extra accepted five-letter guess in this mode. Submitting it produces five green tiles but does not win; it consumes an attempt like any other guess, including a loss on the sixth attempt.

The sixth tile is created only when a player has the exact unsubmitted draft `rashi` and presses D, on either keyboard. D flies in from the right in a separate cell attached to I by a short bar; the original five columns never move or shrink on reveal. Narrow screens reserve space for the extra cell from the start. Enter submits `rashid` and wins. Other sixth-letter inputs are ignored. Backspace removes the sixth tile; D after an already submitted `rashi` starts the next draft normally.

Drag the connecting bar with a mouse or finger to swing D. Repeated fast swings break the bar and release the tile with its momentum. The loose tile falls, bounces against viewport edges, and can be picked up and thrown repeatedly. Keyboard users can focus the bar and swing with arrow keys, then focus the loose D and toss it with arrow keys. This toy is visual only: moving D does not change the typed answer. Reloading or deleting and retyping D reattaches it. Physics is paused during a drag and time steps are capped after tab suspension.

Each local date starts a fresh Rashid round. Its fixed answer is generated locally and remains available without the daily answer feed. Switching away removes the interactive D; returning recreates it from the saved draft or submitted guess.

## Development

Serve the repository using `python -m http.server 8765`, then open `/wordle/`. Run `node --test tests/wordle.test.mjs tests/letter-physics.test.mjs`.

The dictionary is from https://github.com/tabatkins/wordle-list under the MIT license in `wordle/data/WORDS-LICENSE.txt`.
