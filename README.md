# Wordle

Static game at https://rashidbaddoura.github.io/wordle/ with six attempts, keyboard input, duplicate-letter scoring, hard mode, themes, local progress, statistics, and sharing.

## Hidden sixth letter

Every day's answer is `rashid`. The board initially shows only five tiles per row, and the original dictionary remains unchanged. `rashi` is the only extra accepted five-letter guess. Submitting it produces five green tiles but does not win; it consumes an attempt like any other guess, including a loss on the sixth attempt.

The sixth tile is created only when a player has the exact unsubmitted draft `rashi` and presses D, on either keyboard. That row expands and the D tile slides in. Enter submits `rashid` and wins. Other sixth-letter inputs are ignored. Backspace removes the sixth tile; D after an already submitted `rashi` starts the next draft normally.

Each local date still starts a fresh round, with midnight calculated using the player's calendar and timezone, including DST changes. The fixed puzzle is generated locally, with no external answer feed or scheduled updates. Old puzzle records have a different ID, so today's former daily answer will not be resumed. Previous days' statistics are retained.

## Development

Serve the repository using `python -m http.server 8765`, then open `/wordle/`. Run `node --test tests/wordle.test.mjs`.

The dictionary is from https://github.com/tabatkins/wordle-list under the MIT license in `wordle/data/WORDS-LICENSE.txt`.
