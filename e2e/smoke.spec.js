import { test, expect } from "@playwright/test";
import { TEST_FESTE, TEST_SCHULE } from "../src/calc/testFixtures.js";
import { LOGIK_RAETSEL, logikLoesungen } from "../src/calc/knobelLogik.js";
import { salatWoerter } from "../src/calc/knobeln.js";

/* Kernabläufe der Etappe 2: Tresor anlegen, mit Lern-PIN und mit
   Eltern-Passwort entsperren, PIN-Fehler, Elternbereich, Sperren –
   dazu die Etappe-1-Abläufe (Navigation, Release-Notes, Hell/Dunkel,
   kein horizontales Scrollen, keine Seitenfehler).
   Zugangsdaten sind fiktive Testwerte. */

const PW = "test-eltern-passwort";
const PIN = "1234";
// Fester Mittwoch in einer Schulwoche: Ferien, die mitten in der Woche beginnen
// (z. B. Weihnachten), sollen die Stundenplan-Tests nicht umwerfen.
const SCHULTAG = new Date("2026-11-11T10:00:00");

// 🧩 Seit v0.86 startet eine neue Familie im Lern-App-Kern (ohne Plan, Leo,
// Schreib-Training) und ohne Termine im Code. Die bestehenden Abläufe testen
// den VOLLAUSBAU: Ein fiktives Start-Dokument (alle Module an, erfundene
// feste Termine, erfundener Stundenplan) wird über den Test-Seed
// window.__ERSTDOK__ in den frisch angelegten Tresor gelegt. Tests, deren
// Titel mit „Kern:" beginnt, laufen OHNE Seed – so wie eine fremde Familie.
const VOLLAUSBAU = {
  einstellungen: { module: { plan: true, ki: true, schrift: true }, festeTermine: TEST_FESTE, schule: TEST_SCHULE },
};
test.beforeEach(async ({ page }, info) => {
  if (info.title.startsWith("Kern:")) return;
  await page.addInitScript((seed) => { window.__ERSTDOK__ = seed; }, VOLLAUSBAU);
});

async function tresorAnlegen(page) {
  await page.goto("/");
  // Seit v0.77 fragt die Willkommens-Weiche zuerst: neu hier oder schon ein Konto?
  await expect(page.getByTestId("gate-willkommen")).toBeVisible();
  await page.getByTestId("willkommen-neu").click();
  await expect(page.getByTestId("gate-einrichten")).toBeVisible();
  await page.getByTestId("einr-pw1").fill(PW);
  await page.getByTestId("einr-pw2").fill(PW);
  await page.getByTestId("einr-pin1").fill(PIN);
  await page.getByTestId("einr-pin2").fill(PIN);
  await page.getByTestId("einr-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
}

// 🚀 Seit v0.82 führt der Erst-Start neue Familien in 3 Schritten. Dieser
// Helfer bringt einen frisch angelegten Tresor (Eltern-Modus) bis zur
// Welten-Wahl: Eltern-Fragen überspringen, bei der Übergabe dabei bleiben.
async function erstStartBisWelten(page) {
  await page.getByTestId("fb-spaeter").click();
  await page.getByTestId("erststart-uebergabe-weiter").click();
  await expect(page.getByTestId("interessen-karte")).toBeVisible();
}

// 🗂️ Seit v0.45 liegen die Deutsch-Bereiche in Gruppen (weniger Auswahl auf einmal).
// Der Helfer öffnet die passende Gruppe; eine Ein-Feld-Gruppe (Lesen) startet direkt.
const GRUPPE_VON = {
  lesen: "lesen",
  gk: "schreiben", gws: "schreiben", dd: "schreiben", doppel: "schreiben", strategie: "schreiben", wortfam: "schreiben", hoeren: "schreiben",
  wochenwort: "schreiben", wochendiktat: "schreiben",
  wa: "woerter", zeit: "woerter", verbform: "woerter", steigern: "woerter", zusnomen: "woerter", faelle: "woerter",
  subj: "saetze", praed: "saetze", satzglied: "saetze", rede: "saetze",
  gesch: "texte", vorgang: "texte", bericht: "texte",
};
async function deutschBereich(page, key) {
  if (await page.getByTestId("gruppe-zurueck").count()) await page.getByTestId("gruppe-zurueck").click();
  await page.getByTestId(`gruppe-${GRUPPE_VON[key]}`).click();
  if (GRUPPE_VON[key] !== "lesen") await page.getByTestId(`bereich-${key}`).click();
}

test("Tresor anlegen, Kind entsperrt nach Neustart selbständig per PIN", async ({ page }) => {
  const fehler = [];
  page.on("pageerror", (e) => fehler.push(String(e)));

  await tresorAnlegen(page);
  // Nach der Einrichtung sind die Eltern angemeldet (eigener Eltern-Tab)
  await expect(page.getByTestId("nav-eltern")).toBeVisible();
  await expect(page.getByTestId("version")).toContainText(/Version \d+\.\d+\.\d+/);

  // Einstellung ändern (Dunkel) – muss den Neustart überleben
  await page.getByTestId("thema-schalter").click();
  await expect
    .poll(async () => page.evaluate(() => document.documentElement.dataset.theme))
    .toBe("dark");
  // Der verschlüsselte Tresor-Schreibvorgang läuft asynchron – erst nach ihm
  // neu laden, sonst kommt unter Last der alte (helle) Stand zurück.
  await page.waitForTimeout(600);

  // Neustart: Gate erscheint, falsche PIN meldet sich freundlich
  await page.reload();
  await expect(page.getByTestId("gate-entsperren")).toBeVisible();
  await page.getByTestId("pin-eingabe").fill("9999");
  await page.getByTestId("pin-ok").click();
  await expect(page.getByTestId("gate-fehler")).toBeVisible();

  // Richtige PIN: Kind-Modus (kein Elternbereich), Einstellung ist zurück
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("nav-eltern")).toHaveCount(0);
  await expect
    .poll(async () => page.evaluate(() => document.documentElement.dataset.theme))
    .toBe("dark");

  const quer = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(quer, "kein horizontales Scrollen").toBeFalsy();
  expect(fehler).toEqual([]);
});

test("Eltern-Zugang mit Passwort: Eltern-Tab, Import aus der Alt-App, Sperren", async ({ page }) => {
  await tresorAnlegen(page);
  await page.reload();
  await expect(page.getByTestId("gate-entsperren")).toBeVisible();
  await page.getByTestId("eltern-zugang").click();
  await page.getByTestId("pw-eingabe").fill(PW);
  await page.getByTestId("pw-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });

  // Eltern-Tab öffnen, Tagesziel umstellen
  await page.getByTestId("nav-eltern").click();
  await expect(page.getByTestId("eltern-karte")).toBeVisible();
  await page.getByTestId("eb-tab-regeln").click();
  await page.getByTestId("ziel-3").click();

  // Geräte-Abgleich: ohne Worker-API zeigt die Karte einen klaren Status (kein Crash)
  await page.getByTestId("eb-tab-konto").click();
  await expect(page.getByTestId("eltern-sync")).toBeVisible();
  await expect(page.getByTestId("eltern-sync")).not.toContainText("Prüfe Verbindung", { timeout: 10000 });

  // Alt-App-Export einspielen → Bericht + übernommene Werte
  const dateiWahl = page.waitForEvent("filechooser");
  await page.getByTestId("import-knopf").click();
  (await dateiWahl).setFiles("e2e/fixtures/alt-export.json");
  await expect(page.getByTestId("import-bericht")).toBeVisible();
  await expect(page.getByTestId("import-bericht")).toContainText("Münzen");
  await expect(page.getByTestId("import-bericht")).toContainText("stimmPaket");
  await page.getByTestId("nav-start").click();
  await expect(page.getByTestId("tages-stand")).toContainText("7 Münzen");

  // Sperren → Gate; Kind-Entsperrung sieht KEINEN Eltern-Tab, Daten sind da
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-konto").click();
  await page.getByTestId("sperren-knopf").click();
  await expect(page.getByTestId("gate-entsperren")).toBeVisible();
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("nav-eltern")).toHaveCount(0);
  await expect(page.getByTestId("tages-stand")).toContainText("7 Münzen");
});

test("Release-Notes öffnen und zurück", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-neu").click();
  await expect(page.getByTestId("rn-liste")).toBeVisible();
  await expect(page.getByTestId("rn-liste")).toContainText("Üben ist da");
  await page.getByTestId("nav-start").click();
  await expect(page.getByTestId("start-seite")).toBeVisible();
});

test("Übungsrunde Mathe: 10 Aufgaben, Münze, Stufe 3 freigeschaltet", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await expect(page.getByTestId("ueben-bereiche")).toBeVisible();
  await page.getByTestId("ueben-fach-mathe").click();
  await page.getByTestId("bereich-mrechnen").click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();

  // 10 Aufgaben richtig beantworten (fehlerfreie Runde)
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await expect(page.getByTestId("feedback")).toContainText("Richtig");
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toBeVisible();
  await expect(page.getByTestId("runde-ergebnis")).toContainText("10 von 10");
  // Klasse 4 ist Standard und startet auf Stufe 2 → fehlerfrei schaltet Stufe 3 frei
  await expect(page.getByTestId("runde-ergebnis")).toContainText("Stufe 3 ist freigeschaltet");

  // Start zeigt den neuen Stand (1 Münze, 2 Missionen)
  await page.getByTestId("nav-start").click();
  await expect(page.getByTestId("tages-stand")).toContainText("1 Münze");
  await expect(page.getByTestId("tages-stand")).toContainText("2 Mini-Missionen");
});

test("Sachkunde-Runde zählt falsch beantwortete Aufgaben nicht als gelöst", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-sachkunde").click();
  await page.getByTestId("bereich-srad").click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  // Erste Aufgabe absichtlich falsch, Rest richtig
  await page.locator('[data-test="antwort-opt"]:not([data-richtig])').first().click();
  await expect(page.getByTestId("feedback")).toContainText("Richtig ist");
  await page.getByTestId("weiter-knopf").click();
  for (let i = 0; i < 9; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toContainText("9 von 10");
  // mit Fehler: keine neue Stufe, aber die Münze für die Runde gibt es
  await expect(page.getByTestId("runde-ergebnis")).not.toContainText("freigeschaltet");
  await expect(page.getByTestId("runde-ergebnis")).toContainText("+1 Münze");
});

test("Deutsch: dass/das-Frage hat genau 2 Antworten, Stark mit Leo ist da", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  // Deutsch ist der Standard-Tab: Leo-Knopf + Gruppen statt 15 Einzel-Bereiche
  await expect(page.getByTestId("leo-wahl")).toContainText("Leo wählt");
  await expect(page.getByTestId("gruppe-texte")).toBeVisible();
  await page.getByTestId("gruppe-texte").click();
  await expect(page.getByTestId("bereich-gesch")).toBeVisible();
  await page.getByTestId("gruppe-zurueck").click();
  await deutschBereich(page, "dd");
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  await expect(page.getByTestId("frage-text")).toContainText("___");
  await expect(page.locator('[data-test="antwort-opt"]')).toHaveCount(2);
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("feedback")).toContainText("Richtig");
  // Stark-Tab
  await page.getByTestId("abbrechen").click();
  await page.getByTestId("ueben-fach-stark").click();
  await page.getByTestId("bereich-stark").click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();
});

test("Wörter antippen: Subjekt finden, Lösung wird markiert", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await deutschBereich(page, "subj");
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  await expect(page.getByTestId("frage-text")).toContainText(/Wer oder was/);

  // Richtig: alle Ziel-Wörter antippen → Prüfen → Richtig
  const ziele = page.locator('[data-test="wort-chip"][data-ziel="1"]');
  const n = await ziele.count();
  expect(n).toBeGreaterThanOrEqual(1);
  for (let i = 0; i < n; i++) await ziele.nth(i).click();
  await page.getByTestId("pruefen-knopf").click();
  await expect(page.getByTestId("feedback")).toContainText("Richtig");
  await page.getByTestId("weiter-knopf").click();

  // Falsch: nur ein Nicht-Ziel-Wort antippen → Lösung mit Tipp
  await page.locator('[data-test="wort-chip"]:not([data-ziel])').first().click();
  await page.getByTestId("pruefen-knopf").click();
  await expect(page.getByTestId("feedback")).toContainText("Die Lösung ist");
});

test("Neue Deutsch-Bereiche: Zeitformen (3 Optionen) und Grundwortschatz mit Regel", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await deutschBereich(page, "zeit");
  await expect(page.getByTestId("frage-text")).toContainText("Zeitform");
  await expect(page.locator('[data-test="antwort-opt"]')).toHaveCount(3);
  await page.getByTestId("abbrechen").click();
  await deutschBereich(page, "gws");
  await expect(page.getByTestId("frage-karte")).toContainText("Regel:");
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("feedback")).toContainText("Richtig");
});

test("🧭 Kompass-Training: Lese-Detektiv mit Textabschnitt, Steigern und Verbformen", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  // 🔍 Lese-Detektiv: Klasse 4 startet auf Stufe 2 – erster Abschnitt ist der Honig-Text
  await deutschBereich(page, "lesen");
  await expect(page.getByTestId("frage-kontext")).toContainText("Honig");
  expect(await page.getByTestId("lese-satz").count()).toBeGreaterThanOrEqual(4); // ein Satz je Zeile, große Schrift
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("feedback")).toContainText("Richtig");
  await page.getByTestId("abbrechen").click();
  // 📈 Adjektive steigern
  await deutschBereich(page, "steigern");
  await expect(page.getByTestId("frage-text")).toContainText("klüger");
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("feedback")).toContainText("Richtig");
  await page.getByTestId("abbrechen").click();
  // 🔧 Verbformen bilden
  await deutschBereich(page, "verbform");
  await expect(page.getByTestId("frage-text")).toContainText("Grundform");
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("feedback")).toContainText("Richtig");
});

test("Spielhalle: Münze einlösen und im echten See-Abenteuer einen Fisch fangen", async ({ page }) => {
  await tresorAnlegen(page);
  // Ohne Münze: Spiel gesperrt
  await page.getByTestId("nav-spiele").click();
  await expect(page.getByTestId("spielhalle-muenzen")).toHaveText("0");
  await expect(page.getByTestId("spiel-see")).toBeDisabled();

  // Eine Übungsrunde → 1 Münze (schnellste: dass/das mit 10 Fragen)
  await page.getByTestId("nav-ueben").click();
  await deutschBereich(page, "dd");
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toBeVisible();

  // Spielbesuch: Münze wird eingelöst, das ORIGINAL-Spiel startet
  await page.getByTestId("nav-spiele").click();
  await expect(page.getByTestId("spielhalle-muenzen")).toHaveText("1");
  await page.getByTestId("spiel-see").click();
  await expect(page.getByTestId("see-spiel")).toBeVisible();
  await expect(page.getByTestId("spiel-korb")).toContainText("0 / 5");
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });

  // Angelplatz antippen → Figur läuft hin, wirft aus, Frage erscheint
  await page.locator('[data-test="spiel-spot"]').first().click();
  await expect(page.getByTestId("spiel-frage")).toBeVisible({ timeout: 15000 });

  // Fisch fangen (große Fische brauchen bis zu 3 richtige Antworten)
  for (let versuch = 0; versuch < 4; versuch++) {
    await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
    const weiter = page.getByTestId("spiel-weiter");
    await expect(weiter).toBeEnabled({ timeout: 10000 });
    const text = await weiter.textContent();
    await weiter.click();
    if (text.includes("Weiter angeln")) break;
    await expect(page.getByTestId("spiel-frage")).toBeVisible({ timeout: 15000 });
  }
  await expect(page.getByTestId("spiel-korb")).toContainText("1 / 5");

  // Verlassen: Münze bleibt eingelöst, Spiel wieder gesperrt
  await page.getByTestId("spiel-abbrechen").click();
  await expect(page.getByTestId("spielhalle-muenzen")).toHaveText("0");
  await expect(page.getByTestId("spiel-see")).toBeDisabled();
});

test("Blockwelt: Block verdienen (streng bei Fehlern), setzen und abbauen", async ({ page }) => {
  await tresorAnlegen(page);
  // 1 Münze verdienen
  await page.getByTestId("nav-ueben").click();
  await deutschBereich(page, "dd");
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toBeVisible();
  await page.getByTestId("nav-spiele").click();
  await page.getByTestId("spiel-blockwelt").click();
  await expect(page.getByTestId("blockwelt")).toBeVisible();
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });

  // Falsche Antwort: alle gesperrt + Countdown (Anti-Schummel wie im Original)
  await page.getByTestId("bw-verdienen").click();
  await expect(page.getByTestId("bw-frage")).toBeVisible();
  await page.locator('[data-test="spiel-opt"]:not([data-richtig])').first().click();
  await expect(page.getByTestId("bw-feedback")).toContainText("Noch nicht");
  await expect(page.locator('[data-test="spiel-opt"]').first()).toBeDisabled();
  const weiter = page.getByTestId("bw-weiter");
  await expect(weiter).toBeEnabled({ timeout: 10000 }); // Countdown läuft im Zeitraffer ab
  await weiter.click();

  // Richtige Antwort: Blöcke ins Inventar, Zähler steigt
  await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("bw-feedback")).toContainText("Du bekommst");
  await expect(page.getByTestId("bw-verdient")).toContainText("3 Blöcke verdient");
  await page.getByTestId("bw-weiter").click();

  // Block setzen (erste freie Zelle) und wieder abbauen
  const volleVorher = await page.locator(".bw-zelle.voll").count();
  await page.locator(".bw-zelle:not(.voll)").first().click();
  await expect(page.locator(".bw-zelle.voll")).toHaveCount(volleVorher + 1);
  await page.locator("#bwAbbau").click();
  await page.locator(".bw-zelle.voll").first().click();
  await expect(page.locator(".bw-zelle.voll")).toHaveCount(volleVorher);

  // Werkstatt öffnet mit Meilenstein-Hinweis
  await page.getByTestId("bw-werkstatt-auf").click();
  await expect(page.getByTestId("bw-werkstatt")).toContainText("Werkstatt");
});

test("Konzentration: Zahlenkette wächst nach fehlerfreiem Aufsagen, ABC zählt Stolperer", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-konz").click();
  await expect(page.getByTestId("konz")).toBeVisible();

  // 🔢 Zahlenkette: Merkphase in Echtzeit (2 Zahlen), dann korrekt eintippen
  await page.getByTestId("konz-tab-zahlen").click();
  await expect(page.getByTestId("kette-stand")).toContainText("2 von 7");
  await page.getByTestId("kette-start").click();
  await expect(page.getByTestId("konz")).toContainText("Zahl 1 von 2");
  const z1 = (await page.getByTestId("kette-zahl").innerText()).trim();
  await expect(page.getByTestId("konz")).toContainText("Zahl 2 von 2", { timeout: 6000 });
  const z2 = (await page.getByTestId("kette-zahl").innerText()).trim();
  await expect(page.getByTestId("kette-ok")).toBeVisible({ timeout: 6000 });
  for (const zahl of [z1, z2]) {
    for (const ziffer of zahl) await page.getByTestId(`kette-z-${ziffer}`).click();
    await page.getByTestId("kette-ok").click();
  }
  // Fehlerfrei → Kette wächst heute um eine Zahl (3 von 7)
  await expect(page.getByTestId("kette-gewachsen")).toContainText("3 von 7");

  // 🔤 Alphabet-Sprünge (jeder 2. vorwärts): 1 falscher Tipp, dann alle 13 richtig
  await page.getByTestId("konz-tab-abc").click();
  await expect(page.getByTestId("abc-info")).toContainText("Der erste Buchstabe ist");
  const taste = (b) => page.locator(`[data-test="abc-taste"][data-b="${b}"]`);
  await taste("B").click(); // falsch – zählt als Stolperer
  await expect(page.getByTestId("abc-info")).toContainText("jeder 2.");
  for (const b of "ACEGIKMOQSUWY") await taste(b).click();
  await expect(page.getByTestId("abc-fertig")).toContainText("alle 13 Buchstaben");
  await expect(page.getByTestId("abc-fertig")).toContainText("1 kleinen Stolperern");
});

test("Konzentration: Blitzlesen-Runde im Zeitraffer + Mut-Satz des Tages bleibt", async ({ page }) => {
  await tresorAnlegen(page);

  // 🦁 Mut-Satz wählen: danach gehört er dem Tag (keine Auswahl mehr)
  await page.getByTestId("mut-satz-oeffnen").click();
  await expect(page.getByTestId("mut-satz-wahl").first()).toBeVisible();
  await page.getByTestId("mut-satz-wahl").nth(2).click();
  await expect(page.getByTestId("mut-satz-heute")).toContainText("Fehler machen");
  await expect(page.getByTestId("mut-satz-wahl")).toHaveCount(0);

  // ⚡ Blitzlesen: 60 Sekunden laufen im Zeitraffer ab, letztes Wort antippen
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-konz").click();
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });
  await page.getByTestId("konz-tab-blitz").click();
  await page.getByTestId("blitz-start").click();
  await expect(page.getByTestId("blitz-uhr")).toBeVisible();
  await expect(page.getByTestId("blitz-stopp")).toBeVisible({ timeout: 20000 });
  await page.locator('button[data-test="blitz-wort"]').nth(24).click();
  await expect(page.getByTestId("blitz-ergebnis")).toContainText("25 Wörter in 1 Minute");
  await page.locator("#blitzWeiter").click();
  await expect(page.getByTestId("konz")).toContainText("Runde 1: 25");

  // Neustart: PIN entsperren – Mut-Satz und Blitz-Runde liegen im Tresor
  await page.reload();
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await expect(page.getByTestId("mut-satz-heute")).toContainText("Fehler machen");
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-konz").click();
  await page.getByTestId("tf-skip").click(); // Tagesform-Frage (erste Lerneinheit als Kind)
  await page.getByTestId("konz-tab-blitz").click();
  await expect(page.getByTestId("konz")).toContainText("Runde 1: 25");
  await page.getByTestId("konz-zurueck").click();
  await expect(page.getByTestId("start-seite")).toBeVisible();
});

async function muenzeVerdienen(page) {
  await page.getByTestId("nav-ueben").click();
  await deutschBereich(page, "dd");
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toBeVisible();
  await page.getByTestId("nav-spiele").click();
}

test("Tennis-Match: Mutmacher-Rollenspiel, 2 Gewinnspiele, Auswertung zählt", async ({ page }) => {
  await tresorAnlegen(page);
  await muenzeVerdienen(page);
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });
  await page.getByTestId("spiel-tennis").click();

  // Coach Leo: erst alle Blasen aufdecken, Mut-Satz-Blase selbst antippen
  await expect(page.getByTestId("tennis-start")).toBeDisabled();
  await page.getByTestId("mut-weiter").click();
  await page.getByTestId("mut-weiter").click();
  await page.locator(".bubble.sag").click();
  await expect(page.getByTestId("tennis-start")).toBeEnabled();
  await page.getByTestId("tennis-start").click();

  const ballSpielen = async (erwartet) => {
    await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
    await expect(page.getByTestId("tennis-feedback")).toContainText(erwartet);
    await page.getByTestId("tennis-weiter").click();
  };
  // Spiel 1: 4 Punkte in Folge (15–30–40–Spiel)
  await ballSpielen("15 : 0");
  await ballSpielen("30 : 0");
  await ballSpielen("40 : 0");
  await ballSpielen("Punkt für dich");
  await expect(page.getByTestId("tennis-pause")).toContainText("Spiele 1 : 0"); // Spielende-Schirm der Engine
  await page.getByTestId("tennis-weiter").click();
  // Spiel 2 (ab jetzt schwere Fragen) → Match gewonnen
  for (let i = 0; i < 4; i++) await ballSpielen("Punkt für dich");
  await expect(page.getByTestId("tennis-ende")).toContainText("Match gewonnen");
  await page.getByTestId("tennis-fertig").click();
  await expect(page.getByTestId("match-ergebnis")).toContainText("8 von 8");
});

