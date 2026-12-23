/* ==========================================================================
   Plot Twist — the site's own dialog (assets/ui/pt-dialog.js)
   Replaces the browser's alert / confirm / prompt with a card drawn in the
   site's language (assets/ui/pt-dialog.css, tokens from assets/ui/pt-theme.css).

   Use it instead of the browser boxes:
     ptAlert(message, opts?)          -> Promise<void>       (resolves on OK)
     ptConfirm(message, opts?)        -> Promise<boolean>    (OK = true)
     ptPrompt(message, value?, opts?) -> Promise<string|null> (OK = the text)

   opts (all optional):
     title      heading above the message
     ok         text of the confirm button (default: تمام / OK)
     cancel     text of the cancel button  (default: إلغاء / Cancel)
     danger     red confirm button, for destructive questions
     dir        'rtl' | 'ltr' for the card (default: the page language)
     inputType  input type for ptPrompt (default 'text')
     inputDir   input direction for ptPrompt (default: ltr for a link)
     placeholder prompt placeholder
     lang       'ar' | 'en' for the button labels (default: localStorage lang)

   One dialog is on screen at a time; calls made while one is open queue up, so
   a loop of alerts never stacks cards on top of each other.

   A plain <script> and an ES-module import both work (quiz-core.js imports it).
   ========================================================================== */
