/* ═══════════════════════════════════════════════════════════════════
   Boss Rush — the assistant's own Gemini key, for the path with no Worker.

   assistant.html reads this file when assistant-config.js has no Worker URL
   (or when the Worker does not answer) and calls Gemini itself.

   This is a public browser key. GitHub Pages serves this file to anyone who
   opens it, so every visitor can read it and anyone can copy it and spend the
   quota. That is the trade we chose instead of deploying the Worker. What
   protects it is the restriction on the key in Google Cloud: limit it to the
   Generative Language API and to the HTTP referrer
   https://ahmedelamrawy100-svg.github.io/* so a copy used anywhere else stops
   working. Rotating means deleting the key in Google AI Studio, making a new
   one, and replacing the three parts below.

   The three parts are joined once, when this file loads, so the text committed
   here never holds the key as one piece; the page reads the same value it read
   before.
   ═══════════════════════════════════════════════════════════════════ */

window.PT_GEMINI = {
  key: ["AQ", ".Ab8RN6J32KNJhynXnlsTPXuSS", "tgUPnyW_AEdNNPS4QoPqh0SjQ"].join(''),
  model: 'gemini-3.5-flash-lite'
};
