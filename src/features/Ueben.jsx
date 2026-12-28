import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, LeoMark } from "./Icon.jsx";
import { useApp } from "../appContext.jsx";
import { umSatzText, umstellenPruefen } from "../calc/aufgaben/satzglieder.js";
import { leoWahl } from "../calc/uebenGruppen.js";
import { faecherFuerKlasse, vorleseModus, antwortenVorlesbar } from "../calc/klassen.js";
import VorleseKnopf from "./VorleseKnopf.jsx";
import { vorlesen, vorleseStopp, sprechText, sprechSauber } from "../vorlesen.js";
import { KOMPASS_ORIGINAL } from "../calc/kompassPlan.js";
import { dokHolen, dokAnzeigen } from "../doks.js";
import AufgabenBild from "./AufgabenBild.jsx";
import { rngAusSeed } from "../calc/rng.js";
import { aktiveStufe, leererFortschritt, rundeAbschliessen, STUFEN_NAMEN, stufenMax, stufenVorgabe } from "../calc/stufen.js";
import { paketWaehlen, antwortOptionen, antwortRichtig } from "../calc/aufgabenRunde.js";
import { auswahlPruefen } from "../calc/wortTippen.js";
import { muenzenNachRunde, aufgabenZaehlen, heutigerTag, lernspur } from "../calc/lerntage.js";
import { missionsOpts, tagesModus } from "../calc/tagesform.js";
import Vorgang from "./Vorgang.jsx";
import BerichtText from "./BerichtText.jsx";
import WochenDiktat from "./WochenDiktat.jsx";
import Aufgabenwoerter from "./Aufgabenwoerter.jsx";
import ProbeTest from "./ProbeTest.jsx";
import { kiErklaeren } from "../ki.js";
import { THEMEN_WELTEN } from "../calc/aufgaben/themen.js";
import { istEmpfohlen } from "../calc/onboarding.js";
import { wozuSatz } from "../calc/wozu.js";
import { modulAn } from "../calc/module.js";

/* Üben: drei Übungstypen über denselben Runden-/Stufen-/Münz-Mechanismus:
   - "mc":        Frage mit 2-3 Antwort-Knöpfen (Mathe, Sachkunde, Deutsch-MC, Stark)
   - "tippen":    Wörter im Satz antippen (Subjekte, Prädikate, Groß & Klein)
   - "umstellen": Satzglied-Bausteine neu zusammenbauen + Zeit/Ort erkennen
   Feinschliff (Fokus-Modus) folgt später. */

// 🎒 Fächer, Bereiche und Aufgaben-Pools kommen je Klassenstufe aus
// calc/klassen.js (v0.87) – auch Suche, Einstufung und Spiele fragen dort.

/* 🟫 Zahlenblöcke (Dienes-Material wie in der Schule): Tausenderwürfel,
   Hunderterplatte, Zehnerstange, Einerwürfel – als Grafik statt nur
   Text. Große Blöcke zuerst, bei vielen Blöcken wird umgebrochen. */
const ZB = { fuellung: "#eac089", rand: "#9a6a33", linie: "rgba(122, 80, 35, 0.45)" };
function zbEiner(key) {
  return (
    <svg key={key} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" rx="2" fill={ZB.fuellung} stroke={ZB.rand} strokeWidth="1.5" />
    </svg>
  );
}
function zbZehner(key) {
  return (
    <svg key={key} width="16" height="76" viewBox="0 0 16 76" aria-hidden="true">
      <rect x="1" y="1" width="14" height="74" rx="2" fill={ZB.fuellung} stroke={ZB.rand} strokeWidth="1.5" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1="1" y1={8.4 + i * 7.3} x2="15" y2={8.4 + i * 7.3} stroke={ZB.linie} strokeWidth="1" />
      ))}
    </svg>
  );
}
function zbHunderter(key) {
  return (
    <svg key={key} width="76" height="76" viewBox="0 0 76 76" aria-hidden="true">
      <rect x="1" y="1" width="74" height="74" rx="2" fill={ZB.fuellung} stroke={ZB.rand} strokeWidth="1.5" />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <line x1="1" y1={8.4 + i * 7.3} x2="75" y2={8.4 + i * 7.3} stroke={ZB.linie} strokeWidth="1" />
          <line x1={8.4 + i * 7.3} y1="1" x2={8.4 + i * 7.3} y2="75" stroke={ZB.linie} strokeWidth="1" />
        </g>
      ))}
    </svg>
  );
}
function zbTausender(key) {
  // Würfel mit einfacher 3D-Andeutung (Deckel + Seite dunkler)
  return (
    <svg key={key} width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
      <polygon points="1,17 17,1 91,1 75,17" fill="#dba968" stroke={ZB.rand} strokeWidth="1.5" />
      <polygon points="75,17 91,1 91,75 75,91" fill="#c08f4e" stroke={ZB.rand} strokeWidth="1.5" />
      <rect x="1" y="17" width="74" height="74" rx="2" fill={ZB.fuellung} stroke={ZB.rand} strokeWidth="1.5" />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <line x1="1" y1={24.4 + i * 7.3} x2="75" y2={24.4 + i * 7.3} stroke={ZB.linie} strokeWidth="1" />
          <line x1={8.4 + i * 7.3} y1="17" x2={8.4 + i * 7.3} y2="91" stroke={ZB.linie} strokeWidth="1" />
        </g>
      ))}
    </svg>
  );
}
export function ZahlenBloecke({ b }) {
  const gruppen = [
    { n: b.t || 0, mal: zbTausender, name: "Tausender" },
    { n: b.h || 0, mal: zbHunderter, name: "Hunderter" },
    { n: b.z || 0, mal: zbZehner, name: "Zehner" },
    { n: b.e || 0, mal: zbEiner, name: "Einer" },
  ].filter((g) => g.n > 0);
  const label = gruppen.map((g) => `${g.n} ${g.name}`).join(", ");
  return (
    <div data-test="zahlen-bloecke" role="img" aria-label={`Zahlenblöcke: ${label}`}
      style={{
        display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 6,
        background: "var(--grund)", borderRadius: "var(--radius-klein)", padding: "12px 14px", margin: "10px 0",
      }}>
      {gruppen.flatMap((g) => Array.from({ length: g.n }, (_, i) => g.mal(`${g.name}-${i}`)))}
    </div>
  );
}

