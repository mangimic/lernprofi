/* ============================================================
   🧠 KNOBEL-ECKE – REINE Fachlogik (kein DOM, Zufall nur als Seed).
   Fünf Übungen fürs Merken, Vorstellen und Schlussfolgern (ab Klasse 3):
   gitter  Punkte im Gitter merken und aus dem Kopf nachtippen
   drehen  Muster im Kopf drehen (Vierteldrehung, halbe Drehung)
   logik   Logikrätsel mit Hinweisen (Daten: knobelLogik.js)
   reihen  Zahlenreihen: Regel finden, fehlende Zahl ergänzen
   salat   Buchstabensalat, zuerst mit den Lernwörtern der Woche
   Eine Runde ist kurz. Höchstens ein Fehler → nächste Stufe; zurück
   auf leichtere Stufen geht immer, abgestuft wird nie.
   ============================================================ */
import { rngAusSeed, mischen } from "./rng.js";
import { WOCHENWOERTER, satzMitLuecke } from "./aufgaben/wochenwoerter.js";
import { LOGIK_RAETSEL } from "./knobelLogik.js";

export const KNOBEL_ARTEN = [
  { key: "gitter", emoji: "👀", name: "Gitter merken", text: "Punkte anschauen, merken, nachtippen.", runde: 4, stufen: 6 },
  { key: "drehen", emoji: "🔄", name: "Muster drehen", text: "Wie sieht es nach dem Drehen aus?", runde: 5, stufen: 4 },
  { key: "logik", emoji: "🕵️", name: "Logikrätsel", text: "Hinweise lesen und kombinieren.", runde: 2, stufen: 3 },
  { key: "reihen", emoji: "🔢", name: "Zahlenreihen", text: "Finde die Regel und die fehlende Zahl.", runde: 5, stufen: 4 },
  { key: "salat", emoji: "🥗", name: "Buchstabensalat", text: "Sortiere die Buchstaben zu einem Wort.", runde: 5, stufen: 3 },
];
export const KNOBEL_FEHLER_ERLAUBT = 1;
export const knobelArt = (key) => KNOBEL_ARTEN.find((a) => a.key === key);

const zahl = (rng, von, bis) => von + Math.floor(rng() * (bis - von + 1));
const aus = (rng, liste) => liste[Math.floor(rng() * liste.length)];

/* ---------- 👀 Gitter merken ---------- */
export const GITTER_STUFEN = [
  { n: 3, punkte: 3 }, { n: 4, punkte: 4 }, { n: 4, punkte: 5 }, { n: 5, punkte: 6 }, { n: 5, punkte: 7 }, { n: 6, punkte: 9 },
];
function gitterAufgabe(stufe, rng) {
  const { n, punkte } = GITTER_STUFEN[stufe - 1];
  const felder = mischen(Array.from({ length: n * n }, (_, i) => i), rng).slice(0, punkte).sort((a, b) => a - b);
  return { n, felder };
}
/** Vergleich: getroffen, vergessen, zu viel. */
export function gitterPruefen(felder, getippt) {
  const treffer = felder.filter((f) => getippt.includes(f));
  const vergessen = felder.filter((f) => !getippt.includes(f));
  const zuviel = getippt.filter((f) => !felder.includes(f));
  return { richtig: vergessen.length === 0 && zuviel.length === 0, treffer, vergessen, zuviel };
}

