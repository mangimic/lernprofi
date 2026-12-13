import { describe, it, expect } from "vitest";
import { RR_DATEN, RR_BEREICHE, malSchritte } from "./aufgaben/rechenregeln.js";
import { DL_DATEN, DL_BEREICHE, HAUPTSTAEDTE, HAUPTSTADT_BLAETTER } from "./aufgaben/deutschland.js";
import { diktatListe } from "./aufgaben/wochenwoerter.js";
import { rngAusSeed } from "./rng.js";
import { MUSIK_DATEN, MUSIK_BEREICHE, HYMNE_ZEILEN } from "./aufgaben/musik.js";
import { poolGesund } from "./aufgabenRunde.js";
import { faecherFuerKlasse, bereicheFuerKlasse } from "./klassen.js";
import { WOZU } from "./wozu.js";

const alle = (pool) => [...pool.easy, ...pool.hard];
const zahl = (t) => Number(String(t).replace(/\s/g, ""));

/* Kleiner Rechner für „(12 + 8) · 3“: Klammer vor Punkt vor Strich. */
function rechne(ausdruck) {
  const tokens = ausdruck.replace(/\s/g, "").match(/\d+|[()+−·:]/g);
  let i = 0;
  const faktor = () => {
    const t = tokens[i++];
    if (t === "(") { const v = summe(); i++; return v; }
    return Number(t);
  };
  const produkt = () => {
    let v = faktor();
    while (tokens[i] === "·" || tokens[i] === ":") {
      const op = tokens[i++];
      const w = faktor();
      v = op === ":" ? v / w : v * w;
    }
    return v;
  };
  const summe = () => {
    let v = produkt();
    while (tokens[i] === "+" || tokens[i] === "−") v = tokens[i++] === "+" ? v + produkt() : v - produkt();
    return v;
  };
  return summe();
}

describe("⚖️ Rechenregeln (Klasse 4)", () => {
  it("drei Felder mit je mindestens 12 leichten und 12 schweren, gesunden Aufgaben", () => {
    expect(RR_BEREICHE.map((b) => b.key)).toEqual(["mgleich", "mklammer", "mschriftmal"]);
    for (const b of RR_BEREICHE) {
      expect(poolGesund(RR_DATEN[b.key]), b.key).toBe(true);
      expect(RR_DATEN[b.key].easy.length).toBeGreaterThanOrEqual(12);
      expect(RR_DATEN[b.key].hard.length).toBeGreaterThanOrEqual(12);
    }
  });

  it("der Rechner selbst kennt Klammer und Punkt vor Strich", () => {
    expect(rechne("12 + 8 · 3")).toBe(36);
    expect(rechne("(12 + 8) · 3")).toBe(60);
    expect(rechne("100 − 30 + 20")).toBe(90);
    expect(rechne("3 · (40 − 8 : 2)")).toBe(108);
  });

  it("jede „… = ?“-Aufgabe (Klammern, schriftlich mal) ist richtig gelöst, kein Distraktor ist auch richtig", () => {
    const pools = [...alle(RR_DATEN.mklammer), ...alle(RR_DATEN.mschriftmal)];
    const gerechnet = pools.filter((a) => /^[\d\s()+−·:]+= \?$/.test(a.f));
    expect(gerechnet.length).toBeGreaterThanOrEqual(30);
    for (const a of gerechnet) {
      const soll = rechne(a.f.replace("= ?", ""));
      expect(Number.isInteger(soll), `${a.f}: Teilen geht auf`).toBe(true);
      expect(zahl(a.r), a.f).toBe(soll);
      for (const x of a.x) expect(zahl(x), a.f).not.toBe(soll);
    }
  });

  it("Klammer-Wahlaufgaben: die Lösung trifft das Ziel, die Distraktoren nicht", () => {
    for (const a of alle(RR_DATEN.mklammer).filter((t) => /Ergebnis (\d+) ist\?/.test(t.f))) {
      const ziel = Number(a.f.match(/Ergebnis (\d+) ist/)[1]);
      expect(rechne(a.r), a.f).toBe(ziel);
      for (const x of a.x) expect(rechne(x), a.f).not.toBe(ziel);
    }
    const groesste = alle(RR_DATEN.mklammer).find((t) => t.f.includes("größte Ergebnis"));
    expect(Math.max(...groesste.x.map(rechne))).toBeLessThan(rechne(groesste.r));
  });

  it("Platzhalter-Gleichungen: die Lösung eingesetzt ergibt eine wahre Gleichung, Distraktoren nicht", () => {
    const gl = alle(RR_DATEN.mgleich).filter((a) => /^[\d\s()+−·:☐]+=[\d\s]+$/.test(a.f));
    expect(gl.length).toBeGreaterThanOrEqual(10);
    const wahr = (f, wert) => {
      const [links, rechts] = f.replaceAll("☐", String(wert)).split("=");
      return rechne(links) === rechne(rechts);
    };
    for (const a of gl) {
      expect(wahr(a.f, a.r), a.f).toBe(true);
      for (const x of a.x) expect(wahr(a.f, x), a.f).toBe(false);
    }
  });

  it("Vergleichs-Aufgaben (<, >, =) stimmen", () => {
    for (const a of alle(RR_DATEN.mgleich).filter((t) => t.f.startsWith("Welches Zeichen passt?"))) {
      const [l, r] = a.f.replace("Welches Zeichen passt? ", "").split("☐").map(rechne);
      expect(a.r, a.f).toBe(l < r ? "<" : l > r ? ">" : "=");
    }
  });

  it("malSchritte liefert die Teilprodukte wie im Heft (Zehner-Zeile eingerückt)", () => {
    expect(malSchritte(213, 23)).toEqual({
      zeilen: [{ ziffer: 2, produkt: 426, einrueck: 1 }, { ziffer: 3, produkt: 639, einrueck: 0 }],
      ergebnis: 4899,
    });
    expect(malSchritte(124, 4).zeilen).toEqual([{ ziffer: 4, produkt: 496, einrueck: 0 }]);
    // Jedes Merk-Bild passt zur Lösung seiner Aufgabe
    for (const a of alle(RR_DATEN.mschriftmal).filter((t) => t.merkbild)) {
      expect(a.merkbild.art).toBe("malschrift");
      expect(zahl(a.r), a.f).toBe(malSchritte(a.merkbild.a, a.merkbild.b).ergebnis);
    }
  });
});

