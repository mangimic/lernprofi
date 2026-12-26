import { useEffect, useState } from "react";
import { useApp } from "../appContext.jsx";
import {
  AUFGABENWOERTER, AW_ARTEN, AW_THEMEN, aufgabenwort, awWorte, awWill, awAntworten, awRunde, awStand, awNachRunde,
  awFortschritt, awKarteZiehen, awThemaWuerfeln, awKarteFertig,
} from "../calc/aufgabenwoerter.js";
import { rngAusSeed } from "../calc/rng.js";
import { muenzenNachRunde, aufgabenZaehlen } from "../calc/lerntage.js";
import { missionsOpts } from "../calc/tagesform.js";

/* 🗝️ AUFGABENWÖRTER – Was verlangt die Aufgabe? Drei Modi:
   1 Finde das Wort: Aufgabenwort antippen, dann „Was will die Aufgabe?“
   2 Welche Antwort passt? Alle drei stimmen, eine erfüllt das Wort
   3 Karte und Würfel: frei antworten, selbst prüfen, Beispiel ansehen
   Modus 1 und 2: 8 Aufgaben, zweiter Versuch, 1 Münze je Runde. Modus 3
   bewertet nichts und speichert keinen Text. Kein Zeitdruck. */

const MODI = [
  { nr: 1, name: "Finde das Wort", text: "Welches Wort sagt dir, was du tun sollst?" },
  { nr: 2, name: "Welche Antwort passt?", text: "Drei Antworten stimmen. Nur eine tut, was die Aufgabe will." },
  { nr: 3, name: "Karte und Würfel", text: "Karte ziehen, Thema würfeln, selbst antworten." },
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
        {optionen.map((o) => {
          const war = falsch.includes(o), zeigen = ende && o.richtig;
          return (
            <button key={o.text} data-test={test} data-richtig={o.richtig ? "1" : undefined} disabled={ende || war} onClick={() => waehle(o)}
              style={{
                textAlign: "left", padding: "12px 14px", fontWeight: 700, lineHeight: 1.4, background: "var(--grund)", color: "var(--text)",
                border: `3px solid ${zeigen ? "var(--ok)" : war ? "var(--warn)" : "var(--rand)"}`, opacity: war || (ende && !zeigen) ? 0.6 : 1,
              }}>{zeigen ? "✓ " : ""}{o.text}</button>
          );
        })}
      </div>
      {!ende && falsch.length > 0 && <Feedback ok={false}>{hinweis(falsch[falsch.length - 1])}</Feedback>}
      {ende && <Feedback ok={richtig}>{loesung(richtig)}</Feedback>}
    </>
  );
}

/* ---------- Modus 1 ---------- */
function FindeWort({ a, fertig }) {
  const w = aufgabenwort(a.aufgabenwort);
  const [optionen] = useState(() => awWill(a.aufgabenwort, frisch()));
  const [fehlgriffe, setFehlgriffe] = useState(0);
  const [gefunden, setGefunden] = useState(false);
  const tippe = (t) => {
    if (t.ziel) { setGefunden(true); return; }
    setFehlgriffe(fehlgriffe + 1);
    if (fehlgriffe >= 1) setGefunden(true); // nach zwei Fehlgriffen zeigt die App das Wort
  };
  return (
    <>
      <p style={{ margin: "0 0 10px", color: "var(--text-leise)" }}>{gefunden ? "Das Aufgabenwort ist markiert." : "Lies die Aufgabe. Tippe das Aufgabenwort an."}</p>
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
      {!gefunden && fehlgriffe > 0 && <Feedback ok={false}><b>Noch nicht.</b> Such das Wort, das dir sagt, was du tun sollst.</Feedback>}
      {gefunden && (
        <>
          {fehlgriffe >= 2 && <p data-test="aw-gezeigt" style={{ margin: "0 0 10px" }}>Hier steht es: <b>{w.wort}</b>.</p>}
          <p style={{ margin: "0 0 10px", fontWeight: 900, fontSize: "1.15em" }}>Was will die Aufgabe von dir?</p>
          <Auswahl optionen={optionen} test="aw-will" fertig={(ok) => fertig(ok && fehlgriffe === 0)}
            hinweis={(o) => <><b>Das wäre „{aufgabenwort(o.key).wort}“.</b> „{w.wort}“ beantwortest du zum Beispiel so: „{w.anfang[0]}“ Probier es noch einmal!</>}
            loesung={(ok) => <><b>{ok ? "Genau!" : `Das will „${w.wort}“:`}</b> {w.verlangt}<br />So kannst du anfangen: {w.anfang.map((x) => `„${x}“`).join(" oder ")}</>} />
        </>
      )}
    </>
  );
}

