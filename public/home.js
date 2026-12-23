/* The Launch Edge homepage, v5: calm. A masked-line intro (CSS), a job card that runs once and waits for your yes, gentle rises. Nothing loops or reacts to the cursor. */
(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

  const form = $('#contactForm'), f0 = form, label0 = form ? form.querySelector('.lbl').textContent : '';
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const blank = ['name', 'problem'].map((n) => f0.elements[n]).find((el) => el.value.trim().length < (el.minLength > 0 ? el.minLength : 1));
    if (blank) { blank.setCustomValidity(blank.name === 'name' ? 'Please enter your name.' : 'Please write a little more, at least 20 characters.'); blank.reportValidity(); blank.addEventListener('input', () => blank.setCustomValidity(''), { once: true }); return; }
    const f = e.target, btn = f.querySelector('button[type=submit]'), label = btn.querySelector('.lbl'), sent = f.querySelector('.sent'), err = f.querySelector('.err');
    btn.disabled = true; err.style.display = 'none'; label.textContent = 'Sending…';
    try {
      const body = Object.fromEntries(new FormData(f).entries());
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error();
      sent.style.display = 'block'; label.textContent = 'Sent';
    } catch (_) { btn.disabled = false; label.textContent = label0; err.style.display = 'block'; }
  });

  // each button says which offer it is for, so the form opens on the right choice
  $$('[data-topic]').forEach((el) => el.addEventListener('click', () => { const t = $('#f-topic'); if (t) t.value = el.dataset.topic; }));

  const nav = $('#nav');
  const inks = [$('.proof'), $('.foot')].filter(Boolean);
  const paint = () => {
    const y = nav.offsetHeight / 2; let ink = false;
    inks.forEach((el) => { if (!el) return; const r = el.getBoundingClientRect(); if (r.top <= y && r.bottom > y) ink = true; });
    nav.classList.toggle('is-solid', scrollY > 40 || ink); nav.classList.toggle('is-dark', ink); nav.classList.toggle('is-ink', ink);
  };
  addEventListener('scroll', paint, { passive: true }); paint();

  // the job card: rule, agent, checker, then it stops and waits for the visitor's yes
  const jobs = $$('.job');
  const play = (job) => {
    clearTimeout(job._t); job.classList.remove('is-yes'); const done = $('.job__done', job); done.textContent = '';
    const rows = $$('ol > li', job);
    if (reduce) { rows.forEach((r) => r.classList.add('on')); return; }
    job.dataset.step = '0'; rows.forEach((r) => r.classList.remove('on')); let i = 0;
    const next = () => { rows[i].classList.add('on'); i += 1; if (i < rows.length) job._t = setTimeout(next, i === 3 ? 700 : 620); };
    job._t = setTimeout(next, 260);
  };
  jobs.forEach((job) => $('.yes', job).addEventListener('click', () => { const d = $('.job__done', job); job.classList.add('is-yes'); d.textContent = d.dataset.done; d.tabIndex = -1; d.focus({ preventScroll: true }); }));
  const hero = $('.job[data-auto]');
  if (hero && !reduce) { hero.dataset.step = '0'; setTimeout(() => play(hero), 1100); }

  // industries: tabs with arrow keys; without this script every industry simply shows in full
  const tabs = $$('[role=tab]'), panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  const pick = (n, focus) => { tabs.forEach((t, i) => { const on = i === n; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; panels[i].hidden = !on; }); if (focus) tabs[n].focus(); play($('.job', panels[n])); };
  if (tabs.length) {
    panels.forEach((p, i) => (p.hidden = i > 0));
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); pick(e.key === 'Home' ? 0 : tabs.length - 1, true); } });
    });
    const first = $('.job', panels[0]);
    if (!reduce && 'IntersectionObserver' in window) { first.dataset.step = '0'; const jo = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { jo.disconnect(); if (!panels[0].hidden) play(first); } }, { threshold: .45 }); jo.observe(first); }
  }

  // WhatsApp pill: appears once the hero is behind you, steps aside while you read down a phone, hides at the contact section
  const wap = $('#wapill'), contact = $('#problem'), ind = $('#industries'), phone = matchMedia('(max-width: 699px)'); let lastY = 0, down = true;
  if (wap) { wap.classList.add('hide'); const upd = () => { const r = contact ? contact.getBoundingClientRect() : null; const q = ind.getBoundingClientRect(), inInd = q.top < innerHeight * .9 && q.bottom > innerHeight * .4; const inContact = r && r.top < innerHeight * 0.9 && r.bottom > 0; if (Math.abs(scrollY - lastY) > 6) { down = scrollY > lastY; lastY = scrollY; } wap.classList.toggle('hide', scrollY < innerHeight * 0.7 || inContact || inInd || (phone.matches && down)); }; addEventListener('scroll', upd, { passive: true }); upd(); }

  // gentle rise, once (works without GSAP)
  const rise = $$('[data-rise], [data-line]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rise.forEach((el) => io.observe(el));
  } else rise.forEach((el) => el.classList.add('in'));

  window.__motionReady = true;
  if (reduce) return;
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) { root.classList.remove('js'); return; }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.09, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    // in-page links: measured from where the page really is, then focus moves with the reader
    addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="#"]'); const el = a && a.hash.length > 1 && document.getElementById(a.hash.slice(1)); if (!el || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); history.pushState(null, '', a.hash); lenis.scrollTo(Math.round(el.getBoundingClientRect().top + scrollY)); el.tabIndex = -1; el.focus({ preventScroll: true }); });
  }
  const boot = () => {
    $$('[data-split]').forEach((el) => SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
      onSplit(self) { gsap.set(el, { autoAlpha: 1 }); return gsap.from(self.lines, { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }); } }));
    const fit = $('[data-fit]');
    if (fit) { const sp = fit.firstElementChild; const go = () => { fit.style.fontSize = ''; fit.style.fontSize = (parseFloat(getComputedStyle(fit).fontSize) * fit.clientWidth / sp.getBoundingClientRect().width).toFixed(2) + 'px'; }; go(); addEventListener('resize', go); }
    addEventListener('load', () => ScrollTrigger.refresh());
  };
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]).then(boot);
})();