describe("🇩🇪 Deutschland (Sachkunde Klasse 4)", () => {
  it("vier Übungs-Felder (gesund, 12 + 12) und das Schreib-Modul „Hauptstädte schreiben“", () => {
    expect(DL_BEREICHE.map((b) => b.key)).toEqual(["sdprobetest", "sdwissen", "sdlaender", "sdhauptschreiben", "sdnachbarn", "sdnatur"]);
    expect(DL_BEREICHE.find((b) => b.key === "sdhauptschreiben").typ).toBe("modul");
    expect(DL_BEREICHE.find((b) => b.key === "sdprobetest").typ).toBe("modul");
    for (const b of DL_BEREICHE.filter((x) => x.typ !== "modul")) {
      expect(poolGesund(DL_DATEN[b.key]), b.key).toBe(true);
      expect(DL_DATEN[b.key].easy.length).toBeGreaterThanOrEqual(12);
      expect(DL_DATEN[b.key].hard.length).toBeGreaterThanOrEqual(12);
    }
  });

  it("alle 16 Landeshauptstädte werden abgefragt", () => {
    const fragen = alle(DL_DATEN.sdlaender).map((a) => `${a.f} ${a.r}`).join(" ");
    const HAUPTSTAEDTE = ["Stuttgart", "München", "Wiesbaden", "Hannover", "Düsseldorf", "Dresden", "Kiel", "Mainz",
      "Schwerin", "Potsdam", "Magdeburg", "Erfurt", "Saarbrücken", "Berlin", "Hamburg", "Bremen"];
    for (const s of HAUPTSTAEDTE) expect(fragen, s).toContain(s);
  });

  it("die Lernplan-Punkte sind abgedeckt (Nachbarn, Meere, Seen, Flüsse, Gebirge, Einwohner, Hauptstadt, Kanzler)", () => {
    const text = JSON.stringify(DL_DATEN);
    for (const w of ["Dänemark", "Polen", "Tschechien", "Österreich", "Schweiz", "Frankreich", "Luxemburg", "Belgien", "Niederlande",
      "Nordsee", "Ostsee", "Bodensee", "Müritz", "Chiemsee", "Rhein", "Donau", "Elbe", "Alpen", "Zugspitze",
      "83 Millionen", "Bundeskanzler", "Friedrich Merz"]) {
      expect(text, w).toContain(w);
    }
  });

  it("📄 Wissenswertes: die Zahlen des Arbeitsblatts stimmen und stehen im leichten Teil im Textabschnitt", () => {
    const text = JSON.stringify(DL_DATEN.sdwissen);
    for (const z of ["83,6 Millionen", "3,8 Millionen", "18 Millionen", "0,7 Millionen", "vier Jahre", "Friedrich Merz", "16 Bundesländern"]) {
      expect(text, z).toContain(z);
    }
    // leicht: Antwort steht im Abschnitt (Lesen und Finden)
    for (const a of DL_DATEN.sdwissen.easy) {
      expect(a.kontext, a.f).toBeTruthy();
      const kern = a.r.replace(/^(etwa|ca\.|In|Weil es|Die|Alle) /i, "").split(" ")[0].toLowerCase();
      expect(a.kontext.toLowerCase(), a.f).toContain(kern);
    }
    // schwer: aus dem Kopf, ohne Text
    for (const a of DL_DATEN.sdwissen.hard) expect(a.kontext, a.f).toBeUndefined();
  });

  it("✍️ Hauptstädte schreiben: 16 Länder auf zwei Blättern, passend zu den MC-Fragen, mit Schreib-Hilfe", () => {
    expect(HAUPTSTAEDTE).toHaveLength(16);
    expect(new Set(HAUPTSTAEDTE.map((h) => h.land)).size).toBe(16);
    for (const b of HAUPTSTADT_BLAETTER) expect(HAUPTSTAEDTE.filter((h) => h.tag === b), b).toHaveLength(8);
    const mc = Object.values(DL_DATEN).flatMap((p) => [...p.easy, ...p.hard]);
    for (const h of HAUPTSTAEDTE) {
      expect(h.regel.length, h.wort).toBeGreaterThan(10);
      // Jede Hauptstadt, nach der eine MC-Frage fragt, ist dieselbe wie in der Schreib-Liste
      const frage = mc.find((a) => a.f === `Wie heißt die Hauptstadt von ${h.land}?` || a.f === `Wie heißt die Hauptstadt vom ${h.land}?`);
      if (frage) expect(frage.r, h.land).toBe(h.wort);
    }
    // Die Diktat-Liste kann auch Hauptstädte mischen (Blatt-Filter)
    const blatt2 = diktatListe("Blatt 2", rngAusSeed("x"), HAUPTSTAEDTE);
    expect(blatt2.map((h) => h.wort).sort()).toEqual(["Dresden", "Düsseldorf", "Erfurt", "Hannover", "Kiel", "Magdeburg", "Mainz", "Saarbrücken"]);
  });

  it("Merk-Karten zeigen nur bekannte Punkte", () => {
    for (const a of Object.values(DL_DATEN).flatMap(alle).filter((t) => t.merkbild)) {
      expect(["n", "no", "o", "so", "s", "sw", "w", "mitte"], a.f).toContain(a.merkbild.punkt);
    }
  });
});

