/* 공교육 AX 전략 핸드북 · 화면 손질(theme.js)
   1) 맨 위 가는 띠로 이 장을 어디까지 읽었는지 보여 준다.
   2) 사이드바 목차에서 지금 읽는 절을 표시한다(is-current, aria-current).
   본문과 다른 스크립트(검색·문항 풀이·목차 접기)는 건드리지 않는다. 스크립트가 없어도 페이지는 그대로 읽힌다. */
(function () {
  'use strict';
  var main = document.querySelector('main');
  if (!main) return;

  // 1) 읽는 자리 띠
  var bar = document.createElement('div');
  bar.className = 'hb-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  // 2) 목차 표시: 같은 페이지 안의 절(#id)로 가는 사이드바 링크만
  var links = Array.prototype.slice.call(document.querySelectorAll('nav a[href^="#"]'));
  var pairs = [];
  links.forEach(function (a) {
    var id = decodeURIComponent(a.getAttribute('href').slice(1));
    var el = id && document.getElementById(id);
    if (el) pairs.push({ a: a, el: el });
  });

  var current = null;
  var ticking = false;
  function update() {
    ticking = false;
    var doc = document.documentElement;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, window.scrollY / max)) + ')';

    if (!pairs.length) return;
    var line = window.innerHeight * 0.28;
    var pick = null;
    for (var i = 0; i < pairs.length; i++) {
      if (pairs[i].el.getBoundingClientRect().top - line <= 0) pick = pairs[i];
      else break;
    }
    if (window.scrollY + window.innerHeight >= doc.scrollHeight - 4) pick = pairs[pairs.length - 1];
    if (pick !== current) {
      if (current) { current.a.classList.remove('is-current'); current.a.removeAttribute('aria-current'); }
      if (pick) { pick.a.classList.add('is-current'); pick.a.setAttribute('aria-current', 'location'); }
      current = pick;
    }
  }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
