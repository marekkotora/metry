// Nejblizsi misto a kolik metru k nemu zbyva. Poloha neopousti telefon, stranka nic nikam neposila.
const DOSAH = 50, HRUBE = 100;                       // metry: kdy jsem na miste, kdy uz je GPS moc nepresna
const DRUHY = ['hrad', 'rozhledna', 'vodopád', 'jezero', 'jeskyně nebo skála', 'vrchol', 'zkušební místo'];
// misto jen na zkousku GPS, do appky nepatri: obrys domu z OpenStreetMap (way 494581099), stejny zapis jako v mista.js
MISTA.push(["Hotel Kolibřík",6,4916288,1322588,[[3,-29,3,-4,5,7,-2,5,6,8,-5,9,1,4,-1,4,1,1,-2,3,3,4,-6,21,-5,-3,1,-1,-2,-2,-1,2,-2,-2,0,-1,-3,-2,3,-11,-1,0,1,-2,3,-12,5,-9,-5,-7,-8,14,-6,-9,0,-1,-1,-1,1,-2,0,-1,1,0,1,0,0,1,9,-15,1,2,2,-4,3,4]]]);
const $ = i => document.getElementById(i), R = Math.PI / 180;
const ikona = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), android = /Android/.test(navigator.userAgent);
const meritko = la => [111132.95 - 559.85 * Math.cos(2 * la * R), 111412.88 * Math.cos(la * R) - 93.5 * Math.cos(3 * la * R)];   // metru na stupen v teto sirce
const pis = (e, t) => { if (e.textContent !== t) e.textContent = t; };

// obrysy: rozdily -> body a polomer, do ktereho se cele misto vejde
const M = MISTA.map(([jmeno, d, a, b, o]) => {
  const m = { jmeno, d: [].concat(d), la: a / 1e5, lo: b / 1e5, r: 0 }, [ky, kx] = meritko(m.la);
  if (o) m.o = o.map(f => { let x = a, y = b; const V = []; for (let i = 0; i < f.length; i += 2) { x += f[i]; y += f[i + 1]; V.push([x / 1e5, y / 1e5]); m.r = Math.max(m.r, Math.hypot((x / 1e5 - m.la) * ky, (y / 1e5 - m.lo) * kx)); } return V; });
  return m;
});
function presne(m, la, lo, ky, kx) {                 // k bodu, nebo k nejblizsimu kousku obrysu; uvnitr 0
  if (!m.o) return Math.hypot((m.la - la) * ky, (m.lo - lo) * kx);
  let nej = Infinity, uvnitr = false;
  for (const V of m.o) {
    const kruh = V.length > 3 && V[0][0] === V[V.length - 1][0] && V[0][1] === V[V.length - 1][1];
    for (let i = 1; i < V.length; i++) {
      const ax = (V[i - 1][1] - lo) * kx, ay = (V[i - 1][0] - la) * ky, bx = (V[i][1] - lo) * kx, by = (V[i][0] - la) * ky, dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))); nej = Math.min(nej, Math.hypot(ax + t * dx, ay + t * dy));
      if (kruh && (ay > 0) !== (by > 0) && 0 < ax - ay * dx / dy) uvnitr = !uvnitr;
    }
  }
  return uvnitr ? 0 : nej;
}
function nejblizsi(la, lo, kolik) {
  const [ky, kx] = meritko(la), K = M.map(m => [Math.max(0, Math.hypot((m.la - la) * ky, (m.lo - lo) * kx) - m.r), m]).sort((a, b) => a[0] - b[0]), V = [];
  for (const [aspon, m] of K) { if (V.length >= kolik && aspon > V[kolik - 1].m) break; V.push({ m: presne(m, la, lo, ky, kx), kde: m }); V.sort((a, b) => a.m - b.m); }
  return V.slice(0, kolik);
}
const cislo = m => m < 1000 ? [String(Math.round(m)), 'm'] : [(m / 1000).toLocaleString('cs-CZ', { minimumFractionDigits: m < 9950 ? 1 : 0, maximumFractionDigits: m < 9950 ? 1 : 0 }), 'km'], text = m => cislo(m).join('\u00a0');
const druh = m => { const t = m.d.map(i => DRUHY[i]).join(' a '); return m.o && (m.d.includes(0) || m.d.includes(6)) ? t + ', měřeno od zdi' : m.o && m.d.includes(3) ? t + ', měřeno od břehu' : t; };

