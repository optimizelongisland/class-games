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
- `games/unit-5-lessons-3-4-snowball.html` (Algebra), `games/8th-unit-4-snowball-slope.html` (8th grade) and `games/8th-unit-5-snowball-rational.html` (8th grade Unit 5) share the same game code. Any game feature change made to one goes into the other too. Question content stays specific to each game.
- Current rules: after each right answer the player gets the next of 9 snow games in turn (Snowball Throw, Ice Crystal Blast, Ski Run, Snowball Pinball, Snowman Stack, Dodge Round, Snowball Ping Pong, Snow Curling, Sled Jump); every game has a Skip button; the snowball throw is always 10 snowballs (every scene has a gingerbread man, polar bear, penguin and snowman plus the scene's own targets), every other game lasts 30 seconds (20 seconds after a 2nd-try answer in solo); Dodge Round and Sled Jump have 5 hearts; Snowman Stack keeps growing (a new snowman every 3 snowballs); in 2-player mode both players get the same game in a round (player 1, then player 2), then the next game; solo goes through all 9 in order, then repeats; 3 right in a row = super snowball (throw) or double points (other games). Pinball: left click = left flipper, right click = right flipper with a mouse; taps on the left or right side on touchscreens. Click or tap to throw (no Throw button), a Hint button on every question, and only a short "Nice! +100" box after a right answer. Keep game directions short and simple, and make sure they match how the game plays. Each snow game opens with a quick directions pop-up (1 or 2 short lines, Go! button, closes by itself after 7 seconds; the game clock waits for it). Ski Run: a crash is a wipeout (−25), hitting a penguin is −50. Dodge Round: dodge snowballs and also catch falling presents (+50 each). After a right answer the box has two buttons, "👍 I got this" and "📝 Give me another one like this" (both start the snow game; the second makes that player's next question a similar one of the same type). Practice codes: the results screen gives each player a code (like Fox7K) for the question types they missed on the 1st try or asked for another one of; typing it under "Have a practice code?" on the opening screen starts a solo game with only those types.
- Solo mode: wrong 1st try shows the hint (not the answer) and gives a 2nd try. Right on the 1st try = the long version of the snow game, right on the 2nd try = the short one (the throw is 10 snowballs either way), wrong twice = no snowball game and a similar question of the same type comes next.
