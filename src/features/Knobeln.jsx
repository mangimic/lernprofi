import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../appContext.jsx";
import { aufgabenZaehlen } from "../calc/lerntage.js";
import { missionsOpts } from "../calc/tagesform.js";
import {
  KNOBEL_ARTEN, DREHUNGEN, knobelArt, knobelRunde, knobelStand, knobelNachRunde, gitterPruefen, salatPruefen,
} from "../calc/knobeln.js";
import { TIER_BILD, logikLoesungen, logikSetzen, logikVerletzt, logikVoll } from "../calc/knobelLogik.js";

/* 🧠 Knobel-Ecke: fünf kurze Denk-Übungen (Merken, Drehen, Logik,
   Zahlenreihen, Buchstabensalat). Kein Zeitdruck, keine Münze (Training
   wie Sudoku), zählt für die Mini-Missionen. Rückmeldung steckt in der
   Sache: verglichenes Gitter, mitdrehendes Muster, der Hinweis, der noch
   nicht passt. Jede Aufgabe meldet über `fertig(ok)`, ob sie beim ersten
   Versuch saß; danach erscheint „Weiter“. */

const FARBEN = ["transparent", "var(--primaer)", "var(--see)", "var(--mohn)", "var(--text)"];
const warte = (ms) => (typeof window !== "undefined" && window.__SPIEL_SCHNELL__ ? 20 : ms);

function Feedback({ ok, children }) {
  return (
    <div data-test="knobel-feedback" role="status" className={`spiel-feedback ${ok ? "ok" : "tip"}`}>{children}</div>
  );
}

