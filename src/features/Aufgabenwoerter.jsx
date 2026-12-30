import { useEffect, useState } from "react";
import { useApp } from "../appContext.jsx";
import { LeoMark } from "./Icon.jsx";
import VorleseKnopf from "./VorleseKnopf.jsx";
import {
  AUFGABENWOERTER, AW_ARTEN, AW_RUNDE, AW_STERNE, AW_THEMEN, aufgabenwort, awWorte, awWill, awAntworten, awRunde, awStand,
  awNachRunde, awSterne, awNaechster, awTrickGesehen, awKarteZiehen, awThemaWuerfeln, awKarteFertig,
} from "../calc/aufgabenwoerter.js";
import { rngAusSeed } from "../calc/rng.js";
import { muenzenNachRunde, aufgabenZaehlen } from "../calc/lerntage.js";
import { missionsOpts } from "../calc/tagesform.js";

/* 🗝️ CODE-KNACKER (Aufgabenwörter) – Was verlangt die Aufgabe?
   Das Aufgabenwort ist der Code. EIN Startknopf führt durch die Aufträge:
   0 Pizza-Trick: alle fünf Wörter am selben Thema, zum Mitmachen
   1 Code finden: Wort antippen, dann „Was will der Code?“
   2 Antwort prüfen: alle drei stimmen, eine tut, was der Code will
   3 Karte und Würfel: frei antworten, selbst prüfen, Beispiel ansehen
   Kurz (5 Schlösser), zweiter Versuch, 1 Münze je Auftrag, Sterne bleiben.
   Auftrag 3 bewertet nichts und speichert keinen Text. Kein Zeitdruck. */

const AUFTRAEGE = [
  { nr: 0, name: "Der Pizza-Trick", symbol: "🍕", umfang: "5-mal tippen" },
  { nr: 1, name: "Code finden", symbol: "🔎", umfang: `${AW_RUNDE} Schlösser` },
  { nr: 2, name: "Antwort prüfen", symbol: "🕵️", umfang: `${AW_RUNDE} Schlösser` },
  { nr: 3, name: "Karte und Würfel", symbol: "🎲", umfang: "1 Karte" },
];
const frisch = () => rngAusSeed(`${Math.random()}`);

/** Das Wort mit seiner festen Farbe und seinem Symbol. */
function Schild({ wort, gross, children }) {
  const w = aufgabenwort(wort);
  return (
    <div style={{ borderLeft: `8px solid ${w.farbe}`, background: "var(--grund)", borderRadius: "var(--radius-klein)", padding: gross ? 16 : "10px 12px" }}>
      <div style={{ fontWeight: 900, fontSize: gross ? "var(--schrift-titel)" : "1.15em", lineHeight: 1.2 }}>
        <span aria-hidden="true">{w.symbol}</span> {w.wort}
      </div>
      {children}
    </div>
  );
}

/** Was ist JETZT zu tun? Eine kurze Anweisung, auf Wunsch vorgelesen. */
function Anweisung({ children, lesen }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 12px" }}>
      <p data-test="aw-anweisung" style={{ margin: 0, flex: 1, fontWeight: 900, fontSize: "1.15em", lineHeight: 1.3 }}>{children}</p>
      <VorleseKnopf text={lesen} test="aw-vorlesen" />
    </div>
  );
}

/** Fünf Schlösser: zeigt den Weg, jedes gelöste springt auf. */
function Schloesser({ offen, von }) {
  return (
    <div role="img" aria-label={`${offen} von ${von} Schlössern offen`} style={{ display: "flex", justifyContent: "center", gap: 10, margin: "0 0 14px" }}>
      {Array.from({ length: von }, (_, i) => (
        <span key={i} data-test="aw-schloss" data-offen={i < offen ? "1" : undefined} style={{
          display: "grid", placeItems: "center", width: 46, height: 46, borderRadius: "50%", fontSize: 22,
          background: i < offen ? "color-mix(in srgb, var(--ok) 25%, var(--karte))" : "var(--weich)",
          border: `3px solid ${i < offen ? "var(--ok)" : i === offen ? "var(--akzent)" : "transparent"}`,
          animation: i === offen - 1 ? "bubbleIn 0.3s ease" : undefined,
        }}>{i < offen ? "🔓" : "🔒"}</span>
      ))}
    </div>
  );
}

