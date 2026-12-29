# Anime club

Stats, an anime draft and song rooms for a group of friends, built from their public MyAnimeList lists.
Plain HTML, CSS and JavaScript.

## Preview
`python tools/serve.py`, then open http://127.0.0.1:8123

## Check and publish
- `python -X utf8 tools/check.py` plays the whole site in about 2 minutes: auctions with two and three players, the daily draft, a song room, every page on desktop and phone sizes, and the balance simulations. It needs Chrome. Games run 8 times faster and stay on this computer. Screenshots land in `tools/.cache/shots`. `--only odd,solo` runs just those, and `--clock` confirms that fast games end like normal ones.
- `python -X utf8 tools/publish.py "What changed"` runs the check, publishes, and waits until it's live.
- `index.html` lists a fingerprint for each file, written by `publish.py`. Without a fresh one, browsers keep old files, so publish that way even for small edits. Open pages move to a new version when someone changes page or comes back to the tab, never during a game.
- Local games don't test `database.rules.json`. After changing what rooms save, play one game online.

## Update lists or add a friend

The Stats pages update themselves: a GitHub job (`.github/workflows/lists.yml`) runs `tools/daily.py` every day and writes `data/live.json`. It changes nothing if a list comes back empty or much smaller. The games keep `people.json` and `anime.json`, since new shows first need scores and songs, and a change would alter the daily draft halfway through the day. To bring the games up to date:
1. Ask them first: their scores and drops become public here.
2. Add their username and a color to `friends.json`. `style` is the seal on their signature cards, drawn in `style.css`: `ink` is a flame, `stage` a star, `crystal` a gem. Without one there is only the frame in their color.
3. Run `python tools/update.py` (about 2 minutes), then `python -X utf8 tools/reviews.py` (about 6 minutes the first time).
4. For songs, run `python -X utf8 tools/songs.py`, then `python -X utf8 tools/song_facts.py`. The first looks up only songs that are new (Deezer, then Apple's Japanese store, guess rates, YouTube) and keeps them in `tools/song_data.json`. The second works out difficulty and labels without the internet, so run it again after editing `tools/song_notes.json`.
5. Publish as above.

## Online rooms (Firebase)
Already set up: project `anime-club-6a43c` on the free plan, with the config in `js/config.js`. After editing `database.rules.json`, paste it into the database's Rules tab and publish, or the change does nothing.

To move to another project:
1. Make a project at https://console.firebase.google.com. Google Analytics isn't needed.
2. Security > Authentication > Sign-in method: turn on **Anonymous**.
3. Databases & Storage > Realtime Database: create it in **locked mode**, then paste `database.rules.json` into the Rules tab and publish.
4. On the project overview, add a Web app (`</>`) and copy its `firebaseConfig` into `js/config.js`. Check that `databaseURL` is included.

## Stats and Compare

- `js/person.js` is the page: `#stats-<name>-<tab>`, with the tabs `anime`, `songs` and `games`. Each `panel` has a `sig` (what it shows) and is only filled again when that changes, so a new rating or a finished game moves the charts without redrawing the page.
- `js/charts.js` draws the charts, without a library. Each is an element with `set(data)`. `lit()` gives a player's color on the dark panels; those were checked for color blindness.
- `js/games.js` turns saved games into numbers. Put the code of a room used for testing the live site in `TESTS`, so its results don't count.
- The cards come from the drafts (`face` in `js/stage.js`, `songCard`). `finish` in `js/parts.js` picks which design a show gets on someone's page.
- `js/compare.js` is the Compare page: `#compare`, `#compare-songs`, `#compare-songs-<name>--<name>`. The circles on top (`strings` in `js/charts.js`) choose everyone or a pair, and every panel follows. Old `#versus` links lead there.
- `js/parts.js` holds what both pages share: cards that turn over, songs that play, `panel`, the numbers (worked out once until something changes) and `follow`, which brings in new ratings and games.
- `js/stats.js` has the home page, the numbers from someone's list (`profile`), and how lists compare (`versus`, `group`).

## The auction (drafting with friends)
`js/auction.js` holds the rules and `js/stage.js` the screens. Everything is worked out from the room's seed and its log of bids, so every screen agrees.

- Eight slots in two halves. `SLOTS` sets their order and worth: Animation and Story x1.5, Main character/s, Ending and the genre slot x1.25, the rest x1.
- Each round shows two more shows than there are bidders; Animation, Story and the genre round show three more.
- Rounds lean toward their slot: all but one of the shows are known for it, meaning it scores a bit better there than in the show's other slots (`themed`, `tune.known`). Shows from the host's last three games (`meta.past`, kept in the browser as `club-recent`) only come back when nothing else fits. The daily draft doesn't look back. The genre round deals shows that fit someone's genre. The mystery show can be anything.
- Animation and Story are stacked (`STACKED`): they always include three well-known shows that score 8 or more there (`tune.great`), and shows that good are kept for them. The screens mark them from the start, so people save money.
- Each round has one auction, for first pick, starting at $1. The winner takes any show and the others pick in order of their last bid. Every show has a price: half its value (`tune.tag`), or $4 for the face-down one (`tagOf`). The winner pays their bid or the price, whichever is higher; the others pay half their last bid (`tune.share`) or the price. People can only take shows they can afford while keeping $1 for each slot they have left. If that's none of them, they get the cheapest for what they have (`choices`, `owes`). Ties go to whoever has more money, then to an order that rotates.
- The last show is face down. Anyone can pick it, but it only turns over once it's taken. If nobody picks it, it stays secret. Anyone who runs out of time gets the face-up show they rated highest (`autoPick`).
- A show goes in any empty slot and scores the same there whichever round it came from. `slotScreen` in `js/stage.js` is the full-screen choice.
- `special` decides what kind of card a show gets, and `look` in `js/stage.js` draws it. A 10 gets the galaxy card and a full-screen entrance. A show with a 10 and nobody below 8 is loved by everyone: no single name, and with two or more 10s the big entrance. A 1/10 gets the black hole, two of them if two people gave it. A lowest rating of 2 is the bottom of the barrel. Hated shows (`.hated`) keep the normal card layout, but rusty, stained and crooked (`rust`, `wear` and `chip` in `tools/foils.py`), because full art is a reward. A signature show keeps its own card whatever the others think. A shared favorite without a 10 (`.fans`) sits between a normal card and full art: a piece of card for each fan in their color, with the texture of what the show is best at.
- Ratings are compared with how that person usually rates (`fairly`), so someone who rates harder gets the same chances.
- Halfway, each player picks a genre (`GENRES`), which sets their genre slot and a bonus of up to 20 points.
- Plain cards can be a variant (`VARIANTS`): silver, gold, prismatic or glitched. A glitched card's score is multiplied by one of `GLITCH`, which averages exactly 1 and can go negative. Both come from the room's seed, so everyone sees the same.
- Shows from one studio, year or genre form combos (`COMBOS`) that multiply their points. Each show uses only its best one. Cards say what they would start or grow (`comboWith`).
- Signature cards are full art, designed around their show: `DESIGN` in `js/stage.js` links a title to a pattern, and `style.css` gives that pattern its colors and font. The patterns are drawn by `python tools/foils.py [names]` into `img/foil`. A signature without a design still gets full art, just no pattern. Most special fonts are cut down to the letters in use, so a new title in one also needs its letters in the `text=` part of the first font link in `index.html`. The fonts for loved and hated shows are loaded whole.
- During a round the page keeps one color (`SCENE`). Everything follows `--page` in `style.css`.
- One house rule per game (`RULES`), unless the host turned them off or picked one (`meta.house`). "Draft again" doesn't repeat one until all have been seen.
- Signature shows are listed in `data/signatures.json`, by exact title. The owner gets +4, and a rival who wins it gets +5. A shared favorite is +4.
- Clocks are in `T`, in milliseconds. Cards are dealt and turned over by the room's clock, so everyone sees the same thing. The page is rebuilt on every change, so animations work out how far along they are instead of starting again.
- The host's screen closes each sale and picks for anyone who runs out of time. If the host is asleep or gone, the next person's screen does it.

A slot scores its hidden score, plus or minus the rating (`POWER` in `js/market.js`), plus perks. That sum goes through a curve (`tune.curve`, `tune.level`) so great picks count for more and weak ones for less. Then come the glitch, the combo, and the slot's worth. There is no upper limit. If anyone votes, their share of the vote adds up to 66.7 points, the same as a 60/40 split. `breakdown` turns a card's score into the list people see when they tap it, and it always adds up exactly.

The ending is in `js/finale.js`: a showdown slot by slot, then the final screen. Opening a game that's already over goes straight to the final screen. With two bidders, only guests' votes count. When a change makes older auctions unplayable, raise `VERSION` in `js/stage.js`.

Money limits are checked by each screen, not by the database, so a technical friend could get around them.

## The daily draft
`js/solo.js`. The game is the auction's, with `meta.solo` set: same cards, slots, house rules and scoring, but no bidding. You pay each show's price from $100. Prices are 3 times the auction's (`tune.solo`), and the face-down show costs $4 (`tune.soloMystery`).

- Everyone gets the same cards, drawn from everyone's lists. The seed is the date, and each house rule comes up once every 13 days (`ruleOf`).
- One try a day. The game is kept in the browser under the person's name, so closing the page loses nothing. If someone already has a score today, they see their result instead.
- Practice games are unlimited. The best score for each house rule, daily or practice, is its record.
- Scores go in the online `gallery`, as `day-<date>-<name>_<uid>` or `rec-<rule>-<seed>-<name>_<uid>`. The database lets each be written once. Scores that can't be sent wait in the browser (`club-out`).
- `deckOf` is a fingerprint of the cards, prices and scores. If an update changes them during the day, scores from before are listed separately. Update lists early or late in the day to avoid that.
- Raise `V` in `js/solo.js` when a rules change makes old scores unfair to compare. Records start over, and the Gallery keeps the builds.
- It runs on trust: there are no accounts.

## Slot scores
`python -X utf8 tools/reviews.py` writes `data/scores.json` from five sources: Claude's own scores in `tools/critic.json`, category ratings from MyAnimeList reviews up to October 2020 ([public-domain dataset](https://www.kaggle.com/datasets/stoicstatic/mal-top-10k-anime-details)), praise and complaints in AniList reviews, character popularity, and overall AniList score. The weights are at the top of the file. To correct a score, edit the show in `tools/critic.json` and run it again. New shows work without an entry there, but score better with one.

Genre scores come from `tools/genres.txt`: one line per show, with a letter for each genre it belongs to and a score from 1 to 9 (`a` is 10). The letters are explained in `tools/reviews.py`.

## Look and sound
- Every section is a `block(color, ...)` from `js/core.js`; colors are in `TONES`.
- `js/motion.js` adds scroll effects through `data-in` and `data-count`. Pages show everything without it, and it stays off when someone prefers reduced motion.
- `js/sound.js` plays the sound effects from `audio/sounds.mp3`. They never play over a song clip.
- `python -X utf8 tools/sounds.py <folder>` builds that file. Cards, chips and knocks are recordings from [Kenney's](https://kenney.nl/assets/category:Audio) Casino Audio, Impact Sounds and Interface Sounds (public domain, CC0). The chimes, bells and booms are made by the script.

## Songs quiz

`js/quiz.js` holds the rules, `js/songs.js` the screens and `js/taste.js` the ratings. The host decides every round once (`buildRounds`), and points are worked out from the answers alone (`scoreGame`), so all screens agree.

- `js/ask.js` is the question screen and the moment a bonus gets before its song (`leadOf` adds the time for it). `js/clips.js` plays the clips through the page's mixer in `js/sound.js`, which is what makes the volume sliders work on iPhones and the wave follow the song.
- `js/wrapped.js` is the ending. The host's clicks are saved in `meta/recap` as a slide and a time. Every screen works out the current slide from that, so it goes on without the host.
- **Questions** are in `KINDS` and `GROUPS` in `js/quiz.js`; `options` makes the choices and `judge` gives 1, a half (one song of two at once) or nothing. Their colors and shapes are in `ASK` in `js/ask.js`. The daily quiz is pinned to `FIRST_KINDS`: changing how those three are picked changes everyone's daily songs.
- **Sound twists** (`twist` in `js/clips.js`) load the clip as data, so it can be reversed, sped up, mixed with another or muffled.
- **Which character?** uses the gender and fan count in `data/cast.json`. `python tools/update.py --cast` refreshes just those.
- **Full clip** (`cfg.clip` is 30) plays straight through, and `speedy` turns the time into points.
- **Questions about your song ratings** (`one`, `duel`, `mean`) keep the ratings inside the question, so a rating given during the game changes nothing. Whoever a `duel` is about (`q.u`) sits it out and gets the others' average. It picks somebody who isn't playing when it can.
- **Songs they'd like**, on the Stats page, is in `js/guess.js`: a small ridge regression on the person's score for the show, their friends' ratings and the song's popularity. On ratings it hadn't seen it was 1.2 points off when a friend had rated the song and 1.6 when nobody had. Popularity alone was 1.8 off, and its top tenth got 7 on average instead of 8 to 9.
- **Repeats.** Each browser remembers what it has heard (`js/heard.js`, `club-heard`) and puts that list next to the player's name in the lobby (`players/<id>/heard`). `byMemory` in `js/quiz.js` then makes about 4 of 5 songs new to everyone and picks the old ones by how long ago they were heard. Songs and shows from the last three games (`REST`) wait. The daily quiz is the same for everyone and only adds to the list. A show that comes back brings the song that has waited longest, new ones first. That also goes for the playlist draft (`next` in `buildMix`), which otherwise picks its shows without the memory. The only exception is the iconic song every draft has, when all of them have been heard. The playlist draft is stricter: `buildMix` only takes songs nobody in the room has heard until they run out, and then picks at random, but never from the last 10 games. Hated songs are few and reach that point first, so every draft still has them. A player with a list also gets back what they heard on other devices, from the finished games in the online gallery (`heard`), and in the drafts before the site remembered them (`data/heard.json`).
- **Difficulty** is how well known a song is (`ease`, 0 to 100): mostly its guess rate in Anime Music Quiz, then YouTube views, Deezer rank and the show's popularity. The tiers split the list 27, 30, 25 and 18 percent, from easy to brutal.
- **Labels** judge the song apart from its show. The rules are in `tools/song_facts.py`; published lists, awards and hand-made calls are in `tools/song_notes.json`. Songs without enough evidence get none.
- **Ratings** are saved under `ratings/<player>/<song>`. That needs the `ratings` part of `database.rules.json` to be published. Until then they wait in the player's own browser and are sent later.
- **Bid on seconds** (`cfg.mode` is `bid`) uses the draft's bids in `lots`: `c` points, `n` seconds, `w` twist. The database only takes bids that go up, so the points are what's compared. `PAY` and `TWISTS` in `js/quiz.js` set what they're worth. The winner answers alone, for or against all the points. After a miss, `stealOf` works out when the others hear the clip and for how long, from the answers alone, so nothing extra is saved. Doing the same thing every time (1 second, never bidding, one twist) has to lose to judging each song, on every hint level; `tools/test/quiz.js` checks it.
- **Hints** (`HINTS`, `cfg.hints`) are easy, normal, hard or expert. On expert you type the show: `js/search.js` looks through every title on the site and the other names in `data/titles.json`, which `python tools/titles.py` gets from AniList for shows that don't have them yet.
- **Bid clips** (`snip` in `js/clips.js`) play decoded, for exactly the time of the bid, from the first moment that's loud enough (`loudAt`). Saved bid games keep each bid's seconds, twist and result (`bids` in `js/results.js`), for repricing the twists later.
- **The playlist draft** (`cfg.mode` is `mix`): `js/mix.js` has the rules and the formula, `js/playlist.js` the screens, `js/entrance.js` the entrances, `js/clips.js` the clip player. Bids go in `lots` and votes in `votes`, like the anime draft's.
  - `buildMix` decides the whole game once, on the host's screen: which songs come up, how big each entrance is (`e`), its card (`k`) and whose rating it is (`by`). Every game gets an iconic song, and big songs never come twice in a row. The song ratings from that moment are kept in `meta/taste`, so nothing changes during a game.
  - A third more songs come up than there are places in the playlists (`songsUp` in `js/quiz.js`): 24 for three players with 6 each. With few matching shows it's fewer, but never less than the places.
  - A show can have two songs in a game (`SAME` in `js/mix.js`), never back to back.
  - A song starts at `songAt` and keeps playing until the next one. Its key in `music()` stays the same through every redraw, so a bid can't restart it.
  - Entrance lengths and the moment the song hits are in `ENTER`. All their timing hangs on `--late`, `--hit` and `--k` in `style.css`, so a redraw picks up where it was.
  - What a show is best at (`js/spec.js`) picks the texture and the entrance of its songs. It's only a look. `js/songcard.js` draws the card; the textures come from `tools/foils.py`.
  - How good a song is (`quality`, 0 to 10) is the same for everyone: the group's average counts for 60, 80 or 90% with one, two or three ratings (`TRUST`), and the rest is `popularity`. The averages are fixed when the game starts (`meta/group`). Quality stays off the screen until a song is sold, then it's on the card and decides the shine.
  - Points are `pointsOf`: 40 for a 10, and `cfg.gap` times less for every point below that. `cfg.score` picks the scoring system (`SCORES` in `js/quiz.js`). `rescore` gives the same game under other settings, for "Score it another way" on the results page.
  - Up to `cfg.each` songs of a playlist count, the ones worth the most. Empty places cost nothing. Special cards come on top. Each bonus adds 10% of what the songs earn (`BONUS`, two at most) and the secret goal 5%, so they matter at every gap. On 23 real games the old 2-point bonuses never changed a winner; these changed 2.
  - Songs somebody has rated come back: up to a third of a game (`back` in `buildMix`).
  - After the last song: `count` (the countdown, from everyone's weakest song to their best, times in `countOf`), `pick` (only if the host chose votes and there are three or more players), `crown` (the winner), then `done`. The points are saved in `meta/final` when the countdown starts. The screens are in `js/mixend.js` and work out where they are from `meta/roundAt`.
  - `js/bonus.js` has the playlist bonuses, the secret goals, the DJ types and what the group's own ratings make of a song (`groupOf`: anthem, banned, or splits the room).
- **The lobby** page is in `js/frame.js`, shared by both games. `js/lobby.js` fills it in for the songs (settings and games), `js/draftlobby.js` for the anime draft (house rules). Everyone but the host gets the same page without the buttons. Who you are is picked once and kept in the browser (`whoAmI` in `js/room.js`), and a lobby (`slipIn`) lets you straight in under that name unless someone there already has it.
- **Saved results** (`js/results.js`): when a song game with two or more players ends, each player with a list saves one record in the online `gallery`, as `song-<room>-<seed>_<uid>`. `recordOf` works it out from the room. `data/history.json` has the games from before December 28, 2026 in the same shape. The Gallery page skips them.
- **The daily quiz** is in `js/songday.js`. Its game stays in the player's browser, and the score goes to the online gallery like the daily draft's.
- **Insert songs** are picked by hand: `inserts` in `tools/song_notes.json`. Add a line there, then run `tools/songs.py` and `tools/song_facts.py`.
- **Sound needs a tap.** Browsers play nothing until someone has tapped the page, and a friend can get into a room without one (an invite link, or an update that reloads the page after "Play again"). The lobby then shows "Tap for sound". `js/clips.js` remembers which song should be playing (`asked`), and any tap brings it back at the right spot (`revive`). `unlock` never replaces a song that's there. The check `songtap` plays this with the browser's normal rules; every other check has sound allowed.
- Songs are `d` plus a Deezer id or `a` plus an Apple id. Changing one loses its ratings.
