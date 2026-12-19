/* 장 페이지 공용 — 좁은 화면(860px 이하)에서 사이드바 목차를 접는 '목차' 버튼.
   - 홈 링크·페이지 내 검색창을 뺀 나머지 목차를 .toc-body로 묶고, 그 앞에 버튼을 넣는다.
   - 접기·펼치기 모양은 assets/responsive.css가 맡는다(넓은 화면에서는 버튼이 숨고 목차는 그대로).
   - 목차 링크를 누르거나 Esc를 누르면 닫힌다.
   - 넘칠 수 있는 표는 가로 스크롤 상자(.rt-scroll)로 감싼다(이미 .tbl-wrap 안이면 그대로).
   - 그림(figure) 속 SVG 도식은 .fig-scroll 상자로 감싼다. 좁은 화면에서는 라벨이 읽히는 크기를 지키고
     옆으로 밀어 보게 한다(모양은 assets/common.css). 넓은 화면에서는 아무것도 달라지지 않는다. */
(function () {
  'use strict';
  function ready(fn){ if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var main = document.querySelector('main');
    if (main) {
      var tables = main.querySelectorAll('table');
      for (var i = 0; i < tables.length; i++) {
        var tb = tables[i];
        if (tb.closest('.tbl-wrap, .rt-scroll')) continue;
        var w = document.createElement('div');
        w.className = 'rt-scroll';
        tb.parentNode.insertBefore(w, tb);
        w.appendChild(tb);
      }
      var svgs = main.querySelectorAll('figure > svg');
      for (var j = 0; j < svgs.length; j++) {
        var svg = svgs[j];
        var box = document.createElement('div');
        box.className = 'fig-scroll';
        box.setAttribute('role', 'group');
        var ttl = svg.querySelector('title');
        box.setAttribute('aria-label', (ttl ? ttl.textContent + ' ' : '') + '도식(옆으로 밀어 보기)');
        svg.parentNode.insertBefore(box, svg);
        box.appendChild(svg);
        var hint = document.createElement('div');
        hint.className = 'fig-hint';
        hint.setAttribute('aria-hidden', 'true');
        hint.textContent = '← 옆으로 밀어 전체 보기 →';
        box.parentNode.insertBefore(hint, box.nextSibling);
      }
      // 실제로 넘칠 때만 키보드로 들어가 밀 수 있게(넓은 화면에서는 탭 순서에 끼지 않는다)
      var figBoxes = main.querySelectorAll('.fig-scroll');
      var fitFigs = function () {
        for (var k = 0; k < figBoxes.length; k++) {
          if (figBoxes[k].scrollWidth > figBoxes[k].clientWidth + 1) figBoxes[k].setAttribute('tabindex', '0');
          else figBoxes[k].removeAttribute('tabindex');
        }
      };
      if (figBoxes.length) { fitFigs(); window.addEventListener('resize', fitFigs); }
    }

    var nav = document.querySelector('nav');
    if (!nav || nav.querySelector('.toc-toggle')) return;

    var home = nav.querySelector(':scope > a[href$="index.html"]');
    if (home) home.classList.add('toc-home');

    var body = document.createElement('div');
    body.className = 'toc-body';
    body.id = 'toc-body';
    var kids = Array.prototype.slice.call(nav.childNodes);
    var started = false;
    kids.forEach(function (n) {
      if (n === home) return;
      if (n.nodeType === 1 && n.classList.contains('ip-search')) return;
      if (!started && n.nodeType !== 1) return;   // 맨 앞 공백 텍스트는 그대로 둔다
      started = true;
      body.appendChild(n);
    });
    nav.appendChild(body);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-toggle';
    btn.setAttribute('aria-controls', 'toc-body');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="toc-label">목차</span><span class="toc-caret" aria-hidden="true">▼</span>';
    var label = btn.querySelector('.toc-label');
    nav.insertBefore(btn, body);
    if (!nav.getAttribute('aria-label')) nav.setAttribute('aria-label', '목차');

    function setOpen(open, focusBtn) {
      nav.classList.toggle('toc-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      label.textContent = open ? '목차 닫기' : '목차';
      if (focusBtn) btn.focus();
    }

    btn.addEventListener('click', function () { setOpen(!nav.classList.contains('toc-open')); });
    body.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a') && nav.classList.contains('toc-open')) setOpen(false);
    });
    nav.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('toc-open') &&
          (e.target === btn || body.contains(e.target))) {
        e.preventDefault();
        setOpen(false, true);
      }
    });
  });
})();