/* ---------- 👀 Gitter merken ---------- */
function Gitter({ a, fertig, stil }) {
  const [phase, setPhase] = useState("merken"); // merken → pause → tippen → vergleich
  const [zaehler, setZaehler] = useState(5);
  const [getippt, setGetippt] = useState([]);
  useEffect(() => {
    if (phase !== "pause") return undefined;
    const t = setTimeout(() => { if (zaehler > 1) setZaehler(zaehler - 1); else setPhase("tippen"); }, warte(1000));
    return () => clearTimeout(t);
  }, [phase, zaehler]);
  const e = phase === "vergleich" ? gitterPruefen(a.felder, getippt) : null;
  const tippe = (i) => setGetippt((g) => (g.includes(i) ? g.filter((x) => x !== i) : [...g, i]));
  const pruefen = () => { setPhase("vergleich"); fertig(gitterPruefen(a.felder, getippt).richtig); };

  return (
    <>
      <p style={{ margin: "0 0 10px", fontWeight: 800 }}>
        {phase === "merken" ? `Merk dir, wo die ${a.felder.length} Punkte sind. Nimm dir Zeit!`
          : phase === "pause" ? "Augen zu und mitzählen …"
          : phase === "tippen" ? "Wo waren die Punkte? Tippe die Felder an." : "Vergleich mal:"}
      </p>
      {phase === "pause" ? (
        <div data-test="gitter-pause" style={{ height: 220, display: "grid", placeItems: "center", fontSize: 72, fontWeight: 900, color: "var(--see)" }}>{zaehler}</div>
      ) : (
        <div data-test="gitter-feld" style={{ display: "grid", gridTemplateColumns: `repeat(${a.n}, 1fr)`, gap: 6, width: "100%", maxWidth: 380, margin: "0 auto" }}>
          {Array.from({ length: a.n * a.n }, (_, i) => {
            const punkt = phase === "merken" ? a.felder.includes(i) : getippt.includes(i);
            const vergessen = e?.vergessen.includes(i), zuviel = e?.zuviel.includes(i);
            return (
              <button key={i} data-test="gitter-zelle" data-i={i} data-punkt={phase === "merken" && punkt ? "1" : undefined}
                disabled={phase !== "tippen"} aria-pressed={phase === "tippen" ? punkt : undefined}
                aria-label={`Reihe ${Math.floor(i / a.n) + 1}, Feld ${(i % a.n) + 1}${vergessen ? ", hier fehlte ein Punkt" : zuviel ? ", hier war kein Punkt" : punkt ? ", Punkt" : ""}`}
                onClick={() => tippe(i)}
                style={{ aspectRatio: "1", minHeight: 0, padding: 0, borderRadius: 12, background: "var(--grund)", border: "2px solid var(--rand)", opacity: 1, display: "grid", placeItems: "center", color: "var(--text)", fontWeight: 900 }}>
                {(punkt || vergessen) && (
                  <span aria-hidden="true" style={{
                    width: "62%", aspectRatio: "1", borderRadius: "50%", display: "grid", placeItems: "center", boxSizing: "border-box",
                    background: zuviel ? "var(--weich)" : vergessen ? "transparent" : e ? "var(--ok)" : "var(--primaer)",
                    border: vergessen ? "4px dashed var(--warn)" : "none",
                  }}>{zuviel ? "✕" : ""}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {phase === "merken" && <button data-test="gitter-gemerkt" onClick={() => setPhase("pause")} style={{ ...stil.primaer, marginTop: 12 }}>Ich hab’s mir gemerkt</button>}
      {phase === "tippen" && (
        <button data-test="knobel-pruefen" disabled={getippt.length === 0} onClick={pruefen} style={{ ...stil.primaer, marginTop: 12, opacity: getippt.length ? 1 : 0.5 }}>
          Prüfen ({getippt.length} von {a.felder.length})
        </button>
      )}
      {e && (
        <Feedback ok={e.richtig}>
          {e.richtig ? <b>Alle {a.felder.length} Punkte gefunden!</b>
            : <><b>{e.treffer.length} von {a.felder.length} gefunden.</b> Gestrichelt: Hier war noch ein Punkt.{e.zuviel.length > 0 ? " ✕: Hier war keiner." : ""}<br />Tipp: Such dir ein Bild in den Punkten, zum Beispiel eine Treppe oder ein Dreieck.</>}
        </Feedback>
      )}
    </>
  );
}

/* ---------- 🔄 Muster drehen ---------- */
function Muster({ m, n, groesse = 110, style, label }) {
  return (
    <svg viewBox={`0 0 ${n * 20 + 2} ${n * 20 + 2}`} width={groesse} height={groesse} role="img" aria-label={label} style={{ display: "block", ...style }}>
      {m.map((f, i) => (
        <rect key={i} x={1 + (i % n) * 20} y={1 + Math.floor(i / n) * 20} width="20" height="20" fill={FARBEN[f]} stroke="var(--text-leise)" strokeWidth="1.2" />
      ))}
    </svg>
  );
}
function Drehen({ a, fertig }) {
  const [wahl, setWahl] = useState(null);
  const d = DREHUNGEN[a.richtung];
  const ok = wahl === a.r;
  return (
    <>
      <p data-test="drehen-frage" style={{ margin: "0 0 10px", fontWeight: 800 }}>Das Muster macht {d.text}. Wie sieht es dann aus?</p>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18, padding: "18px 0 22px" }}>
        <Muster m={a.muster} n={a.n} groesse={116} label="Das Muster vor dem Drehen"
          style={{ transition: "transform 1.2s ease", transform: wahl ? `rotate(${d.grad}deg)` : "none" }} />
        <span aria-hidden="true" style={{ fontSize: 44, fontWeight: 900, color: "var(--see)" }}>{a.richtung === "links" ? "↺" : a.richtung === "halb" ? "↻↻" : "↻"}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10, maxWidth: 380, margin: "0 auto" }}>
        {a.optionen.map((o, i) => {
          const k = o.join("");
          const rand = !wahl ? "var(--rand)" : k === a.r ? "var(--ok)" : k === wahl ? "var(--warn)" : "var(--rand)";
          return (
            <button key={k} data-test="drehen-option" data-richtig={k === a.r ? "1" : undefined} disabled={!!wahl}
              onClick={() => { setWahl(k); fertig(k === a.r); }}
              style={{ background: "var(--grund)", border: `4px solid ${rand}`, padding: 10, display: "grid", placeItems: "center", opacity: 1 }}>
              <Muster m={o} n={a.n} groesse={84} label={`Bild ${i + 1}`} />
            </button>
          );
        })}
      </div>
      {wahl && <Feedback ok={ok}><b>{ok ? "Richtig gedreht!" : "Noch nicht. Oben siehst du, wie es sich dreht."}</b> {d.tipp}</Feedback>}
    </>
  );
}

/* ---------- 🕵️ Logikrätsel ---------- */
function Logik({ a, fertig, stil }) {
  const [z, setZ] = useState({});
  const [verletzt, setVerletzt] = useState([]);
  const [versuche, setVersuche] = useState(0);
  const [ende, setEnde] = useState(null); // "geloest" | "gezeigt"
  const pruefen = () => {
    const v = logikVerletzt(a, z);
    setVerletzt(v.slice(0, 1)); // EIN Hinweis reicht zum Weiterdenken
    if (!v.length) { setEnde("geloest"); fertig(versuche === 0); }
    setVersuche(versuche + 1);
  };
  const zeigen = () => { setZ(logikLoesungen(a)[0]); setVerletzt([]); setEnde("gezeigt"); fertig(false); };
  return (
    <>
      <h3 style={{ margin: "0 0 4px" }}>{a.titel}</h3>
      <p style={{ margin: "0 0 10px" }}>{a.text}</p>
      <ol data-test="logik-hinweise" style={{ margin: "0 0 12px", padding: "10px 12px 10px 34px", background: "var(--grund)", borderRadius: "var(--radius-klein)", lineHeight: 1.5 }}>
        {a.hinweise.map((h, i) => (
          <li key={h.t} style={verletzt.includes(i) ? { fontWeight: 900, textDecoration: "underline", textDecorationColor: "var(--warn)", textDecorationThickness: 3 } : undefined}>{h.t}</li>
        ))}
      </ol>
      {a.tiere.map((t) => (
        <div key={t} style={{ borderTop: "1px solid var(--rand)", padding: "8px 0" }}>
          <div style={{ fontWeight: 900 }}><span aria-hidden="true">{TIER_BILD[t]}</span> {t}</div>
          {a.merkmale.map((m) => (
            <div key={m.key} role="group" aria-label={`${t}: ${m.name}`} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 4 }}>
              <span style={{ width: "100%", color: "var(--text-leise)", fontSize: "var(--schrift-klein)" }}>{m.name}</span>
              {m.werte.map((w) => {
                const an = z[m.key]?.[t] === w;
                return (
                  <button key={w} data-test={`logik-${m.key}-${t}-${w}`} aria-pressed={an} disabled={!!ende}
                    onClick={() => { setZ(logikSetzen(a, z, m.key, t, w)); setVerletzt([]); }}
                    style={{ flex: "1 1 0", minWidth: 56, padding: "0 8px", fontSize: "var(--schrift-klein)", background: an ? "var(--primaer)" : "var(--weich)", color: an ? "var(--primaer-text)" : "var(--text)", opacity: 1 }}>{w}</button>
                );
              })}
            </div>
          ))}
        </div>
      ))}
      {!ende && <button data-test="knobel-pruefen" disabled={!logikVoll(a, z)} onClick={pruefen} style={{ ...stil.primaer, marginTop: 8, opacity: logikVoll(a, z) ? 1 : 0.5 }}>Prüfen</button>}
      {!ende && versuche >= 3 && <button data-test="knobel-zeigen" onClick={zeigen} style={{ ...stil.weich, width: "100%", marginTop: 8 }}>Lösung zeigen</button>}
      {verletzt.length > 0 && <Feedback ok={false}><b>Fast! Hinweis {verletzt[0] + 1} passt noch nicht.</b> Lies ihn noch einmal und ändere deine Lösung.</Feedback>}
      {ende === "geloest" && <Feedback ok><b>Gelöst!</b> Alle Hinweise passen zusammen.</Feedback>}
      {ende === "gezeigt" && <Feedback ok={false}><b>So passt alles zusammen.</b> Geh die Hinweise der Reihe nach durch und schau, ob jeder stimmt.</Feedback>}
    </>
  );
}

/* ---------- 🔢 Zahlenreihen ---------- */
function Reihe({ a, fertig, stil }) {
  const [text, setText] = useState("");
  const [versuch, setVersuch] = useState(0); // 0, 1 = zweiter Versuch
  const [ende, setEnde] = useState(null);
  const ref = useRef(null);
  const pruefen = (e) => {
    e.preventDefault();
    if (ende || !text) return;
    if (Number(text) === a.r) { setEnde("richtig"); fertig(versuch === 0); }
    else if (versuch === 0) { setVersuch(1); setText(""); ref.current?.focus(); }
    else { setEnde("gezeigt"); fertig(false); }
  };
  return (
    <form onSubmit={pruefen}>
      <p style={{ margin: "0 0 10px", fontWeight: 800 }}>Welche Zahl fehlt?</p>
      <div data-test="reihen-zahlen" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        {a.zahlen.map((z, i) => (
          <span key={i} style={{ minWidth: 52, padding: "8px 10px", textAlign: "center", borderRadius: 12, fontSize: 22, fontWeight: 900, background: z === null ? "var(--akzent)" : "var(--grund)", color: z === null ? "var(--primaer-text)" : "var(--text)" }}>
            {z ?? (ende ? a.r : "?")}
          </span>
        ))}
      </div>
      {!ende && (
        <>
          <input ref={ref} data-test="reihen-eingabe" value={text} onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 5))}
            inputMode="numeric" autoComplete="off" aria-label="Die fehlende Zahl" placeholder="Deine Zahl"
            style={{ width: "100%", fontSize: "1.4em", padding: "10px 12px", borderRadius: "var(--radius-klein)", border: "2px solid var(--rand)", background: "var(--grund)", color: "var(--text)", marginBottom: 10 }} />
          <button data-test="knobel-pruefen" type="submit" disabled={!text} style={{ ...stil.primaer, opacity: text ? 1 : 0.5 }}>Prüfen</button>
        </>
      )}
      {versuch === 1 && !ende && <Feedback ok={false}><b>Noch nicht.</b> Schreib dir zwischen zwei Zahlen auf, was passiert: plus, minus oder mal? Wiederholt sich etwas?</Feedback>}
      {ende && <Feedback ok={ende === "richtig"}><b>{ende === "richtig" ? "Regel gefunden!" : `Hier fehlt die ${a.r}.`}</b> {a.regel}</Feedback>}
    </form>
  );
}

