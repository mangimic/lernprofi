/* ============================================================
   📋 PROBETEST DEUTSCHLAND (Sachkunde Klasse 4) – REINE Fachlogik.
   Stellt aus den Deutschland-Pools einen Test wie eine Klassenarbeit
   zusammen: nach den Punkten des Lernplans geordnet, je Punkt einige
   Aufgaben, dazu Hauptstädte zum Selberschreiben. Während des Tests
   gibt es keine Rückmeldung – die Auswertung zeigt je Lernplan-Punkt,
   was sitzt und wo sich Üben lohnt (keine Noten).
   Gleicher Seed → gleicher Test (Druck und Bildschirm passen zusammen).
   ============================================================ */
import { DL_DATEN, HAUPTSTAEDTE } from "./aufgaben/deutschland.js";
import { antwortOptionen } from "./aufgabenRunde.js";
import { diktatPruefen } from "./aufgaben/wochenwoerter.js";
import { rngAusSeed } from "./rng.js";

const pool = (key, mitLeicht = true) => [...(mitLeicht ? DL_DATEN[key].easy : []), ...DL_DATEN[key].hard];
// Wissenswertes nur „schwer“: Die leichten Aufgaben verraten die Antwort im Textabschnitt.
const KANDIDATEN = [...pool("sdnachbarn"), ...pool("sdlaender"), ...pool("sdnatur"), ...pool("sdwissen", false)];

/** Die Punkte des Lernplans – Reihenfolge = Reihenfolge im Test.
    `passt` wählt die Aufgaben aus den Pools, `feld` ist das Übungsfeld dazu. */
export const PROBE_THEMEN = [
  { key: "nachbarn", name: "Nachbarländer", feld: "sdnachbarn", mc: 3,
    passt: (a) => /Nachbar|grenzt im Norden|kleinste Nachbarland/.test(a.f) },
  { key: "laender", name: "Bundesländer & Hauptstädte", feld: "sdlaender", mc: 2, schreiben: 4,
    passt: (a) => DL_DATEN.sdlaender.easy.includes(a) || DL_DATEN.sdlaender.hard.includes(a) },
  { key: "meere", name: "Meere", feld: "sdnachbarn", mc: 2,
    passt: (a) => /Meere grenzen|An welchem Meer|Ebbe|In welches Meer/.test(a.f) },
  { key: "seen", name: "Die größten Seen", feld: "sdnatur", mc: 2,
    passt: (a) => /\bSee\b|Seen|Müritz|Chiemsee|Bodensee/.test(a.f) },
  { key: "fluesse", name: "Flüsse", feld: "sdnatur", mc: 2,
    passt: (a) => /Fluss|fließt/.test(a.f) && !/Meer/.test(a.f) },
  { key: "gebirge", name: "Gebirge & Berge", feld: "sdnatur", mc: 2,
    passt: (a) => /Gebirge|Berg|Zugspitze|Landschaft/.test(a.f) },
  { key: "zahlen", name: "Einwohner & Hauptstadt", feld: "sdwissen", mc: 3,
    passt: (a) => /Menschen leben|Einwohner|Hauptstadt von Deutschland|0,7 Millionen|83 Millionen|Steckbrief/.test(a.f) && !/Wie schreibt man das Bundesland/.test(a.f) },
  { key: "regierung", name: "Bundeskanzler & Wahl", feld: "sdwissen", mc: 2,
    passt: (a) => /Bundeskanzler|Bundestag|Bundesregierung|Regierung/.test(a.f) },
];

/** Alle Aufgaben, die zu einem Lernplan-Punkt passen. */
export function themaKandidaten(thema) {
  return KANDIDATEN.filter(thema.passt);
}

/** „von Hessen“, aber „vom Saarland“. */
export function vonLand(land) {
  return land === "Saarland" ? "vom Saarland" : `von ${land}`;
}

