# prac

## Kural Vazhi (குறள் வழி)

Learn Tamil through the 1,330 couplets of the Thirukkural. Open
[kural-vazhi/index.html](kural-vazhi/index.html) in a modern browser.
The text, lessons, scripts and fonts are all in the file. No server or installation is needed.

### Start studying

- **New to Tamil?** Open **Sit** and choose **Study just this lesson**. Select a vowel to see how
  it sounds and a word from the Kural. Use the reading guide or listen if your device has a Tamil voice.
- **Already reading Tamil?** Choose **Start with worked kurals**. Use **Path** to pick a lesson,
  undo a skip or go straight to a chapter. You can also choose a familiar couplet for your next sitting.
- **Coming back?** **Sit** shows due reviews, your next lesson and a link to the last couplet you opened.
  Choose **Review now** for a short recall session.
- **Looking for a verse?** In **Kural**, try `391`, `௩௯௧`, `கல்வி`, `karka` or `learning`.
  Use **Save** to bookmark a couplet. Combine **Saved** with a search or a learning phase.
- **Building a vocabulary?** Mark unfamiliar words as you read, then give them meanings in **Words**.
  You can edit a meaning or undo a removal on the same page without losing the review schedule.

In a multiple-choice exercise, press a number or use the arrow keys to choose an answer.
Tab to **Check** and press Enter. Escape opens the exit dialog. Escape again returns to the lesson.

### How the course works

The sitting follows *Swami Vivekananda's Method of Learning: A Ground-Up Blueprint*.
Choose a **Short** (about 35 minutes), **Standard** (55 minutes) or **Deep** (90 minutes)
sitting. Settle, set a target, focus on a lesson, teach it back from memory and rest.
Use **Back** to mark a return to the target when your attention wanders. A gap you identify
in the teach-back comes up again in your next sitting.

**Path** has four stages.

1. Five sound lessons cover the script, vowel length and contrasts such as ல, ள and ழ.
   The pronunciation lab adds beat drills and self-recording.
2. Twenty-four worked kurals gradually leave more of the interpretation to you.
   Six pattern lessons cover 20 recurring grammatical patterns.
3. Choose an anchor chapter and study the whole Kural one couplet at a time.
4. Practise direct meaning and fluency. **Record → Tamil-only kurals** hides English couplet
   translations. Instructions and vocabulary notes remain bilingual.

Each kural moves through listening (*Shravana*), testing (*Manana*) and spaced recall
(*Nididhyasana*). Five successful spaced recalls at increasing intervals of 1, 2, 4, 8 and
16 days bring a kural to **Assimilated**. Practising early leaves the scheduled review in place.

**Record** shows focused time, returns to the target and the balance of input, study,
output and fluency. A four-week audit checks recall, reading and explanation without tutoring.
An audit that finds gaps pauses new material for a week. You can lift the pause in **Record**.

### Saving and moving your work

Progress is stored in the browser. Keep opening the same file in the same browser profile.
Before moving the file, switching browsers or clearing browser data, choose **Record → Download backup**.
Use **Restore** to preview the file and confirm replacement. Restore replaces current progress,
including any synced copy, so download a backup of the current version first if you need both.

- Backups include progress, saved words, bookmarks, schedules, sittings and audits.
  Current-course written readings and settings stay in the browser. Unsubmitted drafts last only in the open tab.
- When the earlier everyday-Tamil course is migrated, its record is kept under `legacy`
  and a local copy is saved as `kural-vazhi:v2-backup`. That legacy record can be part of a backup.
- The pronunciation lab keeps each recording on the device for the current word. You can skip recording
  and rate your own pronunciation. Without a Tamil voice, use the visual cues and read aloud.
- In a Claude artifact, the host may also provide account sync, tutoring, voice or dictation.
  Dictation sends audio to Claude. **Study without Claude** turns off the AI study features.
  Account sync is separate. The standalone file works offline.

### Development

Edit `kural-vazhi/src/` and rebuild the single HTML file. Run the following from the repository root.

```sh
uv run --no-cache --offline kural-vazhi/build.py
uv run --no-cache --offline kural-vazhi/build.py --check
node kural-vazhi/tests/check.mjs
node kural-vazhi/tests/smoke.mjs
node kural-vazhi/tests/course.mjs
```

The builder uses the Python 3 standard library. You can also run it with `python3`.
Commit the regenerated `index.html` alongside source changes. The tests use Node.js 22+
without npm packages. The browser tests need Chrome. Set `CHROME` to the executable path
to use a different installation. They run one temporary profile at a time with a simulated
microphone and remove that profile on exit.

| File under `kural-vazhi/` | Purpose |
|---|---|
| `src/shell.html`, `src/style.css`, `src/app.css`, `src/fonts.css` | Page structure, layout, themes and embedded type |
| `src/tamil.js`, `src/letters.js` | Tamil text handling, reading guides and script chart |
| `src/kurals.js`, `src/kural-page.js` | Worked lessons, word notes, grammar and questions |
| `src/kural-data.js`, `src/library.js` | Generated corpus, chapter navigation, search and bookmarks |
| `src/core.js`, `src/progress.js` | Progress records, migration, storage, validation, backup, sync and optional host features |
| `src/method.js`, `src/sounds.js` | Review schedule, stages, planning, sound lessons and pronunciation drills |
| `src/player.js`, `src/sitting.js` | Exercise controls, answer checking, timers, teach-back and audit |
| `src/app.js` | Navigation, study plan, word deck, record and settings |
| `tests/check.mjs` | Corpus fingerprints, generated exercises, scheduling and progress tests |
| `tests/browser.mjs`, `tests/smoke.mjs` | Chrome driver and interactive checks including storage failures and two tabs |
| `tests/course.mjs` | Narrow-screen checks for every chapter and couplet, plus a complete pass through the path and audit |

### Text and fonts

The existing corpus comes from [tk120404/thirukkural](https://github.com/tk120404/thirukkural)
(Apache License 2.0), as packaged in `@crrajaguru/thirukkural` 0.1.4. It includes the Tamil
text and chapter names, G. U. Pope's English verse (1886) and the English prose by
W. H. Drew (1840, kurals 1–630) and John Lazarus (1885, kurals 631–1330).
The generator repairs encoding, spacing and title errors. It omits the modern translation
and the three modern Tamil commentaries. The worked lessons use their own checked text.

The inputs are only needed to regenerate the corpus. The generator accepts the two source JSON
files and an output path, in this order.

```sh
python3 -I kural-vazhi/tools/kural_data.py thirukkural.json detail.json kural-vazhi/src/kural-data.js
```

Review changes before updating the hashes in `tools/corpus.json`. The original fingerprints use
UTF-8 with CRLF line endings. `tests/check.mjs` normalizes line endings before comparing the text.
The ten metrical exceptions in `src/library.js` come from `uraikal` 0.3.0 via `tools/kural_seer.py`.
`tools/fetch_fonts.py` generates the embedded font data. Neither tool is needed to build or use the app.
