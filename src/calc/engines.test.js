import { describe, it, expect } from "vitest";
import { rngAusSeed, mischen } from "./rng.js";
import { STUFEN_NAMEN, leererFortschritt, stufenMax, stufenStart, aktiveStufe, rundeAbschliessen, stufenVorgabe } from "./stufen.js";
import { PAKET_GROESSE, paketWaehlen, antwortOptionen, antwortRichtig, poolGesund, stufenListe } from "./aufgabenRunde.js";
import { muenzenNachRunde, aufgabenZaehlen, heutigerTag, lernspur, MISSIONS_LAENGE } from "./lerntage.js";
import { MATHE_DATEN, MATHE_BEREICHE } from "./aufgaben/mathe.js";
import { HOEREN_DATEN } from "./aufgaben/hoeren.js";
import { SACH_DATEN, SACH_BEREICHE } from "./aufgaben/sachkunde.js";
import { GESCH_DATEN, ddPool, doppelPool, DEUTSCH_BEREICHE } from "./aufgaben/deutsch.js";
import { STARK_DATEN, STARK_SAETZE } from "./aufgaben/stark.js";
import { subjektPool, praedikatPool, gkPool } from "./aufgaben/saetze.js";
import { zeitPool, wortartenPool, faellePool, redePool, gwsPool, ZEIT_NAMEN, FALL_NAMEN } from "./aufgaben/deutschKonverter.js";
import { auswahlPruefen, tippenPoolGesund } from "./wortTippen.js";
import { KOMPASS_DEUTSCH_DATEN, KOMPASS_DEUTSCH_BEREICHE, LESEN_DATEN } from "./aufgaben/kompassDeutsch.js";
import { DEUTSCH_GRUPPEN, gruppeVonFeld, leoWahl } from "./uebenGruppen.js";
import { spielStartbar, muenzeEinloesen, blitzFragen, wurfWerten, fischFuerSerie, SEE_WUERFE } from "./spiele.js";

// Fiktive Fixtures – niemals echte Daten.
const HEUTE = "2026-01-15";
const POOL = {
  easy: [
    { f: "1+1=?", r: "2", x: ["1", "3"], tipp: "Zähle weiter." },
    { f: "2+2=?", r: "4", x: ["3", "5"], tipp: "Verdopple." },
  ],
  hard: [{ f: "12·12=?", r: "144", x: ["124", "142"], tipp: "12·10 + 12·2." }],
};
const POOL_OHNE_HARD = { easy: POOL.easy, hard: [] };