/* ---------- 🔄 Muster drehen ---------- */
export const DREHUNGEN = {
  rechts: { viertel: 1, grad: 90, text: "eine Vierteldrehung nach rechts", tipp: "Merk dir eine Ecke: Was oben links war, ist jetzt oben rechts." },
  halb: { viertel: 2, grad: 180, text: "eine halbe Drehung", tipp: "Alles steht auf dem Kopf: Was oben links war, ist jetzt unten rechts." },
  links: { viertel: 3, grad: -90, text: "eine Vierteldrehung nach links", tipp: "Merk dir eine Ecke: Was oben links war, ist jetzt unten links." },
};
/** Dreht ein n×n-Muster (Liste zeilenweise) um `viertel` Vierteldrehungen nach rechts. */
export function drehe(muster, n, viertel) {
  let m = muster;
  for (let k = 0; k < viertel; k++) {
    const alt = m;
    m = alt.map((_, i) => alt[(n - 1 - (i % n)) * n + Math.floor(i / n)]);
  }
  return m;
}
export function spiegle(muster, n) {
  return muster.map((_, i) => muster[Math.floor(i / n) * n + (n - 1 - (i % n))]);
}
function drehAufgabe(stufe, rng) {
  const n = stufe <= 2 ? 2 : 3;
  const richtung = stufe % 2 === 1 ? "rechts" : aus(rng, ["rechts", "links", "halb"]);
  for (;;) {
    // 0 = leer, 1–4 = Farben; Stufe 1/2: vier Farben, Stufe 3/4: Figur aus zwei bzw. drei Farben
    const muster = n === 2 ? mischen([1, 2, 3, 4], rng)
      : mischen(stufe === 3 ? [1, 1, 1, 2, 2, 0, 0, 0, 0] : [1, 1, 2, 2, 3, 3, 0, 0, 0], rng);
    const richtig = drehe(muster, n, DREHUNGEN[richtung].viertel);
    // Falsche: die beiden anderen Drehungen und das Spiegelbild der richtigen
    const falsch = [1, 2, 3].filter((v) => v !== DREHUNGEN[richtung].viertel).map((v) => drehe(muster, n, v));
    const optionen = [richtig, ...falsch, spiegle(richtig, n)];
    // Symmetrische Muster ergeben gleiche Bilder → neu würfeln (auch gleich der Vorlage wäre verwirrend)
    if (new Set([muster, ...optionen].map((m) => m.join(""))).size !== 5) continue;
    return { n, muster, richtung, r: richtig.join(""), optionen: mischen(optionen, rng) };
  }
}

/* ---------- 🔢 Zahlenreihen ---------- */
function reihe(start, anzahl, schritt) {
  const z = [start];
  while (z.length < anzahl) z.push(schritt(z[z.length - 1], z.length - 1));
  return z;
}
const REIHEN_BAU = {
  plus: (rng) => { const d = zahl(rng, 2, 12); return { z: reihe(zahl(rng, 1, 30), 6, (x) => x + d), regel: `Immer +${d}.` }; },
  minus: (rng) => { const d = zahl(rng, 2, 9); return { z: reihe(zahl(rng, 50, 99), 6, (x) => x - d), regel: `Immer −${d}.` }; },
  plusGross: (rng) => { const d = zahl(rng, 3, 19) * 5; return { z: reihe(zahl(rng, 2, 40) * 5, 6, (x) => x + d), regel: `Immer +${d}.` }; },
  wechsel: (rng) => {
    const a = zahl(rng, 5, 12), b = zahl(rng, 1, a - 2);
    return { z: reihe(zahl(rng, 3, 30), 7, (x, i) => (i % 2 ? x - b : x + a)), regel: `Abwechselnd +${a} und −${b}.` };
  },
  luecke: (rng) => { const d = zahl(rng, 6, 25); return { z: reihe(zahl(rng, 4, 60), 6, (x) => x + d), regel: `Immer +${d}.`, stelle: zahl(rng, 2, 3) }; },
  wachsend: (rng) => {
    const k = zahl(rng, 1, 4);
    return { z: reihe(zahl(rng, 1, 20), 6, (x, i) => x + k + i), regel: `Der Schritt wächst: +${k}, +${k + 1}, +${k + 2} …` };
  },
  doppelt: (rng) => ({ z: reihe(zahl(rng, 2, 9), 6, (x) => x * 2), regel: "Immer das Doppelte (·2)." }),
  malMinus: (rng) => {
    // acht Zahlen: drei Mal-Schritte sind zu sehen, damit die Regel eindeutig ist
    const m = zahl(rng, 2, 3), b = zahl(rng, 1, 3);
    return { z: reihe(zahl(rng, 4, 7), 8, (x, i) => (i % 2 ? x - b : x * m)), regel: `Abwechselnd ·${m} und −${b}.` };
  },
  quadrat: (rng) => { const s = zahl(rng, 1, 5); return { z: Array.from({ length: 6 }, (_, i) => (s + i) ** 2), regel: `Quadratzahlen: ${s}·${s}, ${s + 1}·${s + 1}, ${s + 2}·${s + 2} …` }; },
  wachsendMinus: (rng) => {
    const k = zahl(rng, 2, 5);
    return { z: reihe(zahl(rng, 80, 150), 6, (x, i) => x - k - i), regel: `Der Schritt wächst: −${k}, −${k + 1}, −${k + 2} …` };
  },
  wechselLuecke: (rng) => ({ ...REIHEN_BAU.wechsel(rng), stelle: 4 }),
};
export const REIHEN_STUFEN = [
  ["plus", "minus"], ["plusGross", "wechsel", "luecke"], ["wachsend", "doppelt", "wechselLuecke"], ["malMinus", "quadrat", "wachsendMinus"],
];
function reihenAufgabe(stufe, rng, i) {
  const arten = REIHEN_STUFEN[stufe - 1];
  const art = arten[i % arten.length];
  const { z, regel, stelle = z.length - 1 } = REIHEN_BAU[art](rng);
  return { art, zahlen: z.map((x, k) => (k === stelle ? null : x)), r: z[stelle], regel };
}

