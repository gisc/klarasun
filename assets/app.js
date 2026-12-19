(function () {
  'use strict';

  var STORE_KEY = 'klarasun-journey-v1';
  var state = load();

  function load() {
    var d;
    try { d = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) {}
    d = d || {};
    d.done = d.done || {};
    d.journal = d.journal || {};
    d.answers = d.answers || {};
    return d;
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

  /* ---------- tiny DOM helper ---------- */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { n.addEventListener(ev, attrs.on[ev]); });
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function body(name) { return document.querySelector('[data-activity="' + name + '"] .act-body'); }
  function realise(container, title, text, question) {
    var box = el('div', { class: 'realise' }, [
      el('p', { class: 'realise-label', text: '✦ Realisation' }),
      el('h5', { text: title }),
      el('p', { text: text }),
      question ? el('p', { class: 'realise-q', text: question }) : null
    ]);
    container.appendChild(box);
    return box;
  }
  function progress(n, total) {
    var w = el('div', { class: 'dots', 'aria-label': 'Step ' + n + ' of ' + total });
    for (var i = 1; i <= total; i++) w.appendChild(el('span', { class: i < n ? 'dot done' : i === n ? 'dot now' : 'dot' }));
    return w;
  }
  function restartBtn(fn) { return el('button', { class: 'link-btn', text: '↺ Try again', on: { click: fn } }); }
  function remember(key, value) { state.answers[key] = value; save(); renderJournal(); }
  function lock(row, btn) {
    row.querySelectorAll('.opt').forEach(function (b) { b.disabled = true; });
    btn.classList.add('picked');
  }

  /* ======================================================
     ACTIVITY 1 — Klara describes, you interpret
     ====================================================== */
  (function () {
    var root = body('emotions');
    var items = [
      { see: 'A woman held a man\u2019s arm very tightly at the crossing. The corners of her eyes were wet, though her mouth was smiling.',
        opts: ['She is angry with him', 'They are meeting again after a long time apart', 'She is in pain and needs help'],
        klara: 'Klara\u2019s reading: she senses joy and pain arriving together, and is fascinated that one face can hold both.',
        cant: 'What Klara cannot know: how long they were apart, or why. She has the image, not the history.' },
      { see: 'Two taxi drivers left their cars in the middle of the street. They stood very close, shouting, their faces red.',
        opts: ['They are furious with each other', 'They are frightened', 'They are joking around'],
        klara: 'Klara\u2019s reading: she is puzzled that people would want to damage each other so badly.',
        cant: 'What Klara cannot know: the long shift, the lost fare, the pride at stake. Anger rarely starts where it shows.' },
      { see: 'A girl walked past with her Artificial Friend. She never looked back at it. The AF walked a few steps behind, carrying her bag.',
        opts: ['The girl is just busy', 'The girl has lost interest in her AF', 'The AF is being polite'],
        klara: 'Klara\u2019s reading: she feels a quiet worry. What happens to an AF when a child stops needing it?',
        cant: 'What Klara cannot know yet: whether that will one day be her own story.' }
    ];
    var i = 0, picks = [];
    function render() {
      root.innerHTML = '';
      if (i >= items.length) return finish();
      var it = items[i];
      root.appendChild(progress(i + 1, items.length));
      root.appendChild(el('blockquote', { class: 'klara-says' }, [el('span', { class: 'who', text: 'Klara sees:' }), ' ' + it.see]));
      root.appendChild(el('p', { class: 'ask', text: 'What do you think is going on?' }));
      var row = el('div', { class: 'opts col' });
      it.opts.forEach(function (o) {
        row.appendChild(el('button', { class: 'opt', text: o, on: { click: function () {
          picks.push(o); lock(row, this);
          root.appendChild(el('div', { class: 'feedback' }, [el('p', { text: it.klara }), el('p', { class: 'muted', text: it.cant })]));
          root.appendChild(el('button', { class: 'btn btn-small', text: i < items.length - 1 ? 'Next observation →' : 'See what this means →', on: { click: function () { i++; render(); } } }));
        } } }));
      });
      root.appendChild(row);
    }
    function finish() {
      realise(root, 'You just did the reader\u2019s job.',
        'The whole novel is narrated by Klara. She reports surfaces with perfect precision but often lacks the human history behind them. Ishiguro leaves that gap for you to fill: as you read, you will understand some things before she does, and she will notice things you missed.',
        'Look back at your three answers. Where did you assume a story that Klara could not see?');
      root.appendChild(restartBtn(function () { i = 0; picks = []; render(); }));
      remember('Stop 1 · my readings', picks.join(' / '));
      track('activity/interpret', 'Finished Klara describes, you interpret');
    }
    render();
  })();

  /* ======================================================
     ACTIVITY 2 — Weigh the evidence
     ====================================================== */
  (function () {
    var root = body('haze');
    var ev = [
      { fact: 'When the Sun slips behind the tall buildings, Klara feels herself grow weaker. When it returns, so does her strength.',
        alt: 'This one is simply true for Klara: she is solar powered. Real evidence, but only about herself.' },
      { fact: 'A beggar man and his dog lay so still in a doorway that Klara believed they had died. Next morning, as the Sun poured onto them, they stood up again.',
        alt: 'Another explanation: they were deeply asleep after a cold night. Klara saw one event and one possible cause.' },
      { fact: 'A road machine began pouring out smoke. The Sun was hidden, and the people passing the window seemed sharper and unhappier.',
        alt: 'Another explanation: grey, noisy days make anyone irritable. The pattern fits, but so do others.' }
    ];
    var scale = [['Not at all', 0], ['A little', 1], ['Convinced', 2]];
    var i = 0, score = 0;
    function render() {
      root.innerHTML = '';
      if (i >= ev.length) return finish();
      root.appendChild(progress(i + 1, ev.length));
      root.appendChild(el('blockquote', { class: 'klara-says' }, [el('span', { class: 'who', text: 'Evidence ' + (i + 1) + ':' }), ' ' + ev[i].fact]));
      root.appendChild(el('p', { class: 'ask', text: 'Does this convince you that the Sun gives life and healing to people?' }));
      var row = el('div', { class: 'opts' });
      scale.forEach(function (sc) {
        row.appendChild(el('button', { class: 'opt', text: sc[0], on: { click: function () {
          score += sc[1]; lock(row, this);
          root.appendChild(el('div', { class: 'feedback' }, [el('p', { text: ev[i].alt }), el('p', { class: 'muted', text: 'Klara\u2019s verdict: convinced.' })]));
          root.appendChild(el('button', { class: 'btn btn-small', text: i < ev.length - 1 ? 'Next evidence →' : 'Compare with Klara →', on: { click: function () { i++; render(); } } }));
        } } }));
      });
      root.appendChild(row);
    }
    function finish() {
      var pct = Math.round(score / 6 * 100);
      root.appendChild(el('div', { class: 'meters' }, [
        el('p', { class: 'ask', text: 'How convinced each of you ended up:' }),
        el('div', { class: 'meter-row' }, [el('span', { text: 'You' }), el('div', { class: 'bar' }, [el('i', { style: 'width:' + Math.max(pct, 3) + '%' })]), el('b', { text: pct + '%' })]),
        el('div', { class: 'meter-row' }, [el('span', { text: 'Klara' }), el('div', { class: 'bar' }, [el('i', { class: 'klara', style: 'width:100%' })]), el('b', { text: '100%' })])
      ]));
      realise(root, 'Belief from a handful of moments.',
        'Klara is not foolish. She reasons the way people always have: a few striking events, one cause that explains them all. It is how myths were born, and also how machines learn patterns from limited data. In the novel, this small belief grows into something close to a religion, and it drives the most important choices she makes.',
        'What do you believe that rests on just a few powerful experiences?');
      root.appendChild(restartBtn(function () { i = 0; score = 0; render(); }));
      remember('Stop 2 · my conviction vs Klara', pct + '% vs 100%');
      track('activity/evidence', 'Finished weigh the evidence');
    }
    render();
  })();

  /* ======================================================
     ACTIVITY 3 — The loyalty test
     ====================================================== */
  (function () {
    var root = body('choice');
    var rounds = [
      { sit: 'Days pass. The girl who promised to come back has not returned. Other AFs say children always promise that.',
        a: ['Keep watching the street for her', 1, 'You keep faith, with nothing to go on but a promise.'],
        b: ['Accept that she isn\u2019t coming', 0, 'Sensible. Most AFs would do the same.'] },
      { sit: 'Your time in the window ends. The Manager moves you to the back of the store, where you can barely see the Sun or the street.',
        a: ['Wait patiently at the back', 1, 'Loyalty now costs you the Sun itself, your source of strength.'],
        b: ['Ask to be put somewhere customers will notice you', 0, 'You put your own chances first. Fair, but the girl may pass by unseen.'] },
      { sit: 'A kind mother and her daughter stop in front of you. The daughter wants you. This could be your home, today.',
        a: ['Hold back, so they choose someone else', 1, 'You turn down a real child for an uncertain one, and disappoint the Manager.'],
        b: ['Show your best self and go with them', 0, 'You do exactly what an AF is made for: befriend the child in front of you.'] }
    ];
    var i = 0, loyal = 0;
    function render() {
      root.innerHTML = '';
      if (i >= rounds.length) return finish();
      var rd = rounds[i];
      root.appendChild(progress(i + 1, rounds.length));
      root.appendChild(el('p', { class: 'situation', text: rd.sit }));
      var row = el('div', { class: 'opts col' });
      [rd.a, rd.b].forEach(function (o) {
        row.appendChild(el('button', { class: 'opt', text: o[0], on: { click: function () {
          loyal += o[1]; lock(row, this);
          root.appendChild(el('div', { class: 'feedback' }, [el('p', { text: 'The cost: ' + o[2] })]));
          root.appendChild(el('button', { class: 'btn btn-small', text: i < rounds.length - 1 ? 'Next moment →' : 'See your result →', on: { click: function () { i++; render(); } } }));
        } } }));
      });
      root.appendChild(row);
    }
    function finish() {
      var label = loyal === 3 ? 'You waited every time, as Klara does.' : loyal === 0 ? 'You chose your own path every time.' : 'You waited ' + loyal + ' of 3 times.';
      realise(root, label,
        'An AF is designed to befriend whichever child takes it home. By turning away a willing child to wait for one particular girl, Klara shows a preference nobody programmed. Is that the beginning of love, or just very good design? The novel never lets you settle the question easily.',
        'Is loyalty that costs nothing really loyalty? What did it cost you?');
      root.appendChild(restartBtn(function () { i = 0; loyal = 0; render(); }));
      remember('Stop 3 · times I waited', loyal + ' of 3');
      track('activity/loyalty-' + loyal, 'Loyalty test: ' + loyal + '/3');
    }
    render();
  })();

  /* ======================================================
     ACTIVITY 4 — Who is lonely here?
     ====================================================== */
  (function () {
    var root = body('sunpatch');
    var people = [
      { who: 'Josie', key: 'j', why: 'Josie is often too unwell for ordinary life. She studies alone with tutors on a screen and meets children her age only at arranged gatherings.' },
      { who: 'The Mother', key: 'm', why: 'The Mother works long hours, lives apart from Josie\u2019s father, and carries a fear about her daughter she will not say out loud.' },
      { who: 'Rick', key: 'r', why: 'Rick is bright and kind but was not \u201clifted\u201d. The future his friends are promised is closed to him, and he knows it.' },
      { who: 'Klara', key: 'k', why: 'Klara exists to be needed. She has no one to ask about her own doubts, and knows she may one day be put aside.' }
    ];
    var clues = [
      { k: 'm', t: 'Hides a fear behind a brisk, busy manner' },
      { k: 'k', t: 'Was made to be needed, and has no one of her own' },
      { k: 'j', t: 'Learns on a screen and rarely meets people her age' },
      { k: 'r', t: 'Shut out of a future his best friend will have' }
    ];
    var selects;
    function render() {
      root.innerHTML = '';
      selects = {};
      var grid = el('div', { class: 'match' });
      people.forEach(function (p) {
        var sel = el('select', { 'aria-label': 'Loneliness of ' + p.who });
        sel.appendChild(el('option', { value: '', text: 'Choose…' }));
        clues.forEach(function (c) { sel.appendChild(el('option', { value: c.k, text: c.t })); });
        selects[p.key] = sel;
        grid.appendChild(el('label', { class: 'match-row' }, [el('strong', { text: p.who }), sel]));
      });
      root.appendChild(grid);
      root.appendChild(el('button', { class: 'btn btn-small', text: 'Check my matches', on: { click: check } }));
    }
    function check() {
      var missing = people.some(function (p) { return !selects[p.key].value; });
      if (missing) { toast('Choose a match for all four people first.'); return; }
      var right = 0;
      root.querySelectorAll('.feedback,.realise,.link-btn').forEach(function (f) { f.remove(); });
      var fb = el('div', { class: 'feedback' });
      people.forEach(function (p) {
        var ok = selects[p.key].value === p.key;
        if (ok) right++;
        selects[p.key].parentNode.classList.toggle('ok', ok);
        selects[p.key].parentNode.classList.toggle('no', !ok);
        fb.appendChild(el('p', {}, [el('strong', { text: (ok ? '✓ ' : '✗ ') + p.who + ': ' }), p.why]));
      });
      root.appendChild(fb);
      realise(root, 'Everyone in this house is lonely, including the machine.',
        'Klara was bought as a cure for a child\u2019s loneliness. But loneliness is everywhere here: in the Mother, in the boy next door, in Klara herself. The novel quietly asks whether a companion you can buy fixes loneliness, or simply shows how much of it there is.',
        'Who in your life might be lonely in a way that does not show?');
      root.appendChild(restartBtn(render));
      remember('Stop 4 · loneliness matches', right + ' of 4');
      track('activity/lonely', 'Who is lonely: ' + right + '/4');
    }
    render();
  })();

  /* ======================================================
     ACTIVITY 5 — The parent's dilemma
     ====================================================== */
  (function () {
    var root = body('lifted');
    var step = 0, first = '', second = '';
    function render() {
      root.innerHTML = '';
      root.appendChild(progress(step + 1, 3));
      if (step === 0) {
        root.appendChild(el('div', { class: 'facts' }, [
          el('div', { class: 'fact' }, [el('strong', { text: 'If you lift your child' }), el('p', { text: 'They join the children who get into the best colleges and jobs, surrounded by peers who were also lifted.' })]),
          el('div', { class: 'fact warn' }, [el('strong', { text: 'But' }), el('p', { text: 'The procedure carries a serious health risk. Some lifted children become very ill.' })]),
          el('div', { class: 'fact' }, [el('strong', { text: 'If you don\u2019t' }), el('p', { text: 'Your child avoids the risk, but many doors close. Unlifted children are treated as second-tier.' })])
        ]));
        root.appendChild(el('p', { class: 'ask', text: 'You must decide for your baby now. What do you choose?' }));
        var row = el('div', { class: 'opts' });
        [['Lift my child', 'lift'], ['Don\u2019t lift my child', 'not lift']].forEach(function (o) {
          row.appendChild(el('button', { class: 'opt', text: o[0], on: { click: function () { first = o[1]; step = 1; render(); } } }));
        });
        root.appendChild(row);
      } else if (step === 1) {
        var txt = first === 'lift'
          ? 'Years later your child is bright, admired, and often unwell. Every cough frightens you. If the worst happens, it will have been your decision. This is the life of Josie\u2019s mother.'
          : 'Years later your child is healthy, clever and kind, and keeps being turned away. One day they ask why you didn\u2019t give them a chance. This is the life of Rick\u2019s mother.';
        root.appendChild(el('div', { class: 'feedback big' }, [el('p', { text: txt })]));
        root.appendChild(el('p', { class: 'ask', text: 'Now you can change the rules for everyone. What would you do?' }));
        var row2 = el('div', { class: 'opts col' });
        [['Ban lifting completely', 'ban'], ['Make lifting free and safe for all', 'all'], ['Leave it as each family\u2019s choice', 'choice']].forEach(function (o) {
          row2.appendChild(el('button', { class: 'opt', text: o[0], on: { click: function () { second = o[1]; step = 2; render(); } } }));
        });
        root.appendChild(row2);
      } else {
        var out = {
          ban: 'No child is put at risk. But the wealthy may find ways around it, and children who were already lifted are left in limbo.',
          all: 'If it were truly safe and free, the advantage would vanish, and with it the reason many parents chose it. The race would simply move somewhere else.',
          choice: 'This is the world of the novel: freedom of choice, inside a system that punishes one of the choices.'
        }[second];
        root.appendChild(el('div', { class: 'feedback' }, [el('p', { text: out })]));
        realise(root, 'The dilemma is personal. The cause is not.',
          'Josie\u2019s mother and Rick\u2019s mother made opposite choices and both live with regret. Ishiguro shows that when a society turns childhood into a competition, there is no safe choice left for parents, only different kinds of fear.',
          'What technologies or pressures today put parents in a similar bind?');
        root.appendChild(restartBtn(function () { step = 0; render(); }));
        remember('Stop 5 · my choices', first + '; then ' + { ban: 'ban it', all: 'make it free for all', choice: 'leave it as a choice' }[second]);
        track('activity/lifted-' + first.replace(' ', '') + '-' + second, 'Parent dilemma');
      }
    }
    render();
  })();

  /* ======================================================
     ACTIVITY 6 — The copy test
     ====================================================== */
  (function () {
    var root = body('copy');
    var traits = [
      'The way she walks and holds her arms',
      'Her tone of voice and favourite phrases',
      'How she reacts when she is tired or teased',
      'Her memories of being a small child',
      'What she secretly hopes for',
      'The way she loves her mother'
    ];
    var ans;
    function render() {
      root.innerHTML = '';
      ans = {};
      var list = el('div', { class: 'sort' });
      traits.forEach(function (t, idx) {
        var btns = el('div', { class: 'seg' });
        [['Learnable', 'y'], ['Not learnable', 'n']].forEach(function (o) {
          btns.appendChild(el('button', { class: 'chip', text: o[0], on: { click: function () {
            ans[idx] = o[1];
            btns.querySelectorAll('.chip').forEach(function (b) { b.classList.remove('active'); });
            this.classList.add('active');
            if (Object.keys(ans).length === traits.length) reveal();
          } } }));
        });
        list.appendChild(el('div', { class: 'sort-row' }, [el('span', { text: t }), btns]));
      });
      root.appendChild(list);
    }
    function reveal() {
      root.querySelectorAll('.feedback,.realise,.link-btn').forEach(function (n) { n.remove(); });
      var learn = 0, kept = [];
      Object.keys(ans).forEach(function (k) { if (ans[k] === 'y') learn++; else kept.push(traits[k].toLowerCase()); });
      root.appendChild(el('div', { class: 'feedback' }, [
        el('p', { text: 'You said Klara could learn ' + learn + ' of 6.' }),
        el('p', { text: 'Klara\u2019s observation is extraordinary. The first three she certainly can: she imitates Josie convincingly at the waterfall. Memories and hopes can be told, written down, watched for. Even love leaves traces in behaviour.' })
      ]));
      realise(root, kept.length ? 'What you kept back: ' + kept.join('; ') + '.' : 'You said everything can be learned.',
        'If a careful enough observer can learn almost everything about a person, what is left that makes them irreplaceable? The Mother\u2019s request at the waterfall is the first sign that someone in the story is asking this for real, and not as a game.',
        'Hold on to your answer. You will test it again at Stop 9.');
      root.appendChild(restartBtn(render));
      remember('Stop 6 · learnable traits', learn + ' of 6');
      track('activity/copy-' + learn, 'Copy test: ' + learn + '/6 learnable');
    }
    render();
  })();

  /* ======================================================
     ACTIVITY 7 — Klara's split vision
     ====================================================== */
  (function () {
    var root = body('boxes');
    var obs = [
      'The Mother\u2019s eyes: fixed on Josie, very still.',
      'The Mother\u2019s mouth: smiling brightly.',
      'Josie: excited, talking fast about the city.',
      'The Father: arms folded, watching the Mother.',
      'The Mother\u2019s hand: gripping her bag hard.',
      'A wall clock: the adults keep glancing at it.'
    ];
    var opened;
    function render() {
      root.innerHTML = '';
      opened = 0;
      var grid = el('div', { class: 'vision' });
      obs.forEach(function (o, idx) {
        var c = idx % 3, rr = Math.floor(idx / 3);
        var tile = el('button', { class: 'vtile', 'aria-label': 'Open box ' + (idx + 1) });
        tile.style.backgroundPosition = (c * 50) + '% ' + (rr * 100) + '%';
        tile.style.setProperty('--rot', ((idx % 2 ? 1 : -1) * (1 + idx % 3)) + 'deg');
        tile.appendChild(el('span', { class: 'vnum', text: String(idx + 1) }));
        tile.addEventListener('click', function () {
          if (tile.classList.contains('open')) return;
          tile.classList.add('open');
          tile.textContent = '';
          tile.appendChild(el('span', { class: 'vtext', text: o }));
          opened++;
          if (opened === obs.length) ask();
        });
        grid.appendChild(tile);
      });
      root.appendChild(grid);
      root.appendChild(el('p', { class: 'muted small', text: 'Tap all six boxes.' }));
    }
    function ask() {
      root.appendChild(el('p', { class: 'ask', text: 'Put the boxes together. What is really happening at this table?' }));
      var row = el('div', { class: 'opts col' });
      [
        ['Everyone is simply enjoying a day in the city', 'Look again at boxes 1, 2 and 5. A bright smile, frozen eyes and a tight grip do not belong to someone relaxed.'],
        ['The adults share a worry that Josie doesn\u2019t know about', 'Yes. Josie is the only one at the table who is simply happy. The adults are performing, and watching each other perform.'],
        ['Josie is angry with her parents', 'Box 3 says the opposite: Josie is the most carefree person here. The tension belongs to the adults.']
      ].forEach(function (o) {
        row.appendChild(el('button', { class: 'opt', text: o[0], on: { click: function () {
          lock(row, this);
          root.appendChild(el('div', { class: 'feedback' }, [el('p', { text: o[1] })]));
          realise(root, 'One face, two messages.',
            'Klara\u2019s vision breaks into boxes when a scene is too much for her, and in those moments she can see one face showing different feelings in different boxes. It is Ishiguro\u2019s way of drawing something we all do: saying one thing with our mouth and another with our eyes. In the city chapters, keep asking who is hiding what, and from whom.',
            'When did your face last say something different from your words?');
          root.appendChild(restartBtn(render));
          remember('Stop 7 · what I saw in the boxes', o[0]);
          track('activity/vision', 'Split vision answered');
        } } }));
      });
      root.appendChild(row);
    }
    render();
  })();

  /* ======================================================
     ACTIVITY 8 — Bargain with the Sun
     ====================================================== */
  (function () {
    var root = body('wish');
    function render() {
      root.innerHTML = '';
      var ask = el('input', { type: 'text', maxlength: '120', placeholder: 'I would ask the Sun for…', 'aria-label': 'What you would ask for' });
      var give = el('input', { type: 'text', maxlength: '120', placeholder: 'In return, I would…', 'aria-label': 'What you would offer' });
      if (state.wish) { ask.value = state.wish.ask; give.value = state.wish.give || ''; }
      root.appendChild(el('div', { class: 'wish-form' }, [ask, give,
        el('button', { class: 'btn btn-small', text: 'Offer it to the Sun', on: { click: function () {
          if (!ask.value.trim()) { toast('Write what you would ask for first.'); return; }
          if (!give.value.trim()) { toast('Klara always offers something back. What would you give?'); return; }
          state.wish = { ask: ask.value.trim(), give: give.value.trim() }; save(); renderJournal();
          step2();
        } } })
      ]));
    }
    function step2() {
      root.innerHTML = '';
      root.appendChild(el('div', { class: 'wish-note' }, [
        el('p', { text: '☀ You asked for: ' + state.wish.ask }),
        el('p', { text: 'You offered: ' + state.wish.give })
      ]));
      root.appendChild(el('p', { class: 'ask', text: 'Look at what you offered. What kind of offer is it?' }));
      var row = el('div', { class: 'opts col' });
      [
        ['A sacrifice: something I value, given up', 'sacrifice', 'This is closest to Klara. What she offers will cost her something real, and she commits to it without hesitation.'],
        ['A promise to change how I act', 'promise', 'A promise binds your future self. Klara treats her promises as sacred, even when no one is watching.'],
        ['A trade: I do this, you do that', 'trade', 'A fair exchange. Klara\u2019s bargain begins like a trade, but becomes something closer to devotion.']
      ].forEach(function (o) {
        row.appendChild(el('button', { class: 'opt', text: o[0], on: { click: function () {
          lock(row, this);
          root.appendChild(el('div', { class: 'feedback' }, [el('p', { text: o[2] })]));
          realise(root, 'Hope that asks something of you.',
            'No one has taught Klara religion. Yet alone in a field at sunset, she invents the oldest human gestures: a sacred place, a plea, an offering, a vow. Her faith rests on a misunderstanding of the world, and it is also one of the most selfless acts in the book.',
            'Is hope still worth something if it is built on a mistake?');
          root.appendChild(restartBtn(render));
          remember('Stop 8 · kind of offer', o[1]);
          track('activity/bargain-' + o[1], 'Bargain with the Sun: ' + o[1]);
        } } }));
      });
      root.appendChild(row);
    }
    render();
  })();

  /* ======================================================
     ACTIVITY 9 — Where does a person end?
     ====================================================== */
  (function () {
    var root = body('heart');
    var steps = [
      'It has learned Josie\u2019s face and voice exactly.',
      'It also moves, laughs and teases exactly as she does.',
      'It also knows every memory Josie ever shared with anyone.',
      'It also holds her opinions, fears and hopes, and acts on them as she would.'
    ];
    var i = 0, line = 0;
    function render() {
      root.innerHTML = '';
      if (i >= steps.length) return finish();
      root.appendChild(progress(i + 1, steps.length));
      var stack = el('ul', { class: 'stack' });
      for (var k = 0; k <= i; k++) stack.appendChild(el('li', { class: k === i ? 'new' : '', text: steps[k] }));
      root.appendChild(stack);
      root.appendChild(el('p', { class: 'ask', text: 'For the people who love her, is this now Josie?' }));
      var row = el('div', { class: 'opts' });
      row.appendChild(el('button', { class: 'opt', text: 'Yes, it is her', on: { click: function () { line = i + 1; i = steps.length; render(); } } }));
      row.appendChild(el('button', { class: 'opt', text: 'Not yet', on: { click: function () { i++; render(); } } }));
      root.appendChild(row);
    }
    function finish() {
      var msg = line ? 'You drew the line at step ' + line + '. For you, enough of the right details add up to a person.'
                     : 'You never said yes. For you, something remains that no amount of copying can reach.';
      root.appendChild(el('div', { class: 'feedback big' }, [el('p', { text: msg })]));
      root.appendChild(el('p', { class: 'ask', text: 'Now make a prediction. Near the end, Klara gives her own answer. What will she conclude?' }));
      var row = el('div', { class: 'opts col' });
      [
        ['Nothing special exists: a person can be fully continued', 'continued'],
        ['Something special exists, deep inside the person', 'inside'],
        ['Something special exists, but not where people look for it', 'elsewhere']
      ].forEach(function (o) {
        row.appendChild(el('button', { class: 'opt', text: o[0], on: { click: function () {
          lock(row, this);
          remember('Stop 9 · where I drew the line', line ? 'step ' + line : 'never');
          remember('Stop 9 · my prediction for Klara', o[0]);
          realise(root, 'Your prediction is saved in your journal.',
            'This is the question the whole novel builds toward. Some characters believe there is nothing in a person that a good enough machine cannot continue. Klara, who has watched Josie more closely than anyone alive, reaches her own answer, in one of the most moving passages Ishiguro has written.',
            'Read the book, then come back and check your prediction.');
          root.appendChild(el('a', { class: 'btn btn-primary btn-small', href: '#read', text: 'Find out in the book →', 'data-goatcounter-click': 'heart-to-read' }));
          root.appendChild(restartBtn(function () { i = 0; line = 0; render(); }));
          track('activity/predict-' + o[1], 'Prediction: ' + o[1]);
        } } }));
      });
      root.appendChild(row);
    }
    render();
  })();

  /* ---------- Sun meter ---------- */
  var TOTAL = 9;
  var meter = document.querySelector('.sun-meter');
  var raysG = meter.querySelector('.rays');
  for (var r = 0; r < TOTAL; r++) {
    var a = (r / TOTAL) * Math.PI * 2 - Math.PI / 2;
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
    }, { threshold: 0.05 });
    stops.forEach(function (s) { io.observe(s); });
  }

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

  function entries() {
    var out = [];
    Object.keys(labels).forEach(function (id) {
      var txt = (state.journal[id] || '').trim();
      if (txt) out.push(['Stop ' + id + ' · ' + labels[id], txt]);
    });
    Object.keys(state.answers).sort().forEach(function (k) { out.push([k, state.answers[k]]); });
    if (state.wish) out.push(['My bargain with the Sun', state.wish.ask + ' / In return: ' + (state.wish.give || '')]);
    return out;
  }

  function renderJournal() {
    var list = document.getElementById('journal-list');
    if (!list) return;
    list.innerHTML = '';
    var e = entries();
    if (!e.length) { list.appendChild(el('p', { class: 'muted', text: 'Your reflections and activity answers will appear here.' })); return; }
    e.forEach(function (pair) {
      list.appendChild(el('div', { class: 'entry' }, [el('strong', { text: pair[0] }), el('div', { text: pair[1] })]));
    });
  }

  document.getElementById('journal-download').addEventListener('click', function () {
    var out = ['My Klara journal', 'A discovery journey inspired by Klara and the Sun by Kazuo Ishiguro', ''];
    entries().forEach(function (pair) { out.push(pair[0]); out.push(pair[1]); out.push(''); });
    out.push('Now read the book: https://www.faber.co.uk/9780571364879-klara-and-the-sun.html');
    var blob = new Blob([out.join('\n')], { type: 'text/plain' });
    var link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'my-klara-journal.txt';
    document.body.appendChild(link); link.click(); link.remove();
    track('journal/download', 'Downloaded journal');
  });

  document.getElementById('journal-clear').addEventListener('click', function () {
    var btn = this;
    if (btn.dataset.armed) {
      state = { done: {}, journal: {}, answers: {} };
      save();
      document.querySelectorAll('[data-journal]').forEach(function (ta) { ta.value = ''; });
      renderJournal(); renderMeter();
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
})();
