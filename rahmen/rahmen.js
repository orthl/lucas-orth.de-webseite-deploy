/* Rahmen-Bausteine: Menü (Untermenü, Seitenleiste) und Formular. Eine Quelle für alle Geschäftsfelder (RAHMEN.md §1, §14).
   Nur im Paket ~/sites-work/rahmen-bausteine ändern, dann verteilen.sh. Läuft ohne Abhängigkeiten, einmal je Seite. */
(() => {
  if (window.__rahmen) return;
  window.__rahmen = true;
  const doc = document, root = doc.documentElement;

  /* Untermenü „Leistungen“: Klick und Tastatur (Enter/Leertaste über den Knopf), Escape und Klick daneben schließen */
  const subs = [...doc.querySelectorAll('.r-nav__sub-knopf')].map((knopf) => ({ knopf, liste: doc.getElementById(knopf.getAttribute('aria-controls')), box: knopf.parentElement }));
  const setSub = (s, offen) => { if (!s.liste) return; s.liste.hidden = !offen; s.knopf.setAttribute('aria-expanded', String(offen)); };
  subs.forEach((s) => {
    s.knopf.addEventListener('click', () => { subs.forEach((o) => o !== s && setSub(o, false)); setSub(s, s.liste.hidden); });
    s.knopf.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSub(s, true); s.liste.querySelector('a')?.focus(); }
    });
    s.liste?.addEventListener('keydown', (e) => {
      const a = [...s.liste.querySelectorAll('a')], i = a.indexOf(doc.activeElement);
      if (e.key === 'ArrowDown' && i < a.length - 1) { e.preventDefault(); a[i + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? a[i - 1] : s.knopf).focus(); }
    });
    /* schließen, wenn der Fokus die Gruppe verlässt (relatedTarget null = Klick, das regelt der Klick-Handler) */
    s.box.addEventListener('focusout', (e) => { const n = e.relatedTarget; if (n && !s.box.contains(n)) setSub(s, false); });
  });
  doc.addEventListener('click', (e) => subs.forEach((s) => { if (!s.liste.hidden && !s.box.contains(e.target)) setSub(s, false); }));

  /* Seitenleiste: Fokusfalle, Escape/Schleier/„Schließen“, Fokus zurück auf „Menü“, Seite scrollt nicht (Position bleibt erhalten) */
  const knopf = doc.querySelector('.r-menuknopf'), leiste = doc.getElementById('r-leiste');
  const panel = leiste?.querySelector('.r-leiste__panel');
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  let pos = 0, inert = [];
  const auf = () => {
    if (!leiste || !knopf || !panel) return;
    pos = scrollY;
    leiste.hidden = false;
    doc.body.style.top = `-${pos}px`;
    root.classList.add('r-leiste-offen');
    knopf.setAttribute('aria-expanded', 'true');
    inert = [...doc.body.children].filter((el) => !el.contains(leiste) && el.tagName !== 'SCRIPT');
    inert.push(...[...leiste.closest('header').children].filter((el) => el !== leiste));
    inert.forEach((el) => el.setAttribute('inert', ''));
    requestAnimationFrame(() => requestAnimationFrame(() => leiste.classList.add('is-offen')));
    panel.querySelector('.r-leiste__zu')?.focus({ preventScroll: true });
  };
  const zu = (zurueck = true) => {
    if (!leiste || !knopf || leiste.hidden) return;
    leiste.classList.remove('is-offen');
    knopf.setAttribute('aria-expanded', 'false');
    inert.forEach((el) => el.removeAttribute('inert'));
    inert = [];
    root.classList.remove('r-leiste-offen');
    doc.body.style.top = '';
    scrollTo({ top: pos, behavior: 'instant' });
    const weg = () => { leiste.hidden = true; };
    if (ruhig.matches) weg(); else setTimeout(weg, 260);
    if (zurueck) knopf.focus({ preventScroll: true });
  };
  knopf?.addEventListener('click', () => (leiste.hidden ? auf() : zu()));
  leiste?.querySelectorAll('[data-r-zu]').forEach((el) => el.addEventListener('click', () => zu()));
  /* Sprungmarken auf derselben Seite schließen die Leiste, danach springt der Browser zum Ziel */
  leiste?.querySelectorAll('a[href*="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    e.preventDefault(); zu(false);
    requestAnimationFrame(() => { doc.querySelector(decodeURIComponent(url.hash))?.scrollIntoView(); history.pushState(null, '', url.hash); });
  }));
  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (leiste && !leiste.hidden) { zu(); return; }
      subs.forEach((s) => { if (!s.liste.hidden) { setSub(s, false); s.knopf.focus(); } });
      return;
    }
    if (e.key === 'Tab' && leiste && !leiste.hidden) {
      const f = [...panel.querySelectorAll('a[href], button')], first = f[0], last = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!panel.contains(doc.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });
  matchMedia('(min-width: 1021px)').addEventListener('change', (m) => { if (m.matches) zu(false); });
  matchMedia('(min-width: 861px)').addEventListener('change', (m) => { if (m.matches && !doc.querySelector('.r-kopf--eng')) zu(false); });
  addEventListener('pageshow', () => zu(false));

  /* FAQ (§4): höchstens eine Frage offen. Natives details[name]; Rückfall für Browser ohne Unterstützung */
  if (!('name' in HTMLDetailsElement.prototype)) {
    doc.querySelectorAll('.r-faq__liste').forEach((liste) => liste.addEventListener('toggle', (e) => {
      if (!e.target.open) return;
      liste.querySelectorAll('details[open]').forEach((d) => { if (d !== e.target) d.open = false; });
    }, true));
  }

  /* Formular (§14): Zeitfalle, Pflichtfelder mit Meldung, Versand per fetch, Danke-Ansicht. Ohne JS: kontakt.php leitet auf /danke/. */
  doc.querySelectorAll('form[data-r-form]').forEach((f) => {
    const ts = f.querySelector('[data-r-ts]'), seite = f.querySelector('[data-r-seite]');
    if (ts) ts.value = String(Date.now());
    if (seite) seite.value = location.pathname;
    const status = f.querySelector('.r-status'), btn = f.querySelector('button[type=submit]');
    const tel = f.dataset.rTelefon, telHref = f.dataset.rTelHref;
    const pflicht = [
      [f.querySelector('#r-name'), (v) => v.trim() !== ''],
      [f.querySelector('#r-email'), (v, el) => v.trim() !== '' && el.checkValidity()],
      [f.querySelector('#r-nachricht'), (v) => v.trim() !== ''],
    ].filter(([el]) => el);
    const pruefen = (el, ok) => {
      const gut = ok(el.value, el);
      el.setAttribute('aria-invalid', gut ? 'false' : 'true');
      const m = doc.getElementById(el.getAttribute('aria-describedby'));
      if (m) m.hidden = gut;
      return gut;
    };
    pflicht.forEach(([el, ok]) => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') pruefen(el, ok); }));
    const zeige = (html, ok) => { status.hidden = false; status.dataset.ok = ok ? '1' : '0'; status.innerHTML = html; status.focus(); };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const falsch = pflicht.filter(([el, ok]) => !pruefen(el, ok));
      if (falsch.length) { falsch[0][0].focus(); return; }
      btn.disabled = true;
      try {
        const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error('nicht gesendet');
        f.reset();
        f.querySelectorAll('.r-feld, .r-hinweis, .r-btn').forEach((el) => { el.hidden = true; });
        zeige(`<p><strong>Danke, Ihre Anfrage ist angekommen.</strong></p><p>Sie hören spätestens am nächsten Werktag von mir. Eilt es? Rufen Sie an: <a href="${telHref}">${tel}</a></p>`, true);
      } catch (_) {
        zeige(`<p>Das Senden hat leider nicht geklappt. Bitte rufen Sie mich an: <a href="${telHref}">${tel}</a></p>`, false);
      } finally { btn.disabled = false; }
    });
  });
})();
