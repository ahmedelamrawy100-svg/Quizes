/* ═══════════════════════════════════════════════════════════════════
 اربط تليجرام — الكود اللي اللاعب بيبعته للبوت.

 ده الملف الوحيد اللي بيتضاف للموقع (اختياري، بس من غيره مفيش كود).
 بيحط كود في حساب اللاعب نفسه: users_data/<الاسم>/telegram_code
 والبوت بيقرا الكود ده ويربط الشات بالحساب. الكود بيصلح 30 دقيقة.

 الاستخدام في account.html:
   <div id="tgLinkBox"></div>
   <script type="module" src="telegram-link.js"></script>
 ═══════════════════════════════════════════════════════════════════ */

import { db, ref, set } from "./features/firebase-shared.js";

const BOT = "plottwist1_bot";                 // @plottwist1_bot
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // من غير 0/O/1/I عشان القراية تبقى سهلة
const VALID_MS = 30 * 60 * 1000;

function me() {
  const name = (localStorage.getItem("loggedInUser") || "").trim().toLowerCase();
  if (!name || name === "زائر" || name === "unknown") return null;
  return name;
}

function makeCode() {
  let out = "";
  for (let i = 0; i < 5; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return "PT-" + out;
}

export async function createLinkCode() {
  const who = me();
  if (!who) throw new Error("لازم تسجل دخول الأول");
  const code = makeCode();
  await set(ref(db, `users_data/${who}/telegram_code`), { code, at: Date.now() });
  /* فهرس اختياري: لو الـ rules رفضته البوت بيدور في الحسابات بنفسه */
  try { await set(ref(db, `bot_links/${code}`), who); } catch (e) { /* عادي */ }
  return code;
}

/* زرار صغير جوه أي عنصر: بيعمل كود ويعرضه مع لينك البوت */
export function mountTelegramLink(el) {
  if (!el) return;
  const who = me();
  el.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:10px">
      <button type="button" class="pt-btn pt-btn--gold" id="tgLinkBtn">اربط تليجرام</button>
      <div id="tgLinkOut" style="font-size:13px;line-height:1.7;color:inherit;opacity:.9"></div>
    </div>`;
  const btn = el.querySelector("#tgLinkBtn");
  const out = el.querySelector("#tgLinkOut");
  if (!who) {
    btn.disabled = true;
    out.textContent = "سجل دخولك الأول عشان تطلع كود.";
    return;
  }
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    out.textContent = "بجهز الكود…";
    try {
      const code = await createLinkCode();
      out.innerHTML = `
        <div>الكود بتاعك: <b dir="ltr" style="font-size:18px;letter-spacing:2px">${code}</b></div>
        <div>ابعته للبوت <a href="https://t.me/${BOT}" target="_blank" rel="noopener">@${BOT}</a> وهيربط حسابك على طول.</div>
        <div style="opacity:.7">الكود بيصلح 30 دقيقة. لو خلص اعمل واحد جديد.</div>`;
    } catch (err) {
      out.textContent = "مش قادر أعمل كود دلوقتي: " + (err && err.message ? err.message : "جرّب تاني");
    } finally {
      btn.disabled = false;
    }
  });
}

/* لو الصفحة فيها <div id="tgLinkBox"> بيشتغل لوحده */
if (typeof document !== "undefined") {
  const box = document.getElementById("tgLinkBox");
  if (box) mountTelegramLink(box);
}