/* ---------- 🥗 Buchstabensalat ---------- */
function Salat({ a, fertig, stil }) {
  const [gelegt, setGelegt] = useState([]); // Indizes in a.buchstaben
  const [versuche, setVersuche] = useState(0);
  const [hinweis, setHinweis] = useState("");
  const [ende, setEnde] = useState(null);
  const kopf = a.wort.slice(0, a.fest);
  const wort = kopf + gelegt.map((i) => a.buchstaben[i]).join("");
  const pruefen = () => {
    const e = salatPruefen(a.wort, wort);
    if (e.richtig) { setHinweis(""); setEnde("richtig"); fertig(versuche === 0); return; }
    setVersuche(versuche + 1);
    setGelegt(gelegt.slice(0, e.stimmt - a.fest));
    setHinweis(e.stimmt > a.fest ? `Die ersten ${e.stimmt} Buchstaben stimmen schon. Ab da sortierst du neu.` : "Der Anfang ist noch anders. Lies den Satz: Welches Wort passt in die Lücke?");
  };
  const zeigen = () => { setHinweis(""); setEnde("gezeigt"); fertig(false); };
  const kachel = { minWidth: 46, minHeight: 48, padding: "0 10px", fontSize: 24, fontWeight: 900, borderRadius: 12 };
  return (
    <>
      <p data-test="salat-satz" style={{ margin: "0 0 10px", fontSize: "1.1em" }}>{a.satz.replace("___", "_____")}</p>
      <div data-test="salat-wort" aria-label="Dein Wort" style={{ display: "flex", flexWrap: "wrap", gap: 5, minHeight: 64, padding: 8, marginBottom: 12, borderRadius: "var(--radius-klein)", border: "2px dashed var(--rand)" }}>
        {ende ? <b data-test="salat-loesung" style={{ fontSize: 28, letterSpacing: 1 }}>{a.wort}</b> : (
          <>
            {kopf && <span style={{ ...kachel, display: "grid", placeItems: "center", background: "var(--akzent)", color: "var(--primaer-text)" }}>{kopf}</span>}
            {gelegt.map((i) => (
              <button key={i} aria-label={`${a.buchstaben[i]} zurücklegen`} onClick={() => setGelegt(gelegt.filter((x) => x !== i))}
                style={{ ...kachel, background: "var(--primaer)", color: "var(--primaer-text)" }}>{a.buchstaben[i]}</button>
            ))}
          </>
        )}
      </div>
      {!ende && (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
            {a.buchstaben.map((b, i) => (
              <button key={i} data-test="salat-buchstabe" data-b={b} disabled={gelegt.includes(i)} onClick={() => { setGelegt([...gelegt, i]); setHinweis(""); }}
                style={{ ...kachel, background: "var(--weich)", color: "var(--text)", opacity: gelegt.includes(i) ? 0.2 : 1 }}>{b}</button>
            ))}
          </div>
          <button data-test="knobel-pruefen" disabled={gelegt.length < a.buchstaben.length} onClick={pruefen} style={{ ...stil.primaer, opacity: gelegt.length < a.buchstaben.length ? 0.5 : 1 }}>Prüfen</button>
          {versuche >= 2 && <button data-test="knobel-zeigen" onClick={zeigen} style={{ ...stil.weich, width: "100%", marginTop: 8 }}>Wort zeigen</button>}
        </>
      )}
      {hinweis && <Feedback ok={false}>{hinweis}</Feedback>}
      {ende && <Feedback ok={ende === "richtig"}><b>{ende === "richtig" ? "Sortiert!" : "Das Wort heißt:"} {a.wort}.</b> {a.regel || ""}</Feedback>}
    </>
  );
}