let hlidka = null, posledni = null, kdy = null;
const ukaz = co => { for (const i of ['uvod', 'hleda', 'chyba', 'mereni']) $(i).hidden = i !== co; };
function kresli(p) {
  posledni = p; kdy = new Date(); const { latitude: la, longitude: lo, accuracy: acc } = p.coords, N = nejblizsi(la, lo, 4), { m, kde } = N[0], hrube = acc > HRUBE, tu = m <= DOSAH && !hrube;
  ukaz('mereni'); $('mereni').className = tu ? 'tu' : hrube ? 'hrube' : ''; pis($('jmeno'), kde.jmeno); $('jmeno').className = kde.jmeno.length > 22 ? 'dl' : ''; pis($('druh'), druh(kde)); $('znacka').style.setProperty('--i', kde.d[0] % 6);
  const [c, j] = cislo(m), s = document.createElement('small'); s.textContent = j; $('cis').replaceChildren(c, s); $('cis').classList.toggle('del', c.length > 3);
  pis($('stav'), tu ? 'Jsi na místě' : hrube ? 'Zatím je to jen odhad' : m < 1000 ? `Stačí dojít na ${DOSAH} metrů, chybí ${text(m - DOSAH < 1 ? 1 : m - DOSAH)}` : `Stačí dojít na ${DOSAH} metrů`);
  pis($('gps'), !hrube ? `GPS se teď může plést o ${text(acc)}` : acc > 900 ? `Poloha se může plést o ${text(acc)}. Zapni v nastavení telefonu přesnou polohu.` : `Poloha se může plést o ${text(acc)}. Vyjdi pod otevřené nebe a chvíli počkej.`);
  $('dalsi').replaceChildren(...N.slice(1).map(q => { const li = document.createElement('li'), i = document.createElement('i'), b = document.createElement('b'), d = document.createElement('span'); i.className = 'zn'; i.style.setProperty('--i', q.kde.d[0] % 6); b.textContent = q.kde.jmeno; d.textContent = text(q.m); li.append(i, b, d); return li; }));
  paticka();
}
function chyba(e) {
  if (e.code === 1) {
    stop(); try { localStorage.removeItem('povoleno'); } catch { } ukaz('chyba'); pis($('chnad'), 'Telefon polohu nepovolil');
    pis($('chtext'), ikona ? 'Přesně tohle zkoušíme. Udělej prosím snímek obrazovky a pošli ho.' : 'Bez polohy nejde metry spočítat.');
    pis($('chrada'), iphone ? (ikona ? 'Pak zkus otevřít' : 'Otevři') + ' Nastavení, Soukromí a zabezpečení, Polohové služby. U Safari povol polohu při používání a zapni přesnou polohu.' : android ? (ikona ? 'Pak zkus otevřít' : 'Otevři') + ' Nastavení, Aplikace, Chrome, Oprávnění a povol polohu.' : 'Povol polohu v nastavení prohlížeče u téhle stránky.');
  } else if (!posledni) pis($('hledatext'), 'Zatím tě nevidím. Vyjdi pod otevřené nebe a chvíli počkej, zkouším to dál.');
}
function stop() { if (hlidka !== null) navigator.geolocation.clearWatch(hlidka); hlidka = null; }
function spust() {
  if (!('geolocation' in navigator) || !isSecureContext) { ukaz('chyba'); pis($('chnad'), 'Tady poloha nefunguje'); pis($('chtext'), 'Otevři stránku na telefonu přes adresu, která začíná https.'); pis($('chrada'), ''); return; }
  stop(); if (!posledni) ukaz('hleda');
  hlidka = navigator.geolocation.watchPosition(p => { try { localStorage.setItem('povoleno', '1'); } catch { } kresli(p); }, chyba, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}
let ulozeno = false;
function paticka() {
  const V = [ikona ? 'Spuštěno z ikony na ploše.' : 'Spuštěno v prohlížeči.']; if (ulozeno) V.push('Uloženo, půjde i bez signálu.'); if (kdy) V.push('Změřeno v ' + kdy.toLocaleTimeString('cs-CZ') + '.');
  pis($('odkud'), V.join(' '));
}
$('start').onclick = $('znovu').onclick = spust;
document.addEventListener('visibilitychange', () => { if (!document.hidden && hlidka !== null) spust(); });    // po navratu do appky se mereni rozjede znovu
if (!ikona && (iphone || android)) { $('plocha').hidden = false; pis($('navod'), iphone ? 'Ťukni na Sdílet (nebo na tři tečky a Sdílet) a vyber Přidat na plochu. Pak stránku spusť z ikony.' : 'Ťukni na tři tečky nahoře a vyber Přidat na plochu. Pak stránku spusť z ikony.'); }
paticka();
try { if (localStorage.getItem('povoleno')) spust(); } catch { }
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(async () => { ulozeno = !!await caches.match('mista.js'); paticka(); }).catch(() => { });
