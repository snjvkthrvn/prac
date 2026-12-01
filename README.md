# prac
practice for learning

## Kural Vazhi (குறள் வழி)

A Tamil course in one page: from the script to everyday conversation, with the Thirukkural woven through it.

- **Path**: 4 sections, 24 units, 141 steps. Script units (vowels, consonants, vowel signs, reading),
  then 20 everyday units (greetings, family, food, numbers, home, time, routine, places, shopping,
  health, nature, past, future, questions, feelings, travel, school, festivals, spoken Tamil).
  Each unit has lessons, a guidebook, a review, and the kurals that fit its theme.
- **Lessons**: new-word cards, picture choice, meaning both ways, listening, match the pairs,
  sentence building from tiles (English, Tamil, spoken Tamil, by ear, kural lines), fill the blank,
  typed answers. Mistakes come back at the end of a lesson. Test out of any unit with three hearts.
- **Practice**: mixed review, mistakes, spaced word review, listening, script, grammar, kural quiz, flashcards.
- **Stories**: six short dialogues with comprehension questions.
- **Progress**: XP, daily goal, streak, achievements, weekly chart. Stored in localStorage;
  synced to your Claude account when opened as an artifact.

### Working on it

The page is built from `kural-vazhi/src/`. Edit those files, then run `python3 kural-vazhi/build.py`
to regenerate `kural-vazhi/index.html` (a single self-contained file).

| File | Holds |
|---|---|
| `src/units.js` | the 20 everyday units: words, sentences, spoken forms, guidebooks |
| `src/kurals.js` | the 20 Thirukkural lessons |
| `src/stories.js` | the stories |
| `src/script.js` | script and grammar guides and their drill questions |
| `src/core.js` | progress, sync, XP, streaks, achievements, audio |
| `src/player.js` | the lesson player and every exercise type |
| `src/app.js` | course map, pages, routing |
| `src/style.css`, `src/app.css` | styles |
