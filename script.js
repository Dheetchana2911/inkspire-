/* Inkspire – vanilla JS blogging app. Data lives in localStorage (no backend). */
(function () {
  'use strict';

  /* ---------- Constants and storage ---------- */
  var KEY_POSTS = 'inkspire.posts.v1';   // all posts, each with its own comments array
  var KEY_MINE = 'inkspire.mine.v1';     // ids of posts created in this browser (deletable)
  var CATEGORIES = ['Technology', 'Life', 'Learning', 'Creativity', 'Travel'];
  var memory = {};                       // fallback if localStorage is blocked

  function load(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return key in memory ? memory[key] : fallback; }
  }
  function save(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* keep in memory */ }
  }

  /* Sample posts shown the first time the site is opened */
  function samplePosts() {
    return [
      { id: 'sample-1', title: 'Why I started keeping a tiny code diary', author: 'Maya Iyer', category: 'Technology', date: '2026-11-18T09:00:00Z',
        description: 'Five lines a day changed how I debug, plan and remember.',
        content: 'Last spring I began writing five lines at the end of every workday: what I built, what broke, and what I would try next.\n\nWithin a month the notes had paid for themselves. Bugs I had fixed once stopped coming back, because I could search my own words and find the cause.\n\nYou do not need a special app. A plain text file and the habit of writing before you close the laptop is enough.',
        comments: [{ name: 'Daniel', text: 'I tried this for a week and already caught a repeat bug. Thank you!', date: '2026-11-19T10:30:00Z' }] },
      { id: 'sample-2', title: 'The slow morning experiment', author: 'Tom Brennan', category: 'Life', date: '2026-11-25T07:30:00Z',
        description: 'What happened when I stopped touching my phone for the first hour of the day.',
        content: 'For thirty days I left my phone in another room until I had eaten breakfast and walked around the block.\n\nThe first week was restless. By the third, I noticed birdsong, the weather, and my own thoughts arriving in order.\n\nI still check messages, just later. The morning belongs to me again.',
        comments: [] },
      { id: 'sample-3', title: 'Learning to read music at thirty-five', author: 'Priya Nair', category: 'Learning', date: '2026-12-02T18:00:00Z',
        description: 'Adult beginners are slower, but we practise with purpose.',
        content: 'I bought a secondhand keyboard and a beginner book, and promised myself ten minutes a day.\n\nNotes felt like a foreign alphabet at first. Then one evening a simple melody appeared on the page and under my fingers at the same time.\n\nProgress is measured in small surprises. Start badly, keep going, and let the surprises accumulate.',
        comments: [{ name: 'Lena', text: 'Ten minutes a day is such a kind goal. Starting tonight.', date: '2026-12-03T08:15:00Z' }] },
      { id: 'sample-4', title: 'A small guide to finishing creative projects', author: 'Jonas Weber', category: 'Creativity', date: '2026-12-09T12:00:00Z',
        description: 'Shrink the scope, set a date and ship the imperfect version.',
        content: 'Most of my unfinished projects were not too hard. They were too large.\n\nNow I cut every idea down to the smallest version that still feels like itself, and I give it a date. A zine becomes eight pages. A song becomes one verse and a chorus.\n\nFinished and flawed teaches more than perfect and imaginary.',
        comments: [] },
      { id: 'sample-5', title: 'Three days in Lisbon without a plan', author: 'Aisha Khan', category: 'Travel', date: '2026-12-14T15:45:00Z',
        description: 'Tram 28 was crowded, so we walked, and found the best part of the city.',
        content: 'We arrived with a long list and left it in the hotel after the first morning.\n\nWalking uphill with no destination led us to a viewpoint, a bakery with warm custard tarts, and an old man teaching his grandson to play the guitar on a doorstep.\n\nNext trip I will plan the bed and the return ticket, and leave everything else open.',
        comments: [] }
    ];
  }

  var posts = load(KEY_POSTS, null);
  if (!Array.isArray(posts)) { posts = samplePosts(); save(KEY_POSTS, posts); }
  var mine = load(KEY_MINE, []);
  var filters = { query: '', category: 'All' };

  /* ---------- Helpers ---------- */
  function $(id) { return document.getElementById(id); }

  /* Build elements safely (text is never parsed as HTML) */
  function el(tag, props, kids) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') node.textContent = props[k];
      else if (k.indexOf('on') === 0) node.addEventListener(k.slice(2), props[k]);
      else node.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }
  function fmtDate(iso) {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function findPost(id) { return posts.filter(function (p) { return p.id === id; })[0]; }
  function persist() { save(KEY_POSTS, posts); save(KEY_MINE, mine); }

  /* ---------- Home: chips, search, grid ---------- */
  function renderChips() {
    var box = $('chips');
    box.textContent = '';
    ['All'].concat(CATEGORIES).forEach(function (c) {
      box.appendChild(el('button', {
        type: 'button', class: 'chip', text: c, 'aria-pressed': String(filters.category === c),
        onclick: function () { filters.category = c; renderChips(); renderGrid(); }
      }));
    });
  }

  function matches(p) {
    if (filters.category !== 'All' && p.category !== filters.category) return false;
    var q = filters.query.trim().toLowerCase();
    if (!q) return true;
    return [p.title, p.author, p.description, p.content, p.category].join(' ').toLowerCase().indexOf(q) !== -1;
  }

  function renderGrid() {
    var grid = $('post-grid');
    grid.textContent = '';
    var list = posts.filter(matches).sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    list.forEach(function (p) {
      grid.appendChild(el('article', { class: 'card' }, [
        el('span', { class: 'tag', text: p.category }),
        el('h3', {}, [el('a', { href: '#post-' + p.id, text: p.title })]),
        el('p', { text: p.description }),
        el('div', { class: 'meta', text: 'By ' + p.author + ', ' + fmtDate(p.date) + ' (' + plural(p.comments.length, 'comment') + ')' })
      ]));
    });
    $('empty').hidden = list.length > 0;
    $('result-count').textContent = list.length ? plural(list.length, 'story').replace('storys', 'stories') + ' shown' : '';
  }

  $('search').addEventListener('input', function (e) { filters.query = e.target.value; renderGrid(); });
  $('search-form').addEventListener('submit', function (e) { e.preventDefault(); });
  $('clear-filters').addEventListener('click', function () {
    filters = { query: '', category: 'All' };
    $('search').value = '';
    renderChips(); renderGrid();
  });

  /* ---------- Read a post and comments ---------- */
  function renderPost(id) {
    var view = $('view-post');
    var p = findPost(id);
    view.textContent = '';
    if (!p) {
      view.appendChild(el('div', { class: 'narrow empty' }, [
        el('h1', { text: 'Story not found' }),
        el('p', { text: 'It may have been deleted.' }),
        el('a', { class: 'btn', href: '#home', text: 'Back to stories' })
      ]));
      return;
    }
    var body = el('div', { class: 'body' });
    p.content.split(/\n\s*\n/).forEach(function (para) { body.appendChild(el('p', { text: para.trim() })); });

    var article = el('article', { class: 'narrow article' }, [
      el('a', { class: 'back', href: '#home', text: 'Back to stories' }),
      el('span', { class: 'tag', text: p.category }),
      el('h1', { text: p.title, tabindex: '-1', id: 'post-heading' }),
      el('p', { class: 'lead', text: p.description }),
      el('p', { class: 'byline', text: 'By ' + p.author + ', published ' + fmtDate(p.date) }),
      body
    ]);

    /* Only posts written in this browser can be deleted */
    if (mine.indexOf(p.id) !== -1) {
      article.appendChild(el('div', { class: 'owner-bar' }, [
        el('button', { class: 'btn ghost', type: 'button', text: 'Delete this story', onclick: function () { confirmDelete(p.id); } })
      ]));
    }

    /* Comment section */
    var section = el('section', { class: 'comments', 'aria-labelledby': 'comments-title' });
    article.appendChild(section);
    view.appendChild(article);
    renderComments(p, section);
  }

  function renderComments(p, section) {
    section.textContent = '';
    section.appendChild(el('h2', { id: 'comments-title', text: plural(p.comments.length, 'comment') }));
    if (!p.comments.length) section.appendChild(el('p', { class: 'muted', text: 'No comments yet. Share what you think.' }));
    p.comments.forEach(function (c) {
      section.appendChild(el('div', { class: 'comment' }, [
        el('div', {}, [el('strong', { text: c.name }), el('time', { datetime: c.date, text: fmtDate(c.date) })]),
        el('p', { text: c.text })
      ]));
    });

    var nameIn = el('input', { id: 'c-name', type: 'text', maxlength: '50', autocomplete: 'name', 'aria-describedby': 'c-name-err' });
    var textIn = el('textarea', { id: 'c-text', rows: '3', maxlength: '1000', 'aria-describedby': 'c-text-err' });
    var nameErr = el('p', { class: 'error', id: 'c-name-err', role: 'alert' });
    var textErr = el('p', { class: 'error', id: 'c-text-err', role: 'alert' });
    var form = el('form', { novalidate: 'novalidate' }, [
      el('h3', { text: 'Leave a comment' }),
      el('div', { class: 'field' }, [el('label', { for: 'c-name', text: 'Your name' }), nameIn, nameErr]),
      el('div', { class: 'field' }, [el('label', { for: 'c-text', text: 'Comment' }), textIn, textErr]),
      el('button', { class: 'btn', type: 'submit', text: 'Post comment' })
    ]);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = check(nameIn, nameErr, 'Enter your name.') & check(textIn, textErr, 'Write a comment before posting.');
      if (!ok) return;
      p.comments.push({ name: nameIn.value.trim(), text: textIn.value.trim(), date: new Date().toISOString() });
      persist();
      renderComments(p, section);   // updates list and the count heading
      var h = $('comments-title'); h.setAttribute('tabindex', '-1'); h.focus();
    });
    section.appendChild(form);
  }

  /* Validate one field; show message and mark invalid. Returns 1 or 0. */
  function check(input, errEl, message) {
    var valid = input.value.trim().length > 0;
    errEl.textContent = valid ? '' : message;
    input.classList.toggle('invalid', !valid);
    input.setAttribute('aria-invalid', String(!valid));
    return valid ? 1 : 0;
  }

  /* ---------- Delete with confirmation ---------- */
  function confirmDelete(id) {
    var dlg = $('confirm');
    dlg.returnValue = '';
    dlg.addEventListener('close', function onClose() {
      dlg.removeEventListener('close', onClose);
      if (dlg.returnValue !== 'ok') return;
      posts = posts.filter(function (p) { return p.id !== id; });
      mine = mine.filter(function (m) { return m !== id; });
      persist();
      location.hash = '#home';
    });
    dlg.showModal();
  }

  /* ---------- Write a post ---------- */
  var form = $('post-form');
  var cat = $('f-category');
  cat.appendChild(el('option', { value: '', text: 'Choose a category' }));
  CATEGORIES.forEach(function (c) { cat.appendChild(el('option', { value: c, text: c })); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    var ok = check(f.title, $('e-title'), 'Add a title.') &
             check(f.author, $('e-author'), 'Enter your name.') &
             check(f.category, $('e-category'), 'Pick a category.') &
             check(f.description, $('e-desc'), 'Add a short description.') &
             check(f.content, $('e-content'), 'Write your story.');
    if (!ok) { form.querySelector('.invalid').focus(); return; }
    var post = {
      id: 'p' + Date.now().toString(36),
      title: f.title.value.trim(), author: f.author.value.trim(), category: f.category.value,
      description: f.description.value.trim(), content: f.content.value.trim(),
      date: new Date().toISOString(), comments: []
    };
    posts.push(post); mine.push(post.id); persist();
    form.reset();
    filters = { query: '', category: 'All' };
    $('search').value = '';
    location.hash = '#post-' + post.id;
  });

  /* ---------- Simple hash router ---------- */
  function route() {
    var hash = location.hash || '#home';
    var views = { home: $('view-home'), post: $('view-post'), write: $('view-write') };
    var name = 'home', id = null;
    if (hash.indexOf('#post-') === 0) { name = 'post'; id = hash.slice(6); }
    else if (hash === '#write') name = 'write';

    Object.keys(views).forEach(function (k) { views[k].hidden = k !== name; });
    document.title = (name === 'write' ? 'Write a story' : name === 'post' && findPost(id) ? findPost(id).title : 'Inkspire') + ' – Inkspire';

    if (name === 'home') { renderChips(); renderGrid(); }
    if (name === 'post') renderPost(id);
    if (hash === '#about') { $('about').scrollIntoView(); return; }
    window.scrollTo(0, 0);
    var h = name === 'post' ? $('post-heading') : null;
    (h || $('main')).focus({ preventScroll: true });   // announce the new view to keyboard and screen reader users
  }

  $('year').textContent = new Date().getFullYear();
  window.addEventListener('hashchange', route);
  route();
})();