describe("rng", () => {
  it("gleicher Seed → gleiche Folge, Mischen verändert die Eingabe nicht", () => {
    const a = rngAusSeed("test"), b = rngAusSeed("test");
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    const liste = [1, 2, 3, 4, 5];
    const gemischt = mischen(liste, rngAusSeed(42));
    expect(liste).toEqual([1, 2, 3, 4, 5]);
    expect(gemischt.slice().sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("stufen", () => {
  it("Max und Start hängen am hard-Pool und der Klasse", () => {
    expect(stufenMax(POOL)).toBe(3);
    expect(stufenMax(POOL_OHNE_HARD)).toBe(2);
    expect(stufenStart(3, POOL)).toBe(1);
    expect(stufenStart(4, POOL)).toBe(2);
    expect(stufenStart(4, POOL_OHNE_HARD)).toBe(1);
  });

  it("fehlerfreie Runde schaltet frei, höchste Stufe gibt die Krone", () => {
    let f = leererFortschritt();
    expect(aktiveStufe(f, 3, POOL)).toBe(1);
    let erg = rundeAbschliessen(f, { fehler: 0, klasse: 3, pool: POOL });
    expect(erg.stufeNeu).toBe(true);
    expect(aktiveStufe(erg.fortschritt, 3, POOL)).toBe(2);
    erg = rundeAbschliessen(erg.fortschritt, { fehler: 2, klasse: 3, pool: POOL });
    expect(erg.stufeNeu).toBe(false); // mit Fehlern keine neue Stufe
    erg = rundeAbschliessen(erg.fortschritt, { fehler: 0, klasse: 3, pool: POOL });
    expect(aktiveStufe(erg.fortschritt, 3, POOL)).toBe(3);
    erg = rundeAbschliessen(erg.fortschritt, { fehler: 0, klasse: 3, pool: POOL });
    expect(erg.krone).toBe(true);
    expect(erg.fortschritt.runden).toBe(4);
  });

  it("Eltern-Vorgabe übersteuert, bleibt aber im Max", () => {
    expect(aktiveStufe(leererFortschritt(), 3, POOL, 3)).toBe(3);
    expect(aktiveStufe(leererFortschritt(), 3, POOL_OHNE_HARD, 3)).toBe(2);
    expect(STUFEN_NAMEN[1]).toBe("Aufwärmen");
  });

  it("stufenVorgabe: Feld schlägt Global, 0 heißt automatisch", () => {
    const e = { stufenVorgabe: { global: 2, felder: { subj: 1 } } };
    expect(stufenVorgabe(e, "subj")).toBe(1);
    expect(stufenVorgabe(e, "praed")).toBe(2);
    expect(stufenVorgabe({ stufenVorgabe: { global: 0, felder: {} } }, "subj")).toBe(0);
    expect(stufenVorgabe(undefined, "subj")).toBe(0);
  });
});

describe("aufgabenRunde", () => {
  it("Stufe 1 übt easy, Stufe 2 hard; Pakete rotieren", () => {
    expect(stufenListe(POOL, 1)).toBe(POOL.easy);
    expect(stufenListe(POOL, 2)).toBe(POOL.hard);
    const gross = { easy: Array.from({ length: 25 }, (_, i) => ({ f: `A${i}`, r: "r", x: ["a", "b"], tipp: "t" })), hard: [] };
    const r0 = paketWaehlen(gross, 1, 0), r1 = paketWaehlen(gross, 1, 1), r3 = paketWaehlen(gross, 1, 3);
    expect(r0.pakete).toBe(3);
    expect(r0.aufgaben.length).toBe(PAKET_GROESSE);
    expect(r1.paket).toBe(2);
    expect(r3.paket).toBe(1); // rotiert zurück zum Anfang
  });

  it("Optionen enthalten genau die 3 Antworten, Prüfung stimmt", () => {
    const a = POOL.easy[0];
    const o = antwortOptionen(a, rngAusSeed(1));
    expect(o.slice().sort()).toEqual(["1", "2", "3"]);
    expect(antwortRichtig(a, "2")).toBe(true);
    expect(antwortRichtig(a, "3")).toBe(false);
  });

  it("die echten Pools (Mathe 5 + Uhrzeit + 3 Mathekönner + 3 Rechenregeln · Sachkunde 6 + 4 Deutschland) sind gesund", () => {
    expect(MATHE_BEREICHE.length).toBe(12); // 5 Stamm + 🕐 muhr + 🏅 mk1x1/mkgesch/mkzr + ⚖️ mgleich/mklammer/mschriftmal
    expect(SACH_BEREICHE.length).toBe(12); // 6 Stamm + 🇩🇪 sdprobetest (Modul)/sdwissen/sdlaender/sdhauptschreiben (Modul)/sdnachbarn/sdnatur
    const sachPools = SACH_BEREICHE.filter((b) => b.typ !== "modul");
    expect(sachPools.length).toBe(10);
    for (const b of MATHE_BEREICHE) expect(poolGesund(MATHE_DATEN[b.key]), b.key).toBe(true);
    for (const b of sachPools) expect(poolGesund(SACH_DATEN[b.key]), b.key).toBe(true);
    for (const b of MATHE_BEREICHE) {
      expect(MATHE_DATEN[b.key].easy.length).toBeGreaterThanOrEqual(12);
      expect(MATHE_DATEN[b.key].hard.length).toBeGreaterThanOrEqual(12);
    }
    for (const b of sachPools) {
      expect(SACH_DATEN[b.key].easy.length).toBeGreaterThanOrEqual(10);
      expect(SACH_DATEN[b.key].hard.length).toBeGreaterThanOrEqual(10);
    }
  });

  it("keine Beschämungs-/Diagnosesprache in den Pools", () => {
    const alles = JSON.stringify(MATHE_DATEN) + JSON.stringify(SACH_DATEN)
      + JSON.stringify(GESCH_DATEN) + JSON.stringify(STARK_DATEN)
      + JSON.stringify(ddPool()) + JSON.stringify(doppelPool()) + JSON.stringify(KOMPASS_DEUTSCH_DATEN);
    expect(/ADHS|Störung|unmotiviert|Versager|dumm/i.test(alles)).toBe(false);
  });

  it("Deutsch-Pools: Geschichten-Werkstatt, dass/das und Doppel-Konverter sind gesund", () => {
    expect(DEUTSCH_BEREICHE.map((b) => b.key)).toEqual(["gesch", "dd", "doppel"]);
    expect(poolGesund(GESCH_DATEN)).toBe(true);
    const dd = ddPool();
    expect(poolGesund(dd)).toBe(true);
    expect(dd.easy.length).toBeGreaterThanOrEqual(20);
    // dass/das: Lösung und Alternative sind immer das Gegenpaar
    expect(dd.easy.every((a) => ["das", "dass"].includes(a.r)
      && a.x.length === 1 && a.x[0] === (a.r === "das" ? "dass" : "das")
      && a.f.includes("___"))).toBe(true);
    const dp = doppelPool();
    expect(poolGesund(dp)).toBe(true);
    expect(dp.easy.length).toBeGreaterThanOrEqual(24);
    // Doppel: die richtige Schreibweise ist länger als die falsche (Doppelbuchstabe)
    expect(dp.easy.every((a) => a.r.length === a.x[0].length + 1)).toBe(true);
  });

  it("🧭 Kompass-Training Deutsch: 6 Bereiche, gesunde Pools, Lese-Detektiv immer mit Textabschnitt", () => {
    expect(KOMPASS_DEUTSCH_BEREICHE.map((b) => b.key))
      .toEqual(["lesen", "strategie", "wortfam", "zusnomen", "steigern", "verbform"]);
    for (const b of KOMPASS_DEUTSCH_BEREICHE) {
      const pool = KOMPASS_DEUTSCH_DATEN[b.key];
      expect(poolGesund(pool), b.key).toBe(true);
      expect(pool.easy.length, b.key).toBeGreaterThanOrEqual(12);
      expect(pool.hard.length, b.key).toBeGreaterThanOrEqual(12);
      // Klasse 4 bekommt damit überall Stufe 2/3 (hard vorhanden)
      expect(stufenMax(pool), b.key).toBe(3);
    }
    // Lese-Detektiv: jede Aufgabe trägt ihren Textabschnitt – und fragt NUR zum Abschnitt
    for (const a of [...LESEN_DATEN.easy, ...LESEN_DATEN.hard]) {
      expect(typeof a.kontext).toBe("string");
      expect(a.kontext.length).toBeGreaterThan(80);
    }
  });

  it("🗂️ Übungs-Gruppen decken alle 24 Deutsch-Felder genau einmal ab; Leo wählt fair", () => {
    const alleFelder = DEUTSCH_GRUPPEN.flatMap((g) => g.felder);
    expect(alleFelder.length).toBe(new Set(alleFelder).size); // kein Feld doppelt
    expect([...alleFelder].sort()).toEqual([
      "aufgabenwoerter", "bericht", "dd", "doppel", "faelle", "gesch", "gk", "gws", "hoeren", "lesen", "praed", "rede", "satzglied",
      "steigern", "strategie", "subj", "verbform", "vorgang", "wa", "wochendiktat", "wochenwort", "wortfam", "zeit", "zusnomen",
    ]);
    expect(gruppeVonFeld("lesen").felder).toEqual(["lesen"]); // Ein-Feld-Gruppe startet direkt
    expect(gruppeVonFeld("mrechnen")).toBe(null);
    // Leo nimmt das Feld mit den wenigsten Runden, überspringt Module, rotiert bei Gleichstand per Reihenfolge
    const bereiche = [{ key: "a" }, { key: "b" }, { key: "m", typ: "modul" }, { key: "c" }];
    expect(leoWahl(bereiche, { a: { runden: 2 }, b: { runden: 1 }, c: { runden: 3 } }).key).toBe("b");
    expect(leoWahl(bereiche, { a: { runden: 1 } }).key).toBe("b"); // b hat 0 Runden
    expect(leoWahl(bereiche, {}).key).toBe("a"); // Gleichstand → erstes Feld
    expect(leoWahl([{ key: "m", typ: "modul" }], {})).toBe(null);
  });

  it("🖼️ Aufgaben-Bilder: jede bild-Angabe hat eine bekannte Art und gültige Felder", () => {
    const ARTEN = ["strahl", "folge", "mauer", "form", "buchstaben", "kaestchen", "wuerfelturm", "netz", "uhr", "kugeln", "rad", "balken", "striche", "schilder", "stromkreis", "kompassrose", "sonne", "dkarte", "wuerfel", "spielwuerfel", "laengen", "uhrplus", "malschrift"];
    const alle = [MATHE_DATEN, SACH_DATEN].flatMap((daten) =>
      Object.values(daten).flatMap((pool) => [...pool.easy, ...pool.hard]));
    const mitBild = alle.flatMap((a) => [a.bild, a.merkbild].filter(Boolean).map((b) => ({ ...b, f: a.f })));
    expect(mitBild.length).toBeGreaterThanOrEqual(70); // Mathe + Sachkunde sind illustriert
    expect(alle.filter((a) => a.merkbild).length).toBeGreaterThanOrEqual(12); // 🧠 Merk-Bilder nach der Antwort
    for (const b of mitBild) {
      const a = b;
      expect(ARTEN, a.f).toContain(b.art);
      if (b.art === "strahl") {
        expect(b.von).toBeLessThan(b.bis);
        expect((b.bis - b.von) % b.schritt, a.f).toBe(0); // Striche treffen die Ränder
        for (const t of [...(b.marken || []), ...(b.frage || [])]) {
          expect(t >= b.von && t <= b.bis, a.f).toBe(true);
        }
      }
      if (b.art === "folge") expect(b.zahlen.length).toBeGreaterThanOrEqual(3);
      if (b.art === "mauer") expect(b.reihe.length).toBeGreaterThanOrEqual(2);
      if (b.art === "uhr") expect(b.zeit, a.f).toMatch(/^\d{1,2}:\d{2}$/);
      if (b.art === "kugeln") expect(b.saecke.length).toBeGreaterThanOrEqual(1);
      if (b.art === "kaestchen") {
        for (const fig of b.figuren) expect(new Set(fig.map((z) => z.length)).size, a.f).toBe(1); // rechteckige Matrix
      }
      if (b.art === "schilder") {
        for (const sch of b.schilder) expect(["vorfahrt-achten", "stopp", "vorfahrtsstrasse", "ampel-rot", "zebrastreifen"], a.f).toContain(sch);
      }
      if (b.art === "dkarte") expect(["n", "no", "o", "so", "s", "sw", "w", "mitte"], a.f).toContain(b.punkt);
      if (b.art === "sonne") expect(["osten", "sueden", "westen"], a.f).toContain(b.wo);
      if (b.art === "wuerfel" && b.zeigt) expect(["flaechen", "kanten", "ecken", "alles"], a.f).toContain(b.zeigt);
      if (b.art === "spielwuerfel") expect(b.reihe === true || (b.augen >= 1 && b.augen <= 6), a.f).toBe(true);
      if (b.art === "laengen") {
        expect(b.dinge.length, a.f).toBeGreaterThanOrEqual(1);
        for (const d of b.dinge) expect(["tuer", "finger", "stift", "lineal", "platz"], a.f).toContain(d);
      }
      if (b.art === "uhrplus") {
        expect(b.von, a.f).toMatch(/^\d{1,2}:\d{2}$/);
        expect(b.plus, a.f).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it("🔊 Hör-Detektiv: Pool gesund, 12+12, trainiert die vier Fehlermuster", () => {
    expect(poolGesund(HOEREN_DATEN.hoeren)).toBe(true);
    expect(HOEREN_DATEN.hoeren.easy.length).toBe(12);
    expect(HOEREN_DATEN.hoeren.hard.length).toBe(12);
    const alle = [...HOEREN_DATEN.hoeren.easy, ...HOEREN_DATEN.hoeren.hard];
    // Die Original-Fehlerwörter vom Blatt sind als richtige Antworten drin
    for (const wort of ["vorne", "dran", "Artikel", "setzen"]) {
      expect(alle.some((a) => a.r === wort), wort).toBe(true);
    }
    expect(gruppeVonFeld("hoeren").key).toBe("schreiben");
  });

  it("Stark-mit-Leo-Pool und Mut-Sätze sind vollständig", () => {
    expect(poolGesund(STARK_DATEN)).toBe(true);
    expect(STARK_DATEN.easy.length).toBe(17);
    expect(STARK_DATEN.hard.length).toBe(24);
    expect(STARK_SAETZE.length).toBe(16);
  });
});

describe("wortTippen", () => {
  const AUFGABE = { woerter: ["Der", "Hund", "bellt", "laut."], ziel: [0, 1], frage: "Subjekt?", loesung: "Der Hund", tipp: "Wer oder was?" };

  it("auswahlPruefen erkennt richtig, fehlend und zu viel", () => {
    expect(auswahlPruefen(AUFGABE, [0, 1]).richtig).toBe(true);
    expect(auswahlPruefen(AUFGABE, [1, 0]).richtig).toBe(true); // Reihenfolge egal
    const fehlt = auswahlPruefen(AUFGABE, [0]);
    expect(fehlt.richtig).toBe(false);
    expect(fehlt.fehlend).toEqual([1]);
    const zuViel = auswahlPruefen(AUFGABE, [0, 1, 2]);
    expect(zuViel.richtig).toBe(false);
    expect(zuViel.zuviel).toEqual([2]);
    expect(auswahlPruefen(AUFGABE, []).richtig).toBe(false);
  });

  it("die echten Satz-Pools sind gesund (Ziel-Indizes gültig, Lösungen da)", () => {
    const subj = subjektPool(), praed = praedikatPool(), gk = gkPool();
    expect(tippenPoolGesund(subj)).toBe(true);
    expect(tippenPoolGesund(praed)).toBe(true);
    expect(tippenPoolGesund(gk)).toBe(true);
    expect(subj.easy.length).toBeGreaterThanOrEqual(30);
    expect(subj.hard.length).toBeGreaterThanOrEqual(16);
    expect(praed.hard.length).toBeGreaterThanOrEqual(16);
    expect(gk.easy.length).toBeGreaterThanOrEqual(20);
    // Lösungstext passt zu den Ziel-Wörtern (Stichprobe über alle Subjekte)
    expect(subj.easy.concat(subj.hard).every((a) =>
      a.loesung.toLowerCase().includes(a.woerter[a.ziel[0]].toLowerCase().replace(/[.,!?]/g, "")))).toBe(true);
  });

  it("wörtliche Rede: Tippen-Pool gesund, Lösung = gesprochene Wörter", () => {
    const rede = redePool();
    expect(tippenPoolGesund(rede)).toBe(true);
    expect(rede.easy.length).toBeGreaterThanOrEqual(16);
    expect(rede.hard.length).toBeGreaterThanOrEqual(12);
    expect(rede.easy.every((a) => a.loesung === a.ziel.map((i) => a.woerter[i]).join(" "))).toBe(true);
  });
});

describe("deutschKonverter (MC)", () => {
  it("Zeitformen: easy = Präsens/Präteritum, hard = Perfekt/Futur, Optionen eindeutig", () => {
    const z = zeitPool();
    expect(poolGesund(z)).toBe(true);
    expect(z.easy.every((a) => [ZEIT_NAMEN.praesens, ZEIT_NAMEN.praeteritum].includes(a.r))).toBe(true);
    expect(z.hard.every((a) => [ZEIT_NAMEN.perfekt, ZEIT_NAMEN.futur].includes(a.r))).toBe(true);
    expect(z.easy.concat(z.hard).every((a) => new Set([a.r, ...a.x]).size === 3)).toBe(true);
  });

  it("Wortarten und Fälle: markierte Wörter im Kontext, 3 eindeutige Optionen", () => {
    const w = wortartenPool(), f = faellePool();
    expect(poolGesund(w)).toBe(true);
    expect(poolGesund(f)).toBe(true);
    expect(w.easy.concat(w.hard).every((a) => a.kontext && a.f.includes("„"))).toBe(true);
    expect(f.easy.every((a) => Object.values(FALL_NAMEN).includes(a.r) && a.tipp.includes("Frage"))).toBe(true);
  });

  it("Grundwortschatz: alle 12 Regelgruppen vertreten, Regel steht im Kontext", () => {
    const g = gwsPool();
    expect(poolGesund(g)).toBe(true);
    expect(g.easy.length).toBeGreaterThanOrEqual(80);
    expect(g.hard.length).toBeGreaterThanOrEqual(120);
    expect(g.easy.concat(g.hard).every((a) => a.kontext.includes("Regel:") && !/<[^>]+>/.test(a.kontext + a.tipp))).toBe(true);
  });
});

describe("spiele", () => {
  it("Münz-Regel: Start nur mit Münze, Besuch kostet genau eine", () => {
    expect(spielStartbar(0)).toBe(false);
    expect(spielStartbar(1)).toBe(true);
    expect(muenzeEinloesen(3)).toBe(2);
    expect(muenzeEinloesen(0)).toBe(0);
  });

  it("Blitz-Fragen: kurz, eindeutige Optionen, deterministisch je Seed, Deutsch+Mathe gemischt", () => {
    const a = blitzFragen(SEE_WUERFE, "test-seed");
    const b = blitzFragen(SEE_WUERFE, "test-seed");
    const c = blitzFragen(SEE_WUERFE, "anderer-seed");
    expect(a.length).toBe(SEE_WUERFE);
    expect(a.map((q) => q.f)).toEqual(b.map((q) => q.f));
    expect(a.map((q) => q.f)).not.toEqual(c.map((q) => q.f));
    expect(a.every((q) => !q.kontext && q.f.length <= 90
      && q.optionen.includes(q.r)
      && q.optionen.every((o) => o.length <= 16)
      && new Set(q.optionen).size === q.optionen.length)).toBe(true);
    // gerade Positionen Deutsch, ungerade Mathe (Mathe: Ziffern in Frage oder Antworten)
    expect(a.filter((_, i) => i % 2 === 1).every((q) => /\d/.test(q.f + q.optionen.join("")))).toBe(true);
  });

  it("See-Abenteuer: Serie macht dicke Fische, Fehler reißt die Serie", () => {
    let s = wurfWerten(null, true);
    s = wurfWerten(s, true);
    expect(s.serie).toBe(2);
    expect(s.fang[1].emoji).toBe("🐠");
    s = wurfWerten(s, false);
    expect(s.serie).toBe(0);
    expect(s.fang[2].punkte).toBe(0);
    for (let i = 0; i < 5; i++) s = wurfWerten(s, true);
    expect(s.fang[s.fang.length - 1].emoji).toBe("🐋");
    expect(fischFuerSerie(1).punkte).toBe(1);
    // Würfe: 1✓(1) 2✓(2) ✗(0) dann Serien 1-5 → 1+2+2+3+4
    expect(s.punkte).toBe(1 + 2 + 0 + 1 + 2 + 2 + 3 + 4);
  });
});

describe("lerntage", () => {
  it("Runde → Münze; Aufgaben → Missionen → Tagesziel", () => {
    expect(muenzenNachRunde(0)).toBe(1);
    expect(muenzenNachRunde(7)).toBe(8);
    let tage = aufgabenZaehlen([], HEUTE, 3, { missionsZiel: 2 });
    expect(heutigerTag(tage, HEUTE).missionen).toBe(0);
    tage = aufgabenZaehlen(tage, HEUTE, 1, { missionsZiel: 2 });
    expect(heutigerTag(tage, HEUTE).missionen).toBe(1); // 4 Aufgaben = 1 Mission
    tage = aufgabenZaehlen(tage, HEUTE, MISSIONS_LAENGE, { missionsZiel: 2 });
    expect(heutigerTag(tage, HEUTE).zielErreicht).toBe(true);
  });

  it("Lernspur überlebt Wochenenden (Lücke ≤ 3 Tage), reißt bei langer Pause", () => {
    const ziel = (tag) => ({ tag, aufgaben: 16, missionen: 4, zielErreicht: true });
    // Fr + Mo (Lücke 3 Tage) + Di → Spur 3
    const tage = [ziel("2026-01-09"), ziel("2026-01-12"), ziel("2026-01-13")];
    expect(lernspur(tage, "2026-01-13")).toBe(3);
    // 5 Tage nichts → Spur 0
    expect(lernspur(tage, "2026-01-18")).toBe(0);
    // Lücke von 4 Tagen in der Mitte reißt die Kette
    const gerissen = [ziel("2026-01-05"), ziel("2026-01-12"), ziel("2026-01-13")];
    expect(lernspur(gerissen, "2026-01-13")).toBe(2);
    expect(lernspur([], HEUTE)).toBe(0);
  });
});

describe("konzentration (Engine-Daten)", () => {
  it("ABC-Folgen stimmen (vorwärts/rückwärts, jeder 2./3.), Pools gesund", async () => {
    const { ABC_STUFEN, abcFolge, BLITZ_TIERE, KETTE_ZIEL, leererKonzStand } = await import("../spiele/konzentration.js");
    expect(KETTE_ZIEL).toBe(7);
    expect(ABC_STUFEN.map((s) => s.id)).toEqual(["v2", "v3", "r2", "r3"]);
    const v2 = abcFolge(ABC_STUFEN[0]);
    expect(v2.slice(0, 4)).toEqual(["A", "C", "E", "G"]);
    expect(v2.length).toBe(13);
    const r3 = abcFolge(ABC_STUFEN[3]);
    expect(r3.slice(0, 3)).toEqual(["Z", "W", "T"]);
    expect(BLITZ_TIERE.length).toBe(80);
    expect(new Set(BLITZ_TIERE).size).toBe(80); // keine Doppelten
    const leer = leererKonzStand();
    expect(leer.kette).toEqual({ zahlen: [], erweitertAm: "", rekord: 0 });
    expect(leer.blitz).toEqual({ runden: [], best: 0 });
  });
});

describe("schachLogik (echte Regeln)", () => {
  it("Startstellung: 20 Züge, kein Schach; Schäfermatt wird als Matt erkannt", async () => {
    const L = await import("../spiele/schachLogik.js");
    const start = L.schFen(L.SCH_START);
    expect(L.schZuege(start).length).toBe(20);
    expect(L.schImSchach(start, true)).toBe(false);
    // Schäfermatt-Stellung: Dame auf f7, von Läufer c4 gedeckt → Schwarz ist matt
    const matt = L.schFen("r1bqkbnr/pppp1Qpp/2n5/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq -");
    expect(L.schZuege(matt).length).toBe(0);
    expect(L.schImSchach(matt, false)).toBe(true);
  });

  it("Rochade und en passant sind möglich, Umwandlung macht eine Dame", async () => {
    const L = await import("../spiele/schachLogik.js");
    // Weiß kann kurz rochieren (f1/g1 frei, Turm h1)
    const ro = L.schFen("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPPBPPP/RNBQK2R w KQkq -");
    const rochade = L.schZuege(ro).find((z) => z.roch === "k");
    expect(rochade).toBeTruthy();
    const nachRo = L.schZug(ro, rochade);
    expect(nachRo.b[L.schFeldIdx("g1")]).toBe("K");
    expect(nachRo.b[L.schFeldIdx("f1")]).toBe("R");
    // En passant: schwarzer Bauer zog gerade d7–d5, weißer Bauer auf e5
    const ep = L.schFen("rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6");
    const schlag = L.schZuege(ep).find((z) => z.ep);
    expect(schlag).toBeTruthy();
    const nachEp = L.schZug(ep, schlag);
    expect(nachEp.b[L.schFeldIdx("d5")]).toBe(""); // geschlagener Bauer ist weg
    // Umwandlung auf der letzten Reihe
    const umw = L.schFen("8/P7/8/8/8/8/7k/K7 w - -");
    const zuUmw = L.schZuege(umw).find((z) => z.umw);
    expect(L.schZug(umw, zuUmw).b[L.schFeldIdx("a8")]).toBe("Q");
  });

  it("KI liefert immer einen legalen Zug und schlägt eine hängende Dame", async () => {
    const L = await import("../spiele/schachLogik.js");
    // Schwarze Dame hängt auf d4 – die KI (Schwarz am Zug ist hier Weiß dran? Nein: Weiß zieht) muss sie schlagen
    const st = L.schFen("rnb1kbnr/pppppppp/8/8/3q4/4P3/PPPP1PPP/RNBQKBNR w KQkq -");
    for (let i = 0; i < 5; i++) {
      const z = L.schKI(st);
      expect(L.schZuege(st).some((x) => x.von === z.von && x.nach === z.nach)).toBe(true);
      expect(z.nach).toBe(L.schFeldIdx("d4")); // Dame schlagen ist klar der beste Zug
    }
  });

  it("Schach-Daten sind gesund (6 Lektionen, 10 Aufgaben, Züge/Ziele gültig)", async () => {
    const L = await import("../spiele/schachLogik.js");
    const { default: SCHACH } = await import("../spiele/schach.json");
    expect(SCHACH.lektionen.length).toBe(6);
    expect(SCHACH.aufgaben.length).toBe(10);
    // Jede Lektion ist nachspielbar: alle Schritte sind legale Züge
    for (const lek of SCHACH.lektionen) {
      let st = L.schFen(lek.fen || L.SCH_START);
      for (const schritt of lek.schritte) {
        const von = L.schFeldIdx(schritt.zug.slice(0, 2)), nach = L.schFeldIdx(schritt.zug.slice(2, 4));
        const z = L.schZuege(st).find((x) => x.von === von && x.nach === nach);
        expect(z, `${lek.id}: Zug ${schritt.zug} muss legal sein`).toBeTruthy();
        st = L.schZug(st, z);
      }
    }
    // Jede Aufgabe hat gültige FEN, Zielfeld, Tipp und Erfolgstext
    for (const a of SCHACH.aufgaben) {
      expect(L.schFen(a.fen).b.filter(Boolean).length).toBeGreaterThan(2);
      expect(a.ziel).toMatch(/^[a-h][1-8]$/);
      expect(a.tipp.length).toBeGreaterThan(3);
      expect(a.erfolg.length).toBeGreaterThan(3);
    }
  });
});

describe("satzglieder umstellen", () => {
  it("Pool gesund, Satzbau mit großem Anfang und Punkt", async () => {
    const S = await import("./aufgaben/satzglieder.js");
    expect(S.SG_UM_AUFGABEN.length).toBe(9);
    expect(S.SG_UM_AUFGABEN.filter((a) => a.art === "um").length).toBe(5);
    expect(S.SG_UM_AUFGABEN.filter((a) => a.art === "zo").length).toBe(4);
    expect(S.umstellenGesund()).toBe(true);
    const a = S.SG_UM_AUFGABEN[1]; // "tagsüber sitzt der Wasserfrosch …"
    expect(S.umSatzText(a.teile, [0, 1, 2, 3])).toBe("Tagsüber sitzt der Wasserfrosch auf einem Seerosenblatt.");
    expect(S.umSatzText(a.teile, [2, 1, 0, 3])).toBe("Der Wasserfrosch sitzt tagsüber auf einem Seerosenblatt.");
  });

  it("Prüfung: anders als Ausgangssatz UND Prädikat an 2. Stelle", async () => {
    const S = await import("./aufgaben/satzglieder.js");
    const a = S.SG_UM_AUFGABEN[0]; // verb an Index 1
    expect(S.umstellenPruefen(a, [3, 1, 0, 2])).toEqual({ richtig: true, grund: null });
    expect(S.umstellenPruefen(a, [0, 1, 2, 3])).toEqual({ richtig: false, grund: "gleich" });
    expect(S.umstellenPruefen(a, [1, 0, 2, 3])).toEqual({ richtig: false, grund: "verb" });
  });
});

describe("vorgangsbeschreibung (Daten + Logik)", () => {
  it("7 Abläufe gesund (5 Lösungs-Sätze, 5 Schritt-Stichworte, Zuerst/Zum Schluss)", async () => {
    const V = await import("./aufgaben/vorgang.js");
    expect(Object.keys(V.REZEPTE)).toEqual(["waffel", "toast", "flieger", "fahrrad", "angeln", "tennis", "fussball"]);
    expect(V.vorgangGesund()).toBe(true);
    expect(V.KRIT_INHALT.length + V.KRIT_SPRACHE.length + V.KRIT_FORM.length).toBe(12);
    expect(V.zutatenListe(V.REZEPTE.toast)).toEqual(["2 Scheiben Toastbrot", "Butter", "Toaster", "Messer", "Teller"]);
  });

  it("Satzanfang-Logik: Zuerst am Start, Zum Schluss am Ende, Mitte flexibel", async () => {
    const V = await import("./aufgaben/vorgang.js");
    expect(V.anfangRichtig("Zuerst", 0, 5)).toBe(true);
    expect(V.anfangRichtig("Danach", 0, 5)).toBe(false);
    expect(V.anfangRichtig("Zum Schluss", 4, 5)).toBe(true);
    expect(V.anfangRichtig("Nun", 2, 5)).toBe(true);
    expect(V.anfangRichtig("Zum Schluss", 2, 5)).toBe(false);
    expect(V.vgStrip("Zuerst lege ich den Ball hin.")).toBe("lege ich den Ball hin.");
    expect(V.vgStrip("Zum Schluss esse ich den Toast.")).toBe("esse ich den Toast.");
    for (let i = 0; i < 5; i++) {
      const opts = V.anfangOptionen(i);
      expect(opts.length).toBeGreaterThanOrEqual(3);
      expect(opts.some((w) => V.anfangRichtig(w, i, 5))).toBe(true);
      expect(opts.some((w) => !V.anfangRichtig(w, i, 5))).toBe(true);
    }
  });
});

describe("elternWerkzeuge (Zeitlimit, Spiele-Schalter, Gespräche)", () => {
  it("Zeit: Tageswechsel setzt auf 0, abgelaufen/übrig rechnen richtig", async () => {
    const E = await import("./elternWerkzeuge.js");
    expect(E.zeitHeute(null, HEUTE)).toEqual({ tag: HEUTE, sek: 0 });
    expect(E.zeitHeute({ tag: "2026-01-14", sek: 900 }, HEUTE)).toEqual({ tag: HEUTE, sek: 0 });
    expect(E.zeitHeute({ tag: HEUTE, sek: 300 }, HEUTE).sek).toBe(300);
    expect(E.zeitAbgelaufen({ tag: HEUTE, sek: 1200 }, 20, HEUTE)).toBe(true);
    expect(E.zeitAbgelaufen({ tag: HEUTE, sek: 1199 }, 20, HEUTE)).toBe(false);
    expect(E.zeitAbgelaufen({ tag: HEUTE, sek: 99999 }, 0, HEUTE)).toBe(false); // 0 = aus
    expect(E.zeitUebrigMin({ tag: HEUTE, sek: 600 }, 20, HEUTE)).toBe(10);
    expect(E.ZEIT_STUFEN).toEqual([0, 10, 15, 20, 30, 45, 60]);
  });

  it("Spiele-Schalter: Standard an, nur ausdrückliches false blendet aus", async () => {
    const E = await import("./elternWerkzeuge.js");
    expect(E.spielAktiv({}, "see")).toBe(true);
    expect(E.spielAktiv({ spieleAktiv: {} }, "see")).toBe(true);
    expect(E.spielAktiv({ spieleAktiv: { see: false } }, "see")).toBe(false);
    expect(E.spielAktiv({ spieleAktiv: { see: true } }, "see")).toBe(true);
    expect(E.SPIELE_SCHALTER.map((s) => s.id)).toEqual(["see", "blockwelt", "tennis", "fussball", "fischen", "dino", "rakete", "schach"]);
  });

  it("Gesprächsimpulse: 20 Fragen, Frage des Tages determiniert und täglich anders", async () => {
    const E = await import("./elternWerkzeuge.js");
    expect(E.GESPRAECH_BEREICHE.flatMap((b) => b.fragen).length).toBe(20);
    const a = E.gespraechDesTages("2026-01-15");
    expect(a).toEqual(E.gespraechDesTages("2026-01-15"));
    expect(a.frage).not.toBe(E.gespraechDesTages("2026-01-16").frage);
    expect(a.bereich).toMatch(/Grenzen|Stehauf|Denkweise|Probleme/);
  });

  it("Alt-Übernahme bringt Zeitlimit, Münz-Schalter und Spiele-Schalter mit", async () => {
    const { importAltdaten } = await import("./importAltdaten.js");
    const { dokument, bericht } = importAltdaten(
      { progress: {}, zeitLimit: 30, muenzenAktiv: false, spieleAktiv: { spiel: false, schach: true, tennis: false } },
      HEUTE,
    );
    expect(dokument.einstellungen.zeitLimit).toBe(30);
    expect(dokument.einstellungen.muenzenAktiv).toBe(false);
    expect(dokument.einstellungen.spieleAktiv).toEqual({ see: false, tennis: false });
    expect(bericht.some((b) => b.feld === "Lernzeit-Limit")).toBe(true);
  });
});

describe("tagesform & fokus", () => {
  it("Modus gilt nur heute; rot macht Missionen kürzer, Ziel kleiner", async () => {
    const F = await import("./tagesform.js");
    expect(F.tagesModus({ tag: HEUTE, modus: "rot" }, HEUTE)).toBe("rot");
    expect(F.tagesModus({ tag: "2026-01-14", modus: "rot" }, HEUTE)).toBe("");
    expect(F.tagesformNoetig({ tagesformAktiv: true }, { tag: "", modus: "" }, HEUTE)).toBe(true);
    expect(F.tagesformNoetig({ tagesformAktiv: false }, { tag: "", modus: "" }, HEUTE)).toBe(false);
    expect(F.tagesformNoetig({}, { tag: HEUTE, modus: "" }, HEUTE)).toBe(false); // übersprungen zählt
    expect(F.missionsLaengeHeute("rot")).toBe(3);
    expect(F.missionsLaengeHeute("")).toBe(4);
    expect(F.missionsLaengeHeute("gruen")).toBe(5);
    expect(F.tagesZiel(4, "rot")).toBe(3);
    expect(F.tagesZiel(2, "rot")).toBe(2); // nie unter 2
    expect(F.missionsOpts({ missionsZiel: 4 }, { tag: HEUTE, modus: "rot" }, HEUTE))
      .toEqual({ missionsZiel: 3, missionsLaenge: 3 });
  });

  it("aufgabenZaehlen folgt der Missions-Länge; rundeAbschliessen stoppt Stufen an roten Tagen", async () => {
    const { aufgabenZaehlen: zaehlen } = await import("./lerntage.js");
    const { rundeAbschliessen: abschluss } = await import("./stufen.js");
    const tage = zaehlen([], HEUTE, 9, { missionsZiel: 3, missionsLaenge: 3 });
    expect(tage[0].missionen).toBe(3);
    expect(tage[0].zielErreicht).toBe(true);
    const POOL2 = { easy: [{}], hard: [{}] };
    const rot = abschluss(undefined, { fehler: 0, klasse: 4, pool: POOL2, stufenStopp: true });
    expect(rot.stufeNeu).toBe(false);
    expect(rot.fortschritt.freigeschaltet).toBe(1);
    const normal = abschluss(undefined, { fehler: 0, klasse: 4, pool: POOL2 });
    expect(normal.stufeNeu).toBe(true);
  });

  it("Fokus-Serie wächst nur bei < 90 s Abstand; 9 Pausen-Ideen", async () => {
    const F = await import("./tagesform.js");
    expect(F.fokusSerieWeiter(0, 0, 1000)).toBe(1);
    expect(F.fokusSerieWeiter(3, 10000, 99000)).toBe(4);   // 89 s später
    expect(F.fokusSerieWeiter(3, 10000, 100001)).toBe(1);  // 90 s später: reißt
    expect(F.FOKUS_PAUSEN.length).toBe(9);
    expect(F.PAUSEN_INTERVALLE).toEqual([5, 10, 15]);
    const tage = F.tagesformEintragen([], HEUTE, "gelb");
    expect(tage[0]).toEqual({ tag: HEUTE, aufgaben: 0, missionen: 0, zielErreicht: false, form: "gelb" });
  });
});

describe("zahlenblöcke (Dienes-Material)", () => {
  it("jede Blöcke-Aufgabe mit Zahl-Antwort stimmt mit den Blöcken überein", async () => {
    const { MATHE_DATEN } = await import("./aufgaben/mathe.js");
    const alle = Object.values(MATHE_DATEN).flatMap((p2) => [...p2.easy, ...p2.hard]).filter((a) => a.bloecke);
    expect(alle.length).toBeGreaterThanOrEqual(7);
    for (const a of alle) {
      const b = a.bloecke;
      for (const k of Object.keys(b)) expect(["t", "h", "z", "e"]).toContain(k);
      if (/^\d+$/.test(a.r)) {
        const wert = (b.t || 0) * 1000 + (b.h || 0) * 100 + (b.z || 0) * 10 + (b.e || 0);
        expect(wert, a.f + " / " + a.r).toBe(parseInt(a.r, 10));
      }
    }
  });

  it("Blöcke-Aufgaben bleiben den Übungen vorbehalten (Spiele filtern sie aus)", async () => {
    const { spielMatheFrage } = await import("../spiele/fragen.js");
    for (let i = 0; i < 60; i++) {
      const q = spielMatheFrage(i % 2 === 1);
      expect(q.frage.includes("Blöcke")).toBe(false);
    }
  });
});

describe("einstufung", () => {
  it("Plan: 6 Felder, je 2 leichte (+2 schwere wo vorhanden), deterministisch", async () => {
    const E = await import("./einstufung.js");
    const pools = {
      gws: { easy: POOL.easy, hard: POOL.hard.concat(POOL.hard) }, dd: { easy: POOL.easy, hard: [] },
      zeit: { easy: POOL.easy, hard: POOL.hard.concat(POOL.hard) }, faelle: { easy: POOL.easy, hard: [] },
      mrechnen: { easy: POOL.easy, hard: POOL.hard.concat(POOL.hard) }, mzahlen: { easy: POOL.easy, hard: POOL.hard.concat(POOL.hard) },
    };
    const plan = E.einstufungPlan(pools, rngAusSeed("t"));
    expect(plan.length).toBe(6);
    expect(plan[0].easy.length).toBe(2);
    expect(plan.find((f) => f.key === "dd").hard.length).toBe(0);
    expect(plan.find((f) => f.key === "dd").max).toBe(2);
    const plan2 = E.einstufungPlan(pools, rngAusSeed("t"));
    expect(plan2[0].easy.map((a) => a.f)).toEqual(plan[0].easy.map((a) => a.f));
  });

  it("Stufen-Logik: leicht unsicher → 1, leicht sicher → 2, schwer fehlerfrei → 3", async () => {
    const E = await import("./einstufung.js");
    expect(E.einstufungStufe({ easyOk: 1, hardOk: 0, hardGefragt: false, max: 3 })).toBe(1);
    expect(E.einstufungStufe({ easyOk: 2, hardOk: 1, hardGefragt: true, max: 3 })).toBe(2);
    expect(E.einstufungStufe({ easyOk: 2, hardOk: 2, hardGefragt: true, max: 3 })).toBe(3);
    expect(E.einstufungStufe({ easyOk: 2, hardOk: 0, hardGefragt: false, max: 2 })).toBe(2);
  });

  it("Anwenden stellt Stufen exakt ein (auch runter), Empfehlung = schwächste zuerst, max 3", async () => {
    const E = await import("./einstufung.js");
    const stufen = { gws: { freigeschaltet: 3, runden: 7, krone: true } };
    const ergebnisse = {
      gws: { stufe: 1, max: 3, fehler: 3 }, dd: { stufe: 2, max: 2, fehler: 0 },
      zeit: { stufe: 2, max: 3, fehler: 1 }, faelle: { stufe: 1, max: 2, fehler: 2 },
      mrechnen: { stufe: 3, max: 3, fehler: 0 }, mzahlen: { stufe: 2, max: 3, fehler: 2 },
    };
    const neu = E.einstufungAnwenden(stufen, ergebnisse);
    expect(neu.gws).toEqual({ freigeschaltet: 1, runden: 7, krone: true }); // runter, Historie bleibt
    expect(neu.mrechnen.freigeschaltet).toBe(3);
    // dd ist auf Höchststufe (max 2) → keine Empfehlung; Reihenfolge: Stufe 1 zuerst, mehr Fehler zuerst
    expect(E.einstufungEmpfehlung(ergebnisse)).toEqual(["gws", "faelle", "mzahlen"]);
  });
});

describe("übungs-welten & wozu-anker", () => {
  it("Themen filtern alle Satz-Pools, ohne Thema bleibt alles; Pools bleiben gesund", async () => {
    const S = await import("./aufgaben/saetze.js");
    const K = await import("./aufgaben/deutschKonverter.js");
    const { THEMEN_KEYS, nurThema } = await import("./aufgaben/themen.js");
    expect(THEMEN_KEYS).toEqual(["alltag", "angeln", "tennis", "fussball", "dinos", "weltraum", "gaming"]);
    expect(nurThema({ a: 1, b: 2 }, "quatsch")).toEqual({ a: 1, b: 2 });
    for (const thema of THEMEN_KEYS) {
      for (const pool of [S.subjektPool(thema), S.praedikatPool(thema), S.gkPool(thema), K.redePool(thema)]) {
        expect(pool.easy.length).toBeGreaterThan(0);
        for (const a of pool.easy.slice(0, 3)) expect(a.ziel.every((i) => i >= 0 && i < a.woerter.length)).toBe(true);
      }
      expect(K.zeitPool(thema).easy.length + K.zeitPool(thema).hard.length).toBeGreaterThan(0);
      expect(K.faellePool(thema).easy.length).toBeGreaterThan(0);
      expect(K.wortartenPool(thema).easy.length).toBeGreaterThan(0);
      expect(S.subjektPool(thema).easy.length).toBeLessThan(S.subjektPool().easy.length);
    }
  });

  it("jede Welt hat Datensätze in ALLEN Themen-Maps, Texte passen zu den Ziel-Indizes", async () => {
    const S = await import("./aufgaben/saetze.js");
    const D2 = await import("./aufgaben/deutsch2.js");
    const { SCHREIB_SAETZE } = await import("./schrift.js");
    const { THEMEN_KEYS } = await import("./aufgaben/themen.js");
    const putz = (w) => w.replace(/[.,!?]/g, "");
    for (const k of THEMEN_KEYS) {
      for (const map of [S.SUBJ_THEMEN, S.PRAED_THEMEN, S.GK_THEMEN, D2.ZEIT_THEMEN, D2.WA_THEMEN, D2.FAELLE_THEMEN, D2.REDE_THEMEN]) {
        expect(map[k], k).toBeTruthy();
        expect(map[k].saetze.length, k).toBeGreaterThanOrEqual(5);
      }
      for (const map of [S.SUBJ_K4, S.PRAED_K4, D2.WA_K4, D2.REDE_K4]) {
        expect(map[k], k).toBeTruthy();
        expect(map[k].length, k).toBeGreaterThanOrEqual(4);
      }
      // Subjekt-/Prädikat-Text = genau die markierten Wörter (ohne Satzzeichen)
      for (const a of [...S.SUBJ_THEMEN[k].saetze, ...S.SUBJ_K4[k]]) {
        expect(a.subj.map((i) => putz(a.woerter[i])).join(" ")).toBe(a.subjektText);
      }
      for (const a of [...S.PRAED_THEMEN[k].saetze, ...S.PRAED_K4[k]]) {
        expect(a.praed.map((i) => putz(a.woerter[i])).join(" … ")).toBe(a.praedText);
      }
      // Groß/Klein: der Satzanfang ist immer dabei
      for (const a of S.GK_THEMEN[k].saetze) expect(a.gross[0]).toBe(0);
      // Zeitformen: jede Welt übt leicht (Präsens/Präteritum) UND schwer (Perfekt/Futur)
      expect(new Set(D2.ZEIT_THEMEN[k].saetze.map((a) => a.form)))
        .toEqual(new Set(["praesens", "praeteritum", "perfekt", "futur"]));
      // Schreib-Training: jede Welt hat Abschreib-Sätze (höchstens 8 Wörter)
      expect(SCHREIB_SAETZE[k].length, k).toBeGreaterThanOrEqual(6);
      expect(SCHREIB_SAETZE[k].every((s) => s.split(" ").length <= 8)).toBe(true);
    }
  });

  it("jedes Lernfeld hat einen Wozu-Satz (kurz, ohne Diagnose-Wörter)", async () => {
    const { WOZU, wozuSatz } = await import("./wozu.js");
    const KEYS = ["subj", "praed", "satzglied", "rede", "zeit", "wa", "faelle", "gk", "gws", "gesch", "dd", "doppel", "vorgang", "bericht",
      "mrechnen", "mzahlen", "mgeo", "mgroessen", "mdaten",
      "sstrom", "srad", "skarte", "sgemeinde", "skoerper", "szeit", "stark",
      "mgleich", "mklammer", "mschriftmal", "sdwissen", "sdlaender", "sdnachbarn", "sdnatur", "hymne"];
    for (const k of KEYS) {
      expect(WOZU[k], k).toBeTruthy();
      expect(WOZU[k].length).toBeLessThan(120);
      expect(/adhs|störung|unmotiviert|versager|dumm/i.test(WOZU[k])).toBe(false);
    }
    expect(wozuSatz("gibtsnicht")).toBe("");
  });
});
