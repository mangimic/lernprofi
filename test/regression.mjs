/* ============================================================
   Statische Regression – je Version ein Block, neueste zuerst.
   Prüft den Quelltext per Regex (keine Laufzeit). Alte Prüfungen
   werden bei Änderungen per Alternative (a|b) erweitert, nie
   gelöscht. Lauf: node test/regression.mjs → FAIL 0 Pflicht.
   ============================================================ */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const wurzel = join(dirname(fileURLToPath(import.meta.url)), "..");
const quelle = (p) => readFileSync(join(wurzel, p), "utf8");

let pass = 0;
let fail = 0;
function test(name, ok) {
  if (ok) {
    pass++;
    console.log(`  ✅ ${name}`);
  } else {
    fail++;
    console.log(`  ❌ ${name}`);
  }
}

// APP_VERSION einmal lesen; Versions-Checks prüfen „mindestens x.y.z",
// damit alte Blöcke bei jedem Bump gültig bleiben (erweitern, nie löschen).
const appVersion = (quelle("src/App.jsx").match(/APP_VERSION = "(\d+)\.(\d+)\.(\d+)"/) || [0, 0, 0, 0]).slice(1).map(Number);
function versionMindestens(v) {
  const ziel = v.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (appVersion[i] > ziel[i]) return true;
    if (appVersion[i] < ziel[i]) return false;
  }
  return true;
}
const releaseNoteVorhanden = (id) => JSON.parse(quelle("src/releaseNotes.json")).some((r) => r.id === id);

// ---------- v0.97.0: Code-Knacker ----------
console.log("== v0.97.0: Code-Knacker ==");
test("v0.97: Ein Startknopf führt, Pizza-Trick, fünf Schlösser, Sterne im Tresor, Vorlesen, Smoke", (() => {
  const f = quelle("src/features/Aufgabenwoerter.jsx"), c = quelle("src/calc/aufgabenwoerter.js");
  return versionMindestens("0.97.0") && releaseNoteVorhanden("rn-126")
    && f.includes('data-test="aw-start"') && f.includes("awNaechster(stand)") && f.includes('data-test="aw-schloss"') && f.includes("VorleseKnopf")
    && c.includes("AW_RUNDE = 5") && c.includes("awTrickGesehen") && c.includes("sterne")
    && quelle("e2e/smoke.spec.js").includes("EIN Startknopf führt");
})());

// ---------- v0.96.1: Tempo ----------
console.log("== v0.96.1: Tempo ==");
test("v0.96.1: Lernzeit wird gesammelt, Scrollen zeichnet nicht neu, Plan-Bausteine sperren das Scrollen nicht", (() => {
  const a = quelle("src/App.jsx"), c = quelle("src/appContext.jsx"), w = quelle("src/features/Wochenplan.jsx");
  return versionMindestens("0.96.1") && releaseNoteVorhanden("rn-125")
    && c.includes("zeitFaellig(") && c.includes("pagehide")
    && !a.includes("setNavWeg") && a.includes("navRef.current.style.transform")
    && !w.includes('touchAction: "none"') && w.includes("TouchSensor")
    && quelle("e2e/smoke.spec.js").includes("Nichtstun speichert nicht ständig");
})());

