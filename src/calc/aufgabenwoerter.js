/* ============================================================
   🗝️ Aufgabenwörter – verstehen, was eine Aufgabe verlangt
   (Klasse 3/4). Alle Aufgaben liegen in aufgaben/aufgabenwoerter.json:
     modus [1,2]  Übungsaufgabe: Wort finden · passende Antwort wählen
     modus [3]    Karte: je Wort und Thema genau EINE geprüfte Aufgabe,
                  so ergibt jeder Wurf eine sinnvolle Aufgabe
   `antwort_arten` sagt, was jede Antwort tut (zählt auf, beschreibt …).
   Daraus kommt die Rückmeldung, und die Tests beweisen damit, dass
   genau eine Antwort das Aufgabenwort erfüllt.
   Rein: kein DOM, keine Uhr, Zufall nur als Parameter.
   ============================================================ */
import AUFGABEN from "./aufgaben/aufgabenwoerter.json";
import { mischen, rngAusSeed } from "./rng.js";

export const AW_AUFGABEN = AUFGABEN;
export const AW_RUNDE = 8;
export const AW_VERLAUF = 8; // so viele letzte Aufgaben zählen für den Fortschritt

export const AUFGABENWOERTER = [
  { key: "nenne", wort: "Nenne", farbe: "var(--see)", symbol: "📋", anfang: ["Das sind: …"],
    will: "Ich zähle kurz auf, ohne Erklärung.", verlangt: "Zähle kurz auf. Erklären musst du nichts." },
  { key: "beschreibe", wort: "Beschreibe", farbe: "var(--ok)", symbol: "🔍", anfang: ["Es sieht so aus: …", "Zuerst …, dann …"],
    will: "Ich sage genau, wie etwas aussieht oder abläuft.", verlangt: "Sag mit eigenen Worten, wie etwas ist oder abläuft." },
  { key: "erklaere", wort: "Erkläre", farbe: "var(--primaer)", symbol: "💡", anfang: ["Das ist so, weil …", "Dadurch …"],
    will: "Ich mache klar, wie oder warum etwas so ist.", verlangt: "Mach klar, wie oder warum etwas so ist." },
  { key: "begruende", wort: "Begründe", farbe: "var(--mohn)", symbol: "💬", anfang: ["Ich finde …, weil …"],
    will: "Ich nenne Gründe für eine Meinung oder Aussage.", verlangt: "Nenne Gründe für eine Meinung oder Aussage, zum Beispiel mit „weil“." },
  { key: "vergleiche", wort: "Vergleiche", farbe: "var(--flieder)", symbol: "⚖️", anfang: ["Beide … Aber …"],
    will: "Ich sage, was gleich ist und was anders ist.", verlangt: "Sag, was gleich ist UND was anders ist." },
];
const KEYS = AUFGABENWOERTER.map((w) => w.key);
export const aufgabenwort = (key) => AUFGABENWOERTER.find((w) => w.key === key);

export const AW_THEMEN = [
  { key: "tiere", name: "Tiere", symbol: "🐾" },
  { key: "natur", name: "Natur", symbol: "🌳" },
  { key: "schule", name: "Schule", symbol: "🎒" },
  { key: "sport", name: "Sport", symbol: "⚽" },
  { key: "technik", name: "Technik", symbol: "⚙️" },
  { key: "alltag", name: "Alltag", symbol: "🏠" },
];

/** Was eine Antwort tut – für die Rückmeldung „Diese Antwort …“. */
export const AW_ARTEN = {
  nenne: "zählt nur auf",
  beschreibe: "beschreibt",
  erklaere: "erklärt",
  begruende: "gibt einen Grund für eine Meinung an",
  vergleiche: "vergleicht",
  nur_unterschied: "sagt nur, was anders ist",
  nur_gemeinsam: "sagt nur, was gleich ist",
  nur_meinung: "sagt nur eine Meinung, ohne Grund",
};

/* Diese Bedeutungen liegen für Kinder (und im Alltag) zu nah beieinander –
   sie stehen bei „Was will die Aufgabe?“ nie gemeinsam zur Wahl. */
const ZU_NAH = { erklaere: ["beschreibe", "begruende"], beschreibe: ["erklaere"], begruende: ["erklaere"] };

/** Übungs-Aufgaben eines Worts, passend zur Klasse. */
export function awListe(modus, wort, klasse) {
  return AW_AUFGABEN.filter((a) => a.modus.includes(modus) && a.aufgabenwort === wort && a.klasse <= klasse);
}