const Sterne = ({ n }) => <span role="img" aria-label={`${n} von ${AW_STERNE} Sternen`} style={{ letterSpacing: 2, whiteSpace: "nowrap" }}>{"⭐".repeat(n)}<span style={{ opacity: 0.3, filter: "grayscale(1)" }}>{"⭐".repeat(AW_STERNE - n)}</span></span>;

function Beispiel({ w }) {
  return (
    <>
      <p style={{ margin: "6px 0 10px", fontWeight: 800, fontSize: "1.1em" }}>{w.kurz}</p>
      <p style={{ margin: 0 }}>So antwortest du: <b>„{w.trick.antwort}“</b></p>
    </>
  );
}

function Feedback({ ok, children }) {
  return <div data-test="aw-feedback" role="status" className={`spiel-feedback ${ok ? "ok" : "tip"}`}>{children}</div>;
}

/** Drei Antworten zur Wahl mit zweitem Versuch. fertig(ok) = beim ersten Versuch richtig. */
function Auswahl({ optionen, test, hinweis, loesung, fertig }) {
  const [falsch, setFalsch] = useState([]); // angetippte falsche Optionen
  const [richtig, setRichtig] = useState(false);
  const ende = richtig || falsch.length >= 2;
  const waehle = (o) => {
    if (o.richtig) { setRichtig(true); fertig(falsch.length === 0); return; }
    setFalsch([...falsch, o]);
    if (falsch.length === 1) fertig(false);
  };
  return (
    <>
      <div style={{ display: "grid", gap: 10 }}>
        {optionen.filter((o) => !ende || o.richtig).map((o) => {
          const war = falsch.includes(o), zeigen = ende && o.richtig;
          return (
            <button key={o.text} data-test={test} data-richtig={o.richtig ? "1" : undefined} disabled={ende || war} onClick={() => waehle(o)}
              style={{
                textAlign: "left", padding: "12px 14px", fontWeight: 700, lineHeight: 1.4, background: "var(--grund)", color: "var(--text)",
                border: `3px solid ${zeigen ? "var(--ok)" : war ? "var(--warn)" : "var(--rand)"}`, opacity: war ? 0.6 : 1,
              }}>{zeigen ? "✓ " : ""}{o.symbol ? <span aria-hidden="true" style={{ fontSize: "1.3em", marginRight: 8 }}>{o.symbol}</span> : null}{o.text}</button>
          );
        })}
      </div>
      {!ende && falsch.length > 0 && <Feedback ok={false}>{hinweis(falsch[falsch.length - 1])}</Feedback>}
      {ende && <Feedback ok={richtig}>{loesung(richtig)}</Feedback>}
    </>
  );
}

/* ---------- Auftrag 0: der Trick zum Mitmachen ---------- */
function Trick({ wort, fertig }) {
  const w = aufgabenwort(wort);
  const [auf, setAuf] = useState(false);
  return (
    <div data-test="aw-trick">
      <Anweisung lesen={w.trick.frage}>{auf ? "Geknackt! Das will der Code:" : "Tippe auf das Code-Wort."}</Anweisung>
      <p style={{ margin: "0 0 14px", fontSize: "1.3em", fontWeight: 800, lineHeight: 1.8 }}>
        {awWorte({ aufgabe: w.trick.frage, aufgabenwort: wort }).map((t, i) => (
          <span key={i}>{i > 0 && " "}{t.ziel ? (
            <button data-test="aw-codewort" disabled={auf} onClick={() => { setAuf(true); fertig(); }} style={{
              padding: "0 12px", fontSize: "1em", fontWeight: 900, color: "var(--text)", background: "var(--weich)", opacity: 1,
              border: `3px solid ${w.farbe}`, borderRadius: 14, animation: auf ? undefined : "sagPuls 1.2s ease infinite",
            }}>{t.text}</button>
          ) : t.text}</span>
        ))}
      </p>
      {auf && <div style={{ animation: "bubbleIn 0.3s ease" }}><Schild wort={wort}><Beispiel w={w} /></Schild></div>}
    </div>
  );
}

