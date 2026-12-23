/* ==========================================================================
   Friend-action planner — pure, no network.
   One place that decides what "Add friend" writes, so the directory can never
   write a friendship and a pending request at the same time.

   state: { me, them, friend, pendingIn, pendingOut }
   returns: { kind, ops: [{ path, value } | { path, remove: true }] }
   ========================================================================== */

export function planFriendAction(state) {
  const me = String(state.me || '');
  const them = String(state.them || '');
  if (!me || !them || me.toLowerCase() === them.toLowerCase()) return { kind: 'noop', ops: [] };

  /* already friends: the button is a message link, never a write */
  if (state.friend) return { kind: 'already', ops: [] };

  /* they asked first: accepting is the only path that creates a friendship,
     and it clears both request entries in the same pass */
  if (state.pendingIn) {
    return {
      kind: 'accept',
      ops: [
        { path: `friends/${them}/${me}`, value: true },
        { path: `friends/${me}/${them}`, value: true },
        { path: `friend_requests/${me}/${them}`, remove: true },
        { path: `friend_requests/${them}/${me}`, remove: true }
      ]
    };
  }

  /* I asked first: nothing to write */
  if (state.pendingOut) return { kind: 'pending', ops: [] };

  /* fresh: exactly one pending request. No friendship until they accept it. */
  return { kind: 'request', ops: [{ path: `friend_requests/${them}/${me}`, value: 'pending' }] };
}

/* button state for a card: add | accept | pending | message | friend */
export function friendButtonState(state) {
  if (state.friend) return 'message';
  if (state.pendingIn) return 'accept';
  if (state.pendingOut) return 'pending';
  return 'add';
}
