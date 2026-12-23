/* Compact coin/number label, the same one the home page prints (index.html ptCompactNumber):
   49,999,999,982,619 shows as 50T. Pages load this as a plain script, before their own
   scripts, so the header balance reads the same on every page instead of the full number. */
(function () {
  if (typeof window.ptCompactNumber === 'function') return;
  window.ptCompactNumber = function (value) {
    const n = Number(String(value == null ? 0 : value).replace(/[^\d.-]/g, '')) || 0;
    const a = Math.abs(n);
    const trim = (x) => String(x).replace(/\.0+$/, '');
    if (a >= 1e12) return trim((n / 1e12).toFixed(a >= 1e13 ? 0 : 1)) + 'T';
    if (a >= 1e9) return trim((n / 1e9).toFixed(a >= 1e10 ? 0 : 1)) + 'B';
    if (a >= 1e6) return trim((n / 1e6).toFixed(a >= 1e7 ? 0 : 1)) + 'M';
    if (a >= 1e4) return trim((n / 1e3).toFixed(0)) + 'K';
    return n.toLocaleString('en-US');
  };
})();
