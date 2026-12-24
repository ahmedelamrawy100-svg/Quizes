/* ═══════════════════════════════════════════════════════════════════
   Boss Rush — where the assistant asks its questions.

   The answer comes from the Worker in assistant-worker/, which is the only
   place the Gemini key lives. Nothing secret belongs in this file or anywhere
   else on the site: GitHub Pages serves it to anyone who asks.

   After the first `npx wrangler deploy` in assistant-worker/, wrangler prints
   the Worker's URL. It looks like

     https://boss-rush-assistant.<your-subdomain>.workers.dev

   Paste it below. Until it is set (or if it is wrong) the assistant page still
   works: it answers from its own keyword replies instead of the model.
   ═══════════════════════════════════════════════════════════════════ */

window.PT_ASSISTANT_API = 'https://boss-rush-assistant.ahmedelamrawy100.workers.dev';