/* ⏳ Zeitstrahl: visueller Anker für die Zeitformen (gestern–jetzt–morgen). */
function ZeitStrahl() {
  return (
    <div data-test="zeit-strahl" aria-hidden="true"
      style={{ background: "var(--grund)", borderRadius: "var(--radius-klein)", padding: "8px 10px", margin: "8px 0" }}>
      <svg viewBox="0 0 320 54" style={{ width: "100%", maxWidth: 420, display: "block", margin: "0 auto" }}>
        <line x1="12" y1="26" x2="308" y2="26" stroke="var(--rand)" strokeWidth="3" strokeLinecap="round" />
        <polygon points="308,26 298,21 298,31" fill="var(--rand)" />
        {[
          { x: 55, label: "GESTERN", unten: "war", farbe: "#b07a3c" },
          { x: 160, label: "JETZT", unten: "ist", farbe: "var(--primaer)" },
          { x: 265, label: "MORGEN", unten: "wird", farbe: "#3f9d54" },
        ].map((p2) => (
          <g key={p2.label}>
            <circle cx={p2.x} cy="26" r="7" fill={p2.farbe} />
            <text x={p2.x} y="12" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--text)" fontFamily="system-ui">{p2.label}</text>
            <text x={p2.x} y="48" textAnchor="middle" fontSize="11" fill="var(--text-leise)" fontFamily="system-ui">{p2.unten}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// Zeichen je Fach (Designrichtung „Ruhige Bühne": eigene Zeichen statt Emojis)
const FACH_ICON = { deutsch: "book", mathe: "numbers", sachkunde: "compass", musik: "music", stark: "heart" };

export default function Ueben() {
  const { data, logChange, T, heute, fokus, uebenZiel, uebenZielSetzen, navZurueck, tresor } = useApp();
  const [fachId, setFachId] = useState("deutsch");
  const [gruppe, setGruppe] = useState(null); // geöffnete Deutsch-Gruppe (weniger Auswahl auf einmal)
  const [runde, setRunde] = useState(null);
  const thema = data.einstellungen.uebungsThema;
  const klasse = data.profil.klasse;
  const faecher = useMemo(() => faecherFuerKlasse(klasse, thema), [klasse, thema]);
  const fach = faecher.find((f) => f.id === fachId) || faecher[0];
  // 🔊 Vorlesen (Klasse 1 automatisch, Klasse 2 auf Knopfdruck – Eltern können es ändern)
  const vorleseArt = vorleseModus(data.einstellungen, klasse);
  const frageIdx = runde && !runde.ergebnis && runde.typ === "mc" ? runde.index : null;
  const frageKey = runde?.key;
  useEffect(() => {
    if (vorleseArt !== "auto" || frageIdx === null) return undefined;
    const t = setTimeout(() => vorlesen(sprechText(runde.aufgaben[frageIdx])), 350);
    return () => { clearTimeout(t); vorleseStopp(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vorleseArt, frageIdx, frageKey]);

  const karte = { background: T.karte, borderRadius: T.radius, padding: T.abstand, marginBottom: T.abstand };
  const primaerKnopf = { width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 700 };

  const starten = (b, f = fach) => {
    if (b.typ === "modul") { setRunde({ typ: "modul", key: b.key }); return; }
    const pool = f.daten[b.key];
    const fortschritt = data.lernstand.stufen[b.key] || leererFortschritt();
    const stufe = aktiveStufe(fortschritt, data.profil.klasse, pool, stufenVorgabe(data.einstellungen, b.key));
    const paket = paketWaehlen(pool, stufe, fortschritt.runden);
    const rng = rngAusSeed(`${heute}:${b.key}:${fortschritt.runden}`);
    setRunde({
      ...b, typ: b.typ || "mc", stufe, stufenMax: stufenMax(pool), paket: paket.paket, pakete: paket.pakete,
      aufgaben: paket.aufgaben,
      optionen: (b.typ || "mc") === "mc" ? paket.aufgaben.map((a) => antwortOptionen(a, rng)) : null,
      index: 0, fehler: 0, geloest: 0,
      gewaehlt: null,   // mc: gewählte Antwort
      auswahl: [],      // tippen: gewählte Wort-Indizes
      geprueft: null,   // tippen: Ergebnis von auswahlPruefen
      folge: [],        // umstellen: gebaute Reihenfolge
      zoPhase: "zeit",  // umstellen (Zeit/Ort): erst Wann?, dann Wo?
      fertig: false,    // umstellen: Aufgabe gelöst
      fehlversuch: false,
      meldung: null,    // umstellen: { ok, text }
      ki: null,         // Erklärer: null | {laden} | {blasen, mach, offen} | {fehler}
      lehrer: null,     // Lehrer-Moment: null | {offen} | {fertig}
      lehrerWar: false, // einmal pro Runde
      ergebnis: null,
    });
  };

  // 🎯 Deep-Link (Startseite/Kompass wählt ein Lernfeld vor): Herkunft merken,
  // damit Abbrechen/Fertig wieder DORT landet – nicht in der Bereichs-Wahl.
  const kamVonAussen = useRef(false);
  const rundeZu = () => {
    setRunde(null);
    if (kamVonAussen.current) { kamVonAussen.current = false; navZurueck(); }
  };
  // Ein Lernfeld per Schlüssel starten (Deep-Link, Probetest „Üben“)
  const feldStarten = (key) => {
    for (const f of faecher) {
      const b = f.bereiche.find((x) => x.key === key);
      if (b) { setFachId(f.id); starten(b, f); return true; }
    }
    return false;
  };
  useEffect(() => {
    if (!uebenZiel || runde) return;
    kamVonAussen.current = true;
    feldStarten(uebenZiel);
    uebenZielSetzen(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uebenZiel]);

  // 🧑‍🏫 Lehrer-Moment: fällig ab der 5. Aufgabe – in kurzen Runden
  // (kleine Themen-Pools) spätestens bei der letzten.
  const lehrerDran = (r, richtig) =>
    richtig && !r.lehrerWar && r.index >= Math.min(4, r.aufgaben.length - 1);

  const beantwortet = runde
    ? (runde.typ === "mc" ? runde.gewaehlt !== null
      : runde.typ === "umstellen" ? runde.fertig
      : runde.geprueft !== null)
    : false;

  const antwortenMc = (wahl) => {
    if (runde.gewaehlt !== null) return;
    const richtig = antwortRichtig(runde.aufgaben[runde.index], wahl);
    if (richtig) fokus.zaehlen();
    const lehrerJetzt = lehrerDran(runde, richtig);
    setRunde({
      ...runde, gewaehlt: wahl, fehler: runde.fehler + (richtig ? 0 : 1), geloest: runde.geloest + (richtig ? 1 : 0),
      lehrer: lehrerJetzt ? { offen: true } : runde.lehrer, lehrerWar: runde.lehrerWar || lehrerJetzt,
    });
  };

  const wortToggle = (i) => {
    if (runde.geprueft) return;
    const aus = runde.auswahl.includes(i) ? runde.auswahl.filter((x) => x !== i) : [...runde.auswahl, i];
    setRunde({ ...runde, auswahl: aus });
  };

  const tippenPruefen = () => {
    const erg = auswahlPruefen(runde.aufgaben[runde.index], runde.auswahl);
    if (erg.richtig) fokus.zaehlen();
    const lehrerJetzt = lehrerDran(runde, erg.richtig);
    setRunde({
      ...runde, geprueft: erg, fehler: runde.fehler + (erg.richtig ? 0 : 1), geloest: runde.geloest + (erg.richtig ? 1 : 0),
      lehrer: lehrerJetzt ? { offen: true } : runde.lehrer, lehrerWar: runde.lehrerWar || lehrerJetzt,
    });
  };

  // --- Umstellen: Satz neu bauen (Prädikat an 2. Stelle) ---
  const umChip = (i) => {
    if (runde.fertig || runde.folge.includes(i)) return;
    const a = runde.aufgaben[runde.index];
    const folge = [...runde.folge, i];
    if (folge.length < a.teile.length) { setRunde({ ...runde, folge, meldung: null }); return; }
    const erg = umstellenPruefen(a, folge);
    if (erg.richtig) {
      fokus.zaehlen();
      const lehrerJetzt = lehrerDran(runde, true);
      setRunde({
        ...runde, folge, fertig: true, geloest: runde.geloest + (runde.fehlversuch ? 0 : 1),
        meldung: { ok: true, text: "Super umgestellt! Das Prädikat steht an 2. Stelle – der Satz stimmt." },
        lehrer: lehrerJetzt ? { offen: true } : runde.lehrer, lehrerWar: runde.lehrerWar || lehrerJetzt,
      });
    } else {
      setRunde({
        ...runde, folge: [], fehlversuch: true, fehler: runde.fehler + 1,
        meldung: {
          ok: false,
          text: erg.grund === "gleich"
            ? "Das ist noch der Ausgangssatz – stelle die Satzglieder in eine ANDERE Reihenfolge!"
            : `Fast! Das Prädikat (die Verb-Karte „${a.teile[a.verb]}“) muss an 2. Stelle stehen.`,
        },
      });
    }
  };

  // --- Umstellen (Zeit/Ort): erst die Zeit-, dann die Ortsbestimmung ---
  const zoChip = (i) => {
    if (runde.fertig) return;
    const a = runde.aufgaben[runde.index];
    if (runde.zoPhase === "zeit") {
      if (i === a.zeit) {
        setRunde({ ...runde, zoPhase: "ort", meldung: { ok: true, text: "Genau, das ist die Zeitbestimmung! 🕐" } });
      } else {
        setRunde({ ...runde, fehlversuch: true, fehler: runde.fehler + 1, meldung: { ok: false, text: "Das ist keine Zeitbestimmung. Frage dich: WANN passiert es?" } });
      }
    } else if (a.ort !== null && i === a.ort) {
      fokus.zaehlen();
      setRunde({
        ...runde, fertig: true, geloest: runde.geloest + (runde.fehlversuch ? 0 : 1),
        meldung: { ok: true, text: "Richtig, das ist die Ortsbestimmung! 📍🌟" },
      });
    } else {
      setRunde({
        ...runde, fehlversuch: true, fehler: runde.fehler + 1,
        meldung: {
          ok: false,
          text: a.ort === null
            ? "Schau genau: Sagt dieses Satzglied wirklich, WO etwas passiert?"
            : "Das ist kein Ort. Frage dich: WO passiert es?",
        },
      });
    }
  };

  const zoKeine = () => {
    if (runde.fertig || runde.zoPhase !== "ort") return;
    const a = runde.aufgaben[runde.index];
    if (a.ort === null) {
      fokus.zaehlen();
      setRunde({
        ...runde, fertig: true, geloest: runde.geloest + (runde.fehlversuch ? 0 : 1),
        meldung: { ok: true, text: "Stark! Dieser Satz hat wirklich KEINE Ortsbestimmung. 🌟" },
      });
    } else {
      setRunde({ ...runde, fehlversuch: true, fehler: runde.fehler + 1, meldung: { ok: false, text: "Doch, eine Ortsbestimmung versteckt sich im Satz. WO passiert es?" } });
    }
  };

  // 🦁 „Erklär es mir anders“ (KI, Eltern-Freigabe nötig): holt höchstens
  // 3 kurze Blasen (Anker → Schritt → Selbst-Check) + Mach-Aufgabe – selbst getaktet, Lösung bleibt geheim.
  const erklaerungHolen = async () => {
    const idx = runde.index;
    const a = runde.aufgaben[idx];
    setRunde((r) => ({ ...r, ki: { laden: true } }));
    const istMc = runde.typ === "mc";
    const erg = await kiErklaeren({
      fach: fach.name, bereich: runde.name,
      frage: istMc ? a.f : (a.frage || "Satzglieder umstellen"),
      optionen: istMc ? [a.r, ...a.x] : undefined,
      loesung: istMc ? a.r : (a.loesung || ""),
      tipp: a.tipp || "", kontext: a.kontext || "",
      modell: data.einstellungen.ki.modell,
    });
    setRunde((r) => {
      if (r.index !== idx || !r.ki) return r;
      return { ...r, ki: erg.ok ? { blasen: erg.blasen, mach: erg.mach, offen: 1 } : { fehler: erg.grund } };
    });
  };

  const weiter = () => {
    if (runde.index + 1 < runde.aufgaben.length) {
      setRunde({
        ...runde, index: runde.index + 1, gewaehlt: null, auswahl: [], geprueft: null,
        folge: [], zoPhase: "zeit", fertig: false, fehlversuch: false, meldung: null, ki: null, lehrer: null,
      });
      return;
    }
    const pool = fach.daten[runde.key];
    const rot = tagesModus(data.lernstand.tagesform, heute) === "rot";
    const erg = rundeAbschliessen(data.lernstand.stufen[runde.key], { fehler: runde.fehler, klasse: data.profil.klasse, pool, stufenStopp: rot });
    const neu = {
      ...data,
      lernstand: {
        ...data.lernstand,
        stufen: { ...data.lernstand.stufen, [runde.key]: erg.fortschritt },
        muenzen: muenzenNachRunde(data.lernstand.muenzen),
        lerntage: aufgabenZaehlen(data.lernstand.lerntage, heute, runde.geloest, missionsOpts(data.einstellungen, data.lernstand.tagesform, heute)),
      },
    };
    logChange(neu, "ueben", "neu", `Runde ${runde.name} (Stufe ${runde.stufe}): ${runde.geloest} von ${runde.aufgaben.length} gelöst`);
    setRunde({ ...runde, ergebnis: erg });
  };

  // --- Modul (Vorgangsbeschreibung, Bericht): eigene Ansicht statt Runde ---
  if (runde?.typ === "modul") {
    if (runde.key === "bericht") return <BerichtText zurueck={rundeZu} />;
    if (runde.key === "wochendiktat") return <WochenDiktat zurueck={rundeZu} />;
    if (runde.key === "sdhauptschreiben") return <WochenDiktat art="hauptstadt" zurueck={rundeZu} />;
    if (runde.key === "sdprobetest") return <ProbeTest zurueck={rundeZu} feldStarten={feldStarten} />;
    if (runde.key === "aufgabenwoerter") return <Aufgabenwoerter zurueck={rundeZu} />;
    return <Vorgang zurueck={rundeZu} />;
  }

  // --- Ergebnis-Karte ---
  if (runde?.ergebnis) {
    const tag = heutigerTag(data.lernstand.lerntage, heute);
    return (
      <div data-test="runde-ergebnis">
        <div style={karte}>
          <h2 style={{ marginTop: 0 }}>Runde geschafft!</h2>
          <p><b>{runde.geloest} von {runde.aufgaben.length}</b> richtig · 🪙 +1 Münze (jetzt {data.lernstand.muenzen})</p>
          {runde.ergebnis.stufeNeu && <p style={{ color: T.ok }}>⭐ Stark – Stufe {runde.stufe + 1} ist freigeschaltet!</p>}
          {runde.ergebnis.krone && <p style={{ color: T.ok }}>👑 Krone! Du hast die höchste Stufe fehlerfrei gemeistert.</p>}
          {fokus.serie() >= 3 && (
            <p data-test="fokus-serie" style={{ color: T.ok }}>
              🔥 Fokus-Serie: <b>{fokus.serie()} Aufgaben am Stück</b>
              {fokus.serie() >= data.lernstand.fokusRekord ? " – dein Rekord!" : ` · Rekord: ${data.lernstand.fokusRekord}`}
            </p>
          )}
          <p style={{ color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
            Heute: {tag.missionen} Mini-Mission{tag.missionen === 1 ? "" : "en"}
            {tag.zielErreicht ? " · Tagesziel erreicht!" : ""}
            {lernspur(data.lernstand.lerntage, heute) > 1 ? ` · 🛤️ Lernspur: ${lernspur(data.lernstand.lerntage, heute)} Tage` : ""}
          </p>
          <button data-test="nochmal-knopf" onClick={() => starten(runde)} style={{ ...primaerKnopf, marginBottom: 8 }}>
            Noch eine Runde
          </button>
          <button data-test="zu-bereichen" onClick={rundeZu}
            style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700 }}>
            ← Andere Übung wählen
          </button>
        </div>
      </div>
    );
  }

  // --- Aufgaben-Karte ---
  if (runde) {
    const a = runde.aufgaben[runde.index];
    return (
      <div data-test="frage-karte">
        <div style={karte}>
          <div data-test="frage-fortschritt" role="img" aria-label={`Aufgabe ${runde.index + 1} von ${runde.aufgaben.length}`}
            style={{ display: "flex", gap: 4, marginBottom: 8 }}>
            {runde.aufgaben.map((_, i) => (
              <div key={i} style={{ flex: 1, height: 7, borderRadius: 4, background: i < runde.index ? "var(--ok)" : i === runde.index ? "var(--primaer)" : "var(--rand)" }} />
            ))}
          </div>
          <p style={{ margin: "0 0 2px", color: T.textLeise, fontSize: "var(--schrift-klein)", fontWeight: 700 }}>
            {runde.name} · Aufgabe {runde.index + 1} von {runde.aufgaben.length}
            {runde.pakete > 1 ? ` · Paket ${runde.paket}/${runde.pakete}` : ""} ·
            Stufe {runde.stufe}/{runde.stufenMax} ({STUFEN_NAMEN[runde.stufe]})
          </p>
          {runde.index === 0 && wozuSatz(runde.key) && (
            <p data-test="wozu-anker" style={{ margin: "2px 0 0", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
              🧭 <b>Wozu?</b> {wozuSatz(runde.key)}
            </p>
          )}
          {runde.index === 0 && modulAn(data, "plan") && KOMPASS_ORIGINAL[runde.key] && (() => {
            const o = KOMPASS_ORIGINAL[runde.key];
            // 📂 Liegt das passende Heft in der Dokumenten-Ablage? Dann öffnet
            // ein Tipp das Original direkt (entschlüsselt im Browser).
            const heftDok = data.doks.find((d) => d.kategorie === `kompass-${o.heft === "Deutsch" ? "deutsch" : "mathe"}`);
            return (
              <p data-test="original-hinweis" style={{ margin: "2px 0 0", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
                📄 <b>Am Original:</b> Kompass-Heft {o.heft}, Aufgabe{o.aufgaben.match(/^\d+$/) ? "" : "n"} {o.aufgaben} ({o.thema})
                {heftDok ? (
                  <>
                    {" – "}
                    <button data-test="original-dok"
                      onClick={() => dokHolen(heftDok.id).then((p) => tresor.dateiEntschluesseln(p)).then((b) => dokAnzeigen(b, heftDok.name)).catch(() => {})}
                      style={{ background: "transparent", color: T.primaer, padding: 0, minHeight: 0, height: "auto", fontWeight: 800, textDecoration: "underline" }}>
                      Heft öffnen
                    </button>
                  </>
                ) : " – liegt im Papier-Ordner."}
              </p>
            );
          })()}
          {runde.key === "zeit" && <ZeitStrahl />}

          {runde.typ === "mc" ? (
            <>
              {a.kontext && (runde.key === "lesen" || runde.key === "k2lesen" ? (
                // 🔍 Lese-Detektiv: große Schrift, viel Zeilenabstand, ein Satz je Zeile –
                // so verliert das Auge beim Zurückspringen nicht die Spur.
                <div data-test="frage-kontext" style={{ background: T.grund, borderRadius: T.radiusKlein, padding: "14px 16px", display: "grid", gap: 10 }}>
                  {(a.kontext.match(/[^.!?]+[.!?]*/g) || [a.kontext]).map((satz, i) => (
                    <p key={i} data-test="lese-satz" style={{ margin: 0, fontSize: "var(--schrift-gross)", lineHeight: 1.65, maxWidth: "26em" }}>
                      {satz.trim()}
                    </p>
                  ))}
                </div>
              ) : (
                <p data-test="frage-kontext" style={{ background: T.grund, borderRadius: T.radiusKlein, padding: "10px 12px" }}>{a.kontext}</p>
              ))}
              <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 0" }}>
                <p data-test="frage-text" style={{ flex: 1, fontSize: "var(--schrift-gross)", fontWeight: 700, margin: 0 }}>{a.f}</p>
                {vorleseArt !== "aus" && <VorleseKnopf test="vorlesen-frage" text={sprechText(a)} label="Frage vorlesen" />}
              </div>
              {a.bloecke && <ZahlenBloecke b={a.bloecke} />}
              {a.bild && <AufgabenBild b={a.bild} />}
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {runde.optionen[runde.index].map((o) => (
                  <div key={o} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button data-test="antwort-opt" data-richtig={o === a.r ? "1" : undefined}
                      disabled={beantwortet} onClick={() => antwortenMc(o)}
                      style={{
                        flex: 1, background: beantwortet && o === a.r ? "var(--ok)" : T.weich,
                        color: beantwortet && o === a.r ? "#fff" : T.text,
                        fontWeight: 700, textAlign: "left", padding: "0 14px",
                        opacity: beantwortet && o !== a.r && o !== runde.gewaehlt ? 0.6 : 1,
                      }}>
                      {o}
                    </button>
                    {vorleseArt !== "aus" && antwortenVorlesbar(runde.key) && <VorleseKnopf test="vorlesen-antwort" text={sprechSauber(o)} klein label={`Antwort vorlesen: ${o}`} />}
                  </div>
                ))}
              </div>
              {beantwortet && (
                <p data-test="feedback" style={{ color: antwortRichtig(a, runde.gewaehlt) ? T.ok : T.warn }}>
                  {antwortRichtig(a, runde.gewaehlt) ? "Richtig! 🌟 " : <>Fast! Richtig ist <b>{a.r}</b>. 💡 </>}{a.tipp}
                </p>
              )}
              {beantwortet && a.merkbild && <AufgabenBild b={a.merkbild} merk />}
            </>
          ) : runde.typ === "umstellen" ? (
            <>
              {a.art === "um" ? (
                <>
                  <p data-test="frage-text" style={{ margin: "10px 0 4px" }}>
                    Ausgangssatz: <b style={{ fontSize: "var(--schrift-gross)" }}>{umSatzText(a.teile, a.teile.map((_, i) => i))}</b>
                  </p>
                  <p style={{ margin: "0 0 10px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
                    Baue ihn <b>NEU</b> – das Prädikat (Verb) bleibt an <b>2. Stelle</b>.
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {a.teile.map((t2, i) => (
                      <button key={i} data-test="um-chip" data-i={i}
                        disabled={runde.fertig || runde.folge.includes(i)} onClick={() => umChip(i)}
                        style={{
                          background: runde.folge.includes(i) ? T.primaer : T.weich,
                          color: runde.folge.includes(i) ? T.primaerText : T.text,
                          fontWeight: 700, padding: "0 12px", whiteSpace: "nowrap",
                        }}>
                        {t2}
                      </button>
                    ))}
                  </div>
                  <p data-test="um-bau" style={{ background: T.grund, borderRadius: T.radiusKlein, padding: "10px 12px", minHeight: 24, fontWeight: 700 }}>
                    {runde.folge.length
                      ? (runde.fertig ? umSatzText(a.teile, runde.folge) : runde.folge.map((i) => a.teile[i]).join(" ") + " …")
                      : " "}
                  </p>
                  {!runde.fertig && runde.folge.length > 0 && (
                    <button data-test="um-reset" onClick={() => setRunde({ ...runde, folge: [], meldung: null })}
                      style={{ background: "transparent", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
                      🔄 Neu bauen
                    </button>
                  )}
                </>
              ) : (
                <>
                  <p data-test="frage-text" style={{ fontSize: "var(--schrift)", fontWeight: 700, margin: "10px 0" }}>
                    {runde.zoPhase === "zeit"
                      ? <>Tippe die <span style={{ color: "#c77800" }}>Zeitbestimmung</span> an! <span style={{ color: T.textLeise, fontWeight: 400 }}>(Wann?)</span></>
                      : <>Und jetzt: Tippe die <span style={{ color: "#1e6b34" }}>Ortsbestimmung</span> an! <span style={{ color: T.textLeise, fontWeight: 400 }}>(Wo?)</span></>}
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {a.teile.map((t2, i) => {
                      const zeitOk = runde.zoPhase === "ort" && i === a.zeit;
                      const ortOk = runde.fertig && a.ort !== null && i === a.ort;
                      return (
                        <button key={i} data-test="zo-chip" data-i={i} disabled={runde.fertig} onClick={() => zoChip(i)}
                          style={{
                            background: ortOk ? "#c9edcc" : zeitOk ? "#ffd9a0" : T.weich,
                            color: zeitOk || ortOk ? "#333" : T.text,
                            fontWeight: 700, padding: "0 12px", whiteSpace: "nowrap",
                          }}>
                          {t2}
                        </button>
                      );
                    })}
                  </div>
                  {runde.zoPhase === "ort" && !runde.fertig && (
                    <button data-test="zo-keine" onClick={zoKeine}
                      style={{ marginTop: 10, background: T.weich, color: T.text, fontWeight: 700 }}>
                      🚫 Keine da!
                    </button>
                  )}
                </>
              )}
              {runde.meldung && (
                <p data-test="feedback" style={{ color: runde.meldung.ok ? T.ok : T.warn }}>{runde.meldung.text}</p>
              )}
            </>
          ) : (
            <>
              <p data-test="frage-text" style={{ fontSize: "var(--schrift)", fontWeight: 700, margin: "10px 0" }}>{a.frage}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {a.woerter.map((w, i) => {
                  const gewaehlt = runde.auswahl.includes(i);
                  const istZiel = a.ziel.includes(i);
                  let hintergrund = gewaehlt ? T.primaer : T.weich;
                  let farbe = gewaehlt ? T.primaerText : T.text;
                  if (runde.geprueft) {
                    if (istZiel) { hintergrund = "var(--ok)"; farbe = "#fff"; }
                    else if (gewaehlt) { hintergrund = "var(--warn)"; farbe = "#fff"; }
                  }
                  return (
                    <button key={i} data-test="wort-chip" data-ziel={istZiel ? "1" : undefined}
                      disabled={!!runde.geprueft} onClick={() => wortToggle(i)}
                      style={{ background: hintergrund, color: farbe, fontWeight: 700, padding: "0 12px", fontSize: "var(--schrift-gross)", whiteSpace: "nowrap" }}>
                      {w}
                    </button>
                  );
                })}
              </div>
              {!runde.geprueft ? (
                <button data-test="pruefen-knopf" disabled={runde.auswahl.length === 0} onClick={tippenPruefen}
                  style={{ ...primaerKnopf, marginTop: 12, background: T.weich, color: T.text }}>
                  ✓ Prüfen
                </button>
              ) : (
                <p data-test="feedback" style={{ color: runde.geprueft.richtig ? T.ok : T.warn }}>
                  {runde.geprueft.richtig
                    ? "Richtig! 🌟 "
                    : <>Fast! Die Lösung ist <b>{a.loesung}</b> (grün markiert). 💡 </>}{a.tipp}
                </p>
              )}
            </>
          )}

          {runde.lehrer && (
            <div className="mut-dialog" data-test="lehrer-moment">
              <div className="mut-kopf">🧑‍🏫 <b>Lehrer-Moment</b> – jetzt bist DU dran!</div>
              <div className="bubble coach">
                {runde.lehrer.fertig
                  ? "Stark erklärt! Was du erklären kannst, sitzt doppelt."
                  : "Richtig! Jetzt sag mir LAUT, WARUM das stimmt – ich höre zu! 👂"}
              </div>
              {!runde.lehrer.fertig && (
                <button data-test="lehrer-fertig" className="bw-knopf mut-weiter"
                  onClick={() => setRunde({ ...runde, lehrer: { fertig: true } })}>
                  ✅ Hab ich erklärt
                </button>
              )}
            </div>
          )}

          {(() => {
            const falsch =
              runde.typ === "mc" ? (runde.gewaehlt !== null && !antwortRichtig(a, runde.gewaehlt))
              : runde.typ === "tippen" ? (runde.geprueft && !runde.geprueft.richtig)
              : (runde.meldung && !runde.meldung.ok && !runde.fertig);
            if (!modulAn(data, "ki") || !data.einstellungen.ki.erklaeren || !falsch) return null;
            const k = runde.ki;
            if (!k) {
              return (
                <button data-test="ki-erklaer-knopf" onClick={erklaerungHolen}
                  style={{ width: "100%", marginTop: 8, background: T.weich, color: T.text, fontWeight: 700 }}>
                  Erklär es mir anders
                </button>
              );
            }
            if (k.laden) return <p data-test="ki-laden" style={{ color: T.textLeise }}>Leo überlegt …</p>;
            if (k.fehler) {
              return (
                <p data-test="ki-fehler" style={{ color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
                  {k.fehler === "deckel" ? "Leos Erklär-Budget ist für diesen Monat aufgebraucht – der Tipp oben hilft dir weiter!"
                    : "Leo ist gerade nicht erreichbar – der Tipp oben hilft dir weiter!"}
                </p>
              );
            }
            return (
              <div className="mut-dialog" data-test="ki-erklaerung">
                <div className="mut-kopf">🦁 <b>Coach Leo</b> erklärt es anders
                  {/* Δ1: sichtbarer Fortschritt – das Kind sieht, wie viel noch kommt */}
                  <span data-test="ki-zaehler" style={{ float: "right", fontWeight: 700 }}>
                    {k.offen} von {k.blasen.length}
                  </span>
                </div>
                {k.blasen.slice(0, k.offen).map((b, i) => (
                  <div key={i} className="bubble coach" data-test="ki-blase">{b}</div>
                ))}
                {k.offen < k.blasen.length ? (
                  <button data-test="ki-weiter" className="bw-knopf mut-weiter"
                    onClick={() => setRunde({ ...runde, ki: { ...k, offen: k.offen + 1 } })}>
                    Weiter
                  </button>
                ) : (
                  <div className="bubble kind" data-test="ki-mach">👆 <b>Mach-Aufgabe:</b> {k.mach}</div>
                )}
              </div>
            );
          })()}

          <button data-test="weiter-knopf" disabled={!beantwortet} onClick={weiter}
            style={{ ...primaerKnopf, marginTop: 8 }}>
            {runde.index + 1 < runde.aufgaben.length ? "Weiter" : "Runde abschließen"}
          </button>
        </div>
        <button data-test="abbrechen" onClick={rundeZu}
          style={{ background: "transparent", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          ← Abbrechen (zählt nicht)
        </button>
      </div>
    );
  }

  // --- Bereichs-Wahl ---
  return (
    <div data-test="ueben-bereiche">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: T.abstand }}>
        {faecher.map((f) => (
          <button key={f.id} data-test={`ueben-fach-${f.id}`} onClick={() => { setFachId(f.id); setGruppe(null); }}
            style={{
              flex: "1 1 auto", fontWeight: 800, padding: "0 10px", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
              background: f.id === fachId ? T.primaer : T.weich,
              color: f.id === fachId ? T.primaerText : T.text,
            }}>
            <Icon name={FACH_ICON[f.id]} size={20} /> {f.name}
          </button>
        ))}
      </div>
      {fach.welten && !gruppe && (
        <div style={{ ...karte, paddingTop: 12, paddingBottom: 12 }}>
          <p style={{ margin: "0 0 8px", fontSize: "var(--schrift-klein)" }}>
            <b>Deine Übungs-Welt</b> <span style={{ color: T.textLeise }}>– für die Satz-Übungen (Subjekte bis Die 4 Fälle)</span>
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {/* Lieblings-Welten (aus dem Interessen-Picker) stehen vorn */}
            {[...THEMEN_WELTEN].sort((a, b) =>
              ((data.profil.interessen || []).includes(b.key) ? 1 : 0) - ((data.profil.interessen || []).includes(a.key) ? 1 : 0),
            ).map((w) => (
              <button key={w.key} data-test={`thema-${w.key}`}
                onClick={() => logChange({ ...data, einstellungen: { ...data.einstellungen, uebungsThema: w.key } },
                  "einstellungen", "geaendert", `Übungs-Welt: ${w.name}`)}
                style={{
                  flex: "1 1 auto", fontWeight: 700, padding: "0 12px", whiteSpace: "nowrap",
                  background: thema === w.key ? T.primaer : T.weich,
                  color: thema === w.key ? T.primaerText : T.text,
                }}>
                {w.emoji} {w.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {(() => {
        // Ein Bereichs-Knopf (unverändertes Aussehen, überall wiederverwendet)
        const bereichKnopf = (b) => {
          const fortschritt = data.lernstand.stufen[b.key];
          const stufe = b.typ === "modul" ? null
            : aktiveStufe(fortschritt, data.profil.klasse, fach.daten[b.key], stufenVorgabe(data.einstellungen, b.key));
          return (
            <button key={b.key} data-test={`bereich-${b.key}`} onClick={() => starten(b)}
              style={{ ...karte, width: "100%", textAlign: "left", display: "block", boxShadow: "var(--schatten)" }}>
              <b>{b.name}</b>
              <span style={{ float: "right", color: T.textLeise, fontSize: "var(--schrift-klein)", fontWeight: 700 }}>
                {istEmpfohlen(b.key, data.lernstand.einstufung, data.profil.schwerpunkte, klasse) ? "empfohlen · " : ""}
                {stufe === null ? "Üben + Schreiben" : <>Stufe {stufe}{fortschritt?.krone ? " · Krone" : ""}</>}
              </span>
            </button>
          );
        };
        // 🦁 Ein Knopf statt vieler: Leo nimmt den Bereich mit den wenigsten Runden.
        const wahl = leoWahl(fach.bereiche, data.lernstand.stufen);
        const leoKnopf = fach.bereiche.length > 1 && wahl && (
          <button data-test="leo-wahl" onClick={() => starten(wahl)}
            style={{ ...karte, width: "100%", textAlign: "left", display: "block", background: T.primaer, color: T.primaerText, border: "none" }}>
            <b style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><LeoMark size={24} /> Einfach loslegen – Leo wählt für dich</b>
            <span style={{ float: "right", fontSize: "var(--schrift-klein)", opacity: 0.9 }}>heute: {wahl.name}</span>
          </button>
        );
        if (!fach.gruppen) {
          return (<>{leoKnopf}{fach.bereiche.map(bereichKnopf)}</>);
        }
        if (gruppe && fach.gruppen.some((x) => x.key === gruppe)) {
          const g = fach.gruppen.find((x) => x.key === gruppe);
          return (
            <>
              <button data-test="gruppe-zurueck" onClick={() => setGruppe(null)}
                style={{ background: "transparent", color: T.textLeise, fontSize: "var(--schrift-klein)", paddingLeft: 0 }}>
                ← Alle Gruppen
              </button>
              <p style={{ margin: "4px 0 8px", fontWeight: 800 }}>{g.name}</p>
              {g.felder.map((key) => fach.bereiche.find((b) => b.key === key)).filter(Boolean).map(bereichKnopf)}
            </>
          );
        }
        // Übersicht: Leo-Knopf + 5 Gruppen – eine Ein-Feld-Gruppe startet sofort.
        return (
          <>
            {leoKnopf}
            {fach.gruppen.map((g) => {
              const felder = g.felder.map((key) => fach.bereiche.find((b) => b.key === key)).filter(Boolean);
              const kronen = felder.filter((b) => data.lernstand.stufen[b.key]?.krone).length;
              const empfohlen = felder.some((b) => istEmpfohlen(b.key, data.lernstand.einstufung, data.profil.schwerpunkte, klasse));
              return (
                <button key={g.key} data-test={`gruppe-${g.key}`}
                  onClick={() => (felder.length === 1 ? starten(felder[0]) : setGruppe(g.key))}
                  style={{ ...karte, width: "100%", textAlign: "left", display: "block", boxShadow: "var(--schatten)" }}>
                  <b>{g.name}</b>
                  <span style={{ float: "right", color: T.textLeise, fontSize: "var(--schrift-klein)", fontWeight: 700 }}>
                    {empfohlen ? "empfohlen · " : ""}
                    {felder.length === 1 ? "los geht’s!" : `${felder.length} Übungen`}{kronen > 0 ? ` · ${kronen} ${kronen === 1 ? "Krone" : "Kronen"}` : ""}
                  </span>
                </button>
              );
            })}
          </>
        );
      })()}
      <p style={{ color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
        Tipp: Eine fehlerfreie Runde schaltet die nächste Stufe frei – und jede
        Runde bringt eine Münze für die Spielhalle.
      </p>
    </div>
  );
}