const ANSICHT = { gitter: Gitter, drehen: Drehen, logik: Logik, reihen: Reihe, salat: Salat };

export default function Knobeln() {
  const { data, logChange, T, heute, navTo, isMobile } = useApp();
  const stand = knobelStand(data.lernstand.knobel);
  // spiel: { key, stufe, nr } – nr = Runden-Zähler beim Start (macht jede Runde neu)
  const [spiel, setSpiel] = useState(null);
  const [index, setIndex] = useState(0);
  const [antworten, setAntworten] = useState([]); // je Aufgabe: beim ersten Versuch richtig?
  const [ergebnis, setErgebnis] = useState(null);
  const aufgaben = useMemo(() => (spiel ? knobelRunde(spiel.key, spiel.stufe, spiel.nr, heute) : []), [spiel, heute]);

  const stil = {
    karte: { background: T.karte, borderRadius: T.radius, padding: T.abstand, marginBottom: T.abstand },
    primaer: { width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 800 },
    weich: { background: T.weich, color: T.text, fontWeight: 800 },
    leise: { color: T.textLeise, fontSize: "var(--schrift-klein)" },
  };
  useEffect(() => { window.scrollTo?.(0, 0); }, []); // aus der Kachel-Liste kommend oben beginnen
  const starten = (key, stufe) => {
    setSpiel({ key, stufe, nr: stand[key].runden }); setIndex(0); setAntworten([]); setErgebnis(null);
    window.scrollTo?.(0, 0);
  };

  /* ---------- Auswahl ---------- */
  if (!spiel) {
    return (
      <div data-test="knobel-seite">
        <h2 style={{ margin: "0 0 4px", fontSize: "var(--schrift-titel)", lineHeight: 1.1 }}>Knobel-Ecke</h2>
        <p style={{ ...stil.leise, margin: "0 0 14px" }}>Kurze Denk-Übungen ohne Zeitdruck. Such dir eine aus!</p>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))", gap: 12, marginBottom: T.abstand }}>
          {KNOBEL_ARTEN.map((a) => (
            <div key={a.key} style={{ ...stil.karte, marginBottom: 0, boxShadow: "var(--schatten)" }}>
              <div style={{ fontSize: "var(--schrift-gross)", fontWeight: 900, lineHeight: 1.1 }}><span aria-hidden="true">{a.emoji}</span> {a.name}</div>
              <p style={{ margin: "6px 0 10px", color: T.textLeise }}>{a.text}</p>
              <button data-test={`knobel-start-${a.key}`} onClick={() => starten(a.key, stand[a.key].stufe)} style={stil.primaer}>
                Stufe {stand[a.key].stufe} von {a.stufen} starten
              </button>
              {stand[a.key].stufe > 1 && (
                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                  <span style={stil.leise}>Leichter:</span>
                  {Array.from({ length: stand[a.key].stufe - 1 }, (_, i) => i + 1).map((s) => (
                    <button key={s} data-test={`knobel-stufe-${a.key}-${s}`} aria-label={`${a.name}, Stufe ${s}`} onClick={() => starten(a.key, s)}
                      style={{ ...stil.weich, minWidth: 48, padding: 0 }}>{s}</button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <button data-test="knobel-zurueck" onClick={() => navTo("training")} style={{ ...stil.weich, width: "100%" }}>← Zurück zum Training</button>
      </div>
    );
  }

  const art = knobelArt(spiel.key);

  /* ---------- Ergebnis ---------- */
  if (ergebnis) {
    return (
      <div data-test="knobel-ergebnis" style={stil.karte}>
        <h2 style={{ marginTop: 0 }}>Runde geschafft!</h2>
        <p><b>{ergebnis.richtig} von {aufgaben.length}</b> beim ersten Versuch gelöst.</p>
        {ergebnis.aufgestiegen
          ? <p data-test="knobel-aufstieg" style={{ color: T.ok, fontWeight: 800 }}>Stufe {stand[spiel.key].stufe} ist jetzt offen.</p>
          : ergebnis.zuViele && <p style={{ color: T.textLeise }}>Für die nächste Stufe darf höchstens eine Aufgabe danebengehen. Probier es mit neuen Aufgaben noch einmal.</p>}
        <button data-test="knobel-nochmal" onClick={() => starten(spiel.key, ergebnis.aufgestiegen ? stand[spiel.key].stufe : spiel.stufe)} style={{ ...stil.primaer, marginBottom: 8 }}>
          {ergebnis.aufgestiegen ? `Weiter mit Stufe ${stand[spiel.key].stufe}` : "Noch eine Runde"}
        </button>
        <button data-test="knobel-fertig" onClick={() => setSpiel(null)} style={{ ...stil.weich, width: "100%" }}>Andere Knobelei wählen</button>
      </div>
    );
  }

  /* ---------- Aufgabe ---------- */
  const beantwortet = antworten.length > index;
  const letzte = index === aufgaben.length - 1;
  const weiter = () => {
    window.scrollTo?.(0, 0);
    if (!letzte) { setIndex(index + 1); return; }
    const richtig = antworten.filter(Boolean).length;
    const fehler = aufgaben.length - richtig;
    const neu = knobelNachRunde(stand, spiel.key, spiel.stufe, fehler);
    logChange({
      ...data,
      lernstand: {
        ...data.lernstand,
        knobel: neu.stand,
        lerntage: aufgabenZaehlen(data.lernstand.lerntage, heute, richtig, missionsOpts(data.einstellungen, data.lernstand.tagesform, heute)),
      },
    }, "konzentration", "neu", `Knobel-Ecke ${art.name} (Stufe ${spiel.stufe}): ${richtig} von ${aufgaben.length} beim ersten Versuch`);
    setErgebnis({ richtig, aufgestiegen: neu.aufgestiegen, zuViele: fehler > 1 && spiel.stufe < art.stufen });
  };
  const Ansicht = ANSICHT[spiel.key];
  return (
    <div data-test="knobel-spiel">
      <div style={stil.karte}>
        <p data-test="knobel-fortschritt" style={{ ...stil.leise, margin: "0 0 8px", fontWeight: 800 }}>
          {art.name} · Stufe {spiel.stufe} · Aufgabe {index + 1} von {aufgaben.length}
        </p>
        <Ansicht key={`${spiel.nr}-${spiel.stufe}-${index}`} a={aufgaben[index]} stil={stil} fertig={(ok) => setAntworten((x) => [...x, ok])} />
        {beantwortet && <button data-test="knobel-weiter" onClick={weiter} style={{ ...stil.primaer, marginTop: 12 }}>{letzte ? "Runde beenden" : "Weiter →"}</button>}
      </div>
      <button data-test="knobel-abbrechen" onClick={() => setSpiel(null)} style={{ ...stil.weich, width: "100%" }}>Andere Knobelei wählen</button>
    </div>
  );
}
