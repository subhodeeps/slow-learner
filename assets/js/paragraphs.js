/*
 * Gives each paragraph of an essay a link of its own, for sharing. The mark, a
 * pilcrow, stands in the paragraph's indent, which scribes once left for it. It
 * shows while the pointer is on the paragraph, or after a tap. A click copies
 * the address; on a touch screen it opens the share menu.
 * The addresses come from _plugins/essay.rb, and columns.js opens the page that
 * a paragraph is on. Runs before columns.js, which makes copies of the text.
 */
(function () {
  'use strict';
  var flow = document.querySelector('.essay .flow');
  if (!flow) return;

  flow.querySelectorAll(':scope > p[id]').forEach(function (p) {
    var mark = document.createElement('a');
    mark.className = 'pilcrow';
    mark.href = '#' + p.id;
    mark.title = 'Link to this paragraph';
    mark.tabIndex = -1; // otherwise every paragraph is one more stop for the Tab key
    mark.setAttribute('aria-hidden', 'true');
    p.prepend(mark);
  });

  function copy(mark) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(mark.href).then(function () {
      mark.dataset.note = 'Link copied';
      setTimeout(function () { delete mark.dataset.note; }, 1600);
    }, function () { /* not allowed: the address bar still has the link */ });
  }

  var touched = false;
  document.addEventListener('pointerdown', function (event) {
    touched = event.pointerType === 'touch';
  }, true);
  flow.addEventListener('click', function (event) {
    var mark = event.target.closest('.pilcrow');
    if (mark) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(null, '', mark.hash);
      if (touched && navigator.share) navigator.share({ title: document.title, url: mark.href }).catch(function () { /* closed */ });
      else copy(mark);
      return;
    }
    // A tap on the text shows the mark of that paragraph, and a second tap hides it.
    if (!touched || event.target.closest('a')) return;
    var p = event.target.closest('p'), last = flow.querySelector('.is-marked');
    if (last) last.classList.remove('is-marked');
    if (p && p !== last) p.classList.add('is-marked');
  });
})();
