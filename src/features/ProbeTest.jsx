import { useState, useMemo } from "react";
import { useApp } from "../appContext.jsx";
import { PROBE_THEMEN, probetestErstellen, probetestAuswerten } from "../calc/probetest.js";
import { muenzenNachRunde, aufgabenZaehlen } from "../calc/lerntage.js";
import { missionsOpts } from "../calc/tagesform.js";

/* 📋 PROBETEST DEUTSCHLAND – wie eine Klassenarbeit:
   alle Punkte des Lernplans gemischt, während des Tests KEINE
   Rückmeldung (Antworten lassen sich bis zum Abgeben ändern).
   Danach: Auswertung je Lernplan-Punkt mit „Üben“-Knopf und die
   falschen Aufgaben mit Lösung und Merksatz. Keine Noten.
   Dazu eine Druckversion mit Lösungsblatt (die echte Arbeit ist auf Papier). */
export default function ProbeTest({ zurueck, feldStarten }) {
  const { data, logChange, T, heute } = useApp();
  const [nummer, setNummer] = useState(0); // „Neuer Probetest“ → andere Aufgaben
  const aufgaben = useMemo(() => probetestErstellen(`${heute}:${nummer}`), [heute, nummer]);
  // ansicht: "start" | "test" | "ergebnis" | "druck"
  const [ansicht, setAnsicht] = useState("start");
  const [index, setIndex] = useState(0);
  const [antworten, setAntworten] = useState({});
  const [ergebnis, setErgebnis] = useState(null);

  const karte = { background: T.karte, borderRadius: T.radius, padding: T.abstand, marginBottom: T.abstand };
  const primaer = { width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 700 };
  const weich = { background: T.weich, color: T.text, fontWeight: 700 };
  const leise = { color: T.textLeise, fontSize: "var(--schrift-klein)" };

  const beginnen = () => { setAntworten({}); setIndex(0); setErgebnis(null); setAnsicht("test"); };
  const neuerTest = () => { setNummer((n) => n + 1); setAnsicht("start"); setErgebnis(null); setAntworten({}); };
  const waehlen = (nr, wert) => setAntworten((a) => ({ ...a, [nr]: wert }));
  const offen = aufgaben.filter((a) => !String(antworten[a.nr] ?? "").trim()).length;

  const abgeben = () => {
    const erg = probetestAuswerten(aufgaben, antworten);
    logChange(
      {
        ...data,
        lernstand: {
          ...data.lernstand,
          muenzen: muenzenNachRunde(data.lernstand.muenzen),
          lerntage: aufgabenZaehlen(data.lernstand.lerntage, heute, erg.punkte, missionsOpts(data.einstellungen, data.lernstand.tagesform, heute)),
        },
      },
      "ueben", "neu", `Probetest Deutschland: ${erg.punkte} von ${erg.max} richtig`,
    );
    setErgebnis(erg);
    setAnsicht("ergebnis");
    window.scrollTo?.(0, 0);
  };

  const drucken = () => {
    document.body.setAttribute("data-druck", "1");
    const fertig = () => { document.body.removeAttribute("data-druck"); window.removeEventListener("afterprint", fertig); };
    window.addEventListener("afterprint", fertig);
    window.print();
  };

  /* ---------- Start ---------- */
  if (ansicht === "start") {
    return (
      <div data-test="probetest">
        <div style={karte}>
          <h2 style={{ margin: "0 0 6px" }}>📋 Probetest Deutschland</h2>
          <p style={{ margin: "0 0 10px" }}>
            So übst du für die Arbeit: <b>{aufgaben.length} Aufgaben</b> zu allen Punkten des Lernplans – gemischt wie in einer echten Arbeit.
            Dauer: etwa 15 Minuten.
          </p>
          <div style={{ background: T.grund, borderRadius: T.radiusKlein, padding: "8px 12px", marginBottom: 10 }}>
            <p style={{ margin: "0 0 4px", fontWeight: 700 }}>Das kommt dran:</p>
            <p data-test="probe-themen" style={{ margin: 0, lineHeight: 1.6 }}>{PROBE_THEMEN.map((t) => t.name).join(" · ")}</p>
          </div>
          <p style={{ ...leise, margin: "0 0 12px" }}>
            Wie in der Arbeit siehst du erst am Ende, was richtig war. Bis zum Abgeben kannst du jede Antwort noch ändern.
          </p>
          <button data-test="probe-start" onClick={beginnen} style={{ ...primaer, marginBottom: 8 }}>Test starten</button>
          <button data-test="probe-druckansicht" onClick={() => setAnsicht("druck")} style={{ ...weich, width: "100%" }}>🖨️ Test zum Ausdrucken</button>
        </div>
        <button data-test="probe-zurueck" onClick={zurueck} style={{ ...weich, width: "100%" }}>← Zurück</button>
      </div>
    );
  }

  /* ---------- Druckversion mit Lösungsblatt ---------- */
  if (ansicht === "druck") {
    return (
      <div data-test="probetest">
        <div style={karte} className="kein-druck">
          <h3 style={{ marginTop: 0 }}>Test zum Ausdrucken</h3>
          <p>Das Kind löst den Test auf Papier – das Lösungsblatt kommt auf eine eigene Seite. Danach zusammen nachsehen.</p>
          <button data-test="probe-drucken" onClick={drucken} style={{ ...primaer, marginBottom: 8 }}>Jetzt drucken</button>
          <button data-test="probe-druck-zurueck" onClick={() => setAnsicht("start")} style={{ ...weich, width: "100%" }}>← Zurück</button>
          <p style={{ ...leise, marginBottom: 0 }}>Tipp: Im Druckfenster kannst du auch „Als PDF speichern“ wählen.</p>
        </div>
        <div style={karte} className="vg-druck" data-test="probe-blatt">
          <h3 style={{ margin: "0 0 4px" }}>📋 Probetest: Deutschland</h3>
          <p style={{ color: T.textLeise, margin: "0 0 10px" }}>Name: ______________________&nbsp;&nbsp;Datum: ____________&nbsp;&nbsp;Punkte: ____ von {aufgaben.length}</p>
          <p style={{ margin: "0 0 10px", fontSize: "var(--schrift-klein)" }}>Kreuze die richtige Antwort an. Bei den Hauptstädten: Schreibe die Stadt sauber auf die Linie.</p>
          {aufgaben.map((a) => (
            <div key={a.nr} style={{ breakInside: "avoid", marginBottom: 10 }}>
              <p style={{ margin: "0 0 3px" }}><b>{a.nr}.</b> {a.kontext ? <i>{a.kontext} </i> : null}{a.f}</p>
              {a.typ === "mc"
                ? a.optionen.map((o) => <p key={o} style={{ margin: "2px 0 2px 18px" }}><span className="vg-kasten" />{o}</p>)
                : <div className="vg-zeile" style={{ marginLeft: 18, maxWidth: 320 }} />}
            </div>
          ))}
          <div className="pt-seitenumbruch" data-test="probe-loesungen">
            <h3 style={{ margin: "16px 0 6px" }}>✅ Lösungen</h3>
            {aufgaben.map((a) => (
              <p key={a.nr} style={{ margin: "2px 0", breakInside: "avoid" }}>
                <b>{a.nr}.</b> {a.r} <span style={{ color: T.textLeise }}>– {a.themaName}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Auswertung ---------- */
  if (ansicht === "ergebnis" && ergebnis) {
    return (
      <div data-test="probetest">
        <div data-test="probe-ergebnis" style={karte}>
          <h2 style={{ margin: "0 0 6px" }}>{ergebnis.stufe.titel}</h2>
          <p data-test="probe-punkte" style={{ margin: "0 0 6px", fontSize: "1.3em" }}><b>{ergebnis.punkte} von {ergebnis.max}</b> richtig · +1 Münze 🪙</p>
          <p style={{ margin: "0 0 12px" }}>{ergebnis.stufe.text}</p>
          <p style={{ margin: "0 0 6px", fontWeight: 700 }}>So sieht es bei den Lernplan-Punkten aus:</p>
          {ergebnis.themen.map((t) => {
            const voll = t.punkte === t.max;
            return (
              <div key={t.key} data-test={`probe-thema-${t.key}`}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--rand)" }}>
                <span aria-hidden="true" style={{ fontSize: 20 }}>{voll ? "✅" : "🔁"}</span>
                <span style={{ flex: 1 }}><b>{t.name}</b><br /><span style={leise}>{t.punkte} von {t.max}</span></span>
                {!voll && feldStarten && (
                  <button data-test={`probe-ueben-${t.key}`} onClick={() => feldStarten(t.feld)}
                    style={{ ...weich, padding: "0 12px" }}>Üben</button>
                )}
              </div>
            );
          })}
        </div>
        {ergebnis.falsch.length > 0 && (
          <div data-test="probe-falsch" style={karte}>
            <h3 style={{ margin: "0 0 8px" }}>Das schauen wir uns noch einmal an</h3>
            {ergebnis.falsch.map((e) => (
              <div key={e.nr} style={{ background: T.grund, borderRadius: T.radiusKlein, padding: "8px 12px", marginBottom: 8 }}>
                <p style={{ margin: "0 0 4px" }}><b>{e.nr}.</b> {e.f}</p>
                <p style={{ margin: "0 0 2px" }}>Deine Antwort: <span style={{ color: "var(--warn)", fontWeight: 700 }}>{String(e.antwort).trim() || "– keine –"}</span></p>
                <p style={{ margin: "0 0 4px" }}>Richtig: <b style={{ color: T.ok }}>{e.r}</b></p>
                {e.tipp && <p style={{ ...leise, margin: 0 }}>💡 {e.tipp}</p>}
              </div>
            ))}
          </div>
        )}
        <button data-test="probe-neu" onClick={neuerTest} style={{ ...primaer, marginBottom: 8 }}>Neuer Probetest (andere Aufgaben)</button>
        <button data-test="probe-fertig" onClick={zurueck} style={{ ...weich, width: "100%" }}>Fertig</button>
      </div>
    );
  }

  /* ---------- Test: eine Aufgabe ---------- */
  const a = aufgaben[index];
  const wert = antworten[a.nr] ?? "";
  const letzte = index === aufgaben.length - 1;
  return (
    <div data-test="probetest">
      <div data-test="probe-karte" style={karte}>
        <div role="img" aria-label={`Aufgabe ${index + 1} von ${aufgaben.length}`} style={{ display: "flex", gap: 3, marginBottom: 8 }}>
          {aufgaben.map((x, i) => (
            <div key={x.nr} style={{
              flex: 1, height: 7, borderRadius: 4,
              background: i === index ? "var(--primaer)" : String(antworten[x.nr] ?? "").trim() ? "var(--see)" : "var(--rand)",
              opacity: i === index || !String(antworten[x.nr] ?? "").trim() ? 1 : 0.45,
            }} />
          ))}
        </div>
        <p data-test="probe-fortschritt" style={{ ...leise, margin: "0 0 8px", fontWeight: 700 }}>
          Aufgabe {index + 1} von {aufgaben.length} · {a.themaName}
        </p>
        {a.kontext && <p style={{ margin: "0 0 8px", fontStyle: "italic", color: T.textLeise }}>{a.kontext}</p>}
        <p data-test="probe-frage" style={{ margin: "0 0 12px", fontSize: "1.2em", fontWeight: 800 }}>{a.f}</p>
        {a.typ === "mc" ? (
          <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
            {a.optionen.map((o) => (
              <button key={o} data-test="probe-option" data-richtig={o === a.r ? "1" : undefined} aria-pressed={wert === o} onClick={() => waehlen(a.nr, o)}
                style={{
                  textAlign: "left", padding: "10px 14px", fontWeight: 700,
                  background: wert === o ? T.primaer : T.weich, color: wert === o ? T.primaerText : T.text,
                }}>
                {o}
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); if (!letzte) setIndex(index + 1); }}>
            <input key={a.nr} data-test="probe-eingabe" type="text" value={wert} autoFocus
              onChange={(e) => waehlen(a.nr, e.target.value)}
              autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} aria-label="Die Hauptstadt schreiben"
              style={{ width: "100%", fontSize: "1.4em", padding: "10px 12px", borderRadius: T.radiusKlein, border: "2px solid var(--rand)", marginBottom: 12, boxSizing: "border-box" }} />
          </form>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <button data-test="probe-vorher" disabled={index === 0} onClick={() => setIndex(index - 1)} style={{ ...weich, flex: 1 }}>← Zurück</button>
          {!letzte && <button data-test="probe-weiter" onClick={() => setIndex(index + 1)} style={{ ...primaer, flex: 2 }}>Weiter →</button>}
        </div>
        {letzte && (
          <div style={{ marginTop: 12 }}>
            {offen > 0 && (
              <p data-test="probe-offen" style={{ margin: "0 0 8px", color: T.warn }}>
                Noch {offen} {offen === 1 ? "Aufgabe" : "Aufgaben"} ohne Antwort. Du kannst trotzdem abgeben.
              </p>
            )}
            <button data-test="probe-abgeben" onClick={abgeben} style={primaer}>Abgeben und auswerten</button>
          </div>
        )}
      </div>
      <button data-test="probe-abbrechen" onClick={() => setAnsicht("start")} style={{ ...weich, width: "100%" }}>Test abbrechen</button>
    </div>
  );
}
