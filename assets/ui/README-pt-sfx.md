# The site's sound — `assets/ui/pt-sfx.js`

One sound engine for every page: 50 cues generated in the browser with the Web
Audio API. No audio files, no CDN, no request of any kind. Each cue is built
from oscillators and filtered noise at the moment it plays, so the whole
library costs zero bytes and everything sounds like one instrument instead of
clips collected from different places. Nothing is sampled from a game or a
film.

## Loading it

Every page loads it once, in the head, before anything else can play:

```html
<script src="assets/ui/pt-sfx.js" defer></script>
```

Pages inside `xmas/games/` use `../../assets/ui/pt-sfx.js`. `quiz-core.js`
needs nothing extra: it reads `window.ptSfx` when a cue fires, not at load.

## Playing a cue

```js
window.ptSfx.play('correct');     // returns false if muted, before the first tap, or if the same cue fired <45ms ago
```

Every click is already covered: one listener on `document` gives a tap to any
`<button>`, `<a>`, `[role=button]`, `summary`, `label`, checkbox/radio, or
anything carrying an inline `onclick`. A page only needs an attribute when the
sound should be more specific than a tap:

```html
<button data-sfx="buy">تأكيد الشراء</button>   <!-- plays 'buy' -->
<button data-sfx="none">بلا صوت</button>        <!-- plays nothing -->
```

If a click's own handler already played a cue (a correct answer, a coin), the
generic tap stays quiet, so nothing is heard twice.

## The rules it keeps

- **Nothing before the first interaction.** The audio device is opened by the
  first `pointerdown`/`keydown`/`touchstart`; a page nobody touches makes no
  sound and allocates no context.
- **One mute, one volume, both saved.** `pt_sound_muted` and `pt_sound_volume`
  are the same keys `assets/ui/pt-sound.js` owns, so the mute button that was
  already on the quiz play screen still controls everything, and the volume set
  anywhere is the volume everywhere. `pt-sfx.js` delegates to `window.ptSound`
  when that file is loaded and reads the same keys itself when it is not.
- **Light on a weak laptop.** Every cue is 1–12 nodes, all of them stopped when
  their envelope ends; a compressor on the master keeps overlapping cues from
  clipping. No `setInterval` loops, no buffers held in memory beyond one 0.6s
  noise table.

## Controls

`ptSfx.mountControl(host, { mode: 'mute' | 'volume' | 'both', inline: false })`
builds a small speaker button and, when asked, a slider that writes the saved
volume. `inline: true` puts the slider on the page instead of in a popover.

Mounted in:

- `quiz-play.js` — the play screen cluster, beside the site's own mute button
- `account.html` — الإعدادات › التفضيلات › الصوت (the settings page)
- `sound-lab.html` — the whole catalogue, one row per sound
- `assets/ui/pt-topbar.js` — for any page that mounts the shared top bar

## The catalogue

`sound-lab.html` plays every cue with its Arabic and English name, grouped:
basics (taps, open/close, done, blocked), quiz (correct, wrong, countdown, time
up, streak), rewards (coins, XP, level up, packs, reveals), round end (win,
lose, draw), shop (buy, equip, not enough coins), battle (hit, crit, hurt,
shield, heal, boom), people (message sent/received, new friend), season (bell,
gift, snow) and the tester lab's twists.

`sound-lab-standalone.html` is the same page with the engine inlined, for
opening straight from a phone with no server.

## What it replaced

| was | now |
|---|---|
| `sounds/click.mp3`, `sounds/scare.mp3` in `quiz-core.js` and `quiz.html` (every correct answer, wrong answer, countdown tick) | `correct`, `wrong`, `tick`, `tick-urgent` |
| `sounds/click.wav`, `sounds/scare.wav` in `Quiz Template.html` | same cues |
| `sounds/click.mp3` in `world-map.html` and `tester-lab.js` | `tap-soft`, `twist`, `glitch` |
| a Google CDN `.ogg` in `test.html` (the only sound the site fetched from the internet) | `correct`, from the engine |
| ad-hoc oscillator beeps in `daily-quests.html`, `detective.html`, `features/bomb-game.js`, `features/wa-chat.js`, `features/owner-work.js`, `assets/ui/live/live-auction.js` | `coin-stack`, `correct`/`wrong`/`tick`, `tick`/`boom`/`tap`, `msg-send`/`msg-receive`/`bell`, `notify`, `tap`/`win` |
| the bomb game's own sound toggle | the site's switch (`ptSound`), so there is not a second one |

`bgMusic: 'sounds/heartbeat.wav'` is still passed by the quiz pages, but no code
ever played it: the option was dead. `sounds/heartbeat.wav` alone is 9 MB and
is never requested. The other clips in `sounds/` (`laugh-annabelle.mp3`,
`the_nun.mp3`, `wednesday_intro.mp3`, `squid_game_pink.mp3`) are not referenced
by anything after this change and are film/game audio, so they are worth
deleting in a separate pass.

Left alone on purpose: `assets/christmas/systems/christmas-radio.js` and
`christmas-song.js` are music features (a radio, a song), not interface sound;
`features/wa-calls.js` drives a live call; `assets/ui/messages.js` plays the
voice note the user tapped.

## Adding a cue

1. Add the function to `CUES` in `pt-sfx.js`. Keep it under ~1.2s and peak
   under 0.2; build it from `tone()`, `noise()` and `bell()` and stay on the
   pentatonic ladder in the constants above `CUES`.
2. Add its row to `CATALOG` (`id`, `ar`, `en`, `group`, `groupEn`) — the lab
   page reads the catalogue, so a cue without a row cannot be heard there.
3. Call it with `ptSfx.play('id')` or `data-sfx="id"`.

The sound lab is generated from `CATALOG`, so nothing else needs editing.
