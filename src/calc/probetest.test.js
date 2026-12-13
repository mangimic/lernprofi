import { describe, it, expect } from "vitest";
import {
  PROBE_THEMEN, themaKandidaten, probetestErstellen, probeRichtig, probeStufe, probetestAuswerten, vonLand,
} from "./probetest.js";
import { HAUPTSTAEDTE, DL_BEREICHE } from "./aufgaben/deutschland.js";
import { wozuSatz } from "./wozu.js";

const SEEDS = Array.from({ length: 40 }, (_, i) => `2026-12-13:${i}`);

describe("📋 Probetest Deutschland", () => {
  it("deckt alle Punkte des Lernplans ab – jeder Punkt hat genug Aufgaben", () => {
    expect(PROBE_THEMEN.map((t) => t.key)).toEqual(["nachbarn", "laender", "meere", "seen", "fluesse", "gebirge", "zahlen", "regierung"]);
    for (const t of PROBE_THEMEN) {
      // mindestens doppelt so viele Kandidaten wie gebraucht → ein neuer Test bringt andere Aufgaben
      expect(themaKandidaten(t).length, t.key).toBeGreaterThanOrEqual(t.mc * 2);
      expect(DL_BEREICHE.some((b) => b.key === t.feld), t.feld).toBe(true);
    }
  });

  it("Themen-Filter greifen sauber (Meere ≠ Flüsse, keine Schreib-Fragen bei den Zahlen)", () => {
    const t = (k) => PROBE_THEMEN.find((x) => x.key === k);
    for (const a of themaKandidaten(t("fluesse"))) expect(a.f).toMatch(/Fluss|fließt/);
    for (const a of themaKandidaten(t("meere"))) expect(a.f).not.toMatch(/Welcher Fluss/);
    for (const a of themaKandidaten(t("zahlen"))) expect(a.f).not.toMatch(/Wie schreibt man das Bundesland/);
  });

  it("stellt 22 Aufgaben in Lernplan-Reihenfolge zusammen, ohne doppelte Fragen", () => {
    for (const seed of SEEDS) {
      const test = probetestErstellen(seed);
      expect(test.length).toBe(22);
      expect(test.map((a) => a.nr)).toEqual(test.map((_, i) => i + 1));
      const reihenfolge = PROBE_THEMEN.map((t) => t.key);
      const idx = test.map((a) => reihenfolge.indexOf(a.thema));
      expect(idx).toEqual([...idx].sort((x, y) => x - y));
      const fragen = test.map((a) => a.f.replace("ungefähr ", ""));
      expect(new Set(fragen).size, seed).toBe(fragen.length);
    }
  });

  it("Auswahl-Aufgaben haben die richtige Antwort genau einmal unter 3 Möglichkeiten", () => {
    for (const seed of SEEDS) {
      for (const a of probetestErstellen(seed).filter((x) => x.typ === "mc")) {
        expect(a.optionen.length).toBe(3);
        expect(a.optionen.filter((o) => o === a.r).length).toBe(1);
        expect(new Set(a.optionen).size).toBe(3);
      }
    }
  });

  it("4 Hauptstädte zum Schreiben: echte Landeshauptstädte, keine Stadtstaaten, kein Land doppelt gefragt", () => {
    for (const seed of SEEDS) {
      const test = probetestErstellen(seed);
      const schreiben = test.filter((a) => a.typ === "schreiben");
      expect(schreiben.length).toBe(4);
      for (const a of schreiben) {
        const h = HAUPTSTAEDTE.find((x) => x.wort === a.r);
        expect(h, a.r).toBeTruthy();
        expect(h.land).not.toBe(h.wort);
        expect(a.f).toBe(`Schreibe die Hauptstadt ${vonLand(h.land)} auf.`);
        expect(a.feld).toBe("sdhauptschreiben");
        // dasselbe Land kommt nicht auch noch als Auswahl-Frage
        expect(test.some((x) => x.typ === "mc" && x.f.endsWith(` ${h.land}?`))).toBe(false);
      }
    }
  });

  it("gleicher Seed → gleicher Test (Druck und Bildschirm passen), anderer Seed → anderer Test", () => {
    expect(probetestErstellen("a")).toEqual(probetestErstellen("a"));
    expect(probetestErstellen("a").map((x) => x.f)).not.toEqual(probetestErstellen("b").map((x) => x.f));
  });

  it("„vom Saarland“, sonst „von …“", () => {
    expect(vonLand("Saarland")).toBe("vom Saarland");
    expect(vonLand("Hessen")).toBe("von Hessen");
  });

  it("prüft Antworten: Auswahl genau, Schreiben mit Groß/klein", () => {
    const mc = { typ: "mc", r: "Die Spree" };
    expect(probeRichtig(mc, "Die Spree")).toBe(true);
    expect(probeRichtig(mc, "Die Elbe")).toBe(false);
    expect(probeRichtig(mc, undefined)).toBe(false);
    const s = { typ: "schreiben", r: "Wiesbaden" };
    expect(probeRichtig(s, "Wiesbaden")).toBe(true);
    expect(probeRichtig(s, " Wiesbaden ")).toBe(true);
    expect(probeRichtig(s, "wiesbaden")).toBe(false);
    expect(probeRichtig(s, "Wießbarden")).toBe(false);
    expect(probeRichtig(s, "")).toBe(false);
  });

  it("Einordnung ohne Noten", () => {
    expect(probeStufe(22, 22).key).toBe("super");
    expect(probeStufe(20, 22).key).toBe("super");
    expect(probeStufe(17, 22).key).toBe("gut");
    expect(probeStufe(11, 22).key).toBe("weg");
    expect(probeStufe(5, 22).key).toBe("start");
    expect(probeStufe(0, 0).key).toBe("start");
    for (const k of [22, 17, 11, 0]) expect(probeStufe(k, 22).text).not.toMatch(/Note/);
  });

  it("wertet je Lernplan-Punkt aus und schickt zum passenden Übungsfeld", () => {
    const test = probetestErstellen("auswertung");
    const alleRichtig = Object.fromEntries(test.map((a) => [a.nr, a.r]));
    const voll = probetestAuswerten(test, alleRichtig);
    expect(voll.punkte).toBe(22);
    expect(voll.falsch).toEqual([]);
    expect(voll.themen.reduce((s, t) => s + t.max, 0)).toBe(22);
    expect(voll.themen.every((t) => t.punkte === t.max)).toBe(true);

    // Nur die geschriebenen Hauptstädte falsch → Üben im Schreib-Modul
    const schreibFalsch = { ...alleRichtig };
    for (const a of test.filter((x) => x.typ === "schreiben")) schreibFalsch[a.nr] = a.r.toLowerCase();
    const e1 = probetestAuswerten(test, schreibFalsch);
    expect(e1.punkte).toBe(18);
    const laender = e1.themen.find((t) => t.key === "laender");
    expect(laender).toMatchObject({ punkte: 2, max: 6, feld: "sdhauptschreiben" });

    // Eine Auswahl-Frage bei den Ländern falsch → Üben im Feld Bundesländer
    const mcFalsch = { ...alleRichtig };
    const ersteLand = test.find((x) => x.thema === "laender" && x.typ === "mc");
    mcFalsch[ersteLand.nr] = ersteLand.optionen.find((o) => o !== ersteLand.r);
    const e2 = probetestAuswerten(test, mcFalsch);
    expect(e2.themen.find((t) => t.key === "laender").feld).toBe("sdlaender");
    expect(e2.falsch.map((x) => x.nr)).toEqual([ersteLand.nr]);

    // Nichts beantwortet
    const leer = probetestAuswerten(test, {});
    expect(leer.punkte).toBe(0);
    expect(leer.falsch.length).toBe(22);
    expect(leer.stufe.key).toBe("start");
  });

  it("ist als Modul im Sachkunde-Menü und hat einen Wozu-Satz", () => {
    expect(DL_BEREICHE[0]).toMatchObject({ key: "sdprobetest", typ: "modul" });
    expect(wozuSatz("sdprobetest")).toBeTruthy();
  });
});
