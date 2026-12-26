import { describe, it, expect } from "vitest";
import {
  KNOBEL_ARTEN, GITTER_STUFEN, DREHUNGEN, REIHEN_STUFEN, SALAT_WOERTER,
  drehe, spiegle, gitterPruefen, salatWoerter, salatPruefen, knobelRunde, knobelStand, knobelNachRunde,
} from "./knobeln.js";
import { LOGIK_RAETSEL, TIER_BILD, logikLoesungen, logikVerletzt, logikSetzen, logikVoll } from "./knobelLogik.js";
import { WOCHENWOERTER } from "./aufgaben/wochenwoerter.js";
import { leeresDokument, migrateData } from "./migrateData.js";
import { sucheIndex } from "./suche.js";

const SEEDS = Array.from({ length: 60 }, (_, i) => `s${i}`);

describe("🧠 Knobel-Ecke – Runden", () => {
  it("jede Übung und Stufe: volle Runde, gleicher Seed → gleiche Aufgaben, keine doppelt", () => {
    for (const a of KNOBEL_ARTEN) {
      for (let st = 1; st <= a.stufen; st++) {
        const r = knobelRunde(a.key, st, 0, "x");
        expect(r.length, `${a.key} ${st}`).toBe(a.runde);
        expect(new Set(r.map((x) => JSON.stringify(x))).size).toBe(a.runde);
        expect(knobelRunde(a.key, st, 0, "x")).toEqual(r);
      }
    }
    expect(knobelRunde("gitter", 3, 0, "x")).not.toEqual(knobelRunde("gitter", 3, 1, "x"));
  });
});

describe("👀 Gitter merken", () => {
  it("wächst mit und hat die richtige Anzahl Punkte", () => {
    GITTER_STUFEN.forEach((g, i) => {
      if (i) expect(g.punkte).toBeGreaterThan(GITTER_STUFEN[i - 1].punkte);
      for (const a of knobelRunde("gitter", i + 1, 0, "x")) {
        expect(a.n).toBe(g.n);
        expect(new Set(a.felder).size).toBe(g.punkte);
        expect(a.felder.every((f) => f >= 0 && f < g.n * g.n)).toBe(true);
      }
    });
  });
  it("vergleicht: getroffen, vergessen, zu viel", () => {
    expect(gitterPruefen([1, 4], [4, 1]).richtig).toBe(true);
    expect(gitterPruefen([1, 4], [4, 5])).toEqual({ richtig: false, treffer: [4], vergessen: [1], zuviel: [5] });
    expect(gitterPruefen([1], [1, 2]).richtig).toBe(false);
  });
});

describe("🔄 Muster drehen", () => {
  it("dreht richtig: oben links wandert nach oben rechts, unten rechts, unten links", () => {
    expect(drehe([1, 2, 3, 4], 2, 1)).toEqual([3, 1, 4, 2]);
    expect(drehe([1, 2, 3, 4], 2, 2)).toEqual([4, 3, 2, 1]);
    expect(drehe([1, 2, 3, 4], 2, 3)).toEqual([2, 4, 1, 3]);
    const m = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    expect(drehe(m, 3, 1)).toEqual([7, 4, 1, 8, 5, 2, 9, 6, 3]);
    expect(drehe(m, 3, 4)).toEqual(m);
    expect(spiegle(m, 3)).toEqual([3, 2, 1, 6, 5, 4, 9, 8, 7]);
  });
  it("vier verschiedene Bilder, genau eins richtig, die Vorlage ist nie dabei", () => {
    for (const s of SEEDS) for (let st = 1; st <= 4; st++) {
      for (const a of knobelRunde("drehen", st, 0, s)) {
        const bilder = a.optionen.map((o) => o.join(""));
        expect(new Set(bilder).size).toBe(4);
        expect(a.r).toBe(drehe(a.muster, a.n, DREHUNGEN[a.richtung].viertel).join(""));
        expect(bilder.filter((b) => b === a.r).length).toBe(1);
        expect(bilder).not.toContain(a.muster.join(""));
        if (st % 2) expect(a.richtung).toBe("rechts");
      }
    }
  });
});