function mischen(liste, rng) {
  const a = liste.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Stellt einen Probetest zusammen: [{ nr, thema, themaName, feld, typ: "mc"|"schreiben", f, kontext?, r, optionen?, tipp }]. */
export function probetestErstellen(seed) {
  const rng = rngAusSeed(`probetest:${seed}`);
  const benutzt = new Set();
  // Gleiche Frage in zwei Pools (z. B. „ungefähr“) nur einmal
  const schluessel = (a) => a.f.replace("ungefähr ", "");
  const aufgaben = [];
  for (const t of PROBE_THEMEN) {
    let anzahl = 0;
    for (const a of mischen(themaKandidaten(t), rng)) {
      if (anzahl >= t.mc || benutzt.has(schluessel(a))) continue;
      benutzt.add(schluessel(a));
      anzahl++;
      aufgaben.push({
        thema: t.key, themaName: t.name, feld: t.feld, typ: "mc",
        f: a.f, kontext: a.kontext, r: a.r, optionen: antwortOptionen(a, rng), tipp: a.tipp,
      });
    }
    if (t.schreiben) {
      // Schreiben: keine Stadtstaaten (Antwort = Ländername) und kein Land, das schon als Auswahl-Frage kam
      const schreibbar = HAUPTSTAEDTE.filter((h) => h.land !== h.wort
        && !aufgaben.some((a) => a.f.endsWith(` ${h.land}?`)));
      for (const h of mischen(schreibbar, rng).slice(0, t.schreiben)) {
        aufgaben.push({
          thema: t.key, themaName: t.name, feld: "sdhauptschreiben", typ: "schreiben",
          f: `Schreibe die Hauptstadt ${vonLand(h.land)} auf.`, r: h.wort, tipp: h.regel,
        });
      }
    }
  }
  return aufgaben.map((a, i) => ({ ...a, nr: i + 1 }));
}

/** Ist eine Antwort richtig? (Schreiben: genau, Groß/klein zählt.) */
export function probeRichtig(aufgabe, antwort) {
  if (aufgabe.typ === "schreiben") return diktatPruefen(antwort, aufgabe.r).richtig;
  return antwort === aufgabe.r;
}

/** Freundliche Einordnung – bewusst ohne Noten. */
export function probeStufe(punkte, max) {
  const q = max ? punkte / max : 0;
  if (q >= 0.9) return { key: "super", titel: "Super vorbereitet! 🏆", text: "Du kannst fast alles. Schau dir nur die paar Aufgaben unten noch einmal an." };
  if (q >= 0.75) return { key: "gut", titel: "Gut vorbereitet! 🌟", text: "Das meiste sitzt. Üb noch kurz die Punkte mit dem Üben-Knopf." };
  if (q >= 0.5) return { key: "weg", titel: "Auf gutem Weg! 💪", text: "Die Hälfte hast du schon. Nimm dir die Punkte mit dem Üben-Knopf einzeln vor." };
  return { key: "start", titel: "Jetzt geht's los! 🚀", text: "Fang mit einem Punkt an und übe ihn, bis er sitzt. Dann den nächsten – Schritt für Schritt." };
}

/** Auswertung: Punkte gesamt, je Lernplan-Punkt und die falschen Aufgaben. */
export function probetestAuswerten(aufgaben, antworten) {
  const ergebnisse = aufgaben.map((a) => ({ ...a, antwort: antworten[a.nr] ?? "", richtig: probeRichtig(a, antworten[a.nr]) }));
  const punkte = ergebnisse.filter((e) => e.richtig).length;
  const themen = PROBE_THEMEN.map((t) => {
    const teil = ergebnisse.filter((e) => e.thema === t.key);
    const falsch = teil.filter((e) => !e.richtig);
    // Üben dort, wo die meisten Fehler lagen (Hauptstädte schreiben vs. Auswahl-Fragen)
    const feld = falsch.length && falsch.every((e) => e.typ === "schreiben") ? "sdhauptschreiben" : t.feld;
    return { key: t.key, name: t.name, punkte: teil.length - falsch.length, max: teil.length, feld };
  });
  return { punkte, max: aufgaben.length, stufe: probeStufe(punkte, aufgaben.length), themen, falsch: ergebnisse.filter((e) => !e.richtig) };
}