/* ---------- Auftrag 1 ---------- */
function FindeWort({ a, fertig }) {
  const w = aufgabenwort(a.aufgabenwort);
  const [optionen] = useState(() => awWill(a.aufgabenwort, frisch()).map((o) => ({ ...o, symbol: aufgabenwort(o.key).symbol })));
  const [fehlgriffe, setFehlgriffe] = useState(0);
  const [gefunden, setGefunden] = useState(false);
  const tippe = (t) => {
    if (t.ziel) { setGefunden(true); return; }
    setFehlgriffe(fehlgriffe + 1);
    if (fehlgriffe >= 1) setGefunden(true); // nach zwei Fehlgriffen zeigt die App das Wort
  };
  return (
    <>
      <Anweisung lesen={a.aufgabe}>{gefunden ? "Was will der Code von dir?" : "Welches Wort ist der Code? Tippe es an."}</Anweisung>
      <div data-test="aw-aufgabe" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
        {awWorte(a).map((t, i) => (
          <button key={i} data-test="aw-wort" data-ziel={t.ziel ? "1" : undefined} disabled={gefunden} onClick={() => tippe(t)}
            style={{
              padding: "0 9px", minWidth: 48, fontSize: "1.15em", color: "var(--text)", opacity: 1, borderRadius: 12,
              background: gefunden && !t.ziel ? "transparent" : "var(--weich)",
              borderBottom: `5px solid ${gefunden && t.ziel ? w.farbe : "transparent"}`,
            }}>{t.text}</button>
        ))}
      </div>
      {!gefunden && fehlgriffe > 0 && <Feedback ok={false}><b>Noch nicht.</b> Das Code-Wort sagt dir, was du tun sollst.</Feedback>}
      {gefunden && (
        <>
          {fehlgriffe >= 2 && <p data-test="aw-gezeigt" style={{ margin: "0 0 10px" }}>Hier steht es: <b>{w.wort}</b>.</p>}
          <Auswahl optionen={optionen} test="aw-will" fertig={(ok) => fertig(ok && fehlgriffe === 0)}
            hinweis={(o) => <><b>Das wäre „{aufgabenwort(o.key).wort}“.</b> „{w.wort}“ beantwortest du zum Beispiel so: „{w.anfang[0]}“ Probier es noch einmal!</>}
            loesung={(ok) => <><b>{ok ? "Geknackt!" : `Das will „${w.wort}“:`}</b> {w.verlangt}<br />So kannst du anfangen: {w.anfang.map((x) => `„${x}“`).join(" oder ")}</>} />
        </>
      )}
    </>
  );
}

/* ---------- Auftrag 2 ---------- */
function PassendeAntwort({ a, fertig }) {
  const w = aufgabenwort(a.aufgabenwort);
  const [optionen] = useState(() => awAntworten(a, frisch()));
  return (
    <>
      <Anweisung lesen={`${a.aufgabe} ${optionen.map((o) => o.text).join(" ")}`}>Welche Antwort macht, was der Code will?</Anweisung>
      <p data-test="aw-aufgabe" style={{ margin: "0 0 10px", fontSize: "1.2em", fontWeight: 800 }}>
        {awWorte(a).map((t, i) => (
          <span key={i}>{i > 0 && " "}{t.ziel ? <span style={{ borderBottom: `5px solid ${w.farbe}` }}>{t.text}</span> : t.text}</span>
        ))}
      </p>
      <p style={{ margin: "0 0 14px" }}>Der Code: <b>{w.symbol} {w.kurz}</b></p>
      <Auswahl optionen={optionen} test="aw-antwort" fertig={fertig}
        hinweis={(o) => <><b>Inhaltlich stimmt das. Aber diese Antwort {AW_ARTEN[o.art]}.</b><br />„{w.wort}“ heißt: {w.verlangt} Probier es noch einmal!</>}
        loesung={(ok) => <><b>{ok ? "Geknackt!" : "Diese Antwort passt."}</b> {a.erklaerung}</>} />
    </>
  );
}

