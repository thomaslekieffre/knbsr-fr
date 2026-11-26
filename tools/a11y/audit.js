// Audit RGAA/WCAG maison, exécuté DANS la page (aucune dépendance externe). Usage : coller le contenu dans la console,
// ou le stocker dans localStorage['audit'] puis `eval(localStorage.getItem('audit'))` sur chaque page. Renvoie un objet JSON.
(() => {
  const out = { url: location.pathname, title: document.title, lang: document.documentElement.lang, h1: [], headingSkips: [], landmarks: {}, navs: [], imgsSansAlt: [], controlesSansNom: [], idsDoublons: [], videos: [], contraste: [], petitTexte: [], tabindexPositif: [], blankSansRel: [], tablesSansEntete: 0, liHorsListe: 0, ariaCasses: [], boutonsDivs: [], liensVagues: [], champsSansLabel: [] };
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const bgOf = (el) => { const stack = []; let e = el; while (e) { const cs = getComputedStyle(e); const c = parse(cs.backgroundColor); if (cs.backgroundImage && cs.backgroundImage !== 'none') return null; if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } e = e.parentElement; } let base = { r: 255, g: 255, b: 255, a: 1 }; for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base); return base; };
  out.h1 = [...document.querySelectorAll('h1')].map((h) => h.textContent.trim().slice(0, 40));
  let prev = 0; document.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => { const l = +h.tagName[1]; if (prev && l > prev + 1) out.headingSkips.push(`${h.tagName} après h${prev} : ${h.textContent.trim().slice(0, 30)}`); prev = l; });
  ['header', 'nav', 'main', 'footer', 'aside', '[role=search]', '[role=banner]', '[role=contentinfo]'].forEach((s) => (out.landmarks[s] = document.querySelectorAll(s).length));
  out.navs = [...document.querySelectorAll('nav')].map((n) => n.getAttribute('aria-label') || n.getAttribute('aria-labelledby') || '(sans nom)');
  document.querySelectorAll('img').forEach((i) => { if (!i.hasAttribute('alt')) out.imgsSansAlt.push(i.src.slice(-40)); });
  document.querySelectorAll('a,button,[role=button],[role=link]').forEach((e) => { const name = (e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent || e.getAttribute('title') || '').toString().trim(); const alt = e.querySelector('img[alt]:not([alt=""])'); if (!name && !alt) out.controlesSansNom.push(e.outerHTML.slice(0, 90)); if (/^(ici|cliquez ici|lire la suite|en savoir plus|→|»|\.\.\.)$/i.test(name)) out.liensVagues.push(name); });
  document.querySelectorAll('input:not([type=hidden]),select,textarea').forEach((e) => { const ok = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.labels && e.labels.length) || e.closest('label'); if (!ok) out.champsSansLabel.push(e.outerHTML.slice(0, 90)); });
  const seen = new Map(); document.querySelectorAll('[id]').forEach((e) => seen.set(e.id, (seen.get(e.id) || 0) + 1)); seen.forEach((n, id) => { if (n > 1) out.idsDoublons.push(id); });
  document.querySelectorAll('video').forEach((v) => out.videos.push({ nom: v.getAttribute('aria-label'), controles: v.controls, loop: v.loop }));
  document.querySelectorAll('[tabindex]').forEach((e) => { if (+e.getAttribute('tabindex') > 0) out.tabindexPositif.push(e.outerHTML.slice(0, 60)); });
  document.querySelectorAll('a[target=_blank]').forEach((a) => { if (!/noopener/.test(a.rel)) out.blankSansRel.push(a.href); });
  document.querySelectorAll('table').forEach((t) => { if (!t.querySelector('th')) out.tablesSansEntete++; });
  document.querySelectorAll('li').forEach((li) => { const p = li.parentElement; if (!p || !/^(UL|OL|MENU)$/.test(p.tagName)) out.liHorsListe++; });
  document.querySelectorAll('[aria-controls],[aria-labelledby],[aria-describedby]').forEach((e) => ['aria-controls', 'aria-labelledby', 'aria-describedby'].forEach((a) => { const v = e.getAttribute(a); if (v && v.split(/\s+/).some((id) => !document.getElementById(id))) out.ariaCasses.push(`${a}=${v}`); }));
  document.querySelectorAll('div[onclick],span[onclick],[role=button]:not(button):not(a)').forEach((e) => { if (!e.hasAttribute('tabindex')) out.boutonsDivs.push(e.outerHTML.slice(0, 70)); });
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const checked = new Set(); let n;
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim(); if (!t) continue; const el = n.parentElement; if (!el || checked.has(el)) continue; checked.add(el);
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[aria-hidden=true]')) continue;
    const r = el.getBoundingClientRect(); if (r.width === 0 || r.height === 0) continue;
    const fg = parse(cs.color); const bg = bgOf(el); if (!fg || !bg) continue;
    const f2 = over(fg, bg); const L1 = lum(f2), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(cs.fontSize); const bold = parseInt(cs.fontWeight) >= 700; const large = size >= 24 || (size >= 18.66 && bold); const need = large ? 3 : 4.5;
    if (ratio < need) out.contraste.push(`${ratio.toFixed(2)} (${need}) ${cs.color} sur rgb(${[bg.r, bg.g, bg.b].map(Math.round)}) « ${t.slice(0, 28)} »`);
    if (size < 12) out.petitTexte.push(`${size}px « ${t.slice(0, 22)} »`);
  }
  out.contraste = [...new Set(out.contraste)].slice(0, 30); out.petitTexte = [...new Set(out.petitTexte)].slice(0, 10);
  for (const k of Object.keys(out)) { const v = out[k]; if (Array.isArray(v) && !v.length) delete out[k]; if (v === 0) delete out[k]; }
  return JSON.stringify(out);
})()
