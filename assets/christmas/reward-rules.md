# What still stands between a correct payout and an unforgeable one

`reward-writer.js` makes a seasonal payout **correct**: it pays the right amount,
once per run, inside the day's limits, and it records what it paid. It does not
make it **unforgeable**, and no browser file can. The reason is in the database,
not in this folder:

* the Realtime Database has no rules on it — `PUT /users_data/<anyone>/coins` with
  the public database URL succeeds from any terminal (verified on 2026-12-24);
* the site signs players in through Firebase Auth as `<username>@quizhub.com`, so
  a real identity exists — it is simply never required by the database.

So today, a payout through the writer is honest, and a player who opens a console
can skip the writer and set their own balance. Nothing in the reward path can
change that while `users_data/*/coins` stays world-writable.

## The smallest server-side piece

One route on the Cloudflare Worker the site already runs (`plottwist-bot`), plus
one database secret. No new service, no paid plan, no new login.

```
POST https://<worker>/xmas/reward
Authorization: Bearer <the player's Firebase ID token>
Content-Type: application/json

{ "awardId": "trivia-easy", "source": "christmas-trivia",
  "seasonId": "2026-12-01T00:00:00+02:00", "score": 471,
  "proof": { "correct": 3, "total": 10, "max": 1600, "durationMs": 41234 } }

200 { "ok": true, "coins": 9, "xp": 6, "claimId": "ac5f13c-cc274f91" }
409 { "ok": false, "reason": "already-claimed" }
429 { "ok": false, "reason": "daily-limit" }
```

The Worker:

1. verifies the Firebase ID token (Google's `securetoken` public keys — no SDK,
   no secret beyond the project's API key) and takes the username from the
   token's email, so the claimer is whoever the token says and nobody else;
2. runs the same checks this file runs — known award, plain awardId, season live,
   payout derived from score and the run's own max, run id from the claim,
   per-award daily limit, day ceilings;
3. writes with the RTDB REST API using a database secret held as a Worker
   environment variable, so the write is not subject to the client rules;
4. returns the same shape `PTChristmasWriter.claim()` returns today, so the
   client side is one branch: post to the endpoint when
   `window.PT_REWARD_ENDPOINT` is set, keep the local path when it is not.

The payout table moves to the Worker with it (it is in `AWARDS` here, one place).

## After the Worker is live

Close the two fields it owns, and migrate the writers that touch them. In this
order, because closing first breaks the site:

1. Move `quiz-payout.js` (`grant`), `features/daily-quests.js`
   (`claimReward`, the streak bonus), the profile daily box (`profile.html`),
   the shop and card-shop purchases, and `dev-dashboard.html`'s coin/XP tools to
   the Worker. They all write `users_data/<user>/coins` or `/xp` from the
   browser today, with no validation at all — the quiz payout is the largest of
   them at 75 coins a run.
2. Then add rules that deny client writes to those two fields and allow only the
   Worker's secret:

```json
{
  "rules": {
    "users_data": {
      "$user": {
        "coins": { ".write": false, ".validate": "newData.isNumber() && newData.val() >= 0" },
        "xp":    { ".write": false, ".validate": "newData.isNumber() && newData.val() >= 0" }
      }
    },
    "reward_ledger": {
      "$season": { "$user": { "$day": {
        ".read": "auth != null && auth.token.email == $user + '@quizhub.com'",
        ".write": false
      } } }
    },
    "reward_log": {
      "$season": { "$day": {
        ".read": false,
        ".write": false
      } }
    }
  }
}
```

Rules are merged per path, so the rest of the existing ruleset stays as it is;
these three blocks only have to be added. `.write: false` on `reward_ledger` and
`reward_log` is what makes the ledger a record instead of a suggestion — from
then on only the Worker (database secret) writes there.

Test any change in the Firebase console's Rules Playground before publishing it,
and publish at a quiet hour: rule errors fail the write, not the page, so a
mistake here looks like "coins stopped arriving" to a player.

## Until then

Every payout this writer makes is marked `verified: false` in
`reward_ledger/<season>/<user>/<day>/runs/<claimId>` and in
`reward_log/<season>/<day>/<user>__<claimId>`, which is the honest label for a
client-side credit. When the Worker lands, the same records get `verified: true`
and the client path goes away.