describe("🕵️ Logikrätsel", () => {
  it("sechs Rätsel je Stufe, jedes Tier hat ein Bild", () => {
    for (const st of [1, 2, 3]) expect(LOGIK_RAETSEL.filter((r) => r.stufe === st).length).toBe(6);
    expect(new Set(LOGIK_RAETSEL.map((r) => r.id)).size).toBe(18);
    for (const r of LOGIK_RAETSEL) {
      expect(r.tiere.every((t) => TIER_BILD[t]), r.id).toBe(true);
      for (const m of r.merkmale) expect(new Set(m.werte).size, r.id).toBe(r.tiere.length);
    }
  });
  it("jedes Rätsel hat GENAU EINE Lösung, und kein Hinweis ist überflüssig", () => {
    for (const r of LOGIK_RAETSEL) {
      expect(logikLoesungen(r).length, r.id).toBe(1);
      r.hinweise.forEach((h, i) => expect(logikLoesungen(r, i).length, `${r.id}: ${h.t}`).toBeGreaterThan(1));
    }
  });
  it("Merkmale im Text sind die Werte zum Antippen (kein Hinweis nennt ein fremdes Tier)", () => {
    for (const r of LOGIK_RAETSEL) for (const h of r.hinweise) {
      for (const t of Object.keys(TIER_BILD)) if (!r.tiere.includes(t)) expect(h.t).not.toMatch(new RegExp(`\\b${t}\\b`));
    }
  });
  it("drei Runden bringen alle sechs Rätsel einer Stufe", () => {
    for (const st of [1, 2, 3]) {
      const ids = [0, 1, 2].flatMap((runden) => knobelRunde("logik", st, runden, "x").map((r) => r.id));
      expect(new Set(ids).size).toBe(6);
    }
  });
  it("falsche Lösung zeigt den Hinweis, der nicht passt; ein Wert gehört nur einem Tier", () => {
    const r = LOGIK_RAETSEL[0];
    let z = {};
    z = logikSetzen(r, z, "fisch", "Fuchs", "Barsch");
    z = logikSetzen(r, z, "fisch", "Dachs", "Barsch");
    expect(z.fisch).toEqual({ Dachs: "Barsch" });
    z = logikSetzen(r, z, "fisch", "Fuchs", "Hecht");
    expect(logikVoll(r, z)).toBe(false);
    z = logikSetzen(r, z, "fisch", "Igel", "Karpfen");
    expect(logikVoll(r, z)).toBe(true);
    expect(logikVerletzt(r, z)).toEqual([1]);
    expect(logikVerletzt(r, logikLoesungen(r)[0])).toEqual([]);
    expect(logikSetzen(r, z, "fisch", "Igel", "Karpfen").fisch.Igel).toBeUndefined();
  });
});

describe("🔢 Zahlenreihen", () => {
  it("genau eine Lücke, nur ganze Zahlen ab 0, Regel passt zur Reihe", () => {
    for (const s of SEEDS) for (let st = 1; st <= 4; st++) {
      const runde = knobelRunde("reihen", st, 0, s);
      expect(new Set(runde.map((a) => a.art)).size).toBe(REIHEN_STUFEN[st - 1].length);
      for (const a of runde) {
        expect(a.zahlen.filter((z) => z === null).length).toBe(1);
        const z = a.zahlen.map((x) => (x === null ? a.r : x));
        expect(z.every((x) => Number.isInteger(x) && x >= 0 && x <= 10000), z.join()).toBe(true);
        const d = z.slice(1).map((x, i) => x - z[i]);
        if (["plus", "minus", "plusGross", "luecke"].includes(a.art)) {
          expect(new Set(d).size).toBe(1);
          expect(a.regel).toBe(`Immer ${d[0] > 0 ? "+" : "−"}${Math.abs(d[0])}.`);
        }
        if (a.art.startsWith("wechsel")) expect(a.regel).toBe(`Abwechselnd +${d[0]} und −${-d[1]}.`);
        if (a.art.startsWith("wechsel")) d.forEach((x, i) => expect(x).toBe(d[i % 2]));
        if (a.art === "doppelt") z.slice(1).forEach((x, i) => expect(x).toBe(2 * z[i]));
        if (a.art === "wachsend") d.slice(1).forEach((x, i) => expect(x).toBe(d[i] + 1));
        if (a.art === "wachsendMinus") d.slice(1).forEach((x, i) => expect(x).toBe(d[i] - 1));
        if (a.art === "quadrat") z.forEach((x) => expect(Number.isInteger(Math.sqrt(x))).toBe(true));
        if (a.art === "malMinus") {
          const m = z[1] / z[0];
          expect(z[7]).toBe(z[6] * m);
          expect(a.regel).toContain(`·${m} und −${z[1] - z[2]}`);
        }
      }
    }
  });
});