test("Fußball-Match: Konter bei Fehler, Halbzeit, Match-Ende mit Auswertung", async ({ page }) => {
  await tresorAnlegen(page);
  await muenzeVerdienen(page);
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });
  await page.getByTestId("spiel-fussball").click();
  await page.getByTestId("mut-weiter").click();
  await page.getByTestId("mut-weiter").click();
  await page.locator(".bubble.sag").click();
  await page.getByTestId("fb-start").click();

  // Torchance 1 absichtlich falsch → Konter-Tor + Mutmacher
  await page.locator('[data-test="spiel-opt"]:not([data-richtig])').first().click();
  await expect(page.getByTestId("fb-feedback")).toContainText("Gehalten");
  await expect(page.locator(".mut-dialog .bubble.coach").last()).toBeVisible();
  await page.getByTestId("fb-weiter").click();
  // Chancen 2–5: Tore
  for (let i = 0; i < 4; i++) {
    await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
    await expect(page.getByTestId("fb-feedback")).toContainText("TOOOR");
    await page.getByTestId("fb-weiter").click();
  }
  await expect(page.getByTestId("fb-pause")).toContainText("4 : 1"); // Halbzeit-Schirm der Engine
  await page.getByTestId("fb-weiter").click();
  // 2. Halbzeit: 5 Tore → kein Gleichstand, direkt zum Ende
  for (let i = 0; i < 5; i++) {
    await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
    await page.getByTestId("fb-weiter").click();
  }
  await expect(page.getByTestId("fb-ende")).toContainText("Match gewonnen");
  await page.getByTestId("fb-fertig").click();
  await expect(page.getByTestId("match-ergebnis")).toContainText("9 von 10");
});

test("Schach: Schule spielt Züge vor, Taktik-Aufgabe, echter Zug gegen den Computer", async ({ page }) => {
  await tresorAnlegen(page);
  await muenzeVerdienen(page);
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });
  await page.getByTestId("spiel-schach").click();

  // 🎓 Schule: Lektion 1 (Spanische Eröffnung) Schritt für Schritt
  await expect(page.getByTestId("sch-lek-text")).toBeVisible();
  await page.getByTestId("sch-lek-weiter").click();
  await expect(page.getByTestId("sch-lek-text")).toContainText("e4");
  await page.getByTestId("sch-lek-weiter").click();

  // 🧩 Aufgaben: falsches Feld → Tipp, richtiges Feld (b5) → weiter zu 2/10
  await page.getByTestId("sch-tab-aufgaben").click();
  await expect(page.getByTestId("sch-auf-stand")).toContainText("1 / 10");
  await page.locator('[data-feld="0"]').click();
  await expect(page.getByTestId("sch-auf-tipp")).toBeVisible();
  await page.locator('[data-feld="25"]').click(); // b5
  await expect(page.getByTestId("sch-auf-ok")).toBeVisible();
  await page.getByTestId("sch-auf-weiter").click();
  await expect(page.getByTestId("sch-auf-stand")).toContainText("2 / 10");

  // 🤖 Spielen: e2–e4, der Computer antwortet (im Zeitraffer)
  await page.getByTestId("sch-tab-spielen").click();
  await expect(page.getByTestId("sch-status")).toContainText("Du bist dran");
  await page.locator('[data-feld="52"]').click(); // Bauer e2 wählen
  await expect(page.locator('[data-feld="36"].ziel')).toBeVisible(); // e4 als Ziel markiert
  await page.locator('[data-feld="36"]').click();
  await expect(page.getByTestId("sch-status")).toContainText("Du bist dran", { timeout: 10000 });
  await expect(page.getByTestId("sch-undo")).toBeEnabled();

  // 💡 Tipp markiert einen Zug, ↩️ Zug zurück stellt die Startstellung wieder her
  await page.getByTestId("sch-tipp").click();
  await expect(page.locator(".sch-feld.mark").first()).toBeVisible();
  await page.getByTestId("sch-undo").click();
  await expect(page.locator('[data-feld="52"]')).toHaveText(/♙/);
});

test("Satzglieder umstellen: Umstellprobe mit Regel-Feedback und Zeit/Ort-Erkennung", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await deutschBereich(page, "satzglied");

  const chip = (i) => page.locator(`[data-test="um-chip"][data-i="${i}"]`);
  // Aufgabe 1: erst der Ausgangssatz (Fehlversuch), dann richtig umgestellt
  for (const i of [0, 1, 2, 3]) await chip(i).click();
  await expect(page.getByTestId("feedback")).toContainText("ANDERE Reihenfolge");
  for (const i of [3, 1, 0, 2]) await chip(i).click();
  await expect(page.getByTestId("feedback")).toContainText("Super umgestellt");
  await expect(page.getByTestId("um-bau")).toContainText("Im Zimmer hat Nico ein Aquarium.");
  await page.getByTestId("weiter-knopf").click();
  // Aufgaben 2–5 (Verb immer an Index 1): [2,1,0,3] ist stets eine gültige Umstellung
  for (let n = 0; n < 4; n++) {
    for (const i of [2, 1, 0, 3]) await chip(i).click();
    await expect(page.getByTestId("feedback")).toContainText("Super umgestellt");
    await page.getByTestId("weiter-knopf").click();
  }
  // Aufgabe 6 (Zeit/Ort ohne Ortsbestimmung): Zeit antippen, dann „Keine da!“
  const zo = (i) => page.locator(`[data-test="zo-chip"][data-i="${i}"]`);
  await zo(0).click();
  await expect(page.getByTestId("feedback")).toContainText("Zeitbestimmung");
  await page.getByTestId("zo-keine").click();
  await expect(page.getByTestId("feedback")).toContainText("KEINE Ortsbestimmung");
  await page.getByTestId("weiter-knopf").click();
  // Aufgaben 7–9: Zeit = Baustein 0, Ort = Baustein 3
  for (let n = 0; n < 3; n++) {
    await zo(0).click();
    await zo(3).click();
    await expect(page.getByTestId("feedback")).toContainText("Ortsbestimmung! 📍");
    await page.getByTestId("weiter-knopf").click();
  }
  // 8 von 9 gelöst (Aufgabe 1 hatte einen Fehlversuch)
  await expect(page.getByTestId("runde-ergebnis")).toContainText("8 von 9");
});

test("Vorgangsbeschreibung: Ablauf wählen, drei Spiele, Arbeitsblatt, Lösungs-Hürde, Selbst-Check", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await deutschBereich(page, "vorgang");
  await expect(page.getByTestId("vorgang")).toBeVisible();

  // 📋 Ablauf: Toast wählen und loslegen
  await page.locator('[data-test="vg-rezept"][data-key="toast"]').click();
  await page.getByTestId("vg-los").click();
  await page.getByTestId("vg-beispiel-knopf").click();
  await expect(page.getByTestId("vg-beispiel")).toContainText("Toast");

  // 🧩 Ordnen: ein Fehlversuch, dann alle 5 der Reihe nach
  await page.getByTestId("vg-utab-ordnen").click();
  await page.locator('[data-test="ord-schritt"][data-i="2"]').click();
  await expect(page.getByTestId("vg-feedback")).toContainText("Was muss vorher passieren");
  for (const i of [0, 1, 2, 3, 4]) await page.locator(`[data-test="ord-schritt"][data-i="${i}"]`).click();
  await expect(page.getByTestId("ord-ergebnis")).toContainText("4 von 5");

  // 🚦 Satzanfänge: 5 Sätze richtig (Mitte hat mehrere passende Anfänge)
  await page.getByTestId("vg-utab-anfang").click();
  for (let i = 0; i < 5; i++) {
    await page.locator('[data-test="anf-opt"][data-richtig="1"]').first().click();
    await expect(page.getByTestId("vg-feedback")).toContainText("Richtig");
    await page.getByTestId("anf-weiter").click();
  }
  await expect(page.getByTestId("anf-ergebnis")).toContainText("5 von 5");

  // 🧺 Zutaten-Check: genau die echten Zutaten einpacken → perfekt
  await page.getByTestId("vg-utab-zutaten").click();
  const echte = page.locator('[data-test="zut-karte"][data-echt="1"]');
  const n = await echte.count();
  for (let i = 0; i < n; i++) await echte.nth(i).click();
  await page.getByTestId("zut-pruefen").click();
  await expect(page.getByTestId("zut-ergebnis")).toContainText("Perfekt eingepackt");

  // 🖨️ Arbeitsblatt (Klasse 4: man-Form-Aufgabe)
  await page.getByTestId("vg-tab-blatt").click();
  await expect(page.getByTestId("vg-blatt")).toContainText("Vorgangsbeschreibung: Toast machen");
  await expect(page.getByTestId("vg-blatt")).toContainText("man-Form");

  // 🔑 Lösung erst nach der Fleiß-Hürde (3 Versuche + 3 Schritte)
  await page.getByTestId("vg-tab-loesung").click();
  await expect(page.getByTestId("vg-loesung-zeigen")).toBeDisabled();
  for (let i = 0; i < 3; i++) await page.getByTestId("vg-versuch").click();
  for (let i = 0; i < 3; i++) await page.getByTestId("vg-geschrieben").nth(i).check();
  await expect(page.getByTestId("vg-loesung-zeigen")).toBeEnabled();
  await page.getByTestId("vg-loesung-zeigen").click();
  await expect(page.getByTestId("vg-loesung")).toContainText("Zuerst nehme ich zwei Scheiben Toastbrot");

  // 🌸 Selbst-Check zählt mit
  await page.getByTestId("vg-tab-selbst").click();
  await page.getByTestId("selbst-inhalt").first().check();
  await page.getByTestId("selbst-form").last().check();
  await expect(page.getByTestId("selbst-stand")).toContainText("2 von 12");
});

test("Bericht schreiben: Fall wählen, vier Spiele mit Stempeln, Arbeitsblatt mit Leitfaden, Lösungs-Hürde, Selbst-Check", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await deutschBereich(page, "bericht");
  await expect(page.getByTestId("bericht")).toBeVisible();
  await expect(page.getByTestId("bt-stempel-stand")).toContainText("0 von 4");

  // 🗂️ Fall: Fußball wählen, Merkkarte mit Zeugenaussage
  await page.locator('[data-test="bt-fall"][data-key="fussball"]').click();
  await page.getByTestId("bt-los").click();
  await page.getByTestId("bt-zeuge-zeigen").click();
  await expect(page.getByTestId("bt-zeuge")).toContainText("Haltet den Hund");
  await page.getByTestId("bt-zu-spielen").click();

  // 🔎 W-Fragen, 🗑️ Filter, ⏳ Zeitmaschine: jede Karte richtig, Rückmeldung mit Grund
  for (const [spiel, karten] of [["wfragen", 7], ["filter", 6], ["zeit", 4]]) {
    await page.getByTestId(`bt-utab-${spiel}`).click();
    for (let i = 0; i < karten; i++) {
      await page.locator('[data-test="bt-opt"][data-richtig="1"]').click();
      await expect(page.getByTestId("bt-feedback")).toContainText("Richtig");
      await page.getByTestId("bt-weiter").click();
    }
    await expect(page.getByTestId("bt-quiz-ergebnis")).toContainText(`${karten} von ${karten}`);
  }

  // 🧩 Ordnen: ein Fehlversuch mit Bauplan-Hinweis, dann alle 5 der Reihe nach
  await page.getByTestId("bt-utab-ordnen").click();
  await page.locator('[data-test="bt-ord-satz"][data-i="4"]').click();
  await expect(page.getByTestId("bt-feedback")).toContainText("Einleitung");
  for (const i of [0, 1, 2, 3, 4]) await page.locator(`[data-test="bt-ord-satz"][data-i="${i}"]`).click();
  await expect(page.getByTestId("bt-ord-ergebnis")).toContainText("4 von 5");

  // 🪪 Reporter-Ausweis: vier Stempel, Rang Chefreporter
  await page.getByTestId("bt-tab-fall").click();
  await expect(page.getByTestId("bt-stempel-stand")).toContainText("4 von 4");
  await expect(page.getByTestId("bt-ausweis")).toContainText("Chefreporter");

  // 🖨️ Arbeitsblatt mit dem Schul-Leitfaden
  await page.getByTestId("bt-tab-blatt").click();
  await expect(page.getByTestId("bt-blatt")).toContainText("Bericht: Hund stoppt Fußballspiel");
  await expect(page.getByTestId("bt-blatt")).toContainText("Leitfaden W-Fragen zum Bericht");
  await expect(page.getByTestId("bt-blatt")).toContainText("Welche Folgen?");

  // 🔑 Lösung erst nach der Fleiß-Hürde (3 Versuche + 3 Teile)
  await page.getByTestId("bt-tab-loesung").click();
  await expect(page.getByTestId("bt-loesung-zeigen")).toBeDisabled();
  for (let i = 0; i < 3; i++) await page.getByTestId("bt-versuch").click();
  for (let i = 0; i < 3; i++) await page.getByTestId("bt-geschrieben").nth(i).check();
  await page.getByTestId("bt-loesung-zeigen").click();
  await expect(page.getByTestId("bt-loesung")).toContainText("unterbrach gegen 15:20 Uhr ein Hund das Fußballspiel");

  // 🌸 Selbst-Check zählt mit
  await page.getByTestId("bt-tab-selbst").click();
  await page.getByTestId("bt-selbst-inhalt").first().check();
  await page.getByTestId("bt-selbst-sprache").last().check();
  await expect(page.getByTestId("bt-selbst-stand")).toContainText("2 von 12");
});

test("Eltern-Werkzeuge: Spiel ausblenden, Münzen aus, Zeitlimit sperrt freundlich", async ({ page }) => {
  await tresorAnlegen(page); // nach der Einrichtung sind die Eltern angemeldet
  await page.getByTestId("nav-eltern").click();

  // ♟️ Schach ausblenden, 🪙 Münz-Freischaltung aus, 💬 Gespräche sichtbar
  await page.getByTestId("eb-tab-regeln").click();
  await page.getByTestId("spiel-an-schach-0").click();
  await page.getByTestId("muenzen-aktiv-0").click();
  await page.getByTestId("eb-tab-stand").click();
  await expect(page.getByTestId("gespraech-tages")).toContainText("Frage des Tages");
  await expect(page.getByTestId("gespraech-bereich")).toHaveCount(4);

  // Spielhalle: Schach ist weg, Tennis startet ohne Münze
  await page.getByTestId("nav-spiele").click();
  await expect(page.getByTestId("spiel-schach")).toHaveCount(0);
  await expect(page.getByTestId("spielhalle")).toContainText("Freie Fahrt");
  await page.getByTestId("spiel-tennis").click();
  await expect(page.getByTestId("tennis-start")).toBeVisible();
  await page.getByTestId("spiel-abbrechen").click();

  // 🎁 3 Münzen schenken, ⏰ Tageslimit auf 10 Minuten
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-regeln").click();
  await page.getByTestId("muenz-geschenk").click();
  await expect(page.getByTestId("muenz-geschenk")).toContainText("jetzt 3");
  await page.getByTestId("zeit-limit-10").click();
  await expect(page.getByTestId("zeit-verbraucht")).toContainText("von 10 Min");
  await page.waitForTimeout(600); // der verschlüsselte Tresor-Schreibvorgang läuft asynchron

  // Als Kind (PIN) mit Zeitraffer: nach „10 Minuten“ kommt der Stopp-Bildschirm
  await page.reload();
  await page.evaluate(() => { window.__ZEIT_SCHNELL__ = true; });
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible();
  await expect(page.getByTestId("tages-stand")).toContainText("noch");
  await expect(page.getByTestId("zeit-sperre")).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId("zeit-sperre")).toContainText("Lernzeit für heute ist geschafft");

  // Eltern melden sich mit Passwort an (kein Sperr-Schirm) und geben den Tag frei
  await page.getByTestId("zeit-eltern").click();
  await expect(page.getByTestId("gate-entsperren")).toBeVisible();
  await page.evaluate(() => { window.__ZEIT_SCHNELL__ = false; });
  await page.getByTestId("eltern-zugang").click();
  await page.getByTestId("pw-eingabe").fill(PW);
  await page.getByTestId("pw-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("zeit-sperre")).toHaveCount(0);
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-regeln").click();
  await page.getByTestId("zeit-frei").click();
  await expect(page.getByTestId("zeit-verbraucht")).toContainText("0 Min von 10 Min");
});

test("Tagesform & Fokus: roter Tag macht Missionen kürzer, Bewegungspause kommt", async ({ page }) => {
  await tresorAnlegen(page); // Eltern-Modus: keine Tagesform-Frage
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-regeln").click();
  await expect(page.getByTestId("eltern-lernen")).toBeVisible();
  await page.getByTestId("pausen-intervall-5").click();
  await page.getByTestId("zeit-limit-0").click(); // Time-Boxing aus, damit nur die Pause triggert
  await page.waitForTimeout(600); // asynchroner Tresor-Schreibvorgang

  // Als Kind: erste Lerneinheit → Tagesform-Frage → 🌧️ „Heute ist es schwer“
  await page.reload();
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await page.getByTestId("nav-ueben").click();
  await expect(page.getByTestId("tagesform")).toContainText("Wie fühlt sich Lernen heute an?");
  await page.getByTestId("tf-rot").click();
  await expect(page.getByTestId("tagesform")).toHaveCount(0);

  // 10 Aufgaben fehlerfrei: rot → Missionen à 3 (=3 Missionen, Ziel 3 erreicht),
  // aber KEINE neue Stufe – dafür die 🔥 Fokus-Serie als Rekord
  await deutschBereich(page, "dd");
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toContainText("3 Mini-Missionen");
  await expect(page.getByTestId("runde-ergebnis")).toContainText("Tagesziel erreicht");
  await expect(page.getByTestId("runde-ergebnis")).not.toContainText("freigeschaltet");
  await expect(page.getByTestId("fokus-serie")).toContainText("10 Aufgaben am Stück");
  await expect(page.getByTestId("fokus-serie")).toContainText("dein Rekord");
  await page.waitForTimeout(600);

  // 🤸 Bewegungspause im Zeitraffer: nach „5 Minuten“ Fokuszeit beim Üben
  await page.reload();
  await page.evaluate(() => { window.__ZEIT_SCHNELL__ = true; });
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await page.getByTestId("nav-ueben").click(); // Tagesform ist heute schon beantwortet
  await expect(page.getByTestId("fokus-pause")).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId("fokus-idee")).toContainText("🤸");
  await expect(page.getByTestId("pause-countdown")).toContainText("Pause"); // ⏳ 5-Minuten-Uhr läuft
  await page.getByTestId("fokus-weiter").click();
  await expect(page.getByTestId("fokus-pause")).toHaveCount(0);
});

test("🖼️ Aufgaben-Bilder: Zahlenstrahl, Figur, Kugel-Säcke und Verkehrsschilder", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-mathe").click();
  await page.getByTestId("bereich-mzahlen").click(); // Stufe 2: erste Aufgabe = Nachbarzehner von 7496
  await expect(page.locator('[data-test="aufgaben-bild"][data-art="strahl"]')).toBeVisible();
  await expect(page.getByTestId("aufgaben-bild")).toContainText("7480"); // Strahl beschriftet – die Nachbarzehner bleiben „?“
  await expect(page.getByTestId("aufgaben-bild")).not.toContainText("7490"); // Lösung wird nicht verraten
  await page.getByTestId("abbrechen").click();
  await page.getByTestId("bereich-mgeo").click(); // Stufe 2: Spiegelachsen des Kreises – mit Kreis-Bild
  await expect(page.locator('[data-test="aufgaben-bild"][data-art="form"]')).toBeVisible();
  await page.getByTestId("abbrechen").click();
  await page.getByTestId("bereich-mdaten").click(); // Stufe 2: Sack A gegen Sack B
  await expect(page.locator('[data-test="aufgaben-bild"][data-art="kugeln"]')).toBeVisible();
  await expect(page.getByTestId("aufgaben-bild")).toContainText("Sack A");
  await page.getByTestId("abbrechen").click();
  await page.getByTestId("ueben-fach-sachkunde").click();
  await page.getByTestId("bereich-srad").click(); // Aufgabe 2 fragt nach dem Vorfahrt-gewähren-Schild
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await page.getByTestId("weiter-knopf").click();
  await expect(page.locator('[data-test="aufgaben-bild"][data-art="schilder"]')).toBeVisible();
  // 🧠 Merk-Bild erscheint erst NACH der Antwort (Karten: Deutschland mit BW-Punkt)
  await page.getByTestId("abbrechen").click();
  await page.getByTestId("bereich-skarte").click();
  await expect(page.locator('[data-test="aufgaben-bild"][data-art="dkarte"]')).toHaveCount(0);
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.locator('[data-test="aufgaben-bild"][data-art="dkarte"][data-merk="1"]')).toBeVisible();
});

test("v0.90: Rechenregeln, Deutschland und Musik – neue Felder starten, Merk-Bilder nach der Antwort", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  // ⚖️ Mathe: die drei neuen Felder sind da; schriftlich malnehmen zeigt die Heft-Rechnung erst NACH der Antwort
  await page.getByTestId("ueben-fach-mathe").click();
  for (const k of ["mgleich", "mklammer", "mschriftmal"]) await expect(page.getByTestId(`bereich-${k}`)).toBeVisible();
  await page.getByTestId("bereich-mschriftmal").click();
  await expect(page.getByTestId("frage-karte")).toContainText("213 · 23");
  await expect(page.locator('[data-test="aufgaben-bild"][data-art="malschrift"]')).toHaveCount(0);
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.locator('[data-test="aufgaben-bild"][data-art="malschrift"][data-merk="1"]')).toBeVisible();
  await page.getByTestId("abbrechen").click();
  // 🇩🇪 Sachkunde: Bundesländer mit Deutschlandkarte nach der Antwort
  await page.getByTestId("ueben-fach-sachkunde").click();
  for (const k of ["sdlaender", "sdnachbarn", "sdnatur"]) await expect(page.getByTestId(`bereich-${k}`)).toBeVisible();
  await page.getByTestId("bereich-sdlaender").click();
  await expect(page.getByTestId("frage-karte")).toContainText("Mecklenburg-Vorpommern");
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.locator('[data-test="aufgaben-bild"][data-art="dkarte"][data-merk="1"]')).toContainText("Schwerin");
  await page.getByTestId("abbrechen").click();
  // 🎵 Musik: eigenes Fach mit der Nationalhymne – eine ganze Runde
  await page.getByTestId("ueben-fach-musik").click();
  await page.getByTestId("bereich-hymne").click();
  await expect(page.getByTestId("frage-karte")).toContainText("1841");
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toContainText("10 von 10");
});

