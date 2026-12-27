# Anime club

Stats, an anime draft and song rooms for a group of friends, built from their public MyAnimeList lists.
Plain HTML, CSS and JavaScript with no build step.

## Preview
`python tools/serve.py`, then open http://127.0.0.1:8123

## Update lists or add a friend
1. Ask them first: their scores and drops become public here.
2. Add their username and a color to `friends.json`.
3. Run `python tools/update.py` (about 2 minutes), then `python -X utf8 tools/reviews.py` (about 6 minutes the first time).
4. For songs, add openings and endings to `tools/extra_songs.json` and run `python -X utf8 tools/songs.py extra`. Each one is kept only if Wikipedia and Deezer agree with it.
5. Commit the changed files in `data/`.

## Online rooms (Firebase)
Already set up: project `anime-club-6a43c` on the free plan, with the config in `js/config.js`. After editing `database.rules.json`, paste it into the database's Rules tab and publish, or the change does nothing.

To move to another project:
1. Make a project at https://console.firebase.google.com. Google Analytics isn't needed.
2. Security > Authentication > Sign-in method: turn on **Anonymous**.
3. Databases & Storage > Realtime Database: create it in **locked mode**, then paste `database.rules.json` into the Rules tab and publish.
4. On the project overview, add a Web app (`</>`) and copy its `firebaseConfig` into `js/config.js`. Check that `databaseURL` is included.

## How the draft works
`js/market.js` holds the rules. Slots are filled in order. Each one lays out shows dealt evenly from the drafters' lists: one per player plus 3, or 5 when playing alone. Everyone buys one. The budget is $100 for 10 slots or $60 for 6. Prices run from $1 to $25 and follow a show's overall AniList score, not how good it is in that slot. One random slot is 40% off and another costs 40% more. The cheapest show left always costs $1.

Cards show only the price and people's ratings. Slot scores stay hidden until the end.

Score out of 100:
- 70: how good each pick is in its slot (1 to 10), changed by the drafter's own rating: 1/10 takes 4 away, 2 takes 2.5, 3 takes 1, 4 takes 0.25, 5 does nothing, 6 adds 0.25, 7 adds 0.5, 8 adds 1.25, 9 adds 2.5, 10 adds 4 (`POWER`)
- 15: picks sharing at least two genres or tags with the theme
- 15: genres and tags the picks have in common with each other

With friends the final result is 60% of this and 40% share of the vote. With two drafters, only guests' votes count. Solo builds and best scores are saved in that browser only. When a change makes older drafts unplayable, raise `RULES` in `js/draft.js`.

## Slot scores
`python -X utf8 tools/reviews.py` writes `data/scores.json` from five sources: Claude's own scores in `tools/critic.json`, category ratings from MyAnimeList reviews up to October 2020 ([public-domain dataset](https://www.kaggle.com/datasets/stoicstatic/mal-top-10k-anime-details)), praise and complaints in AniList reviews, character popularity, and overall AniList score. The weights are at the top of the file. To correct a score, edit the show in `tools/critic.json` and run it again. New shows work without an entry there, but score better with one.

## Look and sound
- Every section is a `block(color, ...)` from `js/core.js`; colors are in `TONES`.
- `js/motion.js` adds scroll effects through `data-in` and `data-count`. Pages show everything without it, and it stays off when someone prefers reduced motion.
- `js/sound.js` makes the sound effects. They never play over a song clip.
