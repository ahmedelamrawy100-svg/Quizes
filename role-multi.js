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

  /* Add one rank without ever dropping another. Returns a status instead of
     silently truncating at MAX_ROLES, so the caller can tell the user. */
  function addRole(value, role) {
    const list = normalize(parse(value));
    const r = String(role || '').trim();
    if (!r) return { ok: false, reason: 'invalid', list: list };
    if (list.some(function (x) { return x.toLowerCase() === r.toLowerCase(); })) {
      return { ok: false, reason: 'duplicate', list: list };
    }
    if (list.length >= MAX_ROLES) return { ok: false, reason: 'limit', list: list };
    return { ok: true, list: list.concat([r]) };
  }

  function removeRole(value, role) {
    const list = normalize(parse(value));
    const r = String(role || '').trim().toLowerCase();
    const out = list.filter(function (x) { return x.toLowerCase() !== r; });
    return { ok: out.length !== list.length, list: out };
  }

  function count(value) {
    return normalize(parse(value)).length;
  }

  /* Owner is a rank like any other: membership, never equality. */
  function isOwner(value) {
    return has(value, 'Owner');
  }

  /* One read for every gate: fb = { get, ref, db } from the page's Firebase
     imports. Returns the rank list plus the Owner flag, so no page has to
     compare a username again. */
  async function resolve(fb, user) {
    const out = { value: '', list: [], isOwner: false, error: null };
    if (!user || !fb || !fb.get || !fb.ref || !fb.db) return out;
    try {
      const snap = await fb.get(fb.ref(fb.db, 'roles/users/' + user));
      out.value = snap && snap.exists && snap.exists() ? (snap.val() || '') : '';
    } catch (e) {
      out.error = e;
    }
    out.list = normalize(parse(out.value));
    out.isOwner = isOwner(out.value);
    return out;
  }

  window.NFRoles = {
    MAX_ROLES: MAX_ROLES,
    parse: parse,
    normalize: normalize,
    has: has,
    hasAny: hasAny,
    toString: toString,
    addRole: addRole,
    removeRole: removeRole,
    count: count,
    isOwner: isOwner,
    resolve: resolve
  };
})();
