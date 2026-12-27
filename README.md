# Anime club

Stats, an anime draft and song rooms for a group of friends, built from their public MyAnimeList lists.
Plain HTML, CSS and JavaScript.

## Preview
`python tools/serve.py`, then open http://127.0.0.1:8123

## Check and publish
- `python -X utf8 tools/check.py` plays the whole site in about 80 seconds: auctions with two and three players, solo, a song room, every page on desktop and phone sizes, and the balance simulations. It needs Chrome. Games run 8 times faster and stay on this computer. Screenshots land in `tools/.cache/shots`. `--only odd,solo` runs just those, and `--clock` confirms that fast games end like normal ones.
- `python -X utf8 tools/publish.py "What changed"` runs the check, publishes, and waits until it's live.
- `index.html` lists a fingerprint for each file, written by `publish.py`. Without a fresh one, browsers keep old files, so publish that way even for small edits. Open pages move to a new version when someone changes page or comes back to the tab, never during a game.
- Local games don't test `database.rules.json`. After changing what rooms save, play one game online.

## Update lists or add a friend
1. Ask them first: their scores and drops become public here.
2. Add their username and a color to `friends.json`.
3. Run `python tools/update.py` (about 2 minutes), then `python -X utf8 tools/reviews.py` (about 6 minutes the first time).
4. For songs, add openings and endings to `tools/extra_songs.json` and run `python -X utf8 tools/songs.py extra`. Each one is kept only if Wikipedia and Deezer agree with it.
5. Publish as above.

## Online rooms (Firebase)
Already set up: project `anime-club-6a43c` on the free plan, with the config in `js/config.js`. After editing `database.rules.json`, paste it into the database's Rules tab and publish, or the change does nothing.

To move to another project:
1. Make a project at https://console.firebase.google.com. Google Analytics isn't needed.
2. Security > Authentication > Sign-in method: turn on **Anonymous**.
3. Databases & Storage > Realtime Database: create it in **locked mode**, then paste `database.rules.json` into the Rules tab and publish.
4. On the project overview, add a Web app (`</>`) and copy its `firebaseConfig` into `js/config.js`. Check that `databaseURL` is included.

## The auction (drafting with friends)
`js/auction.js` holds the rules and `js/stage.js` the screens. Everything is worked out from the room's seed and its log of bids, so every screen agrees.

- Eight slots in two halves. `SLOTS` sets their order and worth: Animation and Story x1.5, Main character/s, Ending and the genre slot x1.25, the rest x1.
- Each round shows two more shows than there are bidders; Animation, Story and the genre round show three more. Animation and Story always include two well-known shows that score 8 or more there.
- Each round has one auction, for first pick, starting at $1. The winner takes any show and the others pick in order of their last bid. Every show has a price: half its value (`tune.tag`), or $4 for the face-down one (`tagOf`). The winner pays their bid or the price, whichever is higher; the others pay half their last bid (`tune.share`) or the price. People can only take shows they can afford while keeping $1 for each slot they have left. If that's none of them, they get the cheapest for what they have (`choices`, `owes`). Ties go to whoever has more money, then to an order that rotates.
- The last show is face down. Anyone can pick it, but it only turns over once it's taken. If nobody picks it, it stays secret. Anyone who runs out of time gets the face-up show they rated highest (`autoPick`).
- A show goes in any empty slot, and filling the current category multiplies it by 1.25 (`tune.home`).
- Any show a player in the game rated 10 gets the galaxy card and the full-screen reveal. Shows someone rated 1 or 2 look dirty and broken. `special` decides, and `look` in `js/stage.js` draws them.
- Ratings are compared with how that person usually rates (`fairly`), so someone who rates harder gets the same chances. Drafting alone uses the real rating.
- Halfway, each player picks a genre (`GENRES`), which sets their genre slot and a bonus of up to 20 points.
- One house rule per game (`RULES`). "Draft again" doesn't repeat one until all have been seen.
- Signature shows are listed in `data/signatures.json`, by exact title. The owner gets +1, and a rival who wins it gets +2.
- Clocks are in `T`, in milliseconds.
- The host's screen closes each sale and picks for anyone who runs out of time. If the host is asleep or gone, the next person's screen does it.

A slot scores its hidden score, plus or minus the rating (`POWER` in `js/market.js`), plus perks, times its bonuses and worth. There is no upper limit. If anyone votes, the result is 60% of the points plus a 40-point share of the vote. With two bidders, only guests' votes count. When a change makes older auctions unplayable, raise `VERSION` in `js/stage.js`.

Money limits are checked by each screen, not by the database, so a technical friend could get around them.

## Drafting alone
`js/market.js` holds the rules. Slots are filled in order, with five shows for each. The budget is $100 for 10 slots or $60 for 6. Prices run from $1 to $25 and follow a show's overall AniList score, not how good it is in that slot. One random slot is 40% off and another costs 40% more. The cheapest show left always costs $1.

Points:
- 70 for an average of 10 per slot. A slot is its hidden score changed by your rating: 1/10 takes 4 away, 2 takes 2.5, 3 takes 1, 4 takes 0.25, 5 does nothing, 6 adds 0.25, 7 adds 0.5, 8 adds 1.25, 9 adds 2.5, 10 adds 4. It can pass 10.
- 15: picks sharing at least two genres or tags with the theme
- 15: genres and tags the picks have in common with each other

Builds and best scores are saved in that browser only. When a change makes older drafts unplayable, raise `RULES` in `js/draft.js`.

## Slot scores
`python -X utf8 tools/reviews.py` writes `data/scores.json` from five sources: Claude's own scores in `tools/critic.json`, category ratings from MyAnimeList reviews up to October 2020 ([public-domain dataset](https://www.kaggle.com/datasets/stoicstatic/mal-top-10k-anime-details)), praise and complaints in AniList reviews, character popularity, and overall AniList score. The weights are at the top of the file. To correct a score, edit the show in `tools/critic.json` and run it again. New shows work without an entry there, but score better with one.

Genre scores come from `tools/genres.txt`: one line per show, with a letter for each genre it belongs to and a score from 1 to 9 (`a` is 10). The letters are explained in `tools/reviews.py`.

## Look and sound
- Every section is a `block(color, ...)` from `js/core.js`; colors are in `TONES`.
- `js/motion.js` adds scroll effects through `data-in` and `data-count`. Pages show everything without it, and it stays off when someone prefers reduced motion.
- `js/sound.js` makes the sound effects. They never play over a song clip.