describe("🥗 Buchstabensalat", () => {
  it("jede Stufe hat genug Wörter, alle Wochenwörter kommen vor", () => {
    for (const st of [1, 2, 3]) {
      const { woche, extra } = salatWoerter(st);
      expect(woche.length + extra.length).toBeGreaterThanOrEqual(8);
      expect(extra.length).toBeGreaterThanOrEqual(5); // reicht auch, wenn eine Woche keine passenden Wörter hat
    }
    expect([1, 2, 3].flatMap((st) => salatWoerter(st).woche).length).toBe(WOCHENWOERTER.length);
  });
  it("Sätze haben eine Lücke und verraten das Wort nicht", () => {
    for (const w of [1, 2, 3].flatMap((st) => [...salatWoerter(st).woche, ...salatWoerter(st).extra])) {
      expect(w.satz.split("___").length, w.wort).toBe(2);
      expect(w.satz.toLowerCase()).not.toContain(w.wort.toLowerCase());
    }
    expect(new Set(SALAT_WOERTER.map((w) => w.wort)).size).toBe(SALAT_WOERTER.length);
  });
  it("gemischte Buchstaben ergeben genau das Wort und sind wirklich gemischt", () => {
    for (const s of SEEDS) for (const st of [1, 2, 3]) {
      const runde = knobelRunde("salat", st, 0, s);
      expect(runde.filter((a) => a.woche).length).toBeGreaterThanOrEqual(3);
      for (const a of runde) {
        expect(a.fest).toBe(st === 1 ? 1 : 0);
        expect([...a.buchstaben].sort()).toEqual([...a.wort].slice(a.fest).sort());
        expect(a.wort.slice(0, a.fest) + a.buchstaben.join("")).not.toBe(a.wort);
      }
    }
  });
  it("prüft und zählt, wie viele Buchstaben vom Anfang an stimmen", () => {
    expect(salatPruefen("Pinsel", "Pinsel")).toEqual({ richtig: true, stimmt: 6 });
    expect(salatPruefen("Pinsel", "Pinles")).toEqual({ richtig: false, stimmt: 3 });
  });
});

describe("Stand", () => {
  it("säubert den Stand und wandert durch migrateData", () => {
    expect(knobelStand(null).gitter).toEqual({ stufe: 1, runden: 0 });
    expect(knobelStand({ gitter: { stufe: 99, runden: -1 }, drehen: { stufe: 3, runden: 7 }, fremd: 1 }))
      .toEqual({ ...knobelStand(null), drehen: { stufe: 3, runden: 7 } });
    const d = leeresDokument("2026-12-26");
    d.lernstand.knobel = { logik: { stufe: 2, runden: 4 } };
    expect(migrateData(d, "2026-12-26").lernstand.knobel.logik).toEqual({ stufe: 2, runden: 4 });
    delete d.lernstand.knobel;
    expect(migrateData(d, "2026-12-26").lernstand.knobel).toEqual(knobelStand(null));
  });
  it("höchstens ein Fehler → nächste Stufe; leichtere Stufe üben ändert die Stufe nicht", () => {
    let e = knobelNachRunde(null, "logik", 1, 1);
    expect(e.aufgestiegen).toBe(true);
    expect(e.stand.logik).toEqual({ stufe: 2, runden: 1 });
    e = knobelNachRunde(e.stand, "logik", 1, 0);
    expect(e.stand.logik).toEqual({ stufe: 2, runden: 2 });
    e = knobelNachRunde(e.stand, "logik", 2, 2);
    expect(e.stand.logik.stufe).toBe(2);
    e = knobelNachRunde({ logik: { stufe: 3, runden: 9 } }, "logik", 3, 0);
    expect(e).toMatchObject({ aufgestiegen: false, stand: { logik: { stufe: 3, runden: 10 } } });
  });
  it("die Suche findet die Knobel-Ecke ab Klasse 3", () => {
    const d = leeresDokument("2026-12-26");
    const titel = (klasse) => sucheIndex({ ...d, profil: { ...d.profil, klasse } }, false).map((x) => x.titel);
    expect(titel(4)).toContain("Knobel-Ecke");
    expect(titel(2)).not.toContain("Knobel-Ecke");
  });
});
