/* ════════════════════════════════════════════════════════════════════
   Boss Rush — selectable card keyboard support (one shared implementation)

   Several games draw their choices as clickable <div>/<span> (co-op answer
   tiles, mystery-quiz options, card-battle cards, the memory faces). A div
   with an onclick handler cannot be reached with Tab and does nothing on
   Enter or Space, so those games could not be played without a mouse.

   This file gives every such tile the same treatment in one place:
     role="button", tabindex="0", an aria-label (the tile's own text), and
     Enter/Space activation through one delegated keydown listener.

   Elements that are already interactive (button, a[href], input, select,
   textarea, or anything inside one) only get the missing aria-label: the
   browser already gives them a role and key handling, and adding a second
   handler would fire the action twice.

   Per page, the tiles are named with a selector:
     <html data-pt-selectable=".option, .hand-card">
   Re-rendered lists are picked up by a MutationObserver, so a new hand of
   cards after every round is keyboard playable without the page asking.
   ════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    var NATIVE = { BUTTON: 1, A: 1, INPUT: 1, SELECT: 1, TEXTAREA: 1, SUMMARY: 1 };
    var MARK = 'data-pt-selectable-on';

    function selector() {
        var s = (document.documentElement.getAttribute('data-pt-selectable') || '').trim();
        return s || '.option';
    }

    function label(el) {
        var explicit = el.getAttribute('data-label');
        if (explicit) return explicit;
        var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (t) return t.slice(0, 120);
        var img = el.querySelector('img[alt]');
        return (img && img.getAttribute('alt')) || '';
    }

    function insideNative(el) {
        for (var p = el; p && p !== document.body; p = p.parentElement) {
            if (NATIVE[p.tagName]) return true;
        }
        return false;
    }

    function enhance(root) {
        var scope = root || document;
        var sel = selector();
        if (!sel || !scope.querySelectorAll) return 0;
        var n = 0;
        var list = scope.querySelectorAll(sel);
        for (var i = 0; i < list.length; i++) {
            var el = list[i];
            if (el.getAttribute(MARK)) continue;
            var native = NATIVE[el.tagName] === 1 || insideNative(el);
            if (native) {
                /* a real button or link: keep its role, only name it if it has no text */
                if (!el.hasAttribute('aria-label') && !(el.textContent || '').trim()) {
                    var l = label(el);
                    if (l) el.setAttribute('aria-label', l);
                }
            } else {
                if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
                if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
                if (!el.hasAttribute('aria-label')) {
                    var lbl = label(el);
                    if (lbl) el.setAttribute('aria-label', lbl);
                }
            }
            el.setAttribute(MARK, '1');
            n++;
        }
        return n;
    }

    /* Enter and Space both activate the focused tile, exactly like a click.
       Space is prevented from scrolling the page under the tile. */
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
        var el = e.target;
        if (!el || el.nodeType !== 1) return;
        var tile = el.closest ? el.closest('[' + MARK + ']') : null;
        if (!tile || tile !== el) return;
        if (NATIVE[tile.tagName] === 1) return; /* the browser already does this */
        e.preventDefault();
        tile.click();
    });

    var queued = false;
    function schedule() {
        if (queued) return;
        queued = true;
        setTimeout(function () {
            queued = false;
            enhance(document);
        }, 60);
    }

    function boot() {
        enhance(document);
        if (window.MutationObserver && document.body) {
            new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
        }
        /* a language switch re-renders some tiles, so re-name them afterwards */
        document.addEventListener('pt-lang-change', function () {
            document.querySelectorAll('[' + MARK + ']').forEach(function (el) {
                el.removeAttribute(MARK);
            });
            enhance(document);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.PTSelectable = { enhance: enhance, selector: selector };
})();
