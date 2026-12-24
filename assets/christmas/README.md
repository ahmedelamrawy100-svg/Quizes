# Christmas World — the season layer

Boss Rush's Christmas season is a layer inside the site, not a second site.
Accounts, friends, the base shop, ranks, quizzes and the base games stay
exactly as they are; the world, the content and the visual experience change
over. The same pattern is meant to carry Ramadan, Halloween and summer later,
which is why nothing in here is Christmas-specific except the config values.

## Shipped state

`enabled: false`, `force: 'off'`, every system and every event `enabled: false`.
Applying this package changes nothing a visitor can see: the engine loads, finds
the season off, writes no attribute, fetches no module and injects no stylesheet.
Turning the season on is an edit to `config.js` (or the Control Center) followed
by a deploy. `status: 'live'` on a system means its module is ready; it does not
mean it is running.

## Files

    assets/christmas/config.js          the data — season dates, system flags, events, regions
    assets/christmas/christmas.js       the engine — one include per player page
    assets/christmas/christmas.css      tokens and gates, fetched only while the season is on
    assets/christmas/systems/<id>.js    one file per system
    assets/christmas/systems/<id>.css   that system's styles, optional
    assets/christmas/control.js         the Control Center (admin.html only)
    assets/christmas/control.css        its styles (admin.html only)

A system file may not edit any file outside `assets/christmas/`. It gets its
own element and writes only inside it. It never edits a site page, never
touches another system's element, and removes every listener and timer in
`unmount`.

## The interface

```js
window.PTChristmas.register('games', {
  mount(ctx),      // build inside ctx.el
  update(ctx),     // the season state changed — redraw from ctx.state
  unmount(),       // remove listeners and timers; the engine removes ctx.el
  page: 'xmas/games/trivia.html',   // optional, see "surface" below
  surface: 'overlay'                // 'overlay' (default) or 'page'
});
```

`ctx` is `{ el, state, config, now, preview, surface, lang() }`. `el` is an
element the engine made for you. `lang()` returns `'ar'` or `'en'`.

Read-only API:

```js
PTChristmas.state()   // { active, phase, now, systems, preview, start, end }
PTChristmas.config()  // the merged config the engine is running
PTChristmas.on(fn)    // subscribe to state changes; returns an unsubscribe
PTChristmas.refresh() // re-read the clock and redraw everything
PTChristmas.page(id)  // the page a system registered, or ''
PTChristmasGames.list() // the rotating games: [{ id, page, ar, en, order }]
```

`PTChristmasGames.list()` returns only systems that carry `listed: true` in the
shipped config, so a game that is deliberately out of rotation (`listed: false`)
can never be picked by anything that builds a play link from that list. A new
game is out of the list until it says otherwise.

DOM contract, written on `<html>`:

    data-xm="on|off"                 the season, after the master switch and the dates
    data-xm-phase="pre|live|post|off"
    data-xm-<id>="on"                one per running system
    data-xm-page="<id>"              this document is that system's own page
    data-xm-preview="1"              a preview, never the real dates
    data-xm-motion="full|reduced"

A module's CSS gates on `html[data-xm-<id>="on"]`. `document` also gets an
`xm:state` event carrying the same object.

### decorate + mount in one id

A system may register `surface: 'decorate'` and still implement `mount(ctx)`.
The engine calls `mount` and then `decorate` on the same id: `mount` fills the
page's `[data-xm-mount="<id>"]` slot if there is one (otherwise `ctx.el` is a
detached node and nothing is drawn), and `decorate` dresses markup that is
already on the page. `unmount()` tears both down. Check `ctx.hasSlot` before
assuming there is somewhere to draw.

### surface: 'page'

Most systems are a strip over an existing page (`overlay`). A system that owns
a page of its own — every game, every region, the Advent calendar, the market
— registers `surface: 'page'` and a `page` path. On that page the engine
mounts it into `[data-xm-mount="<id>"]` if the page provides one, and into a
plain block otherwise. A page-surface module mounts on its own page even when the
season is not running, so the page can say the season is closed instead of
being blank; it reads `ctx.state.active` and `ctx.state.systems[id]` and
decides what to render. The master switch is the exception: with
`enabled: false` at the top of the config nothing mounts anywhere, which is how
this package ships. One rule decides all of it — `wanted()` in the engine — so
the sync pass, the script's onload and `register()` cannot disagree.

## Loading

No module file appears in any page's HTML. The engine reads the config,
decides which systems are on, and only then injects
`<script src="<module>">` for those ids. Off season, off flag, or
`status:'planned'` means zero requests. A module fetches its own images and
sounds after mount, never at import time.

The include on a player page is two lines, config first:

```html
<script src="assets/christmas/config.js" defer></script>
<script src="assets/christmas/christmas.js" defer></script>
```

## Config

`assets/christmas/config.js` sets `window.CHRISTMAS_CONFIG`:

    enabled, force ('auto'|'on'|'off')
    season: { start, end }            ISO strings with an offset
    systems: { <id>: { order, group, enabled, status, module, surface, page, ar, en, note } }
    events: [ { id, enabled, start, end, page, ar, en } ]
    regions: [ { id, enabled, unlockAt, ar, en } ]

The shipped file is the only source. There is no remote config: the database
is world-writable, and a config that can arrive over the wire is a config that
can arrive from anyone — including the `module` path that becomes a `<script
src>`. What decides *what code runs* is read only from the shipped file; a
preview draft can flip a flag, never name a script. Changing the season means
editing `config.js` and deploying.

## Preview

    ?xm=preview                 use the Control Center's unsaved draft
    ?xm_at=<ISO date>           pretend it is that moment
    ?xm=on | ?xm=off            force the master switch for this load
    ?xm_systems=a,b             only these systems, to look at one in isolation

A preview is client-side only. It writes nothing anywhere except this
browser's localStorage, so it cannot reach a player.

## Money

`PTChristmas.reward(claim)` is the only door a seasonal payout can leave
through, and `reward-writer.js` is the only thing behind it. The engine loads
that module on the pages that can pay — a game's own page, and any page that
mounts the events system — and a claim from anywhere else still works: the
engine injects it on the spot and holds the claim for up to six seconds.

The writer re-derives everything. Who is credited comes from the Firebase Auth
session, never from the claim. The award has to be one of the sources in its
`AWARDS` table, the amount comes from the score and the run's own max, one
transaction over the player's day node refuses the same run twice, refuses an
award past its daily limit and holds the day's coin and XP ceilings, and the
payout is recorded with the award, score, coins, XP and time in
`reward_ledger/<season>/<user>/<day>` and mirrored to
`reward_log/<season>/<day>/<user>__<claimId>`.

`reward()` returns at once with `{ ok: false, pending: true }` and settles on
its promise, so a refused or slow payout never breaks a round; the result is
announced as `xm:reward` on the document, which is how the events system moves
its card from "being verified" to "cleared".

Honest limit: the writer is still a browser file, and the database is still
open. A payout is correct, bounded and repeat-proof, and it is not unforgeable.
`reward-rules.md` in this folder says exactly what the smallest server-side
piece is and what has to migrate before `users_data/*/coins` can be closed.

No module can pay itself, and the economy flags stay off until that server-side
piece is live.
