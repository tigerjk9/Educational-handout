/* 랜딩 사이트 전체 검색 — 의존성·빌드·외부 서비스 없음.
   첫 포커스 때 DOCS의 모든 문서를 같은 사이트에서 fetch → DOMParser로 파싱해 색인 구축(항상 최신).
   색인 단위: 문서 머리말, h2[id](섹션), h3(항목), .scenario-card[id](시나리오·문항)마다 제목과 본문 글을 함께 담는다.
   결과에는 제목과 일치 부분 둘레의 짧은 발췌를 보여 주고, 고르면 해당 문서의 위치로 이동한다(+ ?q= 로 그 페이지 검색 자동 적용).
   접근성: 입력창은 combobox, 결과는 listbox/option(aria-activedescendant). ↑↓ 이동, Enter 열기, Esc 닫기(한 번 더 누르면 지우기), Tab으로 벗어나면 닫힘.

   ★ 새 문서를 추가할 때 수정할 곳은 아래 DOCS 배열 하나뿐 — path·title을 넣는다.
     path 는 docs/ 기준 상대경로, title 은 검색 결과에 표시될 문서명. */
(function () {
  'use strict';
  var DOCS = [
    { path: 'overview/AX_Overview_Chapter.html',       title: '1장 AX 개관과 공교육의 특수성' },
    { path: 'policy/Policy_Trends_Chapter.html',        title: '2장 국내외 정책·동향' },
    { path: 'framework/Strategy_Framework_Chapter.html', title: '3장 6대 영역 전략 프레임워크' },
    { path: 'practice/Practice_Manual.html',            title: '4장 현장 적용 매뉴얼' },
    { path: 'practice/Practice_Examples.html',          title: '4장 현장 적용 실습 예시' },
    { path: 'ethics/Ethics_Safety_Chapter.html',        title: '5장 윤리·안전·개인정보' },
    { path: 'agents/Agentic_AI_Chapter.html',           title: '6장 생성형을 넘어 에이전트로' },
    { path: 'quiz/Assessment_Quiz.html',                title: '7장 점검 문항 / Q&A' }
  ];
  var SUGGEST = ['개인정보', '루브릭', '로드맵', '환각', '프롬프트'];
  var MAX = 20;
  function ready(fn){ if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  function strip(s){ return (s || '').replace(/\s+/g, ' ').trim(); }
  function escHtml(s){ return s.replace(/[&<>"]/g, function (c){ return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]; }); }
  function escRe(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  // 찾은 낱말을 <mark>로 감싼 HTML (원문은 escape)
  function markHtml(text, terms){
    if (!terms.length) return escHtml(text);
    var re = new RegExp(terms.map(escRe).join('|'), 'gi'), out = '', last = 0, m;
    while ((m = re.exec(text))){
      if (!m[0]) { re.lastIndex++; continue; }
      out += escHtml(text.slice(last, m.index)) + '<mark>' + escHtml(m[0]) + '</mark>';
      last = m.index + m[0].length;
    }
    return out + escHtml(text.slice(last));
  }
  // 본문에서 첫 일치 부분 둘레를 짧게 잘라 낸다
  function snippet(text, terms){
    var low = text.toLowerCase(), at = -1, len = 0;
    for (var i = 0; i < terms.length; i++){
      var k = low.indexOf(terms[i]);
      if (k >= 0 && (at < 0 || k < at)) { at = k; len = terms[i].length; }
    }
    if (at < 0) return '';
    var start = Math.max(0, at - 28), end = Math.min(text.length, at + len + 52);
    if (start > 0) { var sp = text.lastIndexOf(' ', start + 8); if (sp > start - 10 && sp < at) start = sp + 1; }
    return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
  }

  ready(function () {
    var firstGroup = document.querySelector('.group');
    if (!firstGroup) return;

    var style = document.createElement('style');
    style.textContent = [
      '.ss-wrap{margin:0 0 40px;position:relative;}',
      '.ss-wrap input{width:100%;padding:13px 16px;font-size:15px;border:1px solid #d0d7de;border-radius:10px;background:#fff;color:#1f2328;outline:none;}',
      '.ss-wrap input:focus{border-color:#b45309;box-shadow:0 0 0 3px rgba(180,83,9,.12);}',
      '.ss-results{position:absolute;left:0;right:0;top:calc(100% + 6px);background:#fff;border:1px solid #d0d7de;border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.12);max-height:62vh;overflow-y:auto;z-index:30;display:none;}',
      '.ss-results.show{display:block;}',
      '.ss-list{list-style:none;margin:0;padding:0;}',
      '.ss-item{display:block;padding:10px 16px;border-bottom:1px solid #eef1f4;color:#1f2328;cursor:pointer;}',
      '.ss-item:last-child{border-bottom:none;}',
      '.ss-item:hover,.ss-item.ss-active{background:#fff8f0;}',
      '.ss-item.ss-active{box-shadow:inset 3px 0 0 #b45309;}',
      '.ss-item .ss-h{font-size:14px;font-weight:600;color:#92400e;line-height:1.45;}',
      '.ss-item .ss-p{font-size:12px;color:#636c76;margin-top:2px;}',
      '.ss-item .ss-s{font-size:12.5px;color:#424a53;margin-top:3px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}',
      '.ss-results mark{background:#fff3a3;color:inherit;border-radius:2px;padding:0 1px;}',
      '.ss-msg{padding:14px 16px;color:#636c76;font-size:13px;line-height:1.6;}',
      '.ss-msg:empty{display:none;}',
      '.ss-msg strong{color:#1f2328;}',
      '.ss-sugg{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}',
      '.ss-sugg button{font:inherit;font-size:12.5px;padding:4px 12px;min-height:32px;border:1px solid #e2d4bf;border-radius:100px;background:#fbf3e8;color:#92400e;cursor:pointer;}',
      '.ss-sugg button:hover,.ss-sugg button:focus-visible{border-color:#b45309;outline:none;}',
      '.ss-more{padding:8px 16px;font-size:12px;color:#636c76;border-top:1px solid #eef1f4;}',
      '.ss-more:empty{display:none;}',
      '.ss-hint{margin-top:8px;font-size:12px;color:#636c76;}',
      '.ss-sr{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;}',
      // iPhone이 입력창 포커스 때 화면을 확대하지 않도록 좁은 화면에서는 16px
      '@media (max-width:860px){.ss-wrap input{font-size:16px;}.ss-sugg button{min-height:40px;}}'
    ].join('');
    document.head.appendChild(style);

    var wrap = document.createElement('div');
    wrap.className = 'ss-wrap';
    wrap.innerHTML =
      '<label class="ss-sr" for="ss-input">핸드북 전체 검색</label>' +
      '<input type="search" id="ss-input" placeholder="핸드북 전체 검색 — 낱말·용어·시나리오…" autocomplete="off" spellcheck="false"' +
        ' role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ss-listbox" aria-describedby="ss-hint">' +
      '<div class="ss-results">' +
        '<ul class="ss-list" id="ss-listbox" role="listbox" aria-label="검색 결과"></ul>' +
        '<div class="ss-more"></div>' +
        '<div class="ss-msg"></div>' +
      '</div>' +
      '<div class="ss-sr" role="status" aria-live="polite"></div>' +
      '<div class="ss-hint" id="ss-hint">' + DOCS.length + '개 문서의 제목과 본문에서 찾아 해당 위치로 이동합니다. ↑↓로 고르고 Enter로 엽니다.</div>';
    firstGroup.parentNode.insertBefore(wrap, firstGroup);

    var input = wrap.querySelector('input');
    var results = wrap.querySelector('.ss-results');
    var list = wrap.querySelector('.ss-list');
    var more = wrap.querySelector('.ss-more');
    var msg = wrap.querySelector('.ss-msg');
    var status = wrap.querySelector('[role="status"]');
    var index = null, building = false, activeIdx = -1, current = [];

    function parseDoc(doc, html){
      var d = new DOMParser().parseFromString(html, 'text/html');
      var main = d.querySelector('main') || d.body;
      var junk = main.querySelectorAll('script, style, .chapter-nav');
      for (var j = 0; j < junk.length; j++) junk[j].parentNode.removeChild(junk[j]);
      var navTitle = {};
      var navLinks = d.querySelectorAll('nav a[href^="#"]');
      for (var n = 0; n < navLinks.length; n++) navTitle[navLinks[n].getAttribute('href').slice(1)] = strip(navLinks[n].textContent);

      var blocks = [], cur = null, cardBlocks = [], curH2 = { id: '', title: '' }, level = '';
      function add(id, heading, section, type){ var b = { doc: doc, id: id, heading: heading, section: section, type: type, text: '' }; blocks.push(b); return b; }
      cur = add('', doc.title, '', '문서');

      var w = d.createTreeWalker(main, 5 /* SHOW_ELEMENT | SHOW_TEXT */);
      var node;
      while ((node = w.nextNode())){
        if (node.nodeType === 1){
          var el = node, card = el.parentElement && el.parentElement.closest('.scenario-card[id]');
          if (el.matches('.level-header')){
            var first = el.querySelector('span'), lt = el.querySelector('.level-title');
            level = [first && strip(first.textContent).replace(/^●\s*/, ''), lt && strip(lt.textContent)].filter(Boolean).join(' · ');
          } else if (el.matches('.scenario-card[id]')){
            var t = el.querySelector('.card-title, .q-stem, strong');
            var cb = add(el.id, navTitle[el.id] || (t ? strip(t.textContent) : el.id), level, el.getAttribute('data-kind') || '시나리오');
            cb.el = el; cardBlocks.push(cb);
          } else if (!card && el.tagName === 'H2' && el.id){
            curH2 = { id: el.id, title: strip(el.textContent) };
            cur = add(el.id, curH2.title, '', '섹션');
          } else if (!card && el.tagName === 'H3'){
            var code = el.querySelector('code');
            cur = add(curH2.id, code ? strip(code.textContent) : strip(el.textContent), curH2.title, '항목');
          }
          continue;
        }
        var v = node.nodeValue;
        if (!v || !v.trim()) continue;
        var p = node.parentElement;
        var inCard = p && p.closest('.scenario-card[id]');
        if (inCard){
          for (var c = cardBlocks.length - 1; c >= 0; c--) if (cardBlocks[c].el === inCard) { cardBlocks[c].text += ' ' + v; break; }
        } else if (!(p && p.closest('h2[id], h3'))){
          cur.text += ' ' + v;
        }
      }
      blocks.forEach(function (b){ b.text = strip(b.text); delete b.el; b.hl = b.heading.toLowerCase(); b.tl = b.text.toLowerCase(); b.sl = b.section.toLowerCase(); });
      return blocks;
    }

    function setStatus(t){ status.textContent = t; }
    function show(){
      var was = results.classList.contains('show');
      results.classList.add('show');
      input.setAttribute('aria-expanded', list.children.length ? 'true' : 'false');
      // 검색창이 화면 아래쪽에 있으면 결과가 보이도록 위로 당긴다(처음 열 때만)
      if (!was){
        var top = input.getBoundingClientRect().top;
        if (top > window.innerHeight * 0.4) window.scrollBy({ top: top - 16, behavior: 'smooth' });
      }
    }
    function close(){
      results.classList.remove('show');
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      activeIdx = -1;
      var a = list.querySelector('.ss-active'); if (a) { a.classList.remove('ss-active'); a.setAttribute('aria-selected', 'false'); }
    }

    function build(){
      if (index || building) return;
      building = true;
      list.innerHTML = ''; more.textContent = '';
      msg.textContent = '색인 준비 중…';
      if (input.value.trim()) show();
      Promise.all(DOCS.map(function (doc){
        return fetch(doc.path).then(function (r){ if (!r.ok) throw new Error(r.status); return r.text(); })
          .then(function (html){ return parseDoc(doc, html); })
          .catch(function (){ return []; });
      })).then(function (all){
        index = Array.prototype.concat.apply([], all);
        building = false;
        msg.textContent = '';
        if (input.value.trim() && document.activeElement === input) run(input.value);
        else close();
      });
    }

    function score(e, q, toks){
      if (e.hl === q) return 0;
      if (e.hl.indexOf(q) === 0) return 1;
      if (e.hl.indexOf(q) >= 0) return 2;
      if (e.tl.indexOf(q) >= 0) return 3;
      if (e.sl.indexOf(q) >= 0) return 4;
      if (toks.length > 1){
        var all = e.hl + ' ' + e.tl;
        for (var i = 0; i < toks.length; i++) if (all.indexOf(toks[i]) < 0) return -1;
        return 5;
      }
      return -1;
    }
    function hits(e, terms){
      var c = 0;
      terms.forEach(function (t){ var k = -1; while ((k = e.tl.indexOf(t, k + 1)) >= 0) c++; });
      return c;
    }

    function noResult(raw){
      list.innerHTML = ''; more.textContent = '';
      msg.innerHTML = '<strong>‘' + escHtml(raw) + '’</strong>에 맞는 내용을 찾지 못했습니다. ' +
        '낱말을 줄이거나(예: ‘AI 기본법 시행령’ → ‘AI 기본법’) 비슷한 말로 바꿔 찾아 보세요.' +
        '<div class="ss-sugg" role="group" aria-label="추천 검색어">' + SUGGEST.map(function (s){ return '<button type="button">' + escHtml(s) + '</button>'; }).join('') + '</div>';
      input.removeAttribute('aria-activedescendant');
      show();
      setStatus('결과 없음. 추천 검색어가 있습니다.');
    }

    function run(raw){
      var q = raw.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!q){ list.innerHTML = ''; msg.textContent = ''; more.textContent = ''; close(); setStatus(''); return; }
      if (!index){ build(); return; }
      var toks = q.split(' ').filter(Boolean);
      var scored = [];
      for (var i = 0; i < index.length; i++){
        var s = score(index[i], q, toks);
        if (s >= 3 && index[i].type === '문서') s += 1.5;   // 머리말 본문 일치는 섹션 일치보다 뒤로
        if (s >= 0) scored.push({ e: index[i], s: s, i: i });
      }
      var terms = scored.length && scored[0].s < 5 ? [q] : toks;
      scored.forEach(function (x){ x.h = x.s >= 3 ? hits(x.e, x.s >= 5 ? toks : [q]) : 0; });
      scored.sort(function (a, b){ return a.s - b.s || b.h - a.h || a.i - b.i; });
      current = scored.slice(0, MAX).map(function (x){ return x.e; });
      activeIdx = -1;
      input.removeAttribute('aria-activedescendant');
      if (!current.length){ noResult(raw.trim()); return; }
      msg.textContent = '';
      list.innerHTML = current.map(function (e, k){
        var sn = snippet(e.text, terms);
        return '<li class="ss-item" role="option" id="ss-opt-' + k + '" aria-selected="false" data-href="' + escHtml(href(e, raw)) + '">' +
          '<div class="ss-h">' + markHtml(e.heading, terms) + '</div>' +
          '<div class="ss-p">' + (e.type === '문서' ? '문서 첫머리' : escHtml(e.doc.title) + (e.section ? ' › ' + escHtml(e.section) : '') + ' · ' + escHtml(e.type)) + '</div>' +
          (sn ? '<div class="ss-s">' + markHtml(sn, terms) + '</div>' : '') +
        '</li>';
      }).join('');
      more.textContent = scored.length > MAX ? ('결과 ' + scored.length + '건 중 앞의 ' + MAX + '건입니다. 낱말을 더 붙이면 좁혀집니다.') : '';
      show();
      setStatus('결과 ' + scored.length + '건' + (scored.length > MAX ? ', 앞의 ' + MAX + '건 표시' : '') + '. 위아래 화살표로 고르세요.');
    }

    function href(e, raw){ return e.doc.path + '?q=' + encodeURIComponent(raw.trim()) + (e.id ? ('#' + e.id) : ''); }
    function go(i, newTab){
      var it = list.children[i]; if (!it) return;
      var url = it.getAttribute('data-href');
      if (newTab) window.open(url, '_blank', 'noopener'); else location.href = url;
    }

    function setActive(i){
      var items = list.children;
      if (!items.length) return;
      if (activeIdx >= 0 && items[activeIdx]) { items[activeIdx].classList.remove('ss-active'); items[activeIdx].setAttribute('aria-selected', 'false'); }
      activeIdx = (i + items.length) % items.length;
      var it = items[activeIdx];
      it.classList.add('ss-active'); it.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', it.id);
      it.scrollIntoView({ block: 'nearest' });
    }
    function isOpen(){ return results.classList.contains('show'); }

    var t;
    input.addEventListener('focus', function (){
      if (!index) build();
      else if (input.value.trim()) run(input.value);   // Esc나 Tab으로 닫은 뒤 다시 들어오면 결과를 다시 연다
    });
    input.addEventListener('input', function (){ clearTimeout(t); t = setTimeout(function (){ run(input.value); }, 110); });
    input.addEventListener('keydown', function (e){
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
        e.preventDefault();
        var down = e.key === 'ArrowDown';
        if (!isOpen() || !list.children.length){
          if (input.value.trim()) { run(input.value); if (list.children.length) setActive(down ? 0 : -1); }
          return;
        }
        setActive(activeIdx < 0 ? (down ? 0 : -1) : activeIdx + (down ? 1 : -1));
      } else if (e.key === 'Enter'){
        if (isOpen() && list.children.length){ e.preventDefault(); go(activeIdx >= 0 ? activeIdx : 0, e.ctrlKey || e.metaKey); }
      } else if (e.key === 'Escape'){
        e.preventDefault();
        if (isOpen()) close();
        else if (input.value){ input.value = ''; run(''); }
      }
    });
    // 결과·추천 검색어를 누를 때 입력창 포커스를 잃어 목록이 먼저 닫히지 않게
    results.addEventListener('mousedown', function (e){ if (e.target.closest('.ss-item, .ss-sugg button')) e.preventDefault(); });
    results.addEventListener('click', function (e){
      var it = e.target.closest('.ss-item');
      if (it){ go(Array.prototype.indexOf.call(list.children, it), e.ctrlKey || e.metaKey); return; }
      var b = e.target.closest('.ss-sugg button');
      if (b){ input.value = b.textContent; input.focus(); run(input.value); }
    });
    results.addEventListener('auxclick', function (e){
      var it = e.target.closest('.ss-item');
      if (it && e.button === 1){ e.preventDefault(); go(Array.prototype.indexOf.call(list.children, it), true); }
    });
    list.addEventListener('mousemove', function (e){
      var it = e.target.closest('.ss-item');
      if (it){ var k = Array.prototype.indexOf.call(list.children, it); if (k !== activeIdx) setActive(k); }
    });
    // Tab 등으로 검색 영역을 벗어나면 닫는다(추천 검색어 버튼으로 옮겨 가는 것은 그대로 둔다)
    wrap.addEventListener('focusout', function (e){
      if (!e.relatedTarget || !wrap.contains(e.relatedTarget)) close();
    });
    document.addEventListener('click', function (e){ if (!wrap.contains(e.target)) close(); });
  });
})();
