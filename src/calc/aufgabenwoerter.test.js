import { describe, it, expect } from "vitest";
import {
  AUFGABENWOERTER, AW_AUFGABEN, AW_THEMEN, AW_RUNDE, AW_ARTEN, AW_VERLAUF, aufgabenwort, awListe, awWorte, awWill, awAntworten,
  awRunde, awStand, awNachRunde, awFortschritt, awSterne, awNaechster, awTrickGesehen, awKarteZiehen, awThemaWuerfeln, awKarteFertig,
} from "./aufgabenwoerter.js";
import { rngAusSeed } from "./rng.js";
import { leeresDokument, migrateData } from "./migrateData.js";
import { gruppeVonFeld } from "./uebenGruppen.js";
import { bereicheFuerKlasse } from "./klassen.js";
import { WOZU } from "./wozu.js";

const WOERTER = ["nenne", "beschreibe", "erklaere", "begruende", "vergleiche"];
const THEMEN = ["tiere", "natur", "schule", "sport", "technik", "alltag"];
const uebung = AW_AUFGABEN.filter((a) => a.modus.includes(2));
const karten = AW_AUFGABEN.filter((a) => a.modus.includes(3));

describe("Aufgabenwörter: Inhalte", () => {
  it("fünf Wörter, je eigene Farbe (Token), eigenes Symbol und Satzanfang", () => {
    expect(AUFGABENWOERTER.map((w) => w.key)).toEqual(WOERTER);
    for (const feld of ["farbe", "symbol", "will", "kurz"]) expect(new Set(AUFGABENWOERTER.map((w) => w[feld])).size, feld).toBe(5);
    for (const w of AUFGABENWOERTER) {
      expect(w.farbe).toMatch(/^var\(--/);
      expect(w.anfang.length).toBeGreaterThan(0);
    }
    expect(AW_THEMEN.map((t) => t.key)).toEqual(THEMEN);
  });

  it("alle Aufgaben tragen dieselben Felder; Kennungen und Aufgabentexte sind eindeutig", () => {
    const felder = ["antwort_arten", "antworten", "aufgabe", "aufgabenwort", "beispielantwort", "checkliste", "erklaerung", "id", "klasse", "modus", "richtige_antwort", "thema"];
    for (const a of AW_AUFGABEN) {
      expect(Object.keys(a).sort(), a.id).toEqual(felder);
      expect(WOERTER).toContain(a.aufgabenwort);
      expect(THEMEN).toContain(a.thema);
      expect([3, 4]).toContain(a.klasse);
    }
    expect(new Set(AW_AUFGABEN.map((a) => a.id)).size).toBe(AW_AUFGABEN.length);
    expect(new Set(AW_AUFGABEN.map((a) => a.aufgabe)).size).toBe(AW_AUFGABEN.length);
  });

  it("je Wort 8 Aufgaben für Modus 1 und 2 (alle Themen) und 6 Karten (jedes Thema genau einmal)", () => {
    for (const w of WOERTER) {
      const u = uebung.filter((a) => a.aufgabenwort === w);
      expect(u.length, w).toBe(8);
      expect(new Set(u.map((a) => a.thema)).size, w).toBe(6);
      expect(u.every((a) => a.modus.includes(1))).toBe(true);
      expect(karten.filter((a) => a.aufgabenwort === w).map((a) => a.thema), w).toEqual(THEMEN);
    }
  });

  it("das Aufgabenwort steht in jeder Aufgabe genau einmal, kein anderes Aufgabenwort daneben", () => {
    for (const a of AW_AUFGABEN) {
      const klein = awWorte(a).map((t) => t.rein.toLowerCase());
      for (const w of AUFGABENWOERTER) {
        expect(klein.filter((x) => x === w.wort.toLowerCase()).length, `${a.id}: ${w.wort}`).toBe(w.key === a.aufgabenwort ? 1 : 0);
      }
    }
  });

  it("Modus 2: drei verschiedene Antworten, GENAU EINE erfüllt das Aufgabenwort", () => {
    for (const a of uebung) {
      expect(new Set(a.antworten).size, a.id).toBe(3);
      expect(a.antworten.filter((x) => x === a.richtige_antwort).length, a.id).toBe(1);
      expect(a.antwort_arten.length, a.id).toBe(3);
      expect(a.antwort_arten.every((x) => AW_ARTEN[x]), a.id).toBe(true);
      expect(a.antwort_arten.map((x) => x === a.aufgabenwort), a.id).toEqual(a.antworten.map((x) => x === a.richtige_antwort));
      expect(a.erklaerung.length, a.id).toBeGreaterThan(20);
    }
  });

  it("„Erkläre“ und „Begründe“ stehen in Modus 2 nie gegeneinander; bei „Erkläre, wie …“ steht keine Beschreibung daneben", () => {
    for (const a of uebung) {
      if (a.aufgabenwort === "erklaere") expect(a.antwort_arten, a.id).not.toContain("begruende");
      if (a.aufgabenwort === "begruende") expect(a.antwort_arten, a.id).not.toContain("erklaere");
      if (/Erkläre, wie /.test(a.aufgabe)) expect(a.antwort_arten, a.id).not.toContain("beschreibe");
    }
  });

  it("die Form passt zum Wort: „Begründe“ nennt einen Grund, „Vergleiche“ Gleiches und Anderes, „Nenne“ bleibt kurz", () => {
    for (const a of AW_AUFGABEN) {
      const t = a.modus.includes(3) ? a.beispielantwort : a.richtige_antwort;
      if (a.aufgabenwort === "begruende") expect(t, a.id).toMatch(/\b(weil|denn)\b/);
      if (a.aufgabenwort === "vergleiche") { expect(t, a.id).toMatch(/\b[Bb]eide[nm]?\b/); expect(t, a.id).toMatch(/\bAber\b/); }
      if (a.aufgabenwort === "nenne") { expect(t.length, a.id).toBeLessThan(90); expect(t, a.id).not.toMatch(/\bweil\b/); }
      if (a.aufgabenwort === "beschreibe") expect(t, a.id).not.toMatch(/\b(weil|denn|deshalb)\b/);
    }
  });

  it("Karten haben Beispielantwort und drei Prüf-Fragen, alle Karten passen schon für Klasse 3", () => {
    for (const a of karten) {
      expect(a.klasse, a.id).toBe(3);
      expect(a.beispielantwort.length, a.id).toBeGreaterThan(10);
      expect(new Set(a.checkliste).size, a.id).toBe(3);
    }
  });

  it("kurze Sätze: höchstens 16 Wörter", () => {
    for (const a of AW_AUFGABEN) {
      for (const text of [a.aufgabe, a.beispielantwort, a.erklaerung, ...a.antworten, ...a.checkliste]) {
        for (const satz of text.split(/[.!?:]\s*/)) expect(satz.split(/\s+/).length, `${a.id}: ${satz}`).toBeLessThanOrEqual(16);
      }
    }
  });
});

describe("Aufgabenwörter: Modus 1 und 2", () => {
  it("awWorte zerlegt lückenlos und markiert genau das Aufgabenwort", () => {
    const a = { aufgabe: "Im Wald ist es still. Nenne, was du hörst!", aufgabenwort: "nenne" };
    const w = awWorte(a);
    expect(w.map((t) => t.text).join(" ")).toBe(a.aufgabe);
    expect(w.filter((t) => t.ziel).map((t) => t.text)).toEqual(["Nenne,"]);
  });

  it("„Was will die Aufgabe?“: drei Antworten, eine richtig, nichts Zweideutiges daneben", () => {
    for (const w of WOERTER) {
      for (let i = 0; i < 20; i++) {
        const o = awWill(w, rngAusSeed(`t${i}`));
        expect(new Set(o.map((x) => x.text)).size).toBe(3);
        expect(o.filter((x) => x.richtig).map((x) => x.key)).toEqual([w]);
        const falsch = o.filter((x) => !x.richtig).map((x) => x.key);
        if (w === "erklaere") expect(falsch.sort()).toEqual(["nenne", "vergleiche"]);
        if (w === "begruende" || w === "beschreibe") expect(falsch).not.toContain("erklaere");
      }
    }
  });

  it("awAntworten mischt, behält Art und richtige Antwort", () => {
    const a = uebung[0];
    const o = awAntworten(a, rngAusSeed("x"));
    expect(o.map((x) => x.text).sort()).toEqual([...a.antworten].sort());
    expect(o.filter((x) => x.richtig).map((x) => x.text)).toEqual([a.richtige_antwort]);
    expect(o.find((x) => x.richtig).art).toBe(a.aufgabenwort);
    const stellen = new Set(Array.from({ length: 30 }, (_, i) => awAntworten(a, rngAusSeed(`s${i}`)).findIndex((x) => x.richtig)));
    expect(stellen.size).toBe(3); // richtige Antwort steht nicht immer an derselben Stelle
  });

  it("ein Auftrag hat 5 verschiedene Aufgaben; ohne Fehler kommt jedes Wort einmal, Klasse 3 bekommt nur Klasse-3-Aufgaben", () => {
    expect(AW_RUNDE).toBe(5);
    for (const klasse of [3, 4]) for (const modus of [1, 2]) for (let i = 0; i < 15; i++) {
      const r = awRunde(modus, klasse, awStand(null), `s${i}`);
      expect(new Set(r.map((a) => a.id)).size).toBe(5);
      expect(new Set(r.map((a) => a.aufgabenwort)).size).toBe(5);
      if (klasse === 3) expect(r.every((a) => a.klasse === 3)).toBe(true);
    }
    expect(awListe(2, "nenne", 4).length).toBe(8);
  });

  it("falsch gelöste Wörter kommen zweimal dran, nie direkt hintereinander", () => {
    const stand = awNachRunde(awStand(null), 2, [{ wort: "vergleiche", ok: false }, { wort: "erklaere", ok: false }, { wort: "nenne", ok: true }]);
    for (let i = 0; i < 20; i++) {
      const r = awRunde(2, 3, stand, `s${i}`).map((a) => a.aufgabenwort);
      expect(r.filter((w) => w === "vergleiche").length).toBe(2);
      expect(r.filter((w) => w === "erklaere").length).toBe(2);
      r.forEach((w, k) => { if (k) expect(w).not.toBe(r[k - 1]); });
    }
  });

  it("die Aufgaben eines Worts wechseln, bis alle dran waren", () => {
    let stand = awStand(null);
    const gesehen = new Set();
    for (let i = 0; i < 12; i++) {
      const r = awRunde(1, 4, stand, `r${i}`);
      r.forEach((a) => gesehen.add(a.id));
      stand = awNachRunde(stand, 1, r.map((a) => ({ wort: a.aufgabenwort, ok: true })));
    }
    expect(gesehen.size).toBe(40);
  });

  it("Modus 2 beginnt mit anderen Aufgaben als Modus 1", () => {
    for (const klasse of [3, 4]) {
      const [eins, zwei] = [1, 2].map((m) => awRunde(m, klasse, awStand(null), "x"));
      for (const w of WOERTER) {
        const erste = (r) => r.find((a) => a.aufgabenwort === w).id;
        expect(erste(eins)).not.toBe(erste(zwei));
      }
    }
  });

  it("Fortschritt: die letzten 8 Aufgaben je Wort zählen", () => {
    let s = awStand(null);
    expect(awFortschritt(s, "nenne")).toEqual({ richtig: 0, von: AW_VERLAUF, geuebt: 0 });
    s = awNachRunde(s, 2, [{ wort: "nenne", ok: false }, { wort: "nenne", ok: true }]);
    expect(awFortschritt(s, "nenne")).toEqual({ richtig: 1, von: 8, geuebt: 2 });
    s = awNachRunde(s, 1, Array.from({ length: 8 }, () => ({ wort: "nenne", ok: true })));
    expect(awFortschritt(s, "nenne")).toEqual({ richtig: 8, von: 8, geuebt: 8 });
    expect(awFortschritt(s, "erklaere").geuebt).toBe(0);
  });
});

describe("Code-Knacker: Trick, Sterne, nächster Auftrag", () => {
  it("der Pizza-Trick zeigt jedes Wort am selben Thema und hält sich an die Regeln", () => {
    for (const w of AUFGABENWOERTER) {
      expect(w.trick.frage, w.key).toMatch(/Pizza/);
      expect(awWorte({ aufgabe: w.trick.frage, aufgabenwort: w.key }).filter((t) => t.ziel).length, w.key).toBe(1);
      expect(w.kurz.split(" ").length, w.key).toBeLessThanOrEqual(5);
    }
    expect(aufgabenwort("begruende").trick.antwort).toMatch(/weil/);
    expect(aufgabenwort("vergleiche").trick.antwort).toMatch(/Beide.*Aber/);
    for (const k of ["nenne", "beschreibe"]) expect(aufgabenwort(k).trick.antwort).not.toMatch(/weil|deshalb/i);
  });

  it("Sterne: 2, 4 und 6 richtige Antworten – ein Stern geht nie verloren", () => {
    const ok = (n, w = true) => Array.from({ length: n }, () => ({ wort: "nenne", ok: w }));
    let s = awStand(null);
    expect(awSterne(s)).toBe(0);
    s = awNachRunde(s, 1, ok(1)); expect(s.nenne.sterne).toBe(0);
    s = awNachRunde(s, 1, ok(1)); expect(s.nenne.sterne).toBe(1);
    s = awNachRunde(s, 2, ok(4)); expect(s.nenne.sterne).toBe(3);
    s = awNachRunde(s, 2, ok(8, false)); expect(s.nenne.sterne).toBe(3);
    expect(awSterne(s)).toBe(3);
    // Bestand von v0.96 ohne Sterne: aus dem Verlauf berechnet
    expect(awStand({ nenne: { letzte: [1, 1, 1, 1] } }).nenne.sterne).toBe(2);
  });

  it("es gibt immer EINEN klaren nächsten Auftrag: Trick, Code finden, Antwort prüfen, Karte, dann im Wechsel", () => {
    let s = awStand(null);
    expect(awNaechster(s)).toBe(0);
    s = awTrickGesehen(s); expect(awNaechster(s)).toBe(1);
    const runde = (m) => { s = awNachRunde(s, m, WOERTER.map((wort) => ({ wort, ok: true }))); };
    runde(1); expect(awNaechster(s)).toBe(2);
    runde(2); expect(awNaechster(s)).toBe(3);
    s = awKarteFertig(s, "nenne"); expect(awNaechster(s)).toBe(1);
    runde(1); expect(awNaechster(s)).toBe(2);
    expect(awStand(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});

describe("Aufgabenwörter: Karte und Würfel", () => {
  it("jede Karte lässt sich mit jedem Wurf spielen; schon gespielte Paare kommen erst nach allen anderen", () => {
    const rng = rngAusSeed("k");
    const gespielt = [];
    for (let i = 0; i < 30; i++) {
      const wort = awKarteZiehen(awStand(null), gespielt, rng);
      const a = awThemaWuerfeln(wort, gespielt, rng);
      expect(a.aufgabenwort).toBe(wort);
      expect(a.modus).toEqual([3]);
      expect(gespielt).not.toContain(a.id);
      gespielt.push(a.id);
    }
    expect(awThemaWuerfeln(awKarteZiehen(awStand(null), gespielt, rng), gespielt, rng)).toBeTruthy(); // danach geht es weiter
  });

  it("unsichere Wörter werden öfter gezogen", () => {
    const stand = awNachRunde(awStand(null), 2, Array.from({ length: 6 }, () => ({ wort: "begruende", ok: false })));
    const rng = rngAusSeed("oft");
    const n = Array.from({ length: 300 }, () => awKarteZiehen(stand, [], rng)).filter((w) => w === "begruende").length;
    expect(n).toBeGreaterThan(120);
  });

  it("eine fertige Karte wird gezählt, aber nicht bewertet", () => {
    const s = awKarteFertig(awStand(null), "nenne");
    expect(s.nenne.karten).toBe(1);
    expect(awFortschritt(s, "nenne").geuebt).toBe(0);
  });
});

describe("Aufgabenwörter: Einbindung", () => {
  it("Stand: leer, robust gegen Unsinn, übersteht das Migrieren", () => {
    expect(awStand("quatsch")).toEqual(awStand(null));
    expect(awStand({ nenne: { letzte: [1, 0, "x", 1], m1: -3, m2: 2.5, karten: "a" }, fremd: 1 }).nenne).toEqual({ letzte: [1, 0, 1], m1: 0, m2: 0, karten: 0, sterne: 1 });
    const d = leeresDokument("2026-12-26");
    expect(d.lernstand.aufgabenwoerter).toEqual(awStand(null));
    d.lernstand.aufgabenwoerter = awNachRunde(awStand(null), 2, [{ wort: "nenne", ok: true }]);
    expect(migrateData(d, "2026-12-26").lernstand.aufgabenwoerter).toEqual(d.lernstand.aufgabenwoerter);
    delete d.lernstand.aufgabenwoerter;
    expect(migrateData(d, "2026-12-26").lernstand.aufgabenwoerter).toEqual(awStand(null));
  });

  it("eigene Gruppe in Deutsch, nur Klasse 3 und 4, mit Sinn-Satz", () => {
    expect(gruppeVonFeld("aufgabenwoerter")).toMatchObject({ name: "Code-Knacker: Aufgaben verstehen", felder: ["aufgabenwoerter"] });
    for (const k of [1, 2, 3, 4]) expect(bereicheFuerKlasse(k).some((b) => b.key === "aufgabenwoerter"), `Klasse ${k}`).toBe(k >= 3);
    expect(WOZU.aufgabenwoerter).toBeTruthy();
    expect(aufgabenwort("erklaere").wort).toBe("Erkläre");
  });
});
