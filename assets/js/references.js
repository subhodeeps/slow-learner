/*
 * Shows the full reference, or the note, that a link in an essay points to.
 * With a mouse or keyboard it appears beside the link; on a touch screen the
 * first tap shows it at the foot of the screen and a second tap follows the
 * link. Escape, or a click elsewhere, closes it.
 * Runs before columns.js, which takes the list of references apart.
 */
(function () {
  'use strict';
  var essay = document.querySelector('.essay');
  if (!essay) return;

  // A source may be linked by its DOI or arXiv number in one place and its address in another.
  function key(href) {
    try { href = decodeURIComponent(href); } catch (e) { /* keep it as it is */ }
    var arxiv = /\barxiv(?:\.org\/(?:abs|pdf|html)\/|\.)(\d{4}\.\d{4,5})/i.exec(href);
    if (arxiv) return 'arxiv:' + arxiv[1];
    var doi = /\b10\.\d{4,9}\/[^\s?#]+/.exec(href);
    return (doi ? doi[0] : href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')).toLowerCase();
  }
  var entries = new Map();
  essay.querySelectorAll('.references li').forEach(function (li) {
    li.querySelectorAll('a[href^="http"]').forEach(function (a) {
      if (!entries.has(key(a.href))) entries.set(key(a.href), li);
    });
  });

  // What to show for a link, if anything: links in the lists themselves get no card.
  function content(a) {
    if (!a || !essay.contains(a) || a.closest('.back-matter, .essay-end, .folio, .byline, .pilcrow')) return null;
    if (a.classList.contains('footnote')) {
      var note = document.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (!note) return null;
      note = note.cloneNode(true);
      note.querySelectorAll('.reversefootnote').forEach(function (back) { back.remove(); });
      return note.innerHTML;
    }
    var entry = entries.get(key(a.href));
    return entry ? entry.innerHTML : null;
  }

  var card = document.createElement('div');
  card.className = 'card';
  card.id = 'reference-card';
  card.hidden = true;
  document.body.appendChild(card);
  var open = null, docked = false, timer, touched = false;

  function hide() {
    clearTimeout(timer);
    if (!open) return;
    open.removeAttribute('aria-describedby');
    open = null;
    card.hidden = true;
  }
  function show(a, html, dock, y) {
    hide();
    open = a;
    docked = dock;
    card.classList.toggle('card--docked', dock);
    card.setAttribute('aria-live', dock ? 'polite' : 'off');
    card.removeAttribute('style');
    card.innerHTML = html;
    card.hidden = false;
    a.setAttribute('aria-describedby', card.id);
    if (!dock) place(a, y);
  }
  // Under the line that the pointer is on, or over it if there is no room below.
  function place(a, y) {
    var lines = Array.prototype.slice.call(a.getClientRects());
    var line = lines.filter(function (r) { return y >= r.top && y <= r.bottom; })[0] || lines[0];
    var edge = 12, gap = 5, box = card.getBoundingClientRect();
    var top = line.bottom + gap;
    if (top + box.height > window.innerHeight - edge) top = Math.max(edge, line.top - gap - box.height);
    card.style.top = top + 'px';
    card.style.left = Math.max(edge, Math.min(line.left, document.documentElement.clientWidth - box.width - edge)) + 'px';
  }

  document.addEventListener('pointerover', function (event) {
    if (event.pointerType === 'touch') return;
    clearTimeout(timer);
    if (card.contains(event.target)) return; // the pointer may move on to the card
    var a = event.target.closest('a');
    if (a && a === open) return;
    var html = content(a);
    timer = setTimeout(function () { if (html) show(a, html, false, event.clientY); else if (!docked) hide(); }, html ? 180 : 250);
  });
  document.documentElement.addEventListener('pointerleave', function () { if (!docked) hide(); });
  document.addEventListener('focusin', function (event) {
    if (card.contains(event.target)) return;
    var a = event.target.closest('a'), html = a && a.matches(':focus-visible') && content(a);
    if (html) show(a, html, false); else if (a !== open) hide();
  });
  document.addEventListener('keydown', function (event) {
    touched = false;
    if (event.key === 'Escape') hide();
  });
  document.addEventListener('pointerdown', function (event) {
    touched = event.pointerType === 'touch';
    if (open && !card.contains(event.target) && event.target.closest('a') !== open) hide();
  }, true);
  document.addEventListener('click', function (event) {
    var a = touched && event.target.closest('a');
    if (!a || a === open || card.contains(a)) return;
    var html = content(a);
    if (!html) return;
    event.preventDefault();
    show(a, html, true);
  });
  window.addEventListener('scroll', function () {
    if (!open) return;
    var box = open.getBoundingClientRect();
    // A tapped card stays until its link has left the screen. Focus may have scrolled the page itself.
    if (docked ? box.bottom < 0 || box.top > window.innerHeight : !open.matches(':focus-visible')) hide();
    else if (!docked) place(open);
  }, { passive: true });
  window.addEventListener('hashchange', hide);
  document.addEventListener('essay:page', hide); // sent by columns.js
})();