/* ---------- 🥗 Buchstabensalat ---------- */
export const SALAT_WOERTER = [
  { wort: "Winter", satz: "Im ___ schneit es manchmal." },
  { wort: "Garten", satz: "Im ___ wachsen Tomaten." },
  { wort: "Wolke", satz: "Am Himmel zieht eine weiße ___ vorbei." },
  { wort: "Rakete", satz: "Die ___ fliegt zum Mond." },
  { wort: "Löffel", satz: "Die Suppe esse ich mit dem ___." },
  { wort: "Brücke", satz: "Über den Fluss führt eine ___." },
  { wort: "Kapitän", satz: "Der ___ steuert das Schiff." },
  { wort: "Frühling", satz: "Im ___ blühen die ersten Blumen." },
  { wort: "Computer", satz: "Mein ___ hat eine Maus und eine Tastatur." },
  { wort: "Bibliothek", satz: "In der ___ kann man Bücher ausleihen." },
  { wort: "Abenteuer", satz: "Die Nachtwanderung war ein echtes ___." },
  { wort: "Schatzkarte", satz: "Der Pirat sucht das X auf der ___." },
  { wort: "Gewitter", satz: "Beim ___ blitzt und donnert es." },
  { wort: "Leuchtturm", satz: "Der ___ zeigt den Schiffen nachts den Weg." },
  { wort: "Schlitten", satz: "Mit dem ___ sause ich den Berg hinunter." },
  { wort: "Taschenlampe", satz: "Im dunklen Keller hilft mir die ___." },
  { wort: "Regenschirm", satz: "Wenn es regnet, nehme ich den ___ mit." },
  { wort: "Schildkröte", satz: "Die ___ trägt ihren Panzer immer mit sich." },
];
const SALAT_LAENGEN = [[4, 7], [8, 9], [10, 99]];
/** Wörter einer Stufe – sortiert sich nach Länge, damit neue Wochenwörter von selbst einrücken. */
export function salatWoerter(stufe) {
  const [von, bis] = SALAT_LAENGEN[stufe - 1];
  const passt = (w) => w.wort.length >= von && w.wort.length <= bis;
  return {
    woche: WOCHENWOERTER.filter(passt).map((w) => ({ wort: w.wort, satz: satzMitLuecke(w), regel: w.regel, woche: true })),
    extra: SALAT_WOERTER.filter(passt),
  };
}
function salatRunde(stufe, rng, anzahl) {
  const { woche, extra } = salatWoerter(stufe);
  const w = mischen(woche, rng), e = mischen(extra, rng);
  const ausWoche = Math.min(w.length, Math.max(3, anzahl - e.length));
  const wahl = [...w.slice(0, ausWoche), ...e.slice(0, anzahl - ausWoche)];
  return mischen(wahl, rng).map((x) => {
    const fest = stufe === 1 ? 1 : 0; // Stufe 1: Der erste Buchstabe steht schon da
    const rest = [...x.wort].slice(fest);
    let buchstaben = mischen(rest, rng);
    while (buchstaben.join("") === rest.join("")) buchstaben = mischen(rest, rng);
    return { ...x, fest, buchstaben };
  });
}
/** Wie viele Buchstaben stimmen vom Wortanfang an? */
export function salatPruefen(wort, versuch) {
  const a = [...wort], b = [...versuch];
  let stimmt = 0;
  while (stimmt < a.length && a[stimmt] === b[stimmt]) stimmt++;
  return { richtig: versuch === wort, stimmt };
}

