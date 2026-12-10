import { describe, it, expect } from "vitest";
import {
  WOCHENWOERTER, WOCHEN_TAGE, WOCHE_DATEN, WOCHE_BEREICHE,
  diktatPruefen, diktatVergleich, diktatListe, diktatSprechText, satzMitLuecke,
} from "./aufgaben/wochenwoerter.js";
import { poolGesund } from "./aufgabenRunde.js";
import { rngAusSeed } from "./rng.js";
import { bereicheFuerKlasse, faecherFuerKlasse } from "./klassen.js";
import { gruppeVonFeld } from "./uebenGruppen.js";
import { WOZU } from "./wozu.js";

describe("📝 Wörter der Woche", () => {
  it("15 Lernwörter (je 5 an Montag, Mittwoch, Donnerstag), alle verschieden", () => {
    expect(WOCHENWOERTER).toHaveLength(15);
    for (const t of WOCHEN_TAGE) expect(WOCHENWOERTER.filter((w) => w.tag === t), t).toHaveLength(5);
    expect(new Set(WOCHENWOERTER.map((w) => w.wort)).size).toBe(15);
  });

  it("jedes Wort: Satz enthält das Wort genau so, Strategie da, Fehlschreibungen echt falsch und verschieden", () => {
    for (const w of WOCHENWOERTER) {
      expect(w.satz, w.wort).toContain(w.wort);
      expect(satzMitLuecke(w), w.wort).not.toContain(w.wort);
      expect(satzMitLuecke(w)).toContain("___");
      expect(w.regel.length, w.wort).toBeGreaterThan(20);
      const falsche = [...w.falsch, ...w.falsch2];
      expect(falsche).toHaveLength(4);
      expect(new Set(falsche).size, w.wort).toBe(4);
      expect(falsche, w.wort).not.toContain(w.wort);
      expect(diktatSprechText(w)).toBe(`${w.wort}. ${w.satz} ${w.wort}.`);
    }
  });

  it("Übungs-Pool ist gesund: leicht = jedes Wort, schwer = Lückensätze + Strategie-Fragen", () => {
    const pool = WOCHE_DATEN.wochenwort;
    expect(poolGesund(pool)).toBe(true);
    expect(pool.easy.map((a) => a.r)).toEqual(WOCHENWOERTER.map((w) => w.wort));
    expect(pool.hard.length).toBeGreaterThanOrEqual(15 + 5);
    expect(pool.hard.filter((a) => a.kontext?.includes("___"))).toHaveLength(15);
  });

  it("Diktat prüft genau – Groß/klein zählt, mit freundlichem Hinweis", () => {
    expect(diktatPruefen("Honigglas", "Honigglas")).toEqual({ richtig: true, hinweis: "" });
    expect(diktatPruefen("  Honigglas ", "Honigglas").richtig).toBe(true);
    expect(diktatPruefen("Honiglas", "Honigglas")).toEqual({ richtig: false, hinweis: "" });
    expect(diktatPruefen("honigglas", "Honigglas").hinweis).toContain("groß");
    expect(diktatPruefen("Niemand", "niemand").hinweis).toContain("klein");
    expect(diktatPruefen("", "niemand").richtig).toBe(false);
  });

  it("Vergleich markiert die Fehlerstelle", () => {
    const fehler = (e, w) => diktatVergleich(e, w).filter((b) => !b.ok).map((b) => b.z).join("");
    expect(fehler("Honiglas", "Honigglas")).toBe("g");
    expect(fehler("Pinsel", "Pinsel")).toBe("");
    expect(fehler("Verwandschaft", "Verwandtschaft")).toBe("t");
    expect(fehler("abhacken", "abhaken")).toBe("k"); // c zu viel → die Stelle daneben
    expect(fehler("nimand", "niemand")).toBe("e");
    expect(diktatVergleich("x", "Pinsel").map((b) => b.z).join("")).toBe("Pinsel");
  });

  it("Diktat-Liste: Tag-Filter und gemischte, vollständige Reihenfolge", () => {
    const alle = diktatListe(null, rngAusSeed("a"));
    expect(alle.map((w) => w.wort).sort()).toEqual(WOCHENWOERTER.map((w) => w.wort).sort());
    expect(diktatListe("Mittwoch", rngAusSeed("b")).every((w) => w.tag === "Mittwoch")).toBe(true);
    expect(diktatListe(null, rngAusSeed("c")).map((w) => w.wort)).toEqual(diktatListe(null, rngAusSeed("c")).map((w) => w.wort));
  });

  it("in Klasse 3/4 unter Deutsch → Richtig schreiben (vorn), mit Wozu-Satz", () => {
    expect(WOCHE_BEREICHE.map((b) => b.key)).toEqual(["wochenwort", "wochendiktat"]);
    const keys = bereicheFuerKlasse(4).map((b) => b.key);
    expect(keys).toContain("wochenwort");
    expect(keys).toContain("wochendiktat");
    expect(gruppeVonFeld("wochenwort").felder.slice(0, 2)).toEqual(["wochenwort", "wochendiktat"]);
    expect(faecherFuerKlasse(4).find((f) => f.id === "deutsch").daten.wochenwort).toBe(WOCHE_DATEN.wochenwort);
    expect(WOZU.wochenwort && WOZU.wochendiktat).toBeTruthy();
  });
});