test("v0.91: Wörter der Woche – Übung startet, Diktat wiederholt falsche Wörter bis alle sitzen", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-deutsch").click();
  // 📝 Übung: erste Aufgabe ist ein Lernwort
  await deutschBereich(page, "wochenwort");
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("feedback")).toContainText("Richtig");
  await page.getByTestId("abbrechen").click();
  // 🔊 Diktat (Montag, 5 Wörter): erst alles falsch → die App zeigt das richtige Wort
  await deutschBereich(page, "wochendiktat");
  await page.getByTestId("diktat-tag-Montag").click();
  await page.getByTestId("diktat-start").click();
  const wortZuSatz = {};
  for (let i = 0; i < 5; i++) {
    const satz = await page.getByTestId("diktat-satz").innerText();
    await page.getByTestId("diktat-eingabe").fill("quatsch");
    await page.getByTestId("diktat-pruefen").click();
    await expect(page.getByTestId("diktat-feedback")).toContainText("am Ende noch einmal");
    wortZuSatz[satz] = await page.getByTestId("diktat-richtig").innerText();
    await page.getByTestId("diktat-weiter").click();
  }
  // Wiederholung: jetzt richtig (Enter schickt ab)
  for (let i = 0; i < 5; i++) {
    await expect(page.getByTestId("diktat-karte")).toContainText("Wiederholung");
    const satz = await page.getByTestId("diktat-satz").innerText();
    await page.getByTestId("diktat-eingabe").fill(wortZuSatz[satz]);
    await page.getByTestId("diktat-eingabe").press("Enter");
    await expect(page.getByTestId("diktat-feedback")).toContainText("Richtig");
    await page.getByTestId("diktat-weiter").click();
  }
  await expect(page.getByTestId("diktat-ergebnis")).toContainText("0 von 5");
  await expect(page.getByTestId("diktat-wackel")).toContainText("Honigglas");
  await page.getByTestId("diktat-fertig").click();
  await expect(page.getByTestId("ueben-bereiche")).toBeVisible();
});

test("v0.92: Wissenswertes Deutschland – Feld startet, Stufe 2 fragt die Zahlen aus dem Kopf ab", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-sachkunde").click();
  await page.getByTestId("bereich-sdwissen").click();
  // Klasse 4 startet auf Stufe 2: Frage ohne Text, Antwort 83,6 Millionen
  await expect(page.getByTestId("frage-karte")).toContainText("Wie viele Menschen leben in Deutschland?");
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("feedback")).toContainText("Richtig");
  await expect(page.locator('[data-test="antwort-opt"][data-richtig="1"]')).toContainText("83,6 Millionen");
});

test("v0.93: Hauptstädte schreiben – Blatt 2, Kästchen hilft, falsche Städte kommen wieder", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-sachkunde").click();
  await page.getByTestId("bereich-sdhauptschreiben").click();
  await page.getByTestId("diktat-tag-Blatt 2").click();
  await page.getByTestId("diktat-start").click();
  // Kästchen mit den 8 Städten von Blatt 2
  await page.getByTestId("diktat-kaestchen").click();
  await expect(page.getByTestId("diktat-kaestchen-inhalt")).toContainText("Magdeburg");
  const stadtZuLand = {};
  for (let i = 0; i < 8; i++) {
    const frage = await page.getByTestId("diktat-satz").innerText();
    expect(frage).toMatch(/^Wie heißt die Hauptstadt vo[nm] /); // „vom Saarland“ seit v0.94
    await page.getByTestId("diktat-eingabe").fill("Marktebrrg");
    await page.getByTestId("diktat-pruefen").click();
    stadtZuLand[frage] = await page.getByTestId("diktat-richtig").innerText();
    await page.getByTestId("diktat-weiter").click();
  }
  for (let i = 0; i < 8; i++) {
    const frage = await page.getByTestId("diktat-satz").innerText();
    await page.getByTestId("diktat-eingabe").fill(stadtZuLand[frage]);
    await page.getByTestId("diktat-eingabe").press("Enter");
    await expect(page.getByTestId("diktat-feedback")).toContainText("Richtig");
    await page.getByTestId("diktat-weiter").click();
  }
  await expect(page.getByTestId("diktat-ergebnis")).toContainText("0 von 8");
  expect(Object.values(stadtZuLand).sort()).toEqual(["Dresden", "Düsseldorf", "Erfurt", "Hannover", "Kiel", "Magdeburg", "Mainz", "Saarbrücken"]);
});

test("v0.94: Probetest Deutschland – ohne Rückmeldung bis zum Abgeben, Auswertung je Lernplan-Punkt, Üben-Knopf, Druck mit Lösungen", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-sachkunde").click();
  await page.getByTestId("bereich-sdprobetest").click();
  await expect(page.getByTestId("probe-themen")).toContainText("Nachbarländer");
  // Druckversion: 22 Aufgaben und Lösungsblatt
  await page.getByTestId("probe-druckansicht").click();
  await expect(page.locator('[data-test="probe-blatt"] .vg-kasten').first()).toBeVisible();
  await expect(page.getByTestId("probe-loesungen")).toContainText("22.");
  await page.getByTestId("probe-druck-zurueck").click();

  await page.getByTestId("probe-start").click();
  for (let i = 0; i < 22; i++) {
    await expect(page.getByTestId("probe-fortschritt")).toContainText(`Aufgabe ${i + 1} von 22`);
    if (await page.getByTestId("probe-option").count()) {
      await page.locator('[data-test="probe-option"][data-richtig="1"]').click();
      await expect(page.locator('[data-test="probe-option"][aria-pressed="true"]')).toHaveCount(1);
    } else {
      await expect(page.getByTestId("probe-frage")).toContainText("Schreibe die Hauptstadt");
      await page.getByTestId("probe-eingabe").fill("quatsch");
    }
    // keine Rückmeldung während des Tests
    await expect(page.getByTestId("feedback")).toHaveCount(0);
    if (i < 21) await page.getByTestId("probe-weiter").click();
  }
  await expect(page.getByTestId("probe-offen")).toHaveCount(0);
  await page.getByTestId("probe-abgeben").click();
  await expect(page.getByTestId("probe-punkte")).toContainText("18 von 22");
  await expect(page.getByTestId("probe-thema-laender")).toContainText("2 von 6");
  await expect(page.getByTestId("probe-thema-nachbarn")).toContainText("3 von 3");
  await expect(page.getByTestId("probe-ueben-nachbarn")).toHaveCount(0);
  await expect(page.getByTestId("probe-falsch")).toContainText("quatsch");
  // Üben-Knopf führt direkt zum Schreib-Training der Hauptstädte
  await page.getByTestId("probe-ueben-laender").click();
  await expect(page.getByTestId("wochendiktat")).toContainText("Hauptstädte schreiben");
});

// ---------- v0.97: Code-Knacker ----------
test("v0.97: Kopf und Rand – links und rechts ist Platz, der Titel liegt nicht unter den Knöpfen", async ({ page }) => {
  await tresorAnlegen(page);
  const main = await page.locator("main").boundingBox();
  expect(main.x).toBeGreaterThanOrEqual(12);
  const titel = await page.locator("h1").evaluate((h) => { const r = document.createRange(); r.selectNodeContents(h); return r.getBoundingClientRect().right; });
  expect(titel).toBeLessThanOrEqual((await page.getByTestId("thema-schalter").boundingBox()).x);
});

// ---------- v0.96.1: Tempo ----------
test("v0.96.1: Tempo – Nichtstun speichert nicht ständig, die Lernzeit geht trotzdem nicht verloren", async ({ page }) => {
  let puts = 0;
  await page.route("**/api/meta", (r) => r.fulfill({ json: { rev: puts, aktualisiert: "2026-12-30T10:00:00Z" } }));
  await page.route("**/api/vault", (r) => { if (r.request().method() === "PUT") puts += 1; return r.fulfill({ json: { rev: puts } }); });
  await tresorAnlegen(page);
  await expect.poll(() => puts, { timeout: 8000 }).toBeGreaterThan(0); // Erstsicherung ist durch
  await page.waitForTimeout(500);
  const vorher = puts;
  await page.waitForTimeout(11000); // zwei Takte der Lernzeit-Uhr
  expect(puts).toBe(vorher);
  // Beim Verlassen der App wird die gesammelte Zeit gesichert
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => puts, { timeout: 8000 }).toBeGreaterThan(vorher);
});

test("v0.96.1: Tempo – im Wochenplan lässt sich die Seite auch auf einem Baustein scrollen", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-plan").click();
  await page.getByTestId("kind-termin").click();
  await page.getByTestId("baustein-hausaufgaben").click();
  await page.locator('[data-test^="slot-5-"]').first().click();
  const block = page.getByTestId("plan-block").first();
  await expect(block).toBeVisible();
  for (const l of [block, page.locator('[data-test^="baustein-"]').first()]) {
    if (await l.count()) expect(await l.evaluate((n) => getComputedStyle(n).touchAction)).not.toBe("none");
  }
});

// ---------- v0.96: Aufgabenwörter ----------
async function aufgabenwoerterOeffnen(page) {
  await tresorAnlegen(page);
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("gruppe-aufgaben").click(); // Ein-Feld-Gruppe startet direkt
  await expect(page.getByTestId("aufgabenwoerter")).toBeVisible();
}
const AW_FALSCH = (test) => `[data-test="${test}"]:not([data-richtig]):not([disabled])`;

async function awWaehlen(page, nr) { // „Selbst aussuchen“: ein Auftrag ohne den empfohlenen Weg
  await page.getByTestId("aw-waehlen").click();
  await page.getByTestId(`aw-modus-${nr}`).click();
}

test("v0.97: Code-Knacker – EIN Startknopf führt: Pizza-Trick zum Mitmachen, Münze, dann der nächste Auftrag", async ({ page }) => {
  await aufgabenwoerterOeffnen(page);
  // Ein klarer Weg: genau ein großer Knopf, die Auswahl ist eingeklappt
  await expect(page.getByTestId("aw-start")).toBeInViewport();
  await expect(page.getByTestId("aw-start")).toContainText("Los geht’s");
  await expect(page.locator('[data-test^="aw-modus-"]')).toHaveCount(0);
  await expect(page.getByTestId("aw-sterne")).toContainText("0 von 15");
  await page.getByTestId("aw-start").click();
  for (let i = 0; i < 5; i++) {
    await expect(page.getByTestId("aw-schloss")).toHaveCount(5);
    await expect(page.locator('[data-test="aw-schloss"][data-offen="1"]')).toHaveCount(i);
    await expect(page.getByTestId("aw-weiter")).toHaveCount(0);
    await page.getByTestId("aw-codewort").click();
    await expect(page.getByTestId("aw-trick")).toContainText("So antwortest du");
    await expect(page.locator('[data-test="aw-schloss"][data-offen="1"]')).toHaveCount(i + 1);
    await page.getByTestId("aw-weiter").click();
  }
  await expect(page.getByTestId("aw-ergebnis")).toContainText("+1 Münze");
  await page.getByTestId("aw-nochmal").click(); // führt direkt in den nächsten Auftrag
  await expect(page.getByTestId("aw-wort").first()).toBeVisible();
  await page.getByTestId("aw-abbrechen").click();
  // Ein Code lässt sich jederzeit nachschlagen
  await page.getByTestId("aw-stand-vergleiche").click();
  await expect(page.getByTestId("aw-code-info")).toContainText("Beide sind aus Teig");
});

test("v0.96: Aufgabenwörter – Finde das Wort: antippen, Bedeutung wählen, zweiter Versuch, Fortschritt überlebt Neustart", async ({ page }) => {
  await aufgabenwoerterOeffnen(page);
  await awWaehlen(page, 1);
  for (let i = 0; i < 5; i++) {
    await expect(page.getByTestId("aw-zaehler")).toContainText(`Schloss ${i + 1} von 5`);
    if (i === 0) { // zwei Fehlgriffe: Hinweis, dann zeigt die App das Wort
      await page.locator('[data-test="aw-wort"]:not([data-ziel])').first().click();
      await expect(page.getByTestId("aw-feedback")).toContainText("was du tun sollst");
      await page.locator('[data-test="aw-wort"]:not([data-ziel])').first().click();
      await expect(page.getByTestId("aw-gezeigt")).toBeVisible();
    } else await page.locator('[data-test="aw-wort"][data-ziel="1"]').click();
    await expect(page.getByTestId("aw-will")).toHaveCount(3);
    if (i === 1) {
      await page.locator(AW_FALSCH("aw-will")).first().click();
      await expect(page.getByTestId("aw-feedback")).toContainText("Probier es noch einmal");
      await expect(page.getByTestId("aw-weiter")).toHaveCount(0);
    }
    await page.locator('[data-test="aw-will"][data-richtig="1"]').click();
    await expect(page.getByTestId("aw-feedback")).toContainText("So kannst du anfangen");
    await expect(page.getByTestId("aw-will")).toHaveCount(1); // gelöst: nur die passende bleibt, „Weiter“ rückt ins Bild
    await page.getByTestId("aw-weiter").click();
  }
  await expect(page.getByTestId("aw-ergebnis")).toContainText("3 von 5");
  await expect(page.getByTestId("aw-wieder")).toContainText("öfter dran");
  await page.getByTestId("aw-fertig").click(); // „Genug für jetzt“ führt zurück zum Üben
  await expect(page.getByTestId("gruppe-aufgaben")).toBeVisible();

  // Zweiter Auftrag, alles richtig: Es gibt Sterne, und sie überleben den Neustart
  await page.getByTestId("gruppe-aufgaben").click();
  await awWaehlen(page, 1);
  for (let i = 0; i < 5; i++) {
    await page.locator('[data-test="aw-wort"][data-ziel="1"]').click();
    await page.locator('[data-test="aw-will"][data-richtig="1"]').click();
    await page.getByTestId("aw-weiter").click();
  }
  await expect(page.getByTestId("aw-neue-sterne")).toBeVisible();
  await page.getByTestId("aw-fertig").click();
  await page.getByTestId("gruppe-aufgaben").click();
  const sterne = await page.getByTestId("aw-sterne").textContent();
  expect(sterne).not.toContain("0 von 15");
  await page.waitForTimeout(1200); // Speichern abwarten
  await page.reload();
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("tf-gelb").click(); // Kind-Modus: Tagesform einmal am Tag
  await page.getByTestId("gruppe-aufgaben").click();
  await expect(page.getByTestId("aw-sterne")).toHaveText(sterne);
});

test("v0.96: Aufgabenwörter – Welche Antwort passt? Rückmeldung sagt, was die Antwort tut; nach zwei Fehlern kommt die Lösung", async ({ page }) => {
  await aufgabenwoerterOeffnen(page);
  await awWaehlen(page, 2);
  for (let i = 0; i < 5; i++) {
    await expect(page.getByTestId("aw-antwort")).toHaveCount(3);
    await expect(page.locator('[data-test="aw-antwort"][data-richtig="1"]')).toHaveCount(1);
    if (i === 0) {
      await page.locator(AW_FALSCH("aw-antwort")).first().click();
      await expect(page.getByTestId("aw-feedback")).toContainText("Inhaltlich stimmt das. Aber diese Antwort");
      await page.locator(AW_FALSCH("aw-antwort")).first().click();
      await expect(page.getByTestId("aw-feedback")).toContainText("Diese Antwort passt.");
    } else {
      await page.locator('[data-test="aw-antwort"][data-richtig="1"]').click();
      await expect(page.getByTestId("aw-feedback")).toContainText("Geknackt!");
    }
    await page.getByTestId("aw-weiter").click();
  }
  await expect(page.getByTestId("aw-ergebnis")).toContainText("4 von 5");
});

test("v0.96: Aufgabenwörter – Karte und Würfel: ziehen, würfeln, schreiben, selbst prüfen, Beispiel", async ({ page }) => {
  await aufgabenwoerterOeffnen(page);
  await awWaehlen(page, 3); // aw-modus-3
  await page.getByTestId("aw-ziehen").click();
  await expect(page.getByTestId("aw-gezogen")).toBeVisible();
  await page.getByTestId("aw-wuerfeln").click();
  await expect(page.getByTestId("aw-thema")).toContainText("Thema:");
  await page.getByTestId("aw-schreiben").click();
  await page.getByTestId("aw-text").fill("Meine eigene Antwort");
  await page.getByTestId("aw-geantwortet").click();
  await expect(page.getByTestId("aw-text")).toHaveValue("Meine eigene Antwort"); // beim Prüfen noch da
  await expect(page.getByTestId("aw-haken")).toHaveCount(3);
  await page.getByTestId("aw-haken").first().click();
  await expect(page.getByTestId("aw-haken").first()).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("aw-beispiel")).toHaveCount(0); // erst selbst prüfen
  await page.getByTestId("aw-beispiel-zeigen").click();
  await expect(page.getByTestId("aw-beispiel")).toContainText("Deine Antwort darf anders sein");
  await page.getByTestId("aw-naechste").click(); // eine Karte = ein Auftrag
  await expect(page.getByTestId("aw-ergebnis")).toContainText("+1 Münze");
});

// ---------- v0.95: Knobel-Ecke ----------
async function knobelnOeffnen(page) {
  await tresorAnlegen(page);
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-knobeln").click();
  await expect(page.getByTestId("knobel-seite")).toBeVisible();
}

test("v0.95: Knobel-Ecke – Gitter merken (vergleichen, aufsteigen) und Muster drehen", async ({ page }) => {
  await knobelnOeffnen(page);
  await page.getByTestId("knobel-start-gitter").click();
  for (let i = 0; i < 4; i++) {
    const punkte = await page.locator('[data-test="gitter-zelle"][data-punkt="1"]').evaluateAll((n) => n.map((x) => x.dataset.i));
    expect(punkte.length).toBe(3);
    await page.getByTestId("gitter-gemerkt").click();
    await expect(page.getByTestId("knobel-pruefen")).toBeVisible();
    await expect(page.locator('[data-punkt="1"]')).toHaveCount(0); // nichts verrät die Lösung
    // Aufgabe 1: ein Punkt fehlt → Vergleich zeigt ihn, zählt als Fehler
    for (const p of i === 0 ? punkte.slice(1) : punkte) await page.locator(`[data-test="gitter-zelle"][data-i="${p}"]`).click();
    await page.getByTestId("knobel-pruefen").click();
    await expect(page.getByTestId("knobel-feedback")).toContainText(i === 0 ? "2 von 3 gefunden" : "Alle 3 Punkte gefunden");
    await page.getByTestId("knobel-weiter").click();
  }
  await expect(page.getByTestId("knobel-ergebnis")).toContainText("3 von 4");
  await expect(page.getByTestId("knobel-aufstieg")).toContainText("Stufe 2");
  await page.getByTestId("knobel-fertig").click();
  await expect(page.getByTestId("knobel-start-gitter")).toContainText("Stufe 2 von 6");
  await expect(page.getByTestId("knobel-stufe-gitter-1")).toBeVisible();

  await page.getByTestId("knobel-start-drehen").click();
  for (let i = 0; i < 5; i++) {
    await expect(page.getByTestId("drehen-frage")).toContainText("Vierteldrehung nach rechts");
    await expect(page.getByTestId("drehen-option")).toHaveCount(4);
    await page.locator(i < 2 ? '[data-test="drehen-option"]:not([data-richtig])' : '[data-test="drehen-option"][data-richtig="1"]').first().click();
    await expect(page.getByTestId("knobel-feedback")).toContainText(i < 2 ? "Noch nicht" : "Richtig gedreht");
    await page.getByTestId("knobel-weiter").click();
  }
  await expect(page.getByTestId("knobel-ergebnis")).toContainText("3 von 5");
  await expect(page.getByTestId("knobel-aufstieg")).toHaveCount(0);
});

test("v0.95: Knobel-Ecke – Logikrätsel zeigt den unpassenden Hinweis, Zahlenreihe und Buchstabensalat mit zweitem Versuch", async ({ page }) => {
  await knobelnOeffnen(page);
  await page.getByTestId("knobel-start-logik").click();
  for (let i = 0; i < 2; i++) {
    const r = LOGIK_RAETSEL[i], m = r.merkmale[0], z = logikLoesungen(r)[0][m.key];
    await expect(page.getByTestId("knobel-spiel")).toContainText(r.titel);
    if (i === 0) {
      // zuerst falsch: reihum verschoben
      for (const [k, t] of r.tiere.entries()) await page.getByTestId(`logik-${m.key}-${t}-${z[r.tiere[(k + 1) % 3]]}`).click();
      await page.getByTestId("knobel-pruefen").click();
      await expect(page.getByTestId("knobel-feedback")).toContainText("passt noch nicht");
    }
    for (const t of r.tiere) {
      const knopf = page.getByTestId(`logik-${m.key}-${t}-${z[t]}`);
      if (await knopf.getAttribute("aria-pressed") !== "true") await knopf.click();
    }
    await page.getByTestId("knobel-pruefen").click();
    await expect(page.getByTestId("knobel-feedback")).toContainText("Gelöst");
    await page.getByTestId("knobel-weiter").click();
  }
  await expect(page.getByTestId("knobel-ergebnis")).toContainText("1 von 2");
  await page.getByTestId("knobel-fertig").click();

  await page.getByTestId("knobel-start-reihen").click();
  const z = (await page.locator('[data-test="reihen-zahlen"] span').allTextContents()).slice(0, 5).map(Number);
  await page.getByTestId("reihen-eingabe").fill("9999");
  await page.getByTestId("knobel-pruefen").click();
  await expect(page.getByTestId("knobel-feedback")).toContainText("Noch nicht");
  await page.getByTestId("reihen-eingabe").fill(String(z[4] + z[1] - z[0]));
  await page.getByTestId("knobel-pruefen").click();
  await expect(page.getByTestId("knobel-feedback")).toContainText("Regel gefunden");
  await page.getByTestId("knobel-abbrechen").click();

  await page.getByTestId("knobel-start-salat").click();
  const satz = (await page.getByTestId("salat-satz").innerText()).replace("_____", "___");
  const { woche, extra } = salatWoerter(1);
  const wort = [...woche, ...extra].find((w) => w.satz === satz).wort;
  for (const b of [...wort].slice(1)) await page.locator(`[data-test="salat-buchstabe"][data-b="${b}"]:not([disabled])`).first().click();
  await page.getByTestId("knobel-pruefen").click();
  await expect(page.getByTestId("salat-loesung")).toHaveText(wort);
});

test("Zahlenblöcke: Stellenwert-Aufgaben zeigen das Dienes-Material als Grafik", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-mathe").click();
  await page.getByTestId("bereich-mzahlen").click();
  // Klasse 4 startet auf Stufe 2 (schwere Liste): Aufgaben 3-5 sind Blöcke-Aufgaben
  const bloeckeSvgs = [null, null, 20, 7, 13, null, null, null, null, null]; // 632 / 1240 / 2056
  for (let i = 0; i < 10; i++) {
    if (bloeckeSvgs[i] !== null) {
      await expect(page.getByTestId("zahlen-bloecke")).toBeVisible();
      await expect(page.locator('[data-test="zahlen-bloecke"] svg')).toHaveCount(bloeckeSvgs[i]);
    } else {
      await expect(page.getByTestId("zahlen-bloecke")).toHaveCount(0);
    }
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toBeVisible();
});

