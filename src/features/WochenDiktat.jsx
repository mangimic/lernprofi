import { useState, useRef, useEffect } from "react";
import { useApp } from "../appContext.jsx";
import {
  WOCHE_TITEL, WOCHEN_TAGE, WOCHENWOERTER, diktatListe, diktatPruefen, diktatVergleich, diktatSprechText, satzMitLuecke,
} from "../calc/aufgaben/wochenwoerter.js";
import { rngAusSeed } from "../calc/rng.js";
import { vorlesbar, vorlesen, vorleseStopp } from "../vorlesen.js";
import { muenzenNachRunde, aufgabenZaehlen } from "../calc/lerntage.js";
import { missionsOpts } from "../calc/tagesform.js";
import { HAUPTSTAEDTE, HAUPTSTADT_BLAETTER } from "../calc/aufgaben/deutschland.js";
import { vonLand } from "../calc/probetest.js";
import VorleseKnopf from "./VorleseKnopf.jsx";

/* 🔊 DIKTAT (Schreib-Training mit Prüfung) – zwei Arten:
   „woche“: Diktat der Woche. Das Gerät liest Wort – Satz – Wort vor.
   Ohne Sprachausgabe liest ein Erwachsener vor (Wort hinter einem Knopf).
   „hauptstadt“: Hauptstädte schreiben wie auf dem Arbeitsblatt –
   das Bundesland steht da, das Kind schreibt die Hauptstadt; auf Wunsch
   hilft das Kästchen mit den Städten des Blatts.
   Beide: Das Kind tippt, die App prüft (Groß/klein zählt). Falsche
   Wörter kommen am Ende der Runde noch einmal dran, bis alle sitzen.
   Eine geschaffte Runde bringt 1 Münze. */
const ARTEN = {
  woche: {
    titel: "🔊 Diktat der Woche", woerter: WOCHENWOERTER, gruppen: WOCHEN_TAGE, vorlesen: true,
    liste: WOCHE_TITEL, frage: satzMitLuecke, start: "Diktat starten", protokoll: "Diktat der Woche",
  },
  hauptstadt: {
    titel: "✍️ Hauptstädte schreiben", woerter: HAUPTSTAEDTE, gruppen: HAUPTSTADT_BLAETTER, vorlesen: false, kaestchen: true,
    intro: "Wie auf dem Arbeitsblatt: Das Bundesland steht da – du schreibst die Hauptstadt. Achte auf jeden Buchstaben!",
    liste: "Alle Bundesländer und Hauptstädte", frage: (w) => `Wie heißt die Hauptstadt ${vonLand(w.land)}?`,
    zeile: (w) => `${w.land}: ${w.wort}`, start: "Los geht's", protokoll: "Hauptstädte schreiben",
  },
};

