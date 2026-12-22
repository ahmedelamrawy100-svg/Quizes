/* pt-icons.js — أيقونات SVG مشتركة لكل صفحات الموقع.
   بديل الإيموجي: استخدم ICO('name') جوه innerHTML بس.
   الاسم بيطابق symbol id="pt-ico-<name>" اللي تحت. */
(function () {
  'use strict';
  var SPRITE = '<symbol id="pt-ico-search" viewBox="0 0 24 24"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></symbol><symbol id="pt-ico-arrow-up" viewBox="0 0 24 24"><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></symbol><symbol id="pt-ico-arrow-down" viewBox="0 0 24 24"><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></symbol><symbol id="pt-ico-arrow" viewBox="0 0 24 24"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></symbol><symbol id="pt-ico-ban" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="M4.929 4.929 19.07 19.071" /></symbol><symbol id="pt-ico-plus" viewBox="0 0 24 24"><path d="M12 5v14" /><path d="M5 12h14" /></symbol><symbol id="pt-ico-star" viewBox="0 0 24 24"><path d="m12 2.5 3.09 6.26L22 9.77l-5 4.87 1.18 6.86L12 18.35 5.82 21.5 7 14.64l-5-4.87 6.91-1.01z"/></symbol><symbol id="pt-ico-share" viewBox="0 0 24 24"><path d="M12 3v12" /><path d="m8 7 4-4 4 4" /><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" /></symbol><symbol id="pt-ico-trash" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></symbol><symbol id="pt-ico-file" viewBox="0 0 24 24"><path d="M15 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6z" /><path d="M15 2v4h4" /></symbol><symbol id="pt-ico-users" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/></symbol><symbol id="pt-ico-user" viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></symbol><symbol id="pt-ico-camera" viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></symbol><symbol id="pt-ico-volume" viewBox="0 0 24 24"><path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></symbol><symbol id="pt-ico-heart" viewBox="0 0 24 24"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></symbol><symbol id="pt-ico-message-square" viewBox="0 0 24 24"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" /></symbol>';
  var CSS = '.pt-i{display:inline-block;width:1em;height:1em;flex:none;vertical-align:-0.15em;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}';
  function inject() {
    if (!document.getElementById('pt-icons-sprite')) {
      var holder = document.createElement('div');
      holder.id = 'pt-icons-sprite';
      holder.setAttribute('aria-hidden', 'true');
      holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      holder.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden">' + SPRITE + '</svg>';
      document.body.appendChild(holder);
    }
    if (!document.getElementById('pt-icons-css')) {
      var st = document.createElement('style');
      st.id = 'pt-icons-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
  }
  if (document.body) inject(); else document.addEventListener('DOMContentLoaded', inject);
  window.ICO = function (name) {
    return '<svg class="pt-i" aria-hidden="true" focusable="false"><use href="#pt-ico-' + name + '"/></svg>';
  };
})();
