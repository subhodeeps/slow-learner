/*
 * Sets an essay in numbered pages of three columns, after nyrb.tex.
 * Each page is as tall as the window, so a column never has to be scrolled.
 * As in the PDF, text runs through a list of frames: on page one the frames
 * leave room for the photograph, and later pages can hold a pull quote.
 * Narrow screens and printing get the plain, unsplit text.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var essay = document.querySelector('.essay');
  var flow = essay && essay.querySelector('.flow');
  if (!flow) { root.classList.remove('js'); return; }

  var hero = flow.querySelector('.hero');
  var notes = flow.querySelector('.footnotes');
  if (hero) hero.remove();
  if (notes) {
    notes.remove();
    var section = document.createElement('section');
    section.className = 'back-matter notes';
    section.innerHTML = '<div class="rule"></div><h2 class="section-title">Notes</h2>';
    section.appendChild(notes);
    flow.after(section);
  }
  var blocks = Array.prototype.slice.call(flow.children);
  var quotes = Array.prototype.map.call(
    document.querySelectorAll('.pull-quote-source'),
    function (t) { return t.content.firstElementChild; });

  function el(cls, html) {
    var node = document.createElement('div');
    node.className = cls;
    if (html) node.innerHTML = html;
    return node;
  }
  function bottom(node) { return node.getBoundingClientRect().bottom; }

  // ---- Splitting a block at a line -------------------------------------
  function textNodes(node) {
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = walker.nextNode())) if (n.length) list.push(n);
    return list;
  }

  // Splits a paragraph after `keep` lines and returns the rest of it.
  function splitLines(p, keep, lh) {
    var nodes = textNodes(p), starts = [], total = 0;
    nodes.forEach(function (n) { starts.push(total); total += n.length; });
    var limit = p.getBoundingClientRect().top + keep * lh;
    var range = document.createRange();

    function locate(i) {
      var k = starts.length - 1;
      while (starts[k] > i) k--;
      return { node: nodes[k], offset: i - starts[k] };
    }
    function isPast(i) { // is character i below the last line we keep?
      for (; i < total; i++) {
        var at = locate(i);
        range.setStart(at.node, at.offset);
        range.setEnd(at.node, at.offset + 1);
        var r = range.getClientRects();
        if (r.length) { r = r[r.length - 1]; return (r.top + r.bottom) / 2 > limit; }
      }
      return true;
    }
    var lo = 0, hi = total;
    while (lo < hi) {
      var mid = (lo + hi) >> 1;
      if (isPast(mid)) hi = mid; else lo = mid + 1;
    }
    if (lo <= 0 || lo >= total) return null;

    var at = locate(lo), before = locate(lo - 1);
    var letter = /[\p{L}\p{M}]/u;
    var hyphenated = letter.test(before.node.data[before.offset]) && letter.test(at.node.data[at.offset]);
    var math = at.node.parentElement.closest('math');
    if (math) { range.setStartBefore(math); hyphenated = false; }
    else range.setStart(at.node, at.offset);
    range.setEnd(p, p.childNodes.length);

    var rest = p.cloneNode(false);
    rest.appendChild(range.extractContents());
    rest.classList.add('continued');
    p.classList.add('broken');
    if (hyphenated) {
      var hyphen = document.createElement('span');
      hyphen.className = 'hyphen';
      p.appendChild(hyphen);
    }
    return rest;
  }

  // Trims `node` to end above `limit`; returns the remainder, or null if it can't.
  function split(node, limit, lh) {
    var box = node.getBoundingClientRect();
    if (node.tagName === 'P') {
      var line = parseFloat(getComputedStyle(node).lineHeight) || lh;
      var lines = Math.round(box.height / line);
      var keep = Math.min(Math.floor((limit - box.top + 1) / line), lines - 2);
      if (keep < (node.querySelector('.initial') ? 4 : 2)) return null;
      return splitLines(node, keep, line);
    }
    if (!/^(BLOCKQUOTE|UL|OL|DIV)$/.test(node.tagName)) return null;
    var kids = Array.prototype.slice.call(node.children);
    for (var i = 0; i < kids.length; i++) {
      if (bottom(kids[i]) <= limit + 1) continue;
      var part = split(kids[i], limit, lh);
      if (!part && i === 0) return null;
      var rest = node.cloneNode(false);
      rest.classList.add('continued');
      if (node.tagName === 'OL') rest.start = (node.start || 1) + i;
      if (part) rest.appendChild(part);
      kids.slice(part ? i + 1 : i).forEach(function (k) { rest.appendChild(k); });
      return rest;
    }
    return null;
  }

  // Pours blocks into one frame and returns what is left over.
  function fill(frame, queue, height, lh) {
    queue = queue.slice();
    var limit = frame.getBoundingClientRect().top + height;
    while (queue.length) {
      var node = queue[0].cloneNode(true);
      frame.appendChild(node);
      if (bottom(node) <= limit + 1) { queue.shift(); continue; }
      var rest = split(node, limit, lh);
      if (rest) { queue[0] = rest; break; }
      if (frame.children.length === 1 && height > 12 * lh) { queue.shift(); break; } // taller than a page
      node.remove();
      // A heading stays with the paragraph it introduces.
      var last = frame.lastElementChild;
      if (last && /^H[1-6]$/.test(last.tagName) && frame.children.length > 1) {
        queue.unshift(last);
        last.remove();
      }
      break;
    }
    return queue;
  }

  // ---- Pages ------------------------------------------------------------
  function plain() {
    flow.className = 'flow e-content flow--plain';
    flow.replaceChildren();
    if (hero) flow.appendChild(hero);
    var every = Math.floor(blocks.length / (quotes.length + 1));
    blocks.forEach(function (b, i) {
      if (every > 1 && i && i % every === 0 && quotes[i / every - 1]) {
        flow.appendChild(quotes[i / every - 1].cloneNode(true));
      }
      flow.appendChild(b.cloneNode(true));
    });
  }

  function paged(cols) {
    flow.className = 'flow e-content flow--paged';
    flow.replaceChildren();
    var style = getComputedStyle(flow);
    var em = parseFloat(style.fontSize), lh = parseFloat(style.lineHeight);
    var gap = 1.64 * em, width = flow.clientWidth;
    var colw = (width - gap * (cols - 1)) / cols;
    var banner = document.querySelector('.pdf-banner');
    // Banner, running head, folio and the space around them.
    var chrome = 7.5 * em + (banner ? banner.offsetHeight : 0);
    var full = Math.max(24, Math.min(62, Math.floor((window.innerHeight - chrome) / lh)));
    var top = flow.getBoundingClientRect().top + window.scrollY;
    var first = Math.max(20, Math.min(62, Math.floor((window.innerHeight - top - 3 * em) / lh)));
    var queue = blocks.slice(), number = 0, unused = quotes.slice();

    function place(leaf, node, col, span, y) {
      node.style.left = col * (colw + gap) + 'px';
      node.style.width = span * colw + (span - 1) * gap + 'px';
      node.style.top = y * lh + 'px';
      leaf.appendChild(node);
      return node;
    }
    // Draws one page `lines` deep and returns the text that did not fit.
    function draw(leaf, text, lines, extras) {
      var body = leaf.querySelector('.leaf-body');
      body.replaceChildren();
      body.style.height = lines * lh + 'px';
      var frames = [];
      function frame(col, from, to) { if (to - from >= 2) frames.push([col, from, to]); }
      var c;
      if (extras.hero) {
        var a = extras.above, b = a + extras.deep;
        place(body, hero, cols === 3 ? 1 : 0, 2, a).classList.add('is-placed');
        hero.style.height = extras.deep * lh + 'px';
        if (cols === 3) frame(0, 0, lines);
        frame(cols - 2, 0, a); frame(cols - 1, 0, a);
        frame(cols - 2, b, lines); frame(cols - 1, b, lines);
      } else {
        for (c = 0; c < cols; c++) {
          if (extras.quote && c === extras.col) {
            var y = Math.round((lines - extras.deep) * 0.45);
            var q = place(body, extras.quote.cloneNode(true), c, 1, y);
            q.style.height = extras.deep * lh + 'px';
            frame(c, 0, y); frame(c, y + extras.deep, lines);
          } else frame(c, 0, lines);
        }
      }
      frames.forEach(function (f) {
        var node = place(body, el('frame'), f[0], 1, f[1]);
        text = fill(node, text, (f[2] - f[1]) * lh, lh);
      });
      return text;
    }
    function depth(node, span) { // height of a figure or quote, in lines
      var probe = el('leaf-body');
      flow.appendChild(probe);
      node.style.height = '';
      if (node === hero) node.classList.add('is-placed');
      place(probe, node, 0, span, 0);
      var h = node.getBoundingClientRect().height;
      probe.remove();
      return Math.ceil(h / lh);
    }

    while (queue.length && number < 200) {
      number++;
      var leaf = el('leaf',
        (number > 1 ? '<div class="running-head" aria-hidden="true"><span class="journal"></span><em></em></div>' : '') +
        '<div class="leaf-body"></div>' +
        '<div class="folio" aria-hidden="true"><em></em><span>' + number + '</span></div>');
      if (number > 1) {
        leaf.querySelector('.journal').textContent = essay.dataset.journal;
        leaf.querySelector('.running-head em').textContent = essay.dataset.title;
      }
      leaf.querySelector('.folio em').textContent = essay.dataset.folio;
      flow.appendChild(leaf);

      var lines = number === 1 ? first : full, extras = {};
      if (number === 1 && hero) {
        extras.hero = true;
        extras.deep = depth(hero, 2) + 2;
        lines = Math.max(lines, extras.deep + 20);
        extras.above = Math.floor((lines - extras.deep) / 2);
      } else if (number % 2 === 0 && unused.length) {
        extras.quote = unused[0];
        extras.col = cols === 2 ? 1 : (number % 4 === 2 ? 1 : 2);
        extras.deep = depth(unused[0].cloneNode(true), 1) + 2;
      }
      var rest = draw(leaf, queue, lines, extras);

      if (!rest.length && !extras.hero) {
        // Closing page: level the columns at the shallowest depth that fits.
        if (extras.quote) {
          extras = {};
          rest = draw(leaf, queue, lines, extras);
        }
        var lo = 2, hi = lines;
        while (lo < hi) {
          var mid = (lo + hi) >> 1;
          if (draw(leaf, queue, mid, extras).length) lo = mid + 1; else hi = mid;
        }
        rest = draw(leaf, queue, hi, extras);
      } else if (extras.quote) unused.shift();
      queue = rest;
    }
  }

  var lastWidth, lastHeight;
  function layout() {
    var em = parseFloat(getComputedStyle(flow).fontSize);
    var ratio = window.scrollY / (root.scrollHeight || 1);
    var cols = essay.clientWidth / em >= 46 ? 3 : essay.clientWidth / em >= 32 ? 2 : 1;
    lastWidth = window.innerWidth; lastHeight = window.innerHeight;
    if (hero) { hero.removeAttribute('style'); hero.classList.remove('is-placed'); }
    if (cols === 1) plain(); else paged(cols);
    if (window.scrollY > 0) window.scrollTo(0, ratio * root.scrollHeight);
  }

  function maths() {
    if (!window.temml) return;
    var delimiters = [
      { left: '\\(', right: '\\)', display: false },
      { left: '\\[', right: '\\]', display: true }];
    blocks.concat(notes || []).forEach(function (b) {
      window.temml.renderMathInElement(b, { delimiters: delimiters });
    });
  }

  var timer;
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (window.innerWidth === lastWidth && Math.abs(window.innerHeight - lastHeight) < 60) return;
      layout();
    }, 150);
  });
  window.addEventListener('beforeprint', function () {
    if (hero) { hero.removeAttribute('style'); hero.classList.remove('is-placed'); }
    plain();
  });
  window.addEventListener('afterprint', layout);

  var ready = [
    document.fonts.load('1em "EB Garamond"'), document.fonts.load('italic 1em "EB Garamond"'),
    document.fonts.load('bold 1em "TeX Gyre Schola"')];
  if (hero) ready.push(hero.querySelector('img').decode());
  Promise.race([
    Promise.allSettled(ready),
    new Promise(function (done) { setTimeout(done, 2500); })
  ]).then(function () {
    try { maths(); layout(); }
    catch (error) { console.error(error); plain(); }
    root.classList.remove('js');
    if (location.hash) {
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView();
    }
  });
})();