test("Einstufungstest: adaptiv testen, Stufen einstellen, Trainingsplan führt zur Übung", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("einstufung-start").click();
  await page.getByTestId("einstufung-los").click();

  const richtig = async () => {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  };
  const falsch = async () => {
    await page.locator('[data-test="antwort-opt"]:not([data-richtig])').first().click();
    await page.getByTestId("weiter-knopf").click();
  };

  // Bereich 1 (Grundwortschatz): 2 leichte richtig → 2 schwere erscheinen; davon 1 falsch → Stufe 2
  await expect(page.getByTestId("einstufung-frage")).toContainText("leicht");
  await richtig(); await richtig();
  await expect(page.getByTestId("einstufung-frage")).toContainText("schwer");
  await richtig(); await falsch();
  // Bereich 2 (das/dass): 1 Fehler bei den leichten → Stufe 1, keine schweren
  await expect(page.getByTestId("einstufung-frage")).toContainText("Bereich 2 von 6");
  await falsch(); await richtig();
  // Bereiche 3–6: alles richtig → höchste Stufe
  for (let i = 0; i < 30; i++) {
    if (await page.getByTestId("einstufung-ergebnis").count()) break;
    await richtig();
  }
  await expect(page.getByTestId("einstufung-zeile")).toHaveCount(6);
  await expect(page.getByTestId("einstufung-ergebnis")).toContainText("das oder dass?");
  await expect(page.getByTestId("einstufung-ergebnis")).toContainText("Stufe 1 – hier zuerst üben");
  await expect(page.getByTestId("einstufung-ergebnis")).toContainText("Stufe 3 – Profi");

  // Übernehmen: Trainingsplan auf der Startseite, schwächstes Feld zuerst (dd vor gws)
  await page.getByTestId("einstufung-uebernehmen").click();
  await expect(page.getByTestId("trainingsplan")).toBeVisible();
  await expect(page.getByTestId("plan-feld")).toHaveCount(2);
  await expect(page.getByTestId("plan-feld").first()).toHaveAttribute("data-key", "dd");

  // Direkt-Knopf startet sofort die richtige Übung (Stufe 1 nach Einstufung)
  await page.getByTestId("plan-feld").first().click();
  await expect(page.getByTestId("frage-karte")).toContainText("das oder dass?");
  await expect(page.getByTestId("frage-karte")).toContainText("Stufe 1");
  await page.getByTestId("abbrechen").click();
  await expect(page.getByTestId("trainingsplan")).toBeVisible(); // 🧭 zurück zur Herkunft (Start), nicht in der Bereichs-Wahl
  await page.getByTestId("nav-ueben").click();
  // 🎯-Abzeichen: an der Gruppe UND am Bereich, Mathe nach Einstufung auf Stufe 3
  await expect(page.getByTestId("gruppe-schreiben")).toContainText("empfohlen");
  await page.getByTestId("gruppe-schreiben").click();
  await expect(page.getByTestId("bereich-dd")).toContainText("empfohlen");
  await page.getByTestId("ueben-fach-mathe").click();
  await expect(page.getByTestId("bereich-mzahlen")).toContainText("Stufe 3");
});

test("KI-Erklärer: Eltern geben frei, Leo erklärt in getakteten Blasen mit Mach-Aufgabe", async ({ page }) => {
  // Der echte Worker läuft im Preview nicht – /api/ki/* wird gemockt.
  await page.route("**/api/ki/status", (route) => route.fulfill({ json: {
    verfuegbar: true, grund: null, monat: "2026-10", deckelCent: 500, maxDeckelCent: 1000,
    verbrauchtCent: 87, posten: [{ zweck: "erklaeren", cent: 0.03 }],
  } }));
  await page.route("**/api/ki/deckel", (route) => route.fulfill({ json: { deckelCent: 300 } }));
  await page.route("**/api/ki/erklaeren", (route) => route.fulfill({ json: {
    blasen: [
      "⚽ Fußball: Du gibst WEM? den Ball.",
      "Erst „wem?“ fragen, dann die Antwort suchen.",
      "Prüf dich: Passt deine Antwort auf „wem?“?",
    ],
    mach: "Frag LAUT: Wem gibt er den Ball?",
    kostenCent: 0.03, verbrauchtCent: 87.03, deckelCent: 500,
  } }));

  await tresorAnlegen(page);
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-leo").click();
  await expect(page.getByTestId("eltern-ki")).toBeVisible();
  await expect(page.getByTestId("ki-verbrauch")).toContainText("0,87 € von 5,00 €");
  await page.getByTestId("ki-erklaeren-1").click(); // 🦁 freigeben
  await page.getByTestId("ki-modell-opus").click(); // Modell-Wahl vorhanden
  await page.getByTestId("ki-deckel-300").click();

  // 🧪 Verbindungstest: nutzt den Erklär-Endpunkt und meldet Erfolg im Klartext
  await page.getByTestId("ki-test").click();
  await expect(page.getByTestId("ki-test-ergebnis")).toContainText("Leo hat geantwortet");

  // Üben: falsche Antwort → Erklär-Knopf → Blase 1 → selbst weitertippen → Blase 2 + Mach-Aufgabe
  await page.getByTestId("nav-ueben").click();
  await deutschBereich(page, "dd");
  await page.locator('[data-test="antwort-opt"]:not([data-richtig])').first().click();
  await page.getByTestId("ki-erklaer-knopf").click();
  await expect(page.getByTestId("ki-blase")).toHaveCount(1);
  await expect(page.getByTestId("ki-blase").first()).toContainText("WEM");
  await expect(page.getByTestId("ki-zaehler")).toContainText("1 von 3"); // Δ1: sichtbarer Fortschritt
  await page.getByTestId("ki-weiter").click();
  await expect(page.getByTestId("ki-blase")).toHaveCount(2);
  await page.getByTestId("ki-weiter").click(); // 3. Blase: der Selbst-Check
  await expect(page.getByTestId("ki-blase")).toHaveCount(3);
  await expect(page.getByTestId("ki-zaehler")).toContainText("3 von 3");
  await expect(page.getByTestId("ki-blase").nth(2)).toContainText("Prüf dich");
  await expect(page.getByTestId("ki-mach")).toContainText("LAUT");

  // Richtige Antwort: kein Erklär-Knopf
  await page.getByTestId("weiter-knopf").click();
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("ki-erklaer-knopf")).toHaveCount(0);
});

