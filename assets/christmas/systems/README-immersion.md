# Christmas World: immersion and live operations

Four systems, one file each, plus a stylesheet next to it. They register through
`window.PTChristmas.register(id, api)` and write only inside the element the
engine hands them. Nothing here edits a shared page, a nav, the config, or
another system's element.

| id | file | what it does |
| --- | --- | --- |
| `christmas-objects` | `christmas-objects.js` / `.css` | ten interactive world objects: tree you decorate, fireplace, snow globe, bell, music box, old clock, map, snow cannon, portal, notice board |
| `christmas-radio` | `christmas-radio.js` / `.css` | the season's sound (synthesised, no audio files) and the broadcast feed: news, events, Santa, boss alerts, character lines, music list |
| `christmas-events` | `christmas-events.js` / `.css` | the eight dated season events and the surprise-event engine, with the fairness rules on the card |
| `christmas-archive` | `christmas-archive.js` / `.css` | the countdown to the close, and after the close the season archive: record, standings, winners, past seasons |

## Config entries

The four entries already exist in `assets/christmas/config.js` (order 40, 41, 50, 51) with `surface: 'inline'`. They ship `status: 'planned'` and `enabled: false`, so the engine never asks for a file until the flag is flipped and the status set to `live`. No `page` field: these four render into the slot the page gives them (`[data-xm-mount="<id>"]`), so they work on the home page, a hub page, or in a preview without a page file of their own.

## What the engine hands over, and what these files assume

Verified against the real engine on `index.html`:

- `ctx.el` is the page's slot section, not an element with an id. Each module tags the element it is given with its own root class (`xmo-root`, `xmr-root`, `xme-root`, `xma-root`) and the stylesheet scopes on that class, so it never depends on an id the engine does not create.
- `<html>` carries `data-xm-christmas-objects="on"` and so on, the full system id, not a short one.
- `ctx.config.events` is an array of `{id, start, end}`, already resolved to ISO strings by the engine; the events system indexes it by id.
- `window.PTChristmasGames.list()` returns `{id, page, ar, en}` with system ids like `christmas-trivia`; the games emit the short id (`trivia`) on `xmas:finish`. The daily challenge maps between them by stripping the `christmas-` prefix and links to `page`.
- The site's `body` is a centred flex row whose other children can be wider than a phone, so a mounted panel inherits that width. Each panel clamps itself to `100vw` so it stays readable on a phone.

## Hooks these systems publish

Read-only, safe to call from another system, each one guarded:

- `window.PTChristmasRadio.feed()` returns the broadcast items `{kind, ar, en, at}`.
- `window.PTChristmasRadio.sfx(name)` plays one effect: `bell`, `pop`, `snow`,
  `fire-on`, `fire-off`, `portal`, `gift`, `tick`.
- `window.PTChristmasRadio.play(trackId)` / `.stop()` / `.isOn()` / `.track()`.
  Tracks: `winter-village`, `sleigh-bells`, `snowfall`, `north-pole`.
- `window.PTChristmasRadio.announce({kind, ar, en})` puts a line on air for this
  session. This is the presentation hook for seasonal mail and challenge
  results: the mail system owns the letter, the radio only reads it out.
- `window.PTChristmasEvents.list()` / `.next()` / `.active()` / `.schedule()`.
- `window.PTChristmasArchive.record(kind, payload)` and
  `.snapshot({teams, top, winners})` for standings handed over by another
  system, plus `.season()`, `.isArchive()`, `.stats()`.

The objects system reads, when present, `window.PTChristmasRadio` (sound and
the notice board), `window.PTChristmasEvents.next()` (the clock) and
`window.PTChristmasWorld.regions()` (the map). Absent hooks degrade to sensible
copy instead of an error.

## The daily challenge

`christmas-events` also owns Daily Challenge, as one card inside its panel rather than a sixth game page.

- Which game is today's comes from `hash(season + UTC day)`, so every player gets the same game and the choice needs no server.
- The games emit `xmas:finish` with `{game, score, max, proof}`. The events system listens, checks the id against today's game, writes a local marker and raises a claim with `awardId` `xdc:<season>:<day>`, so the trusted writer can refuse a second payment for the same day. A game never decides its own award.
- Game ids in the rotation: `trivia`, `memory`, `gifthunt`, `snowball`, `reindeer`, `icepuzzle`, `riddles`, `song`. All eight exist and publish a url. Find the Difference is left out on purpose: it may not ship.
- The card only ever offers a game that exists. `window.PTChristmasGames.list()` returning `{id, url}` is the only source of the pool, so a game that is off or missing can never be advertised and a game that is on can always be started. Entries carry `{id, url}`; the bilingual label falls back to the table above only for ids the list already handed over, so a card never shows a raw id. With an empty list the card says the challenge opens when the games do.
- With no trusted writer the challenge still runs, the marker still shows, and the card says the reward is waiting. It is never presented as paid.

## Sound

No audio file is shipped. The radio synthesises everything with WebAudio:
four short loops and eight effects. That keeps the cost at zero bytes on a
metered connection. The `AudioContext` is created on the first tap, never at
import, and a remembered "on" never autoplays. Music and effects have separate
levels, both kept in `localStorage`, and off means off.

## Rewards

Nothing here writes a balance. Every award is a claim handed to
`window.PTChristmas.reward({source, awardId, seasonId, score, proof})`, which
re-derives the result on the trusted side. `awardId` is stable per player, per
event, per window, so a replayed claim cannot pay twice. While the trusted
writer does not exist the call returns `ok:false`, the claim is kept in a local
queue, and the player is told the reward is being verified, never that it was
paid.

## The config owns when an event happens

This file holds no dates and does no date arithmetic. The engine resolves the season's anchors and hands over concrete values on `PTChristmas.config().events[id].start` and `.end`; the events system only renders and runs what it is given.

Ids it expects, matching the config: `winter-arrival`, `santas-arrival`, `gift-hunt`, `krampus-night`, `christmas-eve`, `christmas-day`, `new-year-countdown`, `winter-finale`. The config's separate `new-year` is the three-day overlay that mirrors the atmosphere, not this countdown.

If a resolved start or end is missing for an id, the event is not shown, one warning naming the id goes to the console, and the panel says the schedule has not arrived from the config. It never falls back to its own arithmetic: two resolvers on the same anchors is one resolver too many.

## Fairness of the surprise events

One surprise window an hour. Which surprise, and where its three hidden things
sit, comes from a hash of the season id and the window number, so every player
inside the same window sees the same event in the same places. Rares are not a
draw: each event states its condition, everyone who meets it inside the window
is paid the same, and the rules sit on the card one tap away in both languages.

## Local keys

`xm_objects_v1` (tree, fire, globe, bell, box), `xm_radio_v1` (levels, track,
open state), `xm_events_v1` (claims done and pending), `xm_daily_v1` (the daily
challenge marker per day), `xm_archive_v1` (season record, memories, standings
snapshot). All per browser, none authoritative.

## Not built yet

- No Firebase writes anywhere in these four systems. Nothing to stop.
- Photo Mode is deferred by the plan, so the archive keeps data memories, not
  screenshots.
- Standalone pages (Christmas Radio, Event Archive, Season Statistics) need the
  engine's page shell; until it exists these render inside their element.
