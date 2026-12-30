/* Annuaire GREYPE : modules React + Framer Motion.
   Si ce script ne se charge pas, la page HTML d'origine reste complète et utilisable. */
(function () {
  if (!window.React || !window.ReactDOM || !window.Motion) return;
  var h = React.createElement, useState = React.useState, useEffect = React.useEffect, useRef = React.useRef;
  var motion = Motion.motion, AnimatePresence = Motion.AnimatePresence;
  var calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pause = false; // bouton en bas à gauche : vidéo et rangées
  var ressort = { type: "spring", stiffness: 380, damping: 28 };

  /* --- Menus : lus dans les liens HTML existants, une seule source --- */
  var zone = document.querySelector(".top-links");
  var liens = [].map.call(zone.querySelectorAll("a"), function (a) {
    return { href: a.getAttribute("href"), texte: a.textContent.trim(), ext: a.target === "_blank" };
  });
  var fiches = liens.filter(function (l) { return /^coordonnees\.html/.test(l.href); });
  var banque = liens.filter(function (l) { return /banque|rib/i.test(l.texte); });
  var autres = liens.filter(function (l) { return fiches.indexOf(l) < 0 && banque.indexOf(l) < 0; });

  function attrs(l) { return l.ext ? { href: l.href, target: "_blank", rel: "noopener noreferrer" } : { href: l.href }; }

  function Menu(p) {
    var ouvert = p.ouvert === p.id, ref = useRef(null);
    useEffect(function () {
      if (!ouvert) return;
      function dehors(e) { if (!ref.current.contains(e.target)) p.basculer(null); }
      function echap(e) { if (e.key === "Escape") { p.basculer(null); ref.current.querySelector("button").focus(); } }
      document.addEventListener("mousedown", dehors); document.addEventListener("keydown", echap);
      return function () { document.removeEventListener("mousedown", dehors); document.removeEventListener("keydown", echap); };
    }, [ouvert]);
    return h("div", { className: "menu", ref: ref },
      h(motion.button, { type: "button", className: "top-btn menu-btn", "aria-expanded": ouvert, whileHover: { scale: 1.05 }, whileTap: { scale: 0.96 },
        onClick: function () { p.basculer(ouvert ? null : p.id); } }, p.titre,
        h(motion.span, { className: "fleche", "aria-hidden": true, animate: { rotate: ouvert ? 180 : 0 } }, "▾")),
      h(AnimatePresence, null, ouvert && h(motion.div, { key: "m", className: "menu-liste" + (p.colonnes ? " deux" : ""),
        initial: { opacity: 0, y: -10, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -8, scale: 0.97, transition: { duration: 0.15 } }, transition: ressort },
        p.liens.map(function (l, i) {
          return h(motion.a, Object.assign({ key: l.href, initial: { opacity: 0, x: -10 }, animate: { opacity: 1, x: 0 }, transition: { delay: i * 0.025 } }, attrs(l)), l.texte);
        }))));
  }

  function Barre() {
    var o = useState(null);
    return h(motion.nav, { className: "barre-menus", "aria-label": "Documents GREYPE", initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.15 } },
      autres.map(function (l) { return h(motion.a, Object.assign({ key: l.href, className: "top-btn", whileHover: { scale: 1.05 }, whileTap: { scale: 0.96 } }, attrs(l)), l.texte); }),
      h(Menu, { id: "f", titre: "📄 Fiche société (" + fiches.length + " langues)", liens: fiches, colonnes: true, ouvert: o[0], basculer: o[1] }),
      h(Menu, { id: "b", titre: "🏦 Banque et RIB / Bank details", liens: banque, ouvert: o[0], basculer: o[1] }));
  }

  /* --- Standard ouvert / fermé, à l'heure de Paris --- */
  function etatStandard() {
    var o = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date()).forEach(function (x) { o[x.type] = x.value; });
    var m = +o.hour * 60 + +o.minute, we = o.weekday === "Sat" || o.weekday === "Sun";
    if (we) return [false, "Fermé, réouverture lundi à 8h"];
    if (m < 480) return [false, "Fermé, ouvre à 8h"];
    if (m < 720) return [true, "Ouvert jusqu'à 12h"];
    if (m < 810) return [false, "Pause, reprise à 13h30"];
    if (m < 990) return [true, "Ouvert jusqu'à 16h30"];
    return [false, o.weekday === "Fri" ? "Fermé, réouverture lundi à 8h" : "Fermé, réouverture demain à 8h"];
  }
  function Etat() {
    var s = useState(etatStandard);
    useEffect(function () { var t = setInterval(function () { s[1](etatStandard()); }, 30000); return function () { clearInterval(t); }; }, []);
    var ok = s[0][0];
    return h("span", { className: "etat " + (ok ? "ok" : "non"), role: "status" },
      h(motion.span, { className: "point", animate: ok && !calme ? { scale: [1, 1.5, 1], opacity: [1, 0.6, 1] } : {}, transition: { repeat: Infinity, duration: 1.8 } }), s[0][1]);
  }

  /* --- Recherche : filtre les cartes HTML existantes (cases à cocher conservées) --- */
  var cartes = [].slice.call(document.querySelectorAll("#team .card"));
  function net(t) { return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function Recherche() {
    var q = useState(""), n = useState(cartes.length);
    useEffect(function () {
      var saisie = net(q[0]).trim(), vus = 0;
      // un numéro tapé avec espaces ou points = un seul mot
      var mots = /^[+\d\s.]+$/.test(saisie) ? [saisie.replace(/[\s.]/g, "")] : saisie.split(/\s+/).filter(Boolean);
      cartes.forEach(function (c) {
        var txt = net(c.querySelector(".name").textContent + " " + c.querySelector(".role").textContent + " " + c.querySelector(".phone").textContent);
        var colle = txt.replace(/\s/g, ""); colle += " " + colle.replace("+33", "0"); // +33 6 ou 06
        var ok = mots.every(function (m) { return txt.indexOf(m) >= 0 || colle.indexOf(m) >= 0; }), cache = c.style.display === "none";
        c.style.display = ok ? "" : "none";
        if (ok) { vus++; if (cache && !calme) Motion.animate(c, { opacity: [0, 1], scale: [0.92, 1] }, { duration: 0.25 }); }
      });
      n[1](vus);
      document.getElementById("team").dispatchEvent(new Event("annuaire:filtre"));
    }, [q[0]]);
    return h("div", { className: "recherche" },
      h("input", { type: "search", value: q[0], placeholder: "🔍 Rechercher un nom, un poste, un numéro…", "aria-label": "Rechercher dans l'équipe", onChange: function (e) { q[1](e.target.value); } }),
      h(motion.span, { key: n[0], className: "compte", role: "status", initial: { scale: 1.25 }, animate: { scale: 1 } }, n[0] === 0 ? "Aucun résultat" : n[0] + (n[0] > 1 ? " personnes" : " personne")));
  }

  /* --- Rangée défilante de l'équipe (style Netflix) --- */
  function creerRangee(rang, cartes, nom) {
  /* Boucle sans fin : on fait tourner l'ordre des cartes (la première passe à la fin), sans copie pour l'équipe.
     dec = décalage virtuel en pixels, sans limite ; r = nombre de cartes déjà passées ; scrollLeft = dec - r * w */
  var N = cartes.length, liens = cartes.every(function (c) { return c.tagName === "A"; });
  var w = 0, max = 0, parPage = 1, dec = 0, r = 0, V = [], boucle = false, grille = false, pose = 0;
  var anim = null, reste = null, survol = false, tactile = 0, visible = false, avant = 0, surPage = function () {};

  // Rangées courtes (simples liens) : cartes répétées pour couvrir les grands écrans
  if (liens) {
    var large = Math.max(screen.width, innerWidth, 1920), besoin = Math.ceil(large / 230) + 3;
    for (var k = 0; rang.children.length < besoin; k++) {
      cartes.forEach(function (c) {
        var d = c.cloneNode(true); d.classList.add("copie"); d.setAttribute("aria-hidden", "true"); d.tabIndex = -1; rang.appendChild(d);
      });
    }
  }
  var toutes = [].slice.call(rang.children);

  function ecrire(x) { rang.scrollLeft = x; pose = rang.scrollLeft; }
  function mesurer() {
    toutes.forEach(function (c) { rang.appendChild(c); });
    V = toutes.filter(function (c) { return c.style.display !== "none"; }); r = 0;
    w = V.length > 1 ? V[1].offsetLeft - V[0].offsetLeft : rang.clientWidth;
    max = rang.scrollWidth - rang.clientWidth;
    parPage = Math.max(1, Math.floor((rang.clientWidth - 60) / w));
    boucle = !grille && w > 0 && max >= 2 * w;
  }
  function nbVues() { return liens ? N : V.length; }
  function page() {
    var n = nbVues(), i = Math.round(dec / w);
    return boucle ? Math.floor((((i % n) + n) % n) / parPage) : dec >= max - 8 ? pages() - 1 : Math.round(i / parPage);
  }
  function pages() { return grille || max < 10 ? 1 : boucle ? Math.ceil(nbVues() / parPage) : Math.ceil(max / (parPage * w) - 0.05) + 1; }
  function clavier() { return rang.querySelector(":focus-visible"); }
  function poser() {
    if (!boucle) { dec = Math.max(0, Math.min(max, dec)); ecrire(dec); surPage(); return; }
    if (!clavier()) {
      var but = Math.round((dec - max / 2) / w);
      while (r < but) { V.push(V.shift()); rang.appendChild(V[V.length - 1]); r++; }
      while (r > but) { V.unshift(V.pop()); rang.insertBefore(V[0], rang.firstChild); r--; }
    }
    ecrire(dec - r * w); surPage();
  }
  function arreter() { if (anim) { anim.stop(); anim = null; } reste = null; }
  function vers(but) {
    if (!boucle) but = Math.max(0, Math.min(max, but));
    arreter();
    if (calme) { dec = but; poser(); return; }
    reste = but;
    anim = Motion.animate(dec, but, { duration: 0.7, ease: [0.22, 0.8, 0.2, 1], onUpdate: function (v) { dec = v; poser(); },
      onComplete: function () { anim = null; reste = null; } });
  }
  function avancer(sens) {
    var depart = reste === null ? dec : reste, i = sens > 0 ? Math.floor(depart / w + 0.05) : Math.ceil(depart / w - 0.05);
    if (!boucle && sens > 0 && depart >= max - 8) return vers(0);
    vers((i + sens * parPage) * w);
  }
  function allerPage(p) {
    var n = nbVues(), i = Math.round(dec / w), cible = p * parPage;
    vers((boucle ? i + (((cible - i) % n) + n) % n : cible) * w);
  }
  function refaire() { arreter(); dec = 0; mesurer(); poser(); }

  // Geste de l'utilisateur (doigt, pavé tactile) : on suit, puis on réorganise les cartes une fois le geste fini
  var fin;
  rang.addEventListener("scroll", function () {
    if (grille || Math.abs(rang.scrollLeft - pose) < 2) return;
    arreter(); dec = rang.scrollLeft + r * w; pose = rang.scrollLeft; tactile = performance.now() + 2500; surPage();
    clearTimeout(fin); fin = setTimeout(poser, 160);
  }, { passive: true });
  rang.addEventListener("touchstart", function () { arreter(); tactile = Infinity; clearTimeout(fin); }, { passive: true });
  ["touchend", "touchcancel"].forEach(function (e) {
    rang.addEventListener(e, function () { tactile = performance.now() + 2500; clearTimeout(fin); fin = setTimeout(poser, 160); }, { passive: true });
  });
  rang.addEventListener("annuaire:filtre", refaire);
  var largeur = innerWidth;
  addEventListener("resize", function () { if (innerWidth !== largeur) { largeur = innerWidth; refaire(); } });

  // Avance lente et continue ; en pause au survol, au clavier, au doigt, hors écran ou avec le bouton pause
  function tic(t) {
    var dt = Math.min(50, t - avant); avant = t;
    if (visible) requestAnimationFrame(tic);
    if (calme || pause || !boucle || survol || reste !== null || t < tactile || clavier()) return;
    dec += dt * 0.035; poser();
  }
  new IntersectionObserver(function (e) {
    var v = e[e.length - 1].isIntersecting;
    if (v && !visible) { visible = true; avant = performance.now(); requestAnimationFrame(tic); }
    visible = v;
  }).observe(rang);

  function Defilement() {
    var s = useState({ page: 0, pages: 1, boucle: false }), tout = useState(false);
    useEffect(function () {
      surPage = function () {
        var p = page(), n = pages();
        s[1](function (a) { return a.page === p && a.pages === n && a.boucle === boucle ? a : { page: p, pages: n, boucle: boucle }; });
      };
      surPage();
    }, []);
    useEffect(function () {
      grille = tout[0]; rang.classList.toggle("rangee", !grille); refaire();
      if (grille && !calme) cartes.forEach(function (c, i) {
        if (c.style.display !== "none" && c.style.opacity !== "0") Motion.animate(c, { opacity: [0, 1] }, { duration: 0.45, delay: Math.min(i, 8) * 0.05 });
      });
    }, [tout[0]]);
    var p = s[0].page, n = s[0].pages, actif = !tout[0] && n > 1, bout = !s[0].boucle && p === n - 1;
    function fleche(sens) {
      return h(motion.button, { key: sens, type: "button", className: "fl " + (sens < 0 ? "g" : "d"), whileHover: { scale: 1.15 }, whileTap: { scale: 0.9 },
        initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 },
        "aria-label": nom + (sens < 0 ? " : précédent" : bout ? " : revenir au début" : " : suivant"),
        onClick: function () { avancer(sens); } }, sens < 0 ? "‹" : bout ? "↺" : "›");
    }
    return h(React.Fragment, null,
      h(AnimatePresence, null, actif && (s[0].boucle || p > 0) && fleche(-1), actif && fleche(1)),
      h("div", { className: "pied-rangee" },
        actif && h("div", { className: "points" }, Array.from({ length: n }, function (_, i) {
          return h("button", { key: i, type: "button", "aria-label": nom + ", page " + (i + 1) + " sur " + n, "aria-current": i === p, onClick: function () { allerPage(i); } },
            h(motion.span, { animate: { width: i === p ? 26 : 10, backgroundColor: i === p ? "#BE1622" : "#ffffff" } }));
        })),
        h(motion.button, { type: "button", className: "tout-voir", whileHover: { scale: 1.05 }, whileTap: { scale: 0.95 }, onClick: function () { tout[1](!tout[0]); } }, tout[0] ? "↔ Vue défilante" : "▦ Tout voir")));
  }
  var cadre = document.createElement("div"); cadre.className = "cadre-rangee";
  rang.insertAdjacentElement("beforebegin", cadre); cadre.appendChild(rang); rang.classList.add("rangee");
  cadre.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") survol = true; });
  cadre.addEventListener("pointerleave", function () { survol = false; });
  monter(apres(rang, "cmd-rangee"), Defilement);
  }

  /* --- Une carte par fiche société, tirée des liens du menu --- */
  var LANGUES = { fr: ["fr", "Français"], en: ["gb", "English"], es: ["es", "Español"], de: ["de", "Deutsch"], it: ["it", "Italiano"],
    nl: ["nl", "Nederlands"], pt: ["pt", "Português"], pl: ["pl", "Polski"], cs: ["cz", "Čeština"], sk: ["sk", "Slovenčina"] };
  function creerFiches() {
    var sec = document.createElement("div"); sec.className = "fiches-section fiches-societe";
    var h3 = document.createElement("h3"); h3.textContent = "📄 Fiches société"; sec.appendChild(h3);
    var g = document.createElement("div"); g.className = "fiches-grid"; sec.appendChild(g);
    fiches.forEach(function (l) {
      var code = l.href.split("lang=")[1], x = LANGUES[code]; if (!x) return;
      var a = document.createElement("a"); a.className = "fiche-soc"; a.href = l.href; a.lang = code;
      var im = document.createElement("img"); im.src = "assets/drapeaux/" + x[0] + ".svg"; im.alt = ""; im.draggable = false;
      var n = document.createElement("strong"); n.textContent = l.texte.replace(/^[^\p{L}]+/u, "");
      var s = document.createElement("span"); s.textContent = x[1];
      a.append(im, n, s); g.appendChild(a);
    });
    document.querySelector(".fiches-section").insertAdjacentElement("beforebegin", sec);
  }

  /* --- Pause de la vidéo --- */
  var video = document.querySelector(".fond-video");
  function BoutonVideo() {
    var j = useState(!calme);
    return h(motion.button, { type: "button", className: "btn-video", whileHover: { scale: 1.1 }, whileTap: { scale: 0.9 },
      "aria-label": j[0] ? "Mettre la vidéo et le défilement en pause" : "Relancer la vidéo et le défilement", title: j[0] ? "Pause" : "Relancer",
      onClick: function () { pause = j[0]; j[0] ? video.pause() : video.play(); j[1](!j[0]); } }, j[0] ? "❚❚" : "▶");
  }

  function monter(el, comp) {
    ReactDOM.createRoot(el).render(h(Motion.MotionConfig, { reducedMotion: "user" }, h(comp)));
  }
  function apres(ref, cls) { var d = document.createElement("div"); d.className = cls; ref.insertAdjacentElement("afterend", d); return d; }
  zone.innerHTML = ""; monter(zone, Barre);
  monter(apres(document.querySelector(".standard-section h3"), "etat-zone"), Etat);
  monter(apres(document.querySelector(".tools"), "recherche-zone"), Recherche);
  creerFiches();
  creerRangee(document.getElementById("team"), cartes, "Équipe");
  var cartesFiches = [];
  [].forEach.call(document.querySelectorAll(".fiches-section"), function (sec) {
    var g = sec.querySelector(".fiches-grid"), c = [].slice.call(g.children);
    c.forEach(function (x) { x.classList.add("card"); });
    sec.classList.add("defile"); cartesFiches = cartesFiches.concat(c);
    creerRangee(g, c, sec.querySelector("h3").textContent.replace(/^[^\p{L}]+/u, ""));
  });
  var bv = document.createElement("div"); document.body.appendChild(bv); monter(bv, BoutonVideo);

  /* --- Apparition au défilement --- */
  if (!calme) {
    Motion.animate(document.querySelector(".entete"), { opacity: [0, 1], y: [-24, 0] }, { duration: 0.6 });
    [].concat([document.querySelector(".standard-section")], cartes, cartesFiches).forEach(function (c, i) {
      if (!c || c.getBoundingClientRect().top < innerHeight) return;
      c.style.opacity = 0;
      var arret = Motion.inView(c, function () {
        Motion.animate(c, { opacity: [0, 1], y: [36, 0] }, { duration: 0.5, delay: (i % 4) * 0.07 }).then(function () { c.style.transform = ""; });
        arret();
      }, { amount: 0.1 });
    });
  }
})();
