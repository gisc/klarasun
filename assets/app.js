(function () {
  'use strict';

  var STORE_KEY = 'klarasun-journey-v1';
  var state = load();

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || { done: {}, journal: {} }; }
    catch (e) { return { done: {}, journal: {} }; }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  // GoatCounter custom events (no-op if blocked)
  function track(path, title) {
    if (window.goatcounter && window.goatcounter.count) {
      window.goatcounter.count({ path: path, title: title || path, event: true });
    }
  }

  var toastEl = document.getElementById('toast');
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3200);
  }

  function setResult(activity, msg) {
    var el = activity.querySelector('.activity-result');
    if (el) el.textContent = msg;
  }

  /* ---------- Sun meter ---------- */
  var TOTAL = 9;
  var meter = document.querySelector('.sun-meter');
  var raysG = meter.querySelector('.rays');
  for (var i = 0; i < TOTAL; i++) {
    var a = (i / TOTAL) * Math.PI * 2 - Math.PI / 2;
    var l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    l.setAttribute('x1', 50 + Math.cos(a) * 30);
    l.setAttribute('y1', 50 + Math.sin(a) * 30);
    l.setAttribute('x2', 50 + Math.cos(a) * 44);
    l.setAttribute('y2', 50 + Math.sin(a) * 44);
    raysG.appendChild(l);
  }
  function renderMeter(pulse) {
    var n = Object.keys(state.done).length;
    document.getElementById('sun-count').textContent = n;
    raysG.querySelectorAll('line').forEach(function (line, idx) { line.classList.toggle('on', idx < n); });
    meter.classList.toggle('lit', n >= TOTAL);
    document.querySelectorAll('[data-complete]').forEach(function (b) {
      var id = b.getAttribute('data-complete');
      var done = !!state.done[id];
      b.classList.toggle('done', done);
      b.textContent = done ? 'Discovered ☀ (tap to undo)' : 'Mark this stop discovered ☀';
      document.getElementById('stop-' + id).classList.toggle('completed', done);
    });
    if (pulse) { meter.classList.remove('pulse'); void meter.offsetWidth; meter.classList.add('pulse'); }
  }

  document.querySelectorAll('[data-complete]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-complete');
      if (state.done[id]) { delete state.done[id]; save(); renderMeter(); return; }
      state.done[id] = Date.now();
      save(); renderMeter(true);
      track('journey/stop-' + id, 'Discovered stop ' + id);
      var n = Object.keys(state.done).length;
      if (n >= TOTAL) {
        toast('The Sun is fully nourished! Now find out how Klara\u2019s story ends…');
        track('journey/complete', 'Completed all 9 stops');
        setTimeout(function () { document.getElementById('read').scrollIntoView(); }, 1400);
      } else {
        toast('A new ray for the Sun. ' + n + ' of ' + TOTAL + ' stops discovered.');
        var next = document.getElementById('stop-' + (+id + 1));
        if (next) setTimeout(function () { next.scrollIntoView(); }, 900);
      }
    });
  });

  /* ---------- Reveal on scroll ---------- */
  var stops = document.querySelectorAll('.stop');
  if ('IntersectionObserver' in window && !location.hash) {
    document.documentElement.classList.add('anim');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    stops.forEach(function (s) { io.observe(s); });
  } else { stops.forEach(function (s) { s.classList.add('visible'); }); }

  /* ---------- Stop 1: read the street ---------- */
  var people = [
    { who: 'A couple hold each other tightly at the crossing. One of them is wiping their eyes.', opts: ['Happy', 'Sad', 'Both'],
      say: 'Klara would notice it is both: a reunion can be full of joy and of all the pain of having been apart.' },
    { who: 'An old man walks slowly, talking softly to the small dog trotting at his side.', opts: ['Content', 'Lonely', 'Both'],
      say: 'Perhaps the dog is his whole world. Klara pays special attention to how people care for each other.' },
    { who: 'A man in a suit hurries past, frowning, then suddenly smiles at a child.', opts: ['Stressed', 'Kind', 'Both'],
      say: 'A face can change in a second. Klara learns that what people show is only part of what they feel.' }
  ];
  var emoWrap = document.querySelector('.emotion-cards');
  var emoAnswered = 0;
  people.forEach(function (p) {
    var card = document.createElement('div');
    card.className = 'emotion-card';
    var txt = document.createElement('p'); txt.textContent = p.who; card.appendChild(txt);
    var row = document.createElement('div'); row.className = 'choice-row';
    p.opts.forEach(function (o) {
      var b = document.createElement('button'); b.className = 'chip'; b.textContent = o;
      b.addEventListener('click', function () {
        row.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
        b.classList.add('active');
        if (!card.dataset.answered) { card.dataset.answered = '1'; emoAnswered++; }
        setResult(emoWrap.parentNode, p.say);
        if (emoAnswered === people.length) track('activity/emotions', 'Read the street');
      });
      row.appendChild(b);
    });
    card.appendChild(row);
    emoWrap.appendChild(card);
  });

  /* ---------- Stop 2: clear the haze ---------- */
  var haze = document.getElementById('haze-range');
  var clouds = document.querySelectorAll('.haze-cloud');
  var hazeAct = haze.closest('.activity');
  var hazeTracked = false;
  haze.addEventListener('input', function () {
    var v = +haze.value;
    clouds.forEach(function (c, idx) {
      c.style.opacity = String(1 - v / 100);
      c.style.transform = 'translateX(' + (idx % 2 ? v * 2 : -v * 2) + 'px)';
    });
    if (v > 95) {
      setResult(hazeAct, 'The Sun is back. To Klara, this is not just weather: it means life and healing can reach people again.');
      if (!hazeTracked) { hazeTracked = true; track('activity/haze', 'Cleared the sky'); }
    } else if (v > 40) setResult(hazeAct, 'The smoke is thinning…');
    else setResult(hazeAct, '');
  });

  /* ---------- Stop 3: would you wait ---------- */
  document.querySelectorAll('[data-choice]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.closest('.activity');
      act.querySelectorAll('[data-choice]').forEach(function (c) { c.classList.remove('active'); });
      b.classList.add('active');
      setResult(act, b.dataset.choice === 'wait'
        ? 'You chose loyalty without any guarantee. Klara\u2019s choice here says a lot about who she is. See what it costs her in the book.'
        : 'A sensible choice. Klara faces this exact test, and the way she handles it is the first hint of how deep her loyalty runs.');
      track('activity/wait-' + b.dataset.choice, 'Would you wait: ' + b.dataset.choice);
    });
  });

  /* ---------- Stop 4: sun across the room ---------- */
  var patch = document.querySelector('.room-patch');
  var rk = document.querySelector('.room-klara');
  var times = {
    morning: { left: '5%', width: '30%', bg: 'rgba(255,230,150,.8)', k: '10%', msg: 'Morning light through the kitchen. Klara likes to be where the Sun can reach her.' },
    noon: { left: '35%', width: '25%', bg: 'rgba(255,215,110,.9)', k: '42%', msg: 'At noon the Sun is strongest. Klara watches how its pattern moves across the floor.' },
    evening: { left: '62%', width: '36%', bg: 'rgba(255,170,120,.75)', k: '75%', msg: 'In the evening the light turns orange and long. Klara wonders where the Sun goes to rest.' }
  };
  document.querySelectorAll('[data-time]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = times[b.dataset.time];
      b.parentNode.querySelectorAll('[data-time]').forEach(function (c) { c.classList.remove('active'); });
      b.classList.add('active');
      patch.style.left = t.left; patch.style.width = t.width; patch.style.background = t.bg;
      rk.style.left = t.k;
      setResult(b.closest('.activity'), t.msg);
    });
  });

  /* ---------- Stop 5: lifted dilemma ---------- */
  var lift = document.getElementById('lift-range');
  var liftAct = lift.closest('.activity');
  var liftTimer;
  lift.addEventListener('input', function () {
    var v = +lift.value;
    var msg;
    if (v < 25) msg = 'You would protect your child from risk, even if it means they may be left behind by a world that rewards the "lifted".';
    else if (v < 50) msg = 'You lean toward caution. Many parents in the book feel the same pull, and the same fear of regret.';
    else if (v < 75) msg = 'You lean toward the advantage. The Mother faces this choice too, and lives with what it means every day.';
    else msg = 'You would take the risk for their future. In Klara\u2019s world, that choice has already been made for Josie. What did it cost?';
    setResult(liftAct, msg);
    clearTimeout(liftTimer);
    liftTimer = setTimeout(function () { track('activity/lifted-' + (v < 50 ? 'cautious' : 'risk'), 'Lifted dilemma'); }, 1500);
  });

  /* ---------- Stop 6: what makes you you ---------- */
  var traitAct = document.querySelector('[data-activity="copy"]');
  var traitMsgs = {
    voice: 'A voice can be imitated, as Klara shows at the waterfall.',
    habits: 'Habits can be learned by careful watching. Klara is very good at that.',
    memories: 'Memories feel private, but even they can be described, recorded, retold.',
    looks: 'Looks can be built. In this world, that is not science fiction.',
    loved: 'This one is harder to copy. Keep hold of this thought until Stop 9.'
  };
  traitAct.querySelectorAll('[data-trait]').forEach(function (b) {
    b.addEventListener('click', function () {
      b.classList.toggle('active');
      var n = traitAct.querySelectorAll('.chip.active').length;
      setResult(traitAct, traitMsgs[b.dataset.trait] + (n === 5 ? ' If all of it were copied… would anyone be able to tell the difference?' : ''));
    });
  });

  /* ---------- Stop 7: boxes ---------- */
  var stage = document.getElementById('boxes-stage');
  var boxAct = stage.closest('.activity');
  var tiles = [];
  for (var r = 0; r < 3; r++) {
    for (var c = 0; c < 4; c++) {
      var t = document.createElement('button');
      t.className = 'tile';
      t.setAttribute('aria-label', 'Box ' + (r * 4 + c + 1));
      t.style.backgroundPosition = (c / 3 * 100) + '% ' + (r / 2 * 100) + '%';
      stage.appendChild(t);
      tiles.push(t);
    }
  }
  var fixedCount = 0;
  var toggleBtn = document.getElementById('boxes-toggle');
  function scramble() {
    stage.classList.add('split');
    fixedCount = 0;
    tiles.forEach(function (t) {
      var rot = (Math.random() * 10 - 5).toFixed(1);
      var sc = (0.85 + Math.random() * 0.35).toFixed(2);
      var dx = (Math.random() * 30 - 15).toFixed(0), dy = (Math.random() * 20 - 10).toFixed(0);
      var hue = (Math.random() * 60 - 30).toFixed(0);
      t.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot + 'deg) scale(' + sc + ')';
      t.style.filter = 'hue-rotate(' + hue + 'deg) saturate(1.3)';
      t.dataset.fixed = '';
    });
    setResult(boxAct, 'Too much at once: the city breaks into boxes. Tap each one to calm it.');
    toggleBtn.textContent = 'Overwhelm me again';
    track('activity/boxes', 'Saw in boxes');
  }
  toggleBtn.addEventListener('click', scramble);
  tiles.forEach(function (t) {
    t.addEventListener('click', function () {
      if (!stage.classList.contains('split') || t.dataset.fixed) return;
      t.dataset.fixed = '1';
      t.style.transform = 'none'; t.style.filter = 'none';
      fixedCount++;
      if (fixedCount === tiles.length) {
        stage.classList.remove('split');
        setResult(boxAct, 'The scene comes back together. Klara often has to work this hard just to understand a room.');
      }
    });
  });

  /* ---------- Stop 8: wish ---------- */
  var wishBtn = document.getElementById('wish-send');
  var sky = document.querySelector('.wish-sky');
  function renderWish() {
    sky.innerHTML = '';
    if (!state.wish) return;
    var note = document.createElement('div');
    note.className = 'wish-note';
    var p1 = document.createElement('p'); p1.style.margin = '0';
    p1.textContent = '☀ You asked for: ' + state.wish.ask;
    var p2 = document.createElement('p'); p2.style.margin = '.3rem 0 0';
    p2.textContent = 'You offered: ' + (state.wish.give || '(nothing yet… Klara would offer something)');
    note.appendChild(p1); note.appendChild(p2);
    sky.appendChild(note);
  }
  wishBtn.addEventListener('click', function () {
    var ask = document.getElementById('wish-ask').value.trim();
    var give = document.getElementById('wish-give').value.trim();
    if (!ask) { toast('Write what you would ask the Sun for first.'); return; }
    state.wish = { ask: ask, give: give };
    save(); renderWish(); renderJournal();
    toast('Sent toward the setting Sun.');
    track('activity/wish', 'Made a request to the Sun');
  });

  /* ---------- Stop 9: heart ---------- */
  var heartMsgs = {
    inside: 'Many characters hope it is deep inside. Others fear it can be found, measured and copied.',
    between: 'An idea worth holding onto. Klara spends the whole novel watching the people who love Josie.',
    nowhere: 'That is exactly what one character in the book believes. Does Klara agree? Only the book can tell you.'
  };
  document.querySelectorAll('[data-heart]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.closest('.activity');
      act.querySelectorAll('[data-heart]').forEach(function (c) { c.classList.remove('active'); });
      b.classList.add('active');
      setResult(act, heartMsgs[b.dataset.heart]);
      track('activity/heart-' + b.dataset.heart, 'Where is the special something: ' + b.dataset.heart);
    });
  });

  /* ---------- Journal ---------- */
  var labels = {};
  document.querySelectorAll('[data-journal]').forEach(function (ta) {
    var id = ta.dataset.journal;
    var lab = document.querySelector('label[for="' + ta.id + '"]');
    labels[id] = lab ? lab.textContent.replace(/^Reflect:\s*/, '') : 'Stop ' + id;
    ta.value = state.journal[id] || '';
    var timer, tracked = false;
    ta.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.journal[id] = ta.value;
        save(); renderJournal();
        if (!tracked && ta.value.trim().length > 10) { tracked = true; track('journal/stop-' + id, 'Wrote a reflection'); }
      }, 400);
    });
  });

  function renderJournal() {
    var list = document.getElementById('journal-list');
    list.innerHTML = '';
    var any = false;
    Object.keys(labels).forEach(function (id) {
      var txt = (state.journal[id] || '').trim();
      if (!txt) return;
      any = true;
      var d = document.createElement('div'); d.className = 'entry';
      var s = document.createElement('strong'); s.textContent = 'Stop ' + id + ' · ' + labels[id];
      var p = document.createElement('div'); p.textContent = txt;
      d.appendChild(s); d.appendChild(p); list.appendChild(d);
    });
    if (state.wish) {
      any = true;
      var d2 = document.createElement('div'); d2.className = 'entry';
      var s2 = document.createElement('strong'); s2.textContent = 'My request to the Sun';
      var p2 = document.createElement('div'); p2.textContent = state.wish.ask + (state.wish.give ? ' / In return: ' + state.wish.give : '');
      d2.appendChild(s2); d2.appendChild(p2); list.appendChild(d2);
    }
    if (!any) list.innerHTML = '<p class="muted">Your reflections will appear here as you write them.</p>';
  }

  document.getElementById('journal-download').addEventListener('click', function () {
    var out = ['My Klara journal', 'A discovery journey inspired by Klara and the Sun by Kazuo Ishiguro', ''];
    Object.keys(labels).forEach(function (id) {
      out.push('Stop ' + id + ': ' + labels[id]);
      out.push((state.journal[id] || '(not written yet)').trim());
      out.push('');
    });
    if (state.wish) { out.push('My request to the Sun: ' + state.wish.ask); out.push('In return: ' + (state.wish.give || '')); out.push(''); }
    out.push('Now read the book: https://www.faber.co.uk/9780571364879-klara-and-the-sun.html');
    var blob = new Blob([out.join('\n')], { type: 'text/plain' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-klara-journal.txt';
    document.body.appendChild(a); a.click(); a.remove();
    track('journal/download', 'Downloaded journal');
  });

  document.getElementById('journal-clear').addEventListener('click', function () {
    var btn = this;
    if (btn.dataset.armed) {
      state = { done: {}, journal: {} };
      save();
      document.querySelectorAll('[data-journal]').forEach(function (ta) { ta.value = ''; });
      renderJournal(); renderWish(); renderMeter();
      btn.textContent = 'Clear everything'; delete btn.dataset.armed;
      toast('Your journey has been reset.');
    } else {
      btn.dataset.armed = '1';
      btn.textContent = 'Tap again to erase';
      setTimeout(function () { btn.textContent = 'Clear everything'; delete btn.dataset.armed; }, 4000);
    }
  });

  renderMeter();
  renderJournal();
  renderWish();
})();