describe("🎵 Musik: Nationalhymne", () => {
  it("ein gesundes Feld mit mindestens 12 + 12 Aufgaben", () => {
    expect(MUSIK_BEREICHE.map((b) => b.key)).toEqual(["hymne"]);
    expect(poolGesund(MUSIK_DATEN.hymne)).toBe(true);
    expect(MUSIK_DATEN.hymne.easy.length).toBeGreaterThanOrEqual(12);
    expect(MUSIK_DATEN.hymne.hard.length).toBeGreaterThanOrEqual(12);
  });

  it("Lückentexte passen wörtlich zum Hymnen-Text", () => {
    const text = HYMNE_ZEILEN.join(" ").toLowerCase();
    expect(HYMNE_ZEILEN).toHaveLength(8);
    for (const a of MUSIK_DATEN.hymne.easy.filter((t) => t.f.startsWith("Ergänze:"))) {
      const anfang = a.f.match(/„(.+) …“/)[1].toLowerCase();
      expect(text, a.f).toContain(`${anfang} ${a.r.toLowerCase()}`);
      for (const x of a.x) expect(text.includes(`${anfang} ${x.toLowerCase()}`), a.f).toBe(false);
    }
  });
});

describe("🎒 Einbindung in die Lernwelt Klasse 4", () => {
  it("Musik ist ein eigenes Fach – nur in Klasse 3/4", () => {
    expect(faecherFuerKlasse(4).map((f) => f.id)).toEqual(["deutsch", "mathe", "sachkunde", "musik", "stark"]);
    expect(faecherFuerKlasse(1).map((f) => f.id)).not.toContain("musik");
    expect(faecherFuerKlasse(2).map((f) => f.id)).not.toContain("musik");
  });

  it("alle neuen Felder sind in Klasse 4 erreichbar und haben einen Wozu-Satz", () => {
    const keys = bereicheFuerKlasse(4).map((b) => b.key);
    for (const k of ["mgleich", "mklammer", "mschriftmal", "sdlaender", "sdnachbarn", "sdnatur", "hymne"]) {
      expect(keys, k).toContain(k);
      expect(WOZU[k], k).toBeTruthy();
    }
    expect(new Set(keys).size).toBe(keys.length); // keine doppelten Schlüssel
  });
});