export default function WochenDiktat({ zurueck, art = "woche" }) {
  const cfg = ARTEN[art] || ARTEN.woche;
  const { data, logChange, T, heute } = useApp();
  const [tag, setTag] = useState(null); // null = alle Wörter
  // Runde: { stapel: [wort], index, eingabe, geprueft: null|{richtig,hinweis,vergleich}, ersterVersuch: Set, wackel: Set, fertig }
  const [runde, setRunde] = useState(null);
  const [erwachsenOffen, setErwachsenOffen] = useState(false);
  const [kaestchenOffen, setKaestchenOffen] = useState(false);
  const eingabeRef = useRef(null);
  const ton = cfg.vorlesen && vorlesbar();

  const karte = { background: T.karte, borderRadius: T.radius, padding: T.abstand, marginBottom: T.abstand };
  const primaer = { width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 700 };
  const weich = { background: T.weich, color: T.text, fontWeight: 700 };

  const w = runde && !runde.fertig ? runde.stapel[runde.index] : null;

  // Neues Wort: vorlesen (nach einer Nutzer-Geste klappt das auch auf dem iPad) und Eingabe fokussieren
  useEffect(() => {
    if (!w) return undefined;
    setErwachsenOffen(false);
    setKaestchenOffen(false);
    const t = setTimeout(() => { if (ton) vorlesen(diktatSprechText(w)); eingabeRef.current?.focus(); }, 250);
    return () => { clearTimeout(t); vorleseStopp(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runde?.index, runde?.stapel?.length]);

  const starten = () => {
    const rng = rngAusSeed(`${heute}:diktat:${tag || "alle"}:${Math.random()}`);
    setRunde({ stapel: diktatListe(tag, rng, cfg.woerter), index: 0, eingabe: "", geprueft: null, falschGehabt: [], gesamt: 0, fertig: false });
  };

  const pruefen = () => {
    const erg = diktatPruefen(runde.eingabe, w.wort);
    setRunde({
      ...runde,
      geprueft: { ...erg, vergleich: erg.richtig ? null : diktatVergleich(runde.eingabe, w.wort) },
      falschGehabt: erg.richtig || runde.falschGehabt.includes(w.wort) ? runde.falschGehabt : [...runde.falschGehabt, w.wort],
    });
  };

  const weiter = () => {
    // Falsch geschriebene Wörter wandern ans Ende des Stapels – sie kommen noch einmal dran
    const stapel = runde.geprueft.richtig ? runde.stapel : [...runde.stapel, w];
    const index = runde.index + 1;
    if (index >= stapel.length) {
      const anzahl = new Set(runde.stapel.map((x) => x.wort)).size;
      logChange(
        {
          ...data,
          lernstand: {
            ...data.lernstand,
            muenzen: muenzenNachRunde(data.lernstand.muenzen),
            lerntage: aufgabenZaehlen(data.lernstand.lerntage, heute, anzahl, missionsOpts(data.einstellungen, data.lernstand.tagesform, heute)),
          },
        },
        "ueben", "neu", `${cfg.protokoll}: ${anzahl - runde.falschGehabt.length} von ${anzahl} beim ersten Versuch richtig`,
      );
      setRunde({ ...runde, stapel, fertig: true, anzahl });
      return;
    }
    setRunde({ ...runde, stapel, index, eingabe: "", geprueft: null });
  };

  /* ---------- Start: Auswahl ---------- */
  if (!runde) {
    return (
      <div data-test="wochendiktat">
        <div style={karte}>
          <h2 style={{ margin: "0 0 6px" }}>{cfg.titel}</h2>
          <p style={{ margin: "0 0 10px", color: T.textLeise }}>
            {cfg.intro ? cfg.intro : ton
              ? "Hör gut zu: Das Wort wird vorgelesen, dann ein Satz, dann noch einmal das Wort. Schreib das Wort – auf Groß und klein achten!"
              : "Lass dir die Wörter von einem Erwachsenen vorlesen und tippe sie ein. Achte auf Groß und klein!"}
          </p>
          <p style={{ margin: "0 0 6px", fontWeight: 700 }}>Welche Wörter?</p>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
            {[null, ...cfg.gruppen].map((t) => (
              <button key={t || "alle"} data-test={`diktat-tag-${t || "alle"}`} onClick={() => setTag(t)}
                style={{ flex: "1 0 auto", padding: "0 12px", fontWeight: 700, background: tag === t ? T.primaer : T.weich, color: tag === t ? T.primaerText : T.text }}>
                {t || `Alle ${cfg.woerter.length}`}
              </button>
            ))}
          </div>
          <button data-test="diktat-start" onClick={starten} style={primaer}>{cfg.start}</button>
        </div>
        <details style={karte}>
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>{cfg.liste} ansehen</summary>
          {cfg.gruppen.map((t) => (
            <p key={t} style={{ margin: "8px 0 0" }}>
              <b>{t}:</b> {cfg.woerter.filter((x) => x.tag === t).map((x) => (cfg.zeile ? cfg.zeile(x) : x.wort)).join(" · ")}
            </p>
          ))}
        </details>
        <button data-test="diktat-zurueck" onClick={zurueck} style={{ ...weich, width: "100%" }}>← Zurück</button>
      </div>
    );
  }

  /* ---------- Ergebnis ---------- */
  if (runde.fertig) {
    const sicher = runde.anzahl - runde.falschGehabt.length;
    return (
      <div data-test="wochendiktat">
        <div data-test="diktat-ergebnis" style={karte}>
          <h2 style={{ margin: "0 0 8px" }}>{runde.falschGehabt.length === 0 ? "🏆 Alles richtig!" : "✅ Geschafft – alle Wörter sitzen jetzt!"}</h2>
          <p style={{ margin: "0 0 8px" }}><b>{sicher} von {runde.anzahl}</b> Wörtern gleich beim ersten Versuch richtig. +1 Münze 🪙</p>
          {runde.falschGehabt.length > 0 && (
            <div data-test="diktat-wackel" style={{ background: T.weich, borderRadius: T.radiusKlein, padding: 10, marginBottom: 10 }}>
              <p style={{ margin: "0 0 4px", fontWeight: 700 }}>Diese Wörter üben wir noch einmal:</p>
              <p style={{ margin: 0, fontSize: "1.15em", letterSpacing: 0.5 }}>{runde.falschGehabt.join(" · ")}</p>
              <p style={{ margin: "6px 0 0", fontSize: "var(--schrift-klein)", color: T.textLeise }}>Tipp: Schreib sie dreimal mit der Hand ins Heft – Silbe für Silbe mitsprechen.</p>
            </div>
          )}
          <button data-test="diktat-nochmal" onClick={starten} style={{ ...primaer, marginBottom: 8 }}>Noch eine Runde</button>
          <button data-test="diktat-fertig" onClick={zurueck} style={{ ...weich, width: "100%" }}>Fertig</button>
        </div>
      </div>
    );
  }

  /* ---------- Ein Wort ---------- */
  const g = runde.geprueft;
  const offen = runde.stapel.length - runde.index;
  return (
    <div data-test="wochendiktat">
      <div data-test="diktat-karte" style={karte}>
        <p style={{ margin: "0 0 8px", fontSize: "var(--schrift-klein)", color: T.textLeise }}>
          Wort {runde.index + 1} · noch {offen} {offen === 1 ? "Wort" : "Wörter"}{runde.index >= new Set(runde.stapel.map((x) => x.wort)).size ? " · Wiederholung" : ""}
        </p>
        {cfg.vorlesen ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              {ton && <VorleseKnopf text={diktatSprechText(w)} test="diktat-vorlesen" label="Noch einmal vorlesen" />}
              <p style={{ margin: 0, flex: 1 }}>{ton ? "Noch einmal hören? Tipp auf den Lautsprecher." : "Ein Erwachsener liest das Wort vor."}</p>
            </div>
            <p data-test="diktat-satz" style={{ margin: "0 0 10px", fontStyle: "italic", color: T.textLeise }}>{cfg.frage(w)}</p>
          </>
        ) : (
          <p data-test="diktat-satz" style={{ margin: "0 0 12px", fontSize: "1.25em", fontWeight: 800 }}>{cfg.frage(w)}</p>
        )}
        <form onSubmit={(e) => { e.preventDefault(); if (!g && runde.eingabe.trim()) pruefen(); else if (g) weiter(); }}>
          <input ref={eingabeRef} data-test="diktat-eingabe" type="text" value={runde.eingabe} disabled={!!g}
            onChange={(e) => setRunde({ ...runde, eingabe: e.target.value })}
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} aria-label="Das Wort schreiben"
            style={{ width: "100%", fontSize: "1.5em", padding: "10px 12px", borderRadius: T.radiusKlein, border: `2px solid ${g ? (g.richtig ? "var(--ok)" : "var(--warn)") : "var(--rand)"}`, marginBottom: 10, boxSizing: "border-box" }} />
          {!g && (
            <button data-test="diktat-pruefen" type="submit" disabled={!runde.eingabe.trim()} style={primaer}>Prüfen</button>
          )}
          {g && (
            <div data-test="diktat-feedback" className={`spiel-feedback ${g.richtig ? "ok" : "tip"}`} style={{ borderRadius: T.radiusKlein, padding: 12, marginBottom: 10 }}>
              {g.richtig ? (
                <p style={{ margin: 0, fontWeight: 700 }}>Richtig! 🌟 <span style={{ fontWeight: 400 }}>{w.regel}</span></p>
              ) : (
                <>
                  <p style={{ margin: "0 0 6px", fontWeight: 700 }}>{g.hinweis || "Noch nicht ganz. So schreibt man es:"}</p>
                  <p data-test="diktat-richtig" style={{ margin: "0 0 6px", fontSize: "1.6em", letterSpacing: 1 }}>
                    {g.vergleich.map((b, i) => (
                      <span key={i} style={b.ok ? undefined : { color: "var(--warn)", fontWeight: 800, textDecoration: "underline" }}>{b.z}</span>
                    ))}
                  </p>
                  <p style={{ margin: 0 }}>{w.regel}</p>
                  <p style={{ margin: "6px 0 0", fontSize: "var(--schrift-klein)", color: T.textLeise }}>Das Wort kommt am Ende noch einmal dran.</p>
                </>
              )}
            </div>
          )}
          {g && <button data-test="diktat-weiter" type="submit" style={primaer}>Weiter</button>}
        </form>
        {cfg.vorlesen && !ton && !g && (
          <div style={{ marginTop: 10 }}>
            <button data-test="diktat-erwachsen" onClick={() => setErwachsenOffen(!erwachsenOffen)} style={{ ...weich, width: "100%" }}>
              {erwachsenOffen ? "Wort verstecken" : "Für Erwachsene: Wort zum Vorlesen zeigen"}
            </button>
            {erwachsenOffen && <p data-test="diktat-wort-erwachsen" style={{ margin: "8px 0 0", textAlign: "center", fontSize: "1.3em", fontWeight: 800 }}>{w.wort}</p>}
          </div>
        )}
        {cfg.kaestchen && !g && (
          <div style={{ marginTop: 10 }}>
            <button data-test="diktat-kaestchen" onClick={() => setKaestchenOffen(!kaestchenOffen)} style={{ ...weich, width: "100%" }}>
              {kaestchenOffen ? "Kästchen verstecken" : "Hilfe: Kästchen mit den Städten zeigen"}
            </button>
            {kaestchenOffen && (
              <p data-test="diktat-kaestchen-inhalt" style={{ margin: "8px 0 0", padding: 10, border: `2px solid ${T.text}`, borderRadius: 999, textAlign: "center", lineHeight: 1.8 }}>
                {cfg.woerter.filter((x) => x.tag === w.tag).map((x) => x.wort).sort((a, b) => a.localeCompare(b, "de")).join(" · ")}
              </p>
            )}
          </div>
        )}
      </div>
      <button data-test="diktat-abbrechen" onClick={() => setRunde(null)} style={{ ...weich, width: "100%" }}>← Abbrechen</button>
    </div>
  );
}
