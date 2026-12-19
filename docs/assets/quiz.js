/* 점검 문항 페이지 전용 — 의존성·빌드 없음.
   - 객관식: 보기를 라디오로 고르고 '정답 확인'으로 채점. 정답은 페이지에 적힌 '정답: ③' 줄에서 읽는다.
   - 단답: 답을 적고 '정답 확인'. 띄어쓰기·대소문자·붙임표는 무시하고 정답 줄의 표현과 비교한다.
   - 서술형: 입력칸에 레이블만 단다. 원문 안내("저장·전송·채점되지 않습니다")대로 서술형 답은 어디에도 저장하지 않는다.
   - 객관식 선택과 단답은 이 탭(sessionStorage)에 보관해 새로고침해도 남고, 탭을 닫거나 '내 답 모두 지우기'를 누르면 사라진다.
   문항·정답·해설 내용은 건드리지 않는다. 스크립트가 없으면 원래처럼 읽기 전용으로 보인다. */
(function () {
  'use strict';
  function ready(fn){ if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  var CIRCLED = '①②③④⑤⑥⑦⑧⑨';
  var KEY = 'ax-handbook-quiz:' + location.pathname;

  // 정답 낱말 뒤에 부정 표현이 붙으면("…가 아니다") 맞음으로 치지 않는다
  var NEGATION = /아니|아님|아냐|않|없|틀리|틀린|틀렸|못|\bnot\b|\bno\b|n't|isnt|wrong/i;
  function norm(s){ return (s || '').toLowerCase().replace(/[\s\-‐–—_·.,'"“”‘’()]/g, ''); }

  ready(function () {
    var main = document.querySelector('main');
    var cards = main ? main.querySelectorAll('.q-card[id]') : [];
    if (!cards.length) return;

    var store = null;
    try { store = window.sessionStorage; store.setItem(KEY + ':t', '1'); store.removeItem(KEY + ':t'); } catch (e) { store = null; }
    var state = { choice: {}, text: {}, checked: {} };
    try { var raw = store && store.getItem(KEY); if (raw) { var o = JSON.parse(raw); state.choice = o.choice || {}; state.text = o.text || {}; state.checked = o.checked || {}; } } catch (e) {}
    function save(){ if (store) try { store.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

    var style = document.createElement('style');
    style.textContent = [
      '.qz-panel{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin:-16px 0 32px;padding:10px 16px;border:1px solid #d0d7de;border-radius:8px;background:#f6f8fa;font-size:13px;}',
      '.qz-score{flex:1 1 260px;color:#1f2328;font-weight:600;}',
      '.qz-note{flex:1 1 100%;font-size:12px;color:#636c76;}',
      '.qz-btn{font:inherit;font-size:13px;font-weight:600;padding:6px 14px;min-height:36px;border-radius:6px;border:1px solid #d0d7de;background:#fff;color:#92400e;cursor:pointer;}',
      '.qz-btn:hover{border-color:#b45309;}',
      '.qz-btn:focus-visible,.qz-input:focus-visible{outline:2px solid #b45309;outline-offset:2px;}',
      '.qz-btn-primary{background:#b45309;border-color:#b45309;color:#fff;}',
      '.qz-btn-primary:hover{background:#92400e;}',
      'ol.choices li.qz-li{padding:0;transition:border-color .12s,background .12s;}',
      'ol.choices li.qz-li label{display:flex;align-items:flex-start;gap:8px;padding:7px 12px;cursor:pointer;}',
      'ol.choices li.qz-li input{flex-shrink:0;margin-top:6px;accent-color:#b45309;width:15px;height:15px;}',
      'ol.choices li.qz-li:hover{border-color:#e0a462;}',
      'ol.choices li.qz-li:focus-within{outline:2px solid #b45309;outline-offset:1px;}',
      'ol.choices li.qz-sel{border-color:#b45309;background:#fff8f0;}',
      'ol.choices li.qz-right{border-color:#1a7f37;background:#dafbe1;}',
      'ol.choices li.qz-wrong{border-color:#cf222e;background:#ffebe9;}',
      '.qz-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:10px 0 4px;}',
      '.qz-result{font-size:13.5px;font-weight:600;}',
      '.qz-result.ok{color:#116329;}.qz-result.no{color:#a40e26;}.qz-result.info{color:#636c76;font-weight:500;}',
      '.qz-label{display:block;font-size:12.5px;font-weight:600;color:#636c76;margin:2px 0 4px;}',
      '.qz-input{width:100%;max-width:420px;border:1px solid #d0d7de;border-radius:8px;padding:8px 12px;font:inherit;font-size:14px;color:#1f2328;}',
      '@media (max-width:860px){.qz-input,.answer-field{font-size:16px;}.qz-btn{min-height:44px;}}',
      '@media print{.qz-panel,.qz-actions .qz-btn{display:none!important;}}'
    ].join('');
    document.head.appendChild(style);

    var counts = { mcq: [], short: [], essay: [] }, essayIds = [];

    function answerDetails(card){
      var ds = card.querySelectorAll('details.reveal');
      for (var i = 0; i < ds.length; i++) if (!ds[i].classList.contains('hint')) return ds[i];
      return null;
    }
    function answerText(card){
      var line = card.querySelector('.answer-line');
      return line ? line.textContent.replace(/^\s*정답\s*[:：]\s*/, '').trim() : '';
    }
    function makeActions(card){
      var box = document.createElement('div');
      box.className = 'qz-actions';
      box.innerHTML = '<button type="button" class="qz-btn qz-btn-primary">정답 확인</button><span class="qz-result" role="status" aria-live="polite"></span>';
      return box;
    }
    function setResult(el, cls, msg){ el.className = 'qz-result' + (cls ? ' ' + cls : ''); el.textContent = msg; }

    Array.prototype.forEach.call(cards, function (card) {
      var id = card.id;
      var stem = card.querySelector('.q-stem');
      if (stem && !stem.id) stem.id = id + '-stem';
      var details = answerDetails(card);
      var ans = answerText(card);
      var choices = card.querySelector('ol.choices');
      var textarea = card.querySelector('textarea.answer-field');
      var isShort = !!card.querySelector('.q-head .qbadge-short');

      if (choices && ans) {
        // ── 객관식 ──
        var correct = CIRCLED.indexOf(ans.charAt(0)) + 1;
        if (correct < 1) return;
        choices.setAttribute('role', 'radiogroup');
        if (stem) choices.setAttribute('aria-labelledby', stem.id);
        var lis = choices.querySelectorAll(':scope > li');
        Array.prototype.forEach.call(lis, function (li, i) {
          var label = document.createElement('label');
          var input = document.createElement('input');
          input.type = 'radio'; input.name = id + '-choice'; input.value = String(i + 1);
          label.appendChild(input);
          while (li.firstChild) label.appendChild(li.firstChild);
          li.appendChild(label);
          li.classList.add('qz-li');
        });
        var actions = makeActions(card);
        choices.parentNode.insertBefore(actions, choices.nextSibling);
        var btn = actions.querySelector('button'), out = actions.querySelector('.qz-result');
        var paint = function (showMarks) {
          var v = +state.choice[id] || 0;
          Array.prototype.forEach.call(lis, function (li, i) {
            var n = i + 1;
            li.querySelector('input').checked = (n === v);
            li.classList.toggle('qz-sel', n === v && !showMarks);
            li.classList.toggle('qz-right', showMarks && n === correct);
            li.classList.toggle('qz-wrong', showMarks && n === v && v !== correct);
          });
        };
        var grade = function (announce) {
          var v = +state.choice[id] || 0;
          if (!v) { setResult(out, 'info', '보기를 먼저 고르세요.'); return; }
          paint(true);
          if (v === correct) setResult(out, 'ok', '정답입니다.');
          else setResult(out, 'no', '다시 생각해 보세요. 정답은 ' + CIRCLED.charAt(correct - 1) + '입니다.');
          if (announce && details) details.open = true;
        };
        choices.addEventListener('change', function (e) {
          if (!e.target || e.target.name !== id + '-choice') return;
          state.choice[id] = +e.target.value;
          delete state.checked[id];
          setResult(out, '', '');
          paint(false); save(); updateScore();
        });
        btn.addEventListener('click', function () {
          if (!state.choice[id]) { grade(false); return; }
          state.checked[id] = true; save(); grade(true); updateScore();
        });
        paint(false);
        if (state.checked[id] && state.choice[id]) grade(false);
        counts.mcq.push(function () { return state.checked[id] && +state.choice[id] === correct; });
      } else if (isShort && ans && !textarea) {
        // ── 단답 ──
        var accept = [ans.replace(/\s*\(.*\)\s*$/, '')];
        var paren = ans.match(/\(([^)]+)\)/);
        if (paren) accept.push(paren[1]);
        accept = accept.map(norm).filter(function (a) { return a.length >= 2; });
        var wrap = document.createElement('div');
        var inId = id + '-input';
        wrap.innerHTML = '<label class="qz-label" for="' + inId + '">내 답</label>' +
          '<input type="text" class="qz-input" id="' + inId + '" autocomplete="off" spellcheck="false">';
        var input = wrap.querySelector('input');
        if (stem) input.setAttribute('aria-describedby', stem.id);
        var acts = makeActions(card);
        wrap.appendChild(acts);
        var anchor = card.querySelector('details.reveal');
        anchor.parentNode.insertBefore(wrap, anchor);
        var sbtn = acts.querySelector('button'), sout = acts.querySelector('.qz-result');
        var isRight = function () {
          var rawv = state.text[id] || '', v = norm(rawv);
          if (!v || NEGATION.test(rawv)) return false;
          // 정답 표현을 담고, 그 밖에 덧붙인 글이 짧을 때만(예: '환각 현상') 맞음
          return accept.some(function (a) { return v.indexOf(a) >= 0 && v.length - a.length <= 6; });
        };
        var sgrade = function (announce) {
          if (!norm(state.text[id])) { setResult(sout, 'info', '답을 먼저 적어 보세요.'); return; }
          if (isRight()) setResult(sout, 'ok', '정답입니다.');
          else setResult(sout, 'no', '정답 표현과 다릅니다. 정답·해설과 비교해 보세요.');
          if (announce && details) details.open = true;
        };
        input.value = state.text[id] || '';
        var st;
        input.addEventListener('input', function () {
          state.text[id] = input.value;
          if (state.checked[id]) { delete state.checked[id]; setResult(sout, '', ''); updateScore(); }
          clearTimeout(st); st = setTimeout(save, 250);
        });
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sbtn.click(); } });
        sbtn.addEventListener('click', function () {
          if (!norm(state.text[id])) { sgrade(false); return; }
          state.checked[id] = true; save(); sgrade(true); updateScore();
        });
        if (state.checked[id]) sgrade(false);
        counts.short.push(function () { return state.checked[id] && isRight(); });
      } else if (textarea) {
        // ── 서술형 ──
        var tId = id + '-answer';
        textarea.id = tId;
        var lab = document.createElement('label');
        lab.className = 'qz-label'; lab.setAttribute('for', tId); lab.textContent = '내 답안';
        textarea.parentNode.insertBefore(lab, textarea);
        var note = textarea.nextElementSibling;
        if (note && note.classList.contains('answer-note')) {
          note.id = id + '-note';
          textarea.setAttribute('aria-describedby', (stem ? stem.id + ' ' : '') + note.id);
        } else if (stem) {
          textarea.setAttribute('aria-describedby', stem.id);
        }
        essayIds.push(id);
        var tt;
        textarea.addEventListener('input', function () {
          clearTimeout(tt); tt = setTimeout(updateScore, 300);   // 현황 숫자만 갱신, 저장하지 않음
        });
        counts.essay.push(function () { return !!textarea.value.trim(); });
      }
    });

    // 예전 판에서 보관된 서술형 답이 남아 있으면 쓰지 않고 지운다
    var stale = false;
    essayIds.forEach(function (eid) { if (eid in state.text) { delete state.text[eid]; stale = true; } });
    if (stale) save();

    // ── 풀이 현황 + 지우기 ──
    var panel = document.createElement('div');
    panel.className = 'qz-panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', '풀이 현황');
    panel.innerHTML = '<div class="qz-score"></div>' +
      '<button type="button" class="qz-btn qz-reset">내 답 모두 지우기</button>' +
      '<div class="qz-note">' + (store
        ? '고른 보기와 단답은 이 탭에만 보관되어 새로고침해도 남고, 탭을 닫으면 사라집니다. 서술형 답은 보관하지 않습니다.'
        : '이 브라우저에서는 고른 보기와 단답을 보관할 수 없어 새로고침하면 사라집니다.') + '</div>';
    var howto = main.querySelector('.howto');
    if (howto) howto.parentNode.insertBefore(panel, howto.nextSibling);
    else main.insertBefore(panel, main.firstChild);
    var scoreEl = panel.querySelector('.qz-score');

    function n(list){ var c = 0; list.forEach(function (f) { if (f()) c++; }); return c; }
    function updateScore(){
      var parts = [];
      if (counts.mcq.length) parts.push('객관식 정답 ' + n(counts.mcq) + '/' + counts.mcq.length);
      if (counts.short.length) parts.push('단답 정답 ' + n(counts.short) + '/' + counts.short.length);
      if (counts.essay.length) parts.push('서술형 작성 ' + n(counts.essay) + '/' + counts.essay.length);
      scoreEl.textContent = '내 풀이: ' + parts.join(' · ');
    }
    updateScore();

    panel.querySelector('.qz-reset').addEventListener('click', function () {
      if (!window.confirm('고른 보기와 쓴 답을 모두 지울까요?')) return;
      state = { choice: {}, text: {}, checked: {} };
      if (store) try { store.removeItem(KEY); } catch (e) {}
      Array.prototype.forEach.call(main.querySelectorAll('.qz-li'), function (li) {
        li.classList.remove('qz-sel', 'qz-right', 'qz-wrong');
        li.querySelector('input').checked = false;
      });
      Array.prototype.forEach.call(main.querySelectorAll('.qz-input, textarea.answer-field'), function (el) { el.value = ''; });
      Array.prototype.forEach.call(main.querySelectorAll('.qz-result'), function (el) { setResult(el, '', ''); });
      updateScore();
      scoreEl.setAttribute('tabindex', '-1');
      scoreEl.focus();
    });
  });
})();