test("Schreib-Training: Satz des Tages, Foto → Leos Schrift-Blick, Schrift-Reise + Münze", async ({ page }) => {
  await page.route("**/api/ki/status", (route) => route.fulfill({ json: {
    verfuegbar: true, grund: null, monat: "2026-10", deckelCent: 500, maxDeckelCent: 1000,
    verbrauchtCent: 0, posten: [],
  } }));
  await page.route("**/api/ki/schrift", (route) => route.fulfill({ json: {
    sterne: ["Dein L steht kerzengerade – stark! ⭐", "Alle Wörter sitzen auf der Linie."],
    uebe: { buchstabe: "e", blase: "Das e ist manchmal zu eng." },
    mach: "Schreib das e RIESIG in die Luft!",
    kostenCent: 0.5, verbrauchtCent: 0.5, deckelCent: 500,
  } }));

  await tresorAnlegen(page);
  // Ohne Freigabe: Aufgabe sichtbar, Foto-Teil nur als Hinweis
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-schrift").click();
  await expect(page.getByTestId("schrift-satz")).toContainText("„");
  await expect(page.getByTestId("schrift-freigabe-hinweis")).toBeVisible();
  await expect(page.getByTestId("schrift-foto")).toHaveCount(0);

  // Eltern geben den Schrift-Blick frei
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-leo").click();
  await page.getByTestId("ki-schrift-1").click();
  await page.getByTestId("nav-start").click();
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-schrift").click();

  // Foto hochladen (Mini-PNG) → Sterne selbst getaktet → Übe-Buchstabe + Mach-Aufgabe
  const PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAFklEQVR4nGP8z8Dwn4EIwESMolGFlCsEAGcTAxEDrri8AAAAAElFTkSuQmCC",
    "base64",
  );
  await page.getByTestId("schrift-foto").setInputFiles({ name: "blatt.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByTestId("schrift-stern")).toHaveCount(1);
  await page.getByTestId("schrift-weiter").click();
  await expect(page.getByTestId("schrift-stern")).toHaveCount(2);
  await expect(page.getByTestId("schrift-uebe")).toContainText("„e“");
  await expect(page.getByTestId("schrift-mach")).toContainText("RIESIG");

  // In die Schrift-Reise legen → Galerie-Eintrag + Münze; zweites Foto heute ohne neue Münze
  await page.getByTestId("schrift-speichern").click();
  await expect(page.getByTestId("reise-blatt")).toHaveCount(1);
  await expect(page.getByTestId("schrift-heute-fertig")).toBeVisible();

  // 👁️ Blatt antippen → Groß-Ansicht mit Bild öffnet und schließt wieder
  await page.getByTestId("reise-blatt").click();
  await expect(page.getByTestId("blatt-anzeige")).toBeVisible();
  await expect(page.getByTestId("blatt-anzeige").locator("img")).toBeVisible();
  await page.getByTestId("blatt-zu").click();
  await expect(page.getByTestId("blatt-anzeige")).toHaveCount(0);

  await page.getByTestId("schrift-zurueck").click();
  await expect(page.getByTestId("tages-stand")).toContainText("1 Münze");
});

test("Aufsatz-Check: Textart wählen, Foto → 2 Sterne + markierte Stelle + Mach-Aufgabe + Münze", async ({ page }) => {
  await page.route("**/api/ki/status", (route) => route.fulfill({ json: {
    verfuegbar: true, grund: null, monat: "2026-10", deckelCent: 500, maxDeckelCent: 1000,
    verbrauchtCent: 0, posten: [],
  } }));
  await page.route("**/api/ki/aufsatz", (route) => route.fulfill({ json: {
    sterne: ["Deine Reihenfolge stimmt – Schritt für Schritt! ⭐", "„Zuerst“ und „danach“ nutzt du super."],
    tipp: { stelle: "dann kommt das Wasser", blase: "Hier fehlt, WIE VIEL Wasser – sag es genau." },
    mach: "Lies die Stelle LAUT und ruf die Menge dazu!",
    kostenCent: 0.5, verbrauchtCent: 0.5, deckelCent: 500,
  } }));

  await tresorAnlegen(page);
  // Ohne Freigabe nur der Hinweis
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-aufsatz").click();
  await expect(page.getByTestId("aufsatz-freigabe-hinweis")).toBeVisible();
  await expect(page.getByTestId("aufsatz-foto")).toHaveCount(0);

  // Eltern geben frei
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-leo").click();
  await page.getByTestId("ki-aufsatz-1").click();
  await page.getByTestId("nav-start").click();
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-aufsatz").click();

  // Textart wählen + Foto hochladen
  await page.getByTestId("aufsatz-art-vorgang").click();
  const PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAFklEQVR4nGP8z8Dwn4EIwESMolGFlCsEAGcTAxEDrri8AAAAAElFTkSuQmCC",
    "base64",
  );
  await page.getByTestId("aufsatz-foto").setInputFiles({ name: "aufsatz.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByTestId("aufsatz-stern")).toHaveCount(1);
  await page.getByTestId("aufsatz-weiter").click();
  await expect(page.getByTestId("aufsatz-stern")).toHaveCount(2);
  await expect(page.getByTestId("aufsatz-tipp")).toContainText("dann kommt das Wasser");
  await expect(page.getByTestId("aufsatz-mach")).toContainText("LAUT");

  // Fertig → Münze, nur 1× am Tag
  await page.getByTestId("aufsatz-fertig").click();
  await expect(page.getByTestId("aufsatz-heute-fertig")).toBeVisible();
  await page.getByTestId("aufsatz-zurueck").click();
  await expect(page.getByTestId("tages-stand")).toContainText("1 Münze");
});

test("Wochenbericht + persönliche Übungssätze: Eltern geben frei, prüfen und spielen ein", async ({ page }) => {
  await page.route("**/api/ki/status", (route) => route.fulfill({ json: {
    verfuegbar: true, grund: null, monat: "2026-10", deckelCent: 500, maxDeckelCent: 1000,
    verbrauchtCent: 0, posten: [],
  } }));
  await page.route("**/api/ki/bericht", (route) => route.fulfill({ json: {
    zuerst: "Übt 2-mal Rechengeschichten – samstags klappt es am besten.",
    gut: ["4 von 5 Tagen das Tagesziel geschafft!", "Die 4 Fälle sind auf Stufe 2 geklettert."],
    beobachtung: "An roten Tagen liefen kurze Missionen besser.",
    tipps: ["Nach 2 Missionen eine Bewegungspause einbauen."],
    kostenCent: 0.5, verbrauchtCent: 0.5, deckelCent: 500,
  } }));
  await page.route("**/api/ki/saetze", (route) => route.fulfill({ json: {
    saetze: ["Mein Schlagzeug wummert durch das Haus.", "Die Pfadfinder bauen ein hohes Zelt.", "Beim Angeln bleibe ich ganz ruhig."],
    kostenCent: 0.3, verbrauchtCent: 0.8, deckelCent: 500,
  } }));

  await tresorAnlegen(page);
  await page.getByTestId("nav-eltern").click();
  // Ohne Freigabe nur Hinweise (Bericht unter 📈 Lernstand, Sätze unter 🎯 Regeln)
  await expect(page.getByTestId("bericht-hinweis")).toBeVisible();
  await page.getByTestId("eb-tab-regeln").click();
  await expect(page.getByTestId("saetze-hinweis")).toBeVisible();
  await page.getByTestId("eb-tab-leo").click();
  await page.getByTestId("ki-bericht-1").click();
  await page.getByTestId("ki-saetze-1").click();

  // 📊 Wochenbericht erstellen
  await page.getByTestId("eb-tab-stand").click();
  await page.getByTestId("bericht-knopf").click();
  // Δ5: Aktion zuerst – die eine Empfehlung der Woche steht ganz oben
  await expect(page.getByTestId("bericht-zuerst")).toContainText("Übt 2-mal Rechengeschichten");
  await expect(page.getByTestId("bericht-ansicht")).toContainText("Tagesziel geschafft");
  await expect(page.getByTestId("bericht-ansicht")).toContainText("Bewegungspause");

  // 🔤 Sätze holen, einen abwählen, einspielen
  await page.getByTestId("eb-tab-regeln").click();
  await page.getByTestId("saetze-woerter").fill("Schlagzeug, Pfadfinder, Angeln");
  await page.getByTestId("saetze-holen").click();
  await expect(page.getByTestId("satz-vorschlag")).toHaveCount(3);
  await page.getByTestId("satz-vorschlag").nth(2).locator("input").uncheck();
  await page.getByTestId("saetze-einspielen").click();
  await expect(page.getByTestId("eigene-saetze")).toContainText("Aktiv im Schreib-Training (2)");

  // Das Schreib-Training nutzt jetzt einen eigenen Satz
  await page.getByTestId("nav-start").click();
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-schrift").click();
  await expect(page.getByTestId("schrift-eigene")).toBeVisible();
  await expect(page.getByTestId("schrift-satz")).toContainText(/Schlagzeug|Pfadfinder/);

  // Entfernen bringt die Welt-Sätze zurück
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-regeln").click();
  await page.getByTestId("saetze-leeren").click();
  await expect(page.getByTestId("eigene-saetze")).toHaveCount(0);
});

test("Wochenplan: Termin, Bausteine per Antippen, 🦁-Wächter-Ampel, Plan überlebt Neustart", async ({ page }) => {
  await page.clock.setFixedTime(SCHULTAG);
  await tresorAnlegen(page);

  // Eltern tragen eine Klassenarbeit am Freitag dieser Woche ein
  const isoLokal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const freitag = new Date(SCHULTAG);
  freitag.setDate(freitag.getDate() - ((freitag.getDay() + 6) % 7) + 4);
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-plan").click();
  await page.getByTestId("termin-tag").fill(isoLokal(freitag));
  await page.selectOption('[data-test="termin-art"]', "ka");
  await page.getByTestId("termin-fach").fill("Mathe");
  await page.getByTestId("termin-plus").click();
  await expect(page.getByTestId("termin-zeile")).toContainText("Klassenarbeit · Mathe");

  // Kind plant: Termin sichtbar, feste Termine (mit Dauer) im Raster, Wächter empfiehlt Verteilen
  await page.getByTestId("nav-start").click();
  await page.getByTestId("nav-plan").click();
  await expect(page.getByTestId("plan-kw")).toContainText("KW");
  await expect(page.getByTestId("termin-chip")).toContainText("Klassenarbeit Mathe");
  await expect(page.getByTestId("fest-0-780")).toContainText("Mittag & Spielzeit");
  await expect(page.getByTestId("fest-6-780")).toContainText("Mittag & Spielzeit"); // auch am Wochenende
  // Kategorien erscheinen erst nach „📝 Termin eintragen“ – vorher ist die Leiste aufgeräumt
  await expect(page.getByTestId("plan-palette")).toHaveCount(0);
  await page.getByTestId("kind-termin").click();
  await expect(page.getByTestId("baustein-arzt")).toContainText("Arzttermin");
  await expect(page.getByTestId("plan-legende")).toContainText("blockiert");
  await expect(page.getByTestId("fest-1-960")).toContainText("Schlagzeug-Stunde");
  await expect(page.getByTestId("fest-1-990")).toHaveCount(0); // Schlagzeug nur 30 Min
  await expect(page.getByTestId("fest-0-990")).toContainText("↳"); // Töpfern läuft 60 Min
  await expect(page.getByTestId("baustein-hausaufgaben")).toContainText("Hausaufgaben");
  await page.getByTestId("kat-zu").click(); // Auswahl wieder schließen
  await expect(page.getByTestId("fest-3-1110")).toContainText("Jugendfeuerwehr");
  // 🏫 Schul-Zeilen und Morgen-Auffrischung gibt es nur außerhalb der Ferien –
  // läuft der Test in einer Ferienwoche (z. B. Herbstferien), zeigt der Plan
  // stattdessen das Ferien-Banner und dieser Abschnitt ruht.
  const ferienWoche = /ferien|schulfrei/i.test(await page.getByTestId("tag-0").textContent());
  if (!ferienWoche) {
    await expect(page.getByTestId("tag-0")).toContainText("Schule 7:50");
    await expect(page.getByTestId("tag-4")).toContainText("7:50–13:00");
    // 🏫 Vormittag aufklappen: Stundenplan je Tag, AGs als freiwillig
    await page.getByTestId("schule-zeigen").click();
    await expect(page.getByTestId("schule-3")).toContainText("Werken");
    await expect(page.getByTestId("schule-0")).toContainText("7:50–8:35"); // Zeitfenster des Rasters
    await expect(page.getByTestId("schule-0")).toContainText("9:20–9:35 Pause");
    await expect(page.getByTestId("schule-0")).toContainText("Kunst"); // Mo, 6. Stunde
    await expect(page.getByTestId("schule-1")).toContainText("freiwillig"); // Garten-AG
    await page.getByTestId("schule-zeigen").click();
    await expect(page.getByTestId("schule-3")).toHaveCount(0);
    await expect(page.getByTestId("plan-hinweise")).toContainText("Klassenarbeit");
    await expect(page.getByTestId("auffrischung-4")).toContainText("Vor der Schule"); // 🌅 Morgen-Auffrischung am Testtag
    await expect(page.getByTestId("auffrischung-4")).toContainText("Mathe kurz auffrischen");
  }

  // Antippen: Baustein → freies 30-Minuten-Fenster. Samstag ab 9 Uhr; 3 Lernboxen überladen (Limit 2 bei 20 Min)
  const bausteinZu = async (typ, tag, slot) => {
    await page.getByTestId("kind-termin").click(); // Kategorien-Auswahl öffnen
    await page.getByTestId(`baustein-${typ}`).click();
    await expect(page.getByTestId("plan-wahl-hinweis")).toBeVisible();
    await page.getByTestId(`slot-${tag}-${slot}`).click();
  };
  await bausteinZu("mathe", 5, 660);
  await bausteinZu("mathe", 5, 690);
  await expect(page.getByTestId("plan-block")).toHaveCount(2);
  await bausteinZu("mathe", 5, 720);
  await expect(page.getByTestId("ampel-5")).toHaveText("🔴");
  await expect(page.getByTestId("tag-hinweis-5")).toContainText("Schieb");

  // Eine Box weg → gelb; Familienregel: erst 📚 Hausaufgaben + 🥁 Schlagzeug, dann Üben → grün
  await page.getByTestId("block-weg").first().click();
  await expect(page.getByTestId("ampel-5")).toHaveText("🟡");
  await bausteinZu("sport", 5, 540);
  await expect(page.getByTestId("block-editor")).toContainText("Sport"); // fragt: welcher Sport?
  await page.getByTestId("notiz-feld").fill("BJJ");
  await page.getByTestId("notiz-ok").click();
  await expect(page.getByTestId("tag-5")).toContainText("Sport · BJJ");
  await page.getByTestId("kind-termin").click();
  await expect(page.getByTestId("baustein-angeln")).toContainText("Angeln"); // 🎣 neu in der Palette
  await expect(page.getByTestId("baustein-schlagzeug")).toContainText("10 Min"); // Schlagzeug = 10-Minuten-Einheit
  await page.getByTestId("kat-zu").click();
  if (!ferienWoche) {
    // In Ferienwochen entfällt die Hausaufgaben-Pflicht – dann ist der Tag sofort 🟢.
    await expect(page.getByTestId("ampel-5")).toHaveText("🟡"); // Sport reicht nicht – Reihenfolge fehlt
    await expect(page.getByTestId("tag-hinweis-5")).toContainText("Hausaufgaben");
  }
  await bausteinZu("hausaufgaben", 5, 570);
  await bausteinZu("schlagzeug", 5, 600);
  await expect(page.getByTestId("ampel-5")).toHaveText("🟢");

  // Übungstage Di + Mi (freie Fenster neben den festen Terminen) → Wächter zufrieden
  await bausteinZu("mathe", 1, 900);
  await bausteinZu("deutsch", 2, 840);
  await expect(page.getByTestId("plan-hinweise")).toHaveCount(0);
  await expect(page.getByTestId("plan-ok")).toBeVisible();

  // 📝 Das Kind trägt selbst einen Termin ein (Wörter der Woche, Montag) – und entfernt ihn wieder
  await page.getByTestId("kind-termin").click();
  await page.getByTestId("kat-termin").click();
  await page.getByTestId("kt-art-wdw").click();
  await page.getByTestId("kt-tag-0").click();
  await page.getByTestId("kt-fach").fill("Herbstwörter");
  await page.getByTestId("kt-ok").click();
  await expect(page.getByTestId("tag-0")).toContainText("Wörter der Woche Herbstwörter");
  await page.getByTestId("tag-0").getByTestId("termin-chip").click();
  await expect(page.getByTestId("termin-dialog")).toContainText("Herbstwörter");
  await page.getByTestId("termin-entfernen").click();
  await expect(page.getByTestId("tag-0").getByTestId("termin-chip")).toHaveCount(0);

  // 🔁 Serientermin: 4 Wochen „Wörter der Woche" montags – gilt auch nächste Woche, Serie komplett löschbar.
  // WDW gibt es nur an Schultagen: Läuft der Test in Ferien, blättert er erst zur nächsten Schulwoche.
  let blaettern = 0;
  while (blaettern < 8 && /ferien|schulfrei/i.test(await page.getByTestId("tag-0").textContent())) {
    await page.getByTestId("woche-naechste").click();
    blaettern++;
  }
  if (blaettern < 8) {
    await page.getByTestId("kind-termin").click();
    await page.getByTestId("kat-termin").click();
    await page.getByTestId("kt-art-wdw").click();
    await page.getByTestId("kt-tag-0").click();
    await page.getByTestId("kt-serie-4").click();
    await page.getByTestId("kt-ok").click();
    await expect(page.getByTestId("tag-0").getByTestId("termin-chip")).toHaveCount(1);
    await page.getByTestId("woche-naechste").click();
    await expect(page.getByTestId("tag-0").getByTestId("termin-chip")).toHaveCount(1); // Serie läuft weiter
    await page.getByTestId("tag-0").getByTestId("termin-chip").click();
    await expect(page.getByTestId("termin-dialog")).toContainText("Serie");
    await page.getByTestId("serie-entfernen").click();
    await expect(page.getByTestId("tag-0").getByTestId("termin-chip")).toHaveCount(0);
    await page.getByTestId("woche-zurueck").click();
    await expect(page.getByTestId("tag-0").getByTestId("termin-chip")).toHaveCount(0); // ganze Serie weg
  }
  await page.getByTestId("woche-diese").click();

  // ❌ Ausfall: fester Termin antippen → fällt diese Woche aus → Fenster wird frei → ↩️ holt ihn zurück
  await page.getByTestId("fest-1-1020").click();
  await expect(page.getByTestId("fest-dialog")).toContainText("Turnen");
  await page.getByTestId("fest-ausfall").click();
  await expect(page.getByTestId("fest-1-1020")).toHaveCount(0);
  await expect(page.getByTestId("slot-1-1020")).toContainText("frei"); // Fenster ist einfach frei …
  await expect(page.getByTestId("ausfall-liste")).toContainText("Turnen"); // … der Ausfall steht unterm Board
  // das freie Fenster lässt sich sofort neu verplanen
  await page.getByTestId("kind-termin").click();
  await page.getByTestId("baustein-freunde").click();
  await page.getByTestId("slot-1-1050").click();
  await page.getByTestId("notiz-feld").fill("Oma");
  await page.getByTestId("notiz-ok").click();
  await expect(page.getByTestId("slot-1-1050")).toContainText("Freunde · Oma");
  // 📍 Verschieben: Baustein antippen → freies Fenster antippen
  await page.getByTestId("slot-1-1050").click();
  await page.getByTestId("block-verschieben").click();
  await expect(page.getByTestId("verschieb-hinweis")).toBeVisible();
  await page.getByTestId("slot-1-1020").click();
  await expect(page.getByTestId("slot-1-1020")).toContainText("Freunde · Oma");
  // Zurückholen (aus der Liste) bringt das Turnen zurück und räumt NUR sein Fenster
  await page.getByTestId("ausfall-zurueck").click();
  await expect(page.getByTestId("fest-1-1020")).toContainText("Turnen");
  await expect(page.getByTestId("ausfall-liste")).toHaveCount(0);
  await expect(page.getByTestId("plan-block")).toHaveCount(7); // die 7 geplanten Bausteine bleiben

  // 🪟 Fenster direkt antippen: Freitext eintragen, korrigieren, per Suche Vordefiniertes wählen
  await page.getByTestId("slot-4-840").click();
  await expect(page.getByTestId("fenster-dialog")).toBeVisible();
  await page.getByTestId("fenster-suche").fill("Schwimmbad mit Papa");
  await page.getByTestId("fenster-frei").click();
  await expect(page.getByTestId("tag-4")).toContainText("Schwimmbad mit Papa");
  await page.getByTestId("slot-4-840").click(); // korrigieren über den Baustein-Editor
  await page.getByTestId("notiz-feld").fill("Schwimmbad");
  await page.getByTestId("notiz-ok").click();
  await expect(page.getByTestId("tag-4")).not.toContainText("mit Papa");
  await expect(page.getByTestId("tag-4")).toContainText("Schwimmbad");
  await page.getByTestId("slot-4-870").click();
  await page.getByTestId("fenster-suche").fill("deu"); // Suche filtert die Vorschläge
  await expect(page.getByTestId("fenster-wahl-mathe")).toHaveCount(0);
  await page.getByTestId("fenster-wahl-deutsch").click();
  await expect(page.getByTestId("tag-4")).toContainText("Deutsch üben");

  // 🔁 Routine: Üben wiederholt sich – Freunde-Zeit wird sonntags neu verabredet.
  // Beim Platzieren fragt die App direkt, MIT WEM – der Name steht dann am Baustein.
  await bausteinZu("freunde", 2, 870);
  await expect(page.getByTestId("block-editor")).toBeVisible();
  await page.getByTestId("notiz-feld").fill("Emil");
  await page.getByTestId("notiz-ok").click();
  await expect(page.getByTestId("tag-2")).toContainText("Freunde · Emil");
  // Baustein antippen → Notiz ändern; „entfernen" im Editor funktioniert auch
  await page.getByTestId("slot-2-870").click();
  await page.getByTestId("notiz-feld").fill("Emil + Ole");
  await page.getByTestId("notiz-ok").click();
  await expect(page.getByTestId("tag-2")).toContainText("Freunde · Emil + Ole");
  await page.getByTestId("routine-speichern").click();
  await page.getByTestId("woche-naechste").click();
  await expect(page.getByTestId("plan-block")).toHaveCount(0);
  await page.getByTestId("routine-uebernehmen").click();
  await expect(page.getByTestId("plan-block")).toHaveCount(9); // alles außer Freunde-Zeit
  await page.getByTestId("woche-diese").click();
  await expect(page.getByTestId("plan-block")).toHaveCount(10);

  // 📋 Als Vorlage: diese Woche in die nächste kopieren – füllt nur freie Fenster
  await page.getByTestId("plan-kopieren").click();
  await expect(page.getByTestId("plan-block")).toHaveCount(10); // 9 Routine + kopierte Freunde-Zeit
  await expect(page.getByTestId("tag-2")).toContainText("Emil + Ole"); // Notiz wandert mit
  await page.getByTestId("woche-diese").click();

  // Plan (beide Wochen) überlebt den Neustart
  await page.waitForTimeout(600);
  await page.reload();
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  await page.getByTestId("nav-plan").click();
  await expect(page.getByTestId("plan-block")).toHaveCount(10);
  await page.getByTestId("woche-naechste").click();
  await expect(page.getByTestId("plan-block")).toHaveCount(10);
  await page.getByTestId("woche-diese").click();

  // 9d: Heute-Baustein einplanen, auf der Startseite abhaken → Tag geschafft + Münze
  const heuteIdx = (new Date().getDay() + 6) % 7;
  const slotFuerHeute = [840, 930, 960, 840, 900, 630, 540][heuteIdx]; // je Wochentag ein sicher freies Fenster
  await bausteinZu("schlagzeug", heuteIdx, slotFuerHeute);
  await page.getByTestId("plan-zurueck").click();
  await expect(page.getByTestId("heute-plan")).toBeVisible();
  await expect(page.getByTestId("heute-fest").first()).toBeVisible(); // Mittag & Spielzeit gibt es jeden Tag
  if (heuteIdx <= 4) await expect(page.getByTestId("heute-schule")).toContainText("Heute in der Schule");
  while (await page.getByTestId("heute-haken").count()) {
    await page.getByTestId("heute-haken").first().click();
  }
  await expect(page.getByTestId("heute-geschafft")).toContainText("Münze");
  await expect(page.getByTestId("tages-stand")).toContainText("1 Münze");
  // ↩︎ Abhaken rückgängig: Haken weg, „geschafft" verschwindet – erneutes Haken gibt KEINE zweite Münze/Mission
  await page.getByTestId("heute-unhaken").first().click();
  await expect(page.getByTestId("heute-geschafft")).toHaveCount(0);
  await page.getByTestId("heute-haken").first().click();
  await expect(page.getByTestId("heute-geschafft")).toBeVisible();
  await expect(page.getByTestId("tages-stand")).toContainText("1 Münze");
  await page.getByTestId("nav-plan").click();
  await expect(page.getByTestId("plan-bilanz")).toBeVisible();

  // ⏱️ Von-bis: lange Wochenend-Aktivität über mehrere Fenster (So 10:00 bis 12:30)
  await page.getByTestId("slot-6-600").click();
  await page.getByTestId("fenster-suche").fill("Bei Michi zu Besuch");
  await page.getByTestId("fenster-frei").click();
  await page.getByTestId("slot-6-600").click(); // Baustein-Editor öffnen
  await page.getByTestId("dauer-750").click();  // bis 12:30
  await page.getByTestId("notiz-abbrechen").click();
  await expect(page.getByTestId("slot-6-600")).toContainText("bis 12:30");
  await expect(page.getByTestId("slot-6-630")).toContainText("↳"); // Folgefenster belegt
  await expect(page.getByTestId("slot-6-720")).toContainText("↳");

  // 🗓️ Monatsblatt: Schuljahres-Überblick mit BW-Ferien; Tipp auf einen Ferientag
  // öffnet dessen Woche – dort ist der Tag ganztags planbar (ab 9 Uhr)
  await page.getByTestId("ansicht-monat").click();
  await expect(page.getByTestId("kalender-monat")).toBeVisible();
  await expect(page.getByTestId("monat-titel")).toContainText("2026");
  await expect(page.getByTestId("kalender-ferien")).toContainText("Sommerferien");
  // zum Oktober 2026 navigieren (robust, egal in welchem Monat der Test läuft)
  for (let i = 0; i < 14 && !(await page.getByTestId("mt-2026-10-27").count()); i++) {
    await page.getByTestId("monat-zurueck").click();
  }
  await page.getByTestId("mt-2026-10-27").click(); // Dienstag in den Herbstferien
  await expect(page.getByTestId("plan-kw")).toContainText("Herbstferien");
  await expect(page.getByTestId("tag-1")).toContainText("Herbstferien");
  await expect(page.getByTestId("slot-1-540")).toBeVisible(); // Ferien: ab 9 Uhr planbar
  await page.getByTestId("woche-diese").click(); // zurück zur aktuellen Woche
  if (!ferienWoche) {
    await expect(page.getByTestId("slot-1-540")).toHaveCount(0); // Schultag: erst ab 13 Uhr
  } else {
    await expect(page.getByTestId("slot-1-540")).toBeVisible(); // aktuelle Woche ist selbst Ferienwoche
  }

  // „Heute" wirkt auch im Monatsblatt: nach Blättern springt Titel + Woche zurück
  await page.getByTestId("ansicht-monat").click();
  await expect(page.getByTestId("woche-naechste")).toHaveCount(0); // Wochen-Pfeile nur in der Wochenansicht
  const titelJetzt = await page.getByTestId("monat-titel").innerText();
  await page.getByTestId("monat-vor").click();
  await page.getByTestId("monat-vor").click();
  await expect(page.getByTestId("monat-titel")).not.toHaveText(titelJetzt);
  await page.getByTestId("woche-diese").click();
  await expect(page.getByTestId("monat-titel")).toHaveText(titelJetzt);
  await page.getByTestId("ansicht-monat").click(); // zurück zur Wochenansicht
  await page.getByTestId("kind-termin").click();
  await expect(page.getByTestId("plan-palette")).toBeVisible();
  await page.getByTestId("kat-zu").click();

  // 🔁 Baustein-Serie: Schlagzeug So 14:00 in die nächsten 4 Wochen – und ab Folgewoche wieder raus
  await page.getByTestId("slot-6-840").click();
  await page.getByTestId("fenster-suche").fill("Schlagzeug");
  await page.getByTestId("fenster-wahl-schlagzeug").click();
  await page.getByTestId("slot-6-840").click(); // Editor öffnen
  await page.getByTestId("block-serie-4").click();
  await page.getByTestId("woche-naechste").click();
  await expect(page.getByTestId("slot-6-840")).toContainText("Schlagzeug"); // Serie liegt in der Folgewoche
  await page.getByTestId("slot-6-840").click();
  await page.getByTestId("block-serie-entfernen").click();
  await expect(page.getByTestId("slot-6-840")).not.toContainText("Schlagzeug");
  await page.getByTestId("woche-diese").click();
  await expect(page.getByTestId("slot-6-840")).toContainText("Schlagzeug"); // Ursprungs-Woche bleibt

  // ✏️ Vorhandene Einträge bearbeiten: Termin umziehen & umbenennen statt löschen + neu
  await page.getByTestId("tag-4").getByTestId("termin-chip").click();
  await page.getByTestId("termin-bearbeiten").click();
  await expect(page.getByTestId("kt-fach")).toHaveValue("Mathe"); // vorbefüllt
  await page.getByTestId("kt-tag-3").click();
  await page.getByTestId("kt-fach").fill("Deutsch");
  await page.getByTestId("kt-ok").click();
  await expect(page.getByTestId("tag-3")).toContainText("Klassenarbeit Deutsch");
  await expect(page.getByTestId("tag-4").getByTestId("termin-chip")).toHaveCount(0);

  // 📅 Kalender-Wahl: Termin in einer ANDEREN Woche (nächster Monat, 15.) eintragen
  await page.getByTestId("kind-termin").click();
  await page.getByTestId("kat-termin").click();
  await page.getByTestId("kt-kalender").click();
  await page.getByTestId("kt-monat-vor").click();
  await page.locator('[data-test^="kt-datum-"][data-test$="-15"]').click();
  await expect(page.getByTestId("kt-datum-gewaehlt")).toContainText("15.");
  await page.getByTestId("kt-fach").fill("Sachkunde Probe");
  await page.getByTestId("kt-ok").click();
  // … sichtbar in der Monatsansicht des Folgemonats und in der Eltern-Liste
  await page.getByTestId("ansicht-monat").click();
  await page.getByTestId("monat-vor").click();
  await expect(page.locator('[data-test^="mt-"][data-test$="-15"]')).toContainText("📝");
  await page.getByTestId("ansicht-monat").click();

  // 🔄 Baustein ändern: aus dem Sonntags-Schlagzeug wird Angeln – Fenster und Zeit bleiben
  await page.getByTestId("slot-6-840").click();
  await page.getByTestId("block-wechsel").click();
  await expect(page.getByTestId("fenster-dialog")).toContainText("ändern in");
  await page.getByTestId("fenster-wahl-angeln").click();
  await expect(page.getByTestId("slot-6-840")).toContainText("Angeln");
  await expect(page.getByTestId("slot-6-840")).not.toContainText("Schlagzeug");
  // Die lokale Sicherung (IndexedDB) schreibt asynchron – ohne diese Pause
  // verliert der direkt folgende Reload unter Volllast den Baustein-Wechsel.
  await page.waitForTimeout(800);

  // 🧩 Plan-Kategorien: Eltern benennen um, blenden aus und ergänzen eine eigene
  // (nach dem PIN-Neustart ist die App im Kind-Modus – erst als Eltern entsperren)
  await page.reload();
  await page.getByTestId("eltern-zugang").click();
  await page.getByTestId("pw-eingabe").fill(PW);
  await page.getByTestId("pw-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-plan").click();
  await page.getByTestId("kat-bearbeiten").click();
  await page.getByTestId("kat-name-angeln").fill("Fliegenfischen");
  await page.getByTestId("kat-an-pfadfinder").click(); // ausblenden
  await page.getByTestId("kat-eigen-name").fill("Lego-Zeit");
  await page.getByTestId("kat-eigen-plus").click();
  await page.getByTestId("kat-speichern").click();
  await page.getByTestId("nav-plan").click();
  await page.getByTestId("kind-termin").click();
  await expect(page.getByTestId("baustein-angeln")).toContainText("Fliegenfischen"); // umbenannt
  await expect(page.getByTestId("baustein-pfadfinder")).toHaveCount(0); // ausgeblendet
  await expect(page.getByTestId("slot-6-840")).toContainText("Fliegenfischen"); // platzierte Bausteine folgen dem Namen
  await page.getByTestId("kat-eigen-1").click(); // eigene Kategorie wählen …
  await page.getByTestId("slot-6-900").click(); // … und platzieren
  await expect(page.getByTestId("slot-6-900")).toContainText("Lego-Zeit");

  // ⭐ Freitext direkt aus der Auswahl: suchen → eigener Eintrag
  await page.getByTestId("kind-termin").click();
  await page.getByTestId("kat-suche").fill("Oma besuchen");
  await page.getByTestId("kat-frei").click();
  await page.getByTestId("slot-6-960").click();
  await expect(page.getByTestId("slot-6-960")).toContainText("Oma besuchen");
});

test("🧭 Kompass-Countdown: Termine automatisch im Plan, Wochen-Fahrplan, Chip startet Übung", async ({ page }) => {
  await tresorAnlegen(page);
  // Nach dem 19.11.2026 steht kein Test mehr an – dann ruht dieser Ablauf.
  if (!(await page.getByTestId("kompass-karte").count())) test.skip(true, "Kompass-Termine liegen in der Vergangenheit");
  await expect(page.getByTestId("kompass-karte")).toContainText("Tage");
  await page.getByTestId("kompass-karte").click();
  await expect(page.getByTestId("kp-ziel")).toHaveCount(2);
  await expect(page.getByTestId("kp-ziel").first()).toContainText("Deutsch");
  await expect(page.getByTestId("kp-ziel").first()).toContainText("steht im Wochenplan"); // automatisch eingetragen
  await expect(page.getByTestId("kp-woche").last()).toContainText("Testwoche");
  // … wirklich im Plan: der Elternbereich zeigt beide Kompass-Einträge
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-plan").click();
  await expect(page.getByTestId("termin-zeile")).toHaveCount(2);
  await expect(page.getByTestId("termin-zeile").first()).toContainText("Kompass-Test");
  // 📅 Fahrplan übernehmen: Pflicht zuerst (HA + Schlagzeug), Thema dahinter – doppelt sicher
  await page.getByTestId("nav-start").click();
  await page.getByTestId("kompass-karte").click();
  await page.getByTestId("kp-in-plan").click();
  await expect(page.getByTestId("kp-in-plan-ergebnis")).toContainText("eingeplant");
  await page.getByTestId("kp-in-plan").click();
  await expect(page.getByTestId("kp-in-plan-ergebnis")).toContainText("nichts doppelt");
  await page.getByTestId("nav-plan").click();
  // Hausaufgaben sind nur an SCHULTAGEN Pflicht – in Ferienwochen plant
  // der Kompass-Fahrplan regelgerecht ohne sie (Schlagzeug bleibt Pflicht).
  if (!/ferien|schulfrei/i.test(await page.getByTestId("tag-0").textContent())) {
    await expect(page.getByTestId("tag-0")).toContainText("Hausaufgaben");
  }
  await expect(page.getByTestId("tag-0")).toContainText("Schlagzeug");
  await expect(page.getByTestId("tag-0")).toContainText("Lese-Detektiv");
  // ▶️ Direkt vom Kalender-Block in die Übung – mit Verweis aufs Original-Heft,
  // und Abbrechen führt ZURÜCK in den Plan (Herkunfts-Navigation)
  await page.locator('[data-test="tag-0"] [data-test="block-ueben"]').first().click();
  await expect(page.getByTestId("original-hinweis")).toContainText("Kompass-Heft Deutsch, Aufgaben 1–7");
  await page.getByTestId("abbrechen").click();
  await expect(page.getByTestId("plan-seite")).toBeVisible();
  // 🧭 Ganz oben auf der Startseite: Countdown je Fach + heutige Kompass-Themen mit ▶️
  // (die Tagesliste hängt vom Wochentag ab – nur prüfen, wenn heute ein Übungstag ist)
  await page.getByTestId("nav-start").click();
  await expect(page.getByTestId("kompass-karte")).toContainText("Tage");
  if (await page.locator('[data-test^="kc-ueben-"]').count()) {
    await page.locator('[data-test^="kc-ueben-"]').first().click();
    await expect(page.getByTestId("frage-karte")).toBeVisible();
    await page.getByTestId("abbrechen").click();
    await expect(page.getByTestId("start-seite")).toBeVisible();
  }
  // Ein Fokus-Chip startet die Übung direkt – und Abbrechen führt ZURÜCK zum Kompass
  await page.getByTestId("nav-start").click();
  await page.getByTestId("kompass-karte").click();
  await page.locator('[data-test="kp-fokus-lesen"]').first().click();
  await expect(page.getByTestId("frage-kontext")).toBeVisible();
  await page.getByTestId("abbrechen").click();
  await expect(page.getByTestId("kompass-seite")).toBeVisible();
});

test("🗃️ Digitaler Karteikasten: Runde ziehen, werten, Nochmal kommt wieder, Stand überlebt Neustart", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-kasten").click();
  await expect(page.getByTestId("kasten-fach-1")).toContainText("64"); // alle Karten starten in Fach 1
  await page.getByTestId("kasten-start").click();
  // Karte 1: „Nochmal“ → bleibt in Fach 1 und kommt am Ende der Runde noch einmal
  await page.getByTestId("karte-umdrehen").click();
  await expect(page.getByTestId("kasten-antwort")).toBeVisible();
  await page.getByTestId("karte-nochmal").click();
  for (let i = 0; i < 4; i++) {
    await page.getByTestId("karte-umdrehen").click();
    await page.getByTestId("karte-gewusst").click();
  }
  await expect(page.getByTestId("kasten-karte")).toContainText("nochmal"); // ⏮️ Wiederholung …
  await page.getByTestId("karte-umdrehen").click();
  await page.getByTestId("karte-weiter").click(); // … ohne zweite Wertung
  await expect(page.getByTestId("kasten-ergebnis")).toContainText("4 von 5");
  await page.getByTestId("kasten-fertig").click();
  await expect(page.getByTestId("kasten-fach-2")).toContainText("4");
  // Stand überlebt den Neustart (Tresor); als Kind kommt erst die Tagesform-Frage
  await page.reload();
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-kasten").click();
  await page.getByTestId("tf-gruen").click();
  await expect(page.getByTestId("kasten-fach-2")).toContainText("4");
  await expect(page.getByTestId("kasten-fach-1")).toContainText("60");
});

test("🗃️ Karteikasten: Zahlen-Karten fragen das Ergebnis per Eingabe ab, Wertung folgt automatisch", async ({ page }) => {
  await tresorAnlegen(page);
  // Nur Mathe aktiv lassen, damit die Runde deterministisch mit m1 beginnt
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-material").click();
  await page.getByTestId("karten-oeffnen").click();
  await page.getByTestId("karten-verwalten").click();
  for (let i = 1; i <= 32; i++) await page.getByTestId(`karten-an-d${i}`).click();
  await expect(page.getByTestId("karten-zaehler")).toContainText("32 aktiv · 32 ausgeblendet");
  await page.getByTestId("nav-start").click();
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-kasten").click();
  await expect(page.getByTestId("kasten-fach-1")).toContainText("32");
  await page.getByTestId("kasten-start").click();
  // m1 „7 · 8 = ?": falsche Eingabe → Korrektur je Feld, Karte kommt nochmal
  await page.getByTestId("kasten-eingabe-0").fill("55");
  await page.getByTestId("kasten-pruefen").click();
  await expect(page.getByTestId("kasten-korrektur-0")).toContainText("56");
  await page.getByTestId("kasten-eingabe-weiter").click();
  // m2 und m3 haben Text-Lösungen → klassisch umdrehen und selbst einschätzen
  await page.getByTestId("karte-umdrehen").click();
  await page.getByTestId("karte-gewusst").click();
  await page.getByTestId("karte-umdrehen").click();
  await page.getByTestId("karte-gewusst").click();
  // m4 „5 · 18 = ?": richtige Eingabe → automatisch ein Fach vor
  await page.getByTestId("kasten-eingabe-0").fill("90");
  await page.getByTestId("kasten-pruefen").click();
  await expect(page.getByTestId("kasten-eingabe-ergebnis")).toContainText("Alles richtig");
  await page.getByTestId("kasten-eingabe-weiter").click();
  // m5 klassisch
  await page.getByTestId("karte-umdrehen").click();
  await page.getByTestId("karte-gewusst").click();
  // ⏮️ Wiederholung von m1: diesmal richtig tippen – ohne zweite Wertung
  await expect(page.getByTestId("kasten-karte")).toContainText("nochmal");
  await page.getByTestId("kasten-eingabe-0").fill("56");
  await page.getByTestId("kasten-pruefen").click();
  await page.getByTestId("kasten-eingabe-weiter").click();
  await expect(page.getByTestId("kasten-ergebnis")).toContainText("4 von 5");
});

test("📂 Dokumenten-Ablage: Eltern laden verschlüsselt hoch, Öffnen entschlüsselt, Übung verlinkt das Heft", async ({ page }) => {
  // Server-Attrappe: KV-Ablage im Test – es darf NUR Chiffrat ankommen.
  const ablage = {};
  await page.route("**/api/doks/**", (r) => {
    const id = r.request().url().split("/").pop();
    if (r.request().method() === "PUT") { ablage[id] = r.request().postData(); return r.fulfill({ json: { ok: true } }); }
    if (r.request().method() === "DELETE") { delete ablage[id]; return r.fulfill({ json: { ok: true } }); }
    return ablage[id]
      ? r.fulfill({ body: ablage[id], contentType: "application/json" })
      : r.fulfill({ status: 404, json: { fehler: "fehlt" } });
  });
  await tresorAnlegen(page);
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-material").click();
  await page.getByTestId("doks-oeffnen").click();
  await expect(page.getByTestId("doks-leer")).toBeVisible();
  await page.getByTestId("dok-datei").setInputFiles({
    name: "kompass-heft-deutsch.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 Testinhalt"),
  });
  await page.getByTestId("dok-kategorie").selectOption("kompass-deutsch");
  await page.getByTestId("dok-hochladen").click();
  await expect(page.getByTestId("doks-status")).toContainText("liegt verschlüsselt");
  await expect(page.getByTestId("dok-zeile")).toHaveCount(1);
  await expect(page.getByTestId("dok-zeile")).toContainText("kompass-heft-deutsch.pdf");
  expect(Object.keys(ablage).length).toBe(1);
  expect(Object.values(ablage)[0]).not.toContain("PDF"); // Zero-Knowledge: nie Klartext zum Server
  // 📖 Öffnen holt das Chiffrat, entschlüsselt im Browser und öffnet einen Tab
  const tab = page.waitForEvent("popup");
  await page.locator('[data-test^="dok-oeffnen-"]').click();
  await (await tab).close();
  // Der Hub „Training" zeigt die Kachel fürs Kind; die Lese-Übung verlinkt das Heft direkt
  await page.getByTestId("nav-training").click();
  await expect(page.getByTestId("zum-doks")).toContainText("1");
  await page.getByTestId("nav-start").click();
  if (await page.getByTestId("kompass-karte").count()) {
    await page.getByTestId("kompass-karte").click();
    await page.locator('[data-test="kp-fokus-lesen"]').first().click();
    await expect(page.getByTestId("original-dok")).toBeVisible();
    await page.getByTestId("abbrechen").click();
  }
  // 🗑️ Löschen räumt Liste UND Server-Ablage auf
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-material").click();
  await page.getByTestId("doks-oeffnen").click();
  await page.locator('[data-test^="dok-weg-"]').click();
  await expect(page.getByTestId("doks-leer")).toBeVisible();
  expect(Object.keys(ablage).length).toBe(0);
});