// ---------- v0.96.0: Aufgabenwörter ----------
console.log("== v0.96.0: Aufgabenwörter ==");
test("v0.96: APP_VERSION mindestens 0.96.0", versionMindestens("0.96.0"));
test("v0.96: Release-Note rn-124 vorhanden", releaseNoteVorhanden("rn-124"));
test("v0.96: 70 Aufgaben als JSON, jede Modus-2-Aufgabe mit genau einer passenden Antwort", (() => {
  const l = JSON.parse(quelle("src/calc/aufgaben/aufgabenwoerter.json"));
  return l.length === 70 && l.filter((a) => a.modus.includes(3)).length === 30
    && l.filter((a) => a.modus.includes(2)).every((a) => a.antworten.length === 3 && a.antwort_arten.filter((x) => x === a.aufgabenwort).length === 1);
})());
test("v0.96: drei Modi eingebunden, eigene Gruppe, Stand im Tresor, Smoke", (() => {
  const f = quelle("src/features/Aufgabenwoerter.jsx");
  return f.includes("aw-modus-") && f.includes("aw-ziehen") && f.includes("aw-beispiel") && !/localStorage|fetch\(/.test(f)
    && quelle("src/features/Ueben.jsx").includes('runde.key === "aufgabenwoerter"')
    && quelle("src/calc/uebenGruppen.js").includes('felder: ["aufgabenwoerter"]')
    && quelle("src/calc/migrateData.js").includes("awStand")
    && quelle("e2e/smoke.spec.js").includes("aw-modus-3");
})());

// ---------- v0.95.0: Knobel-Ecke ----------
console.log("== v0.95.0: Knobel-Ecke ==");
test("v0.95: APP_VERSION mindestens 0.95.0", versionMindestens("0.95.0"));
test("v0.95: Release-Note rn-123 vorhanden", releaseNoteVorhanden("rn-123"));
test("v0.95: fünf Übungen, Rätsel mit bewiesener Eindeutigkeit, im Training ab Klasse 3, Stand im Tresor, Suche, Smoke", (() => {
  const k = quelle("src/calc/knobeln.js");
  return ["gitter", "drehen", "logik", "reihen", "salat"].every((x) => k.includes(`key: "${x}"`))
    && quelle("src/calc/knobelLogik.js").includes("export function logikLoesungen")
    && quelle("src/calc/knobeln.test.js").includes("GENAU EINE Lösung")
    && quelle("src/App.jsx").includes('route === "knobeln"')
    && quelle("src/features/Training.jsx").includes("zum-knobeln")
    && quelle("src/calc/migrateData.js").includes("knobelStand")
    && quelle("src/calc/suche.js").includes("Knobel-Ecke")
    && quelle("e2e/smoke.spec.js").includes("knobel-start-gitter");
})());

// ---------- v0.94.0: Probetest Deutschland ----------
console.log("== v0.94.0: Probetest Deutschland ==");
test("v0.94: APP_VERSION mindestens 0.94.0", versionMindestens("0.94.0"));
test("v0.94: Release-Note rn-122 vorhanden", releaseNoteVorhanden("rn-122"));
test("v0.94: Probetest aus allen Lernplan-Punkten, Modul in Sachkunde, Auswertung mit Üben-Knopf, Druck mit Lösungen, getestet, Smoke", (() => {
  const p = quelle("src/calc/probetest.js");
  const v = quelle("src/features/ProbeTest.jsx");
  return p.includes("export const PROBE_THEMEN") && p.includes("export function probetestErstellen") && p.includes("export function probetestAuswerten")
    && ["nachbarn", "laender", "meere", "seen", "fluesse", "gebirge", "zahlen", "regierung"].every((k) => p.includes(`key: "${k}"`))
    && quelle("src/calc/aufgaben/deutschland.js").includes('key: "sdprobetest"')
    && quelle("src/features/Ueben.jsx").includes("<ProbeTest") && quelle("src/features/Ueben.jsx").includes("const feldStarten")
    && v.includes("probe-ueben-") && v.includes("probe-loesungen") && v.includes("vg-druck")
    && quelle("src/styles/tokens.css").includes(".pt-seitenumbruch")
    && quelle("src/calc/wozu.js").includes("sdprobetest:")
    && quelle("src/calc/probetest.test.js").includes("Probetest")
    && quelle("e2e/smoke.spec.js").includes("bereich-sdprobetest");
})());

// ---------- v0.93.0: Hauptstädte schreiben ----------
console.log("== v0.93.0: Hauptstädte schreiben ==");
test("v0.93: APP_VERSION mindestens 0.93.0", versionMindestens("0.93.0"));
test("v0.93: Release-Note rn-121 vorhanden", releaseNoteVorhanden("rn-121"));
test("v0.93: 16 Hauptstädte mit Schreib-Hilfe, Modul in Sachkunde, Diktat-Baustein mit Art „hauptstadt“, Smoke", (() => {
  const d = quelle("src/calc/aufgaben/deutschland.js");
  return d.includes("export const HAUPTSTAEDTE") && d.includes('key: "sdhauptschreiben"') && d.includes("Wies-ba-den")
    && quelle("src/features/WochenDiktat.jsx").includes("hauptstadt: {")
    && quelle("src/features/Ueben.jsx").includes('art="hauptstadt"')
    && quelle("src/calc/wozu.js").includes("sdhauptschreiben:")
    && quelle("e2e/smoke.spec.js").includes("bereich-sdhauptschreiben");
})());

// ---------- v0.92.0: Wissenswertes Deutschland ----------
console.log("== v0.92.0: Wissenswertes Deutschland ==");
test("v0.92: APP_VERSION mindestens 0.92.0", versionMindestens("0.92.0"));
test("v0.92: Release-Note rn-120 vorhanden", releaseNoteVorhanden("rn-120"));
test("v0.92: Feld sdwissen mit den Zahlen des Arbeitsblatts, verdrahtet, getestet, Smoke", (() => {
  const d = quelle("src/calc/aufgaben/deutschland.js");
  return d.includes("sdwissen: {") && d.includes('key: "sdwissen"')
    && ["83,6 Millionen", "3,8 Millionen", "0,7 Millionen", "Nordrhein-Westfalen"].every((z) => d.includes(z))
    && quelle("src/calc/wozu.js").includes("sdwissen:")
    && quelle("src/calc/rechenregeln.test.js").includes("DL_DATEN.sdwissen")
    && quelle("e2e/smoke.spec.js").includes("bereich-sdwissen");
})());

// ---------- v0.91.0: Wörter der Woche ----------
console.log("== v0.91.0: Wörter der Woche ==");
test("v0.91: APP_VERSION mindestens 0.91.0", versionMindestens("0.91.0"));
test("v0.91: Release-Note rn-119 vorhanden", releaseNoteVorhanden("rn-119"));
test("v0.91: Lernwörter-Liste mit Strategie und Fehlschreibungen, Pool + Diktat-Logik rein und getestet", (() => {
  const w = quelle("src/calc/aufgaben/wochenwoerter.js");
  return w.includes("export const WOCHENWOERTER") && w.includes("export function diktatPruefen") && w.includes("export function diktatVergleich")
    && w.includes('key: "wochendiktat"') && w.includes('typ: "modul"') && !/document\.|window\.|Date\.now\(/.test(w)
    && quelle("src/calc/wochenwoerter.test.js").includes("diktatPruefen");
})());
test("v0.91: verdrahtet – Gruppe Richtig schreiben, Deutsch-Pools, Diktat-Ansicht ohne Autokorrektur, Wozu, Smoke", (() => {
  const d = quelle("src/features/WochenDiktat.jsx");
  return quelle("src/calc/uebenGruppen.js").includes('felder: ["wochenwort", "wochendiktat"')
    && quelle("src/calc/klassen.js").includes("...WOCHE_DATEN")
    && quelle("src/features/Ueben.jsx").includes('runde.key === "wochendiktat"')
    && d.includes('autoCorrect="off"') && d.includes("spellCheck={false}") && d.includes("muenzenNachRunde")
    && quelle("src/calc/wozu.js").includes("wochendiktat:")
    && quelle("e2e/smoke.spec.js").includes("diktat-wackel");
})());

// ---------- v0.90.0: Deutschland, Rechenregeln, Nationalhymne ----------
console.log("== v0.90.0: Deutschland, Rechenregeln, Nationalhymne ==");
test("v0.90: APP_VERSION mindestens 0.90.0", versionMindestens("0.90.0"));
test("v0.90: Release-Note rn-118 vorhanden", releaseNoteVorhanden("rn-118"));
test("v0.90: Sachkunde-Felder Deutschland verdrahtet (Bundesländer, Nachbarn, Natur)", (() => {
  const d = quelle("src/calc/aufgaben/deutschland.js");
  return ["sdlaender", "sdnachbarn", "sdnatur"].every((k) => d.includes(`${k}: {`) && quelle("src/calc/wozu.js").includes(`${k}:`))
    && quelle("src/calc/aufgaben/sachkunde.js").includes("Object.assign(SACH_DATEN, DL_DATEN)");
})());
test("v0.90: Mathe-Felder Rechenregeln verdrahtet, Merk-Bild schriftlich malnehmen, Nachrechen-Test", (() => {
  const r = quelle("src/calc/aufgaben/rechenregeln.js");
  return ["mgleich", "mklammer", "mschriftmal"].every((k) => r.includes(`${k}: {`) && quelle("src/calc/wozu.js").includes(`${k}:`))
    && /Object\.assign\(MATHE_DATEN, MK_DATEN, UHR_DATEN, RR_DATEN\)/.test(quelle("src/calc/aufgaben/mathe.js"))
    && quelle("src/features/AufgabenBild.jsx").includes("malschrift: Malschrift")
    && quelle("src/calc/rechenregeln.test.js").includes("function rechne(");
})());
test("v0.90: Fach Musik mit Feld Nationalhymne (Klasse 3/4), eigenes Zeichen, Smoke-Test", (() => {
  const k = quelle("src/calc/klassen.js");
  return k.includes('id: "musik"') && k.includes('musik: "Musik"')
    && quelle("src/calc/aufgaben/musik.js").includes("Einigkeit und Recht und Freiheit")
    && quelle("src/features/Ueben.jsx").includes('musik: "music"') && quelle("src/features/Icon.jsx").includes("music:")
    && quelle("e2e/smoke.spec.js").includes("ueben-fach-musik");
})());

// ---------- v0.89.0: Bericht schreiben ----------
console.log("== v0.89.0: Bericht schreiben ==");
test("v0.89: APP_VERSION mindestens 0.89.0", versionMindestens("0.89.0"));
test("v0.89: Release-Note rn-117 vorhanden", releaseNoteVorhanden("rn-117"));
test("v0.89: 7 Fälle mit Leitfaden (7 W-Fragen), Muster-Bericht und reiner Logik", (() => {
  const q = quelle("src/calc/aufgaben/berichtText.js");
  return ["parkhaus", "fahrrad", "fussball", "angeln", "tennis", "dinos", "weltraum"].every((k) => q.includes(k + ": {"))
    && ["wann", "wo", "was", "wer", "warum", "wie", "folgen"].every((k) => q.includes(`key: "${k}"`))
    && q.includes("Parkhaus Ost") && q.includes("berichtGesund") && q.includes("reporterRang")
    && quelle("src/calc/aufgaben/berichtText.test.js").includes("berichtGesund");
})());
test("v0.89: vier Spiele + Merkkarte + Arbeitsblatt mit Leitfaden + Lösungs-Hürde + Selbst-Check", (() => {
  const v = quelle("src/features/BerichtText.jsx");
  return v.includes("bt-tab-${") && v.includes("bt-utab-${")
    && ["wfragen", "filter", "zeit"].every((t) => v.includes(`${t}: {`)) && v.includes("Ordnen()")
    && v.includes('data-test="bt-drucken"') && v.includes("Leitfaden W-Fragen zum Bericht")
    && v.includes("tries >= 3 && geschrieben >= 3") && v.includes("BT_KRIT_INHALT") && v.includes("mit der Hand");
})());
test("v0.89: Lernhilfen – Vorlesen der Zeugenaussage, Reporter-Ausweis, Belohnung, Stand im Tresor", (() => {
  const v = quelle("src/features/BerichtText.jsx");
  return v.includes("VorleseKnopf") && v.includes('data-test="bt-ausweis"')
    && v.includes("muenzenNachRunde") && v.includes("aufgabenZaehlen") && v.includes("missionsOpts(")
    && quelle("src/calc/migrateData.js").includes("berichtText: null");
})());
test("v0.89: verdrahtet – Übungs-Liste, Gruppe Texte, Wozu-Satz, Aufsatz-Check", (() => {
  const g = quelle("src/calc/uebenGruppen.js");
  return g.includes('key: "bericht"') && g.includes('felder: ["gesch", "vorgang", "bericht"]')
    && quelle("src/features/Ueben.jsx").includes('runde.key === "bericht"')
    && quelle("src/calc/wozu.js").includes("bericht:")
    && quelle("src/features/Aufsatz.jsx").includes('key: "bericht"')
    && quelle("server/_lib/kiApi.js").includes("bericht: \"Bericht:");
})());

// ---------- v0.88.1: Sudoku-Smoke-Test datumsunabhängig ----------
console.log("== v0.88.1: Sudoku-Smoke-Test ==");
test("v0.88.1: Sudoku-Rückfrage-Test zählt die Fehlversuche mit, statt eine feste Zahl zu erwarten", (() => {
  const e2e = quelle("e2e/smoke.spec.js");
  return versionMindestens("0.88.1")
    && e2e.includes("fehlversuche++") && e2e.includes("Fehlversuche: ${fehlversuche}")
    && !e2e.includes('toContainText("Fehlversuche: 1")')
    && releaseNoteVorhanden("rn-116");
})());

// ---------- v0.88.0: Klasse 2 ----------
console.log("== v0.88.0: Klasse 2 ==");
test("v0.88: Inhalte Klasse 2 – 10 Mathe- und 10 Deutsch-Bereiche mit eigenen Tests", (() => {
  const m = quelle("src/calc/aufgaben/klasse2Mathe.js");
  const d = quelle("src/calc/aufgaben/klasse2Deutsch.js");
  return versionMindestens("0.88.0")
    && ["k2zahlen", "k2plus", "k2minus", "k2einmaleins", "k2teilen", "k2geld", "k2uhr", "k2laengen", "k2sach", "k2spiegeln"].every((key) => m.includes(key))
    && ["k2lesen", "k2nomen", "k2mehrzahl", "k2verben", "k2adjektive", "k2satzzeichen", "k2silben", "k2verlaengern", "k2abc", "k2zusnomen"].every((key) => d.includes(key))
    && m.includes("rngAusSeed") && d.includes("K2_DEUTSCH_GRUPPEN")
    && quelle("src/calc/aufgaben/klasse2Mathe.test.js").includes("poolGesund")
    && quelle("src/calc/aufgaben/klasse2Deutsch.test.js").includes("poolGesund");
})());
test("v0.88: Klasse 2 verdrahtet – wählbar, Kennenlern-Felder, Spiel-Quellen, Lesetext-Ansicht, Tests, Release-Note", (() => {
  const k = quelle("src/calc/klassen.js");
  return k.includes("KLASSEN_WAEHLBAR = [1, 2, 3, 4]") && k.includes("K2_MATHE_DATEN") && k.includes("K2_DEUTSCH_GRUPPEN")
    && k.includes("EINSTUFUNG_K2") && k.includes('2: ["k2plus", "k2minus", "k2einmaleins"')
    && quelle("src/features/Ueben.jsx").includes('runde.key === "lesen" || runde.key === "k2lesen"')
    && quelle("src/calc/klassen.test.js").includes("Klasse 2 (v0.88)")
    && quelle("e2e/smoke.spec.js").includes("Kern: Klasse 2 – eigene Lernfelder")
    && quelle("e2e/smoke.spec.js").includes("Kern: Spiele in Klasse 2")
    && releaseNoteVorhanden("rn-115");
})());

// ---------- v0.87.0: Klassen-Modell, Klasse 1, Vorlesen ----------
console.log("== v0.87.0: Klasse 1 + Vorlesen ==");
test("v0.87: Klassen-Modul – Fächer, Kennenlern-Felder, Spiel-Quellen, Vorlese-Modus, Klassenwechsel", (() => {
  const k = quelle("src/calc/klassen.js");
  return versionMindestens("0.87.0")
    && k.includes("export function faecherFuerKlasse") && k.includes("export function einstufungFelder")
    && k.includes("export function einstufungPools") && k.includes("export function spielQuellen")
    && k.includes("export function vorleseModus") && k.includes("export function klasseWechseln")
    && k.includes("export function antwortenVorlesbar") && k.includes("K1_MATHE_DATEN") && k.includes("K1_DEUTSCH_DATEN")
    && quelle("src/calc/migrateData.js").includes("[1, 2, 3, 4].includes(d.profil.klasse)")
    && quelle("src/calc/migrateData.js").includes('vorlesen: "",')
    && quelle("src/calc/onboarding.js").includes("export function schwerpunkteFuerKlasse")
    && quelle("src/calc/einstufung.js").includes("felder = EINSTUFUNG_FELDER")
    && quelle("src/calc/jetztDran.js").includes("feldInKlasse(k, klasse)");
})());
test("v0.87: Inhalte Klasse 1 – 7 Mathe- und 6 Deutsch-Bereiche mit eigenen Tests, neue Bild-Arten", (() => {
  const m = quelle("src/calc/aufgaben/klasse1Mathe.js");
  const d = quelle("src/calc/aufgaben/klasse1Deutsch.js");
  const b = quelle("src/features/AufgabenBild.jsx");
  return ["k1zahlen", "k1zerlegen", "k1plus", "k1minus", "k1geld", "k1formen", "k1uhr"].every((key) => m.includes(key))
    && ["k1anlaut", "k1laute", "k1silben", "k1reime", "k1lesen", "k1saetze"].every((key) => d.includes(key))
    && m.includes("rngAusSeed") && d.includes("K1_DEUTSCH_GRUPPEN")
    && quelle("src/calc/aufgaben/klasse1Mathe.test.js").includes("poolGesund")
    && quelle("src/calc/aufgaben/klasse1Deutsch.test.js").includes("poolGesund")
    && b.includes("zwanzig: Zwanzig, muenzen: Muenzen, formen: Formen, emoji: EmojiBild");
})());
test("v0.87: Vorlesen über die Sprachausgabe des Geräts – Üben, Einstufung, Spiele; Oberfläche folgt der Klasse", (() => {
  const v = quelle("src/vorlesen.js");
  const u = quelle("src/features/Ueben.jsx");
  const e = quelle("src/features/Einstufung.jsx");
  const f = quelle("src/spiele/fragen.js");
  const el = quelle("src/features/Eltern.jsx");
  return v.includes("window.speechSynthesis") && v.includes('u.lang = "de-DE"') && !/fetch\(|https?:\/\//.test(v)
    && quelle("src/features/VorleseKnopf.jsx").includes("if (!vorlesbar() || !text) return null;")
    && quelle("src/features/Icon.jsx").includes("speaker:")
    && u.includes("faecherFuerKlasse(klasse, thema)") && u.includes('test="vorlesen-frage"') && u.includes('test="vorlesen-antwort"')
    && u.includes("fach.gruppen.map") && u.includes("fach.welten && !gruppe")
    && e.includes("einstufungPools(klasse)") && e.includes("<AufgabenBild b={a.bild} />")
    && f.includes("export function spielKlasseSetzen") && f.includes('data-test="spiel-vorlesen"')
    && quelle("src/features/Spielhalle.jsx").includes("spielKlasseSetzen(data.profil.klasse")
    && quelle("src/features/ErstStart.jsx").includes("KLASSEN_WAEHLBAR.map") && el.includes('test="klasse"') && el.includes('test="vorlesen"')
    && quelle("src/features/Training.jsx").includes("data.profil.klasse >= 3 ? [{ test: \"zum-kasten\"")
    && quelle("e2e/smoke.spec.js").includes("Kern: Klasse 1 – eigene Lernfelder")
    && quelle("e2e/smoke.spec.js").includes("Kern: Spiele in Klasse 1")
    && quelle("e2e/smoke.spec.js").includes("ohne Sprachausgabe")
    && releaseNoteVorhanden("rn-114");
})());

// ---------- v0.86.0: Lern-App-Kern (Module) + keine Termine/Stundenpläne mehr im Code ----------
console.log("== v0.86.0: Lern-App-Kern + Leak-Fix ==");
test("v0.86: Datenmodell – Module (neu aus, Bestand an), Schule als Daten, Startwert ohne Termine", (() => {
  const m = quelle("src/calc/migrateData.js");
  const w = quelle("src/calc/wochenplan.js");
  return versionMindestens("0.86.0")
    && m.includes("SCHEMA_VERSION = 2") && m.includes('MODULE = ["plan", "ki", "schrift"]')
    && m.includes("module: { plan: false, ki: false, schrift: false }")
    && m.includes("const bestand = istObjekt(quelle.einstellungen) && !istObjekt(quelle.einstellungen.module)")
    && m.includes("festeTermine: [],") && m.includes("if (d.einstellungen.schule.mittag)")
    && w.includes("FESTE_TERMINE_STANDARD = []") && !w.includes("SCHULSTUNDEN = {")
    && w.includes("stundenplanAusText") && w.includes("stundenplanAlsText") && w.includes("schuleText")
    && quelle("src/calc/testFixtures.js").includes("FIKTIVE Testdaten")
    && !quelle("src/main.jsx").includes("testFixtures") && !quelle("src/appContext.jsx").includes("testFixtures");
})());
test("v0.86: Module steuern Navigation, Routen, Start, Training, Üben, Eltern und Suche", (() => {
  const mo = quelle("src/calc/module.js");
  const app = quelle("src/App.jsx");
  const st = quelle("src/features/Start.jsx");
  const tr = quelle("src/features/Training.jsx");
  const el = quelle("src/features/Eltern.jsx");
  return mo.includes("export function modulAn") && mo.includes("export function routeErlaubt")
    && mo.includes('{ plan: "plan", kompass: "plan", doks: "plan", schrift: "schrift", aufsatz: "ki" }')
    && app.includes('modulAn(data, "plan") ? [{ id: "plan"') && app.includes("!routeErlaubt(route, data) ? <Start />")
    && st.includes('"Mini-Missionen", "stat-missionen")') && st.includes("planAn && (heutePlan.length > 0")
    && tr.includes('modulAn(data, "schrift") ? [{ test: "zum-schrift"') && tr.includes('modulAn(data, "ki") ? [{ test: "zum-aufsatz"')
    && quelle("src/features/Ueben.jsx").includes('!modulAn(data, "ki") || !data.einstellungen.ki.erklaeren')
    && el.includes('data-test="module-info"') && el.includes('tab === "plan" && modulAn(data, "plan")')
    && el.includes('tab === "leo" && modulAn(data, "ki")') && el.includes('test="eltern-schule"')
    && el.includes('data-test="schule-text"') && el.includes('test="mittag"')
    && quelle("src/calc/suche.js").includes("if (!routeErlaubt(route, data)) continue;")
    && quelle("src/calc/jetztDran.js").includes('modulAn(data, "plan")')
    && quelle("src/appContext.jsx").includes("window.__ERSTDOK__")
    && quelle("src/appContext.jsx").includes("module: data.einstellungen.module");
})());
test("v0.86: Tests – Vollausbau per fiktivem Start-Dokument, Kern-Test ohne Seed, Stundenplan-Editor, Release-Note", (() => {
  const sm = quelle("e2e/smoke.spec.js");
  return sm.includes('info.title.startsWith("Kern:")') && sm.includes("window.__ERSTDOK__ = seed")
    && sm.includes("Kern: neue Familie sieht weder Plan noch Leo noch Schreib-Training")
    && sm.includes("Stundenplan: Eltern tragen ihn als Text ein")
    && quelle("src/calc/module.test.js").includes("routeErlaubt sperrt Plan, Kompass, Unterlagen, Schrift und Aufsatz im Kern")
    && quelle("src/calc/migrateData.test.js").includes("v0.86 Module: neu = Lern-App-Kern")
    && releaseNoteVorhanden("rn-113");
})());

// ---------- v0.85.2: Access abgeschaltet – Familien-Konto ist der einzige Zaun ----------
console.log("== v0.85.2: Access abgeschaltet ==");
test("v0.85.2: Checkliste hakt Secret, Verknüpfung und Access-Abschaltung ab; Deploy-Doku markiert Access als historisch", (() => {
  const ck = quelle("docs/FREIGABE-CHECKLISTE.md");
  const dep = quelle("docs/DEPLOY-CLOUDFLARE.md");
  return versionMindestens("0.85.2")
    && ck.includes("## Stand 12.11.2026, 22 Uhr – Access abgeschaltet")
    && ck.includes("- [x] Sitzungs-Secret `SESSION_GEHEIM` anlegen")
    && ck.includes("- [x] Im Cloudflare-Dashboard: Zero Trust → Access → Applications →")
    && ck.includes("- [x] Gegenprobe ohne Anmeldung")
    && dep.includes("HISTORISCH, seit 12.11.2026 abgeschaltet")
    && quelle("server/_lib/kontoApi.js").includes('request.headers.get("Cf-Access-Authenticated-User-Email")') // Brücke bleibt im Code (Rückweg), ist ohne Access tot
    && releaseNoteVorhanden("rn-112");
})());

// ---------- v0.85.1: Freigabe vorbereitet – Cloudflare bleibt, Access geht ----------
console.log("== v0.85.1: Freigabe-Checkliste mit Server-Stand ==");
test("v0.85.1: Checkliste nennt geprüften Stand, Access-Anwendung, Reihenfolge und Domain-Schritt", (() => {
  const ck = quelle("docs/FREIGABE-CHECKLISTE.md");
  return versionMindestens("0.85.1")
    && ck.includes("## Stand 12.11.2026") && ck.includes("`SESSION_GEHEIM` fehlt") && ck.includes("kein `konto:*`")
    && ck.includes("„lernprofi - Cloudflare Workers“") && ck.includes("Allow → Everyone")
    && ck.includes("Erst NACH Schritt 3 und 4") && ck.includes("## 7. Optional: eigene Domain")
    && quelle("src/features/Eltern.jsx").includes("location.origin}/?einladung=") // Einladungs-Link folgt der Domain
    && releaseNoteVorhanden("rn-111");
})());

// ---------- v0.85: Hub „Training" + Start-Diät + Kopf-Symbole ----------
console.log("== v0.85: Hub Training ==");
test("v0.85: Navigationspunkt Training mit Kacheln, Startseite ohne Einstiegs-Liste, Hell/Dunkel + Neu? im Kopf", (() => {
  const app = quelle("src/App.jsx");
  const tr = quelle("src/features/Training.jsx");
  const st = quelle("src/features/Start.jsx");
  return versionMindestens("0.85.0")
    && app.includes('{ id: "training", label: "Training", icon: "target", test: "nav-training" }')
    && app.includes('route === "training" ? <Training />') && app.includes('data-test="thema-schalter"') && app.includes('data-test="nav-neu"')
    && !app.includes('{ id: "neu", label: "Neu?"') // Neu? ist Kopf-Symbol, kein Nav-Tab mehr
    && tr.includes('data-test="training-seite"') && ["zum-konz", "zum-sudoku", "zum-schrift", "zum-aufsatz", "zum-kasten", "zum-doks"].every((t) => tr.includes(`"${t}"`))
    && tr.includes('data-test="training-einstufung"')
    && !st.includes('data-test="zum-sudoku"') && !st.includes('data-test="zum-eltern"') && !st.includes('data-test="thema-schalter"')
    && st.includes('data-test="tipps-zeile"') && st.includes('data-test="mut-satz-oeffnen"') && st.includes('data-test="einstufung-start"')
    && quelle("e2e/smoke.spec.js").includes('"nav-training"') && quelle("e2e/smoke.spec.js").includes("Startseite nahezu eine Bildschirmhöhe")
    && releaseNoteVorhanden("rn-110");
})());

// ---------- v0.84.2: Ruhige Bühne, Etappe 3 – restliche Oberflächen ohne Deko-Emojis ----------
console.log("== v0.84.2: Ruhige Bühne Etappe 3 ==");
test("v0.84.2: Eltern/Wochenplan/Sperrbildschirm ohne Deko-Emojis, Leo-Marke in Sprechblasen, Schwierigkeit als Text", (() => {
  const el = quelle("src/features/Eltern.jsx");
  const css = quelle("src/styles/tokens.css");
  return versionMindestens("0.84.2")
    && !el.includes("🎟️ Neuen Einladungs-Code") && !el.includes('"🔧 ') && !/>🗓️ /.test(quelle("src/features/Wochenplan.jsx"))
    && !css.includes('content: "🦁 "') && css.includes("data:image/svg+xml") // Leo-Marke als Sprechblasen-Zeichen
    && !quelle("src/spiele/mutmacher.js").includes('mut-kopf">🦁')
    && quelle("src/features/Einstufung.jsx").includes('" · leicht" : " · schwer"')
    // fachliche Zeichen bleiben
    && quelle("src/features/Sudoku.jsx").includes('"🟢"') && quelle("src/features/Karteikarten.jsx").includes("✅ Lösung")
    && releaseNoteVorhanden("rn-109");
})());

// ---------- v0.84.1: Ruhige Bühne, Etappe 2 – Startseiten-Karten, Übungs-Auswahl, Überschriften ohne Emoji ----------
console.log("== v0.84.1: Ruhige Bühne Etappe 2 ==");
test("v0.84.1: Startseite, Übungs-Auswahl und Kopfzeilen ohne Emojis, Zeichen je Fach", (() => {
  const st = quelle("src/features/Start.jsx");
  const ue = quelle("src/features/Ueben.jsx");
  return versionMindestens("0.84.1")
    && st.includes(">Hallo!<") && !st.includes("🪙 {data.lernstand.muenzen}") && !st.includes("🦁 Mut-Satz")
    && (st + quelle("src/App.jsx")).includes('<Icon name={dunkel ? "sun" : "moon"}') // v0.85: Schalter im Kopf, Eltern-Knopf = Navigation
    && ue.includes("const FACH_ICON = {") && ue.includes("<Icon name={FACH_ICON[f.id]}") && !ue.includes("🎯 empfohlen")
    && !quelle("src/features/Eltern.jsx").includes("<h2>🔧 Elternbereich</h2>")
    && !quelle("src/features/Sudoku.jsx").includes("🧩 Sudoku-Training</h2>")
    && !quelle("src/features/VaultGate.jsx").includes("Willkommen! 👋")
    && quelle("src/styles/tokens.css").includes("button > svg")
    && !quelle("e2e/smoke.spec.js").includes('toContainText("🎯 empfohlen")')
    && releaseNoteVorhanden("rn-108");
})());

// ---------- v0.84: Designrichtung „Ruhige Bühne" – Fundament, Shell, Leitbildschirme ----------
console.log("== v0.84: Design Ruhige Bühne ==");
test("v0.84: Tokens (Papier/Tinte/Gold), Nunito selbst gehostet, Zeichensatz, Tagesbühne, Welten-Kacheln", (() => {
  const css = quelle("src/styles/tokens.css");
  const app = quelle("src/App.jsx");
  const st = quelle("src/features/Start.jsx");
  const ic = quelle("src/features/Icon.jsx");
  return versionMindestens("0.84.0")
    && css.includes("--grund: #f7f3ea") && css.includes("--text: #1e2a3a") && css.includes("--primaer: #e09b2d")
    && css.includes("--tinte:") && css.includes("--schatten:") && css.includes('font-family: "Nunito"')
    && quelle("src/main.jsx").includes("@fontsource/nunito/800.css") // selbst gehostet – CSP font-src 'self' bleibt
    && quelle("index.html").includes("font-src 'self'") && !quelle("index.html").includes("fonts.googleapis")
    && ic.includes("export function Icon") && ic.includes("export function LeoMark") && ic.includes("export const ICON_NAMEN")
    && app.includes('icon: "home"') && app.includes("<Icon name={t.icon}") && !app.includes('label: "🏠 Start"')
    && quelle("src/calc/jetztDran.js").includes("export function jetztDran") && quelle("src/calc/jetztDran.test.js").includes("jetztDran(")
    && st.includes('data-test="jetzt-dran"') && st.includes('data-test="jetzt-dran-los"') && st.includes('"stat-muenzen"')
    && quelle("src/features/Ueben.jsx").includes('data-test="frage-fortschritt"')
    && quelle("src/features/Spielhalle.jsx").includes("const FARBE = {") && quelle("src/features/Spielhalle.jsx").includes('name: "Dino-Rennen"')
    && quelle("src/features/ErstStart.jsx").includes('<LeoMark size={120} stimmung="freut"')
    && quelle("docs/superpowers/specs/2026-11-12-design-ruhige-buehne-design.md").includes("Ruhige Bühne")
    && quelle("e2e/smoke.spec.js").includes('"jetzt-dran-los"')
    && releaseNoteVorhanden("rn-107");
})());

// ---------- v0.83.1: Uhr wie im Schulheft + Heft-Aufgabentypen ----------
console.log("== v0.83.1: Uhr wie im Schulheft ==");
test("v0.83.1: Ziffernblatt mit Zahlen, 60 Strichen und farbigen Zeigern; Heft-Aufgaben in/vor/vergangen/Fahrplan", (() => {
  const ab = quelle("src/features/AufgabenBild.jsx");
  const uz = quelle("src/calc/aufgaben/uhrzeit.js");
  return versionMindestens("0.83.1")
    && ab.includes("Array.from({ length: 60 }") && ab.includes('data-zeiger={name}')
    && ab.includes("UHR_STUNDE") && ab.includes("UHR_MINUTE") && ab.includes('viewBox="0 0 120 120"')
    && uz.includes("const ab = (f, jetzt, delta, x, tipp)") && uz.includes("const um = (f, wert, x, tipp)")
    && uz.includes("Wie spät war es vor") && uz.includes("Wie viel Zeit ist vergangen") && uz.includes("Fahrplan:")
    && uz.includes("Umsteigezeit") && uz.includes("5 ¼ h")
    && quelle("src/calc/uhrzeit.test.js").includes("a.delta")
    && quelle("e2e/smoke.spec.js").includes('data-zeiger="minute"')
    && releaseNoteVorhanden("rn-106");
})());

// ---------- v0.83: Uhrzeit & Zeitspannen ----------
console.log("== v0.83: Uhrzeit & Zeitspannen ==");
test("v0.83: Mathe-Feld muhr mit nachgerechneten Uhr-Loesungen, Sprechweisen und Fahrplan-Aufgaben", (() => {
  const uz = quelle("src/calc/aufgaben/uhrzeit.js");
  return versionMindestens("0.83.0")
    && uz.includes("export function uhrPlus") && uz.includes("export function uhrDauer")
    && uz.includes('key: "muhr"') && uz.includes("dreiviertel") && uz.includes("Fahrplan")
    && uz.includes('art: "uhr"') && uz.includes('art: "uhrplus"')
    && quelle("src/calc/aufgaben/mathe.js").includes("Object.assign(MATHE_DATEN, MK_DATEN, UHR_DATEN") // seit v0.90 + RR_DATEN
    && quelle("src/calc/wozu.js").includes("muhr:")
    && quelle("src/calc/uhrzeit.test.js").includes("uhrPlus(a.bild.von, a.bild.plus)")
    && /MATHE_BEREICHE\.length\)\.toBe\((9|12)\)/.test(quelle("src/calc/engines.test.js")) // seit v0.90: 12
    && quelle("e2e/smoke.spec.js").includes("bereich-muhr")
    && releaseNoteVorhanden("rn-105");
})());

// ---------- v0.82.2: Navigation auf dem iPad in beiden Lagen links ----------
console.log("== v0.82.2: Navigation immer links (Tablet) ==");
test("v0.82.2: Spalte links ab 641 px Breite in beiden Lagen, Handy unten", (() => {
  const app = quelle("src/App.jsx");
  return versionMindestens("0.82.2")
    && app.includes('SEITLICH_QUERY = "(min-width: 641px)"')
    && !app.includes("(orientation: portrait) and (min-width: 641px)")
    && quelle("e2e/smoke.spec.js").includes("const hochkant = vp.width >= 641;")
    && releaseNoteVorhanden("rn-104");
})());

// ---------- v0.82.1: Navigation seitlich auf dem iPad hochkant ----------
console.log("== v0.82.1: Navigation seitlich ==");
test("v0.82.1: Hochkant-Tablet zeigt die Navigation als Spalte links, sonst unten", (() => {
  const app = quelle("src/App.jsx");
  return versionMindestens("0.82.1")
    && app.includes("const SEITLICH_QUERY")
    && (app.includes("(orientation: portrait) and (min-width: 641px)") || app.includes('SEITLICH_QUERY = "(min-width: 641px)"'))
    && app.includes("seitlich ? {") && (app.includes('translateX(-110%)') || app.includes('Die Spalte bleibt stehen')) /* v0.96.1: ohne Ausblenden */
    && (app.includes('paddingLeft: seitlich ? 136') || app.includes('paddingLeft: seitlich ? 124')) // v0.84: schmalere Leiste
    && app.includes('data-test="nav-leiste"')
    && quelle("e2e/smoke.spec.js").includes("Navigation: iPad hochkant seitlich")
    && releaseNoteVorhanden("rn-103");
})());

// ---------- v0.82: Geführter Erst-Start ----------
console.log("== v0.82: Geführter Erst-Start ==");
test("v0.82: Erst-Start in 3 Schritten (Eltern → Übergabe → Welten → Kennenlernen), Bestand bleibt verschont", (() => {
  const ob = quelle("src/calc/onboarding.js");
  const es = quelle("src/features/ErstStart.jsx");
  const st = quelle("src/features/Start.jsx");
  const md = quelle("src/calc/migrateData.js");
  return versionMindestens("0.82.0")
    && ob.includes("export function erstStartLage") && ob.includes('"uebergabe"') && ob.includes("elternWartet")
    && es.includes('data-test="erststart-karte"') && es.includes('data-test="erststart-uebergabe-kind"')
    && es.includes('data-test="erststart-uebergabe-weiter"') && es.includes('data-test="erststart-spaeter"')
    && es.includes('data-test="erststart-fertig"') && es.includes('data-test="erststart-eltern-wartet"')
    && es.includes("tresor.kindModus()")
    && quelle("src/appContext.jsx").includes("kindModus: () => setElternModus(false)")
    && st.includes("<ErstStart />") && st.includes("!erstStartOffen && tresor.elternModus")
    // Bestandsdaten ohne das Feld gelten als fertig, nur ein neues Dokument startet offen
    && md.includes('erstStart: "offen"') && md.includes('istObjekt(quelle.profil) ? "fertig" : "offen"')
    && quelle("src/calc/onboarding.test.js").includes("erstStartLage")
    && quelle("e2e/smoke.spec.js").includes("erststart-uebergabe-kind")
    && releaseNoteVorhanden("rn-102");
})());

// ---------- v0.81.1: Sudoku – „Anderes Rätsel" rechts + Rückfrage ----------
console.log("== v0.81.1: Sudoku-Rückfrage ==");
test("v0.81.1: „Anderes Rätsel\" liegt rechts und fragt bei Spielstand nach (Weiterspielen als Standard)", (() => {
  const ui = quelle("src/features/Sudoku.jsx");
  return versionMindestens("0.81.1")
    && ui.includes('justifyContent: "flex-end"') && ui.includes('data-test="sudoku-neu"')
    && ui.includes("const anderesRaetsel") && ui.includes("Object.keys(gefuellt).length) setFrage(true)")
    && ui.includes('data-test="sudoku-neu-frage"') && ui.includes('data-test="sudoku-neu-nein"')
    && ui.includes('data-test="sudoku-neu-ja"')
    && quelle("e2e/smoke.spec.js").includes("sudoku-neu-frage")
    && releaseNoteVorhanden("rn-101");
})());

// ---------- v0.81: Angel-Wettfischen ----------
console.log("== v0.81: Angel-Wettfischen ==");
test("v0.81: Wettfischen als dritter Welten-Skin (Welt angeln), ohne neue Spiellogik", (() => {
  const wf = quelle("src/spiele/wettfischenSkin.js");
  const sh = quelle("src/features/Spielhalle.jsx");
  return wf.includes("WETTFISCHEN_SKIN") && wf.includes('typ: "abschnitte", abschnitte: 2, chancen: 5')
    && wf.includes("fischenFisch") // die Fang-Animation hat ihr Ziel-Element
    && quelle("src/spiele/wettfischen.json").includes('"entscheidung"')
    && sh.includes("fischen: WETTFISCHEN_SKIN") && sh.includes('welt: "angeln"')
    && quelle("src/calc/elternWerkzeuge.js").includes("Angel-Wettfischen")
    && quelle("src/calc/suche.js").includes("Angel-Wettfischen")
    && quelle("e2e/smoke.spec.js").includes("fischen-start")
    && releaseNoteVorhanden("rn-100");
})());

// ---------- v0.80: Tennis + Fussball auf der Match-Engine ----------
console.log("== v0.80: Ballsport auf der Engine ==");
test("v0.80: Tennis (saetze-Regeln) und Fussball (abschnitte) als Skins, alte Engines entfernt", (() => {
  const bs = quelle("src/spiele/ballsport.js");
  const en = quelle("src/spiele/matchEngine.js");
  const weg = (pfad) => { try { quelle(pfad); return false; } catch { return true; } };
  return bs.includes("TENNIS_SKIN") && bs.includes("FUSSBALL_SKIN")
    && bs.includes('typ: "saetze", punkte: 4, spiele: 2')
    && bs.includes('typ: "abschnitte", abschnitte: 2, chancen: 5')
    && bs.includes("mentalMap") && bs.includes('entscheidung: "tiebreak"') && bs.includes('entscheidung: "elfmeter"')
    && en.includes('"saetze"') && en.includes("rundeVorbei")
    && weg("src/spiele/tennisMatch.js") && weg("src/spiele/fussballMatch.js")
    && quelle("src/features/Spielhalle.jsx").includes("ALLE_SKINS")
    && releaseNoteVorhanden("rn-099");
})());

// ---------- v0.79.3: Anschrift der Verantwortlichen ----------
console.log("== v0.79.3: Anschrift ==");
test("v0.79.3: Verantwortliche vollstaendig (Firma, Anschrift, Vertretung, Kontakt)", (() => {
  const ds = quelle("src/features/Datenschutz.jsx");
  return ds.includes("Am Schmelzofen 34, 79183 Waldkirch")
    && !ds.includes("hier eintragen") // kein offener Platzhalter mehr
    && quelle("docs/VERARBEITUNGSVERZEICHNIS.md").includes("79183 Waldkirch")
    && releaseNoteVorhanden("rn-098");
})());

// ---------- v0.79.2: Datenschutz-Kontakt ----------
console.log("== v0.79.2: Datenschutz-Kontakt ==");
test("v0.79.2: Vertretung und Kontakt-E-Mail benannt, nur die Anschrift bleibt offen", (() => {
  const ds = quelle("src/features/Datenschutz.jsx");
  return ds.includes("Michele Mangieri") && ds.includes("hello@maxclaint.de")
    && quelle("docs/VERARBEITUNGSVERZEICHNIS.md").includes("hello@maxclaint.de")
    && releaseNoteVorhanden("rn-097");
})());

// ---------- v0.79.1: Verantwortliche im Datenschutz ----------
console.log("== v0.79.1: Verantwortliche ==");
test("v0.79.1: MaxClaint GmbH als Verantwortliche benannt, Anschrift-Platzhalter bleibt markiert", (() => {
  return quelle("src/features/Datenschutz.jsx").includes("MaxClaint GmbH")
    && quelle("docs/VERARBEITUNGSVERZEICHNIS.md").includes("MaxClaint GmbH")
    && quelle("docs/FREIGABE-CHECKLISTE.md").includes("SESSION_GEHEIM")
    && releaseNoteVorhanden("rn-096");
})());

// ---------- v0.79: Sudoku-Training ----------
console.log("== v0.79: Sudoku-Training ==");
test("v0.79: Sudoku in Lern-Stufen (4x4 bis 9x9), eindeutige Raetsel, Regel-Highlight", (() => {
  const su = quelle("src/calc/sudoku.js");
  const ui = quelle("src/features/Sudoku.jsx");
  return su.includes("export function sudokuErzeugen") && su.includes("loesungenZaehlen")
    && su.includes("export function konflikte") && su.includes("SUDOKU_STUFEN")
    && su.includes('zahlen: "1\u20134"') && su.includes('zahlen: "1\u20139"')
    && ui.includes("sudoku-zelle-") && ui.includes("sudoku-zahl-") && ui.includes("sudoku-hinweis")
    && ui.includes("leuchten") // Konflikt-Felder LEUCHTEN - die Regel wird sichtbar
    && quelle("src/App.jsx").includes('route === "sudoku"')
    && (quelle("src/features/Start.jsx") + quelle("src/features/Training.jsx") + quelle("src/App.jsx")).includes("zum-sudoku") /* v0.85: Hub Training bzw. Navigation */
    && quelle("src/calc/migrateData.js").includes("sudokuStand")
    && quelle("src/calc/suche.js").includes("Sudoku-Training")
    && quelle("e2e/smoke.spec.js").includes("sudoku-fertig")
    && releaseNoteVorhanden("rn-095");
})());

// ---------- v0.78: Match-Engine + Welten-Spiele ----------
console.log("== v0.78: Match-Engine + Welten-Spiele ==");
test("v0.78: EINE Engine + zwei Renn-Skins, Spielhalle sortiert nach Lieblings-Welten", (() => {
  const en = quelle("src/spiele/matchEngine.js");
  const re = quelle("src/spiele/rennen.js");
  const sh = quelle("src/features/Spielhalle.jsx");
  return en.includes("export function matchStart") && en.includes("MENTAL_IDS")
    && re.includes("DINO_SKIN") && re.includes("RAKETE_SKIN") && re.includes("MATCH_SKINS")
    && re.includes('wissen: "Dino-Wissen"') && re.includes('wissen: "Weltraum-Wissen"')
    && quelle("src/spiele/dino.json").includes('"entscheidung"')
    && quelle("src/spiele/rakete.json").includes('"entscheidung"')
    && (sh.includes("MATCH_SKINS[modus]") || sh.includes("ALLE_SKINS[modus]")) && (sh.includes("⭐ Deine Welt") || sh.includes("Deine Welt")) // v0.84: Abzeichen ohne Stern
    && sh.includes('welt: "dinos"') && sh.includes('welt: "weltraum"')
    && quelle("src/calc/elternWerkzeuge.js").includes("Dino-Rennen")
    && quelle("src/calc/suche.js").includes("Raketen-Rennen")
    && quelle("e2e/smoke.spec.js").includes("dino-start")
    && quelle("e2e/smoke.spec.js").includes("rakete-start")
    && releaseNoteVorhanden("rn-094");
})());

// ---------- v0.77: Willkommens-Weiche + Einladungs-Link ----------
console.log("== v0.77: Willkommens-Weiche ==");
test("v0.77: erste Frage neu/Konto, Einladungs-Link füllt den Code vor, Kopier-Knopf", (() => {
  const vg = quelle("src/features/VaultGate.jsx");
  const el = quelle("src/features/Eltern.jsx");
  return vg.includes("gate-willkommen") && vg.includes("willkommen-neu") && vg.includes("willkommen-konto")
    && vg.includes("function einladungAusUrl") && vg.includes('get("einladung")')
    && el.includes("einladung-link") && el.includes("einladung-kopieren")
    && el.includes("/?einladung=")
    && quelle("e2e/smoke.spec.js").includes("willkommen-neu")
    && quelle("e2e/smoke.spec.js").includes('goto("/?einladung=')
    && releaseNoteVorhanden("rn-093");
})());

// ---------- v0.76: Rebranding „Leos Welten" ----------
console.log("== v0.76: Leos Welten ==");
test("v0.76: sichtbarer Name überall Leos Welten, Infrastruktur-Namen UNVERÄNDERT", (() => {
  return quelle("index.html").includes("<title>Leos Welten</title>")
    && /🦁 Leos Welten|<LeoMark size=\{\d+\} \/> Leos Welten/.test(quelle("src/App.jsx")) // v0.84: Leo-Marke statt Emoji
    && /🦁 Leos Welten|<LeoMark size=\{\d+\} \/> Leos Welten/.test(quelle("src/features/VaultGate.jsx"))
    && quelle("public/manifest.json").includes('"name": "Leos Welten"')
    && quelle("src/features/Karteikarten.jsx").includes("Leos Welten · Kompass 4")
    && quelle("src/features/Eltern.jsx").includes("Leos Welten – Wiederherstellungs-Code")
    // ⚠️ Schutz: Diese Namen sind Teil gespeicherter Daten/Infrastruktur und
    // dürfen NIE mit umbenannt werden (sonst Tresore/Anmeldungen/Deploy kaputt):
    && quelle("src/vault.js").includes('"lernprofi-tresor-ok"')
    && quelle("src/idbShim.js").includes('DB_NAME = "lernprofi"')
    && quelle("src/konto.js").includes("lernprofi-anmeldung:")
    && quelle("wrangler.jsonc").includes('"name": "lernprofi"')
    && releaseNoteVorhanden("rn-092");
})());

// ---------- v0.75: Willkommens-Fragen + Kennenlern-Runde ----------
console.log("== v0.75: Willkommens-Fragen ==");
test("v0.75: Eltern-Fragebogen stellt App ein, Schwerpunkte empfehlen, Einstufung als Kennenlern-Runde", (() => {
  const ob = quelle("src/calc/onboarding.js");
  // seit v0.82 liegen die Fragen-Karten in ErstStart.jsx (Start.jsx bindet sie ein)
  const st = quelle("src/features/Start.jsx") + quelle("src/features/ErstStart.jsx");
  return ob.includes("export const SCHWERPUNKTE") && ob.includes("export function istEmpfohlen")
    && ob.includes("schlägt") // Einstufung schlägt Schwerpunkte (dokumentiert)
    && quelle("src/calc/migrateData.js").includes("schwerpunkte") && quelle("src/calc/migrateData.js").includes("onboardingEltern")
    && st.includes("fragebogen-karte") && st.includes("fb-ok") && st.includes("fb-spaeter")
    && st.includes("Leo lernt dich kennen") && st.includes("einstufung-start")
    && quelle("src/features/Ueben.jsx").includes("istEmpfohlen(")
    && quelle("e2e/smoke.spec.js").includes("fb-schwerpunkt-rechtschreiben")
    && releaseNoteVorhanden("rn-091");
})());

// ---------- v0.74: Familien einladen + Access-Ablösung ----------
console.log("== v0.74: Familien einladen ==");
test("v0.74: Einladungs-Verwaltung im Elternbereich, Stamm-Sitzung trägt ohne Access, Checkliste", (() => {
  const el = quelle("src/features/Eltern.jsx");
  return quelle("src/konto.js").includes("export async function kontoEinladungErzeugen")
    && el.includes("einladung-erzeugen") && el.includes("einladung-code")
    && el.includes('konto.kontoId === "stamm"')
    && !el.includes("Cloudflare Access hat diese Anfrage nicht freigegeben") // Text ohne Access-Pflicht
    && quelle("server/_lib/kontoApi.test.js").includes("ohne Access-Header")
    && quelle("docs/FREIGABE-CHECKLISTE.md").includes("Access abschalten")
    && quelle("e2e/smoke.spec.js").includes("einladung-erzeugen")
    && releaseNoteVorhanden("rn-090");
})());

// ---------- v0.73: DSGVO + Löschkonzept ----------
console.log("== v0.73: DSGVO + Löschkonzept ==");
test("v0.73: Datenschutz-Seite vor Anmeldung, Einwilligung, vollständiges Konto-Löschen", (() => {
  const ds = quelle("src/features/Datenschutz.jsx");
  const ko = quelle("server/_lib/kontoApi.js");
  return ds.includes("datenschutz-seite") && ds.includes("Zero-Knowledge")
    // bis v0.79.2 Platzhalter; seit v0.79.3 vollständige Angaben der Verantwortlichen
    && (ds.includes("vor der Freigabe an weitere Familien hier eintragen")
      || (ds.includes("hello@maxclaint.de") && ds.includes("79183 Waldkirch")))
    && quelle("src/features/VaultGate.jsx").includes("datenschutz-link")
    && quelle("src/features/VaultGate.jsx").includes("einr-einwilligung")
    && quelle("src/features/Eltern.jsx").includes("loesch-ok")
    && quelle("src/features/Eltern.jsx").includes("zum-datenschutz")
    && quelle("src/App.jsx").includes('route === "datenschutz"')
    && ko.includes("/api/konto/loeschen") && ko.includes('kv.list({ prefix: "dok:"')
    && quelle("docs/VERARBEITUNGSVERZEICHNIS.md").includes("Art. 30 DSGVO")
    && quelle("e2e/smoke.spec.js").includes("loesch-ok")
    && releaseNoteVorhanden("rn-089");
})());

// ---------- v0.72: Wiederherstellungs-Code ----------
console.log("== v0.72: Wiederherstellungs-Code ==");
test("v0.72: dritter Umschlag im Tresor, Rettungs-Wege am Gate, Code-Login am Konto", (() => {
  const va = quelle("src/vault.js");
  const vg = quelle("src/features/VaultGate.jsx");
  const ko = quelle("server/_lib/kontoApi.js");
  return va.includes("export async function rettungAnlegen")
    && va.includes("export async function entsperrenMitRettungscode")
    && va.includes("export async function passwortNeuSetzen")
    && va.includes("rettungWrap") && va.includes("RETTUNG_ZEICHEN")
    && vg.includes("pw-vergessen") && vg.includes("gate-rettung") && vg.includes("rett-ok")
    && quelle("src/features/Eltern.jsx").includes("rett-erzeugen")
    && quelle("src/features/Eltern.jsx").includes("rett-code-anzeige")
    && quelle("src/konto.js").includes("rettung:") // Domänen-Trennung des Code-Beweises
    && ko.includes("/api/konto/rettung") && ko.includes("/api/konto/passwort")
    && ko.includes("rettungAuthHash")
    && quelle("e2e/smoke.spec.js").includes("pw-vergessen")
    && releaseNoteVorhanden("rn-088");
})());

// ---------- v0.71: Client-Anmeldung (Familien-Konto) ----------
console.log("== v0.71: Client-Anmeldung ==");
test("v0.71: Anmelde-Beweis getrennt vom Wrap, Gate mit Konto-Wegen, Eltern-Konto-Karte, Stamm-Verknüpfung", (() => {
  const kc = quelle("src/konto.js");
  const vg = quelle("src/features/VaultGate.jsx");
  const el = quelle("src/features/Eltern.jsx");
  return kc.includes("export async function authBeweis") && kc.includes("lernprofi-anmeldung:")
    && quelle("src/crypto.js").includes("export async function geheimnisBits")
    && vg.includes("einr-code") && vg.includes("einr-email")
    && vg.includes("gate-anmelden") && vg.includes("zum-anmelden") && vg.includes("herunterladen")
    && el.includes("eltern-konto") && el.includes("konto-verknuepfen") && el.includes("konto-abmelden")
    && el.includes("entsperrenMitPasswort") // Stamm-Verknüpfung prüft das Passwort LOKAL am Tresor
    && quelle("server/_lib/kontoApi.js").includes("stamm === true")
    // seit v0.77 führt die Willkommens-Weiche zum Anmelde-Weg
    && (quelle("e2e/smoke.spec.js").includes("zum-anmelden") || quelle("e2e/smoke.spec.js").includes("willkommen-konto"))
    && quelle("e2e/smoke.spec.js").includes("not.toContain(PW)") // Passwort verlässt das Gerät nie
    && releaseNoteVorhanden("rn-087");
})());

// ---------- v0.70: Konto-Fundament (Multi-Tenant, Server) ----------
console.log("== v0.70: Konto-Fundament ==");
test("v0.70: Konto-API mit Einladungs-Codes, Sitzungen, Konto-Tresoren und Stamm-Migration", (() => {
  const ko = quelle("server/_lib/kontoApi.js");
  const va = quelle("server/_lib/vaultApi.js");
  return ko.includes("export async function kontoApi") && ko.includes("export async function kontoVonAnfrage")
    && ko.includes("/api/konto/registrieren") && ko.includes("/api/konto/login")
    && ko.includes("einladung:") && ko.includes("SESSION_GEHEIM") && ko.includes("HttpOnly")
    && ko.includes("authHash") && !ko.includes("authBeweis:") // nur der Hash wird gespeichert
    && va.includes("tresor:${konto.kontoId}") && va.includes("dok:${konto.kontoId}:")
    && va.includes("ALT_KV_SCHLUESSEL") // Alt-Lage wandert verlustfrei mit
    && quelle("server/_lib/kiApi.js").includes("STAMM_KONTO") // KI bleibt vorerst Stamm-Konto
    && quelle("server/index.js").includes("kontoApi")
    && quelle("server/_lib/kontoApi.test.js").includes("strikt getrennt")
    && releaseNoteVorhanden("rn-086");
})());

// ---------- v0.69: Drei neue Welten + Interessen-Picker ----------
console.log("== v0.69: Drei neue Welten + Interessen-Picker ==");
test("v0.69: Dinos/Weltraum/Blockwelt in allen Themen-Maps, Interessen im Profil, Picker auf Start", (() => {
  const th = quelle("src/calc/aufgaben/themen.js");
  const sz = quelle("src/calc/aufgaben/saetze.js");
  const d2 = quelle("src/calc/aufgaben/deutsch2.js");
  const mg = quelle("src/calc/migrateData.js");
  // seit v0.82 liegt die Welten-Karte in ErstStart.jsx (Start.jsx bindet sie ein)
  const st = quelle("src/features/Start.jsx") + quelle("src/features/ErstStart.jsx");
  return ["dinos", "weltraum", "gaming"].every((k) =>
    th.includes(`key: "${k}"`)
    && (sz.match(new RegExp(`${k}:`, "g")) || []).length >= 5
    && (d2.match(new RegExp(`${k}:`, "g")) || []).length >= 6)
    && quelle("src/calc/schrift.js").includes("dinos: [")
    && mg.includes("interessen") && mg.includes("THEMEN_KEYS.includes(d.einstellungen.uebungsThema)")
    && st.includes("interessen-karte") && st.includes("interessen-ok") && st.includes("interessen-spaeter")
    && quelle("src/features/Ueben.jsx").includes("data.profil.interessen")
    && quelle("e2e/smoke.spec.js").includes("interesse-dinos")
    && releaseNoteVorhanden("rn-085");
})());

// ---------- v0.68: Hör-Detektiv ----------
console.log("== v0.68: Hör-Detektiv ==");
test("v0.68: Förderbereich nach Fehlermustern + 2-Wochen-Plan mit Familienregel", (() => {
  const h = quelle("src/calc/aufgaben/hoeren.js");
  const kp = quelle("src/calc/kompassPlan.js");
  return h.includes("HOEREN_DATEN") && ["vorne", "dran", "Artikel", "setzen"].every((w) => h.includes(`r:"${w}"`))
    && quelle("src/calc/uebenGruppen.js").includes("HOEREN_BEREICH")
    && kp.includes("export function hoerEinplanen") && kp.includes("FOERDER_FELD_NAMEN")
    && quelle("src/features/Start.jsx").includes("hoer-einplanen")
    && quelle("src/calc/wozu.js").includes("hoeren:")
    && quelle("e2e/smoke.spec.js").includes("hoer-einplanen")
    && releaseNoteVorhanden("rn-084");
})());

// ---------- v0.67: Leo-Regeln v2 ----------
console.log("== v0.67: Leo-Regeln v2 ==");
test("v0.67: Blasen-Zähler, 2-Minuten-Deckel, 3-Punkte-Deckel, Floskel-Verbot, Bericht Aktion-zuerst", (() => {
  const ki = quelle("server/_lib/kiApi.js");
  return quelle("src/features/Ueben.jsx").includes("ki-zaehler")
    && ki.includes("in unter 2 Minuten machbar")
    && ki.includes("höchstens 3 Punkte – nie verschachtelte Listen")
    && ki.includes("Keine Begrüßung, keine Einleitung")
    && ki.includes("Lob nur konkret")
    && ki.includes('"zuerst"') && ki.includes("beginnt mit einem Verb")
    && quelle("src/features/Eltern.jsx").includes("bericht-zuerst")
    && quelle("e2e/smoke.spec.js").includes("ki-zaehler")
    && releaseNoteVorhanden("rn-083");
})());

// ---------- v0.66: Mathekönner ----------
console.log("== v0.66: Mathekönner ==");
test("v0.66: drei Mathekönner-Pools in Mathe verdrahtet, Wochenend-Planer mit Einplan-Karte", (() => {
  const mk = quelle("src/calc/aufgaben/mathekoenner.js");
  const kp = quelle("src/calc/koennerPlan.js");
  return ["mk1x1", "mkgesch", "mkzr"].every((k) => mk.includes(`${k}:`))
    && mk.includes("Rechengeschichten") && mk.includes("Zahlen bis 10 000")
    && /Object\.assign\(MATHE_DATEN, MK_DATEN(, UHR_DATEN)?(, RR_DATEN)?\)/.test(quelle("src/calc/aufgaben/mathe.js")) // seit v0.83 auch UHR_DATEN, seit v0.90 RR_DATEN
    && kp.includes("export function koennerEinplanen") && kp.includes("KOENNER_FELD_NAMEN")
    && quelle("src/calc/kompassPlan.js").includes("KOENNER_FELD_NAMEN")
    && quelle("src/features/Start.jsx").includes("koenner-einplanen")
    && quelle("src/calc/wozu.js").includes("mk1x1:")
    && quelle("e2e/smoke.spec.js").includes("koenner-einplanen")
    && releaseNoteVorhanden("rn-082");
})());

// ---------- v0.65: Suche ----------
console.log("== v0.65: Suche ==");
test("v0.65: flacher Such-Index (bewusst ohne Knowledge Graph), Overlay mit Deep-Links", (() => {
  const s = quelle("src/calc/suche.js");
  const ui = quelle("src/features/Suche.jsx");
  return s.includes("export function sucheIndex") && s.includes("export function suchen")
    && s.includes("OHNE Knowledge Graph") && s.includes('replace(/ß/g, "ss")')
    && quelle("src/calc/uebenGruppen.js").includes("export const DEUTSCH_LISTE")
    && ui.includes("suche-eingabe") && ui.includes("suche-treffer") && ui.includes("uebenZielSetzen(t.ziel.feld)")
    && quelle("src/App.jsx").includes("suche-knopf")
    && quelle("e2e/smoke.spec.js").includes("suche-eingabe")
    && releaseNoteVorhanden("rn-081");
})());

// ---------- v0.64: Termin-Kalender ----------
console.log("== v0.64: Termin-Kalender ==");
test("v0.64: Termine über den Monatskalender in jeder Woche setzen", (() => {
  const w = quelle("src/features/Wochenplan.jsx");
  return w.includes("kt-kalender") && w.includes("kt-datum-") && w.includes("kt-monat-vor")
    && w.includes("kindTermin.datum || tagDatum(plan.montag, kindTermin.tag)")
    && w.includes("kindTermin.tag === null && !kindTermin.datum")
    && w.includes("datum: idx >= 0 ? null : terminDialog.tag")
    && quelle("e2e/smoke.spec.js").includes("kt-datum-")
    && releaseNoteVorhanden("rn-080");
})());

// ---------- v0.63: Kompass-Countdown oben ----------
console.log("== v0.63: Countdown oben ==");
test("v0.63: Kompass-Karte ganz oben mit heutigen Themen und ▶️ in die Übung", (() => {
  const s = quelle("src/features/Start.jsx");
  return s.indexOf('data-test="kompass-karte"') < (s.indexOf("Hallo! 👋") >= 0 ? s.indexOf("Hallo! 👋") : s.indexOf(">Hallo!<")) // v0.84.1: ohne Emoji
    && s.includes("kc-ueben-") && s.includes('data-test="kc-heute"')
    && s.includes("feldVonNotiz(b.notiz)")
    && s.includes("Heute steht kein Kompass-Thema im Plan")
    && quelle("e2e/smoke.spec.js").includes("kc-ueben-")
    && releaseNoteVorhanden("rn-079");
})());

// ---------- v0.62: Eltern-Navigation ----------
console.log("== v0.62: Eltern-Navigation ==");
test("v0.62: Elternbereich in sechs Gruppen mit klebender Tab-Leiste", (() => {
  const e = quelle("src/features/Eltern.jsx");
  return e.includes("ELTERN_GRUPPEN") && e.includes("eb-tab-") && e.includes('position: "sticky"')
    && ["stand", "regeln", "plan", "material", "leo", "konto"].every((g) => e.includes(`tab === "${g}" && `))
    && quelle("e2e/smoke.spec.js").includes("eb-tab-material")
    && releaseNoteVorhanden("rn-078");
})());

// ---------- v0.61: Dokumenten-Ablage ----------
console.log("== v0.61: Dokumenten-Ablage ==");
test("v0.61: verschlüsselte Doks-API (Server) + Ablage-Seite für Kind und Eltern", (() => {
  const api = quelle("server/_lib/vaultApi.js");
  const doks = quelle("src/doks.js");
  const seite = quelle("src/features/Doks.jsx");
  return api.includes("/api\\/doks\\/") && api.includes("DOK_ID") && api.includes("env.TRESOR.delete")
    && quelle("src/crypto.js").includes("export async function bytesVerschluesseln")
    && doks.includes("DOK_KATEGORIEN") && doks.includes("kompass-deutsch")
    && seite.includes("dok-hochladen") && seite.includes("dok-oeffnen-") && seite.includes("tresor.elternModus")
    && quelle("src/features/Ueben.jsx").includes("original-dok")
    && quelle("src/calc/migrateData.js").includes("d.doks")
    && (quelle("src/features/Start.jsx") + quelle("src/features/Training.jsx") + quelle("src/App.jsx")).includes("zum-doks") /* v0.85: Hub Training bzw. Navigation */
    && releaseNoteVorhanden("rn-077");
})());

// ---------- v0.60: Kalender → Übung → Original-Heft ----------
console.log("== v0.60: Original-Verweise ==");
test("v0.60: Kompass-Block im Kalender springt in die Übung, Übung verweist aufs Original-Heft", (() => {
  const kp = quelle("src/calc/kompassPlan.js");
  const w = quelle("src/features/Wochenplan.jsx");
  const u = quelle("src/features/Ueben.jsx");
  return kp.includes("export function feldVonNotiz") && kp.includes("export const KOMPASS_ORIGINAL")
    && w.includes("block-ueben") && w.includes("feldVonNotiz(block.notiz)")
    && u.includes("original-hinweis") && u.includes("KOMPASS_ORIGINAL[runde.key]")
    && quelle("e2e/smoke.spec.js").includes("block-ueben")
    && releaseNoteVorhanden("rn-076");
})());

// ---------- v0.59: Ergebnis-Eingabe im Kasten ----------
console.log("== v0.59: Ergebnis-Eingabe ==");
test("v0.59: Zahlen-Karten fragen das Ergebnis per Eingabefeld ab (objektive Wertung)", (() => {
  const c = quelle("src/calc/karteikasten.js");
  const kk = quelle("src/features/KartenKasten.jsx");
  return c.includes("export function eingabeFelder") && c.includes("export function eingabePruefen")
    && kk.includes("kasten-pruefen") && kk.includes("kasten-eingabe-weiter") && kk.includes("kasten-korrektur-")
    && kk.includes("werten(geprueft.alle)")
    && quelle("e2e/smoke.spec.js").includes("kasten-eingabe-0")
    && releaseNoteVorhanden("rn-075");
})());

// ---------- v0.58: Merkhilfen validiert ----------
console.log("== v0.58: Merkhilfen der Mal-Karten ==");
test("v0.58: jede Einmaleins-Merkhilfe trägt ALLE drei Aufgaben ihrer Karte", (() => {
  const ka = quelle("src/calc/karteikarten.js");
  return ka.includes("8er-Reihe:") && ka.includes("dreimal verdoppeln")
    && ka.includes('vs: "4er-Reihe:\\n4 · 6 = ?\\n4 · 7 = ?\\n4 · 9 = ?"')
    && ka.includes("11 · 8 = ?") && ka.includes("19 · 4 = ?")
    && ka.includes("Dazwischen: 6·7 = 36 + 6")
    && ka.includes("18·5 = 20·5 − 10")
    && releaseNoteVorhanden("rn-074");
})());

// ---------- v0.57.1: Aufgaben untereinander ----------
test("v0.57.1: Mehrfach-Aufgaben zeilenweise, Karten rendern Zeilenumbrüche", (() => {
  const ka = quelle("src/calc/karteikarten.js");
  const f = quelle("src/features/Karteikarten.jsx");
  const kk = quelle("src/features/KartenKasten.jsx");
  return (ka.includes('vs: "7 · 8 = ?\\n6 · 7 = ?\\n8 · 8 = ?"') || ka.includes('vs: "8er-Reihe:\\n8 · 6 = ?\\n8 · 7 = ?\\n8 · 8 = ?"'))
    && (ka.includes('rs: "7 · 8 = 56\\n6 · 7 = 42\\n8 · 8 = 64"') || ka.includes('rs: "8 · 6 = 48\\n8 · 7 = 56\\n8 · 8 = 64"'))
    && ka.includes('vs: "1 m = ? cm\\n1 km = ? m\\n1 € = ? ct"')
    && (f.match(/white-space: pre-line/g) || []).length >= 2
    && (kk.match(/whiteSpace: "pre-line"/g) || []).length >= 2
    && releaseNoteVorhanden("rn-073");
})());

// ---------- v0.57: Einmaleins-Karten ----------
console.log("== v0.57: Einmaleins-Karten ==");
test("v0.57: kleines & großes 1x1 als Karten mit je drei Aufgaben, Zähler auf 64", (() => {
  const ka = quelle("src/calc/karteikarten.js");
  const sm = quelle("e2e/smoke.spec.js");
  return ka.includes("KARTEIKARTEN_EINMALEINS") && ka.includes('id: "m25"') && ka.includes('id: "m32"')
    && (ka.match(/Großes 1x1:/g) || []).length === 4
    && (ka.match(/9er-Reihe:/g) || []).length >= 1
    && sm.includes("16 Seiten · 32 Karten") && sm.includes("64 aktiv")
    && releaseNoteVorhanden("rn-072");
})());

// ---------- v0.56: Uhrzeiten Schritt für Schritt ----------
console.log("== v0.56: Uhr-Rechenweg ==");
test("v0.56: uhrplus mit Start-Uhr, Dauer-Pfeil, ?-Ziel-Uhr und Minuten-Bogen", (() => {
  const b = quelle("src/features/AufgabenBild.jsx");
  return b.includes("uhrplus: Uhrplus") && b.includes("function UhrBild")
    && b.includes("frage={!b.zeigt}") && b.includes("bogenPfad")
    && b.includes("Volle Stunden: Die Minuten bleiben gleich!")
    && b.includes("bis zur vollen Stunde");
})());
test("v0.56: alle Uhr-Rechenaufgaben und die Uhrzeit-Karteikarte nutzen uhrplus", (() => {
  const m = quelle("src/calc/aufgaben/mathe.js");
  const k = quelle("src/calc/karteikarten.js");
  return (m.match(/art:"uhrplus"/g) || []).length >= 10
    && (m.match(/art:"uhrplus",von:"[^"]+",plus:\d+,zeigt:true/g) || []).length >= 5
    && k.includes("bild:{art:\"uhrplus\",von:\"16:18\",plus:45,zeigt:true}")
    && releaseNoteVorhanden("rn-071");
})());

// ---------- v0.55: Längen-Anker & Merkhilfe ----------
console.log("== v0.55: Längen-Anker ==");
test("v0.55: Längen-Anker mit Messpfeil, fünf Alltagsdinge, Zahlen nur im Merk-Bild", (() => {
  const b = quelle("src/features/AufgabenBild.jsx");
  const m = quelle("src/calc/aufgaben/mathe.js");
  return b.includes("laengen: Laengen") && b.includes("LAENGEN_DINGE")
    && ["tuer", "finger", "stift", "lineal", "platz"].every((d) => b.includes(`"${d}"`) || b.includes(`${d}:`))
    && (m.match(/art:"laengen"/g) || []).length >= 10
    && (m.match(/art:"laengen",dinge:\[[^\]]+\],zahlen:true/g) || []).length >= 5;
})());
test("v0.55: Karteikarte m9 mit Anker-Bild, 🧠 heißt überall Merkhilfe", (() => {
  const k = quelle("src/calc/karteikarten.js");
  return k.includes("bild:{art:\"laengen\",dinge:[\"tuer\",\"finger\"],zahlen:true}")
    && quelle("src/features/Karteikarten.jsx").includes("Merkhilfe:")
    && quelle("src/features/KartenKasten.jsx").includes("Merkhilfe:")
    && releaseNoteVorhanden("rn-070");
})());

// ---------- v0.54: Würfel-Bilder ----------
console.log("== v0.54: Würfel-Bilder ==");
test("v0.54: Kantenmodell + Spielwürfel als Bild-Arten mit Zählhilfen", (() => {
  const b = quelle("src/features/AufgabenBild.jsx");
  return b.includes("wuerfel: Wuerfel") && b.includes("spielwuerfel: Spielwuerfel")
    && b.includes("9 durchgezogene + 3 gestrichelte = 12 Kanten")
    && b.includes("6 Flächen · 12 Kanten · 8 Ecken")
    && b.includes("strokeDasharray={hinten ? \"5 4\" : undefined}");
})());
test("v0.54: Würfel-Aufgaben und Karteikarten nutzen die neuen Bilder", (() => {
  const m = quelle("src/calc/aufgaben/mathe.js");
  const k = quelle("src/calc/karteikarten.js");
  return m.includes("merkbild:{art:\"wuerfel\",zeigt:\"flaechen\"}")
    && m.includes("merkbild:{art:\"wuerfel\",zeigt:\"kanten\"}")
    && (m.match(/art:"spielwuerfel",reihe:true/g) || []).length >= 3
    && k.includes("bild:{art:\"spielwuerfel\",reihe:true}")
    && k.includes("bild:{art:\"wuerfel\",zeigt:\"alles\"}")
    && releaseNoteVorhanden("rn-069");
})());

// ---------- v0.53.1: Kartentexte mittig ----------
test("v0.53.1: Karten-Inhalt zentriert im kk-mitte-Container", (() => {
  const f = quelle("src/features/Karteikarten.jsx");
  return f.includes("kk-mitte") && f.includes("justify-content: center")
    && !f.includes("margin: auto 0") && releaseNoteVorhanden("rn-068");
})());

// ---------- v0.53: Grafik-Lösungen & Druck-Härtung ----------
console.log("== v0.53: Karten-Grafiken ==");
test("v0.53: bild-Feld auf Karten, Rückseiten-Grafik in Druck + Kasten, A4-Härtung", (() => {
  const k = quelle("src/calc/karteikarten.js");
  const f = quelle("src/features/Karteikarten.jsx");
  const kk = quelle("src/features/KartenKasten.jsx");
  return (k.match(/bild:\{/g) || []).length >= 8
    && f.includes("karte.bild && <div className=\"kk-bild\"") && f.includes("--text: #1c3a63")
    && f.includes("minmax(0, 1fr)") && f.includes("break-inside: avoid") && f.includes("height: 280mm")
    && kk.includes("karte.bild && <AufgabenBild")
    && releaseNoteVorhanden("rn-067");
})());

// ---------- v0.52: Karten-Verwaltung ----------
console.log("== v0.52: Karten-Verwaltung ==");
test("v0.52: aktiveKarten (aus/eigene), Verwaltung mit Fach-Stand, Kasten nutzt den Satz", (() => {
  const k = quelle("src/calc/karteikarten.js");
  const f = quelle("src/features/Karteikarten.jsx");
  const kk = quelle("src/features/KartenKasten.jsx");
  return k.includes("export function aktiveKarten") && k.includes("kartenAus") && k.includes("eigeneKarten")
    && f.includes('data-test="karten-verwalten"') && f.includes("eigene-plus") && f.includes("kartenFach(stand, k.id)")
    && kk.includes("aktiveKarten(data.einstellungen)")
    && quelle("src/calc/migrateData.js").includes("eigeneKarten")
    && quelle("src/features/Eltern.jsx").includes('data-test="karten-stand"')
    && releaseNoteVorhanden("rn-066");
})());

// ---------- v0.51: Fundus & digitaler Karteikasten ----------
console.log("== v0.51: Fundus & Kasten ==");
test("v0.51: Fundus-Aufgaben, Leitner-Logik, Kasten-Route, Karten-IDs, Migration", (() => {
  const kd = quelle("src/calc/aufgaben/kompassDeutsch.js");
  const kk = quelle("src/calc/karteikasten.js");
  const ka = quelle("src/calc/karteikarten.js");
  const f = quelle("src/features/KartenKasten.jsx");
  const a = quelle("src/App.jsx");
  return kd.includes("FUNDUS") && kd.includes("Büchertauschstation") && kd.includes("LESEN_DATEN.hard.push")
    && kk.includes("KASTEN_ABSTAND = { 1: 1, 2: 3, 3: 7 }") && kk.includes("karteWerten")
    && ka.includes('id: "d32"') && ka.includes('id: "m24"')
    && f.includes('data-test="kasten-start"') && f.includes("karte-gewusst") && f.includes("wiederholung")
    && a.includes('route === "kasten"') && a.includes('"kasten"].includes(route)')
    && quelle("src/calc/migrateData.js").includes("karteikasten")
    && (quelle("src/features/Start.jsx") + quelle("src/features/Training.jsx") + quelle("src/App.jsx")).includes("zum-kasten") /* v0.85: Hub Training bzw. Navigation */
    && releaseNoteVorhanden("rn-065");
})());

// ---------- v0.50.1: Aufgabe/Lösung-Abzeichen ----------
test("v0.50.1: jede Karte trägt das Aufgabe- bzw. Lösungs-Abzeichen", (() => {
  const f = quelle("src/features/Karteikarten.jsx");
  return f.includes("❓ Aufgabe") && f.includes("✅ Lösung") && f.includes("kk-art")
    && releaseNoteVorhanden("rn-064");
})());

// ---------- v0.50: Karteikarten zum Ausdrucken ----------
console.log("== v0.50: Karteikarten ==");
test("v0.50: 32 Karten, Duplex-Spiegelung, Druck-Route, Eltern-Einstieg", (() => {
  const k = quelle("src/calc/karteikarten.js");
  const f = quelle("src/features/Karteikarten.jsx");
  const a = quelle("src/App.jsx");
  const e = quelle("src/features/Eltern.jsx");
  return k.includes("KARTEIKARTEN") && k.includes("kartenSeiten")
    && k.includes("[vier[1], vier[0], vier[3], vier[2]]")
    && f.includes("@media print") && f.includes("size: A4") && f.includes("window.print()")
    && f.includes('data-test="karten-blatt"')
    && a.includes('route === "karten"')
    && e.includes('data-test="karten-oeffnen"')
    && releaseNoteVorhanden("rn-063");
})());

// ---------- v0.49: Fahrplan-Übernahme, Merk-Bilder, Zurück-Navigation ----------
console.log("== v0.49: Fahrplan & Merk-Bilder ==");
test("v0.49: kompassUebernehmen mit Pflicht-zuerst-Regel, Merk-Bilder, navZurueck", (() => {
  const k = quelle("src/calc/kompassPlan.js");
  const f = quelle("src/features/KompassPlan.jsx");
  const ab = quelle("src/features/AufgabenBild.jsx");
  const u = quelle("src/features/Ueben.jsx");
  const ac = quelle("src/appContext.jsx");
  const sk = quelle("src/calc/aufgaben/sachkunde.js");
  return k.includes("export function kompassUebernehmen")
    && k.includes("pflichtSichern") && k.includes('"hausaufgaben"') && k.includes('name.includes("Schlagzeug")')
    && k.includes("ERSETZBAR") && k.includes("!b.fertig")
    && f.includes('data-test="kp-in-plan"')
    && ["stromkreis", "kompassrose", "sonne", "dkarte"].every((a) => ab.includes(`${a}:`))
    && u.includes("a.merkbild && <AufgabenBild") && (sk.match(/merkbild:\{/g) || []).length >= 12
    && ac.includes("navZurueck") && u.includes("kamVonAussen")
    && releaseNoteVorhanden("rn-062");
})());

// ---------- v0.48: Leo-Pädagogik & Lese-Darstellung ----------
console.log("== v0.48: Leo-Pädagogik ==");
test("v0.48: 3-Blasen-Aufbau (Anker/Schritt/Selbst-Check), Lese-Sätze einzeln, Methodik-Doku", (() => {
  const k = quelle("server/_lib/kiApi.js");
  const u = quelle("src/features/Ueben.jsx");
  const d = quelle("docs/LEO-PAEDAGOGIK.md");
  return k.includes("MAX_BLASEN = 3")
    && k.includes("ANKER") && k.includes("SELBST-CHECK") && k.includes("Erst …, dann …")
    && k.includes("Verrate NIEMALS die Lösung")
    && u.includes('data-test="lese-satz"')
    && d.includes("Isolierung der Schwierigkeit") && d.includes("Fehlerkontrolle")
    && releaseNoteVorhanden("rn-061");
})());

// ---------- v0.47: Kompass-Countdown ----------
console.log("== v0.47: Kompass-Countdown ==");
test("v0.47: kompassPlan-Logik, eigener Bereich mit Route, Start-Karte, Auto-Termine", (() => {
  const k = quelle("src/calc/kompassPlan.js");
  const f = quelle("src/features/KompassPlan.jsx");
  const a = quelle("src/App.jsx");
  const st = quelle("src/features/Start.jsx");
  return k.includes("2026-11-18") && k.includes("2026-11-19")
    && k.includes("export function kompassWochen") && k.includes('"gezielt"') && k.includes('"test"')
    && f.includes('data-test="kp-woche"') && f.includes("kp-fokus-") && f.includes("Kompass-Termine automatisch")
    && a.includes('route === "kompass"')
    && st.includes('data-test="kompass-karte"')
    && releaseNoteVorhanden("rn-060");
})());

// ---------- v0.46: Aufgaben-Bilder ----------
console.log("== v0.46: Aufgaben-Bilder ==");
test("v0.46: AufgabenBild-Komponente mit 14 Arten, Pools illustriert, im Üben eingebunden", (() => {
  const bk = quelle("src/features/AufgabenBild.jsx");
  const u = quelle("src/features/Ueben.jsx");
  const m = quelle("src/calc/aufgaben/mathe.js");
  const sk = quelle("src/calc/aufgaben/sachkunde.js");
  return ["strahl", "folge", "mauer", "form", "buchstaben", "kaestchen", "wuerfelturm", "netz", "uhr", "kugeln", "rad", "balken", "striche", "schilder"]
    .every((a) => bk.includes(`${a}:`))
    && bk.includes('data-test="aufgaben-bild"') && bk.includes("data-art")
    && u.includes("<AufgabenBild")
    && (m.match(/bild:\{/g) || []).length >= 50
    && (sk.match(/bild:\{/g) || []).length >= 4
    && sk.includes("vorfahrt-achten")
    && releaseNoteVorhanden("rn-059");
})());

// ---------- v0.45: Gruppen & Leo-Wahl ----------
console.log("== v0.45: Weniger Auswahl ==");
test("v0.45: 5 Deutsch-Gruppen in calc, Leo-Wahl-Knopf und Gruppen-Navigation im Üben", (() => {
  const g = quelle("src/calc/uebenGruppen.js");
  const u = quelle("src/features/Ueben.jsx");
  return ["lesen", "schreiben", "woerter", "saetze", "texte"].every((k) => g.includes(`key: "${k}"`))
    && g.includes("export function leoWahl") && g.includes('typ === "modul"')
    && u.includes('data-test="leo-wahl"') && u.includes("gruppe-zurueck")
    && (u.includes("DEUTSCH_GRUPPEN") || (u.includes("fach.gruppen") && quelle("src/calc/klassen.js").includes("gruppen: DEUTSCH_GRUPPEN"))) // seit v0.87 je Klasse aus klassen.js
    && releaseNoteVorhanden("rn-058");
})());

// ---------- v0.44: Kompass-Training Deutsch ----------
console.log("== v0.44: Kompass-Training ==");
test("v0.44: 6 Kompass-Bereiche vorhanden, in der Übungs-Liste verdrahtet, mit Wozu-Ankern", (() => {
  const k = quelle("src/calc/aufgaben/kompassDeutsch.js");
  const u = quelle("src/features/Ueben.jsx");
  const w = quelle("src/calc/wozu.js");
  return ["lesen", "strategie", "wortfam", "zusnomen", "steigern", "verbform"].every((key) => k.includes(`key: "${key}"`) && w.includes(`${key}:`))
    && k.includes("LESEN_DATEN") && k.includes("kontext: L_")
    && (u.includes("KOMPASS_DEUTSCH_DATEN") || quelle("src/calc/klassen.js").includes("...KOMPASS_DEUTSCH_DATEN")) // seit v0.87 in klassen.js
    && (u.includes("KOMPASS_DEUTSCH_BEREICHE") || quelle("src/calc/uebenGruppen.js").includes("...KOMPASS_DEUTSCH_BEREICHE"))
    && u.includes('data-test="frage-kontext"')
    && releaseNoteVorhanden("rn-057");
})());

// ---------- v0.43: Aufgeräumter Plan & eigene Kategorien ----------
console.log("== v0.43: Plan-Kategorien ==");
test("v0.43: Palette hinter dem Termin-Knopf, bausteinListe/-Anzeige, Eltern-Kategorien, Migration", (() => {
  const w = quelle("src/calc/wochenplan.js");
  const f = quelle("src/features/Wochenplan.jsx");
  const e = quelle("src/features/Eltern.jsx");
  return w.includes("export function bausteinListe") && w.includes("export function bausteinAnzeige")
    && f.includes('data-test="kat-suche"') && f.includes('data-test="kat-frei"') && f.includes('data-test="kat-termin"')
    && f.includes("palette &&")
    && e.includes('data-test="kat-bearbeiten"') && e.includes("kat-eigen-plus") && e.includes("kat-speichern")
    && quelle("src/calc/migrateData.js").includes("d.einstellungen.bausteine")
    && releaseNoteVorhanden("rn-056");
})());

// ---------- v0.42: Einträge bearbeiten ----------
console.log("== v0.42: Einträge bearbeiten ==");
test("v0.42: blockTyp in calc, Wechsel-Modus im Fenster-Dialog, Termin-Bearbeiten (Plan + Eltern)", (() => {
  const w = quelle("src/calc/wochenplan.js");
  const f = quelle("src/features/Wochenplan.jsx");
  const e = quelle("src/features/Eltern.jsx");
  return w.includes("export function blockTyp")
    && f.includes('data-test="block-wechsel"') && f.includes("wechselId")
    && f.includes('data-test="termin-bearbeiten"') && f.includes("editId")
    && e.includes('data-test="termin-edit"')
    && releaseNoteVorhanden("rn-055");
})());

// ---------- v0.41: Serien für Bausteine ----------
console.log("== v0.41: Baustein-Serien ==");
test("v0.41: blockSerie/blockSerieEntfernen mit Marker, HA-Ferien-Skip, Editor-Knöpfe", (() => {
  const w = quelle("src/calc/wochenplan.js");
  const f = quelle("src/features/Wochenplan.jsx");
  return w.includes("blockSerie") && w.includes("blockSerieEntfernen")
    && w.includes('typ === "hausaufgaben" && schulfreiAm(datum)')
    && w.includes("#${block.id}")
    && f.includes("block-serie-") && f.includes('data-test="block-serie-entfernen"')
    && releaseNoteVorhanden("rn-054");
})());

// ---------- v0.40: Serientermine ----------
console.log("== v0.40: Serientermine ==");
test("v0.40: terminSerie überspringt Ferien, Serie gemeinsam löschbar, Migration erhält serie", (() => {
  const w = quelle("src/calc/wochenplan.js");
  const f = quelle("src/features/Wochenplan.jsx");
  return w.includes("terminSerie") && w.includes("schulfreiAm(d)) continue")
    && f.includes("kt-serie-") && f.includes('data-test="serie-entfernen"')
    && f.includes('"schuljahr" ? SCHULJAHR.bis')
    && quelle("src/calc/migrateData.js").includes("t.serie")
    && releaseNoteVorhanden("rn-053");
})());

// ---------- v0.39.1: Heute-Sprung überall ----------
console.log("== v0.39.1: Heute-Fix ==");
test("v0.39.1: Heute setzt Woche UND Monat; Wochen-Pfeile nur in der Wochenansicht", (() => {
  const f = quelle("src/features/Wochenplan.jsx");
  return f.includes("setMonat({ jahr: parseInt(heute.slice(0, 4)")
    && f.includes('{ansicht === "woche" && (')
    && f.includes("Monat der angezeigten Woche")
    && releaseNoteVorhanden("rn-052");
})());

// ---------- v0.39: Schuljahres-Kalender ----------
console.log("== v0.39: Schuljahres-Kalender ==");
test("v0.39: APP_VERSION mindestens 0.39.0", versionMindestens("0.39.0"));
test("v0.39: BW-Ferien 2026/27 + Feiertage als Daten, Ferientage ganztags planbar", (() => {
  const k = quelle("src/calc/kalender.js");
  return k.includes('"2026-10-26"') && k.includes('"2027-07-29"') && k.includes("Christi Himmelfahrt")
    && k.includes("schulfreiAm") && k.includes("monatsGitter")
    && quelle("src/calc/wochenplan.js").includes("tagesStunden(tag, datum)")
    && quelle("src/calc/wochenplan.js").includes("schulfreiAm")
    && releaseNoteVorhanden("rn-051");
})());
test("v0.39: Mehr-Wochen-Dokument (plaene je Montag) mit Alt-Format-Anhebung", (() => {
  return quelle("src/calc/wochenplan.js").includes("planSchreiben")
    && quelle("src/calc/wochenplan.js").includes("plan.plaene[montag]")
    && quelle("src/calc/migrateData.js").includes("wochePruefen")
    && quelle("src/features/Start.jsx").includes("planSchreiben");
})());
test("v0.39: Wochen-Blättern (◀ Heute ▶) und Monatsblatt mit Ferien-Legende", (() => {
  const f = quelle("src/features/Wochenplan.jsx");
  return f.includes('data-test="woche-zurueck"') && f.includes('data-test="ansicht-monat"')
    && f.includes('data-test="kalender-monat"') && f.includes("mt-${d}")
    && f.includes('data-test="monat-titel"') && f.includes('data-test="kalender-ferien"')
    && f.includes("MonatsBlatt");
})());

// ---------- v0.38: Morgen-Auffrischung am Testtag ----------
console.log("== v0.38: Auffrischung ==");
test("v0.38: Auffrisch-Zeile im Plan-Tageskopf und in der Heute-Ansicht", (() => {
  return quelle("src/calc/wochenplan.js").includes("auffrischungen")
    && quelle("src/calc/wochenplan.js").includes("kurz auffrischen (5 Min)")
    && quelle("src/features/Wochenplan.jsx").includes("auffrischung-")
    && quelle("src/features/Wochenplan.jsx").includes("Vor der Schule")
    && quelle("src/features/Start.jsx").includes('data-test="heute-auffrischung"')
    && releaseNoteVorhanden("rn-050");
})());

// ---------- v0.37: Auto-Sicherung + Auto-Abholen ----------
console.log("== v0.37: Auto-Sync ==");
test("v0.37: Autosave entprellt im Hintergrund, Konflikt nie still überschrieben", (() => {
  const a = quelle("src/appContext.jsx");
  return a.includes("AUTOSYNC_RUHE_MS") && a.includes("autoHochladen") && a.includes("autoSyncAnstossen")
    && a.includes('"konflikt"') && a.includes("AUTOSYNC_NEUVERSUCH_MS")
    && quelle("src/sync.js").includes("DIRTY_SCHLUESSEL")
    && releaseNoteVorhanden("rn-049");
})());
test("v0.37: Von-bis – Dauer im Raster, Span-Prüfung, Editor-Endzeiten, Folgefenster", (() => {
  const w = quelle("src/calc/wochenplan.js");
  const f = quelle("src/features/Wochenplan.jsx");
  return w.includes("spanFrei") && w.includes("blockDauer") && w.includes("blockDauerVon")
    && f.includes("dauer-${ende}") && f.includes('data-test="plan-block-folge"')
    && f.includes("bis {uhr(block.slot + blockDauerVon(block))}");
})());
test("v0.37: Auto-Abholen beim Anmelden nur ohne lokale offene Änderungen, mit Rücklage bei Schlüssel-Mismatch", (() => {
  const a = quelle("src/appContext.jsx");
  return a.includes("s.rev > lokalRev && !dirty") && a.includes("alteMeta")
    && a.includes("herunterladen") && a.includes('data-test="autosync-status"') === false
    && quelle("src/features/Eltern.jsx").includes('data-test="autosync-status"');
})());

// ---------- v0.36: Angeln, Schlagzeug 10 Min, Sportart-Frage ----------
console.log("== v0.36: Bausteine erweitert ==");
test("v0.36: Angeln-Baustein, Schlagzeug als 10-Min-Einheit, Sport fragt nach der Sportart", (() => {
  const w = quelle("src/calc/wochenplan.js");
  const f = quelle("src/features/Wochenplan.jsx");
  return w.includes('typ: "angeln"') && w.includes("kurz: true")
    && f.includes('typ === "freunde" || typ === "sport"')
    && f.includes("Welcher Sport?") && f.includes("|| b.kurz")
    && releaseNoteVorhanden("rn-048");
})());

// ---------- v0.35: Fenster-Dialog mit Suche + Freitext ----------
console.log("== v0.35: Fenster-Dialog ==");
test("v0.35: Direkt-Tipp aufs Fenster – Suche, Vordefiniertes, Freitext als ⭐-Baustein", (() => {
  const w = quelle("src/calc/wochenplan.js");
  const f = quelle("src/features/Wochenplan.jsx");
  return w.includes('typ: "eigen"') && f.includes('data-test="fenster-dialog"')
    && f.includes('data-test="fenster-suche"') && f.includes("fenster-wahl-")
    && f.includes('data-test="fenster-frei"') && f.includes('block.typ === "eigen"')
    && quelle("src/features/Start.jsx").includes('b.typ === "eigen"')
    && releaseNoteVorhanden("rn-047");
})());

// ---------- v0.34: Haken zurück, Mathe/Deutsch, Kind-Termine ----------
console.log("== v0.34: Haken zurück + eigene Termine ==");
test("v0.34: APP_VERSION mindestens 0.34.0", versionMindestens("0.34.0"));
test("v0.34: blockUnfertig mit gezaehlt-Merker; Mathe/Deutsch ausgeschrieben, lernen verborgen", (() => {
  const w = quelle("src/calc/wochenplan.js");
  return w.includes("blockUnfertig") && w.includes("gezaehlt: true")
    && w.includes('typ: "mathe", name: "Mathe üben"') && w.includes('typ: "deutsch", name: "Deutsch üben"')
    && w.includes("verborgen: true")
    && quelle("src/features/Start.jsx").includes('data-test="heute-unhaken"')
    && quelle("src/features/Start.jsx").includes("!block.gezaehlt")
    && releaseNoteVorhanden("rn-046");
})());
test("v0.34: Kind trägt Termine selbst ein und entfernt sie per Kärtchen-Dialog", (() => {
  const f = quelle("src/features/Wochenplan.jsx");
  return f.includes('data-test="kind-termin"') && f.includes("kt-art-") && f.includes("kt-tag-")
    && f.includes('data-test="kt-ok"') && f.includes('data-test="termin-dialog"')
    && f.includes('data-test="termin-entfernen"')
    // Verborgen-Filter lebte erst in der Oberfläche, seit v0.43 in calc/bausteinListe
    && (f.includes("verborgen") || quelle("src/calc/wochenplan.js").includes("!b.verborgen && !aus.includes(b.typ)"));
})());

// ---------- v0.33: Verschieben, Familienregel, Ausfall-Liste, Vorlage ----------
console.log("== v0.33: Verschieben + Familienregel ==");
test("v0.33: APP_VERSION mindestens 0.33.0", versionMindestens("0.33.0"));
test("v0.33: blockVerschieben + wocheKopieren + Reihenfolge-Regel in der Logik", (() => {
  const w = quelle("src/calc/wochenplan.js");
  return w.includes("blockVerschieben") && w.includes("wocheKopieren")
    && w.includes('"reihenfolge"') && w.includes("hausVorher") && w.includes("schlagzeugVorher")
    && w.includes("boxen > maxLern") // HA verdrängt das Üben nicht
    && releaseNoteVorhanden("rn-045");
})());
test("v0.33: UI – Ziehen platzierter Bausteine, Verschieb-Modus, Ausfall-Liste, Kopier-Knopf, Scroll-Fühler", (() => {
  const f = quelle("src/features/Wochenplan.jsx");
  const a = quelle("src/App.jsx");
  return f.includes("block-${block?.id") && f.includes('data-test="block-verschieben"')
    && f.includes('data-test="verschieb-hinweis"') && f.includes('data-test="ausfall-liste"')
    && f.includes('data-test="plan-kopieren"')
    && a.includes("capture: true") && a.includes("scrollingElement");
})());

// ---------- v0.32: Farben, Mittagsblock, Arzttermin, Nav-Ausblenden ----------
console.log("== v0.32: Farben + Mittagsblock ==");
test("v0.32: APP_VERSION mindestens 0.32.0", versionMindestens("0.32.0"));
test("v0.32: Mittag 13-14 an allen Tagen erzwungen, Arzttermin ohne Ausgleich, Fr Sport bis 13", (() => {
  const w = quelle("src/calc/wochenplan.js");
  return w.includes("mittagErzwingen") && w.includes('name: "Mittag & Spielzeit"')
    && w.includes("[0, 1, 2, 3, 4, 5, 6].map") && w.includes('typ: "arzt"')
    && w.includes("i.ausgleich !== false")
    && w.includes("SCHUL_RASTER = [[470, 515]") // seit v0.86: Stundenplan ist Familien-Datum, im Code steht nur das Raster
    && quelle("src/calc/migrateData.js").includes("mittagErzwingen(")
    && releaseNoteVorhanden("rn-044");
})());
test("v0.32: Farb-System (frei grün, blockiert orange) mit Legende; Nav blendet beim Scrollen aus", (() => {
  const f = quelle("src/features/Wochenplan.jsx");
  const a = quelle("src/App.jsx");
  return f.includes('data-test="plan-legende"') && f.includes("var(--ok) 7%")
    && f.includes("var(--warn) 16%")
    && a.includes("navWeg") && a.includes('"translateY(110%)"') && a.includes('data-test="nav-leiste"');
})());

// ---------- v0.31.1: Ausfall-Fenster bebaubar ----------
console.log("== v0.31.1: Ausfall-Fix ==");
test("v0.31.1: freie Ausfall-Fenster antippbar, Zurückholen räumt Fenster-Blöcke", (() => {
  return quelle("src/features/Wochenplan.jsx").includes("!istAusgefallen(plan, tagIdx, f.beginn)")
    && quelle("src/calc/wochenplan.js").includes("b.slot >= beginn && b.slot < beginn + dauer")
    && releaseNoteVorhanden("rn-043");
})());

// ---------- v0.31: Termin-Ausfälle ----------
console.log("== v0.31: Termin-Ausfälle ==");
test("v0.31: APP_VERSION mindestens 0.31.0", versionMindestens("0.31.0"));
test("v0.31: Ausfall-Logik je Woche + Dialog + Zurückholen + Wächter ohne Ausfälle", (() => {
  const w = quelle("src/calc/wochenplan.js");
  const f = quelle("src/features/Wochenplan.jsx");
  return w.includes("istAusgefallen") && w.includes("ausfallSetzen") && w.includes("ausfallAufheben")
    && w.includes("!istAusgefallen(plan, i, f.beginn)")
    && f.includes('data-test="fest-dialog"') && f.includes('data-test="fest-ausfall"')
    && f.includes('data-test="ausfall-zurueck"') && f.includes("fällt aus")
    && quelle("src/features/Start.jsx").includes("istAusgefallen")
    && quelle("src/calc/migrateData.js").includes("ausfaelle")
    && releaseNoteVorhanden("rn-042");
})());

// ---------- v0.30.2: Schulstunden mit Zeitfenstern ----------
console.log("== v0.30.2: Schul-Zeitfenster ==");
test("v0.30.2: Anzeige-Zeilen mit von-bis und einsortierten Pausen", (() => {
  const w = quelle("src/calc/wochenplan.js");
  return w.includes("SCHUL_PAUSEN") && w.includes("schulZeilen")
    && w.includes("[560, 575], [670, 685]")
    && quelle("src/features/Wochenplan.jsx").includes("uhr(z.von)}–{uhr(z.bis)")
    && releaseNoteVorhanden("rn-041");
})());

// ---------- v0.30.1: Stundenplan-Korrektur Montag ----------
console.log("== v0.30.1: Stundenplan-Korrektur ==");
test("v0.30.1: Montag 12:15 ist Italienisch (regulär)", (() => {
  const w = quelle("src/calc/wochenplan.js");
  // seit v0.86: kein Stundenplan mehr im Code – die 6. Stunde (12:15–13:00) lebt nur noch als Raster-Slot
  return w.includes("[735, 780]]") && !w.includes("SCHULSTUNDEN = {") && releaseNoteVorhanden("rn-040");
})());

// ---------- v0.30: Baustein-Notizen ----------
console.log("== v0.30: Baustein-Notizen ==");
test("v0.30: APP_VERSION mindestens 0.30.0", versionMindestens("0.30.0"));
test("v0.30: Release-Note rn-039 vorhanden", releaseNoteVorhanden("rn-039"));
test("v0.30: blockNotiz (trimmen/kürzen) + Editor mit Freunde-Frage + Anzeige", (() => {
  const w = quelle("src/calc/wochenplan.js");
  const f = quelle("src/features/Wochenplan.jsx");
  return w.includes("blockNotiz") && w.includes("slice(0, 24)")
    && f.includes('data-test="block-editor"') && f.includes('data-test="notiz-feld"')
    && f.includes('data-test="notiz-ok"') && f.includes('data-test="notiz-weg"')
    && f.includes("Mit wem triffst du dich?") && f.includes("block.notiz &&")
    && quelle("src/features/Start.jsx").includes("b.notiz");
})());

// ---------- v0.29: Schul-Vormittag im Plan ----------
console.log("== v0.29: Schul-Vormittag ==");
test("v0.29: APP_VERSION mindestens 0.29.0", versionMindestens("0.29.0"));
test("v0.29: Release-Note rn-038 vorhanden", releaseNoteVorhanden("rn-038"));
test("v0.29: Stundenplan hinterlegt – 5 Tage, AG-Kennzeichnung, keine Lehrkraft-Namen", (() => {
  const w = quelle("src/calc/wochenplan.js");
  // seit v0.86: Der Stundenplan ist ein Datum der Familie (einstellungen.schule.stunden, Eltern-Editor);
  // im Code stehen nur Raster, Leser und die AG-Kennzeichnung – keine Fächer, keine Namen.
  return w.includes("schulFaecher(schule, tag)") && w.includes("stundenplanAusText") && w.includes("(AG)")
    && !w.includes("SCHULSTUNDEN = {") && w.includes("SCHULE_STANDARD")
    && quelle("src/calc/migrateData.js").includes("d.einstellungen.schule =");
})());
test("v0.29: Schulstunden-Toggle im Plan + Heute-in-der-Schule-Zeile", (() => {
  return quelle("src/features/Wochenplan.jsx").includes('data-test="schule-zeigen"')
    && /schulStunden|schulZeilen/.test(quelle("src/features/Wochenplan.jsx")) // seit v0.30.2 Zeilen mit Pausen
    && quelle("src/features/Start.jsx").includes('data-test="heute-schule"');
})());

// ---------- v0.28: 30-Min-Fenster, Wochenende, KW + Routine ----------
console.log("== v0.28: Halbe Stunden + Routine ==");
test("v0.28: APP_VERSION mindestens 0.28.0", versionMindestens("0.28.0"));
test("v0.28: Release-Note rn-037 vorhanden", releaseNoteVorhanden("rn-037"));
test("v0.28: Minuten-Slots – Werktag ab 13 Uhr (Spielzeit), Wochenende ab 9, Termine mit Dauer", (() => {
  const w = quelle("src/calc/wochenplan.js");
  return w.includes("SLOT_MIN = 30") && w.includes("WERKTAG_START = 13 * 60")
    && w.includes("WOCHEMEND_START") === false && w.includes("WOCHENEND_START = 9 * 60")
    && (w.includes('name: "Spielzeit"') || w.includes('name: "Mittag & Spielzeit"')) // seit v0.32 Mittagsblock
    && (w.includes("dauer: 30") || quelle("src/calc/testFixtures.js").includes("dauer: 30")) // seit v0.86: Termine mit Dauer nur noch als fiktive Testdaten
    && w.includes("f.beginn + f.dauer")
    && quelle("src/calc/migrateData.js").includes("(f.slot + 14) * 60");
})());
test("v0.28: Kalenderwoche, Folgewoche-Vorplanung und Routine ohne Freunde-Zeit", (() => {
  const w = quelle("src/calc/wochenplan.js");
  const f = quelle("src/features/Wochenplan.jsx");
  return w.includes("kalenderWoche") && w.includes("naechste") && w.includes("routineAusPlan")
    && w.includes("routineAnwenden") && w.includes('b.typ !== "freunde"')
    && f.includes('data-test="plan-kw"') && f.includes('data-test="woche-naechste"')
    && f.includes('data-test="routine-speichern"') && f.includes('data-test="routine-uebernehmen"')
    && quelle("src/calc/migrateData.js").includes("planRoutine");
})());

// ---------- v0.27: Zeitfenster, feste Termine, Heute-Ansicht ----------
console.log("== v0.27: Zeitfenster + Heute-Ansicht ==");
test("v0.27: APP_VERSION mindestens 0.27.0", versionMindestens("0.27.0"));
test("v0.27: Release-Note rn-036 vorhanden", releaseNoteVorhanden("rn-036"));
test("v0.27: Slots 14-19, feste Termine als Daten, Wächter zählt Aktiv-Termine", (() => {
  const w = quelle("src/calc/wochenplan.js");
  return (w.includes("SLOT_STUNDEN = [14, 15, 16, 17, 18]") || w.includes("WERKTAG_START")) // seit v0.28 Minuten-Slots
    && w.includes("FESTE_TERMINE_STANDARD")
    && w.includes("festerTermin") && w.includes("slotBelegt") && w.includes("SCHULE")
    && w.includes("FESTE_TERMINE_STANDARD = []") && w.includes("f.aktiv") // seit v0.86: Startwert leer, Termine nur im Tresor
    && w.includes('typ: "hausaufgaben"')
    && quelle("src/calc/migrateData.js").includes("festeTermine");
})());
test("v0.27: Plan-Board – Stunden-Raster, 🔒-Felder, Schule im Tageskopf, breite Ansicht, Nav-Tab", (() => {
  const f = quelle("src/features/Wochenplan.jsx");
  return f.includes("StundenSlot") && f.includes("fest-") && f.includes("slot-")
    && (f.includes("SCHULE.text") || f.includes("schuleText(schuleDaten)")) && f.includes("festerTermin")
    && quelle("src/App.jsx").includes('route === "plan" ? "min(1360px') 
    && quelle("src/App.jsx").includes("nav-plan");
})());
test("v0.27: Heute-Ansicht mit Abhaken, Tages-Münze nur 1×, Pausen-Uhr, Bilanz", (() => {
  const st = quelle("src/features/Start.jsx");
  return st.includes('data-test="heute-plan"') && st.includes('data-test="heute-haken"')
    && st.includes('data-test="heute-fest"') && st.includes("belohnungEintragen")
    && st.includes("heuteBelohnt") && st.includes('data-test="heute-geschafft"')
    && quelle("src/App.jsx").includes('data-test="pause-countdown"')
    && quelle("src/calc/wochenplan.js").includes("wochenBilanz")
    && quelle("src/features/Wochenplan.jsx").includes('data-test="plan-bilanz"');
})());

// ---------- v0.26: Mein Wochenplan ----------
console.log("== v0.26: Mein Wochenplan ==");
test("v0.26: APP_VERSION mindestens 0.26.0", versionMindestens("0.26.0"));
test("v0.26: Release-Note rn-035 vorhanden", releaseNoteVorhanden("rn-035"));
test("v0.26: Plan-Logik – Bausteine, Wochen-Rechnung, Wächter mit Verteil-Empfehlung", (() => {
  const w = quelle("src/calc/wochenplan.js");
  return w.includes("BAUSTEINE") && w.includes("wochenMontag") && w.includes("planPruefung")
    && w.includes("blockHinzu") && w.includes('"voll"') && w.includes('"einseitig"')
    && w.includes("Verteilt") && w.includes("LERN_MINUTEN") && w.includes("TERMIN_ARTEN");
})());
test("v0.26: Plan-Seite – Antippen UND Ziehen (dnd-kit), Ampel, Hinweise", (() => {
  const f = quelle("src/features/Wochenplan.jsx");
  return f.includes("@dnd-kit/core") && f.includes("useDraggable") && f.includes("useDroppable")
    && f.includes("baustein-") && f.includes('data-test="plan-block"') && f.includes("ampel-")
    && f.includes('data-test="plan-wahl-hinweis"') && f.includes('data-test="plan-hinweise"')
    && quelle("package.json").includes("@dnd-kit/core");
})());
test("v0.26: Termine im Elternbereich + Datenmodell (wochenplan, termine)", (() => {
  const e = quelle("src/features/Eltern.jsx");
  return e.includes('data-test="termin-plus"') && e.includes('data-test="termin-weg"')
    && e.includes('data-test="termin-art"')
    && quelle("src/calc/migrateData.js").includes("wochenplan")
    && quelle("src/calc/migrateData.js").includes("termine")
    && quelle("src/App.jsx").includes('route === "plan"')
    && (quelle("src/features/Start.jsx").includes('data-test="zum-plan"') || quelle("src/App.jsx").includes('"nav-plan"')) /* v0.85: Plan nur noch über die Navigation */;
})());
test("v0.26: keep_vars schützt Dashboard-Secrets vor Git-Deploys", (() => {
  return quelle("wrangler.jsonc").includes('"keep_vars": true')
    && quelle("docs/DEPLOY-CLOUDFLARE.md").includes("keep_vars");
})());

// ---------- v0.25: Wochenbericht + persönliche Übungssätze ----------
console.log("== v0.25: Wochenbericht + Übungssätze ==");
test("v0.25: APP_VERSION mindestens 0.25.0", versionMindestens("0.25.0"));
test("v0.25: Release-Note rn-034 vorhanden", releaseNoteVorhanden("rn-034"));
test("v0.25: Server-Endpunkte bericht + saetze mit strengen Stutzern", (() => {
  const k = quelle("server/_lib/kiApi.js");
  return k.includes("/api/ki/bericht") && k.includes("/api/ki/saetze")
    && k.includes("berichtZurechtstutzen") && k.includes("saetzeZurechtstutzen")
    && k.includes('zweck: "bericht"') && k.includes('zweck: "saetze"')
    && k.includes("weglassen, nie abschneiden") && k.includes("LEO_BERICHT") && k.includes("LEO_SAETZE");
})());
test("v0.25: Berichtsdaten anonym (kein Name) und nur 7 Tage", (() => {
  const b = quelle("src/calc/bericht.js");
  return b.includes("berichtDaten") && b.includes("isoMinusTage") && !b.includes("profil.name")
    && quelle("src/calc/bericht.test.js").includes('not.toContain("Geheim")');
})());
test("v0.25: Eltern prüfen Satz-Vorschläge VOR dem Einspielen; Schreib-Training nutzt eigene Sätze", (() => {
  const e = quelle("src/features/Eltern.jsx");
  return e.includes('data-test="saetze-woerter"') && e.includes('data-test="satz-vorschlag"')
    && e.includes('data-test="saetze-einspielen"') && e.includes('data-test="saetze-leeren"')
    && e.includes('data-test="bericht-knopf"') && e.includes('data-test="bericht-ansicht"')
    && quelle("src/calc/schrift.js").includes("eigene")
    && quelle("src/features/Schrift.jsx").includes('data-test="schrift-eigene"')
    && quelle("src/calc/migrateData.js").includes("eigeneSaetze");
})());
test("v0.25: alle 5 KI-Freigaben scharf (keine „bald“-Zeile mehr)", (() => {
  const e = quelle("src/features/Eltern.jsx");
  return ["erklaeren", "schrift", "aufsatz", "bericht", "saetze"]
    .every((k) => new RegExp('\\{ key: "' + k + '",[^\\n]*da: true').test(e));
})());

// ---------- v0.24: Aufsatz-Check + Blatt-Anzeige ----------
console.log("== v0.24: Aufsatz-Check ==");
test("v0.24: APP_VERSION mindestens 0.24.0", versionMindestens("0.24.0"));
test("v0.24: Release-Note rn-033 vorhanden", releaseNoteVorhanden("rn-033"));
test("v0.24: Server-Endpunkt /api/ki/aufsatz mit Textart-Kriterien und Ein-Stellen-Regel", (() => {
  const k = quelle("server/_lib/kiApi.js");
  return k.includes("/api/ki/aufsatz") && k.includes("AUFSATZ_KRITERIEN") && k.includes("Vorgangsbeschreibung")
    && k.includes("aufsatzZurechtstutzen") && k.includes("NIEMALS eine Fehlerliste")
    && k.includes('zweck: "aufsatz"');
})());
test("v0.24: Aufsatz-Seite – Textarten, markierte Tipp-Stelle, Belohnung 1× am Tag", (() => {
  const f = quelle("src/features/Aufsatz.jsx");
  return f.includes("TEXTARTEN") && f.includes("aufsatz-art-") && f.includes('key: "vorgang"')
    && f.includes('data-test="aufsatz-tipp"') && f.includes("<mark") && f.includes("schonHeute ? {} :")
    && f.includes('data-test="aufsatz-freigabe-hinweis"') && f.includes("bildVerkleinern(datei, 1280");
})());
test("v0.24: Route + Start-Kachel + Eltern-Freigabe aufsatz scharf + Datenfeld", (() => {
  return quelle("src/App.jsx").includes('route === "aufsatz"')
    && (quelle("src/features/Start.jsx") + quelle("src/features/Training.jsx") + quelle("src/App.jsx")).includes("zum-aufsatz") /* v0.85: Hub Training bzw. Navigation */
    && /\{ key: "aufsatz",[^\n]*da: true/.test(quelle("src/features/Eltern.jsx"))
    && quelle("src/calc/migrateData.js").includes("lernstand.aufsatz");
})());
test("v0.24: Schrift-Reise – Blatt antippen öffnet Groß-Ansicht, bessere Auflösung gespeichert", (() => {
  const f = quelle("src/features/Schrift.jsx");
  return f.includes('data-test="blatt-anzeige"') && f.includes('data-test="blatt-zu"')
    && f.includes("anzeige.gross || anzeige.thumb") && f.includes("bildVerkleinern(datei, 640")
    && quelle("src/foto.js").includes("toDataURL");
})());

// ---------- v0.23.1: KI-Fehler-Diagnose ----------
console.log("== v0.23.1: KI-Fehler-Diagnose ==");
test("v0.23.1: APP_VERSION mindestens 0.23.1", versionMindestens("0.23.1"));
test("v0.23.1: Server merkt letzten KI-Fehler und liefert detail im 502", (() => {
  const k = quelle("server/_lib/kiApi.js");
  return k.includes("fehlerMerken") && k.includes("fehlerLoeschen") && k.includes("ki:fehler")
    && k.includes("letzterFehler") && k.includes("detail });");
})());
test("v0.23.1: Eltern-Karte mit Verbindungstest und letzter-Fehler-Anzeige", (() => {
  const e = quelle("src/features/Eltern.jsx");
  return e.includes('data-test="ki-test"') && e.includes('data-test="ki-test-ergebnis"')
    && e.includes('data-test="ki-letzter-fehler"') && e.includes("kiErklaeren")
    && quelle("src/ki.js").includes("detail: daten?.detail");
})());

// ---------- v0.23: Schreib-Training mit Leos Schrift-Blick ----------
console.log("== v0.23: Schreib-Training ==");
test("v0.23: APP_VERSION mindestens 0.23.0", versionMindestens("0.23.0"));
test("v0.23: Release-Note rn-031 vorhanden", releaseNoteVorhanden("rn-031"));
test("v0.23: Schreib-Satz-Logik deterministisch, 4 Welten, Reise auf 30 begrenzt", (() => {
  const s = quelle("src/calc/schrift.js");
  return s.includes("SCHREIB_SAETZE") && s.includes("schreibSatz") && s.includes("Date.UTC")
    && s.includes("fussball") && s.includes("reiseEintragen") && s.includes("slice(-30)")
    && s.includes("heuteGeschrieben");
})());
test("v0.23: Server-Endpunkt /api/ki/schrift mit Bild-Block, Größenlimit und Deckel", (() => {
  const k = quelle("server/_lib/kiApi.js");
  return k.includes("/api/ki/schrift") && k.includes("LEO_SCHRIFT") && k.includes("HANDSCHRIFT")
    && k.includes('type: "image"') && k.includes("1_500_000") && k.includes("schriftZurechtstutzen")
    && k.includes('zweck: "schrift"');
})());
test("v0.23: Schrift-Seite – Satz des Tages, Mut-Satz-Vorrang, Foto-Verkleinerung, Reise", (() => {
  const f = quelle("src/features/Schrift.jsx");
  return f.includes('data-test="schrift-satz"') && f.includes("mutHeute") && f.includes("bildVerkleinern")
    && (f.includes("toDataURL") || quelle("src/foto.js").includes("toDataURL")) // seit v0.24 geteilter Foto-Helfer
    && f.includes('data-test="schrift-foto"') && f.includes("capture=")
    && f.includes('data-test="schrift-stern"') && f.includes('data-test="schrift-reise"')
    && f.includes("heuteGeschrieben") && f.includes('data-test="schrift-freigabe-hinweis"');
})());
test("v0.23: Route + Start-Kachel + Eltern-Freigabe scharf, Belohnung nur 1× am Tag", (() => {
  return quelle("src/App.jsx").includes('route === "schrift"')
    && (quelle("src/features/Start.jsx") + quelle("src/features/Training.jsx") + quelle("src/App.jsx")).includes("zum-schrift") /* v0.85: Hub Training bzw. Navigation */
    && /\{ key: "schrift",[^\n]*da: true/.test(quelle("src/features/Eltern.jsx"))
    && quelle("src/features/Schrift.jsx").includes("schonHeute ? {} :");
})());

// ---------- v0.22.5: Leo-Modell wählbar ----------
console.log("== v0.22.5: Leo-Modell wählbar ==");
test("v0.22.5: APP_VERSION mindestens 0.22.5", versionMindestens("0.22.5"));
test("v0.22.5: drei Modelle mit je passender Denk-Konfiguration, Server-Whitelist, Eltern-Seg", (() => {
  const k = quelle("server/_lib/kiApi.js");
  return k.includes("MODELL_KONFIG") && k.includes("claude-sonnet-5-5") && k.includes("between_tools")
    && k.includes('effort: "low"') && k.includes("modellWahl")
    && quelle("src/features/Eltern.jsx").includes("ki-modell")
    && quelle("src/calc/migrateData.js").includes('"haiku", "sonnet", "opus"');
})());

// ---------- v0.22.4: Erklärer-Antworten repariert ----------
console.log("== v0.22.4: Erklärer-Antworten repariert ==");
test("v0.22.4: APP_VERSION mindestens 0.22.4", versionMindestens("0.22.4"));
test("v0.22.4: kein Vordenken bei Kurzantworten + Wort-Wächter mit Wortgrenzen", (() => {
  const k = quelle("server/_lib/kiApi.js");
  return k.includes('thinking: { type: "disabled" }') && k.includes("max_tokens: 500")
    && k.includes("VERBOTEN_MUSTER") && k.includes("BEISPIEL");
})());

// ---------- v0.22.3: klare Schlüssel-Meldung ----------
console.log("== v0.22.3: klare Schlüssel-Meldung ==");
test("v0.22.3: APP_VERSION mindestens 0.22.3", versionMindestens("0.22.3"));
test("v0.22.3: Meldung nennt lernprofiapi und Secret-Pflicht", (() => {
  const e = quelle("src/features/Eltern.jsx");
  return e.includes("lernprofiapi") && e.includes("nicht Text");
})());

// ---------- v0.22.2: KV-Namespace verbunden ----------
console.log("== v0.22.2: KV-Namespace verbunden ==");
test("v0.22.2: APP_VERSION mindestens 0.22.2", versionMindestens("0.22.2"));
test("v0.22.2: TRESOR-Binding mit echter Namespace-ID (kein Platzhalter)", (() => {
  const w = quelle("wrangler.jsonc");
  return w.includes('"binding": "TRESOR"') && /"id": "[0-9a-f]{32}"/.test(w)
    && !w.includes("HIER-DIE-KV-ID-EINTRAGEN");
})());

// ---------- v0.22.1: KI-Schlüssel (Secret-Name) ----------
console.log("== v0.22.1: KI-Schlüssel (Secret-Name) ==");
test("v0.22.1: APP_VERSION mindestens 0.22.1", versionMindestens("0.22.1"));
test("v0.22.1: Secret-Name lernprofiapi wird akzeptiert", (() => {
  const k = quelle("server/_lib/kiApi.js");
  return k.includes("env?.lernprofiapi") && k.includes("apiSchluessel(env)")
    && quelle("docs/DEPLOY-CLOUDFLARE.md").includes("lernprofiapi");
})());

// ---------- v0.22: Übungs-Welt, Lehrer-Moment, Wozu-Anker ----------
console.log("== v0.22: Übungs-Welt, Lehrer-Moment, Wozu-Anker ==");
test("v0.22: APP_VERSION mindestens 0.22.0", versionMindestens("0.22.0"));
test("v0.22: rn-025 vorhanden", releaseNoteVorhanden("rn-025"));
test("v0.22: alle 7 Satz-Pools nehmen die Übungs-Welt an (Kind wählt selbst)", (() => {
  const s2 = quelle("src/calc/aufgaben/saetze.js") + quelle("src/calc/aufgaben/deutschKonverter.js");
  return ["subjektPool(thema)", "praedikatPool(thema)", "gkPool(thema)", "redePool(thema)",
    "zeitPool(thema)", "wortartenPool(thema)", "faellePool(thema)"].every((f) => s2.includes(`function ${f}`))
    && (quelle("src/features/Ueben.jsx").includes("deutschDaten(thema)") || quelle("src/calc/klassen.js").includes("deutschDaten(thema)")) // seit v0.87 in klassen.js
    && quelle("src/features/Ueben.jsx").includes('data-test={`thema-')
    && quelle("src/calc/migrateData.js").includes("uebungsThema");
})());
test("v0.22: Lehrer-Moment einmal pro Runde nach richtiger Antwort (aktives Erklären)", (() => {
  const u = quelle("src/features/Ueben.jsx");
  return u.includes("lehrer-moment") && u.includes("lehrer-fertig")
    && u.includes("lehrerDran") && u.includes("Math.min(4, r.aufgaben.length - 1)") && u.includes("lehrerWar")
    && u.includes("sitzt doppelt");
})());
test("v0.22: Wozu-Anker für alle Lernfelder + Zeitstrahl bei den Zeitformen", (() => {
  return quelle("src/calc/wozu.js").includes("export const WOZU")
    && quelle("src/features/Ueben.jsx").includes("wozu-anker")
    && quelle("src/features/Ueben.jsx").includes("zeit-strahl")
    && quelle("src/features/Ueben.jsx").includes("GESTERN");
})());

// ---------- v0.21: KI-Start (Erklärer + Fundament) ----------
console.log("== v0.21: KI-Start (Erklärer + Fundament) ==");
test("v0.21: APP_VERSION mindestens 0.21.0", versionMindestens("0.21.0"));
test("v0.21: rn-024 vorhanden", releaseNoteVorhanden("rn-024"));
test("v0.21: Schlüssel nur im Worker, Deckel hart im Server (402), Kosten echt gezählt", (() => {
  const k = quelle("server/_lib/kiApi.js");
  return k.includes("ANTHROPIC_API_KEY") && k.includes("402") && k.includes("kostenMikro")
    && k.includes("ki:monat:") && k.includes("KI_DECKEL_MAX_CENT")
    && !quelle("src/ki.js").includes("api.anthropic.com");
})());
test("v0.21: Kurzformat erzwungen (max 2 Blasen à 12 Wörter) + Wort-Wächter + Lösung geheim", (() => {
  const k = quelle("server/_lib/kiApi.js");
  // v0.48: Leo bekam eine 3. Blase (Selbst-Check) – alte Grenze bleibt als Alternative gültig
  return (k.includes("MAX_BLASEN = 2") || k.includes("MAX_BLASEN = 3")) && k.includes("MAX_WOERTER = 12")
    && k.includes("wortProblem") && k.includes("NICHT verraten")
    && k.includes("Mach-Aufgabe");
})());
test("v0.21: Eltern-Freigabe je Zweck (Standard aus) + Deckel-Karte", (() => {
  return quelle("src/calc/migrateData.js").includes("erklaeren: ki.erklaeren === true")
    && quelle("src/features/Eltern.jsx").includes('test="eltern-ki"')
    && quelle("src/features/Eltern.jsx").includes("kiDeckelSetzen")
    && quelle("src/features/Eltern.jsx").includes("ki-verbrauch");
})());
test("v0.21: Erklärer nur bei Freigabe + falscher Antwort, getaktete Blasen, Mach-Aufgabe", (() => {
  const u = quelle("src/features/Ueben.jsx");
  return u.includes("data.einstellungen.ki.erklaeren") && u.includes("ki-erklaer-knopf")
    && u.includes("ki-blase") && u.includes("ki-mach") && u.includes("offen: k.offen + 1");
})());
test("v0.21: KI-Route vor der Tresor-Route (vaultApi beantwortet sonst alles mit 404)", (() => {
  const i = quelle("server/index.js");
  return i.indexOf("kiApi(") < i.indexOf("vaultApi(") && quelle("docs/DEPLOY-CLOUDFLARE.md").includes("wrangler secret put");
})());

// ---------- v0.20: Einstufungstest & Trainingsplan ----------
console.log("== v0.20: Einstufungstest & Trainingsplan ==");
test("v0.20: APP_VERSION mindestens 0.20.0", versionMindestens("0.20.0"));
test("v0.20: rn-023 vorhanden", releaseNoteVorhanden("rn-023"));
test("v0.20: adaptive Logik rein (2 leichte, bei Erfolg 2 schwere; Stufe 1/2/3)", (() => {
  const q = quelle("src/calc/einstufung.js");
  return q.includes("PRO_STUFE = 2") && q.includes("einstufungStufe")
    && q.includes("einstufungAnwenden") && q.includes("einstufungEmpfehlung")
    && q.includes("slice(0, 3)") && !/Date\.now\(|Math\.random/.test(q);
})());
test("v0.20: 6 Kern-Felder aus Deutsch und Mathe", (() => {
  const q = quelle("src/calc/einstufung.js");
  return ["gws", "dd", "zeit", "faelle", "mrechnen", "mzahlen"].every((k) => q.includes(`key: "${k}"`));
})());
test("v0.20: Test ist keine Übung (keine Münzen/Missionen) und stellt Stufen exakt ein", (() => {
  const e = quelle("src/features/Einstufung.jsx");
  return !e.includes("muenzenNachRunde") && !e.includes("aufgabenZaehlen")
    && e.includes("einstufungAnwenden") && e.includes('data-test="einstufung-uebernehmen"')
    && e.includes("Verwerfen");
})());
test("v0.20: Trainingsplan auf der Startseite mit Direkt-Knopf + 🎯-Abzeichen im Üben", (() => {
  return quelle("src/features/Start.jsx").includes('data-test="trainingsplan"')
    && quelle("src/features/Start.jsx").includes("uebenZielSetzen(key)")
    // seit v0.75 über den gemeinsamen Helfer istEmpfohlen (Einstufung schlägt Schwerpunkte)
    && (quelle("src/features/Ueben.jsx").includes("empfehlung?.includes(b.key)")
      || quelle("src/features/Ueben.jsx").includes("istEmpfohlen(b.key, data.lernstand.einstufung"))
    && quelle("src/appContext.jsx").includes("uebenZiel");
})());

// ---------- v0.19: Zahlenblöcke & Lesbarkeit ----------
console.log("== v0.19: Zahlenblöcke & Lesbarkeit ==");
test("v0.19: APP_VERSION mindestens 0.19.0", versionMindestens("0.19.0"));
test("v0.19: rn-022 vorhanden", releaseNoteVorhanden("rn-022"));
test("v0.19: Stellenwert-Aufgaben tragen Blöcke-Daten (inkl. Null-Stellen und Tausender)", (() => {
  const m = quelle("src/calc/aufgaben/mathe.js");
  return m.includes("bloecke:{h:2,z:4,e:6}") && m.includes("bloecke:{h:3,z:0,e:4}")
    && m.includes("bloecke:{t:1,h:2,z:4,e:0}") && m.includes("bloecke:{h:5,z:13,e:2}");
})());
test("v0.19: Zahlenblöcke-Grafik (Tausenderwürfel, Hunderterplatte, Zehnerstange, Einerwürfel)", (() => {
  const u = quelle("src/features/Ueben.jsx");
  return ["zbTausender", "zbHunderter", "zbZehner", "zbEiner"].every((f) => u.includes(`function ${f}`))
    && u.includes('data-test="zahlen-bloecke"') && u.includes("a.bloecke && <ZahlenBloecke");
})());
test("v0.19: kein Umbruch mitten im Wort (Spiel-Optionen nowrap, kein overflow-wrap anywhere)", (() => {
  const css = quelle("src/styles/tokens.css");
  return css.includes(".spiel-opt") && /\.spiel-opt \{[^}]*white-space: nowrap/.test(css)
    && !css.includes("overflow-wrap: anywhere")
    && quelle("src/features/Ueben.jsx").includes('whiteSpace: "nowrap"');
})());
test("v0.19: Spiele filtern Blöcke-Aufgaben aus (Grafik gibt es nur im Üben)", (() => {
  return quelle("src/spiele/fragen.js").includes("!a.bloecke");
})());

// ---------- v0.18: Tagesform & Fokus-Paket ----------
console.log("== v0.18: Tagesform & Fokus-Paket ==");
test("v0.18: APP_VERSION mindestens 0.18.0", versionMindestens("0.18.0"));
test("v0.18: rn-021 vorhanden", releaseNoteVorhanden("rn-021"));
test("v0.18: Tagesform-Logik rein (rot 3 / normal 4 / grün 5, Ziel nie unter 2)", (() => {
  const q = quelle("src/calc/tagesform.js");
  return q.includes('modus === "rot" ? 3 : modus === "gruen" ? 5 : 4')
    && q.includes("Math.max(2, ziel - 1)") && q.includes("FOKUS_SERIE_ABSTAND = 90000")
    && !/Date\.now\(|Math\.random/.test(q);
})());
test("v0.18: Tagesform-Frage als Overlay, nur für das Kind, mit Original-Wortlaut", (() => {
  const a = quelle("src/App.jsx");
  return a.includes("Wie fühlt sich Lernen heute an?") && a.includes("tf-rot")
    && a.includes("Einfach loslegen") && a.includes("!tresor.elternModus && lernRoute");
})());
test("v0.18: Bewegungspause (9 Original-Ideen, Später-Knopf = 2 Minuten Aufschub)", (() => {
  return quelle("src/calc/tagesform.js").includes("Mach 10 Hampelmänner!")
    && quelle("src/App.jsx").includes("Bewegungspause!")
    && quelle("src/appContext.jsx").includes("* 60 - 120");
})());
test("v0.18: rote Tage stoppen Stufen und verkürzen Missionen in ALLEN Zähl-Stellen", (() => {
  const u = quelle("src/features/Ueben.jsx");
  return u.includes("stufenStopp: rot") && u.includes("missionsOpts(")
    && quelle("src/features/Spielhalle.jsx").includes("missionsOpts(")
    && quelle("src/features/Konzentration.jsx").includes("missionsOpts(")
    && quelle("src/features/Vorgang.jsx").includes("missionsOpts(");
})());
test("v0.18: Fokus-Serie mit Rekord im Tresor, Anzeige in Auswertung und Elternbereich", (() => {
  return quelle("src/appContext.jsx").includes("fokusSerieWeiter")
    && quelle("src/features/Ueben.jsx").includes("fokus-serie")
    && quelle("src/features/Eltern.jsx").includes("fokus-rekord")
    && quelle("src/calc/migrateData.js").includes("fokusRekord");
})());
test("v0.18: Alt-Übernahme bringt Tagesform, Fokus-Rekord und Pausen mit", (() => {
  const i = quelle("src/calc/importAltdaten.js");
  return i.includes("alt.tagesform") && i.includes("alt.fokusRekord") && i.includes("alt.pausenIntervall");
})());

// ---------- v0.17: Eltern-Werkzeuge ----------
console.log("== v0.17: Eltern-Werkzeuge ==");
test("v0.17: APP_VERSION mindestens 0.17.0", versionMindestens("0.17.0"));
test("v0.17: rn-020 vorhanden", releaseNoteVorhanden("rn-020"));
test("v0.17: Zeitlimit-Logik rein (Stufen wie im Original, 0 = aus)", (() => {
  const q = quelle("src/calc/elternWerkzeuge.js");
  return q.includes("ZEIT_STUFEN = [0, 10, 15, 20, 30, 45, 60]")
    && q.includes("zeitAbgelaufen") && q.includes("zeitUebrigMin")
    && !/Date\.now\(|Math\.random/.test(q);
})());
test("v0.17: Stopp-Bildschirm wie im Original, Eltern-Modus bleibt frei", (() => {
  const a = quelle("src/App.jsx");
  return a.includes('data-test="zeit-sperre"') && a.includes("Deine Lernzeit für heute ist geschafft")
    && a.includes("!tresor.elternModus && zeitAbgelaufen");
})());
test("v0.17: Spiele-Schalter + Münz-Freischaltung + Geschenk im Elternbereich", (() => {
  const e = quelle("src/features/Eltern.jsx");
  return e.includes("SPIELE_SCHALTER") && e.includes("muenzen-aktiv")
    && e.includes("muenz-geschenk") && e.includes("zeit-frei")
    && quelle("src/features/Spielhalle.jsx").includes("spielAktiv(data.einstellungen")
    && quelle("src/features/Spielhalle.jsx").includes("muenzenAktiv");
})());
test("v0.17: 20 Gesprächsimpulse in 4 Bereichen mit Frage des Tages", (() => {
  const q = quelle("src/calc/elternWerkzeuge.js");
  return ["Grenzen", "Stehauf-Kraft", "Denkweise", "Probleme lösen"].every((t) => q.includes(t))
    && q.includes("gespraechDesTages")
    && quelle("src/features/Eltern.jsx").includes("gespraech-tages");
})());
test("v0.17: Zeitzähler nur bei sichtbarer App, Test-Zeitraffer vorhanden", (() => {
  const a = quelle("src/appContext.jsx");
  return a.includes("visibilityState") && a.includes("__ZEIT_SCHNELL__")
    && (a.includes("zeitHeute") || a.includes("zeitBuchen(")); // seit v0.96.1 gesammelt gebucht
})());

// ---------- v0.16: Vorgangsbeschreibung ----------
console.log("== v0.16: Vorgangsbeschreibung ==");
test("v0.16: APP_VERSION mindestens 0.16.0", versionMindestens("0.16.0"));
test("v0.16: rn-019 vorhanden", releaseNoteVorhanden("rn-019"));
test("v0.16: alle 7 Original-Abläufe in reiner calc-Logik", (() => {
  const q = quelle("src/calc/aufgaben/vorgang.js");
  return ["waffel", "toast", "flieger", "fahrrad", "angeln", "tennis", "fussball"].every((k) => q.includes(k + ":{"))
    && q.includes("Waffeleisen") && q.includes("anfangRichtig") && q.includes("vgStrip");
})());
test("v0.16: drei Übungs-Spiele + Arbeitsblatt + Lösungs-Hürde + Selbst-Check", (() => {
  const v = quelle("src/features/Vorgang.jsx");
  return v.includes("vg-tab-${") && v.includes("vg-utab-${")
    && ["ordnen", "anfang", "zutaten", "grundlagen"].every((t) => v.includes(`"${t}"`))
    && v.includes('data-test="vg-drucken"') && v.includes("tries >= 3 && geschrieben >= 3")
    && v.includes("KRIT_INHALT") && v.includes("mit der Hand");
})());
test("v0.16: Spiele belohnen (Münze + Missionen), Stand im Tresor", (() => {
  const v = quelle("src/features/Vorgang.jsx");
  return v.includes("muenzenNachRunde") && v.includes("aufgabenZaehlen")
    && quelle("src/calc/migrateData.js").includes("vorgang: null")
    && quelle("src/calc/importAltdaten.js").includes("alt.vorgang");
})());
test("v0.16: Druck blendet nur das Arbeitsblatt ein", (() => {
  const css = quelle("src/styles/tokens.css");
  return css.includes("body[data-druck] .vg-druck") && css.includes("@media print");
})());

// ---------- v0.15: Satzglieder umstellen ----------
console.log("== v0.15: Satzglieder umstellen ==");
test("v0.15: APP_VERSION mindestens 0.15.0", versionMindestens("0.15.0"));
test("v0.15: rn-018 vorhanden", releaseNoteVorhanden("rn-018"));
test("v0.15: alle 9 Original-Aufgaben (5 Umstellen + 4 Zeit/Ort) in reiner calc-Logik", (() => {
  const q = quelle("src/calc/aufgaben/satzglieder.js");
  return q.includes("SG_UM_AUFGABEN") && q.includes("umstellenPruefen")
    && q.includes('"Nico", "hat", "ein Aquarium", "im Zimmer"')
    && q.includes('"morgens", "füttert", "Opa", "auf dem Bauernhof", "die Hühner"')
    && q.includes("ort: null");
})());
test("v0.15: Regel geprüft (anders als Ausgangssatz + Prädikat an 2. Stelle)", (() => {
  const q = quelle("src/calc/aufgaben/satzglieder.js");
  return q.includes("gleich") && q.includes("folge[1] === aufgabe.verb")
    && q.includes("charAt(0).toUpperCase()");
})());
test("v0.15: Übungstyp umstellen im Üben-Bereich (Bausteine, Neu bauen, Keine da)", (() => {
  const u = quelle("src/features/Ueben.jsx");
  return (u.includes('typ: "umstellen"') || quelle("src/calc/uebenGruppen.js").includes('typ: "umstellen"')) && u.includes('data-test="um-chip"')
    && u.includes('data-test="um-reset"') && u.includes('data-test="zo-keine"')
    && u.includes("ANDERE Reihenfolge") && u.includes("KEINE Ortsbestimmung");
})());
test("v0.15: Zeit/Ort in Schulfarben (Zeit orange, Ort grün)", (() => {
  const u = quelle("src/features/Ueben.jsx");
  return u.includes("#c77800") && u.includes("#1e6b34")
    && u.includes("#ffd9a0") && u.includes("#c9edcc");
})());

// ---------- v0.14: Schach ----------
console.log("== v0.14: Schach ==");
test("v0.14: APP_VERSION mindestens 0.14.0", versionMindestens("0.14.0"));
test("v0.14: rn-017 vorhanden", releaseNoteVorhanden("rn-017"));
test("v0.14: echte Regeln (Rochade, en passant, Umwandlung, Matt/Patt, Negamax-KI)", (() => {
  const l = quelle("src/spiele/schachLogik.js");
  return l.includes("roch: \"k\"") && l.includes("ep: true") && l.includes("umw:")
    && l.includes("schImSchach") && l.includes("Negamax") && l.includes("-1000 - t");
})());
test("v0.14: drei Bereiche (Schule, Aufgaben, Spielen) mit Tipp und Zug-Zurück", (() => {
  const u = quelle("src/spiele/schach.js");
  return u.includes('data-test="sch-tab-') && ["schule", "aufgaben", "spielen"].every((t) => u.includes(`"${t}"`))
    && u.includes("sch-tipp") && u.includes("sch-undo") && u.includes("spiel.verlauf.pop()")
    && u.includes("Der Computer denkt");
})());
test("v0.14: Brett mit Feldnummerierung a-h und 1-8 (wie im Original)", (() => {
  const u = quelle("src/spiele/schach.js");
  return u.includes("sch-kor") && u.includes("sch-kof")
    && quelle("src/styles/tokens.css").includes(".sch-brett");
})());
test("v0.14: Schach-Daten kopiert und in der Spielhalle angebunden (Münz-Gate, Missionen)", (() => {
  const d = JSON.parse(quelle("src/spiele/schach.json"));
  const s2 = quelle("src/features/Spielhalle.jsx");
  return d.lektionen.length === 6 && d.aufgaben.length === 10
    && s2.includes("schachStart")
    // seit v0.78 datengetriebener Katalog: data-test={`spiel-${sp.id}`}
    && (s2.includes('data-test="spiel-schach"') || (s2.includes("spiel-${sp.id}") && s2.includes('id: "schach"')));
})());

// ---------- v0.13: Tennis- und Fußball-Match ----------
console.log("== v0.13: Tennis- und Fußball-Match ==");
test("v0.13: APP_VERSION mindestens 0.13.0", versionMindestens("0.13.0"));
test("v0.13: rn-016 vorhanden", releaseNoteVorhanden("rn-016"));
test("v0.13: Tennis originalgetreu (15-30-40, Entscheidungsball, 2 Gewinnspiele, Ballflug)", (() => {
  // bis v0.79 eigene Engine (tennisMatch.js); seit v0.80 Skin auf der Match-Engine
  let t;
  try { t = quelle("src/spiele/tennisMatch.js"); }
  catch { t = quelle("src/spiele/ballsport.js") + quelle("src/spiele/matchEngine.js"); }
  return t.includes('["0", "15", "30", "40"]')
    && (t.includes("t.mir === 3 && t.ihm === 3") || t.includes("s.mir === 3 && s.ihm === 3"))
    && (t.includes("spieleMir >= 2 || t.spieleIhm >= 2") || t.includes("s.spieleMir >= R.spiele || s.spieleIhm >= R.spiele"))
    && (t.includes("Math.sin(z * Math.PI) * 34") || (t.includes("bogen: 34") && t.includes("Math.sin(z * Math.PI)")))
    && t.includes("prefers-reduced-motion");
})());
test("v0.13: Fußball originalgetreu (2 Halbzeiten à 5 Chancen, Elfmeter bei Gleichstand)", (() => {
  // bis v0.79 eigene Engine (fussballMatch.js); seit v0.80 Skin auf der Match-Engine
  let f;
  try { f = quelle("src/spiele/fussballMatch.js"); }
  catch { f = quelle("src/spiele/ballsport.js") + quelle("src/spiele/matchEngine.js"); }
  return (f.includes("FB_CHANCEN = 5") || f.includes('typ: "abschnitte", abschnitte: 2, chancen: 5'))
    && (f.includes('f.phase = "halbzeit"') || f.includes('s.phase = "pause"'))
    && (f.includes('f.phase = "elfmeter"') || f.includes('s.phase = "entscheidung"'))
    && (f.includes("f.mir === f.ihm") || f.includes("s.mir === s.ihm"));
})());
test("v0.13: Mutmacher-Rollenspiel (sag-Blase muss angetippt werden, Rotation, kein TTS)", (() => {
  const m = quelle("src/spiele/mutmacher.js");
  return m.includes("sag es laut und tippe") && m.includes("sagBinden")
    && m.includes("[m.mut, m.punkt, m.mission]")
    && !m.includes("speechSynthesis") && !m.includes("speak(");
})());
test("v0.13: Spiel-Daten vollständig kopiert (Gegner, Fakten, Mental-Karten)", (() => {
  const t = JSON.parse(quelle("src/spiele/tennis.json"));
  const f = JSON.parse(quelle("src/spiele/fussball.json"));
  return t.gegner.length === 3 && t.mental.length === 12 && t.fakten.length === 8
    && f.gegner.length === 3 && f.mental.length === 13 && f.fakten.length === 10
    && f.mental.some((m) => m.id === "torwart") && f.mental.some((m) => m.id === "elfmeter");
})());
test("v0.13: Spielhalle bindet beide Matches an (Münz-Gate, Match-Zähler, Missionen)", (() => {
  const s2 = quelle("src/features/Spielhalle.jsx");
  // seit v0.80 laufen beide als Skins auf der Match-Engine
  return ((s2.includes("tennisMatchStart") && s2.includes("fussballMatchStart"))
    || (s2.includes("TENNIS_SKIN") && s2.includes("FUSSBALL_SKIN")))
    // seit v0.78 datengetriebener Katalog: data-test={`spiel-${sp.id}`}
    && (s2.includes('data-test="spiel-tennis"') || (s2.includes("spiel-${sp.id}") && s2.includes('id: "tennis"')))
    && (s2.includes('data-test="spiel-fussball"') || s2.includes('id: "fussball"'))
    && s2.includes("runden: alt.runden + 1") && s2.includes("aufgabenZaehlen(data.lernstand.lerntage, heute, ergebnis.wins");
})());
test("v0.13: Alt-Übernahme bringt die Match-Zähler mit", (() => {
  const i = quelle("src/calc/importAltdaten.js");
  return i.includes('"tennis", "fussball", "schach"');
})());

// ---------- v0.12: Konzentrations-Training & Mut-Satz ----------
console.log("== v0.12: Konzentrations-Training & Mut-Satz ==");
test("v0.12: APP_VERSION mindestens 0.12.0", versionMindestens("0.12.0"));
test("v0.12: rn-015 vorhanden", releaseNoteVorhanden("rn-015"));
test("v0.12: alle drei Trainings originalgetreu (Kette 7, ABC 4 Stufen, Blitz 80 Tiere)", (() => {
  const k = quelle("src/spiele/konzentration.js");
  return k.includes("export const KETTE_ZIEL = 7")
    && ["v2", "v3", "r2", "r3"].every((id) => k.includes(`id: "${id}"`))
    && k.includes("export const BLITZ_TIERE") && k.includes("BLITZ_SEK = 60, BLITZ_RUNDEN = 5")
    && k.includes("erweitertAm") && k.includes("konzKetteGeschafft") && k.includes("blitzAuswahl");
})());
test("v0.12: Training zählt für Mini-Missionen und speichert im Tresor", (() => {
  const w = quelle("src/features/Konzentration.jsx");
  return w.includes("aufgabenZaehlen") && w.includes("lernstand.konzentration")
    && w.includes("konzentrationStart(host.current")
    && quelle("src/calc/migrateData.js").includes("konzentration");
})());
test("v0.12: Mut-Satz des Tages auf der Startseite (einer pro Tag, Original-Sätze)", (() => {
  const s2 = quelle("src/features/Start.jsx");
  return s2.includes("STARK_SAETZE") && s2.includes("mutSatz") && s2.includes("mut-satz-wahl")
    && s2.includes("Er gehört heute dir")
    && quelle("src/calc/migrateData.js").includes("mutSatz");
})());
test("v0.12: Einstieg über die Startseite, Route ohne 6. Nav-Tab", (() => {
  return (quelle("src/features/Start.jsx") + quelle("src/features/Training.jsx") + quelle("src/App.jsx")).includes("zum-konz") /* v0.85: Hub Training bzw. Navigation */
    && quelle("src/App.jsx").includes('route === "konz"')
    && !quelle("src/App.jsx").includes('id: "konz"');
})());
test("v0.12: Alt-Übernahme bringt Konzentration und Mut-Satz mit", (() => {
  const i = quelle("src/calc/importAltdaten.js");
  return i.includes("Konzentrations-Training") && i.includes("Mut-Satz");
})());
test("v0.12: kein Vorlesen im Training (Entscheid: kein TTS)", (() => {
  const k = quelle("src/spiele/konzentration.js");
  return !k.includes("speechSynthesis") && !k.includes("speak(");
})());

// ---------- v0.11: Blockwelt ----------
console.log("== v0.11: Blockwelt ==");
test("v0.11: APP_VERSION mindestens 0.11.0", versionMindestens("0.11.0"));
test("v0.11: rn-014 vorhanden", releaseNoteVorhanden("rn-014"));
test("v0.11: Original-Mechaniken portiert (Werkstatt, TNT 3x3, Sicherung, Denk-Pause 3/8s)", (() => {
  const b = quelle("src/spiele/blockwelt.js");
  return ["bwWerkstatt", "bwCraft", "bwSichern", "bwSicherungLaden", "bwNeuAnfangen"].every((f) => b.includes(`function ${f}`))
    && b.includes("sprengt") && b.includes("fehlSerie >= 3 ? 8 : 3") && b.includes("Nächster Versuch (");
})());
test("v0.11: Blockwelt-Stand liegt im Tresor-Dokument (migrateData + Spielhalle-Hook)", (() => {
  return quelle("src/calc/migrateData.js").includes("blockwelt")
    && quelle("src/features/Spielhalle.jsx").includes("lernstand.blockwelt")
    && quelle("src/features/Spielhalle.jsx").includes("blockweltStart(host.current");
})());
test("v0.11: gemeinsames Fragen-Modul für die Spiele", (() => {
  const f = quelle("src/spiele/fragen.js");
  return f.includes("export function spielFrage") && f.includes("export function drittesFalsch")
    && quelle("src/spiele/seeAbenteuer.js").includes("from \"./fragen.js\"")
    && quelle("src/spiele/blockwelt.js").includes("from \"./fragen.js\"");
})());
test("v0.11: Alt-Übernahme bringt die Blockwelt mit", quelle("src/calc/importAltdaten.js").includes("Blockwelt"));

// ---------- v0.10: Geräte-Abgleich ----------
console.log("== v0.10: Geräte-Abgleich ==");
test("v0.10: APP_VERSION mindestens 0.10.0", versionMindestens("0.10.0"));
test("v0.10: rn-013 vorhanden", releaseNoteVorhanden("rn-013"));
test("v0.10: Worker-API prüft Access, speichert nur Chiffrat-Blobs, 409 bei Konflikt", (() => {
  const a = quelle("server/_lib/vaultApi.js");
  return a.includes("Cf-Access-Authenticated-User-Email") && a.includes("baseRev !== s.rev")
    && a.includes("409") && a.includes("tresor.meta") && !a.includes("entschluesseln");
})());
test("v0.10: Worker bedient /api/* und sonst die Assets", (() => {
  const w = quelle("server/index.js");
  return w.includes("vaultApi(request, env)") && w.includes("env.ASSETS.fetch(request)")
    && quelle("wrangler.jsonc").includes('"main": "server/index.js"');
})());
test("v0.10: Client-Sync meldet Konflikte (nichts wird still überschrieben)", (() => {
  const c = quelle("src/sync.js");
  return c.includes("409") && c.includes("konflikt") && c.includes("hochladen") && c.includes("herunterladen");
})());
test("v0.10: Eltern-Karte Geräte-Abgleich mit Rückfragen", (() => {
  const e = quelle("src/features/Eltern.jsx");
  return ["eltern-sync", "sync-hoch", "sync-runter", "sync-konflikt", "sync-frage"].every((t) => e.includes(`"${t}"`));
})());
test("v0.10: Deploy-Doku vorhanden (KV, Access, neues Gerät, Flugmodus-Test)", (() => {
  const d = quelle("docs/DEPLOY-CLOUDFLARE.md");
  return d.includes("KV") && d.includes("Access") && d.includes("Neues Gerät") && d.includes("Flugmodus");
})());

// ---------- v0.9: See-Abenteuer originalgetreu ----------
console.log("== v0.9: See-Abenteuer originalgetreu ==");
test("v0.9: APP_VERSION mindestens 0.9.0", versionMindestens("0.9.0"));
test("v0.9: rn-012 vorhanden", releaseNoteVorhanden("rn-012"));
test("v0.9: Original-Mechaniken portiert (Wegfindung um den See, Angelwurf, Heranziehen, Denk-Pause)", (() => {
  const s = quelle("src/spiele/seeAbenteuer.js") + quelle("src/spiele/fragen.js");
  return ["spielWegpunkte", "spielWerfen", "spielZiehen", "drittesFalsch"].every((f) => s.includes(`function ${f}`))
    && s.includes("Nächster Versuch (") && s.includes("steigerung");
})());
test("v0.9: Spiel-Daten aus der Alt-App (Welt mit Besatz, 8 Fischarten, See-Foto)", (() => {
  const w = JSON.parse(quelle("src/spiele/welten.json")).welten[0];
  const f = JSON.parse(quelle("src/spiele/fische.json")).fische;
  return w.besatz.length === 8 && w.spots.length === 5 && f.length === 8
    && f.some((x) => x.fragen === 3) && quelle("src/spiele/seeAbenteuer.js").includes("/spiel/see.jpg");
})());
test("v0.9: Spielhalle bettet die Engine ein (kein Quiz-Ersatz mehr)", (() => {
  const h = quelle("src/features/Spielhalle.jsx");
  return h.includes("seeAbenteuerStart(host.current") && !h.includes("blitzFragen");
})());


// ---------- v0.8: Spielhalle + See-Abenteuer ----------
console.log("== v0.8: Spielhalle + See-Abenteuer ==");
test("v0.8: APP_VERSION mindestens 0.8.0", versionMindestens("0.8.0"));
test("v0.8: rn-011 vorhanden", releaseNoteVorhanden("rn-011"));
test("v0.8: Spiel-Logik rein (Münz-Regel, Blitz-Fragen, Serien-Fische)", (() => {
  const s = quelle("src/calc/spiele.js");
  return ["spielStartbar", "muenzeEinloesen", "blitzFragen", "wurfWerten"].every((f) => s.includes(`export function ${f}`))
    && !/document\.|window\.|fetch\(|Math\.random|Date\.now\(/.test(s);
})());
test("v0.8: Spielhalle gated über Münzen und löst genau 1 Münze ein", (() => {
  const h = quelle("src/features/Spielhalle.jsx") + quelle("src/spiele/seeAbenteuer.js") + quelle("src/spiele/fragen.js");
  return h.includes("spielStartbar(muenzen)") && h.includes("muenzeEinloesen(muenzen)")
    && ["spielhalle", "spiel-opt", "see-ergebnis"].every((t) => h.includes(`"${t}"`))
    // seit v0.78 datengetriebener Katalog: data-test={`spiel-${sp.id}`}
    && (h.includes('"spiel-see"') || (h.includes("spiel-${sp.id}") && h.includes('id: "see"')));
})());

// ---------- v0.7: Elternbereich + Alt-App-Übernahme ----------
console.log("== v0.7: Elternbereich + Alt-App-Übernahme ==");
test("v0.7: APP_VERSION mindestens 0.7.0", versionMindestens("0.7.0"));
test("v0.7: rn-010 vorhanden", releaseNoteVorhanden("rn-010"));
test("v0.7: Übernahme-Konverter mit Bericht und Alt-Erkennung", (() => {
  const i = quelle("src/calc/importAltdaten.js");
  return i.includes("export function importAltdaten") && i.includes("export function istAltExport")
    && i.includes("bericht") && i.includes("verworfen") && i.includes("gws:");
})());
test("v0.7: Stufen-Vorgabe im Datenmodell und in den Übungen", (() => {
  return quelle("src/calc/migrateData.js").includes("stufenVorgabe")
    && quelle("src/calc/stufen.js").includes("export function stufenVorgabe")
    && quelle("src/features/Ueben.jsx").includes("stufenVorgabe(data.einstellungen");
})());
test("v0.7: Eltern-Tab nur im Eltern-Modus, mit Stufen/Ziel/Übersicht/Daten", (() => {
  const a = quelle("src/App.jsx"), e = quelle("src/features/Eltern.jsx");
  return a.includes("tresor.elternModus ? [{ id: \"eltern\"")
    && ["eltern-stufen", "eltern-ziel", "eltern-uebersicht", "eltern-daten", "import-bericht"].every((t) => e.includes(`"${t}"`));
})());
test("v0.7: Import versteht Alt-Export (istAltExport-Weiche im Kontext)", quelle("src/appContext.jsx").includes("istAltExport(roh)"));


// ---------- v0.6: Deutsch komplett (Zeit, Wortarten, Fälle, Rede, GWS) ----------
console.log("== v0.6: Deutsch komplett ==");
test("v0.6: APP_VERSION mindestens 0.6.0", versionMindestens("0.6.0"));
test("v0.6: rn-009 vorhanden", releaseNoteVorhanden("rn-009"));
test("v0.6: Konverter-Modul mit allen 5 Pools", (() => {
  const d = quelle("src/calc/aufgaben/deutschKonverter.js");
  return ["zeitPool", "wortartenPool", "faellePool", "redePool", "gwsPool"].every((f) => d.includes(`export function ${f}`));
})());
test("v0.6: Üben listet 11 Deutsch-Bereiche (inkl. rede/zeit/wa/faelle/gws)", (() => {
  const u = quelle("src/features/Ueben.jsx") + quelle("src/calc/uebenGruppen.js");
  return ["\"subj\"", "\"praed\"", "\"rede\"", "\"zeit\"", "\"wa\"", "\"faelle\"", "\"gk\"", "\"gws\""].every((k) => u.includes(k));
})());
test("v0.6: Konverter bleiben rein (kein DOM, keine Uhr, kein Zufall)", (() => {
  const d = quelle("src/calc/aufgaben/deutschKonverter.js");
  return !/document\.|window\.|fetch\(|Math\.random|Date\.now\(/.test(d);
})());

// ---------- v0.5: Wörter antippen ----------
console.log("== v0.5: Wörter antippen ==");
test("v0.5: APP_VERSION mindestens 0.5.0", versionMindestens("0.5.0"));
test("v0.5: rn-007 vorhanden", releaseNoteVorhanden("rn-007"));
test("v0.5: Satz-Pools mit Normalisierern (subjekt/praedikat/gk)", (() => {
  const s = quelle("src/calc/aufgaben/saetze.js");
  return ["subjektPool", "praedikatPool", "gkPool"].every((f) => s.includes(`export function ${f}`))
    && s.includes("SUBJ_K4") && s.includes("PRAED_K4");
})());
test("v0.5: reine Prüf-Logik auswahlPruefen + Pool-Gesundheit", (() => {
  const w = quelle("src/calc/wortTippen.js");
  return w.includes("export function auswahlPruefen") && w.includes("tippenPoolGesund")
    && !/document\.|window\.|fetch\(|Math\.random/.test(w);
})());
test("v0.5: Üben kennt den Tippen-Typ (wort-chip, pruefen-knopf)", (() => {
  const u = quelle("src/features/Ueben.jsx");
  return u.includes("\"tippen\"") && u.includes("\"wort-chip\"") && u.includes("\"pruefen-knopf\"")
    && u.includes("auswahlPruefen");
})());


// ---------- v0.4: Deutsch + Stark mit Leo ----------
console.log("== v0.4: Deutsch + Stark mit Leo ==");
test("v0.4: APP_VERSION mindestens 0.4.0", versionMindestens("0.4.0"));
test("v0.4: rn-006 vorhanden", releaseNoteVorhanden("rn-006"));
test("v0.4: Deutsch-Pools mit Konvertern (gesch, ddPool, doppelPool)", (() => {
  const d = quelle("src/calc/aufgaben/deutsch.js");
  return d.includes("export const GESCH_DATEN") && d.includes("export function ddPool")
    && d.includes("export function doppelPool") && d.includes("DEUTSCH_BEREICHE");
})());
test("v0.4: Stark-Pool mit Mut-Sätzen", (() => {
  const s = quelle("src/calc/aufgaben/stark.js");
  return s.includes("export const STARK_DATEN") && s.includes("export const STARK_SAETZE");
})());
test("v0.4: Üben kennt alle 4 Fächer (Deutsch · Mathe · Sachkunde · Stark)", (() => {
  const u = quelle("src/features/Ueben.jsx");
  const uk = u + quelle("src/calc/klassen.js"); // seit v0.87 baut klassen.js die Fächer je Klasse
  return ["\"deutsch\"", "\"mathe\"", "\"sachkunde\"", "\"stark\""].every((f) => uk.includes(f))
    && (u.includes("DEUTSCH_BEREICHE") || quelle("src/calc/uebenGruppen.js").includes("...DEUTSCH_BEREICHE")) && uk.includes("STARK_BEREICHE");
})());
test("v0.4: kein Beschämungs-Vokabular in den Deutsch/Stark-Pools", (() => {
  const t = quelle("src/calc/aufgaben/deutsch.js") + quelle("src/calc/aufgaben/stark.js");
  return !/unmotiviert|Versager|dumm/i.test(t);
})());


// ---------- v0.3.1: Cache-Regeln + version.json ----------
console.log("== v0.3.1: Cache-Regeln + version.json ==");
test("v0.3.1: APP_VERSION mindestens 0.3.1", versionMindestens("0.3.1"));
test("v0.3.1: rn-005 vorhanden", releaseNoteVorhanden("rn-005"));
test("v0.3.1: index.html no-cache, assets immutable, version.json no-store", (() => {
  const h = quelle("public/_headers");
  return /\/index\.html\n  Cache-Control: no-cache/.test(h)
    && /\/assets\/\*\n  Cache-Control: public, max-age=31536000, immutable/.test(h)
    && /\/version\.json\n  Cache-Control: no-store/.test(h);
})());
test("v0.3.1: Build schreibt dist/version.json mit Version, Datum und Git-Hash", (() => {
  const v = quelle("vite.config.js");
  return v.includes("dist/version.json") && v.includes("appVersion()") && v.includes("rev-parse");
})());

// ---------- v0.3: Fachlogik Mathe + Sachkunde ----------
console.log("== v0.3: Fachlogik Mathe + Sachkunde ==");
test("v0.3: APP_VERSION mindestens 0.3.0", versionMindestens("0.3.0"));
test("v0.3: rn-004 vorhanden (bei v0.3.0 an Index 0)", releaseNoteVorhanden("rn-004"));
test("v0.3: Pools als reine Daten-Module vorhanden", (() => {
  const m = quelle("src/calc/aufgaben/mathe.js"), s = quelle("src/calc/aufgaben/sachkunde.js");
  return m.includes("export const MATHE_DATEN") && m.includes("MATHE_BEREICHE")
    && s.includes("export const SACH_DATEN") && s.includes("SACH_BEREICHE");
})());
test("v0.3: calc-Module bleiben rein (kein DOM, keine eingebaute Uhr, kein fetch, kein ungeseedeter Zufall)", (() => {
  const dateien = ["src/calc/rng.js", "src/calc/stufen.js", "src/calc/aufgabenRunde.js", "src/calc/lerntage.js", "src/calc/migrateData.js"];
  return dateien.every((d) => {
    const c = quelle(d);
    const mathRandomErlaubt = d.endsWith("rng.js"); // einzige Stelle wäre verboten – rng nutzt mulberry32
    return !/document\.|window\.|fetch\(/.test(c)
      && !/Date\.now\(/.test(c)
      && (mathRandomErlaubt || !/Math\.random/.test(c));
  });
})());
test("v0.3: Stufen-Regeln im Code (fehlerfrei schaltet frei, Klasse 4 startet höher, Krone)", (() => {
  const c = quelle("src/calc/stufen.js");
  return c.includes("fehler === 0") && c.includes("klasse === 4") && c.includes("krone");
})());
test("v0.3: Runde = 1 Münze, Missionen und Lernspur mit 3-Tage-Brücke", (() => {
  const c = quelle("src/calc/lerntage.js");
  return c.includes("muenzenNachRunde") && c.includes("MISSIONS_LAENGE") && c.includes("<= 3");
})());
test("v0.3: Üben-Ansicht nutzt calc-Module (keine eigene Fachlogik-Kopie)", (() => {
  const c = quelle("src/features/Ueben.jsx");
  return c.includes("from \"../calc/stufen.js\"") && c.includes("from \"../calc/aufgabenRunde.js\"")
    && c.includes("from \"../calc/lerntage.js\"") && c.includes("rngAusSeed");
})());
test("v0.3: data-test-Attribute der Üben-Ansicht", (() => {
  const c = quelle("src/features/Ueben.jsx");
  return ["ueben-bereiche", "frage-karte", "frage-text", "antwort-opt", "weiter-knopf", "runde-ergebnis", "nochmal-knopf"]
    .every((t) => c.includes(`"${t}"`));
})());


// ---------- v0.2.1: _headers-Format ----------
console.log("== v0.2.1: _headers-Format ==");
test("v0.2.1: APP_VERSION mindestens 0.2.1", versionMindestens("0.2.1"));
test("v0.2.1: rn-003 vorhanden", releaseNoteVorhanden("rn-003"));
test("v0.2.1: _headers im Cloudflare-Format (keine Kommentar-Blöcke, jede eingerückte Zeile ist Name: Wert)", (() => {
  const zeilen = quelle("public/_headers").split("\n");
  if (zeilen.some((z) => z.includes("*/") || z.trim().startsWith("#"))) return false;
  if (zeilen[0].trim() !== "/*") return false; // erste Regel: alle Pfade
  return zeilen.every((z) => {
    const t = z.trim();
    if (t === "") return true;
    if (!z.startsWith(" ")) return t.startsWith("/"); // URL-Muster
    return /^[A-Za-z-]+: .+/.test(t); // Header-Paar
  });
})());

// ---------- v0.2: Tresor ----------
console.log("== v0.2: Tresor ==");
test("v0.2: APP_VERSION mindestens 0.2.0", versionMindestens("0.2.0"));
test("v0.2: rn-002 vorhanden (bei v0.2.0 an Index 0)", releaseNoteVorhanden("rn-002"));
test("v0.2: PBKDF2 mit SHA-256 und ≥ 250.000 Iterationen", (() => {
  const c = quelle("src/crypto.js");
  const n = parseInt(c.match(/PBKDF2_ITERATIONEN = (\d+)/)?.[1] || "0", 10);
  return n >= 250000 && c.includes('"SHA-256"') && c.includes("PBKDF2");
})());
test("v0.2: AES-256-GCM mit zufälliger IV", (() => {
  const c = quelle("src/crypto.js");
  return c.includes("AES-GCM") && c.includes("length: 256") && c.includes("zufallsBytes(12)");
})());
test("v0.2: Tresor speichert nur Chiffrat (datenSpeichern verschlüsselt immer)", (() => {
  const v = quelle("src/vault.js");
  return /datenSpeichern[\s\S]{0,200}verschluesseln\(/.test(v) && !/set\(DATEN_SCHLUESSEL, dokument/.test(v);
})());
test("v0.2: PIN-Sperre nach Fehlversuchen + Eltern setzen zurück", (() => {
  const v = quelle("src/vault.js");
  return v.includes("MAX_PIN_VERSUCHE") && v.includes("pinVersuche = 0");
})());
test("v0.2: Einrichtung verlangt Passwort ≥ 8 Zeichen und 4-stellige PIN", (() => {
  const v = quelle("src/vault.js");
  return v.includes("length < 8") && v.includes("\\d{4}");
})());
test("v0.2: Sperrbildschirm nennt „keine Passwort-Wiederherstellung“", quelle("src/features/VaultGate.jsx").includes("keine Passwort-Wiederherstellung"));
test("v0.2: data-test-Attribute am Gate und Elternbereich", (() => {
  const a = quelle("src/features/VaultGate.jsx") + quelle("src/features/Eltern.jsx");
  return ["gate-einrichten", "gate-entsperren", "pin-eingabe", "pin-ok", "eltern-zugang",
    "pw-eingabe", "pw-ok", "einr-ok", "eltern-karte", "export-knopf", "sperren-knopf"]
    .every((t) => a.includes(`"${t}"`));
})());
test("v0.2: keine Daten in localStorage (nur Tresor/IndexedDB)", (() => {
  const a = quelle("src/appContext.jsx") + quelle("src/features/Start.jsx") + quelle("src/features/Eltern.jsx");
  return !a.includes("localStorage");
})());

// ---------- v0.1: Gerüst ----------
console.log("== v0.1: Gerüst ==");
test("v0.1: APP_VERSION in App.jsx gepflegt", /export const APP_VERSION = "\d+\.\d+\.\d+"/.test(quelle("src/App.jsx")));
test("v0.1: Release-Notes beginnen mit rn-001-Struktur (id, version, datum, titel, entries)", (() => {
  const rn = JSON.parse(quelle("src/releaseNotes.json"));
  return Array.isArray(rn) && rn.length >= 1 && ["id", "version", "datum", "titel", "entries"].every((k) => k in rn[0]);
})());
test("v0.1: Release-Note-Typen sind gültig", (() => {
  const erlaubt = ["neu", "verbessert", "fix", "hinweis", "technik", "geaendert"];
  const rn = JSON.parse(quelle("src/releaseNotes.json"));
  return rn.every((r) => r.entries.every((e) => erlaubt.includes(e.type)));
})());
test("v0.1: CSP ohne Fremdquellen (nur 'self', kein http://, kein CDN)", (() => {
  const html = quelle("index.html");
  const csp = html.match(/Content-Security-Policy[^>]*content="([^"]+)"/)?.[1] || "";
  return csp.includes("default-src 'self'") && !/https?:\/\//.test(csp);
})());
test("v0.1: keine Fremd-CDNs im App-Code", !/cdn\.jsdelivr|cdnjs\.cloudflare|unpkg\.com|googleapis/.test(quelle("src/App.jsx") + quelle("src/main.jsx") + quelle("index.html")));
test("v0.1: Design-Tokens mit Hell/Dunkel über data-theme", (() => {
  const t = quelle("src/styles/tokens.css");
  return t.includes(":root") && t.includes('[data-theme="dark"]') && (t.includes("--touch: 44px") || t.includes("--touch: 48px")); // v0.84: 48 px
})());
test("v0.1: migrateData mit SCHEMA_VERSION exportiert", /export const SCHEMA_VERSION = \d+/.test(quelle("src/calc/migrateData.js")));
test("v0.1: calc bleibt rein (kein DOM, kein Date.now, kein fetch in src/calc)", (() => {
  const c = quelle("src/calc/migrateData.js");
  return !/document\.|window\.|Date\.now\(|fetch\(/.test(c);
})());
test("v0.1: _headers mit nosniff, HSTS und no-store für version.json", (() => {
  const h = quelle("public/_headers");
  return h.includes("nosniff") && h.includes("Strict-Transport-Security") && h.includes("no-store");
})());
test("v0.1: keine echten Kind-Daten im Code (nur „Kind“/„Profil“)", (() => {
  // Der Vorname wird aus Teilen gebaut, damit diese Datei sich nicht selbst trifft.
  const vorname = ["Fe", "lix"].join("");
  // (1) wie seit v0.1: fünf Kern-Dateien ohne Name, Geburtstag, Schul-Angabe
  const kern = quelle("src/App.jsx") + quelle("src/features/Start.jsx") + quelle("src/calc/migrateData.js") + quelle("src/calc/migrateData.test.js") + quelle("src/releaseNotes.json");
  if (new RegExp(`${vorname}|Geburtstag|Schule am`, "i").test(kern)) return false;
  // (2) seit v0.86: der Vorname steht in KEINER Datei unter src, server, e2e, test und docs
  const muster = new RegExp(vorname, "i");
  const treffer = [];
  const lauf = (ordner) => {
    for (const e of readdirSync(join(wurzel, ordner), { withFileTypes: true })) {
      const pfad = `${ordner}/${e.name}`;
      if (e.isDirectory()) lauf(pfad);
      else if (/\.(js|jsx|mjs|json|md|css|html)$/.test(e.name) && muster.test(quelle(pfad))) treffer.push(pfad);
    }
  };
  ["src", "server", "e2e", "test", "docs"].forEach(lauf);
  if (treffer.length) console.log("     Treffer:", treffer.join(", "));
  return treffer.length === 0;
})());
test("v0.1: data-test-Attribute an geprüften Elementen", (() => {
  const a = quelle("src/App.jsx") + quelle("src/features/Start.jsx");
  return a.includes('data-test="app-shell"') && a.includes('data-test="version"')
    && a.includes('data-test="rn-liste"') && a.includes('data-test="start-seite"')
    && ["nav-start", "nav-neu", "thema-schalter"].every((t) => a.includes(`"${t}"`));
})());

console.log(`\n================ ERGEBNIS: PASS ${pass} / FAIL ${fail} ================`);
process.exit(fail ? 1 : 0);