/* ---------- Runde und Stand ---------- */
/** Stellt eine Runde zusammen. `runden` = schon gespielte Runden dieser Übung (Logikrätsel wechseln der Reihe nach). */
export function knobelRunde(key, stufe, runden, seed) {
  const art = knobelArt(key);
  const st = Math.min(Math.max(1, stufe), art.stufen);
  const rng = rngAusSeed(`knobel:${key}:${st}:${runden}:${seed}`);
  if (key === "logik") {
    const liste = LOGIK_RAETSEL.filter((r) => r.stufe === st);
    return Array.from({ length: art.runde }, (_, i) => liste[(runden * art.runde + i) % liste.length]);
  }
  if (key === "salat") return salatRunde(st, rng, art.runde);
  const bau = { gitter: gitterAufgabe, drehen: drehAufgabe, reihen: reihenAufgabe }[key];
  const aufgaben = [], gesehen = new Set();
  while (aufgaben.length < art.runde) {
    const a = bau(st, rng, aufgaben.length);
    const schluessel = JSON.stringify(a.felder || a.muster || a.zahlen);
    if (gesehen.has(schluessel)) continue;
    gesehen.add(schluessel);
    aufgaben.push(a);
  }
  return aufgaben;
}

/** Säubert den gespeicherten Stand (für migrateData): je Übung { stufe, runden }. */
export function knobelStand(roh) {
  const s = roh && typeof roh === "object" ? roh : {};
  return Object.fromEntries(KNOBEL_ARTEN.map((a) => {
    const e = s[a.key] && typeof s[a.key] === "object" ? s[a.key] : {};
    return [a.key, {
      stufe: Number.isInteger(e.stufe) && e.stufe >= 1 && e.stufe <= a.stufen ? e.stufe : 1,
      runden: Number.isInteger(e.runden) && e.runden >= 0 ? e.runden : 0,
    }];
  }));
}

/** Nach einer Runde: höchstens ein Fehler auf der höchsten erreichten Stufe → eine Stufe weiter. */
export function knobelNachRunde(roh, key, gespielteStufe, fehler) {
  const stand = knobelStand(roh);
  const alt = stand[key];
  const aufgestiegen = fehler <= KNOBEL_FEHLER_ERLAUBT && gespielteStufe === alt.stufe && alt.stufe < knobelArt(key).stufen;
  return { stand: { ...stand, [key]: { stufe: alt.stufe + (aufgestiegen ? 1 : 0), runden: alt.runden + 1 } }, aufgestiegen };
}
