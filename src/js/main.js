/**
 * ВЯЗ — скрипты лендинга.
 * Vanilla JS без зависимостей, синтаксис ES2017 (поддерживают все браузеры из .browserslistrc).
 * Модули: меню, шапка при скролле, reveal-анимации, маска телефона, валидация и отправка формы.
 */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  /* ---------- Мобильное меню ---------- */
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  const mqDesktop = window.matchMedia('(min-width: 1024px)');

  function setMenu(open) {
    if (!burger || !nav) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('is-locked', open);
  }

  if (burger && nav) {
    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    // Закрываем меню при переходе на десктопную ширину (addListener — для Safari < 14)
    const onBp = function (e) { if (e.matches) setMenu(false); };
    if (mqDesktop.addEventListener) mqDesktop.addEventListener('change', onBp);
    else if (mqDesktop.addListener) mqDesktop.addListener(onBp);
  }

  /* ---------- Тень шапки при скролле ---------- */
  const header = document.getElementById('header');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      if (header) header.classList.toggle('is-scrolled', window.pageYOffset > 8);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Появление блоков при скролле ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    // Фолбэк: старые браузеры просто показывают контент
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Маска телефона +7 (XXX) XXX-XX-XX ---------- */
  const phone = document.getElementById('f-phone');

  function formatPhone(value) {
    let d = value.replace(/\D/g, '');
    if (/^\s*\+7/.test(value)) d = d.slice(1);                       // уже есть префикс +7
    else if (d.length >= 11 && /^[78]/.test(d)) d = d.slice(1);       // вставили 8XXXXXXXXXX / 7XXXXXXXXXX
    else if (d === '7' || d === '8') d = '';                          // начали ввод с 7 или 8
    d = d.slice(0, 10);
    let out = '+7';
    if (d.length > 0) out += ' (' + d.slice(0, 3);
    if (d.length > 3) out += ') ' + d.slice(3, 6);   // ')' только после 4-й цифры — иначе Backspace «застревает»
    if (d.length > 6) out += '-' + d.slice(6, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    return out;
  }

  if (phone) {
    phone.addEventListener('input', function () {
      phone.value = phone.value ? formatPhone(phone.value) : '';
    });
    phone.addEventListener('focus', function () {
      if (!phone.value) phone.value = '+7 (';
    });
    phone.addEventListener('blur', function () {
      if (phone.value.replace(/\D/g, '').length <= 1) phone.value = '';
    });
  }

  /* ---------- Валидация и отправка формы ---------- */
  const form = document.getElementById('lead-form');
  const statusEl = document.getElementById('form-status');

  // Куда отправлять заявку. Варианты бэкенда описаны в README.md
  const FORM_ENDPOINT = form ? form.getAttribute('data-endpoint') : '';

  function setError(input, msg) {
    const field = input.closest('.field');
    if (!field) return;
    field.classList.toggle('is-invalid', Boolean(msg));
    const err = field.querySelector('.field__error');
    if (err) err.textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  function validate() {
    let ok = true;
    const name = form.elements.name;
    const tel = form.elements.phone;
    const agree = form.elements.agree;

    if (name.value.trim().length < 2) { setError(name, 'Укажите имя'); ok = false; }
    else setError(name, '');

    if (tel.value.replace(/\D/g, '').length !== 11) { setError(tel, 'Введите номер полностью'); ok = false; }
    else setError(tel, '');

    if (!agree.checked) { ok = false; showStatus('Нужно согласие на обработку данных', true); }
    return ok;
  }

  function showStatus(text, isError) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = 'form__status ' + (isError ? 'is-error' : 'is-success');
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      showStatus('', false);
      if (form.elements.website && form.elements.website.value) return; // бот
      if (!validate()) {
        const firstBad = form.querySelector('[aria-invalid="true"]');
        if (firstBad) firstBad.focus();
        return;
      }

      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;

      const done = function () {
        showStatus('Спасибо! Мы перезвоним вам в течение 15 минут.', false);
        form.reset();
        btn.disabled = false;
      };
      const fail = function () {
        showStatus('Не удалось отправить. Позвоните нам: +7 (343) 318-42-70', true);
        btn.disabled = false;
      };

      if (!FORM_ENDPOINT) {
        // Бэкенд ещё не подключён — имитируем успешную отправку
        window.setTimeout(done, 600);
        return;
      }

      fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { if (r.ok) done(); else fail(); })
        .catch(fail);
    });

    form.addEventListener('input', function (e) {
      if (e.target.closest('.field.is-invalid')) setError(e.target, '');
    });
  }

  /* ---------- Текущий год в подвале ---------- */
  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
