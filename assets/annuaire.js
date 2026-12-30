/* Annuaire GREYPE : modules React + Framer Motion (version de test).
   Si ce script ne se charge pas, la page HTML d'origine reste complète et utilisable. */
(function () {
  if (!window.React || !window.ReactDOM || !window.Motion) return;
  var h = React.createElement, useState = React.useState, useEffect = React.useEffect, useRef = React.useRef;
  var motion = Motion.motion, AnimatePresence = Motion.AnimatePresence;
  var calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      h(Menu, { id: "b", titre: "🏦 Banque et RIB", liens: banque, ouvert: o[0], basculer: o[1] }));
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
  function Defilement() {
    var s = useState({ page: 0, pages: 1 }), tout = useState(false);
    var glisse = useRef(null), enCours = useRef(false);
    function mesurer() {
      if (enCours.current) return; // pendant un glissement, la page visée est déjà affichée
      var l = rang.clientWidth, max = rang.scrollWidth - l;
      var pages = max < 10 ? 1 : Math.ceil(max / pas() - 0.05) + 1;
      s[1]({ pages: pages, page: max < 10 ? 0 : rang.scrollLeft >= max - 8 ? pages - 1 : Math.min(pages - 2, Math.round(rang.scrollLeft / pas())) });
    }
    // un « écran » = le nombre de cartes entières visibles
    function pas() {
      var c = cartes.filter(function (x) { return x.style.display !== "none"; });
      if (c.length < 2) return rang.clientWidth;
      var w = c[1].offsetLeft - c[0].offsetLeft;
      return Math.max(1, Math.floor((rang.clientWidth - 60) / w)) * w;
    }
    function fini() { enCours.current = false; rang.style.scrollSnapType = ""; mesurer(); }
    function aller(p) {
      var but = Math.min(p * pas(), rang.scrollWidth - rang.clientWidth);
      if (glisse.current) glisse.current.stop();
      if (calme) { rang.scrollLeft = but; return; }
      enCours.current = true; s[1](function (v) { return { pages: v.pages, page: p }; });
      rang.style.scrollSnapType = "none"; // sinon l'aimantation freine l'animation
      glisse.current = Motion.animate(rang.scrollLeft, but, { duration: 0.7, ease: [0.22, 0.8, 0.2, 1],
        onUpdate: function (v) { rang.scrollLeft = v; }, onComplete: fini });
    }
    useEffect(function () { // un geste de l'utilisateur reprend la main
      function stop() { if (enCours.current) { glisse.current.stop(); fini(); } }
      rang.addEventListener("wheel", stop, { passive: true }); rang.addEventListener("touchstart", stop, { passive: true });
      return function () { rang.removeEventListener("wheel", stop); rang.removeEventListener("touchstart", stop); };
    }, []);
    useEffect(function () {
      var attente;
      function suivre() { cancelAnimationFrame(attente); attente = requestAnimationFrame(mesurer); }
      function filtre() { if (glisse.current) glisse.current.stop(); enCours.current = false; rang.style.scrollSnapType = ""; rang.scrollLeft = 0; suivre(); }
      rang.addEventListener("scroll", suivre, { passive: true });
      addEventListener("resize", suivre); rang.addEventListener("annuaire:filtre", filtre);
      mesurer();
      return function () { rang.removeEventListener("scroll", suivre); removeEventListener("resize", suivre); rang.removeEventListener("annuaire:filtre", filtre); };
    }, []);
    useEffect(function () {
      rang.classList.toggle("rangee", !tout[0]); rang.dispatchEvent(new Event("annuaire:filtre"));
      if (!calme) cartes.forEach(function (c, i) {
        if (c.style.display !== "none" && c.style.opacity !== "0") Motion.animate(c, { opacity: [0, 1], x: [tout[0] ? 0 : 70, 0] }, { duration: 0.45, delay: Math.min(i, 8) * 0.05 }).then(function () { c.style.transform = ""; });
      });
    }, [tout[0]]);
    var p = s[0].page, n = s[0].pages, actif = !tout[0] && n > 1;
    function fleche(sens) {
      return h(motion.button, { key: sens, type: "button", className: "fl " + (sens < 0 ? "g" : "d"), whileHover: { scale: 1.15 }, whileTap: { scale: 0.9 },
        initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 },
        "aria-label": nom + (sens < 0 ? " : précédent" : p === n - 1 ? " : revenir au début" : " : suivant"),
        onClick: function () { aller(sens > 0 && p === n - 1 ? 0 : p + sens); } }, sens < 0 ? "‹" : p === n - 1 ? "↺" : "›");
    }
    return h(React.Fragment, null,
      h(AnimatePresence, null, actif && p > 0 && fleche(-1), actif && fleche(1)),
      h("div", { className: "pied-rangee" },
        actif && h("div", { className: "points" }, Array.from({ length: n }, function (_, i) {
          return h("button", { key: i, type: "button", "aria-label": nom + ", page " + (i + 1) + " sur " + n, "aria-current": i === p, onClick: function () { aller(i); } },
            h(motion.span, { animate: { width: i === p ? 26 : 10, backgroundColor: i === p ? "#BE1622" : "#ffffff" } }));
        })),
        h(motion.button, { type: "button", className: "tout-voir", whileHover: { scale: 1.05 }, whileTap: { scale: 0.95 }, onClick: function () { tout[1](!tout[0]); } }, tout[0] ? "↔ Vue défilante" : "▦ Tout voir")));
  }

  var cadre = document.createElement("div"); cadre.className = "cadre-rangee";
  rang.insertAdjacentElement("beforebegin", cadre); cadre.appendChild(rang); rang.classList.add("rangee");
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
      "aria-label": j[0] ? "Mettre la vidéo de fond en pause" : "Lancer la vidéo de fond", title: j[0] ? "Pause de la vidéo" : "Lancer la vidéo",
      onClick: function () { j[0] ? video.pause() : video.play(); j[1](!j[0]); } }, j[0] ? "❚❚" : "▶");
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