test("🔍 Suche: findet Übungen, Karten und Seiten – ein Tipp springt hin", async ({ page }) => {
  await tresorAnlegen(page);
  // Übung finden und direkt starten (Deep-Link ins Lernfeld)
  await page.getByTestId("suche-knopf").click();
  await page.getByTestId("suche-eingabe").fill("lese detektiv");
  await expect(page.getByTestId("suche-treffer").first()).toContainText("Lese-Detektiv");
  await page.getByTestId("suche-treffer").first().click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  await page.getByTestId("abbrechen").click();
  // Normalisierung: „wurfel" (ohne Umlaut) findet die Würfel-Karteikarten
  await page.getByTestId("suche-knopf").click();
  await page.getByTestId("suche-eingabe").fill("wurfel");
  await expect(page.getByTestId("suche-treffer").first()).toContainText("Würfel");
  // Seite öffnen per Enter (erster Treffer)
  await page.getByTestId("suche-eingabe").fill("spielhalle");
  await page.getByTestId("suche-eingabe").press("Enter");
  await expect(page.getByTestId("spielhalle")).toBeVisible();
  // Nichts gefunden → freundlicher Hinweis
  await page.getByTestId("suche-knopf").click();
  await page.getByTestId("suche-eingabe").fill("xyzgibtsnicht");
  await expect(page.getByTestId("suche-leer")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("suche-dialog")).toHaveCount(0);
});

test("🔊 Hör-Detektiv: Förderbereich übt die Fehlermuster, ein Tipp plant 2 Wochen Mo+Do", async ({ page }) => {
  await tresorAnlegen(page);
  // Ein Tipp auf der Startseite legt den 2-Wochen-Plan an – Karte verschwindet
  await page.getByTestId("hoer-einplanen").click();
  await expect(page.getByTestId("hoer-karte")).toHaveCount(0);
  await page.getByTestId("nav-plan").click();
  // Mindestens ein Hör-Detektiv-Block liegt in dieser oder der nächsten Woche
  if (!(await page.getByTestId("plan-seite").textContent()).includes("Hör-Detektiv")) {
    await page.getByTestId("woche-naechste").click();
  }
  await expect(page.getByTestId("plan-seite")).toContainText("Hör-Detektiv");
  // ▶️ am Block startet die Übung mit dem Ton-Detektiv-Anker
  await page.locator('[data-test="block-ueben"]').first().click();
  await expect(page.getByTestId("frage-text")).toBeVisible();
  await expect(page.getByTestId("wozu-anker")).toContainText("Ton-Detektiv");
  await page.getByTestId("abbrechen").click();
  await expect(page.getByTestId("plan-seite")).toBeVisible();
  // Der Bereich hängt in der Übungs-Welt unter „Richtig schreiben"
  await page.getByTestId("nav-ueben").click();
  await deutschBereich(page, "hoeren");
  await expect(page.getByTestId("frage-text")).toContainText("richtig geschrieben");
});

test("🏅 Mathekönner: drei Übungsbereiche, ein Tipp plant das Wochenende", async ({ page }) => {
  await tresorAnlegen(page);
  // Ein Tipp auf der Startseite plant Sa (1×1 + Rechengeschichten) und So (Zahlenraum)
  await page.getByTestId("koenner-einplanen").click();
  await expect(page.getByTestId("koenner-karte")).toHaveCount(0); // erledigt → Karte verschwindet
  await page.getByTestId("nav-plan").click();
  if (new Date().getDay() === 0) await page.getByTestId("woche-naechste").click(); // Sonntag: Wochenende schon vorbei
  await expect(page.getByTestId("tag-5")).toContainText("1×1-Training");
  await expect(page.getByTestId("tag-5")).toContainText("Rechengeschichten");
  await expect(page.getByTestId("tag-6")).toContainText("Zahlen bis 10 000");
  // ▶️ am Block springt direkt in die Übung – mit Wozu-Anker
  await page.locator('[data-test="tag-6"] [data-test="block-ueben"]').first().click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  await expect(page.getByTestId("wozu-anker")).toContainText("10 000");
  await page.getByTestId("abbrechen").click();
  await expect(page.getByTestId("plan-seite")).toBeVisible();
  // Die Bereiche stehen auch in der Übungs-Welt von Mathe
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-mathe").click();
  await page.getByTestId("bereich-mkgesch").click();
  await expect(page.getByTestId("frage-text")).toBeVisible();
});

test("🗃️ Karteikarten: 4 je A4-Blatt, Rückseiten gespiegelt, Fach-Filter und Druck-Knopf", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-material").click();
  await page.getByTestId("karten-oeffnen").click();
  await expect(page.getByTestId("karten-seite")).toBeVisible();
  await expect(page.getByTestId("karten-blatt")).toHaveCount(32); // 64 Karten → 16× Vorder- + 16× Rückseiten
  await expect(page.getByTestId("karte-vs")).toHaveCount(64);
  await expect(page.getByTestId("karte-rs")).toHaveCount(64);
  await expect(page.getByTestId("karte-vs").first()).toContainText("❓ Aufgabe");
  await expect(page.getByTestId("karte-rs").first()).toContainText("✅ Lösung");
  // 🖼️ Grafik-Lösungen: mindestens 8 Rückseiten tragen ein Bild (Zahlenstrahl, Uhr, Säcke …)
  expect(await page.locator('[data-test="karte-rs"] [data-test="aufgaben-bild"]').count()).toBeGreaterThanOrEqual(8);
  // Duplex-Spiegelung: Karte 1 (vorn links) hat ihre Antwort auf dem Rückseiten-Blatt RECHTS
  const blatt2 = page.getByTestId("karten-blatt").nth(1);
  await expect(blatt2.getByTestId("karte-rs").nth(1)).toContainText("weiß (ß)");
  await expect(blatt2.getByTestId("karte-rs").nth(0)).toContainText("braun");
  // Fach-Filter halbiert den Stapel
  await page.getByTestId("karten-wahl-mathe").click();
  await expect(page.getByTestId("karten-blatt")).toHaveCount(16);
  await expect(page.getByTestId("karte-vs").first()).toContainText("7 · 8");
  await expect(page.getByTestId("karten-drucken")).toContainText("16 Seiten · 32 Karten");
  // ✖️ Einmaleins-Karten: drei Aufgaben untereinander, Lösungen als ganze Gleichungen
  await expect(page.getByTestId("karte-vs").filter({ hasText: "Großes 1x1: 15 · 4" })).toHaveCount(1);
  await expect(page.getByTestId("karte-rs").filter({ hasText: "15 · 4 = 60" })).toHaveCount(1);

  // ⚙️ Eltern-Kontrolle: Karte ausblenden, eigene Karte anlegen – wirkt auf Druck UND Kasten
  await page.getByTestId("karten-wahl-alle").click();
  await page.getByTestId("karten-verwalten").click();
  await expect(page.getByTestId("karten-zaehler")).toContainText("64 aktiv");
  await page.getByTestId("karten-an-d1").click();
  await expect(page.getByTestId("karten-zaehler")).toContainText("63 aktiv · 1 ausgeblendet");
  await expect(page.getByTestId("karte-vs")).toHaveCount(63);
  await page.getByTestId("eigene-vs").fill("Lernwort der Woche: Fahrradhelm");
  await page.getByTestId("eigene-rs").fill("Fahrradhelm");
  await page.getByTestId("eigene-plus").click();
  await expect(page.getByTestId("karten-zaehler")).toContainText("64 aktiv");
  await expect(page.getByTestId("karte-vs").last()).toContainText("Fahrradhelm");
  // … und der digitale Kasten zieht denselben Satz
  await page.getByTestId("nav-start").click();
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-kasten").click();
  await expect(page.getByTestId("kasten-fach-1")).toContainText("64");
});

test("Auto-Sicherung: Änderungen wandern near-realtime im Hintergrund zum Server", async ({ page }) => {
  let rev = 0;
  let puts = 0;
  await page.route("**/api/meta", (r) => r.fulfill({ json: { rev, aktualisiert: null } }));
  await page.route("**/api/vault", (r) => {
    if (r.request().method() === "PUT") {
      rev++; puts++;
      return r.fulfill({ json: { rev } });
    }
    return r.fulfill({ json: { rev, blobs: null } });
  });

  await tresorAnlegen(page);
  await page.getByTestId("thema-schalter").click(); // irgendeine Änderung …
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-konto").click();
  // … landet ohne Knopfdruck verschlüsselt auf dem Server
  await expect(page.getByTestId("autosync-status")).toContainText("Automatisch gesichert", { timeout: 10000 });
  expect(puts).toBeGreaterThanOrEqual(1);

  // Nächste Änderung → nächste Revision, wieder von selbst
  const putsVorher = puts;
  await page.getByTestId("nav-start").click();
  await page.getByTestId("thema-schalter").click();
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-konto").click();
  await expect(page.getByTestId("autosync-status")).toContainText("Automatisch gesichert", { timeout: 10000 });
  expect(puts).toBeGreaterThan(putsVorher);
});

test("Untere Leiste macht beim Scrollen Platz und kommt nach dem Stopp zurück", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-neu").click(); // lange Seite (Release-Notes)
  await expect(page.getByTestId("nav-leiste")).toBeInViewport();
  await page.mouse.wheel(0, 1500);
  if (page.viewportSize().width >= 641) {
    // seit v0.96.1: Die Spalte auf dem iPad bleibt stehen – Ausblenden brachte dort
    // keinen Platz, kostete aber bei jedem Scrollen eine Bewegung und Rechenzeit
    for (let i = 0; i < 5; i++) {
      await page.waitForTimeout(60);
      expect((await page.getByTestId("nav-leiste").boundingBox()).x).toBe(0);
    }
    return;
  }
  await expect(page.getByTestId("nav-leiste")).not.toBeInViewport(); // beim Scrollen weg …
  await expect(page.getByTestId("nav-leiste")).toBeInViewport({ timeout: 3000 }); // … nach dem Stopp zurück
  await page.mouse.wheel(0, -300);
  await expect(page.getByTestId("nav-leiste")).toBeInViewport(); // hochscrollen: sofort da
});

test("KI-Karte ohne Server: ehrliche Meldung statt Absturz, Schalter bleiben bedienbar", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-leo").click();
  await expect(page.getByTestId("eltern-ki")).toBeVisible();
  await expect(page.getByTestId("ki-meldung")).toBeVisible({ timeout: 10000 });
  await page.getByTestId("ki-erklaeren-1").click(); // Freigabe wirkt trotzdem (lokale Einstellung)
});

test("Übungs-Welt, Wozu-Anker, Zeitstrahl und Lehrer-Moment", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();

  // 🎨 Welt „Angeln“ wählen → Groß/Klein-Sätze kommen vom See
  await page.getByTestId("thema-angeln").click();
  await deutschBereich(page, "gk");
  await expect(page.getByTestId("wozu-anker")).toContainText("Wozu?");
  await expect(page.getByTestId("frage-karte")).toContainText("angler");
  await page.getByTestId("abbrechen").click();

  // ⏳ Zeitformen zeigen den Zeitstrahl
  await deutschBereich(page, "zeit");
  await expect(page.getByTestId("zeit-strahl")).toBeVisible();
  await expect(page.getByTestId("frage-karte")).toContainText("Zeitform");
  await page.getByTestId("abbrechen").click();

  // 🧑‍🏫 Lehrer-Moment: kommt einmal, nach der fälligen richtigen Antwort
  await page.getByTestId("ueben-fach-mathe").click();
  await page.getByTestId("bereich-mrechnen").click();
  for (let i = 0; i < 4; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await expect(page.getByTestId("lehrer-moment")).toHaveCount(0);
    await page.getByTestId("weiter-knopf").click();
  }
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("lehrer-moment")).toContainText("WARUM");
  await page.getByTestId("lehrer-fertig").click();
  await expect(page.getByTestId("lehrer-moment")).toContainText("sitzt doppelt");
  await page.getByTestId("weiter-knopf").click();
  // nur einmal pro Runde
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("lehrer-moment")).toHaveCount(0);
});

test("Dino-Rennen: Welten-Skin auf der Match-Engine – Lieblings-Welt steht vorn", async ({ page }) => {
  await tresorAnlegen(page);
  await erstStartBisWelten(page);
  // 🎨 Lieblings-Welten wählen → ihre Spiele stehen in der Spielhalle vorn
  await page.getByTestId("interesse-dinos").click();
  await page.getByTestId("interesse-weltraum").click();
  await page.getByTestId("interessen-ok").click();
  await muenzeVerdienen(page);
  await expect(page.locator('[data-test^="spiel-"]').first()).toHaveAttribute("data-test", /spiel-(dino|rakete)/);
  await expect(page.getByTestId("spiel-dino")).toContainText("Deine Welt");
  await expect(page.getByTestId("spiel-rakete")).toContainText("Deine Welt");

  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });
  await page.getByTestId("spiel-dino").click();
  await page.getByTestId("mut-weiter").click();
  await page.getByTestId("mut-weiter").click();
  await page.locator(".bubble.sag").click();
  await page.getByTestId("dino-start").click();

  // Sprung 1 absichtlich daneben → der Gegner sprintet + Mutmacher
  await page.locator('[data-test="spiel-opt"]:not([data-richtig])').first().click();
  await expect(page.getByTestId("dino-feedback")).toContainText("Gestolpert");
  await page.getByTestId("dino-weiter").click();
  // Sprünge 2–5 richtig → Verschnaufpause mit Dino-Wissen
  for (let i = 0; i < 4; i++) {
    await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
    await page.getByTestId("dino-weiter").click();
  }
  await expect(page.getByTestId("dino-pause")).toContainText("Dino-Wissen");
  await page.getByTestId("dino-weiter").click();
  // Runde 2 fehlerfrei → Rennen gewonnen, Auswertung zählt die Fragen
  for (let i = 0; i < 5; i++) {
    await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
    await page.getByTestId("dino-weiter").click();
  }
  await expect(page.getByTestId("dino-ende")).toContainText("Rennen gewonnen");
  await page.getByTestId("dino-fertig").click();
  await expect(page.getByTestId("match-ergebnis")).toContainText("9 von 10");
});

test("Angel-Wettfischen: Heimspiel-Welt auf der Match-Engine", async ({ page }) => {
  await tresorAnlegen(page);
  await erstStartBisWelten(page);
  // 🎣 Angeln als Lieblings-Welt → das Wettfischen steht vorn
  await page.getByTestId("interesse-angeln").click();
  await page.getByTestId("interessen-ok").click();
  await muenzeVerdienen(page);
  await expect(page.getByTestId("spiel-fischen")).toContainText("Deine Welt");

  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });
  await page.getByTestId("spiel-fischen").click();
  await page.getByTestId("mut-weiter").click();
  await page.getByTestId("mut-weiter").click();
  await page.locator(".bubble.sag").click();
  await page.getByTestId("fischen-start").click();

  // Wurf 1 absichtlich daneben → der Fisch entwischt zum Gegner
  await page.locator('[data-test="spiel-opt"]:not([data-richtig])').first().click();
  await expect(page.getByTestId("fischen-feedback")).toContainText("Vom Haken");
  await page.getByTestId("fischen-weiter").click();
  // Würfe 2–5: gefangen → Pausenbrot mit Angel-Wissen
  for (let i = 0; i < 4; i++) {
    await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
    await expect(page.getByTestId("fischen-feedback")).toContainText("Gefangen");
    await page.getByTestId("fischen-weiter").click();
  }
  await expect(page.getByTestId("fischen-pause")).toContainText("Angel-Wissen");
  await page.getByTestId("fischen-weiter").click();
  // Beißzeit 2 fehlerfrei → Wettfischen gewonnen
  for (let i = 0; i < 5; i++) {
    await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
    await page.getByTestId("fischen-weiter").click();
  }
  await expect(page.getByTestId("fischen-ende")).toContainText("Wettfischen gewonnen");
  await page.getByTestId("fischen-fertig").click();
  await expect(page.getByTestId("match-ergebnis")).toContainText("9 von 10");
});

test("Raketen-Rennen: zweiter Skin derselben Engine startet und zählt", async ({ page }) => {
  await tresorAnlegen(page);
  await muenzeVerdienen(page);
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });
  await page.getByTestId("spiel-rakete").click();
  await page.getByTestId("mut-weiter").click();
  await page.getByTestId("mut-weiter").click();
  await page.locator(".bubble.sag").click();
  await page.getByTestId("rakete-start").click();
  await expect(page.getByTestId("rakete")).toContainText("Zündung 1 von 5");
  await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("rakete-feedback")).toContainText("Voller Schub");
  await expect(page.getByTestId("rakete-stand")).toHaveText("1 : 0");
});

test("Sudoku-Training: Stufe 1 (4×4) lösen – Fehlversuche zeigen die Regel", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-sudoku").click();
  await expect(page.getByTestId("sudoku-seite")).toBeVisible();
  await expect(page.getByTestId("sudoku-stufe")).toContainText("Stufe 1");
  await expect(page.getByTestId("sudoku-stufe")).toContainText("Zahlen 1–4");
  await expect(page.locator('[data-test^="sudoku-zelle-"]')).toHaveCount(16);
  await expect(page.getByTestId("sudoku-zahl-4")).toBeVisible();
  await expect(page.getByTestId("sudoku-zahl-5")).toHaveCount(0); // Zahlenraum passt zur Stufe

  const zellText = async (r, c) => (await page.getByTestId(`sudoku-zelle-${r}-${c}`).textContent()).trim();

  // 🧠 Lern-Highlight: eine Zahl setzen, die in der Reihe schon steht
  aussen: for (let r = 0; r < 4; r++) {
    let leer = -1, belegt = "";
    for (let c = 0; c < 4; c++) {
      const t = await zellText(r, c);
      if (!t) leer = c; else belegt = belegt || t;
    }
    if (leer >= 0 && belegt) {
      await page.getByTestId(`sudoku-zelle-${r}-${leer}`).click();
      await page.getByTestId(`sudoku-zahl-${belegt}`).click();
      await expect(page.getByTestId("sudoku-hinweis")).toContainText("steht hier schon");
      break aussen;
    }
  }

  // Rätsel komplett lösen (ohne die Lösung zu kennen: probieren ist erlaubt).
  // Mit dem letzten richtigen Feld ersetzt die Fertig-Ansicht das Gitter.
  loesen: for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (await page.getByTestId("sudoku-fertig").count()) break loesen;
      const t = await zellText(r, c);
      if (t && t !== "?") continue; // „?" = nur ausgewählt (vom Highlight-Schritt), noch leer
      await page.getByTestId(`sudoku-zelle-${r}-${c}`).click();
      for (let n = 1; n <= 4; n++) {
        await page.getByTestId(`sudoku-zahl-${n}`).click();
        if (await page.getByTestId("sudoku-fertig").count()) break loesen;
        if ((await zellText(r, c)) === String(n)) break;
      }
    }
  }
  await expect(page.getByTestId("sudoku-fertig")).toBeVisible();
  await expect(page.getByTestId("sudoku-fertig")).toContainText("gelöst");
  // Fortschritt: 1 von 3 zur nächsten Stufe, nächstes Rätsel startet frisch
  await page.getByTestId("sudoku-nochmal").click();
  await expect(page.getByTestId("sudoku-fehler")).toContainText("🟢⚪⚪");
  await expect(page.getByTestId("sudoku-fehler")).toContainText("Fehlversuche: 0");
});

test("Sudoku-Training: „Anderes Rätsel“ steht rechts und fragt nach, bevor der Spielstand weg ist", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-training").click();
  await page.getByTestId("zum-sudoku").click();
  await expect(page.getByTestId("sudoku-seite")).toBeVisible();

  // Knopf liegt rechts – weit weg von der Zahlenleiste (die beginnt links)
  const seite = await page.getByTestId("sudoku-seite").boundingBox();
  const knopf = await page.getByTestId("sudoku-neu").boundingBox();
  expect(knopf.x + knopf.width / 2).toBeGreaterThan(seite.x + seite.width / 2);

  // Unberührtes Gitter: nichts zu verlieren → kein Nachfragen, direkt neues Rätsel
  await page.getByTestId("sudoku-neu").click();
  await expect(page.getByTestId("sudoku-neu-frage")).toHaveCount(0);
  await expect(page.locator('[data-test^="sudoku-zelle-"]')).toHaveCount(16);

  // Spielstand erzeugen: mindestens ein Fehlversuch + eine richtig gesetzte Zahl.
  // Das Rätsel hängt am Tagesdatum (Seed) – wie viele Zahlen vor der richtigen
  // danebenliegen, ist also jeden Tag anders. Darum mitzählen statt „1“ annehmen.
  const zellText = async (r, c) => (await page.getByTestId(`sudoku-zelle-${r}-${c}`).textContent()).trim();
  let gesetzt = null;
  let fehlversuche = 0;
  suchen: for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (await zellText(r, c)) continue;
      await page.getByTestId(`sudoku-zelle-${r}-${c}`).click();
      for (let n = 1; n <= 4; n++) {
        await page.getByTestId(`sudoku-zahl-${n}`).click();
        if ((await zellText(r, c)) === String(n)) { gesetzt = gesetzt || { r, c, n }; break; }
        fehlversuche++;
      }
      // Gehört in ein Feld die 1, gab es dort keinen Fehlversuch → nächstes Feld
      if (gesetzt && fehlversuche > 0) break suchen;
    }
  }
  expect(gesetzt).not.toBeNull();
  expect(fehlversuche).toBeGreaterThan(0);
  await expect(page.getByTestId("sudoku-fehler")).toContainText(`Fehlversuche: ${fehlversuche}`);

  // Antippen mit Spielstand → Rückfrage statt Sofort-Verlust
  await page.getByTestId("sudoku-neu").click();
  await expect(page.getByTestId("sudoku-neu-frage")).toBeVisible();
  await expect(page.getByTestId("sudoku-neu-frage")).toContainText("Wirklich");
  // „Weiterspielen“: alles bleibt wie es war
  await page.getByTestId("sudoku-neu-nein").click();
  await expect(page.getByTestId("sudoku-neu-frage")).toHaveCount(0);
  expect(await zellText(gesetzt.r, gesetzt.c)).toBe(String(gesetzt.n));
  await expect(page.getByTestId("sudoku-fehler")).toContainText(`Fehlversuche: ${fehlversuche}`);
  // „Ja“: frisches Rätsel, Zähler auf 0
  await page.getByTestId("sudoku-neu").click();
  await page.getByTestId("sudoku-neu-ja").click();
  await expect(page.getByTestId("sudoku-neu-frage")).toHaveCount(0);
  await expect(page.getByTestId("sudoku-fehler")).toContainText("Fehlversuche: 0");
  await expect(page.locator('[data-test^="sudoku-zelle-"]')).toHaveCount(16);
});

