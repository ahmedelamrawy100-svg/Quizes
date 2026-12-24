/* ==========================================================================
 BOSS RUSH — Seasonal Theme Manager (assets/ui/pt-seasonal-manager.js)

 The panel the brief asks for: see the calendar, switch the whole system on or
 off, manage the four seasons and the fourteen occasions, set each window, set
 priority when two occasions overlap, choose the components each theme uses,
 preview a theme before it goes live, activate one by hand for testing, and
 read the log of themes that have run.

 Two separate things, on purpose:
   معاينة   paints this page only. Nothing is saved, no date changes.
   تفعيل يدوي  puts the theme on every page *in this browser only* (the key
              pt_season_manual_v1). A visitor never sees it, and it never
              touches the schedule.

 mount(root, { data, onSave, canSave }) draws everything; the page owns the
 gate and the save call.
 ========================================================================== */

import { apply, clear, backgroundCss, readManual, writeManual, readLog, windowFor, upcoming, history, defaultLook, seasonWindowOpen } from './pt-seasonal.js';

const DRAFT_KEY = 'pt_season_draft_v1';

const KIND_LABEL = { season: 'موسم', occasion: 'مناسبة' };
const SOURCE_LABEL = { manual: 'تفعيل يدوي', occasion: 'مناسبة شغّالة', default: 'الشكل الافتراضي', season: 'الموسم الحالي', base: 'الثيم الأساسي' };
const MONTH_LABEL = { muharram: 'محرم', rabi_awwal: 'ربيع الأول', ramadan: 'رمضان', shawwal: 'شوال', dhul_hijjah: 'ذو الحجة' };