/* ---------- Auftrag 3 ---------- */
function KarteUndWuerfel({ stand, gespielt, karteFertig, fertig, zurueck, stil }) {
  const [wort, setWort] = useState(null);
  const [aufgabe, setAufgabe] = useState(null);
  const [rollt, setRollt] = useState(null); // Index des gezeigten Themas, solange der Würfel rollt
  const [schreiben, setSchreiben] = useState(false);
  const [text, setText] = useState("");
  const [pruefen, setPruefen] = useState(false);
  const [haken, setHaken] = useState([]);
  const [beispiel, setBeispiel] = useState(false);

  useEffect(() => {
    if (rollt === null) return undefined;
    const ruhig = window.__SPIEL_SCHNELL__ || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => {
      if (rollt < 8 && !ruhig) { setRollt(rollt + 1); return; }
      setRollt(null);
      setAufgabe(awThemaWuerfeln(wort, gespielt, frisch()));
    }, ruhig ? 10 : 90);
    return () => clearTimeout(t);
  }, [rollt, wort, gespielt]);

  const ziehen = () => setWort(awKarteZiehen(stand, gespielt, frisch()));
  const zeigen = () => { setBeispiel(true); karteFertig(aufgabe); };
  const schritt = beispiel || pruefen ? 3 : aufgabe ? 2 : wort ? 1 : 0;
  const w = wort && aufgabenwort(wort);

  return (
    <div data-test="aw-karten">
      <div style={stil.karte}>
        <div data-test="aw-schritte" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 14 }}>
          {[["🃏", "Ziehen"], ["🎲", "Würfeln"], ["💬", "Antworten"], ["✅", "Prüfen"]].map(([zeichen, name], i) => (
            <div key={name} aria-current={i === schritt ? "step" : undefined} style={{
              textAlign: "center", padding: "6px 2px", borderRadius: 12, fontWeight: 800, fontSize: "var(--schrift-klein)",
              background: "var(--weich)", border: `3px solid ${i === schritt ? "var(--akzent)" : "transparent"}`, opacity: i > schritt ? 0.55 : 1,
            }}><div aria-hidden="true" style={{ fontSize: 22 }}>{zeichen}</div>{name}</div>
          ))}
        </div>
        {!wort && (
          <>
            <Anweisung>Zieh eine Karte. Darauf steht dein Code-Wort.</Anweisung>
            <button data-test="aw-ziehen" onClick={ziehen} style={stil.primaer}>🃏 Karte ziehen</button>
          </>
        )}
        {wort && (
          <div data-test="aw-gezogen" data-wort={wort}>
            <Schild wort={wort} gross><p style={{ margin: "6px 0 0", fontWeight: 800 }}>{w.kurz}</p></Schild>
          </div>
        )}
        {wort && !aufgabe && (
          <>
            <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, margin: "14px 0" }}>
              {AW_THEMEN.map((t, i) => (
                <div key={t.key} style={{ textAlign: "center", padding: "8px 4px", borderRadius: 12, fontWeight: 800, fontSize: "var(--schrift-klein)", background: rollt !== null && rollt % 6 === i ? "var(--akzent)" : "var(--weich)", color: rollt !== null && rollt % 6 === i ? "var(--primaer-text)" : "var(--text)" }}>
                  <div style={{ fontSize: 26 }}>{t.symbol}</div>{t.name}
                </div>
              ))}
            </div>
            <button data-test="aw-wuerfeln" disabled={rollt !== null} onClick={() => setRollt(0)} style={stil.primaer}>🎲 {rollt === null ? "Thema würfeln" : "Der Würfel rollt …"}</button>
          </>
        )}
        {aufgabe && (() => {
          const thema = AW_THEMEN.find((t) => t.key === aufgabe.thema);
          return (
            <>
              <p data-test="aw-thema" style={{ ...stil.leise, margin: "14px 0 4px", fontWeight: 800 }}>🎲 Thema: {thema.symbol} {thema.name}</p>
              <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 10px" }}>
                <p data-test="aw-aufgabe" style={{ margin: 0, flex: 1, fontSize: "1.25em", fontWeight: 900 }}>{aufgabe.aufgabe}</p>
                <VorleseKnopf text={aufgabe.aufgabe} test="aw-vorlesen" />
              </div>
              <p style={{ margin: "0 0 12px" }}>So kannst du anfangen: <b>{w.anfang.map((x) => `„${x}“`).join(" oder ")}</b></p>
              {!pruefen && (
                <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                  {[[false, "🗣️ Ich sage es"], [true, "✏️ Ich schreibe es"]].map(([s, name]) => (
                    <button key={name} data-test={s ? "aw-schreiben" : "aw-sagen"} aria-pressed={schreiben === s} onClick={() => setSchreiben(s)}
                      style={{ flex: 1, padding: "0 6px", background: schreiben === s ? "var(--akzent)" : "var(--weich)", color: schreiben === s ? "var(--primaer-text)" : "var(--text)" }}>{name}</button>
                  ))}
                </div>
              )}
              {schreiben && (
                <textarea data-test="aw-text" value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={600} aria-label="Deine Antwort" placeholder="Deine Antwort"
                  style={{ width: "100%", fontSize: "1.1em", padding: 12, marginBottom: 10, borderRadius: "var(--radius-klein)", border: "2px solid var(--rand)", background: "var(--grund)", color: "var(--text)" }} />
              )}
              {!pruefen && (
                <>
                  <p style={{ ...stil.leise, margin: "0 0 10px" }}>{schreiben ? "Dein Text wird nicht gespeichert." : "Sag deine Antwort laut. Du hast so viel Zeit, wie du brauchst."}</p>
                  <button data-test="aw-geantwortet" onClick={() => setPruefen(true)} style={stil.primaer}>Fertig, jetzt prüfe ich mich</button>
                </>
              )}
              {pruefen && (
                <>
                  <p style={{ margin: "0 0 8px", fontWeight: 900 }}>Prüfe deine Antwort:</p>
                  <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
                    {aufgabe.checkliste.map((c) => {
                      const an = haken.includes(c);
                      return (
                        <button key={c} data-test="aw-haken" role="checkbox" aria-checked={an} onClick={() => setHaken(an ? haken.filter((x) => x !== c) : [...haken, c])}
                          style={{ display: "flex", gap: 10, alignItems: "center", textAlign: "left", padding: "8px 12px", fontWeight: 700, background: "var(--grund)", color: "var(--text)", border: `2px solid ${an ? "var(--ok)" : "var(--rand)"}` }}>
                          <span aria-hidden="true" style={{ fontSize: 22, width: 24, flex: "none", color: "var(--ok)" }}>{an ? "✓" : "○"}</span>{c}
                        </button>
                      );
                    })}
                  </div>
                  {!beispiel && <p style={{ ...stil.leise, margin: "0 0 10px" }}>Fehlt etwas? Dann ergänze deine Antwort.</p>}
                  {!beispiel && <button data-test="aw-beispiel-zeigen" onClick={zeigen} style={stil.primaer}>Beispielantwort ansehen</button>}
                  {beispiel && (
                    <>
                      <div data-test="aw-beispiel" style={{ background: "var(--weich)", borderRadius: "var(--radius-klein)", padding: 12, marginBottom: 12 }}>
                        <b>So kann eine Antwort klingen:</b>
                        <p style={{ margin: "4px 0 6px" }}>{aufgabe.beispielantwort}</p>
                        <span style={stil.leise}>Deine Antwort darf anders sein.</span>
                      </div>
                      <button data-test="aw-naechste" onClick={fertig} style={stil.primaer}>Auftrag abschließen →</button>
                    </>
                  )}
                </>
              )}
            </>
          );
        })()}
      </div>
      <button data-test="aw-abbrechen" onClick={zurueck} style={{ ...stil.weich, width: "100%" }}>← Zurück</button>
    </div>
  );
}

