/* Plot Twist — multi-role support: a user can hold up to 10 ranks at once.
   Stored in the same node as before (roles/users/<name>) as a comma-separated
   string, so single-role values like "Admin" keep working unchanged. */
(function () {
  const MAX_ROLES = 10;

  function parse(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value.map(String).map(s => s.trim()).filter(Boolean);
    if (typeof value === 'object') return Object.keys(value).filter(k => value[k]);
    return String(value).split(',').map(s => s.trim()).filter(Boolean);
  }

  function normalize(list) {
    const out = [];
    const seen = {};
    if (typeof list === 'string') list = parse(list);
    (Array.isArray(list) ? list : []).forEach(function (r) {
      const t = String(r || '').trim();
      if (!t) return;
      const k = t.toLowerCase();
      if (seen[k]) return;
      seen[k] = 1;
      out.push(t);
    });
    return out.slice(0, MAX_ROLES);
  }

  function has(value, role) {
    const target = String(role || '').toLowerCase();
    if (!target) return false;
    return parse(value).some(function (r) { return r.toLowerCase() === target; });
  }

  function hasAny(value, roles) {
    return (roles || []).some(function (r) { return has(value, r); });
  }

  function toString(list) {
    return normalize(list).join(',');
  }

  window.NFRoles = {
    MAX_ROLES: MAX_ROLES,
    parse: parse,
    normalize: normalize,
    has: has,
    hasAny: hasAny,
    toString: toString
  };
})();
