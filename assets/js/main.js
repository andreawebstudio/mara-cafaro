(() => {
  'use strict';

  const anno = document.getElementById('anno');
  if (anno) anno.textContent = new Date().getFullYear();

  /* Menu mobile ---------------------------------------------------------- */
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('menu');
  const setMenu = (open) => {
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); burger.focus(); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (menu.classList.contains('is-open') && !e.target.closest('.header')) setMenu(false);
  });
  // Il menu si chiude anche quando il focus da tastiera lascia l’header
  document.getElementById('header').addEventListener('focusout', (e) => {
    if (e.relatedTarget && !e.relatedTarget.closest('.header')) setMenu(false);
  });

  /* Comparsa dei blocchi ------------------------------------------------- */
  const blocchi = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    blocchi.forEach((b) => io.observe(b));

    /* Voce di menu della sezione visibile */
    const voci = new Map([...menu.querySelectorAll('nav a')].map((a) => [a.hash.slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const voce = voci.get(en.target.id);
        if (!voce) return;
        if (en.isIntersecting) voce.setAttribute('aria-current', 'true');
        else voce.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    document.querySelectorAll('main > section').forEach((s) => spy.observe(s));
  } else {
    blocchi.forEach((b) => b.classList.add('is-in'));
  }

  /* Come funziona: avanzamento legato allo scorrimento ---------------- */
  const steps = document.getElementById("steps");
  const passi = [...steps.children];
  const flow = document.getElementById("come-funziona");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    passi.forEach((li) => li.classList.add("is-on"));
  } else {
    let attesa = false;
    const avanza = () => {
      attesa = false;
      const r = steps.getBoundingClientRect();
      const corsa = Math.max(r.height, innerHeight * .45);
      const p = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / corsa));
      steps.style.setProperty("--p", p.toFixed(4));
      passi.forEach((li, i) => li.classList.toggle("is-on", p > i / passi.length + .04));
    };
    const richiedi = () => { if (!attesa) { attesa = true; requestAnimationFrame(avanza); } };
    addEventListener("scroll", richiedi, { passive: true });
    addEventListener("resize", richiedi);
    avanza();

    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      flow.addEventListener("pointermove", (e) => {
        const r = flow.getBoundingClientRect();
        flow.style.setProperty("--mx", `${e.clientX - r.left}px`);
        flow.style.setProperty("--my", `${e.clientY - r.top}px`);
        flow.classList.add("is-lit");
      });
      flow.addEventListener("pointerleave", () => flow.classList.remove("is-lit"));
    }
  }

  /* Modulo di contatto --------------------------------------------------- */
  const form = document.getElementById('form');
  const endpoint = form.dataset.endpoint.trim();
  const stato = document.getElementById('form-status');
  const bottone = form.querySelector('button[type="submit"]');
  const campi = [...form.querySelectorAll('[required]')];
  const IG = '<a href="https://www.instagram.com/maracafaro_pt/" target="_blank" rel="noopener">Instagram</a>';

  const messaggi = {
    nome: 'Inserisci il tuo nome e cognome.',
    email: 'Inserisci un indirizzo email valido, ad esempio nome@dominio.it.',
    percorso: 'Seleziona il percorso che ti interessa.',
    messaggio: 'Scrivi un breve messaggio.',
    privacy: 'Conferma di aver preso visione dell’informativa privacy.',
  };
  const controlla = (c) => {
    const vuoto = c.type !== 'checkbox' && !c.value.trim();
    const ok = c.checkValidity() && !vuoto;
    c.setAttribute('aria-invalid', String(!ok));
    document.getElementById(c.getAttribute('aria-describedby').split(' ').pop()).textContent = ok ? '' : messaggi[c.name];
    return ok;
  };
  campi.forEach((c) => c.addEventListener(c.matches('select, [type="checkbox"]') ? 'change' : 'input', () => {
    if (c.getAttribute('aria-invalid') === 'true') controlla(c);
  }));

  const mostraStato = (html) => { stato.innerHTML = html; stato.focus({ preventScroll: true }); };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    stato.textContent = '';
    const errati = campi.filter((c) => !controlla(c));
    if (errati.length) { errati[0].focus(); return; }

    // Nessun recapito configurato: non si trasmette nulla e lo si dichiara.
    if (!endpoint) {
      mostraStato(`La richiesta non è stata inviata: il modulo non è ancora attivo. Scrivimi su ${IG}.`);
      return;
    }

    bottone.disabled = true;
    stato.textContent = 'Invio in corso…';
    try {
      const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      campi.forEach((c) => c.removeAttribute('aria-invalid'));
      mostraStato('Richiesta inviata. Ti risponderò all’indirizzo email che hai indicato.');
    } catch {
      mostraStato(`La richiesta non è stata inviata. Riprova tra poco oppure scrivimi su ${IG}.`);
    } finally {
      bottone.disabled = false;
    }
  });
})();
