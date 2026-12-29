# Anime club

Stats, an anime draft and song rooms for a group of friends, built from their public MyAnimeList lists.
Plain HTML, CSS and JavaScript.

## Preview
`python tools/serve.py`, then open http://127.0.0.1:8123

## Check and publish
- `python -X utf8 tools/check.py` plays the whole site in about 7 minutes: drafts with two and three players and every random event, the daily draft, a song room, every page on desktop and phone sizes, and the balance simulations. It needs Chrome. Games run 8 times faster and stay on this computer. Screenshots land in `tools/.cache/shots`. `--only odd,solo` runs just those, and `--clock` confirms that fast games end like normal ones.
- `python -X utf8 tools/publish.py "What changed"` runs the check, publishes, and waits until it's live.
- `index.html` lists a fingerprint for each file, written by `publish.py`. Without a fresh one, browsers keep old files, so publish that way even for small edits. Open pages move to a new version when someone changes page or comes back to the tab, never during a game.
- Local games don't test `database.rules.json`. After changing what rooms save, play one game online.

## Update lists or add a friend

The Stats pages update themselves: a GitHub job (`.github/workflows/lists.yml`) runs `tools/daily.py` every day and writes `data/live.json`. It changes nothing if a list comes back empty or much smaller. The games keep `people.json` and `anime.json`, since new shows first need scores and songs, and a change would alter the daily draft halfway through the day. To bring the games up to date:
1. Ask them first: their scores and drops become public here.
2. Add their username and a color to `friends.json`. `style` is the seal on their signature cards, drawn in `style.css`: `ink` is a flame, `stage` a star, `crystal` a gem. Without one there is only the frame in their color.
3. Run `python tools/update.py` (about 2 minutes), then `python -X utf8 tools/scores.py` (instant). It names the shows that still need scores in `tools/critic.json` and badges in `tools/badges.txt`.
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

## The anime draft
Pick what you're making, win the shows it needs, best anime wins. `js/auction.js` holds the rules, `js/pitch.js` the pitches and boards, `js/events.js` the random events and `js/stage.js` the screens. Everything is worked out from the room's seed and its log of bids, so every screen agrees.