/** Zerlegt die Aufgabe in antippbare Wörter: [{ text, rein, ziel }]. */
export function awWorte(aufgabe) {
  const ziel = aufgabenwort(aufgabe.aufgabenwort).wort.toLowerCase();
  return aufgabe.aufgabe.split(" ").map((text) => {
    const rein = text.replace(/[.,:;!?„“"]/g, "");
    return { text, rein, ziel: rein.toLowerCase() === ziel };
  });
}

/** „Was will die Aufgabe von dir?“ – drei Bedeutungen, eine richtig. */
export function awWill(wort, rng) {
  const andere = KEYS.filter((k) => k !== wort && !(ZU_NAH[wort] || []).includes(k));
  return mischen([wort, ...mischen(andere, rng).slice(0, 2)], rng)
    .map((key) => ({ key, text: aufgabenwort(key).will, richtig: key === wort }));
}

/** Die drei Antworten einer Aufgabe, gemischt. */
export function awAntworten(aufgabe, rng) {
  return mischen(aufgabe.antworten.map((text, i) => ({
    text, art: aufgabe.antwort_arten[i], richtig: text === aufgabe.richtige_antwort,
  })), rng);
}

/* ---------- Lernstand ---------- */
const zahl = (x) => (Number.isInteger(x) && x > 0 ? x : 0);

/** Sauberer Stand: je Wort { letzte: [1|0 …], m1, m2 (gespielte Aufgaben), karten }. */
export function awStand(roh) {
  const o = roh && typeof roh === "object" ? roh : {};
  return Object.fromEntries(KEYS.map((k) => {
    const w = o[k] && typeof o[k] === "object" ? o[k] : {};
    const letzte = Array.isArray(w.letzte) ? w.letzte.filter((x) => x === 0 || x === 1).slice(-AW_VERLAUF) : [];
    return [k, { letzte, m1: zahl(w.m1), m2: zahl(w.m2), karten: zahl(w.karten) }];
  }));
}

/** Trägt eine Runde ein. ergebnisse: [{ wort, ok }], ok = beim ersten Versuch. */
export function awNachRunde(stand, modus, ergebnisse) {
  const neu = awStand(stand);
  for (const { wort, ok } of ergebnisse) {
    neu[wort].letzte = [...neu[wort].letzte, ok ? 1 : 0].slice(-AW_VERLAUF);
    neu[wort][`m${modus}`] += 1;
  }
  return neu;
}

export function awKarteFertig(stand, wort) {
  const neu = awStand(stand);
  neu[wort].karten += 1;
  return neu;
}

export function awFortschritt(stand, wort) {
  const { letzte } = stand[wort];
  return { richtig: letzte.filter(Boolean).length, von: AW_VERLAUF, geuebt: letzte.length };
}

const fehler = (stand, wort) => stand[wort].letzte.filter((x) => x === 0).length;

/* ---------- Runde (Modus 1 und 2) ---------- */
/** Jedes Wort einmal, die übrigen Plätze an die unsicheren Wörter. */
function wortFolge(stand, rng) {
  const anzahl = Object.fromEntries(KEYS.map((k) => [k, 1]));
  const reihe = mischen(KEYS, rng); // löst Gleichstände zufällig auf
  for (let i = KEYS.length; i < AW_RUNDE; i++) {
    // Fehler je schon vergebenem Zusatzplatz; ohne Fehler: das am wenigsten geübte Wort
    const wert = (k) => fehler(stand, k) / anzahl[k] - (anzahl[k] - 1) / 100 - stand[k].letzte.length / 10000;
    const bestes = reihe.reduce((a, b) => (wert(b) > wert(a) ? b : a));
    anzahl[bestes] += 1;
  }
  // Reihenfolge: nie dasselbe Wort zweimal direkt hintereinander
  const folge = [];
  while (folge.length < AW_RUNDE) {
    const frei = reihe.filter((k) => anzahl[k] > 0 && k !== folge[folge.length - 1]);
    const meiste = Math.max(...frei.map((k) => anzahl[k]));
    const wahl = mischen(frei.filter((k) => anzahl[k] === meiste), rng)[0];
    anzahl[wahl] -= 1;
    folge.push(wahl);
  }
  return folge;
}

/** Acht Aufgaben. Je Wort geht es dort weiter, wo die letzte Runde aufhörte. */
export function awRunde(modus, klasse, stand, seed) {
  const rng = rngAusSeed(`aw:${modus}:${seed}`);
  const dran = Object.fromEntries(KEYS.map((k) => [k, stand[k][`m${modus}`]]));
  return wortFolge(stand, rng).map((wort) => {
    const liste = awListe(modus, wort, klasse);
    // Modus 2 startet versetzt, damit nicht dieselben Aufgaben wie in Modus 1 kommen
    return liste[(dran[wort]++ + (modus === 2 ? 3 : 0)) % liste.length];
  });
}

/* ---------- Karte und Würfel (Modus 3) ---------- */
const kartenVon = (wort) => AW_AUFGABEN.filter((a) => a.modus.includes(3) && a.aufgabenwort === wort);
const nochNeu = (liste, gespielt) => {
  const neu = liste.filter((a) => !gespielt.includes(a.id));
  return neu.length ? neu : liste;
};

/** Zieht ein Aufgabenwort; unsichere Wörter liegen öfter im Stapel. */
export function awKarteZiehen(stand, gespielt, rng) {
  const offen = KEYS.filter((k) => kartenVon(k).some((a) => !gespielt.includes(a.id)));
  const topf = (offen.length ? offen : KEYS).flatMap((k) => Array(1 + fehler(stand, k)).fill(k));
  return topf[Math.floor(rng() * topf.length)];
}

/** Würfelt das Thema und liefert die geprüfte Aufgabe zu Wort und Thema. */
export function awThemaWuerfeln(wort, gespielt, rng) {
  const liste = nochNeu(kartenVon(wort), gespielt);
  return liste[Math.floor(rng() * liste.length)];
}
