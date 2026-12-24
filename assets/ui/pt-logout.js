/* One logout path for the whole site.

   Every page that logged out by deleting 'loggedInUser' alone left the Firebase Auth
   session alive: index.html's onAuthStateChanged reads that session and writes the
   name straight back, so the player was signed in again before the page even painted.
   Ending the Auth session has to come first; the local marker is cleared after. */
import { getApps, getApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

export async function logout(redirect) {
  try {
    const app = getApps().length ? getApp() : null;
    if (app) await signOut(getAuth(app));
  } catch (e) {
    /* no session, or Auth is unreachable: still clear the marker and leave */
  }
  try { localStorage.removeItem('loggedInUser'); } catch (e) {}
  try { localStorage.removeItem('ptGuestBrowsing'); } catch (e) {}
  location.href = redirect || 'index.html';
}