test("Erst-Start: drei Schritte – Eltern-Fragen, Übergabe ins Kind, Welten, Später", async ({ page }) => {
  await tresorAnlegen(page);
  // Schritt 1 (Eltern): die bekannten drei Fragen, jetzt als erster Schritt
  await expect(page.getByTestId("erststart-karte")).toBeVisible();
  await expect(page.getByTestId("erststart-karte")).toContainText("Schritt 1 von 3");
  await expect(page.getByTestId("fragebogen-karte")).toBeVisible();
  await page.getByTestId("fb-klasse-3").click();
  await page.getByTestId("fb-zeit-15").click();
  await page.getByTestId("fb-ok").click();

  // Übergabe: Eltern reichen das Gerät weiter → Kind-Modus (kein Eltern-Tab mehr)
  await expect(page.getByTestId("erststart-uebergabe")).toBeVisible();
  await expect(page.getByTestId("erststart-karte")).toContainText("Schritt 2 von 3");
  await expect(page.getByTestId("nav-eltern")).toBeVisible();
  await page.getByTestId("erststart-uebergabe-kind").click();
  await expect(page.getByTestId("nav-eltern")).toHaveCount(0);

  // Schritt 2 (Kind): Welten wählen
  await expect(page.getByTestId("interessen-karte")).toBeVisible();
  await page.getByTestId("interesse-dinos").click();
  await page.getByTestId("interessen-ok").click();

  // Schritt 3 (Kind): Kennenlern-Runde – darf auf später verschoben werden
  await expect(page.getByTestId("erststart-karte")).toContainText("Schritt 3 von 3");
  await expect(page.getByTestId("erststart-kennenlernen")).toBeVisible();
  await page.getByTestId("erststart-spaeter").click();
  await expect(page.getByTestId("erststart-karte")).toHaveCount(0);
  // die bekannte Einladung „Leo lernt dich kennen“ bleibt, bis die Runde gemacht ist
  await expect(page.getByTestId("einstufung-start")).toBeVisible();
  await page.waitForTimeout(600); // asynchroner Tresor-Schreibvorgang

  // Der Abschluss überlebt den Neustart (Kind entsperrt per PIN)
  await page.reload();
  await expect(page.getByTestId("gate-entsperren")).toBeVisible();
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("erststart-karte")).toHaveCount(0);
});

test("Erst-Start: Kennenlern-Runde als Schritt 3 führt zum Abschluss „Alles eingerichtet“", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("fb-spaeter").click();
  // Eltern bleiben dabei (zweiter, leiser Weg der Übergabe) → Eltern-Tab bleibt
  await page.getByTestId("erststart-uebergabe-weiter").click();
  await expect(page.getByTestId("nav-eltern")).toBeVisible();
  await page.getByTestId("interessen-spaeter").click();
  await expect(page.getByTestId("erststart-karte")).toContainText("Schritt 3 von 3");
  await page.getByTestId("erststart-kennenlernen").click();
  await page.getByTestId("einstufung-los").click();
  for (let i = 0; i < 40; i++) {
    if (await page.getByTestId("einstufung-ergebnis").count()) break;
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await page.getByTestId("einstufung-uebernehmen").click();
  await expect(page.getByTestId("erststart-fertig")).toBeVisible();
  await expect(page.getByTestId("erststart-fertig")).toContainText("Alles eingerichtet");
  await page.getByTestId("erststart-los").click();
  await expect(page.getByTestId("erststart-karte")).toHaveCount(0);
  await expect(page.getByTestId("trainingsplan")).toBeVisible();
});

test("Erst-Start: Kind ist per PIN zuerst da – Welten sofort, Eltern-Schritt wartet", async ({ page }) => {
  await tresorAnlegen(page);
  await page.reload();
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  // Kind-Modus: Schritt 1 ist für die Eltern – das Kind startet mit seinen Welten
  await expect(page.getByTestId("erststart-eltern-wartet")).toBeVisible();
  await expect(page.getByTestId("interessen-karte")).toBeVisible();
  await expect(page.getByTestId("fragebogen-karte")).toHaveCount(0);
  await page.getByTestId("interesse-weltraum").click();
  await page.getByTestId("interessen-ok").click();
  await expect(page.getByTestId("erststart-kennenlernen")).toBeVisible();
  await page.waitForTimeout(600); // asynchroner Tresor-Schreibvorgang

  // Eltern kommen per Passwort → ihr Schritt 1 wird nachgeholt
  await page.reload();
  await page.getByTestId("eltern-zugang").click();
  await page.getByTestId("pw-eingabe").fill(PW);
  await page.getByTestId("pw-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("erststart-karte")).toContainText("Schritt 1 von 3");
  await expect(page.getByTestId("fragebogen-karte")).toBeVisible();
  await page.getByTestId("fb-ok").click();
  // Welten sind schon gewählt → keine Übergabe mehr nötig, direkt Schritt 3
  await expect(page.getByTestId("erststart-karte")).toContainText("Schritt 3 von 3");
});

test("Willkommens-Fragen: Eltern stellen Klasse, Lernzeit und Schwerpunkte ein", async ({ page }) => {
  await tresorAnlegen(page);

  // 👋 Drei kurze Fragen, nur im Eltern-Modus, einmalig
  await expect(page.getByTestId("fragebogen-karte")).toBeVisible();
  await page.getByTestId("fb-klasse-3").click();
  await page.getByTestId("fb-zeit-15").click();
  await page.getByTestId("fb-schwerpunkt-rechtschreiben").click();
  await page.getByTestId("fb-schwerpunkt-mathe").click();
  await page.getByTestId("fb-ok").click();
  await expect(page.getByTestId("fragebogen-karte")).toHaveCount(0);
  // Die Lernzeit wirkt sofort (Time-Boxing-Anzeige)
  await expect(page.getByTestId("tages-stand")).toContainText("noch 15 Min");
  // Die Kennenlern-Runde lädt das Kind mit Leo ein (statt „Test")
  await expect(page.getByTestId("start-seite")).toContainText("Leo lernt dich kennen");

  // 🎯 Schwerpunkte empfehlen Übungen – bis die Kennenlern-Runde gemessen hat
  await page.getByTestId("nav-ueben").click();
  await expect(page.getByTestId("gruppe-schreiben")).toContainText("empfohlen");
  await page.getByTestId("ueben-fach-mathe").click();
  await expect(page.getByTestId("bereich-mrechnen")).toContainText("empfohlen");
  await expect(page.getByTestId("bereich-mgeo")).not.toContainText("empfohlen");
});

test("Interessen-Picker: Lieblings-Welten wählen steuert die Übungs-Welt", async ({ page }) => {
  await tresorAnlegen(page);
  await erstStartBisWelten(page);

  // 🎨 Die Welten-Frage begrüßt das Kind einmalig (Schritt 2 des Erst-Starts)
  await expect(page.getByTestId("interessen-karte")).toBeVisible();
  await expect(page.getByTestId("interessen-ok")).toBeDisabled(); // ohne Auswahl kein Speichern
  await page.getByTestId("interesse-dinos").click();
  await page.getByTestId("interesse-weltraum").click();
  await expect(page.getByTestId("interessen-ok")).toContainText("(2)");
  await page.getByTestId("interessen-ok").click();
  await expect(page.getByTestId("interessen-karte")).toHaveCount(0); // einmalig

  // Die erste gewählte Welt ist sofort die Übungs-Welt – und die
  // Lieblings-Welten stehen in der Welt-Wahl vorn
  await page.getByTestId("nav-ueben").click();
  await expect(page.locator('[data-test^="thema-"]:not([data-test="thema-schalter"])').first()).toHaveAttribute("data-test", "thema-dinos");
  await deutschBereich(page, "subj");
  await expect(page.getByTestId("frage-karte")).toContainText(/Dino|T-Rex|Langhals|Forscherin|Flugsaurier|Knochen|Nest/);
  await page.getByTestId("abbrechen").click();
});

test("Familien-Konto: Einrichtung mit Einladungs-Code – das Passwort verlässt das Gerät nie", async ({ page }) => {
  let registriert = null;
  await page.route("**/api/konto/registrieren", (r) => {
    registriert = r.request().postData();
    return r.fulfill({ status: 201, json: { kontoId: "a1b2c3d4e5f60718" } });
  });
  await page.route("**/api/konto", (r) => r.fulfill({
    json: registriert
      ? { angemeldet: true, kontoId: "a1b2c3d4e5f60718", art: "sitzung", email: "eltern@example.com" }
      : { angemeldet: false },
  }));

  await page.goto("/");
  await page.getByTestId("willkommen-neu").click();
  await page.getByTestId("einr-pw1").fill(PW);
  await page.getByTestId("einr-pw2").fill(PW);
  await page.getByTestId("einr-pin1").fill(PIN);
  await page.getByTestId("einr-pin2").fill(PIN);
  // Nur Code ohne E-Mail → freundlicher Fehler, nichts geht kaputt
  await page.getByTestId("einr-code").fill("abcde-fghjk");
  await page.getByTestId("einr-ok").click();
  await expect(page.getByTestId("gate-fehler")).toContainText("E-Mail");
  // Mit E-Mail, aber ohne Einwilligung → freundlicher Fehler (DSGVO-Bestätigung)
  await page.getByTestId("einr-email").fill("Eltern@Example.com");
  await page.getByTestId("einr-ok").click();
  await expect(page.getByTestId("gate-fehler")).toContainText("erziehungsberechtigt");
  // Einwilligung angekreuzt: Konto + Tresor in einem Rutsch
  await page.getByTestId("einr-einwilligung").check();
  await page.getByTestId("einr-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  // Zero-Knowledge: Der Request trägt den Anmelde-Beweis, NIE das Passwort
  expect(registriert).toContain("abcde-fghjk");
  expect(registriert).toContain("eltern@example.com");
  expect(registriert).toContain("authBeweis");
  expect(registriert).not.toContain(PW);
  // Elternbereich zeigt das angemeldete Konto samt Abmelde-Knopf
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-konto").click();
  await expect(page.getByTestId("konto-status")).toContainText("eltern@example.com");
  await expect(page.getByTestId("konto-abmelden")).toBeVisible();
});

test("Datenschutz vor der Anmeldung + Konto löschen räumt den Server", async ({ page }) => {
  let geloescht = null;
  let verknuepft = true;
  await page.route("**/api/konto", (r) => r.fulfill({
    json: verknuepft
      ? { angemeldet: true, kontoId: "stamm", art: "stamm", email: "eltern@example.com" }
      : { angemeldet: false },
  }));
  await page.route("**/api/konto/loeschen", (r) => {
    geloescht = r.request().postData();
    verknuepft = false;
    return r.fulfill({ json: { ok: true, geloescht: 5 } });
  });

  // 📄 Die Datenschutzerklärung ist VOR jeder Anmeldung lesbar (ab der Weiche)
  await page.goto("/");
  await expect(page.getByTestId("gate-willkommen")).toBeVisible();
  await page.getByTestId("datenschutz-link").click();
  await expect(page.getByTestId("datenschutz-seite")).toContainText("Zero-Knowledge");
  await page.getByTestId("datenschutz-zurueck").click();
  await expect(page.getByTestId("gate-willkommen")).toBeVisible();

  // Einrichten → Elternbereich: Datenschutz auch von innen erreichbar
  await tresorAnlegen(page);
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-konto").click();
  await page.getByTestId("zum-datenschutz").click();
  await expect(page.getByTestId("datenschutz-seite")).toBeVisible();
  await page.getByTestId("datenschutz-zurueck").click();
  await page.getByTestId("eb-tab-konto").click();

  // 🗑️ Konto löschen: Passwort bestätigt, der Server bekommt NIE das Passwort
  await expect(page.getByTestId("konto-status")).toContainText("eltern@example.com");
  await page.getByTestId("loesch-auf").click();
  await expect(page.getByTestId("loesch-ok")).toBeDisabled(); // ohne Passwort kein Löschen
  await page.getByTestId("loesch-pw").fill(PW);
  await page.getByTestId("loesch-ok").click();
  await expect(page.getByTestId("konto-meldung")).toContainText("endgültig gelöscht");
  await expect(page.getByTestId("konto-status")).toContainText("Nicht angemeldet");
  expect(geloescht).toContain("beweis");
  expect(geloescht).not.toContain(PW);
});

test("Einladungs-Codes: das Stamm-Konto lädt neue Familien ein", async ({ page }) => {
  const codes = ["abcde-fghjk", "mnpqr-stuvw"];
  let erzeugt = 0;
  await page.route("**/api/konto", (r) => r.fulfill({
    json: { angemeldet: true, kontoId: "stamm", art: "stamm", email: "eltern@example.com" },
  }));
  await page.route("**/api/konto/einladung", (r) => r.fulfill({ json: { code: codes[erzeugt++] } }));

  await tresorAnlegen(page);
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-konto").click();
  await page.getByTestId("einladung-erzeugen").click();
  await expect(page.getByTestId("einladung-code")).toHaveText("abcde-fghjk");
  // Jede Einladung kommt als fertiger Link zum Weitergeben
  await expect(page.getByTestId("einladung-link")).toContainText("/?einladung=abcde-fghjk");
  await expect(page.getByTestId("einladung-kopieren")).toBeVisible();
  await page.getByTestId("einladung-erzeugen").click();
  await expect(page.getByTestId("einladung-code")).toHaveCount(2);
  await expect(page.getByTestId("einladung-code").first()).toHaveText("mnpqr-stuvw"); // neuester zuerst
});

test("Willkommens-Weiche: erste Frage neu/Konto – der Einladungs-Link füllt den Code vor", async ({ page }) => {
  // Frisches Gerät ohne Link: erst die Weiche, beide Wege erreichbar
  await page.goto("/");
  await expect(page.getByTestId("gate-willkommen")).toBeVisible();
  await page.getByTestId("willkommen-konto").click();
  await expect(page.getByTestId("gate-anmelden")).toBeVisible();
  await page.getByTestId("anm-zurueck").click();
  await expect(page.getByTestId("gate-willkommen")).toBeVisible();
  await page.getByTestId("willkommen-neu").click();
  await expect(page.getByTestId("gate-einrichten")).toBeVisible();
  await expect(page.getByTestId("einr-code")).toHaveValue("");
  await page.getByTestId("einr-zurueck").click();
  await expect(page.getByTestId("gate-willkommen")).toBeVisible();

  // Mit Einladungs-Link: Weiche übersprungen, Code steht schon drin
  await page.goto("/?einladung=karte3-wolke7");
  await expect(page.getByTestId("gate-einrichten")).toBeVisible();
  await expect(page.getByTestId("einr-code")).toHaveValue("karte3-wolke7");
});

test("Wiederherstellungs-Code: erzeugen, Passwort vergessen, neues Passwort – PIN bleibt", async ({ page }) => {
  await tresorAnlegen(page);

  // 🧯 Code im Elternbereich erzeugen – nur mit richtigem Eltern-Passwort
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-konto").click();
  await page.getByTestId("rett-pw").fill("falsches-passwort");
  await page.getByTestId("rett-erzeugen").click();
  await expect(page.getByTestId("rett-meldung")).toBeVisible();
  await page.getByTestId("rett-pw").fill(PW);
  await page.getByTestId("rett-erzeugen").click();
  await expect(page.getByTestId("rett-code-anzeige")).toBeVisible();
  const code = (await page.getByTestId("rett-code-anzeige").textContent()).trim();
  expect(code).toMatch(/^([a-z2-9]{5}-){4}[a-z2-9]{5}$/);

  // Sperren → „Passwort vergessen": Code (Großschreibung egal) + neues Passwort
  await page.getByTestId("sperren-knopf").click();
  await expect(page.getByTestId("gate-entsperren")).toBeVisible();
  await page.getByTestId("eltern-zugang").click();
  await page.getByTestId("pw-vergessen").click();
  await page.getByTestId("rett-code").fill(code.toUpperCase());
  await page.getByTestId("rett-pw1").fill("neues-eltern-passwort");
  await page.getByTestId("rett-pw2").fill("neues-eltern-passwort");
  await page.getByTestId("rett-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("nav-eltern")).toBeVisible(); // Eltern-Modus

  // Altes Passwort ist tot, das neue öffnet
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-konto").click();
  await page.getByTestId("sperren-knopf").click();
  await page.getByTestId("eltern-zugang").click();
  await page.getByTestId("pw-eingabe").fill(PW);
  await page.getByTestId("pw-ok").click();
  await expect(page.getByTestId("gate-fehler")).toBeVisible();
  await page.getByTestId("pw-eingabe").fill("neues-eltern-passwort");
  await page.getByTestId("pw-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });

  // Die Lern-PIN blieb die ganze Zeit unberührt
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-konto").click();
  await page.getByTestId("sperren-knopf").click();
  await page.getByTestId("pin-eingabe").fill(PIN);
  await page.getByTestId("pin-ok").click();
  await expect(page.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
});

test("Neues Gerät: Anmelden holt den verschlüsselten Tresor und entsperrt mit dem Eltern-Passwort", async ({ browser }) => {
  // Gerät A: rein lokale Einrichtung, Auto-Sicherung schiebt die Chiffrate hoch
  let rev = 0;
  let gespeichert = null;
  const ctxA = await browser.newContext();
  const seiteA = await ctxA.newPage();
  await seiteA.route("**/api/meta", (r) => r.fulfill({ json: { rev, aktualisiert: null } }));
  await seiteA.route("**/api/vault", (r) => {
    if (r.request().method() === "PUT") {
      rev++;
      gespeichert = r.request().postDataJSON().blobs;
      return r.fulfill({ json: { rev } });
    }
    return r.fulfill({ json: { rev, blobs: gespeichert } });
  });
  await seiteA.route("**/api/konto", (r) => r.fulfill({ json: { angemeldet: true, kontoId: "stamm", art: "stamm" } }));
  await tresorAnlegen(seiteA);
  await seiteA.getByTestId("thema-schalter").click(); // Änderung → Auto-Sicherung
  await expect.poll(() => rev, { timeout: 15000 }).toBeGreaterThan(0);
  // Die Auto-Sicherung sammelt 2,5 s – danach ist auch die LETZTE Änderung
  // (Dunkel-Modus) sicher im hochgeladenen Chiffrat enthalten.
  await seiteA.waitForTimeout(4000);
  // Der Server sieht nur Chiffrat – nirgends Klartext oder Passwort
  const roh = JSON.stringify(gespeichert);
  expect(roh).not.toContain(PW);
  expect(roh).not.toContain("dunkel");
  await ctxA.close();

  // Gerät B (frisch): „Wir haben schon ein Familien-Konto" → Anmelden
  const ctxB = await browser.newContext();
  const seiteB = await ctxB.newPage();
  await seiteB.route("**/api/meta", (r) => r.fulfill({ json: { rev, aktualisiert: null } }));
  await seiteB.route("**/api/vault", (r) => r.fulfill({ json: { rev, blobs: gespeichert } }));
  await seiteB.route("**/api/konto/login", (r) => r.fulfill({ json: { kontoId: "a1b2c3d4e5f60718" } }));
  await seiteB.goto("/");
  await expect(seiteB.getByTestId("gate-willkommen")).toBeVisible();
  await seiteB.getByTestId("willkommen-konto").click();
  await seiteB.getByTestId("anm-email").fill("eltern@example.com");
  await seiteB.getByTestId("anm-passwort").fill(PW);
  await seiteB.getByTestId("anm-ok").click();
  // Der geholte Tresor öffnet sich mit demselben Eltern-Passwort …
  await expect(seiteB.getByTestId("start-seite")).toBeVisible({ timeout: 20000 });
  await expect(seiteB.getByTestId("nav-eltern")).toBeVisible(); // Eltern-Modus (Passwort-Weg)
  // … inklusive der Einstellung von Gerät A (Dunkel-Modus kam mit)
  await expect
    .poll(async () => seiteB.evaluate(() => document.documentElement.dataset.theme))
    .toBe("dark");
  await ctxB.close();
});

test("Navigation: iPad hochkant seitlich als Spalte, sonst unten", async ({ page }) => {
  await tresorAnlegen(page);
  const vp = page.viewportSize();
  // seit v0.82.2: auf dem iPad in BEIDEN Lagen links, nur das Handy behält die Leiste unten
  const hochkant = vp.width >= 641;
  const leiste = page.getByTestId("nav-leiste");
  await expect(leiste).toBeVisible();
  const box = await leiste.boundingBox();
  if (hochkant) {
    // Spalte am linken Rand, Knöpfe untereinander
    expect(box.x).toBeLessThan(4);
    expect(box.width).toBeLessThan(160);
    expect(box.height).toBeGreaterThan(vp.height * 0.8);
    const start = await page.getByTestId("nav-start").boundingBox();
    const ueben = await page.getByTestId("nav-ueben").boundingBox();
    expect(ueben.y).toBeGreaterThan(start.y + start.height - 2);
    // Inhalt wird nicht von der Spalte verdeckt
    const main = await page.locator("main").boundingBox();
    expect(main.x).toBeGreaterThanOrEqual(box.x + box.width - 2);
  } else {
    // Handy: unten wie bisher
    expect(box.y + box.height).toBeGreaterThan(vp.height - 2);
    expect(box.width).toBeGreaterThan(vp.width * 0.8);
  }
  // Die Knöpfe funktionieren in beiden Lagen
  await page.getByTestId("nav-ueben").click();
  await expect(page.getByTestId("nav-ueben")).toHaveCSS("font-weight", /700|800|900/);
});

test("🕐 Uhrzeit & Zeitspannen: Ziffernblatt lesen, Merk-Bild nach der Antwort, Wozu-Anker", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-mathe").click();
  await expect(page.getByTestId("bereich-muhr")).toContainText("Uhrzeit");
  await page.getByTestId("bereich-muhr").click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  await expect(page.getByTestId("wozu-anker")).toContainText("Uhr");
  // Klasse 4 startet auf Stufe 2: erste Aufgabe = Ziffernblatt minutengenau ablesen
  await expect(page.getByTestId("frage-text")).toContainText("minutengenau");
  const uhr = page.locator('[data-test="aufgaben-bild"][data-art="uhr"] svg');
  await expect(uhr).toBeVisible();
  // 📐 Ziffernblatt wie im Schulheft: Zahlen 1–12, 60 Minutenstriche, zwei farbige Zeiger
  await expect(uhr.locator("text")).toHaveCount(12);
  expect(await uhr.locator("line").count()).toBeGreaterThanOrEqual(62);
  await expect(uhr.locator('[data-zeiger="stunde"]')).toHaveCount(1);
  await expect(uhr.locator('[data-zeiger="minute"]')).toHaveCount(1);
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("feedback")).toBeVisible();
  await page.getByTestId("weiter-knopf").click();
  // Eine Uhr-PLUS-Aufgabe: vor der Antwort zeigt die Ziel-Uhr „?“, danach das Merk-Bild mit dem Weg des Zeigers
  let gefunden = false;
  for (let i = 0; i < 9; i++) {
    const plusBild = page.locator('[data-test="aufgaben-bild"][data-art="uhrplus"]');
    if (await plusBild.count()) {
      await expect(plusBild).toContainText("?");
      await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
      await expect(page.locator('[data-test="aufgaben-bild"][data-art="uhrplus"][data-merk="1"]')).toBeVisible();
      gefunden = true;
      break;
    }
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  expect(gefunden, "eine Uhr-PLUS-Aufgabe im ersten Paket").toBe(true);
  await page.getByTestId("abbrechen").click();
});

test("Tagesbühne: „Jetzt dran“ führt in die Übung, Kennzahlen stehen daneben, Navigation hat Zeichen statt Emojis", async ({ page }) => {
  await tresorAnlegen(page);
  // Erst-Start ist offen → die Bühne wartet, bis er abgeschlossen ist
  await expect(page.getByTestId("jetzt-dran")).toHaveCount(0);
  await page.getByTestId("fb-spaeter").click();
  await page.getByTestId("erststart-uebergabe-weiter").click();
  await page.getByTestId("interessen-spaeter").click();
  await page.getByTestId("erststart-spaeter").click();
  await expect(page.getByTestId("jetzt-dran")).toBeVisible();
  await expect(page.getByTestId("jetzt-dran-titel")).toContainText("Eine Runde üben");
  await expect(page.getByTestId("stat-muenzen")).toContainText("0");
  await expect(page.getByTestId("stat-zeit")).toContainText("20");
  // Navigation: Zeichen (SVG) + Beschriftung, kein Emoji
  const nav = page.getByTestId("nav-leiste");
  expect(await nav.locator("svg").count()).toBeGreaterThanOrEqual(5);
  await expect(page.getByTestId("nav-ueben")).toHaveText("Üben");
  await page.getByTestId("jetzt-dran-los").click();
  await expect(page.getByTestId("ueben-fach-mathe")).toBeVisible();
});

test("Hub „Training“: Kacheln führen zu den Trainings, die Startseite passt auf eine Bildschirmhöhe", async ({ page }) => {
  await tresorAnlegen(page);
  await page.getByTestId("fb-spaeter").click();
  await page.getByTestId("erststart-uebergabe-weiter").click();
  await page.getByTestId("interessen-spaeter").click();
  await page.getByTestId("erststart-spaeter").click();
  await expect(page.getByTestId("jetzt-dran")).toBeVisible();
  // Start-Diät: auf dem iPad hochkant bleibt die Seite (fast) ohne Scrollen
  const vp = page.viewportSize();
  if (vp.width >= 641 && vp.height > vp.width) {
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(h, "Startseite nahezu eine Bildschirmhöhe").toBeLessThanOrEqual(vp.height + 260);
  }
  await expect(page.getByTestId("zum-sudoku")).toHaveCount(0); // Einstiege wohnen im Hub
  await page.getByTestId("nav-training").click();
  await expect(page.getByTestId("training-seite")).toBeVisible();
  await expect(page.getByTestId("zum-konz")).toBeVisible();
  await page.getByTestId("zum-sudoku").click();
  await expect(page.getByTestId("sudoku-seite")).toBeVisible();
  // Kopf-Symbole: Darstellung und „Neu?" sind überall erreichbar
  await page.getByTestId("thema-schalter").click();
  await expect.poll(async () => page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
  await page.getByTestId("nav-neu").click();
  await expect(page.getByTestId("rn-liste")).toBeVisible();
});

// ---------- v0.86: Lern-App-Kern (neue Familie, OHNE Test-Seed) ----------
test("Kern: neue Familie sieht weder Plan noch Leo noch Schreib-Training – und keine Termine", async ({ page }) => {
  const fehler = [];
  page.on("pageerror", (e) => fehler.push(String(e)));
  await tresorAnlegen(page);
  await page.getByTestId("fb-spaeter").click();
  await page.getByTestId("erststart-uebergabe-weiter").click();
  await page.getByTestId("interessen-spaeter").click();
  await page.getByTestId("erststart-spaeter").click();
  await expect(page.getByTestId("jetzt-dran")).toBeVisible();
  // Navigation: Start, Üben, Spiele, Training (+ Eltern) – kein Plan
  await expect(page.getByTestId("nav-plan")).toHaveCount(0);
  await expect(page.getByTestId("nav-training")).toBeVisible();
  // Startseite: Mini-Missionen statt Plan-Blöcke, keine Plan-/Kompass-/Einplan-Karten
  await expect(page.getByTestId("stat-missionen")).toContainText("von 4");
  await expect(page.getByTestId("stat-bloecke")).toHaveCount(0);
  await expect(page.getByTestId("heute-plan")).toHaveCount(0);
  await expect(page.getByTestId("tipps-zeile")).toHaveCount(0);
  await expect(page.getByTestId("kompass-karte")).toHaveCount(0);
  // Training: nur die Kern-Kacheln
  await page.getByTestId("nav-training").click();
  await expect(page.getByTestId("zum-konz")).toBeVisible();
  await expect(page.getByTestId("zum-sudoku")).toBeVisible();
  await expect(page.getByTestId("zum-kasten")).toBeVisible();
  await expect(page.getByTestId("zum-schrift")).toHaveCount(0);
  await expect(page.getByTestId("zum-aufsatz")).toHaveCount(0);
  // Suche: kein Wochenplan, kein Schreib-Training – die Spielhalle schon
  await page.getByTestId("suche-knopf").click();
  await page.getByTestId("suche-eingabe").fill("wochenplan");
  await expect(page.getByTestId("suche-leer")).toBeVisible();
  await page.getByTestId("suche-eingabe").fill("schreib-training");
  await expect(page.getByTestId("suche-leer")).toBeVisible();
  await page.getByTestId("suche-eingabe").fill("spielhalle");
  await expect(page.getByTestId("suche-treffer").first()).toContainText("Spielhalle");
  await page.keyboard.press("Escape");
  // Elternbereich: keine Gruppen „Plan & Termine" und „Leo (KI)", kein Wochenbericht, keine Unterlagen
  await page.getByTestId("nav-eltern").click();
  await expect(page.getByTestId("eb-tab-plan")).toHaveCount(0);
  await expect(page.getByTestId("eb-tab-leo")).toHaveCount(0);
  await expect(page.getByTestId("eltern-bericht")).toHaveCount(0);
  await page.getByTestId("eb-tab-regeln").click();
  await expect(page.getByTestId("eltern-saetze")).toHaveCount(0);
  await page.getByTestId("eb-tab-material").click();
  await expect(page.getByTestId("eltern-karten")).toBeVisible();
  await expect(page.getByTestId("eltern-doks")).toHaveCount(0);
  await page.getByTestId("eb-tab-konto").click();
  await expect(page.getByTestId("module-info")).toContainText("Lern-App-Kern");
  // Üben läuft; nach einem Fehler gibt es KEINEN „Erklär es mir anders"-Knopf
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-mathe").click();
  await page.getByTestId("bereich-mrechnen").click();
  await page.locator('[data-test="antwort-opt"]:not([data-richtig])').first().click();
  await expect(page.getByTestId("feedback")).toBeVisible();
  await expect(page.getByTestId("ki-erklaer-knopf")).toHaveCount(0);
  expect(fehler).toEqual([]);
});

test("Stundenplan: Eltern tragen ihn als Text ein – Wochenplan zeigt die Schulstunden, Mittag ist schaltbar", async ({ page }) => {
  await page.clock.setFixedTime(SCHULTAG);
  await tresorAnlegen(page);
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-plan").click();
  // Der fiktive Start-Plan steht als Text im Editor; ein neuer Plan ersetzt ihn
  await expect(page.getByTestId("schule-text")).toHaveValue(/Mo: Deutsch, Deutsch, Englisch/);
  await page.getByTestId("schule-text").fill("Mo: Lesen, Rechnen, -, Turnen (AG)\nMi: Malen");
  await page.getByTestId("schule-speichern").click();
  await expect(page.getByTestId("schule-text")).toHaveValue("Mo: Lesen, Rechnen, -, Turnen (AG)\nDi: \nMi: Malen\nDo: \nFr: ");
  // Mittag & Spielzeit ausschalten → der 13-Uhr-Block verschwindet aus dem Wochenplan
  await page.getByTestId("mittag-0").click();
  await page.getByTestId("nav-plan").click();
  await expect(page.getByTestId("fest-0-780")).toHaveCount(0);
  await expect(page.getByTestId("fest-1-960")).toContainText("Schlagzeug-Stunde"); // andere Termine bleiben
  const ferienWoche = /ferien|schulfrei/i.test(await page.getByTestId("tag-0").textContent());
  if (!ferienWoche) {
    await page.getByTestId("schule-zeigen").click();
    await expect(page.getByTestId("schule-0")).toContainText("Lesen");
    await expect(page.getByTestId("schule-0")).toContainText("Turnen · freiwillig");
    await expect(page.getByTestId("schule-2")).toContainText("Malen");
    await expect(page.getByTestId("schule-1")).toHaveCount(0); // Di ohne Stunden: keine Zeilen, keine Pausen
  }
  // … und wieder an
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-plan").click();
  await page.getByTestId("mittag-1").click();
  await page.getByTestId("nav-plan").click();
  await expect(page.getByTestId("fest-0-780")).toContainText("Mittag & Spielzeit");
});

// ---------- v0.87: Klasse 1 – eigene Lernwelt mit Vorlesen ----------
// Sprachausgabe als Attrappe: sammelt, was vorgelesen würde (headless hat keine Stimme).
async function sprachAttrappe(page) {
  await page.addInitScript(() => {
    window.__GESPROCHEN__ = [];
    window.SpeechSynthesisUtterance = function (text) { this.text = text; };
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { cancel() {}, speak(u) { window.__GESPROCHEN__.push(u.text); } },
    });
  });
}
const gesprochen = (page) => page.evaluate(() => window.__GESPROCHEN__);

async function erstStartKlasse(page, klasse) {
  await tresorAnlegen(page);
  await page.getByTestId(`fb-klasse-${klasse}`).click();
  await page.getByTestId("fb-ok").click();
  await page.getByTestId("erststart-uebergabe-weiter").click();
  await page.getByTestId("interessen-spaeter").click();
}

test("Kern: Klasse 1 – eigene Lernfelder, Bild-Aufgaben, Frage wird automatisch vorgelesen", async ({ page }) => {
  const fehler = [];
  page.on("pageerror", (e) => fehler.push(String(e)));
  await sprachAttrappe(page);
  await erstStartKlasse(page, 1);
  await page.getByTestId("erststart-spaeter").click();
  await expect(page.getByTestId("jetzt-dran")).toBeVisible();
  // Üben: Deutsch in Gruppen, Mathe flach – keine Sachkunde, keine Klasse-4-Felder, keine Übungs-Welt
  await page.getByTestId("nav-ueben").click();
  await expect(page.getByTestId("ueben-fach-sachkunde")).toHaveCount(0);
  await expect(page.getByTestId("thema-angeln")).toHaveCount(0);
  await expect(page.getByTestId("gruppe-saetze")).toHaveCount(0);
  await page.getByTestId("ueben-fach-mathe").click();
  await expect(page.getByTestId("bereich-k1zahlen")).toBeVisible();
  await expect(page.getByTestId("bereich-k1uhr")).toBeVisible();
  await expect(page.getByTestId("bereich-mrechnen")).toHaveCount(0);
  // Plus bis 20: die Frage wird von selbst vorgelesen, Lautsprecher an Frage und Antworten
  await page.getByTestId("bereich-k1plus").click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  await expect.poll(async () => (await gesprochen(page)).length).toBeGreaterThanOrEqual(1);
  expect((await gesprochen(page))[0]).toMatch(/plus|Wie viel|zusammen/i);
  await expect(page.getByTestId("vorlesen-frage")).toBeVisible();
  await expect(page.getByTestId("vorlesen-antwort")).toHaveCount(3);
  const vorher = (await gesprochen(page)).length;
  await page.getByTestId("vorlesen-antwort").first().click();
  await expect.poll(async () => (await gesprochen(page)).length).toBe(vorher + 1);
  // Eine ganze Runde spielen: Stufe 1, 1 Münze
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toContainText("10 von 10");
  await page.getByTestId("zu-bereichen").click();
  // Deutsch: Anlaute zeigen ein Bild zur Frage
  await page.getByTestId("ueben-fach-deutsch").click();
  await page.locator('[data-test^="gruppe-"]').first().click();
  await page.getByTestId("bereich-k1anlaut").click();
  await expect(page.locator('[data-test="aufgaben-bild"][data-art="emoji"]')).toBeVisible();
  await expect(page.getByTestId("vorlesen-antwort")).toHaveCount(3);
  await page.getByTestId("abbrechen").click();
  // Wörter erlesen: die Frage hat einen Lautsprecher, die Antworten NICHT (das Kind liest selbst)
  await page.getByTestId("gruppe-zurueck").click();
  await page.locator('[data-test^="gruppe-"]').last().click();
  await page.getByTestId("bereich-k1lesen").click();
  await expect(page.getByTestId("vorlesen-frage")).toBeVisible();
  await expect(page.getByTestId("vorlesen-antwort")).toHaveCount(0);
  await page.getByTestId("abbrechen").click();
  // Training: kein Karteikasten (Kompass-4-Stoff); Suche findet Klasse-1-Felder
  await page.getByTestId("nav-training").click();
  await expect(page.getByTestId("zum-kasten")).toHaveCount(0);
  await expect(page.getByTestId("zum-sudoku")).toBeVisible();
  await page.getByTestId("suche-knopf").click();
  await page.getByTestId("suche-eingabe").fill("anlaute");
  await expect(page.getByTestId("suche-treffer").first()).toContainText("Anlaute");
  await page.getByTestId("suche-eingabe").fill("dass");
  await expect(page.getByTestId("suche-leer")).toBeVisible();
  await page.keyboard.press("Escape");
  expect(fehler).toEqual([]);
});

test("Kern: Kennenlern-Runde Klasse 1 läuft mit Bildern durch und empfiehlt Klasse-1-Felder", async ({ page }) => {
  await sprachAttrappe(page);
  await erstStartKlasse(page, 1);
  await page.getByTestId("erststart-kennenlernen").click();
  await page.getByTestId("einstufung-los").click();
  await expect(page.getByTestId("einstufung-frage")).toContainText("Anlaute");
  await expect(page.locator('[data-test="aufgaben-bild"]')).toBeVisible(); // Anlaut-Bild
  await expect.poll(async () => (await gesprochen(page)).length).toBeGreaterThanOrEqual(1);
  // Alle Fragen FALSCH beantworten → alle sechs Felder landen auf Stufe 1 und werden empfohlen (max. 3)
  for (let i = 0; i < 12; i++) {
    await page.locator('[data-test="antwort-opt"]:not([data-richtig])').first().click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("einstufung-ergebnis")).toBeVisible();
  await expect(page.getByTestId("einstufung-zeile")).toHaveCount(6);
  await expect(page.getByTestId("einstufung-ergebnis")).toContainText("Plus bis 20");
  await page.getByTestId("einstufung-uebernehmen").click();
  await page.getByTestId("erststart-los").click();
  await expect(page.getByTestId("jetzt-dran-titel")).toContainText("Anlaute");
  await expect(page.getByTestId("plan-feld")).toHaveCount(3);
  await page.getByTestId("jetzt-dran-los").click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();
});

test("Kern: Klassenwechsel im Elternbereich räumt Empfehlungen, Vorlesen ist einstellbar", async ({ page }) => {
  await sprachAttrappe(page);
  await tresorAnlegen(page);
  await page.getByTestId("fb-klasse-4").click();
  await page.getByTestId("fb-schwerpunkt-mathe").click();
  await page.getByTestId("fb-ok").click();
  await page.getByTestId("erststart-uebergabe-weiter").click();
  await page.getByTestId("interessen-spaeter").click();
  await page.getByTestId("erststart-spaeter").click();
  await expect(page.getByTestId("jetzt-dran-titel")).toContainText("Rechnen"); // Schwerpunkt Klasse 4
  // Eltern stellen auf Klasse 1 um → Schwerpunkt weg, Bühne zeigt freies Üben
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-konto").click();
  await page.getByTestId("klasse-1").click();
  await page.getByTestId("nav-start").click();
  await expect(page.getByTestId("jetzt-dran-titel")).toContainText("Eine Runde üben");
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-mathe").click();
  await expect(page.getByTestId("bereich-k1plus")).toBeVisible();
  // Vorlesen aus → keine Lautsprecher, nichts wird gesprochen
  await page.getByTestId("nav-eltern").click();
  await page.getByTestId("eb-tab-regeln").click();
  await page.getByTestId("vorlesen-aus").click();
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-mathe").click();
  await page.getByTestId("bereich-k1plus").click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  await expect(page.getByTestId("vorlesen-frage")).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(await gesprochen(page)).toEqual([]);
});

test("Kern: Klasse 1 ohne Sprachausgabe – Üben läuft, kein Lautsprecher, kein Fehler", async ({ page }) => {
  const fehler = [];
  page.on("pageerror", (e) => fehler.push(String(e)));
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: undefined });
  });
  await erstStartKlasse(page, 1);
  await page.getByTestId("erststart-spaeter").click();
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-mathe").click();
  await page.getByTestId("bereich-k1zahlen").click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  await expect(page.getByTestId("vorlesen-frage")).toHaveCount(0);
  await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("feedback")).toBeVisible();
  expect(fehler).toEqual([]);
});

