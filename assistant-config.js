/* ═══════════════════════════════════════════════════════════════════
   Boss Rush — where the assistant asks its questions.

   Two ways to answer, in this order:

   1. the Worker in assistant-worker/ — the better option, because the Gemini
      key lives in Cloudflare and the page never carries it. After the first
      `npx wrangler deploy` wrangler prints the Worker's URL; it looks like

        https://boss-rush-assistant.<your-subdomain>.workers.dev

      paste it below and the page goes back to the Worker.
   2. with the value empty, the page calls Gemini itself with the key in
      assistant-gemini-config.js, and reads the site map from
      assistant-knowledge.md once per tab.

   Either way the page still works with no key at all: it answers from its own
   keyword replies instead of the model.
   ═══════════════════════════════════════════════════════════════════ */

window.PT_ASSISTANT_API = '';
