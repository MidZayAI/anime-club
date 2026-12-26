# Anime club

Stats, an anime draft and song rooms for a group of friends, built from their public MyAnimeList lists.
Plain HTML, CSS and JavaScript with no build step.

## Preview
`python tools/serve.py`, then open http://127.0.0.1:8123

## Update lists or add a friend
1. Ask them first: their scores and drops become public here.
2. Add their username and a color to `friends.json`.
3. Run `python tools/update.py` (about 2 minutes), then `python -X utf8 tools/songs.py` (about 10 minutes the first time).
4. Commit the changed files in `data/`.

## Online rooms (Firebase)
Without this, rooms only work between tabs of one browser.
1. Make a free project at https://console.firebase.google.com. Google Analytics isn't needed.
2. Build > Authentication > Get started > Sign-in method > turn on **Anonymous**.
3. Build > Realtime Database > Create database > start in **locked mode**.
4. In the database's Rules tab, replace everything with `database.rules.json` and publish.
5. Project settings > Your apps > Web (`</>`) > register an app, then copy the `firebaseConfig` values into `js/config.js`. Check that `databaseURL` is included.
6. Authentication > Settings > Authorized domains: add your `github.io` address.

## Draft scoring
- 50: where each pick's score sits among all of your own scores
- 20: AniList average, from 55 (nothing) to 85 (full)
- 15: picks sharing at least two genres or tags with the theme
- 15: genres and tags the picks have in common with each other

The final result is 60% of this and 40% share of the vote. With two drafters, only guests' votes count.

Playing alone deals five shows a turn from one list, with one redeal a game, and uses the score without votes. Solo builds and best scores are saved in that browser only.

## Look and sound
- Every section is a `block(color, ...)` from `js/core.js`; colors are in `TONES`.
- `js/motion.js` adds scroll effects through `data-in` and `data-count`. Pages show everything without it, and it stays off when someone prefers reduced motion.
- `js/sound.js` makes the sound effects. They never play over a song clip.