test("Kern: Spiele in Klasse 1 – Fragen aus den Klasse-1-Feldern, mit Lautsprecher und Vorlesen", async ({ page }) => {
  await sprachAttrappe(page);
  await erstStartKlasse(page, 1);
  await page.getByTestId("erststart-spaeter").click();
  // 1 Münze verdienen
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-mathe").click();
  await page.getByTestId("bereich-k1minus").click();
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toBeVisible();
  await page.getByTestId("nav-spiele").click();
  await page.getByTestId("spiel-see").click();
  await expect(page.getByTestId("see-spiel")).toBeVisible();
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; window.__GESPROCHEN__.length = 0; });
  await page.locator('[data-test="spiel-spot"]').first().click();
  await expect(page.getByTestId("spiel-frage")).toBeVisible({ timeout: 15000 });
  // Keine Klasse-4-Rechtschreibfrage, sondern eine kurze Klasse-1-Aufgabe mit drei Antworten
  await expect(page.getByTestId("spiel-frage")).not.toContainText("richtig geschrieben");
  await expect(page.getByTestId("spiel-opt")).toHaveCount(3);
  // automatisch vorgelesen + Lautsprecher zum Wiederholen
  await expect.poll(async () => (await gesprochen(page)).length).toBeGreaterThanOrEqual(1);
  const vorher = (await gesprochen(page)).length;
  await page.getByTestId("spiel-vorlesen").click();
  await expect.poll(async () => (await gesprochen(page)).length).toBe(vorher + 1);
  await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("spiel-weiter")).toBeEnabled({ timeout: 10000 });
});

// ---------- v0.88: Klasse 2 – Zahlenraum 100, Einmaleins, erste Grammatik ----------
test("Kern: Klasse 2 – eigene Lernfelder, Einmaleins-Runde, Lautsprecher nur auf Knopfdruck", async ({ page }) => {
  const fehler = [];
  page.on("pageerror", (e) => fehler.push(String(e)));
  await sprachAttrappe(page);
  await erstStartKlasse(page, 2);
  await page.getByTestId("erststart-spaeter").click();
  await expect(page.getByTestId("jetzt-dran")).toBeVisible();
  await page.getByTestId("nav-ueben").click();
  // Deutsch in vier Gruppen; Lesen und Sätze starten direkt (ein Feld), keine Sachkunde
  await expect(page.getByTestId("ueben-fach-sachkunde")).toHaveCount(0);
  await expect(page.getByTestId("gruppe-woerter")).toContainText("5 Übungen");
  await page.getByTestId("gruppe-lesen").click();
  await expect(page.getByTestId("frage-karte")).toBeVisible();
  await expect(page.getByTestId("lese-satz").first()).toBeVisible(); // Lesetext in großer Schrift, ein Satz je Zeile
  // Klasse 2: nichts wird von selbst vorgelesen, der Knopf liest auf Wunsch
  await page.waitForTimeout(600);
  expect(await gesprochen(page)).toEqual([]);
  await page.getByTestId("vorlesen-frage").click();
  await expect.poll(async () => (await gesprochen(page)).length).toBe(1);
  await page.getByTestId("abbrechen").click();
  // Mathe: Einmaleins-Runde komplett spielen
  await page.getByTestId("ueben-fach-mathe").click();
  await expect(page.getByTestId("bereich-k2zahlen")).toBeVisible();
  await expect(page.getByTestId("bereich-k2spiegeln")).toBeVisible();
  await expect(page.getByTestId("bereich-k1plus")).toHaveCount(0);
  await page.getByTestId("bereich-k2einmaleins").click();
  await expect(page.getByTestId("frage-text")).toContainText("·");
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toContainText("10 von 10");
  await page.getByTestId("zu-bereichen").click();
  // Zahlen bis 100 zeigt Zehnerstangen/Einerwürfel oder einen Zahlenstrahl
  await page.getByTestId("bereich-k2zahlen").click();
  let bildGesehen = false;
  for (let i = 0; i < 10 && !bildGesehen; i++) {
    bildGesehen = (await page.locator('[data-test="zahlen-bloecke"], [data-test="aufgaben-bild"]').count()) > 0;
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  expect(bildGesehen, "mindestens eine Bild-Aufgabe im ersten Paket").toBeTruthy();
  // Kennenlern-Runde Klasse 2 startet mit Lesen & Verstehen
  await page.getByTestId("nav-training").click();
  await expect(page.getByTestId("zum-kasten")).toHaveCount(0);
  await page.getByTestId("training-einstufung").click();
  await page.getByTestId("einstufung-los").click();
  await expect(page.getByTestId("einstufung-frage")).toContainText("Lesen & Verstehen");
  expect(fehler).toEqual([]);
});

test("Kern: Spiele in Klasse 2 – Einmaleins und Wörter statt Klasse-4-Fragen", async ({ page }) => {
  await sprachAttrappe(page);
  await erstStartKlasse(page, 2);
  await page.getByTestId("erststart-spaeter").click();
  await page.getByTestId("nav-ueben").click();
  await page.getByTestId("ueben-fach-mathe").click();
  await page.getByTestId("bereich-k2plus").click();
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-test="antwort-opt"][data-richtig="1"]').click();
    await page.getByTestId("weiter-knopf").click();
  }
  await expect(page.getByTestId("runde-ergebnis")).toBeVisible();
  await page.getByTestId("nav-spiele").click();
  await page.getByTestId("spiel-see").click();
  await expect(page.getByTestId("see-spiel")).toBeVisible();
  await page.evaluate(() => { window.__SPIEL_SCHNELL__ = true; });
  await page.locator('[data-test="spiel-spot"]').first().click();
  await expect(page.getByTestId("spiel-frage")).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId("spiel-frage")).not.toContainText("richtig geschrieben");
  await expect(page.getByTestId("spiel-opt")).toHaveCount(3);
  await expect(page.getByTestId("spiel-vorlesen")).toBeVisible(); // Knopf-Modus: Lautsprecher da, aber nichts von selbst
  expect(await gesprochen(page)).toEqual([]);
  await page.locator('[data-test="spiel-opt"][data-richtig="1"]').click();
  await expect(page.getByTestId("spiel-weiter")).toBeEnabled({ timeout: 10000 });
});
