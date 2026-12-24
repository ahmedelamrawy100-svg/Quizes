# مساعد Boss Rush — الـ Worker بتاع Gemini

الصفحة `assistant.html` مش فيها أي مفتاح. المفتاح بيتخزن هنا في Cloudflare كـ secret،
والـ Worker هو اللي بيكلم Gemini ويرجّع الإجابة للصفحة.

- `src/index.js` — نقطة واحدة `POST /` بتستقبل `{ question, lang }` وترجّع `{ answer }`،
  ومعاها `GET /` بيرجّع حالة صغيرة من غير ما يستهلك أي مفتاح.
- `src/knowledge.js` — خريطة الموقع اللي الموديل بيجاوب منها. **متعدّلهاش بإيدك**:
  بتتولد من ملفات الموقع نفسه بالأمر
  `node tools/gen-assistant-knowledge.mjs` من جذر المشروع.
- `wrangler.toml` — اسم الـ Worker والموديل والأوريجنز المسموح لها.

## النشر (من على اللابتوب)

من جذر المشروع (`D:\Programing\Quizes` أو مكان النسخة عندك):

```powershell
cd assistant-worker
npx wrangler deploy
npx wrangler secret put GEMINI_API_KEY
```

- `npx wrangler deploy` بيطبع الرابط: `https://boss-rush-assistant.<subdomain>.workers.dev`
- `npx wrangler secret put GEMINI_API_KEY` بيسألك تلصق المفتاح (لصق مرة واحدة، مش بيتكتب في أي ملف).
- لو غيّرت اسم الـ Worker في `wrangler.toml`، غيّر الرابط في `assistant-config.js` في جذر الموقع.

أول مرة `npx wrangler` ممكن يطلب منك تسجيل دخول Cloudflare في المتصفح — نفس الحساب اللي
فيه الـ Worker بتاع بوت رولا.

## التأكد إنه شغال

```powershell
curl.exe https://boss-rush-assistant.<subdomain>.workers.dev
```

بيرجّع `{"ok":true,...,"key_configured":true}` — لو `key_configured` بـ `false` يبقى السر
لسه مش متسجل.

سؤال حقيقي (وبيرجّع كمان عدد التوكينز اللي اتستهلكت في `usage`):

```powershell
curl.exe -X POST https://boss-rush-assistant.<subdomain>.workers.dev -H "Content-Type: application/json" -d "{\"question\":\"فين المتجر؟\",\"lang\":\"ar\"}"
```

## الحدود اللي متظبطة جوه

| حاجة | القيمة |
|---|---|
| الموديل | `gemini-3.5-flash-lite` |
| أقصى إجابة | 400 توكن (ومعاها `thinking_level: minimal`) |
| أقصى سؤال | 300 حرف |
| أقصى حجم للطلب | 8 كيلوبايت |
| وقت انتظار الموديل | 9 ثواني، وبعدها الصفحة بتقول للمستخدم جملة ودّية |
| حد الاستخدام | 20 طلب في الدقيقة لكل IP (تقريبي، لكل isolate) |

## الأسئلة اللي مش عن الموقع

الموديل متقاله يرد بكلمة `OFF_TOPIC` لو السؤال مش عن بوس راش، والـ Worker بيحوّلها
لردّ ودّي بالعربي أو الإنجليزي. يعني مفيش سؤال برّه الموقع بياخد إجابة.

## لو عايز تجدد خريطة الموقع

بعد أي تغيير في الكويزات أو المتجر أو الصفحات:

```powershell
node tools/gen-assistant-knowledge.mjs
cd assistant-worker
npx wrangler deploy
```

السكربت بيقرأ الملفات الحقيقية وبيتأكد إن كل صفحة بيذكرها موجودة فعلًا، ولو فيه صفحة
مش موجودة بيرفض يكتب الملف ويقولك مين.