(function () {
  'use strict';

  if (window.ptAlert && window.ptConfirm && window.ptPrompt) { return; }

  var LABELS = {
    ar: { ok: 'تمام', cancel: 'إلغاء' },
    en: { ok: 'OK', cancel: 'Cancel' }
  };

  var queue = [];
  var active = null;

  function currentLang(opts) {
    if (opts && (opts.lang === 'ar' || opts.lang === 'en')) { return opts.lang; }
    try { return localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; }
  }

  /* the card follows the language of the words on it, not only of the labels:
     an Arabic-only message on an English page still reads right-to-left */
  function textDir(text, fallback) {
    if (/[\u0600-\u06FF]/.test(text || '')) { return 'rtl'; }
    if (/[A-Za-z]/.test(text || '')) { return 'ltr'; }
    return fallback;
  }

  function cssHref() {
    var base = 'assets/ui/';
    try {
      var cs = document.currentScript;
      if (cs && cs.src) { base = cs.src.replace(/[^/]*$/, ''); }
    } catch (e) {}
    return base + 'pt-dialog.css';
  }

  function ensureCss() {
    if (document.getElementById('pt-dialog-css')) { return; }
    var links = document.querySelectorAll('link[rel="stylesheet"][href]');
    for (var i = 0; i < links.length; i++) {
      if (/pt-dialog\.css(\?|$)/.test(links[i].getAttribute('href') || '')) {
        links[i].id = 'pt-dialog-css';
        return;
      }
    }
    var link = document.createElement('link');
    link.id = 'pt-dialog-css';
    link.rel = 'stylesheet';
    link.href = cssHref();
    document.head.appendChild(link);
  }

  function focusables(card) {
    return Array.prototype.filter.call(
      card.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])'),
      function (n) { return !n.disabled && n.offsetParent !== null; }
    );
  }

  function finish(result) {
    if (!active) { return; }
    var job = active;
    active = null;

    try { document.removeEventListener('keydown', job.onKey, true); } catch (e) {}
    job.scrim.classList.remove('is-in');
    var scrim = job.scrim;
    setTimeout(function () {
      if (scrim.parentNode) { scrim.parentNode.removeChild(scrim); }
    }, 180);

    try {
      if (job.returnFocus && typeof job.returnFocus.focus === 'function') { job.returnFocus.focus(); }
    } catch (e) {}

    if (!queue.length) {
      try { document.documentElement.classList.remove('pt-dlg-open'); } catch (e) {}
    }

    try { job.resolve(result); } catch (e) {}

    if (queue.length) { next(); }
  }

  function build(job) {
    var opts = job.opts || {};
    var lang = currentLang(opts);
    var L = LABELS[lang];
    var dir = opts.dir || textDir(job.message, lang === 'ar' ? 'rtl' : 'ltr');

    var scrim = document.createElement('div');
    scrim.className = 'pt-dlg-scrim';

    var card = document.createElement('div');
    card.className = 'pt-dlg' + (opts.danger ? ' pt-dlg--danger' : '');
    card.dir = dir;
    card.setAttribute('role', job.kind === 'alert' ? 'alertdialog' : 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.tabIndex = -1;

    if (opts.title) {
      var title = document.createElement('h2');
      title.className = 'pt-dlg-title';
      title.textContent = String(opts.title);
      card.appendChild(title);
      card.setAttribute('aria-label', String(opts.title));
    }

    var msg = document.createElement('p');
    msg.className = 'pt-dlg-msg';
    msg.dir = 'auto';
    msg.textContent = job.message;
    card.appendChild(msg);

    var input = null;
    if (job.kind === 'prompt') {
      input = document.createElement('input');
      input.className = 'pt-dlg-input';
      input.type = opts.inputType || 'text';
      input.value = job.value == null ? '' : String(job.value);
      input.dir = opts.inputDir || (/^(https?:\/\/|mailto:|www\.)/i.test(input.value) ? 'ltr' : 'auto');
      if (opts.placeholder) { input.placeholder = String(opts.placeholder); }
      card.appendChild(input);
    }

    var actions = document.createElement('div');
    actions.className = 'pt-dlg-actions';

    var cancelBtn = null;
    if (job.kind !== 'alert') {
      cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'pt-dlg-btn pt-dlg-cancel';
      cancelBtn.textContent = opts.cancel || L.cancel;
      actions.appendChild(cancelBtn);
    }

    var okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'pt-dlg-btn pt-dlg-ok';
    okBtn.textContent = opts.ok || L.ok;
    actions.appendChild(okBtn);

    card.appendChild(actions);
    scrim.appendChild(card);

    function onOk() {
      finish(job.kind === 'prompt' ? (input ? input.value : '') : (job.kind === 'confirm' ? true : undefined));
    }
    function onCancel() {
      finish(job.kind === 'prompt' ? null : false);
    }

    okBtn.addEventListener('click', onOk);
    if (cancelBtn) { cancelBtn.addEventListener('click', onCancel); }
    if (job.kind === 'alert') {
      scrim.addEventListener('click', function (ev) {
        if (ev.target === scrim) { finish(undefined); }
      });
    }

    job.onKey = function (ev) {
      if (!active || active !== job) { return; }
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        if (job.kind === 'alert') { finish(undefined); } else { onCancel(); }
        return;
      }
      if (ev.key === 'Enter') {
        if (ev.target && ev.target.tagName === 'TEXTAREA') { return; }
        ev.preventDefault();
        ev.stopPropagation();
        onOk();
        return;
      }
      if (ev.key === 'Tab') {
        var list = focusables(card);
        if (!list.length) { return; }
        var first = list[0];
        var last = list[list.length - 1];
        if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
      }
    };

    return { scrim: scrim, card: card, input: input, okBtn: okBtn, cancelBtn: cancelBtn };
  }

  function next() {
    if (active || !queue.length) { return; }
    ensureCss();

    var job = queue.shift();
    active = job;

    try { job.returnFocus = document.activeElement; } catch (e) {}

    var built = build(job);
    job.scrim = built.scrim;

    var host = document.body || document.documentElement;
    host.appendChild(built.scrim);
    try { document.documentElement.classList.add('pt-dlg-open'); } catch (e) {}

    /* paint the closed state first so the transition runs */
    built.scrim.getBoundingClientRect();
    built.scrim.classList.add('is-in');

    document.addEventListener('keydown', job.onKey, true);

    setTimeout(function () {
      try {
        if (built.input) { built.input.focus(); built.input.select(); }
        else { built.okBtn.focus(); }
      } catch (e) {}
    }, 40);
  }

  function open(kind, message, value, opts) {
    return new Promise(function (resolve) {
      queue.push({
        kind: kind,
        message: message == null ? '' : String(message),
        value: value,
        opts: opts || {},
        resolve: resolve
      });
      next();
    });
  }

  function ptAlert(message, opts) { return open('alert', message, null, opts); }
  function ptConfirm(message, opts) { return open('confirm', message, null, opts); }
  function ptPrompt(message, value, opts) {
    if (value && typeof value === 'object' && !opts) { opts = value; value = ''; }
    return open('prompt', message, value == null ? '' : value, opts);
  }

  window.ptAlert = ptAlert;
  window.ptConfirm = ptConfirm;
  window.ptPrompt = ptPrompt;
  window.ptDialog = {
    alert: ptAlert,
    confirm: ptConfirm,
    prompt: ptPrompt,
    lang: function () { return currentLang(); }
  };
})();
