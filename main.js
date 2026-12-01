(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- header ---------- */
  var header = $('#header'), nav = $('#nav'), burger = $('#burger');
  function onScroll() { header.classList.toggle('is-stuck', window.scrollY > 40); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  function setMenu(open) {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1020) setMenu(false); });

  /* ---------- reveal on scroll ---------- */
  var items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 70 + 'ms';
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- booking calculator ---------- */
  var PRICE = 7000, SAUNA = 3000;
  var dIn = $('#d-in'), dOut = $('#d-out'), form = $('#calc');
  var state = { guests: 4, houses: 1 };
  var DAY = 86400000;

  function iso(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function parse(v) { var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function fmtDate(d) {
    var w = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][d.getDay()];
    var m = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'][d.getMonth()];
    return w + ', ' + d.getDate() + ' ' + m;
  }
  function plural(n, a, b, c) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return a;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return b;
    return c;
  }
  function money(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'; }

  var today = new Date(); today.setHours(0, 0, 0, 0);
  var toFri = (5 - today.getDay() + 7) % 7 || 7;
  var start = new Date(today.getTime() + toFri * DAY);
  dIn.min = iso(today); dIn.value = iso(start);
  dOut.min = iso(new Date(start.getTime() + DAY)); dOut.value = iso(new Date(start.getTime() + 2 * DAY));

  function nights() {
    var a = parse(dIn.value), b = parse(dOut.value);
    return Math.max(1, Math.round((b - a) / DAY));
  }
  function recalc() {
    var n = nights();
    var total = n * state.houses * PRICE + ($('#sauna').checked ? SAUNA : 0);
    $('#nights-label').textContent = n + ' ' + plural(n, 'ночь', 'ночи', 'ночей') + ', ориентировочно';
    $('#sum').textContent = 'от ' + money(total);
    $('#v-guests').textContent = state.guests;
    $('#v-houses').textContent = state.houses;
  }
  dIn.addEventListener('change', function () {
    if (!dIn.value) return;
    var a = parse(dIn.value);
    dOut.min = iso(new Date(a.getTime() + DAY));
    if (!dOut.value || parse(dOut.value) <= a) dOut.value = iso(new Date(a.getTime() + 2 * DAY));
    recalc();
  });
  dOut.addEventListener('change', function () {
    if (!dOut.value || parse(dOut.value) <= parse(dIn.value)) dOut.value = iso(new Date(parse(dIn.value).getTime() + DAY));
    recalc();
  });
  $('#sauna').addEventListener('change', recalc);
  $$('.stepper', form).forEach(function (s) {
    var key = s.getAttribute('data-field'), min = +s.getAttribute('data-min'), max = +s.getAttribute('data-max');
    $$('button', s).forEach(function (b) {
      b.addEventListener('click', function () {
        state[key] = Math.min(max, Math.max(min, state[key] + +b.getAttribute('data-d')));
        recalc();
      });
    });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var a = parse(dIn.value), b = parse(dOut.value), n = nights();
    var msg = 'Здравствуйте! Хочу забронировать дом в «Сердце леса».\n' +
      'Заезд: ' + fmtDate(a) + '\nВыезд: ' + fmtDate(b) + ' (' + n + ' ' + plural(n, 'ночь', 'ночи', 'ночей') + ')\n' +
      'Гостей: ' + state.guests + '\nДомов: ' + state.houses +
      ($('#sauna').checked ? '\nНужна баня на дровах' : '') +
      '\nПодскажите, пожалуйста, что свободно.';
    window.open('https://wa.me/79029401950?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });
  recalc();

  /* ---------- lightbox ---------- */
  var lb = $('#lb'), lbImg = $('img', lb), shots = $$('.ph'), cur = 0;
  function show(i) {
    cur = (i + shots.length) % shots.length;
    lbImg.src = shots[cur].getAttribute('data-full');
    lbImg.alt = $('img', shots[cur]).alt;
  }
  function openLb(i) { show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeLb() { lb.hidden = true; lbImg.removeAttribute('src'); document.body.style.overflow = nav.classList.contains('open') ? 'hidden' : ''; }
  shots.forEach(function (s, i) { s.addEventListener('click', function () { openLb(i); }); });
  lb.addEventListener('click', function (e) { if (e.target !== lbImg) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!lb.hidden) closeLb(); else setMenu(false); }
    if (!lb.hidden && e.key === 'ArrowRight') show(cur + 1);
    if (!lb.hidden && e.key === 'ArrowLeft') show(cur - 1);
  });
})();