export default function Aufgabenwoerter({ zurueck }) {
  const { data, logChange, T, heute, isMobile } = useApp();
  const stand = awStand(data.lernstand.aufgabenwoerter);
  const [modus, setModus] = useState(null);
  const [aufgaben, setAufgaben] = useState([]);
  const [index, setIndex] = useState(0);
  const [antworten, setAntworten] = useState([]); // je Aufgabe { wort, ok }
  const [ergebnis, setErgebnis] = useState(null); // { muenze, neueSterne: [Wort-Schlüssel] }
  const [gespielt, setGespielt] = useState([]); // Karten dieser Sitzung
  const [waehlen, setWaehlen] = useState(false);
  const [info, setInfo] = useState(null); // nachgeschlagener Code
  useEffect(() => { window.scrollTo?.(0, 0); }, [modus, index, ergebnis]);

  const stil = {
    karte: { background: T.karte, borderRadius: T.radius, padding: T.abstand, marginBottom: T.abstand },
    primaer: { width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 800 },
    weich: { background: T.weich, color: T.text, fontWeight: 800 },
    leise: { color: T.textLeise, fontSize: "var(--schrift-klein)" },
  };
  const naechster = AUFTRAEGE[awNaechster(stand)];
  const starten = (nr) => {
    setModus(nr); setIndex(0); setAntworten([]); setErgebnis(null); setInfo(null); setWaehlen(false);
    if (nr === 0) setAufgaben(AUFGABENWOERTER.map((w) => ({ aufgabenwort: w.key })));
    else if (nr < 3) setAufgaben(awRunde(nr, data.profil.klasse, stand, `${heute}:${Math.random()}`));
  };
  const auswahl = () => { setModus(null); setErgebnis(null); };

  /** Trägt den Auftrag ein: Lernstand, Münze, gezählte Aufgaben. Liefert, was es zu feiern gibt. */
  const eintragen = (neu, anzahl, text, muenze = true) => {
    logChange({
      ...data,
      lernstand: {
        ...data.lernstand,
        aufgabenwoerter: neu,
        muenzen: muenze ? muenzenNachRunde(data.lernstand.muenzen) : data.lernstand.muenzen,
        lerntage: aufgabenZaehlen(data.lernstand.lerntage, heute, anzahl, missionsOpts(data.einstellungen, data.lernstand.tagesform, heute)),
      },
    }, "ueben", "neu", `Aufgabenwörter, ${text}`);
    return { muenze, neueSterne: AUFGABENWOERTER.map((w) => w.key).filter((k) => neu[k].sterne > stand[k].sterne) };
  };

  const codes = (
    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(5, minmax(0, 1fr))", gap: 8 }}>
      {AUFGABENWOERTER.map((w) => (
        <button key={w.key} data-test={`aw-stand-${w.key}`} aria-expanded={info === w.key} onClick={() => setInfo(info === w.key ? null : w.key)} style={{
          display: "flex", flexDirection: isMobile ? "row" : "column", alignItems: "center", gap: isMobile ? 12 : 4, height: "auto",
          padding: isMobile ? "8px 14px" : "12px 4px", color: T.text, fontWeight: 800,
          background: "var(--grund)", border: `3px solid ${info === w.key ? w.farbe : "transparent"}`, borderBottom: `5px solid ${w.farbe}`,
        }}>
          <span aria-hidden="true" style={{ fontSize: 28 }}>{w.symbol}</span>
          <span style={{ flex: isMobile ? 1 : undefined, textAlign: isMobile ? "left" : "center" }}>{w.wort}</span>
          <Sterne n={stand[w.key].sterne} />
        </button>
      ))}
    </div>
  );

  /* ---------- Startseite: ein klarer Weg ---------- */
  if (modus === null) {
    const w = info && aufgabenwort(info);
    return (
      <div data-test="aufgabenwoerter">
        <div style={{ background: "var(--tinte)", color: "var(--tinte-text)", borderRadius: 28, padding: isMobile ? 20 : 28, marginBottom: T.abstand }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 18 }}>
            <LeoMark size={isMobile ? 64 : 84} stimmung="freut" />
            <div>
              <h2 style={{ margin: "0 0 4px", fontSize: "var(--schrift-titel)", lineHeight: 1.1 }}>Code-Knacker</h2>
              <p style={{ margin: 0, lineHeight: 1.4 }}>In jeder Aufgabe steckt ein Code-Wort. Knack es!</p>
            </div>
          </div>
          <button data-test="aw-start" data-auftrag={naechster.nr} onClick={() => starten(naechster.nr)}
            style={{ ...stil.primaer, height: "auto", minHeight: 72, padding: "12px 16px", borderRadius: 22, fontSize: "1.2em", fontWeight: 900 }}>
            Los geht’s →
            <span style={{ display: "block", fontSize: "var(--schrift-klein)", fontWeight: 700 }}>{naechster.symbol} {naechster.name} · {naechster.umfang} · 1 Münze</span>
          </button>
        </div>
        <div style={stil.karte}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Deine Codes</h3>
            <span data-test="aw-sterne" style={{ fontWeight: 900 }}>⭐ {awSterne(stand)} von {AUFGABENWOERTER.length * AW_STERNE}</span>
          </div>
          {codes}
          {w && <div data-test="aw-code-info" style={{ marginTop: 10, animation: "bubbleIn 0.3s ease" }}><Schild wort={info}><p style={{ margin: "6px 0 0" }}>{w.trick.frage}</p><Beispiel w={w} /></Schild></div>}
        </div>
        <button data-test="aw-waehlen" aria-expanded={waehlen} onClick={() => setWaehlen(!waehlen)} style={{ ...stil.weich, width: "100%", marginBottom: 8 }}>Auftrag selbst aussuchen {waehlen ? "▴" : "▾"}</button>
        {waehlen && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginBottom: 8 }}>
            {AUFTRAEGE.map((m) => (
              <button key={m.nr} data-test={`aw-modus-${m.nr}`} onClick={() => starten(m.nr)} style={{ background: T.karte, color: T.text, fontWeight: 800, height: "auto", minHeight: 72, padding: 8 }}>
                <span aria-hidden="true" style={{ display: "block", fontSize: 26 }}>{m.symbol}</span>{m.name}
              </button>
            ))}
          </div>
        )}
        <button data-test="aw-zurueck" onClick={zurueck} style={{ ...stil.weich, width: "100%" }}>← Zurück</button>
      </div>
    );
  }

  /* ---------- Auftrag geschafft ---------- */
  if (ergebnis) {
    const richtig = antworten.filter((x) => x.ok).length;
    const wieder = [...new Set(antworten.filter((x) => !x.ok).map((x) => aufgabenwort(x.wort).wort))];
    return (
      <div data-test="aufgabenwoerter">
        <div data-test="aw-ergebnis" style={{ ...stil.karte, textAlign: "center", animation: "bubbleIn 0.3s ease" }}>
          <LeoMark size={96} stimmung="freut" />
          <h2 style={{ margin: "8px 0" }}>Auftrag geschafft!</h2>
          {ergebnis.muenze && <p style={{ margin: "0 0 8px", fontSize: "1.3em", fontWeight: 900 }}>🪙 +1 Münze</p>}
          {(modus === 1 || modus === 2) && <p style={{ margin: "0 0 8px" }}><b>{richtig} von {aufgaben.length}</b> Schlössern beim ersten Versuch geknackt.</p>}
          {ergebnis.neueSterne.length > 0 && (
            <p data-test="aw-neue-sterne" style={{ margin: "0 0 8px" }}>⭐ Neuer Stern: <b>{ergebnis.neueSterne.map((k) => `${aufgabenwort(k).symbol} ${aufgabenwort(k).wort}`).join(", ")}</b></p>
          )}
          {wieder.length > 0 && <p data-test="aw-wieder" style={{ margin: "0 0 8px" }}>{wieder.length === 1 ? "Dieses Wort kommt" : "Diese Wörter kommen"} jetzt öfter dran: <b>{wieder.join(", ")}</b></p>}
          <button data-test="aw-nochmal" onClick={() => starten(naechster.nr)} style={{ ...stil.primaer, height: "auto", minHeight: 60, margin: "8px 0" }}>Nächster Auftrag: {naechster.symbol} {naechster.name}</button>
          <button data-test="aw-fertig" onClick={zurueck} style={{ ...stil.weich, width: "100%" }}>Genug für jetzt</button>
        </div>
      </div>
    );
  }

  if (modus === 3) {
    return (
      <KarteUndWuerfel stand={stand} gespielt={gespielt} stil={stil} zurueck={auswahl}
        karteFertig={(a) => {
          setGespielt([...gespielt, a.id]);
          eintragen(awKarteFertig(stand, a.aufgabenwort), 1, `Karte „${a.aufgabe}“ beantwortet`);
        }}
        fertig={() => setErgebnis({ muenze: true, neueSterne: [] })} />
    );
  }

  /* ---------- Fünf Schlösser (Auftrag 0 bis 2) ---------- */
  const a = aufgaben[index];
  const letzte = index === aufgaben.length - 1;
  const geloest = (ok) => setAntworten((x) => [...x, { wort: a.aufgabenwort, ok }]);
  const weiter = () => {
    if (!letzte) { setIndex(index + 1); return; }
    if (modus === 0) { // die Münze gibt es für den Trick nur beim ersten Mal
      setErgebnis(eintragen(awTrickGesehen(stand), stand.trick ? 0 : aufgaben.length, "Pizza-Trick angesehen", !stand.trick));
      return;
    }
    const richtig = antworten.filter((x) => x.ok).length;
    setErgebnis(eintragen(awNachRunde(stand, modus, antworten), aufgaben.length, `${AUFTRAEGE[modus].name}: ${richtig} von ${aufgaben.length} beim ersten Versuch`));
  };
  return (
    <div data-test="aufgabenwoerter">
      <div style={stil.karte}>
        <p data-test="aw-zaehler" style={{ ...stil.leise, margin: "0 0 8px", fontWeight: 800, textAlign: "center" }}>{AUFTRAEGE[modus].name} · Schloss {index + 1} von {aufgaben.length}</p>
        <Schloesser offen={antworten.length} von={aufgaben.length} />
        {modus === 0 && <Trick key={index} wort={a.aufgabenwort} fertig={() => geloest(true)} />}
        {modus === 1 && <FindeWort key={index} a={a} fertig={geloest} />}
        {modus === 2 && <PassendeAntwort key={index} a={a} fertig={geloest} />}
        {antworten.length > index && <button data-test="aw-weiter" onClick={weiter} style={{ ...stil.primaer, marginTop: 14 }}>{!letzte ? "Nächstes Schloss →" : modus === 0 && stand.trick ? "Fertig" : "Münze holen 🪙"}</button>}
      </div>
      <button data-test="aw-abbrechen" onClick={auswahl} style={{ ...stil.weich, width: "100%" }}>← Zurück</button>
    </div>
  );
}
