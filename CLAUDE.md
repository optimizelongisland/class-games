# Class games: notes for Claude

Mrs. Kalinowski's math games site (GitHub Pages). Standing preferences from Roger:

## Math formatting
- Show fractions as stacked fractions, never with a "/" (in questions, choices, hints and worked answers).
- Show worked solutions vertically, one step per line going down (not one long line).
- Show every operation: write what you add or subtract under both sides, and when dividing write every term over the divisor (3y/3 = 6x/3 + 12/3).
- Never write inverse operations sideways like `x + 2 - 2 = 6 - 2`. Write the `-2` under both sides on its own line, draw the line, and put the result below (use the `@` column rows in `steps()`).
- When clearing fractions, multiply every term by the LCD (no common denominators) and write the multiplier in parentheses: (8)(1/8)x + (8)(1/4) = (8)(3/4).

## Questions
- When a test or packet is given as the source, every question should mirror a question type that is actually on it (same format and wording, new numbers). Don't add question types that aren't on it.

## Snowball Showdown games
- `games/unit-5-lessons-3-4-snowball.html` (Algebra) and `games/8th-unit-4-snowball-slope.html` (8th grade) share the same game code. Any game feature change made to one goes into the other too. Question content stays specific to each game.
- Current rules: click or tap to throw (no Throw button), Skip buttons for the throwing game and the dodge round, a Hint button on every question, and only a short "Nice! +100" box after a right answer.
- Solo mode: wrong 1st try shows the hint (not the answer) and gives a 2nd try. Right on the 1st try = 10 snowballs, right on the 2nd try = 5, wrong twice = no snowball game and a similar question of the same type comes next.