const fmtDate = (d) => {
  try { return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d); }
  catch (e) { return d.toDateString(); }
};
const fmtShort = (d) => {
  try { return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short' }).format(d); }
  catch (e) { return d.toDateString(); }
};
const mdOf = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const clone = (o) => JSON.parse(JSON.stringify(o));

const daysLeft = (end, now) => Math.max(0, Math.round((new Date(end.getFullYear(), end.getMonth(), end.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000));

function readDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function writeDraft(d) {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch (e) {}
}
function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
}

export function mount(root, opts) {
  const source = opts.data;
  let draft = readDraft() || clone(source);
  let tab = (opts && opts.tab) || 'now';
  let previewId = null;
  const now = new Date();

  /* ── helpers over the draft ─────────────────────────────────────────── */
  const themes = () => draft.themes || [];
  const themeById = (id) => themes().find((t) => t.id === id) || null;
  const groups = () => ({
    seasons: themes().filter((t) => t.group === 'season'),
    occasions: themes().filter((t) => t.group === 'occasion'),
  });
  const comp = (kind) => (draft.components && draft.components[kind]) || {};
  const labelOf = (kind, id) => {
    const c = comp(kind)[id];
    return c ? (c.ar || c.en || id) : (id || '—');
  };

  function activeNow() {
    const manual = readManual();
    if (manual && manual.id) {
      const t = themeById(manual.id);
      if (t) return { theme: t, source: 'manual', window: windowFor(t, draft, now) };
    }
    const live = groups().occasions
      .filter((t) => t.enabled)
      .map((t) => ({ theme: t, window: windowFor(t, draft, now) }))
      .filter((x) => x.window && x.window.covering)
      .sort((a, b) => (b.theme.priority || 0) - (a.theme.priority || 0));
    if (live[0]) return { theme: live[0].theme, source: 'occasion', window: live[0].window };
    const look = defaultLook(draft, now);
    if (look) return { theme: look, source: 'default', window: null };
    const season = groups().seasons
      .filter((t) => t.enabled)
      .map((t) => ({ theme: t, window: windowFor(t, draft, now) }))
      .filter((x) => x.window && x.window.covering)[0];
    if (season) return { theme: season.theme, source: 'season', window: season.window };
    return null;
  }

  function defaultCard() {
    const look = draft.defaultLook;
    if (!look) return '';
    const on = look.enabled !== false;
    const open = seasonWindowOpen(now);
    const live = !!(activeNow() && activeNow().source === 'default');
    return `
      <div class="pts-card">
        <h2>الشكل الافتراضي <span class="sub">اللي الموقع بيلبسه لما مفيش مناسبة</span></h2>
        <div class="pts-now">
          <div class="pts-now-swatch" style="${swatchStyle(look)};background-size:cover;background-position:50% 32%">
            ${decoOf(look) ? `<i style="background-image:url('${decoOf(look)}')"></i>` : ''}
          </div>
          <div class="pts-now-txt">
            <b>${esc(look.ar)} · ${esc(look.en)}</b>
            <small>
              ${live ? '<span class="pts-chip gold">ظاهر دلوقتي لكل الزوار</span>' : (open ? '<span class="pts-chip">الموسم مفتوح — بس في مناسبة شغّالة فوقه</span>' : '<span class="pts-chip">بره الموسم — مش ظاهر</span>')}<br>
              بيفضل ظاهر طول ما في موسم مفتوح من season-windows.json، وبيقف لوحده أول ما الموسم يقفل.
              أي مناسبة ليها تاريخ بتغلب عليه.
            </small>
          </div>
          <label class="pts-switch" title="تشغيل/إيقاف">
            <input type="checkbox" data-act="default-on" ${on ? 'checked' : ''}><i></i>
          </label>
        </div>
      </div>`;
  }

  function sharedMissing() {
    const need = themes().filter((t) => t.windowFrom === 'season-windows' && t.enabled);
    if (!need.length) return false;
    return !(window.PTCalendar && window.PTCalendar.windows);
  }

  function pendingHijri() {
    let n = 0;
    groups().occasions.filter((t) => t.kind === 'hijri').forEach((t) => {
      const rows = (draft.hijriDates && draft.hijriDates[t.id]) || {};
      Object.keys(rows).forEach((y) => { if (rows[y] && rows[y].start && !rows[y].confirmed) n += 1; });
    });
    return n;
  }

  function swatchStyle(theme) {
    const pal = comp('palettes')[theme.palette] || {};
    const bg = backgroundCss(theme, draft);
    return `background-color:${pal.bg || '#0b0d14'};background-image:${bg.replace(/"/g, "'")}`;
  }
  function decoOf(theme) {
    const d = comp('decorations')[theme.decoration];
    return d && d.src ? d.src : '';
  }

  /* ── render ─────────────────────────────────────────────────────────── */
  function render() {
    const hit = activeNow();
    const next = upcoming(draft, now, 6);
    const hist = history(draft, now, 120);
    const counts = groups();

    const kpis = `
      <div class="pts-kpis">
        <div class="pts-kpi ${draft.enabled ? 'on' : 'off'}">
          <b>${draft.enabled ? 'شغّال' : 'مقفول'}</b><span>نظام المواسم</span>
        </div>
        <div class="pts-kpi"><b>${counts.seasons.filter((t) => t.enabled).length}/4</b><span>مواسم مفعّلة</span></div>
        <div class="pts-kpi"><b>${counts.occasions.filter((t) => t.enabled).length}/${counts.occasions.length}</b><span>مناسبات مفعّلة</span></div>
        <div class="pts-kpi"><b>${hit ? esc(hit.theme.ar) : 'الثيم الأساسي'}</b><span>الظاهر دلوقتي</span></div>
        <div class="pts-kpi ${pendingHijri() ? 'off' : 'on'}"><b>${pendingHijri()}</b><span>تاريخ محتاج تأكيد</span></div>
      </div>`;

    const nowCard = hit ? `
      <div class="pts-card">
        <h2>دلوقتي <span class="sub">${esc(SOURCE_LABEL[hit.source] || hit.source)}</span></h2>
        <div class="pts-now">
          <div class="pts-now-swatch" style="${swatchStyle(hit.theme)}">
            ${decoOf(hit.theme) ? `<i style="background-image:url('${decoOf(hit.theme)}')"></i>` : ''}
          </div>
          <div class="pts-now-txt">
            <b>${esc(hit.theme.ar)} · ${esc(hit.theme.en)}</b>
            <small>
              ${hit.window ? `من ${fmtDate(hit.window.start)} لـ ${fmtDate(hit.window.end)}` : 'مفيش نافذة محددة'}<br>
              ${hit.window ? `فاضل ${daysLeft(hit.window.end, now)} يوم` : ''} ·
              مكوّنات: ${esc(labelOf('backgrounds', hit.theme.background))} · ${esc(labelOf('palettes', hit.theme.palette))} ·
              ${esc(labelOf('decorations', hit.theme.decoration) || 'بدون زينة')} · ${esc(labelOf('motions', hit.theme.motion))}
            </small>
          </div>
          <div class="pts-row-acts">
            <button class="pts-btn ghost" data-act="preview" data-id="${esc(hit.theme.id)}">معاينة</button>
            <button class="pts-btn ghost" data-act="activate" data-id="${esc(hit.theme.id)}">تفعيل يدوي</button>
          </div>
        </div>
      </div>` : `
      <div class="pts-card">
        <h2>دلوقتي</h2>
        <div class="pts-empty">مفيش موسم ولا مناسبة شغّالة، والموقع واقف على ثيم اللاعب العادي.${draft.enabled ? '' : ' (نظام المواسم مقفول)'}</div>
      </div>`;

    const nextRows = next.length ? next.map((x) => `
      <div class="pts-row ${x.theme.group === 'season' ? '' : 'hot'}">
        <div class="pts-dot ${x.theme.group === 'season' ? 'season' : 'occ'}"></div>
        <div class="pts-row-name"><b>${esc(x.theme.ar)}</b><small>${esc(KIND_LABEL[x.theme.group] || '')} · ${x.theme.kind === 'hijri' ? 'هجري' : 'ميلادي'}</small></div>
        <div class="pts-field"><label>يبدأ</label><div class="pts-val">${fmtShort(x.window.start)}</div></div>
        <div class="pts-field"><label>ينتهي</label><div class="pts-val">${fmtShort(x.window.end)}</div></div>
        <div class="pts-field"><label>باقي</label><div class="pts-val">${daysLeft(x.window.start, now)} يوم</div></div>
        <div class="pts-row-acts"><button class="pts-btn ghost" data-act="preview" data-id="${esc(x.theme.id)}">معاينة</button></div>
      </div>`).join('') : '<div class="pts-empty">مفيش مناسبات جاية في الجدول.</div>';

    const themeRow = (t) => {
      const w = windowFor(t, draft, now);
      const live = w && w.covering;
      const isHijri = t.kind === 'hijri';
      const hijriRows = (draft.hijriDates && draft.hijriDates[t.id]) || {};
      const hijriCount = Object.keys(hijriRows).filter((k) => hijriRows[k] && hijriRows[k].start).length;
      return `
      <div class="pts-row ${t.enabled ? '' : 'off'} ${live ? 'hot' : ''}" data-row="${esc(t.id)}">
        <label class="pts-switch" title="تشغيل/إيقاف">
          <input type="checkbox" data-act="toggle" data-id="${esc(t.id)}" ${t.enabled ? 'checked' : ''}><i></i>
        </label>
        <div class="pts-row-name">
          <b>${esc(t.ar)}</b>
          <small>${esc(KIND_LABEL[t.group] || '')} · ${isHijri ? 'هجري' : 'ميلادي'}${isHijri ? ` · ${hijriCount ? hijriCount + ' سنة متسجلة' : 'مفيش تاريخ لسه'}` : ''}</small>
          ${t.windowFrom === 'season-windows' ? '<span class="pts-chip">نافذته من season-windows.json</span>' : ''}
        </div>
        ${isHijri ? `
          <div class="pts-field"><label>قبل (يوم)</label><input type="number" min="0" max="60" data-act="before" data-id="${esc(t.id)}" value="${Number((t.window && t.window.before) || 0)}"></div>
          <div class="pts-field"><label>بعد (يوم)</label><input type="number" min="0" max="60" data-act="after" data-id="${esc(t.id)}" value="${Number((t.window && t.window.after) || 0)}"></div>
        ` : t.windowFrom === 'season-windows' ? `
          <div class="pts-field"><label>من</label><div class="pts-val">${w ? fmtShort(w.start) : '—'}</div></div>
          <div class="pts-field"><label>لـ</label><div class="pts-val">${w ? fmtShort(w.end) : '—'}</div></div>
        ` : `
          <div class="pts-field"><label>من (شهر-يوم)</label><input data-act="from" data-id="${esc(t.id)}" value="${esc((t.dates && t.dates.from) || '')}" placeholder="12-01"></div>
          <div class="pts-field"><label>لـ (شهر-يوم)</label><input data-act="to" data-id="${esc(t.id)}" value="${esc((t.dates && t.dates.to) || '')}" placeholder="02-28"></div>
        `}
        <div class="pts-field"><label>الأولوية</label><input type="number" min="0" max="100" data-act="priority" data-id="${esc(t.id)}" value="${Number(t.priority || 0)}"></div>
        <div class="pts-row-acts">
          <button class="pts-btn ghost" data-act="preview" data-id="${esc(t.id)}">معاينة</button>
          <button class="pts-btn ghost" data-act="activate" data-id="${esc(t.id)}">تفعيل</button>
          <button class="pts-btn ghost" data-act="more" data-id="${esc(t.id)}">المكوّنات</button>
        </div>
      </div>
      <div class="pts-row-detail" data-detail="${esc(t.id)}" hidden>
        <div class="pts-field"><label>الخلفية</label><select data-act="background" data-id="${esc(t.id)}">
          ${Object.keys(comp('backgrounds')).map((k) => `<option value="${k}" ${t.background === k ? 'selected' : ''}>${esc(labelOf('backgrounds', k))}</option>`).join('')}
        </select></div>
        <div class="pts-field"><label>الألوان</label><select data-act="palette" data-id="${esc(t.id)}">
          ${Object.keys(comp('palettes')).map((k) => `<option value="${k}" ${t.palette === k ? 'selected' : ''}>${esc(labelOf('palettes', k))}</option>`).join('')}
        </select></div>
        <div class="pts-field"><label>زينة الكروت</label><select data-act="decoration" data-id="${esc(t.id)}">
          <option value="">بدون</option>
          ${Object.keys(comp('decorations')).map((k) => `<option value="${k}" ${t.decoration === k ? 'selected' : ''}>${esc(labelOf('decorations', k))}</option>`).join('')}
        </select></div>
        <div class="pts-field"><label>الحركة</label><select data-act="motion" data-id="${esc(t.id)}">
          ${Object.keys(comp('motions')).map((k) => `<option value="${k}" ${t.motion === k ? 'selected' : ''}>${esc(labelOf('motions', k))}</option>`).join('')}
        </select></div>
        <div class="pts-field"><label>المعرّف</label><input value="${esc(t.id)}" readonly></div>
      </div>`;
    };

    const hijriTable = () => {
      const hijriThemes = groups().occasions.filter((t) => t.kind === 'hijri');
      const years = (draft.hijriYears || []).slice().sort((a, b) => a - b);
      const head = years.map((y) => `<th colspan="2">${y} هـ</th>`).join('');
      const body = hijriThemes.map((t) => {
        const rows = (draft.hijriDates && draft.hijriDates[t.id]) || {};
        const cells = years.map((y) => {
          const row = rows[String(y)] || {};
          return `<td><input type="date" data-act="hstart" data-id="${esc(t.id)}" data-year="${y}" value="${esc(row.start || '')}"></td>
                  <td><input type="date" data-act="hend" data-id="${esc(t.id)}" data-year="${y}" value="${esc(row.end || '')}"></td>`;
        }).join('');
        return `<tr><th>${esc(t.ar)}</th>${cells}</tr>`;
      }).join('');
      const movingThemes = groups().occasions.filter((t) => t.moving);
      const solarYears = (draft.solarYears || []).slice().sort((a, b) => a - b);
      const movingTable = movingThemes.length ? `
        <div class="pts-card">
          <h2>مناسبات بتتحرك كل سنة <span class="sub">زي شم النسيم — تاريخها بيتحدد من الجدول، مش محسوب</span></h2>
          <div style="overflow-x:auto">
            <table class="pts-table">
              <thead>
                <tr><th rowspan="2">المناسبة</th>${solarYears.map((y) => `<th colspan="2">${y}</th>`).join('')}</tr>
                <tr>${solarYears.map(() => '<th>من</th><th>لـ</th>').join('')}</tr>
              </thead>
              <tbody>
                ${movingThemes.map((t) => {
                  const rows = t.datesByYear || {};
                  const cells = solarYears.map((y) => {
                    const row = rows[String(y)] || {};
                    return `<td><input type="date" data-act="sstart" data-id="${esc(t.id)}" data-year="${y}" value="${esc(row.start || '')}"></td>
                            <td><input type="date" data-act="send" data-id="${esc(t.id)}" data-year="${y}" value="${esc(row.end || '')}"></td>`;
                  }).join('');
                  return `<tr><th>${esc(t.ar)}</th>${cells}</tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
          <div class="pts-row-acts" style="margin-top:10px">
            <button class="pts-btn ghost" data-act="add-solar-year">زوّد سنة ميلادية</button>
          </div>
        </div>` : '';

      /* every prefilled row, with the Dar al-Ifta statement it came from */
      const review = [];
      groups().occasions.filter((t) => t.kind === 'hijri').forEach((t) => {
        const rows = (draft.hijriDates && draft.hijriDates[t.id]) || {};
        Object.keys(rows).forEach((y) => {
          const r = rows[y] || {};
          if (r.start) review.push({ t, y, r });
        });
      });
      review.sort((a, b) => String(a.r.start).localeCompare(String(b.r.start)));
      const pending = review.filter((x) => !x.r.confirmed).length;
      const srcOf = (y, key) => ((draft.hijriSources || {})[y] || {})[key] || '';
      const reviewCard = review.length ? `
        <div class="pts-card">
          <h2>تواريخ جاهزة من دار الإفتاء <span class="sub">${pending} محتاجة تأكيدك من ${review.length}</span></h2>
          <div class="pts-empty">
            كل تاريخ هنا متاخد من بيان دار الإفتاء المصرية نفسه لشهره، واللينك جنبه.
            مفيش حاجة بتتفعّل على الموقع غير بعد ما تأكّدها.
          </div>
          <div class="pts-rows">
            ${review.map((x) => `
              <div class="pts-row ${x.r.confirmed ? '' : 'hot'}">
                <div class="pts-dot occ"></div>
                <div class="pts-row-name">
                  <b>${esc(x.t.ar)}</b>
                  <small>${esc(x.y)} هـ · ${esc(MONTH_LABEL[x.r.source] || x.r.source || '')}</small>
                </div>
                <div class="pts-field"><label>من</label><div class="pts-val">${esc(x.r.start)}</div></div>
                <div class="pts-field"><label>لـ</label><div class="pts-val">${esc(x.r.end || x.r.start)}</div></div>
                <div class="pts-field"><label>الحالة</label>
                  <div class="pts-val">${x.r.confirmed ? '<span class="pts-chip green">مؤكد</span>' : '<span class="pts-chip gold">محتاج تأكيد</span>'}</div>
                </div>
                <div class="pts-row-acts">
                  ${srcOf(x.y, x.r.source) ? `<a class="pts-btn ghost" href="${esc(srcOf(x.y, x.r.source))}" target="_blank" rel="noopener">البيان</a>` : ''}
                  ${x.r.confirmed ? '' : `<button class="pts-btn primary" data-act="confirm-hijri" data-id="${esc(x.t.id)}" data-year="${esc(x.y)}">تأكيد</button>`}
                </div>
              </div>`).join('')}
          </div>
        </div>` : '';

      return movingTable + reviewCard + `
        <div class="pts-card">
          <h2>التواريخ الهجرية <span class="sub">املاها من التواريخ الرسمية المصرية — مفيش حساب تلقائي</span></h2>
          <div class="pts-empty">الجدول ده هو مصدر التاريخ الوحيد للمناسبات الهجرية. لو سنة فاضية، الثيم بتاعها مش هيتفعّل خالص.</div>
          <div style="overflow-x:auto">
            <table class="pts-table">
              <thead>
                <tr><th rowspan="2">المناسبة</th>${head}</tr>
                <tr>${years.map(() => '<th>من</th><th>لـ</th>').join('')}</tr>
              </thead>
              <tbody>${body}</tbody>
            </table>
          </div>
          <div class="pts-row-acts" style="margin-top:10px">
            <button class="pts-btn ghost" data-act="add-year">زوّد سنة هجرية</button>
          </div>
        </div>`;
    };

    const logRows = hist.length ? hist.map((x) => `
      <div class="pts-row">
        <div class="pts-dot ${x.theme.group === 'season' ? 'season' : 'occ'}"></div>
        <div class="pts-row-name"><b>${esc(x.theme.ar)}</b><small>${esc(KIND_LABEL[x.theme.group] || '')}</small></div>
        <div class="pts-field"><label>من</label><div class="pts-val">${fmtShort(x.window.start)}</div></div>
        <div class="pts-field"><label>لـ</label><div class="pts-val">${fmtShort(x.window.end)}</div></div>
        <div class="pts-field"><label>خلص</label><div class="pts-val">${daysLeft(x.window.end, now) === 0 ? 'النهاردة' : 'من ' + daysLeft(x.window.end, now) + ' يوم'}</div></div>
        <div></div>
      </div>`).join('') : '<div class="pts-empty">مفيش ثيمات خلصت في آخر ١٢٠ يوم.</div>';

    const localLog = readLog();

    const tabs = [
      ['now', 'نظرة عامة'],
      ['seasons', 'المواسم'],
      ['occasions', 'المناسبات'],
      ['hijri', 'التواريخ الهجرية'],
      ['log', 'السجل'],
    ];

    root.innerHTML = `
      <div class="pts-wrap">
        <div class="pts-head">
          <div>
            <h1>مدير الثيمات الموسمية</h1>
            <p>Living Worlds · ${groups().seasons.filter((t) => t.enabled).length} مواسم + ${groups().occasions.filter((t) => t.enabled).length} مناسبة شغّالة · ${themes().filter((t) => !t.enabled).length} ثيم جاهز ومقفول · كل حاجة من مكوّنات</p>
          </div>
          <div class="pts-head-acts">
            <button class="pts-btn ghost" data-act="export">تصدير JSON</button>
            <button class="pts-btn primary" data-act="save">حفظ</button>
          </div>
        </div>

        ${kpis}

        ${sharedMissing() ? `
        <div class="pts-card" style="border-color:rgba(255,61,94,.5);background:rgba(255,61,94,.08)">
          <h2>ملف نوافذ المواسم مش موجود</h2>
          <div class="pts-empty">
            المواسم التلاتة (الكريسماس، رأس السنة، الشتاء) بتاخد نوافذها من
            <b>assets/data/season-windows.json</b> اللي بيملكه ملف الأجواء، ومش لاقيينه.
            لحد ما يرجع، التلاتة دول مش هيتفعّلوا. التقويم مش بيخترع تاريخ بديل.
          </div>
        </div>` : ''}

        <div class="pts-card">
          <h2>النظام كله</h2>
          <div class="pts-now">
            <label class="pts-switch"><input type="checkbox" data-act="system" ${draft.enabled ? 'checked' : ''}><i></i></label>
            <div class="pts-now-txt">
              <b>${draft.enabled ? 'المواسم شغّالة على الموقع' : 'المواسم مقفولة'}</b>
              <small>لما تقفله، الموقع بيرجع لثيم اللاعب العادي وكل التواريخ بتفضل زي ما هي.</small>
            </div>
          </div>
        </div>

        ${defaultCard()}

        <div class="pts-tabs">
          ${tabs.map(([k, l]) => `<button class="pts-tab ${tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${l}</button>`).join('')}
        </div>

        ${tab === 'now' ? nowCard + `
          <div class="pts-card">
            <h2>الجاي <span class="sub">أقرب ٦</span></h2>
            <div class="pts-rows">${nextRows}</div>
          </div>` : ''}

        ${tab === 'seasons' ? `
          <div class="pts-card">
            <h2>المواسم الأربعة <span class="sub">تواريخ ثابتة في التقويم — مش من ساعة المتصفح</span></h2>
            <div class="pts-rows">${groups().seasons.map(themeRow).join('')}</div>
          </div>` : ''}

        ${tab === 'occasions' ? `
          <div class="pts-card">
            <h2>المناسبات <span class="sub">${groups().occasions.filter((t) => t.enabled).length} شغّالة من ${groups().occasions.length}</span></h2>
            <div class="pts-rows">${groups().occasions.map(themeRow).join('')}</div>
          </div>` : ''}

        ${tab === 'hijri' ? hijriTable() : ''}

        ${tab === 'log' ? `
          <div class="pts-card">
            <h2>ثيمات اشتغلت وخلصت <span class="sub">آخر ١٢٠ يوم من الجدول نفسه</span></h2>
            <div class="pts-rows">${logRows}</div>
          </div>
          <div class="pts-card">
            <h2>اللي ظهر على المتصفح ده <span class="sub">سجل محلي</span></h2>
            ${localLog.length ? `<div class="pts-rows">${localLog.slice(-14).reverse().map((l) => `
              <div class="pts-row"><div>•</div>
                <div class="pts-row-name"><b>${esc(l.ar || l.id)}</b><small>${esc(l.source || '')}</small></div>
                <div class="pts-field"><label>اليوم</label><div class="pts-val">${esc(l.day)}</div></div>
                <div></div><div></div><div></div>
              </div>`).join('')}</div>` : '<div class="pts-empty">لسه مفيش تسجيل على المتصفح ده.</div>'}
          </div>` : ''}
      </div>
      ${previewId ? `
        <div class="pts-preview-bar">
          <span>معاينة: ${esc((themeById(previewId) || {}).ar || previewId)}</span>
          <small class="grow">دي معاينة على الصفحة دي بس — مش محفوظة ومش بتغيّر أي تاريخ.</small>
          <button class="pts-btn" data-act="stop-preview">إنهاء المعاينة</button>
        </div>` : ''}
    `;


  }

  /* ── events ─────────────────────────────────────────────────────────── */
  function toast(msg, kind) {
    let wrap = document.querySelector('.pts-toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'pts-toast-wrap'; document.body.appendChild(wrap); }
    const el = document.createElement('div');
    el.className = 'pts-toast' + (kind === 'err' ? ' err' : '');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function persist() { writeDraft(draft); }

  function setPreview(id) {
    const t = themeById(id);
    if (!t) return;
    previewId = id;
    apply(t, draft, 'preview');
    render();
  }
  function stopPreview() {
    previewId = null;
    clear();
    render();
  }

  root.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-act]');
    if (!btn || btn.tagName === 'INPUT' || btn.tagName === 'SELECT') return;
    const act = btn.getAttribute('data-act');
    const id = btn.getAttribute('data-id');

    if (act === 'tab') { tab = btn.getAttribute('data-tab'); render(); return; }
    if (act === 'preview') { setPreview(id); return; }
    if (act === 'stop-preview') { stopPreview(); return; }
    if (act === 'activate') {
      writeManual(id);
      const t = themeById(id);
      if (t) apply(t, draft, 'manual');
      toast('اتفعّل يدوي على المتصفح ده بس');
      render();
      return;
    }
    if (act === 'more') {
      const detail = root.querySelector(`[data-detail="${id}"]`);
      if (detail) detail.hidden = !detail.hidden;
      return;
    }
    if (act === 'confirm-hijri') {
      const year = btn.getAttribute('data-year');
      const row = ((draft.hijriDates || {})[id] || {})[year];
      if (row) { row.confirmed = true; row.confirmedAt = Date.now(); }
      persist(); render();
      toast('اتأكد — الثيم بقى شغّال على التواريخ دي');
      return;
    }
    if (act === 'add-solar-year') {
      const years = draft.solarYears || [];
      draft.solarYears = years.concat([Math.max.apply(null, years.concat([2026])) + 1]).sort((a, b) => a - b);
      persist(); render(); return;
    }
    if (act === 'add-year') {
      const years = draft.hijriYears || [];
      draft.hijriYears = years.concat([Math.max.apply(null, years.concat([1446])) + 1]).sort((a, b) => a - b);
      persist(); render(); return;
    }
    if (act === 'save') {
      const run = opts.onSave ? opts.onSave(clone(draft)) : Promise.reject(new Error('مفيش مسار حفظ'));
      Promise.resolve(run).then(() => {
        clearDraft();
        toast('اتحفظ');
      }).catch((err) => {
        toast('الحفظ مرفوض: ' + (err && err.message ? err.message : err), 'err');
        toast('التعديلات محفوظة كمسودة على المتصفح — استخدم «تصدير JSON»');
      });
      return;
    }
    if (act === 'export') {
      const text = JSON.stringify(draft, null, 1);
      try {
        const blob = new Blob([text], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'seasonal-themes.json';
        a.click();
        URL.revokeObjectURL(a.href);
      } catch (e) {}
      if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
      toast('اتصدّر — ولو المتصفح سامح، اتنقل كمان على الكليبورد');
      return;
    }
  });

  root.addEventListener('change', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const act = el.getAttribute('data-act');
    const id = el.getAttribute('data-id');
    const t = id ? themeById(id) : null;

    if (act === 'system') { draft.enabled = el.checked; persist(); render(); return; }
    if (act === 'default-on') { draft.defaultLook.enabled = el.checked; persist(); render(); return; }
    if (!t) return;

    if (act === 'toggle') t.enabled = el.checked;
    else if (act === 'from') t.dates = Object.assign({}, t.dates, { from: el.value.trim() });
    else if (act === 'to') t.dates = Object.assign({}, t.dates, { to: el.value.trim() });
    else if (act === 'before') t.window = Object.assign({}, t.window, { before: Number(el.value) || 0 });
    else if (act === 'after') t.window = Object.assign({}, t.window, { after: Number(el.value) || 0 });
    else if (act === 'priority') t.priority = Number(el.value) || 0;
    else if (act === 'background') t.background = el.value;
    else if (act === 'palette') t.palette = el.value;
    else if (act === 'decoration') t.decoration = el.value || null;
    else if (act === 'motion') t.motion = el.value;
    else if (act === 'sstart' || act === 'send') {
      const year = el.getAttribute('data-year');
      t.datesByYear = t.datesByYear || {};
      t.datesByYear[year] = Object.assign({ start: '', end: '' }, t.datesByYear[year]);
      t.datesByYear[year][act === 'sstart' ? 'start' : 'end'] = el.value;
    }
    else if (act === 'hstart' || act === 'hend') {
      const year = el.getAttribute('data-year');
      draft.hijriDates = draft.hijriDates || {};
      draft.hijriDates[t.id] = draft.hijriDates[t.id] || {};
      draft.hijriDates[t.id][year] = Object.assign({ start: '', end: '' }, draft.hijriDates[t.id][year]);
      draft.hijriDates[t.id][year][act === 'hstart' ? 'start' : 'end'] = el.value;
    }
    persist();
    render();
  });

  render();
  return { rerender: render, get draft() { return draft; } };
}
