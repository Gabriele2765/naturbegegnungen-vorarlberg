/* Naturbegegnungen mit Gabriele – kleines Verhalten der Website:
   Handy-Menü und der Weg mit den 5 Stationen (die kleine Wanderin). */
(function () {
  'use strict';

  // Handy-Menü auf- und zuklappen
  document.querySelectorAll('[data-menue-knopf]').forEach(function (knopf) {
    var menue = document.getElementById(knopf.getAttribute('aria-controls'));
    if (!menue) return;
    function schliessen() { knopf.setAttribute('aria-expanded', 'false'); menue.classList.remove('offen'); }
    knopf.addEventListener('click', function () {
      var offen = knopf.getAttribute('aria-expanded') === 'true';
      knopf.setAttribute('aria-expanded', String(!offen));
      menue.classList.toggle('offen', !offen);
    });
    menue.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', schliessen); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') schliessen(); });
  });

  // Termine: Jede Karte im Bereich „Termine“ trägt ihre Daten selbst
  // (data-termine="JJJJ-MM-TT ..." und data-art = welche Station).
  // Vergangene Karten werden ausgeblendet, die Stationen holen sich ihre nächsten Termine von hier.
  var TAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  var TAGE_LANG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var MONATE = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var heute = new Date(); heute.setHours(0, 0, 0, 0);
  var alleTermine = [];
  document.querySelectorAll('.termin[data-termine]').forEach(function (karte) {
    var kommend = 0;
    var ueberschrift = karte.querySelector('h3');
    var titel = ueberschrift ? ueberschrift.textContent.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim() : '';
    karte.getAttribute('data-termine').split(/\s+/).forEach(function (tag) {
      var t = tag.split('-');
      if (t.length !== 3) return;
      var d = new Date(+t[0], +t[1] - 1, +t[2]);
      if (d < heute) return;
      kommend++;
      alleTermine.push({ datum: d, art: karte.getAttribute('data-art'), id: karte.id, titel: titel,
        kurz: TAGE[d.getDay()] + ' ' + d.getDate() + '. ' + MONATE[d.getMonth()],
        lang: TAGE_LANG[d.getDay()] + ', ' + d.getDate() + '. ' + MONATE[d.getMonth()] });
    });
    if (kommend === 0) karte.hidden = true;
  });
  alleTermine.sort(function (x, y) { return x.datum - y.datum; });
  function termineFuer(art) { return alleTermine.filter(function (x) { return x.art === art; }).slice(0, 4); }

  // Der Weg mit den 5 Stationen
  var weg = document.getElementById('weg-linie');
  if (!weg) return;

  var ANGEBOTE = {
    wald: { ober: 'Station 1', name: 'Waldbaden', bald: 'in Vorbereitung', text: 'Waldbaden liegt mir sehr am Herzen. Ich nehme mir Zeit, um den richtigen, stillen Wald dafür zu finden. Wenn du dabei sein möchtest, sobald es losgeht, schreib mir gern eine E-Mail.' },
    kraeuter: { ober: 'Station 2', name: 'Kräuterwanderung', text: 'Viele Kräuter wachsen direkt vor unserer Haustür, wir sehen sie nur oft nicht. Auf meinen Kräuterwanderungen schauen wir genau hin: Du lernst die Pflanzen am Wegesrand kennen und erfährst, wie man sie in der Küche und im Alltag verwendet.', fakten: 'etwa 2½ bis 3 Stunden · 35 € pro Person · in kleiner Runde · Region Bludenz und Umgebung' },
    einzel: { ober: 'Station 3', name: 'Bergtour nur für dich', text: 'Eine Bergtour ganz ohne Gruppe: für dich allein oder für dich und einen lieben Menschen. Wir gehen im eigenen Tempo und genießen den Weg und die Aussicht in aller Ruhe. Erzähl mir, was du dir wünschst, und wir finden gemeinsam die passende Tour.', fakten: 'ca. 5 bis 6 Stunden · 350 € für 1 oder 2 Personen, zu zweit also nur 175 € pro Person · Termin nach Vereinbarung' },
    zeit: { ober: 'Station 4', name: 'Frauenwandern „Zeit für mich“', text: 'Achtsames Wandern nur für Frauen: ohne Zeitdruck, zum Durchatmen und Abschalten vom Alltag. Wir gehen in Ruhe, genießen die Natur, und eine kleine Achtsamkeits- oder Atemübung begleitet uns.', fakten: 'nur für Frauen · etwa 2½ bis 3 Stunden · 35 € pro Person' },
    berg: { ober: 'Station 5', name: 'Wandern und Bergwandern', text: 'Wandern ohne Stress und Eile, mit Genuss statt Gipfelsturm. Ob kurze Wege im Tal oder leichte Bergtouren: Wir haben Zeit zum Schauen, zum Rasten und für eine gute Jause.', fakten: 'Bergtouren: ca. 5 bis 6 Stunden · 75 € pro Person · in kleiner Gruppe · Mai bis Oktober' }
  };

  var wanderin = document.getElementById('wanderin');
  var innen = document.getElementById('wanderin-innen');
  var bein1 = document.getElementById('bein1');
  var bein2 = document.getElementById('bein2');
  var info = document.querySelector('.info');
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var L = weg.getTotalLength();

  function laengeBei(x, y) {
    var best = 0, bd = Infinity;
    for (var s = 0; s <= L; s += 1) {
      var p = weg.getPointAtLength(s), d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }
  var pos = 0, von = 0, ziel = 0, start = null, dauer = 1, laeuft = false, links = false, richtung = 1;
  function setze(s, phase) {
    var p = weg.getPointAtLength(s);
    var q = weg.getPointAtLength(Math.max(0, Math.min(L, s + richtung)));
    var dx = q.x - p.x;
    if (dx < -0.05) links = true; else if (dx > 0.05) links = false;
    var schwung = phase === null ? 1.2 : 3 * Math.sin(phase);
    var hub = phase === null ? 0 : -Math.abs(Math.sin(phase)) * 0.9;
    bein1.setAttribute('d', 'M-0.4 -8 L' + (-0.4 + schwung).toFixed(2) + ' 0');
    bein2.setAttribute('d', 'M-0.4 -8 L' + (-0.4 - schwung).toFixed(2) + ' 0');
    var nah = Math.max(0, 1 - Math.abs(ziel - s) / 25);
    wanderin.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + (p.y - 5 - 5 * nah + hub).toFixed(1) + ')');
    innen.setAttribute('transform', 'scale(' + (links ? -1.6 : 1.6) + ' 1.6)');
  }
  function schritt(t) {
    if (start === null) start = t;
    var u = Math.min(1, (t - start) / dauer);
    var e = 0.5 - 0.5 * Math.cos(Math.PI * u);
    pos = von + (ziel - von) * e;
    if (u < 1) { setze(pos, t / 1000 * 10); requestAnimationFrame(schritt); }
    else { laeuft = false; setze(pos, null); }
  }
  function geheZu(s) {
    richtung = s >= pos ? 1 : -1;
    if (ruhig) { pos = s; ziel = s; setze(pos, null); return; }
    von = pos; ziel = s; start = null;
    dauer = Math.min(3400, Math.max(700, Math.abs(ziel - von) / 0.17));
    if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); }
  }

  var stationen = Array.prototype.slice.call(document.querySelectorAll('.station'));
  var listeHTML = info.innerHTML;   // die Liste aller Angebote (steht direkt in der Seite, auch für Google)
  var waehlen = {};

  function listeAnbinden() {
    info.querySelectorAll('[data-ziel]').forEach(function (k) {
      k.addEventListener('click', function () { var w = waehlen[k.getAttribute('data-ziel')]; if (w) w(true); });
    });
  }
  function zurListe() {
    stationen.forEach(function (s) { s.classList.remove('aktiv'); s.setAttribute('aria-pressed', 'false'); });
    info.innerHTML = listeHTML;
    listeAnbinden();
    var erster = info.querySelector('[data-ziel]'); if (erster) erster.focus();
  }

  stationen.forEach(function (g) {
    var punkt = g.querySelector('.punkt');
    g._laenge = laengeBei(parseFloat(punkt.getAttribute('cx')), parseFloat(punkt.getAttribute('cy')));
    function waehle(ausListe) {
      stationen.forEach(function (s) { var an = s === g; s.classList.toggle('aktiv', an); s.setAttribute('aria-pressed', an ? 'true' : 'false'); });
      var a = ANGEBOTE[g.getAttribute('data-art')];
      info.innerHTML = '';
      var o = document.createElement('p'); o.className = 'info-ober'; o.textContent = a.ober;
      var n = document.createElement('p'); n.className = 'info-name'; n.textContent = a.name;
      if (a.bald) { var b = document.createElement('span'); b.className = 'bald'; b.textContent = a.bald; n.appendChild(b); }
      var t = document.createElement('p'); t.textContent = a.text;
      info.appendChild(o); info.appendChild(n); info.appendChild(t);
      if (a.fakten) { var f = document.createElement('p'); f.className = 'info-fakten'; f.textContent = a.fakten; info.appendChild(f); }
      var naechste = termineFuer(g.getAttribute('data-art'));
      if (naechste.length) {
        var tz = document.createElement('p'); tz.className = 'info-termine';
        var tk = document.createElement('strong'); tk.textContent = '📅 Nächste Termine: ';
        tz.appendChild(tk);
        naechste.forEach(function (x, i) {
          if (i) tz.appendChild(document.createTextNode(' · '));
          var ln = document.createElement('a'); ln.href = '#' + x.id; ln.textContent = x.kurz;
          ln.setAttribute('aria-label', x.lang + ': ' + x.titel); ln.title = x.titel;
          tz.appendChild(ln);
        });
        info.appendChild(tz);
      }
      var l = document.createElement('a'); l.className = 'info-link'; l.href = '#kontakt'; l.textContent = 'Fragen? Schreib mir gern →';
      info.appendChild(l);
      var z = document.createElement('button'); z.type = 'button'; z.className = 'info-zurueck'; z.textContent = '← Alle Angebote';
      z.addEventListener('click', zurListe);
      info.appendChild(z);
      if (ausListe === true) z.focus();
      geheZu(g._laenge);
    }
    waehlen[g.getAttribute('data-art')] = waehle;
    g.addEventListener('click', function () { waehle(false); });
    g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehle(false); } });
  });
  listeAnbinden();
  setze(0, null);
})();