- **The pitch** is a type and a place, such as a rom-com in a classroom (`PITCHES`). Everyone picks one of three (`offers`), saved in `genres/<player>`. No two players are offered the same one, and last game's (`meta.seen`) wait a game.
- **The board** comes from the type (`TYPES`, `boardOf`): seven slots everyone has and one special slot. Two of the eight are big and count x2 (`tune.big`).
- **Stamps:** every show has a mood and a world (`tools/badges.txt`). Matching the type or the place is "Fits!", matching both is "Perfect fit!" and worth double (`fitOf`). They're added after the x2. Harder types get more points per stamp (`stampOf`). A show that's great at the type's special slot fits there whatever its mood is. The opposite mood with nothing at all for the special slot "Clashes!" and loses the same points. Animation and Soundtrack are about quality, so they never get a stamp.
- **Steals:** the bid winner who takes a show that doesn't fit them, but fits someone they outbid, gets the points that stamp would have been worth (`p.steal`). Not for face-down shows, heists or playing alone.
- **Unrated shows** count as a guessed rating: the average of the show's scores, between 4 and 8 (`guessOf` in `js/market.js`). The card says "guess" next to it.
- **A 9/10** from one person is a card of its own and adds 2 for whoever takes it (`tune.nine`), on top of what the rating is worth to its owner.
- **The ending** waits for the host: `meta/reveal` holds how many slots are shown and when the last one started, so every screen shows the same.
- **Main characters:** the slot is worth the character you cast, not the show. A duo is the average of the two, plus 2.5 if the pair is iconic. The stamp there goes by the characters. Only a show's main characters can be cast.
- **The deal** (`deal`) waits for the pitches. Everyone gets the same number of shows that fit theirs. Every game has each person's signature, a shared favorite and a hated show, face up. The last card is the mystery show. Shows from the host's last three games (`meta.past`, kept in the browser as `club-recent`) go to the bottom of the deck. The daily draft doesn't look back.
- **Bidding:** the best show for this table (`want`) turns up first and everyone bids on first pick. The other cards turn over after the sale, and the winner can take any of them. The winner pays their bid, everyone else half their own last bid or $1 (`lostPrice`). There are no prices with friends. Ties go to whoever has more money, then to an order that rotates.
- **Random events** come in one of four games, somewhere in rounds 3 to 7 (`CHANCE`, `eventOf`). The host can turn them off or get one every game (`meta.events`). In a heist the winner takes a show from someone's lineup, and that person gets a free one from the table.
- **Nothing gives a score or a fit away before a show is placed.** The table has the art, the title and everyone's ratings.
- **A round never scrolls.** `fitIn` shrinks the middle of the screen until it fits between the players and the buttons. The page has one color (`STAGE`) from the pitches to the result.
- `special` decides what kind of card a show gets, and `look` in `js/stage.js` draws it. From best to worst: signatures, 10/10s that aren't signatures (one golden style and a 3.2 second entrance), simple full art for shared favorites and 9/10s, torn cards for split shows (a 6 or more from someone and a 1 or 2 from someone else), metal variants, default cards, and faded ones for a 1/10 or 2/10. A card turns over with one CSS animation (`turning`), and the next round's art loads a round early (`ahead`). Glitched cards show their picture half loaded, with a rolling multiplier that never gives away the real one.
- **Signatures** live in `js/signature.js`: a poster from MyAnimeList (the cover if it doesn't load), an idle animation and a 5.4 second entrance for each of the nine shows. Every season of a show shares its look. The styles are at the end of `style.css`, the real recordings in `sfx.signature` and the show's own song in `SONGS` (shared 10/10s have theirs in `TENS`). `prepare` in `js/clips.js` loads the song a round early, and `intro` plays it muffled until the card lands, where its big moment hits. Without the song, `sfx.signature` plays melodies instead. A song whose best moment is in no preview can be a short cut in `audio/`, like `silent-voice.mp3`; it plays as it is.
- Ratings are compared with how that person usually rates (`fairly`), so someone who rates harder gets the same chances.
- Plain cards can be a variant (`VARIANTS`): silver, gold, prismatic or glitched. A glitched card's score is multiplied by one of `GLITCH`, which averages exactly 1 and can go negative. Both come from the room's seed, so everyone sees the same.
- Signature cards are full art, designed around their show: `DESIGN` in `js/signature.js` links a title to a pattern, and `style.css` gives that pattern its colors and font. The patterns are drawn by `python tools/foils.py [names]` into `img/foil`. A signature without a design still gets full art, just no pattern. Most special fonts are cut down to the letters in use, so a new title in one also needs its letters in the `text=` part of the first font link in `index.html`. The fonts for loved and hated shows are loaded whole.
- Signature shows are listed in `data/signatures.json`, by exact title. A signature or a shared favorite adds 3 (`tune.bonus`), whoever has it.
- Clocks are in `T`, in milliseconds. Cards are dealt and turned over by the room's clock, so everyone sees the same thing. The page is rebuilt on every change, so animations work out how far along they are instead of starting again.
- The host's screen closes each sale, picks for anyone who runs out of time and ends the game. If the host is asleep or gone, the next person's screen does it.

A card scores its hidden score, the rating (`POWER` in `js/market.js`) and any perks, then x2 in a big slot or the glitch, then the stamp. A lineup's score is the sum. If anyone votes, their share of the vote adds up to 55 points (`VOTES`), about 40% of a normal score. `breakdown` turns a card's score into the list people see when they tap it, and it always adds up exactly.

The ending is in `js/finale.js`: one slot at a time, everyone's card turns over and its points land on their total, the two big slots last. Opening a game that's already over goes straight to the final screen. With two bidders, only guests' votes count. When a change makes older drafts unplayable, raise `VERSION` in `js/stage.js`. Older builds had other slots (`OLD_SLOTS`) and still show up in the Gallery.

`tools/test/sim.js` plays thousands of games with bots that think in different ways. The rules are fair when someone who wants good shows that fit beats both quality alone and fit alone, and no list, type, place or way of bidding wins by itself. `tools/test/scene.js` puts any moment of a draft on the page, to look at it or measure it.

Money limits are checked by each screen, not by the database, so a technical friend could get around them.

## The daily draft
`js/solo.js`. The game is the auction's, with `meta.solo` set: same pitches, boards, events and scoring, but no bidding, and all cards turn up at once. You pay each show's price from $100 (`tagOf`), which follows its overall reputation. The face-down show costs $4 (`tune.soloMystery`).

- Everyone gets the same cards, drawn from everyone's lists, and the same three pitches. The cards suit all three. The seed is the date.
- One try a day. The game is kept in the browser under the person's name, so closing the page loses nothing. If someone already has a score today, they see their result instead.
- Practice games are unlimited. The best score, daily or practice, is the record.
- Scores go in the online `gallery`, as `day-<date>-<name>_<uid>` or `rec-<seed>-<name>_<uid>`. The database lets each be written once. Scores that can't be sent wait in the browser (`club-out`).
- `deckOf` is a fingerprint of the cards, prices and scores. If an update changes them during the day, scores from before are listed separately. Update lists early or late in the day to avoid that.
- Raise `V` in `js/solo.js` when a rules change makes old scores unfair to compare. Records start over, and the Gallery keeps the builds.
- It runs on trust: there are no accounts.

## Slot scores
`python -X utf8 tools/scores.py` writes `data/scores.json`. How each slot is judged is written at the top of that file.

- `tools/critic.json` has Claude's score for every show in every slot, by craft and never by popularity. To correct one, edit it there and run the script.
- `tools/favorites.json` has ten favorites per person. They keep the better of the new score and the one from before the crowd was dropped, but a weak spot is lifted to 5 at most.
- `tools/badges.txt` has one line per series with its mood, world and heart. The pitches use the mood and the world.
- `tools/characters.txt` has every main character's score, the types they suit and the iconic pairs. `STAKES` in `tools/scores.py` sets how much a weaker choice costs. Who counts as a main character comes from AniList and is saved in `data/cast.json`.
- `tools/moments.txt` has the scores for the special slots, such as chemistry or fights. A show without one gets a 3.
- `PUSH` makes each show's own strengths and weaknesses count a bit more, so the best-known show isn't always the right pick.

## Look and sound
- Every section is a `block(color, ...)` from `js/core.js`; colors are in `TONES`.
- `js/motion.js` adds scroll effects through `data-in` and `data-count`. Pages show everything without it, and it stays off when someone prefers reduced motion.
- `js/sound.js` plays the sound effects from `audio/sounds.mp3`. They never play over a song clip.
- `python -X utf8 tools/sounds.py <folder>` builds that file. Cards, chips and knocks are recordings from [Kenney's](https://kenney.nl/assets/category:Audio) Casino Audio, Impact Sounds and Interface Sounds (public domain, CC0). The music in the draft is `audio/draft.mp3`, made by `tools/bgm.py` from "A cup of tea" in the CC0 [lofi Compilation](https://opengameart.org/content/lofi-compilation) on OpenGameArt, has its own volume slider, and is played by `js/bgm.js`. The signature entrances use CC0 recordings from [OpenGameArt](https://opengameart.org), listed in the script. The chimes, bells and booms are made by the script.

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
- **The lobby** page is in `js/frame.js`, shared by both games. `js/lobby.js` fills it in for the songs (settings and games), `js/draftlobby.js` for the anime draft (random events). Everyone but the host gets the same page without the buttons. Who you are is picked once and kept in the browser (`whoAmI` in `js/room.js`), and a lobby (`slipIn`) lets you straight in under that name unless someone there already has it.
- **Saved results** (`js/results.js`): when a song game with two or more players ends, each player with a list saves one record in the online `gallery`, as `song-<room>-<seed>_<uid>`. `recordOf` works it out from the room. `data/history.json` has the games from before December 28, 2026 in the same shape. The Gallery page skips them.
- **The daily quiz** is in `js/songday.js`. Its game stays in the player's browser, and the score goes to the online gallery like the daily draft's.
- **Insert songs** are picked by hand: `inserts` in `tools/song_notes.json`. Add a line there, then run `tools/songs.py` and `tools/song_facts.py`.
- **Sound needs a tap.** Browsers play nothing until someone has tapped the page, and a friend can get into a room without one (an invite link, or an update that reloads the page after "Play again"). The lobby then shows "Tap for sound". `js/clips.js` remembers which song should be playing (`asked`), and any tap brings it back at the right spot (`revive`). `unlock` never replaces a song that's there. The check `songtap` plays this with the browser's normal rules; every other check has sound allowed.
- Songs are `d` plus a Deezer id or `a` plus an Apple id. Changing one loses its ratings.
