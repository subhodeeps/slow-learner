/*
 * Sets an essay in numbered pages of three columns, after nyrb.tex.
 * Each page is as tall as the window and is shown on its own, with links to
 * the others at its foot (#page-2 and so on). Notes and references follow on
 * pages of two columns.
 * As in the PDF, text runs through a list of frames: on page one the frames
 * leave room for the photograph, and later pages can hold a pull quote or a
 * wide figure, at the head of the last two columns or of all of them.
 * Phones get one column in pages a few screens long (see parts below), without
 * the pull quotes. Printing gets the plain, unsplit text.
 * Arrow keys, Space, Page Up and Page Down and a sideways swipe turn the pages.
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
  // Displayed equations arrive as bare text between the paragraphs.
  Array.prototype.slice.call(flow.childNodes).forEach(function (n) {
    if (n.nodeType !== Node.TEXT_NODE || !n.data.trim()) return;
    var box = el('equation');
    n.replaceWith(box);
    box.appendChild(n);
  });
  var blocks = Array.prototype.slice.call(flow.children);
  // Lets a name such as TheoPhysEval break between its parts, which browsers won't do.
  blocks.forEach(function (b) {
    textNodes(b).forEach(function (n) {
      if (!n.parentElement.closest('pre, code')) n.data = n.data.replace(/(\p{L}{3}\p{Ll})(?=\p{Lu}\p{Ll}{2})/gu, '$1\u00AD');
    });
  });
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
  // Sets an equation wider than its column smaller, down to 70%; beyond that it scrolls.
  function fit(node) {
    if (!node.classList.contains('equation')) return;
    var room = node.clientWidth / node.scrollWidth;
    if (room < 1) node.style.fontSize = Math.max(0.7, room * 0.99) + 'em';
  }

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
    var letter = /[\p{L}\p{M}\u00AD]/u;
    var hyphenated = letter.test(before.node.data[before.offset]) && letter.test(at.node.data[at.offset]);
    var math = at.node.parentElement.closest('math');
    if (math) { range.setStartBefore(math); hyphenated = false; }
    else range.setStart(at.node, at.offset);
    range.setEnd(p, p.childNodes.length);

    var rest = p.cloneNode(false);
    if (p.id) { // only the first piece keeps the address
      rest.dataset.of = p.id;
      rest.removeAttribute('id');
    }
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
      if (node.tagName === 'OL') {
        rest.start = (node.start || 1) + i;
        rest.style.counterReset = 'note ' + (rest.start - 1);
      }
      if (part) rest.appendChild(part);
      kids.slice(part ? i + 1 : i).forEach(function (k) { rest.appendChild(k); });
      return rest;
    }
    return null;
  }

  // Pours blocks into one frame and returns what is left over. Wide figures
  // take no room here: they go to `passed`, for the page to place. A figure that
  // does not fit waits for the head of the next frame, and the text goes on.
  var passed = [];
  function fill(frame, queue, height, lh, spread) {
    queue = queue.slice();
    var held = [];
    var limit = frame.getBoundingClientRect().top + height;
    while (queue.length) {
      if (spread && queue[0].classList.contains('is-wide')) { passed.push(queue.shift()); continue; }
      var node = queue[0].cloneNode(true);
      frame.appendChild(node);
      fit(node);
      if (bottom(node) <= limit + 1) { queue.shift(); continue; }
      if (spread && node.tagName === 'FIGURE' && queue.length > 1) {
        node.remove();
        held.push(queue.shift());
        continue;
      }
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
    return held.concat(queue);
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

  // Phones: pages of about three screens, cut only between paragraphs or
  // reference entries, so that each scrolls a little and then ends.
  function parts() {
    flow.className = 'flow e-content flow--parts';
    flow.replaceChildren();
    var screens = 3 * window.innerHeight;

    function section(cls, items, wrap, before) {
      function open(first) {
        var leaf = el('leaf ' + cls, first ? '' : '<div class="running-head" aria-hidden="true"><em></em></div>');
        if (!first) leaf.querySelector('em').textContent = essay.dataset.title;
        flow.appendChild(leaf);
        return leaf;
      }
      var trial = open(true), list = wrap(0);
      trial.appendChild(list);
      items.forEach(function (item) { fit(list.appendChild(item.cloneNode(true))); });
      var top = list.getBoundingClientRect().top;
      var ends = Array.prototype.map.call(list.children, function (n) { return bottom(n) - top; });
      var total = ends[ends.length - 1] || 0;
      trial.remove();

      var count = Math.max(1, Math.round(total / screens)), start = 0;
      for (var k = 1; k <= count; k++) {
        // Cut at the paragraph end nearest to an even share of the text.
        var goal = total * k / count, stop = start + 1;
        while (stop < items.length && (k === count || Math.abs(ends[stop] - goal) < Math.abs(ends[stop - 1] - goal))) stop++;
        while (stop < items.length && /^H[1-6]$/.test(items[stop - 1].tagName) && stop > start + 1) stop--;
        if (start >= items.length) break;
        var leaf = open(cls === '' && start === 0);
        if (start === 0) before.forEach(function (n) { leaf.appendChild(n); });
        var holder = wrap(start);
        leaf.appendChild(holder);
        items.slice(start, stop).forEach(function (item) { fit(holder.appendChild(item.cloneNode(true))); });
        leaf.appendChild(el('folio'));
        start = stop;
      }
    }

    section('', blocks, function () { return el('part'); }, hero ? [hero] : []);
    back.forEach(function (matter) {
      matter.remove();
      var list = matter.querySelector('ul, ol');
      section(matter.className, Array.prototype.slice.call(list.children), function (start) {
        var copy = list.cloneNode(false);
        if (start && copy.tagName === 'OL') {
          copy.start = start + 1;
          copy.style.counterReset = 'note ' + start;
        }
        return copy;
      }, [matter.querySelector('.rule').cloneNode(true), matter.querySelector('.section-title').cloneNode(true)]);
    });
  }

  function paged(cols) {
    flow.className = 'flow e-content flow--paged';
    flow.replaceChildren();
    var style = getComputedStyle(flow);
    var em = parseFloat(style.fontSize), lh = parseFloat(style.lineHeight);
    var gap = 1.64 * em, width = flow.clientWidth;
    var colw = (width - gap * (cols - 1)) / cols;
    // Later pages sit under the site menu, with a running head and a folio.
    var menu = document.querySelector('.site-navigation').getBoundingClientRect().bottom + window.scrollY;
    var chrome = menu + 7 * em;
    var full = Math.max(14, Math.min(62, Math.floor((window.innerHeight - chrome) / lh)));
    var top = flow.getBoundingClientRect().top + window.scrollY;
    var first = Math.max(14, Math.min(62, Math.floor((window.innerHeight - top - 4 * em) / lh)));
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
      passed = [];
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
        if (extras.wide) place(body, extras.wide.cloneNode(true), cols - extras.span, extras.span, 0);
        for (c = 0; c < cols; c++) {
          if (extras.quote && c === extras.col) {
            var y = Math.round((lines - extras.deep) * 0.45);
            var q = place(body, extras.quote.cloneNode(true), c, 1, y);
            q.style.height = extras.deep * lh + 'px';
            frame(c, 0, y); frame(c, y + extras.deep, lines);
          } else frame(c, extras.wide && c >= cols - extras.span ? extras.deep : 0, lines);
        }
      }
      frames.forEach(function (f) {
        var node = place(body, el('frame'), f[0], 1, f[1]);
        text = fill(node, text, (f[2] - f[1]) * lh, lh, true);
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
        (number > 1 ? '<div class="running-head" aria-hidden="true"><em></em></div>' : '') +
        '<div class="leaf-body"></div>' +
        '<div class="folio"></div>');
      if (number > 1) leaf.querySelector('.running-head em').textContent = essay.dataset.title;
      flow.appendChild(leaf);

      var lines = number === 1 ? first : full, extras = {};
      if (number === 1 && hero) {
        // Page one has to fit the window under the title. The photograph sits
        // midway down the columns if there is room for text above and below it,
        // and otherwise at their head, at the largest size that fits.
        extras.hero = true;
        var fit = function (least, spare, text) {
          for (var share = 74; share >= least; share -= 2) {
            hero.style.setProperty('--photo', share + '%');
            extras.deep = depth(hero, 2) + spare;
            if (extras.deep + text <= lines) return true;
          }
          return false;
        };
        var midway = fit(54, 2, 16);
        if (!midway && !fit(36, 1, 5)) lines = extras.deep + 5;
        hero.classList.toggle('is-first', !midway);
        extras.above = midway ? Math.floor((lines - extras.deep) / 2) : 0;
      } else if (number % 2 === 0 && unused.length) {
        extras.quote = unused[0];
        extras.col = cols === 2 ? 1 : (number % 4 === 2 ? 1 : 2);
        extras.deep = depth(unused[0].cloneNode(true), 1) + 2;
        if (extras.deep + 8 > lines) extras = {};
      }
      var rest = draw(leaf, queue, lines, extras);
      if (passed.length && !extras.hero) {
        // The text beside a wide figure is on this page, so the figure is too.
        var span = passed[0].classList.contains('is-full') ? cols : 2;
        extras = { wide: passed[0], span: span, deep: depth(passed[0].cloneNode(true), span) + 1 };
        rest = draw(leaf, queue, lines, extras);
      }

      if (!rest.length && !extras.hero) {
        // Closing page: level the columns at the shallowest depth that fits.
        if (extras.quote) {
          extras = {};
          rest = draw(leaf, queue, lines, extras);
        }
        var lo = extras.wide ? extras.deep : 2, hi = lines;
        while (lo < hi) {
          var mid = (lo + hi) >> 1;
          if (draw(leaf, queue, mid, extras).length) lo = mid + 1; else hi = mid;
        }
        rest = draw(leaf, queue, hi, extras);
      } else if (extras.quote) unused.shift();
      // One wide figure to a page: others wait for the next.
      queue = passed.concat(rest).filter(function (b) { return b !== extras.wide; });
    }
  }

  // Notes and references: whole entries in two columns, the heading above.
  function backPages(section) {
    var style = getComputedStyle(flow);
    var em = parseFloat(style.fontSize), lh = parseFloat(style.lineHeight);
    var gap = 2.03 * em, colw = (flow.clientWidth - gap) / 2;
    var queue = [section.querySelector('ul, ol')], opening = true;
    while (queue.length) {
      var leaf = el('leaf ' + section.className,
        '<div class="running-head" aria-hidden="true"><em></em></div><div class="leaf-body"></div><div class="folio"></div>');
      leaf.querySelector('.running-head em').textContent = essay.dataset.title;
      var body = leaf.querySelector('.leaf-body');
      if (opening) {
        body.before(section.querySelector('.rule').cloneNode(true), section.querySelector('.section-title').cloneNode(true));
      }
      opening = false;
      flow.appendChild(leaf);
      var room = window.innerHeight - (body.getBoundingClientRect().top - leaf.getBoundingClientRect().top)
        - (document.querySelector('.site-navigation').getBoundingClientRect().bottom + window.scrollY) - 4 * em;
      var draw = function (lines) {
        var text = queue;
        body.replaceChildren();
        body.style.height = lines * lh + 'px';
        for (var c = 0; c < 2; c++) {
          var frame = el('frame');
          frame.style.cssText = 'top:0;width:' + colw + 'px;left:' + c * (colw + gap) + 'px';
          body.appendChild(frame);
          if (text.length) text = fill(frame, text, lines * lh, lh);
        }
        return text;
      };
      var hi = Math.max(14, Math.floor(room / lh)), rest = draw(hi);
      if (!rest.length) { // level the last two columns
        var lo = 2;
        while (lo < hi) {
          var mid = (lo + hi) >> 1;
          if (draw(mid).length) lo = mid + 1; else hi = mid;
        }
        rest = draw(hi);
      }
      queue = rest;
    }
  }

  // ---- Showing one page at a time ---------------------------------------
  var pages = [], current = 1;
  var back = Array.prototype.slice.call(essay.querySelectorAll('.back-matter'));
  var ending = essay.querySelector('.essay-end');

  function unpage() {
    delete essay.dataset.page;
    pages = [];
    flow.after.apply(flow, back);
    if (ending) essay.querySelector('.folio--static').before(ending);
  }
  function link(n, text, label) {
    var a = document.createElement('a');
    a.href = '#page-' + n;
    a.textContent = text;
    a.setAttribute('aria-label', label);
    return a;
  }
  function paginate(compact) {
    pages = Array.prototype.slice.call(flow.querySelectorAll('.leaf'));
    // Minutes left, without notes and references: from the top of the page, or on
    // phones, where the foot is reached after reading the page, from its end.
    var words = pages.map(function (leaf) {
      if (leaf.classList.contains('back-matter')) return 0;
      return Array.prototype.reduce.call(leaf.querySelectorAll('.frame > *, .part > *'), function (sum, block) {
        return sum + (block.textContent.match(/\S+/g) || []).length;
      }, 0);
    });
    function timeLeft(i) {
      var left = words.slice(i).reduce(function (a, b) { return a + b; }, 0);
      return left ? Math.ceil(left / essay.dataset.wpm) + ' min left' : '';
    }
    pages.forEach(function (leaf, i) {
      var n = i + 1, folio = leaf.querySelector('.folio');
      leaf.tabIndex = -1;
      leaf.setAttribute('role', 'group');
      leaf.setAttribute('aria-label', 'Page ' + n + ' of ' + pages.length);
      folio.innerHTML = '<em></em><nav class="pager" aria-label="Pages of this essay"></nav>';
      folio.firstChild.innerHTML = essay.querySelector('.folio--static').innerHTML;
      var left = timeLeft(compact ? n : i);
      if (left && !compact) folio.firstChild.append('\u00a0\u00a0·\u00a0 ' + left);
      var nav = folio.lastChild;
      if (pages.length === 1) return;
      if (n > 1) nav.appendChild(link(n - 1, 'Previous', 'Previous page'));
      if (compact) { // phones: Previous, 2 of 6 · 5 min left, Next
        if (n === 1) nav.appendChild(document.createElement('span'));
        nav.appendChild(document.createElement('span')).textContent = n + ' of ' + pages.length + (left ? ' · ' + left : '');
        nav.appendChild(n < pages.length ? link(n + 1, 'Next', 'Next page') : document.createElement('span'));
        return;
      }
      pages.forEach(function (_, j) {
        // Long essays list the first, last and neighbouring pages only.
        if (pages.length > 10 && j && j < pages.length - 1 && Math.abs(j - i) > 2) {
          if (Math.abs(j - i) === 3) nav.append('…');
          return;
        }
        var a = link(j + 1, j + 1, 'Page ' + (j + 1));
        if (j === i) a.setAttribute('aria-current', 'page');
        nav.appendChild(a);
      });
      if (n < pages.length) nav.appendChild(link(n + 1, 'Next', 'Next page'));
      // Lets the browser's find-in-page search the pages that are not showing.
      leaf.addEventListener('beforematch', function () { show(n); });
    });
  }
  function show(n) {
    current = Math.max(1, Math.min(pages.length, n));
    essay.dataset.page = current;
    pages.forEach(function (leaf, i) {
      if (i + 1 === current) leaf.removeAttribute('hidden');
      else leaf.setAttribute('hidden', 'until-found');
    });
    document.dispatchEvent(new Event('essay:page'));
  }
  // Turning a page replaces the address, so that Back leaves the essay in one step.
  function turn(n) {
    if (n < 1 || n > pages.length || n === current) return false;
    history.replaceState(null, '', '#page-' + n);
    show(n);
    window.scrollTo(0, 0);
    pages[n - 1].focus({ preventScroll: true });
    return true;
  }
  flow.addEventListener('click', function (event) {
    var a = event.target.closest('.pager a');
    if (!a || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    turn(+a.hash.slice(6));
  });
  document.addEventListener('keydown', function (event) {
    if (pages.length < 2 || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest('input, textarea, select, button, pre, .equation, [contenteditable]')) return;
    var view = document.scrollingElement, step = 0;
    var top = view.scrollTop <= 1, foot = view.scrollTop + window.innerHeight >= view.scrollHeight - 2;
    if (event.key === 'ArrowRight' && !event.shiftKey) step = 1;
    else if (event.key === 'ArrowLeft' && !event.shiftKey) step = -1;
    // These scroll first, and turn the page once there is no more of it to see.
    else if (event.key === 'PageDown' || (event.key === ' ' && !event.shiftKey)) step = foot ? 1 : 0;
    else if (event.key === 'PageUp' || (event.key === ' ' && event.shiftKey)) step = top ? -1 : 0;
    if (step && turn(current + step)) event.preventDefault();
  });
  var touch = null;
  flow.addEventListener('touchstart', function (event) {
    var t = event.touches[0], edge = 24; // the edges belong to the browser's own gestures
    touch = event.touches.length === 1 && t.clientX > edge && t.clientX < window.innerWidth - edge &&
      !event.target.closest('pre, .equation') ? { x: t.clientX, y: t.clientY, time: Date.now() } : null;
  }, { passive: true });
  flow.addEventListener('touchend', function (event) {
    var from = touch, t = event.changedTouches[0];
    touch = null;
    if (!from || event.touches.length || Date.now() - from.time > 600) return;
    var x = t.clientX - from.x, y = t.clientY - from.y;
    if (Math.abs(x) < 60 || Math.abs(x) < 2.5 * Math.abs(y)) return;
    if (window.visualViewport && window.visualViewport.scale > 1.01) return; // zoomed in: a swipe pans
    if (!window.getSelection().isCollapsed) return;
    turn(current + (x < 0 ? 1 : -1));
  }, { passive: true });

  // Follows #page-3, or a link to something inside a page: a footnote, or a paragraph,
  // which is tinted for a moment so that the reader can find it among the columns.
  function follow() {
    var hash = decodeURIComponent(location.hash.slice(1)), match = /^page-(\d+)$/.exec(hash);
    var target = !match && hash && document.getElementById(hash);
    if (pages.length && (match || !hash)) { show(match ? +match[1] : 1); window.scrollTo(0, 0); return; }
    if (!target) return;
    pages.forEach(function (leaf, i) { if (leaf.contains(target)) show(i + 1); });
    if (target.parentElement.matches('.frame, .part') && target.tagName === 'P') {
      flow.querySelectorAll('.is-linked').forEach(function (old) { old.classList.remove('is-linked'); });
      var pieces = Array.prototype.slice.call(flow.querySelectorAll('[data-of="' + CSS.escape(hash) + '"]'));
      [target].concat(pieces).forEach(function (piece) { piece.classList.add('is-linked'); });
      window.scrollTo(0, 0);
      if (target.getBoundingClientRect().top < 0.7 * window.innerHeight) return; // in view already
    }
    target.scrollIntoView();
  }
  window.addEventListener('hashchange', follow);

  var lastWidth, lastHeight, columns;
  function layout() {
    var place = pages.length > 1 ? (current - 1) / (pages.length - 1) : 0;
    unpage();
    var em = parseFloat(getComputedStyle(flow).fontSize);
    var cols = essay.clientWidth / em >= 46 ? 3 : essay.clientWidth / em >= 32 ? 2 : 1;
    lastWidth = window.innerWidth; lastHeight = window.innerHeight; columns = cols;
    if (hero) { hero.removeAttribute('style'); hero.classList.remove('is-placed', 'is-first'); }
    if (cols === 1) parts();
    else {
      paged(cols);
      back.forEach(function (section) { section.remove(); backPages(section); });
    }
    if (ending) {
      var texts = flow.querySelectorAll('.leaf:not(.back-matter)');
      texts[texts.length - 1].querySelector('.folio').before(ending);
    }
    paginate(cols === 1);
    show(1 + Math.round(place * (pages.length - 1)));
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
      // A phone's address bar changes the height while scrolling: not a resize.
      if (window.innerWidth === lastWidth && (columns === 1 || Math.abs(window.innerHeight - lastHeight) < 60)) return;
      layout();
    }, 150);
  });
  window.addEventListener('beforeprint', function () {
    if (hero) { hero.removeAttribute('style'); hero.classList.remove('is-placed', 'is-first'); }
    unpage();
    plain();
  });
  window.addEventListener('afterprint', layout);

  var ready = [
    document.fonts.load('1em "EB Garamond"'), document.fonts.load('italic 1em "EB Garamond"'),
    document.fonts.load('bold 1em "TeX Gyre Schola"')];
  [hero].concat(blocks).forEach(function (b) {
    if (b) b.querySelectorAll('img').forEach(function (img) { ready.push(img.decode()); });
  });
  Promise.race([
    Promise.allSettled(ready),
    new Promise(function (done) { setTimeout(done, 2500); })
  ]).then(function () {
    try { maths(); layout(); }
    catch (error) { console.error(error); unpage(); plain(); }
    root.classList.remove('js');
    if (location.hash) follow();
  });
})();