/* ---------- Modus 2 ---------- */
function PassendeAntwort({ a, fertig }) {
  const w = aufgabenwort(a.aufgabenwort);
  const [optionen] = useState(() => awAntworten(a, frisch()));
  return (
    <>
      <p data-test="aw-aufgabe" style={{ margin: "0 0 14px", fontSize: "1.2em", fontWeight: 800 }}>
        {awWorte(a).map((t, i) => (
          <span key={i}>{i > 0 && " "}{t.ziel ? <span style={{ borderBottom: `5px solid ${w.farbe}` }}>{t.text}</span> : t.text}</span>
        ))}
      </p>
      <Auswahl optionen={optionen} test="aw-antwort" fertig={fertig}
        hinweis={(o) => <><b>Inhaltlich stimmt das. Aber diese Antwort {AW_ARTEN[o.art]}.</b><br />„{w.wort}“ heißt: {w.verlangt} Probier es noch einmal!</>}
        loesung={(ok) => <><b>{ok ? "Das passt!" : "Diese Antwort passt."}</b> {a.erklaerung}</>} />
    </>
  );
}

/* ---------- Modus 3 ---------- */
function KarteUndWuerfel({ stand, karteFertig, zurueck, stil }) {
  const [gespielt, setGespielt] = useState([]);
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

  const ziehen = () => {
    setWort(awKarteZiehen(stand, gespielt, frisch()));
    setAufgabe(null); setSchreiben(false); setText(""); setPruefen(false); setHaken([]); setBeispiel(false);
    window.scrollTo?.(0, 0);
  };
  const zeigen = () => { setBeispiel(true); setGespielt([...gespielt, aufgabe.id]); karteFertig(aufgabe); };
  const w = wort && aufgabenwort(wort);

  return (
    <div data-test="aw-karten">
      <div style={stil.karte}>
        <p style={{ ...stil.leise, margin: "0 0 10px", fontWeight: 800 }}>Karte und Würfel{gespielt.length > 0 ? ` · ${gespielt.length} ${gespielt.length === 1 ? "Karte" : "Karten"} geschafft` : ""}</p>
        {!wort && (
          <>
            <p style={{ margin: "0 0 12px" }}>Zieh eine Karte mit einem Aufgabenwort. Dann würfelst du das Thema.</p>
            <button data-test="aw-ziehen" onClick={ziehen} style={stil.primaer}>🃏 Karte ziehen</button>
          </>
        )}
        {wort && (
          <div data-test="aw-gezogen" data-wort={wort}>
            <Schild wort={wort} gross><p style={{ margin: "6px 0 0" }}>{w.verlangt}</p></Schild>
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
              <p data-test="aw-aufgabe" style={{ margin: "0 0 10px", fontSize: "1.25em", fontWeight: 900 }}>{aufgabe.aufgabe}</p>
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
                      <button data-test="aw-naechste" onClick={ziehen} style={stil.primaer}>🃏 Nächste Karte</button>
                    </>
                  )}
                </>
              )}
            </>
          );
        })()}
      </div>
      <button data-test="aw-abbrechen" onClick={zurueck} style={{ ...stil.weich, width: "100%" }}>← Zurück zur Auswahl</button>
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
  const [fertig, setFertig] = useState(false);
  useEffect(() => { window.scrollTo?.(0, 0); }, []); // aus der Gruppen-Liste kommend oben beginnen

  const stil = {
    karte: { background: T.karte, borderRadius: T.radius, padding: T.abstand, marginBottom: T.abstand },
    primaer: { width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 800 },
    weich: { background: T.weich, color: T.text, fontWeight: 800 },
    leise: { color: T.textLeise, fontSize: "var(--schrift-klein)" },
  };
  const starten = (nr) => {
    setModus(nr); setIndex(0); setAntworten([]); setFertig(false);
    if (nr < 3) setAufgaben(awRunde(nr, data.profil.klasse, stand, `${heute}:${Math.random()}`));
    window.scrollTo?.(0, 0);
  };
  const auswahl = () => { setModus(null); window.scrollTo?.(0, 0); };
  const mitAufgaben = (anzahl) => aufgabenZaehlen(data.lernstand.lerntage, heute, anzahl, missionsOpts(data.einstellungen, data.lernstand.tagesform, heute));

  const fortschritt = (
    <div data-test="aw-fortschritt" style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))", gap: 10 }}>
      {AUFGABENWOERTER.map((w) => {
        const f = awFortschritt(stand, w.key);
        return (
          <div key={w.key} data-test={`aw-stand-${w.key}`}>
            <Schild wort={w.key}>
              <p style={{ margin: "2px 0 8px" }}>{w.verlangt}</p>
              <div role="img" aria-label={f.geuebt ? `${f.richtig} von ${f.von} geschafft` : "noch nicht geübt"} style={{ height: 10, borderRadius: 5, background: "var(--rand)", overflow: "hidden" }}>
                <div style={{ width: `${(100 * f.richtig) / f.von}%`, height: "100%", background: w.farbe }} />
              </div>
              <span style={stil.leise}>{f.geuebt ? `${f.richtig} von ${f.von} geschafft` : "noch nicht geübt"}{stand[w.key].karten > 0 ? ` · Karten: ${stand[w.key].karten}` : ""}</span>
            </Schild>
          </div>
        );
      })}
    </div>
  );

  /* ---------- Auswahl ---------- */
  if (!modus) {
    return (
      <div data-test="aufgabenwoerter">
        <h2 style={{ margin: "0 0 4px", fontSize: "var(--schrift-titel)", lineHeight: 1.1 }}>Aufgabenwörter</h2>
        <p style={{ margin: "0 0 14px", color: T.textLeise }}>Such zuerst das Aufgabenwort. Es verrät dir, was du tun sollst.</p>
        <div style={{ display: "grid", gap: 10, marginBottom: T.abstand }}>
          {MODI.map((m) => (
            <button key={m.nr} data-test={`aw-modus-${m.nr}`} onClick={() => starten(m.nr)}
              style={{ ...stil.karte, marginBottom: 0, textAlign: "left", color: T.text, boxShadow: "var(--schatten)" }}>
              <span style={{ display: "block", fontWeight: 900, fontSize: "1.15em" }}>{m.nr}. {m.name}</span>
              <span style={{ fontWeight: 600, color: T.textLeise }}>{m.text}</span>
            </button>
          ))}
        </div>
        <div style={stil.karte}>
          <h3 style={{ margin: "0 0 10px" }}>Die fünf Aufgabenwörter</h3>
          {fortschritt}
        </div>
        <button data-test="aw-zurueck" onClick={zurueck} style={{ ...stil.weich, width: "100%" }}>← Zurück</button>
      </div>
    );
  }

  if (modus === 3) {
    return (
      <KarteUndWuerfel stand={stand} stil={stil} zurueck={auswahl}
        karteFertig={(a) => logChange({
          ...data, lernstand: { ...data.lernstand, aufgabenwoerter: awKarteFertig(stand, a.aufgabenwort), lerntage: mitAufgaben(1) },
        }, "ueben", "neu", `Aufgabenwörter: Karte „${a.aufgabe}“ beantwortet`)} />
    );
  }

  /* ---------- Ergebnis ---------- */
  if (fertig) {
    const richtig = antworten.filter((x) => x.ok).length;
    const wieder = [...new Set(antworten.filter((x) => !x.ok).map((x) => aufgabenwort(x.wort).wort))];
    return (
      <div data-test="aufgabenwoerter">
        <div data-test="aw-ergebnis" style={stil.karte}>
          <h2 style={{ marginTop: 0 }}>Runde geschafft!</h2>
          <p><b>{richtig} von {aufgaben.length}</b> beim ersten Versuch gelöst. +1 Münze 🪙</p>
          {wieder.length > 0 && <p data-test="aw-wieder">{wieder.length === 1 ? "Dieses Wort kommt" : "Diese Wörter kommen"} beim nächsten Mal öfter dran: <b>{wieder.join(", ")}</b></p>}
          <button data-test="aw-nochmal" onClick={() => starten(modus)} style={{ ...stil.primaer, marginBottom: 8 }}>Noch eine Runde</button>
          <button data-test="aw-fertig" onClick={auswahl} style={{ ...stil.weich, width: "100%" }}>Zur Auswahl</button>
        </div>
        <div style={stil.karte}>{fortschritt}</div>
      </div>
    );
  }

  /* ---------- Aufgabe ---------- */
  const a = aufgaben[index];
  const letzte = index === aufgaben.length - 1;
  const weiter = () => {
    window.scrollTo?.(0, 0);
    if (!letzte) { setIndex(index + 1); return; }
    const richtig = antworten.filter((x) => x.ok).length;
    logChange({
      ...data,
      lernstand: {
        ...data.lernstand,
        aufgabenwoerter: awNachRunde(stand, modus, antworten),
        muenzen: muenzenNachRunde(data.lernstand.muenzen),
        lerntage: mitAufgaben(aufgaben.length),
      },
    }, "ueben", "neu", `Aufgabenwörter, ${MODI[modus - 1].name}: ${richtig} von ${aufgaben.length} beim ersten Versuch`);
    setFertig(true);
  };
  const Ansicht = modus === 1 ? FindeWort : PassendeAntwort;
  return (
    <div data-test="aufgabenwoerter">
      <div style={stil.karte}>
        <p data-test="aw-zaehler" style={{ ...stil.leise, margin: "0 0 8px", fontWeight: 800 }}>{MODI[modus - 1].name} · Aufgabe {index + 1} von {aufgaben.length}</p>
        <Ansicht key={index} a={a} fertig={(ok) => setAntworten((x) => [...x, { wort: a.aufgabenwort, ok }])} />
        {antworten.length > index && <button data-test="aw-weiter" onClick={weiter} style={{ ...stil.primaer, marginTop: 12 }}>{letzte ? "Runde beenden" : "Weiter →"}</button>}
      </div>
      <button data-test="aw-abbrechen" onClick={auswahl} style={{ ...stil.weich, width: "100%" }}>← Zurück zur Auswahl</button>
    </div>
  );
}
