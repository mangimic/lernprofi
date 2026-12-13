import { useEffect, useRef, useState } from "react";
import { useApp } from "../appContext.jsx";
import { heutigerTag, lernspur } from "../calc/lerntage.js";
import { ZEIT_STUFEN, SPIELE_SCHALTER, spielAktiv, zeitHeute, GESPRAECH_BEREICHE, gespraechDesTages } from "../calc/elternWerkzeuge.js";
import { PAUSEN_INTERVALLE, TAGESFORM_MODI } from "../calc/tagesform.js";
import { idbStorage } from "../idbShim.js";
import { syncStatus, hochladen, herunterladen, konfliktUeberschreiben } from "../sync.js";
import { kontoStatus, kontoRegistrieren, kontoAnmelden, kontoAbmelden, kontoRettungHinterlegen, kontoLoeschen, kontoEinladungErzeugen, emailNormal, EMAIL_GUELTIG } from "../konto.js";
import { entsperrenMitPasswort, rettungAnlegen } from "../vault.js";
import { kiStatus, kiDeckelSetzen, kiErklaeren, kiBericht, kiSaetze } from "../ki.js";
import { berichtDaten } from "../calc/bericht.js";
import { BAUSTEINE, stundenplanAusText, stundenplanAlsText, mittagErzwingen } from "../calc/wochenplan.js";
import { modulAn, modulInfo } from "../calc/module.js";
import { KLASSEN_WAEHLBAR, bereicheFuerKlasse, klasseWechseln, vorleseModus } from "../calc/klassen.js";
import { aktiveKarten } from "../calc/karteikarten.js";
import { kastenZaehler } from "../calc/karteikasten.js";

/* Elternbereich (eigener Tab, nur nach Entsperren mit dem Eltern-Passwort):
   Profil · Tagesziel · Stufen-Steuerung · neutrale Lern-Übersicht ·
   Backup/Import (inkl. Alt-App-Übernahme mit Bericht) · PIN · Sperren. */

const STUFEN_FELDER = [
  { key: "subj", name: "Subjekte" }, { key: "praed", name: "Prädikate" },
  { key: "rede", name: "Wörtliche Rede" }, { key: "zeit", name: "⏳ Zeitformen" },
  { key: "wa", name: "🏷️ Wortarten" }, { key: "faelle", name: "Die 4 Fälle" },
  { key: "gk", name: "🔠 Groß & Klein" }, { key: "gws", name: "Grundwortschatz" },
  { key: "gesch", name: "📚 Geschichten-Werkstatt" }, { key: "dd", name: "das oder dass?" },
  { key: "doppel", name: "🔡 Doppelte Mitlaute" }, { key: "wochenwort", name: "Wörter der Woche" },
  { key: "mrechnen", name: "Rechnen" }, { key: "mzahlen", name: "Zahlen-Profi" },
  { key: "mgeo", name: "Formen & Flächen" }, { key: "mgroessen", name: "Größen" },
  { key: "mdaten", name: "Daten & Zufall" },
  { key: "sstrom", name: "Strom & Energie" }, { key: "srad", name: "Radfahrprüfung" },
  { key: "skarte", name: "Karten & BW" }, { key: "sgemeinde", name: "Gemeinde" },
  { key: "skoerper", name: "Körper" }, { key: "szeit", name: "Zeit & Geschichte" },
  { key: "mgleich", name: "Gleichungen" }, { key: "mklammer", name: "Klammern" },
  { key: "mschriftmal", name: "Schriftlich mal" },
  { key: "sdwissen", name: "Wissenswertes Deutschland" }, { key: "sdlaender", name: "Bundesländer" }, { key: "sdnachbarn", name: "Nachbarländer" },
  { key: "sdnatur", name: "Seen, Flüsse, Gebirge" }, { key: "hymne", name: "Nationalhymne" },
  { key: "stark", name: "Stark mit Leo" },
];


/* 📑 Eltern-Navigation: sechs Aufgaben-Gruppen statt einer langen Liste. */
const ELTERN_GRUPPEN = [
  { key: "stand", name: "📈 Lernstand" },
  { key: "regeln", name: "Üben & Regeln" },
  { key: "plan", name: "Plan & Termine" },
  { key: "material", name: "Material" },
  { key: "leo", name: "Leo (KI)" },
  { key: "konto", name: "Konto & Daten" },
];

function Karte({ children, test }) {
  const { T } = useApp();
  return (
    <div data-test={test} style={{ background: T.karte, borderRadius: T.radius, padding: T.abstand, marginBottom: T.abstand }}>
      {children}
    </div>
  );
}

function Seg({ werte, aktiv, auf, test }) {
  const { T } = useApp();
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {werte.map((w) => (
        <button key={w.v} data-test={test ? `${test}-${w.v}` : undefined} onClick={() => auf(w.v)}
          style={{
            flex: 1, fontWeight: 700, minHeight: 40,
            background: aktiv === w.v ? T.primaer : T.weich,
            color: aktiv === w.v ? T.primaerText : T.text,
          }}>
          {w.label}
        </button>
      ))}
    </div>
  );
}

export default function Eltern() {
  const { data, logChange, T, tresor, heute, autoSync, navTo } = useApp();
  const datei = useRef(null);
  const [meldung, setMeldung] = useState("");
  const [bericht, setBericht] = useState(null);
  const [pinNeu, setPinNeu] = useState({ pw: "", pin: "" });
  const [terminNeu, setTerminNeu] = useState({ tag: "", art: "ka", fach: "" }); // Termin-Eingabe
  const [katEntwurf, setKatEntwurf] = useState(null); // Plan-Kategorien im Bearbeiten-Modus
  const [schuleEntwurf, setSchuleEntwurf] = useState(null); // 🏫 Stundenplan-Text im Bearbeiten (null = gespeicherter Stand)

  const feld = {
    width: "100%", minHeight: "var(--touch)", fontSize: "var(--schrift)",
    borderRadius: "var(--radius-klein)", border: "1px solid var(--rand)",
    padding: "0 12px", marginBottom: 8, background: "var(--grund)", color: "var(--text)",
    boxSizing: "border-box",
  };

  const einstellung = (aenderung, text) =>
    logChange({ ...data, einstellungen: { ...data.einstellungen, ...aenderung } }, "einstellungen", "geaendert", text);

  const vorgabe = data.einstellungen.stufenVorgabe;
  const feldVorgabe = (key, v) => {
    const felder = { ...vorgabe.felder };
    if (v === 0) delete felder[key]; else felder[key] = v;
    einstellung({ stufenVorgabe: { ...vorgabe, felder } }, `Stufe für ${key} ${v === 0 ? "wieder automatisch" : "fest auf " + v}`);
  };

  const exportieren = () => {
    try {
      const blob = new Blob([tresor.exportJson()], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `lernprofi-backup-${heute}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      setMeldung("Backup gespeichert (Download-Ordner).");
    } catch { setMeldung("Export hat nicht geklappt – bitte noch einmal."); }
  };

  const importieren = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const leser = new FileReader();
    leser.onload = () => {
      try {
        const b = tresor.importJson(String(leser.result));
        setBericht(b);
        setMeldung("✅ Lernstand übernommen – Bericht siehe unten.");
      } catch { setMeldung("Die Datei konnte nicht gelesen werden."); setBericht(null); }
    };
    leser.readAsText(f);
    e.target.value = "";
  };

  const pinAendern = async () => {
    try {
      await tresor.pinAendern(pinNeu.pw, pinNeu.pin);
      setPinNeu({ pw: "", pin: "" });
      setMeldung("✅ Neue Lern-PIN gespeichert.");
    } catch (fehler) { setMeldung(fehler?.message || "Das hat nicht geklappt."); }
  };

  const tage = (data.lernstand.lerntage || []).slice(-14).reverse();
  const spur = lernspur(data.lernstand.lerntage, heute);
  const tagHeute = heutigerTag(data.lernstand.lerntage, heute);

  // ☁️ Geräte-Abgleich
  const [sync, setSync] = useState(null);           // Status von /api/meta
  const [syncMeldung, setSyncMeldung] = useState("");
  const [frage, setFrage] = useState(null);         // "laden" | {typ:"konflikt", serverRev}
  useEffect(() => { syncStatus().then(setSync); }, []);

  // 👪 Familien-Konto (v0.71): Status anzeigen, verknüpfen/anmelden/abmelden.
  const [konto, setKonto] = useState(null);         // Antwort von GET /api/konto
  const [kontoForm, setKontoForm] = useState({ email: "", passwort: "" });
  const [kontoMeldung, setKontoMeldung] = useState("");
  useEffect(() => { kontoStatus().then(setKonto); }, []);
  const kontoAktion = async (arbeit) => {
    setKontoMeldung("");
    try {
      const erg = await arbeit();
      if (erg && erg.ok === false) { setKontoMeldung(`⚠️ ${erg.fehler || "Das hat nicht geklappt."}`); return; }
      setKontoForm({ email: "", passwort: "" });
      setKonto(await kontoStatus());
    } catch {
      setKontoMeldung("⚠️ Der Server ist gerade nicht erreichbar.");
    }
  };
  // 🧯 Wiederherstellungs-Code: Eltern-Passwort öffnet den Umschlag,
  // ein frischer Code wird dritter Umschlag (und ersetzt einen alten).
  // Ist das Konto verknüpft, wird sein Anmelde-Beweis gleich hinterlegt.
  const [rett, setRett] = useState({ pw: "", code: null, meldung: "" });
  const rettErzeugen = async () => {
    setRett((r) => ({ ...r, meldung: "" }));
    try {
      const code = await rettungAnlegen(rett.pw, idbStorage);
      let meldung = "ℹ️ Lokal aktiv. Sobald das Familien-Konto verknüpft ist, erzeugt den Code bitte NEU – dann kann er sich auch am Konto anmelden.";
      if (konto?.angemeldet && konto.email) {
        try {
          const erg = await kontoRettungHinterlegen(konto.email, code);
          meldung = erg.ok
            ? "✅ Auch am Familien-Konto hinterlegt – der Code kann sich dort anmelden (für neue Geräte)."
            : `⚠️ Lokal aktiv, aber am Konto nicht hinterlegt: ${erg.fehler || "unbekannter Fehler"}`;
        } catch { meldung = "⚠️ Lokal aktiv; das Konto war gerade nicht erreichbar – bitte später NEU erzeugen."; }
      }
      setRett({ pw: "", code, meldung });
    } catch (e) {
      setRett((r) => ({ ...r, meldung: `⚠️ ${e?.message || "Das hat nicht geklappt."}` }));
    }
  };
  const rettDrucken = () => {
    const w = window.open("", "_blank", "noopener,width=600,height=500");
    if (!w) return;
    w.document.write(`<!doctype html><title>Wiederherstellungs-Code</title>
      <body style="font-family:system-ui;padding:40px">
      <h2>Leos Welten – Wiederherstellungs-Code</h2>
      <p>Öffnet den Tresor, falls das Eltern-Passwort verloren geht.<br>
      Gut aufbewahren (z.&nbsp;B. zu den Zeugnissen) – wer den Zettel hat, kommt an die Lerndaten.</p>
      <p style="font-size:26px;font-family:ui-monospace,monospace;letter-spacing:1px"><b>${rett.code}</b></p>
      <p>Weg: Sperrbildschirm → Eltern-Zugang → „Passwort vergessen“.</p>
      <script>window.print()</script></body>`);
    w.document.close();
  };

  // 🎟️ Einladungs-Codes (nur Stamm-Konto): ein Code = genau eine neue
  // Familie. Die Codes werden nur hier angezeigt – persönlich weitergeben.
  const [einladungen, setEinladungen] = useState([]);
  const [einladungMeldung, setEinladungMeldung] = useState("");
  const einladungNeu = async () => {
    setEinladungMeldung("");
    try {
      const erg = await kontoEinladungErzeugen();
      if (!erg.ok) { setEinladungMeldung(`⚠️ ${erg.fehler || "Das hat nicht geklappt."}`); return; }
      // 🎟️ Fertiger Einladungs-LINK: öffnet die Einrichtung mit vorausgefülltem Code.
      const link = `${globalThis.location.origin}/?einladung=${erg.code}`;
      setEinladungen((liste) => [{ code: erg.code, link }, ...liste]);
    } catch { setEinladungMeldung("⚠️ Der Server ist gerade nicht erreichbar."); }
  };
  const einladungKopieren = async (e) => {
    const text = `Hallo! Wir laden euch zu Leos Welten ein Öffnet einfach diesen Link und richtet euer Familien-Konto ein: ${e.link}`;
    try {
      await navigator.clipboard.writeText(text);
      setEinladungMeldung("✅ Einladung kopiert – einfach in eure Nachricht einfügen.");
    } catch {
      setEinladungMeldung("⚠️ Kopieren klappte nicht – den Link bitte markieren und von Hand kopieren.");
    }
  };

  // 🗑️ Löschkonzept (DSGVO): entfernt Konto, Tresor-Chiffrate und alle
  // Dokumente ENDGÜLTIG vom Server. Lokale Gerätedaten bleiben.
  const [loeschPw, setLoeschPw] = useState("");
  const kontoEntfernen = async () => {
    setKontoMeldung("");
    try {
      const erg = await kontoLoeschen(konto.email, loeschPw);
      if (!erg.ok) { setKontoMeldung(`⚠️ ${erg.fehler || "Löschen fehlgeschlagen."}`); return; }
      setLoeschPw("");
      setKonto(await kontoStatus());
      setKontoMeldung("✅ Konto und alle Server-Daten sind endgültig gelöscht. Die lokale Kopie auf diesem Gerät bleibt – sichert sie bei Bedarf über den Backup-Export.");
    } catch { setKontoMeldung("⚠️ Der Server ist gerade nicht erreichbar."); }
  };

  // Stamm-Verknüpfung: das Passwort wird ERST lokal am Tresor geprüft,
  // damit Konto-Passwort und Tresor-Passwort garantiert dasselbe sind.
  const stammVerknuepfen = () => kontoAktion(async () => {
    if (!EMAIL_GUELTIG.test(emailNormal(kontoForm.email))) return { ok: false, fehler: "Bitte eine gültige E-Mail angeben." };
    try { await entsperrenMitPasswort(kontoForm.passwort, idbStorage); }
    catch { return { ok: false, fehler: "Das ist nicht euer Eltern-Passwort (es muss dasselbe wie am Tresor sein)." }; }
    return kontoRegistrieren({ stamm: true, email: kontoForm.email, passwort: kontoForm.passwort });
  });

  // 🤖 KI-Status (Deckel, Verbrauch)
  const [ki, setKi] = useState(null);
  const [kiTest, setKiTest] = useState(null); // Verbindungstest: null | {laden} | {ok,…} | {grund, detail}
  const [wBericht, setWBericht] = useState(null); // Wochenbericht: null | {laden} | {ok, gut, beobachtung, tipps} | {grund}
  const [saetzeWoerter, setSaetzeWoerter] = useState("");
  const [vorschlaege, setVorschlaege] = useState(null); // null | {laden} | {saetze, auswahl} | {grund}
  useEffect(() => { kiStatus().then(setKi); }, []);
  const [tab, setTab] = useState("stand"); // 📑 aktive Gruppe der Eltern-Navigation
  const syncAktion = async (arbeit, erfolgsText) => {
    setSyncMeldung("⏳ Einen Moment …"); setFrage(null);
    const erg = await arbeit();
    if (erg.ok) { setSyncMeldung(erfolgsText(erg)); setSync(await syncStatus()); return erg; }
    if (erg.grund === "konflikt") { setFrage({ typ: "konflikt", serverRev: erg.serverRev }); setSyncMeldung(""); }
    else if (erg.grund === "lokal-leer") setSyncMeldung("Auf diesem Gerät ist noch kein Tresor gespeichert.");
    else if (erg.grund === "server-leer") setSyncMeldung("Auf dem Server liegt noch kein Stand – erst einmal hochladen.");
    else setSyncMeldung("Das hat nicht geklappt – bitte später noch einmal.");
    return erg;
  };
  const ladenBestaetigt = async () => {
    const erg = await syncAktion(() => herunterladen(idbStorage), () => "✅ Server-Stand übernommen – die App startet neu …");
    if (erg.ok) setTimeout(() => window.location.reload(), 900);
  };

  return (
    <div data-test="eltern-karte">
      <h2>Elternbereich</h2>

      {/* 📑 Gruppen-Navigation: eine Aufgabe, eine Ansicht – statt einer
          endlosen Liste. Die Leiste klebt oben und scrollt seitlich. */}
      <div data-test="eltern-tabs" style={{
        position: "sticky", top: 0, zIndex: 5, display: "flex", gap: 6, overflowX: "auto",
        padding: "8px 2px", margin: "0 -2px 10px", background: "var(--grund)",
      }}>
        {/* 🧩 Gruppen abgeschalteter Module (Plan, Leo) fehlen im Lern-App-Kern */}
        {ELTERN_GRUPPEN.filter((g) => (g.key !== "plan" || modulAn(data, "plan")) && (g.key !== "leo" || modulAn(data, "ki"))).map((g) => (
          <button key={g.key} data-test={`eb-tab-${g.key}`} onClick={() => setTab(g.key)}
            style={{
              whiteSpace: "nowrap", fontWeight: 700, borderRadius: 20, padding: "8px 14px",
              height: "auto", flexShrink: 0,
              background: tab === g.key ? T.primaer : T.karte,
              color: tab === g.key ? T.primaerText : T.text,
            }}>
            {g.name}
          </button>
        ))}
      </div>

      {tab === "stand" && (<>
      <Karte test="eltern-uebersicht">
        <b>📈 Lern-Übersicht</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Nur Zahlen, keine Bewertung. Heute: {tagHeute.missionen} Mission{tagHeute.missionen === 1 ? "" : "en"}
          {tagHeute.zielErreicht ? " · Ziel erreicht" : ""}{spur > 0 ? ` · 🛤️ Lernspur ${spur} Tag${spur === 1 ? "" : "e"}` : ""}
          {" · 🪙 "}{data.lernstand.muenzen} Münzen
        </p>
        {tage.length ? (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--schrift-klein)" }}>
            <thead><tr style={{ textAlign: "left", color: T.textLeise }}><th>Tag</th><th>Tagesform</th><th style={{ textAlign: "center" }}>Aufgaben</th><th style={{ textAlign: "center" }}>Missionen</th><th style={{ textAlign: "center" }}>Ziel</th></tr></thead>
            <tbody>
              {tage.map((t) => (
                <tr key={t.tag}><td>{t.tag}</td><td>{TAGESFORM_MODI[t.form] || "–"}</td><td style={{ textAlign: "center" }}>{t.aufgaben}</td><td style={{ textAlign: "center" }}>{t.missionen}</td><td style={{ textAlign: "center" }}>{t.zielErreicht ? "🎯" : "–"}</td></tr>
              ))}
            </tbody>
          </table>
        ) : <p style={{ color: T.textLeise }}>Noch keine Lerntage – die Übersicht füllt sich beim Üben.</p>}
      </Karte>

      {modulAn(data, "ki") && (
      <Karte test="eltern-bericht">
        <b>Leos Wochenbericht</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Leo fasst die letzten 7 Tage zusammen: Lichtblicke, eine Beobachtung, 2-3 Tipps.
          Es gehen nur anonyme Zähler zum Server – nie der Name, nie Texte des Kindes.
        </p>
        {!data.einstellungen.ki.bericht ? (
          <p data-test="bericht-hinweis" style={{ margin: 0, color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
            Oben bei den KI-Funktionen „📊 Wochenbericht“ freigeben, dann geht es hier los.
          </p>
        ) : (
          <>
            <button data-test="bericht-knopf" disabled={!!wBericht?.laden || !ki?.verfuegbar}
              onClick={async () => {
                setWBericht({ laden: true });
                setWBericht(await kiBericht({ daten: berichtDaten(data, heute), modell: data.einstellungen.ki.modell }));
              }}
              style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700 }}>
              {wBericht?.laden ? "Leo schaut auf die Woche …" : "Wochenbericht erstellen"}
            </button>
            {wBericht && !wBericht.laden && (wBericht.ok ? (
              <div data-test="bericht-ansicht" style={{ marginTop: 10, background: T.grund, borderRadius: T.radiusKlein, padding: "10px 12px" }}>
                {wBericht.zuerst && (
                  <p data-test="bericht-zuerst" style={{ margin: "0 0 8px", fontWeight: 800 }}>{wBericht.zuerst}</p>
                )}
                {wBericht.gut.map((g, i) => <p key={i} style={{ margin: "0 0 6px" }}>⭐ {g}</p>)}
                <p style={{ margin: "0 0 6px" }}>👀 {wBericht.beobachtung}</p>
                {wBericht.tipps.map((t2, i) => <p key={i} style={{ margin: "0 0 6px" }}>{t2}</p>)}
                <p style={{ margin: 0, color: T.textLeise, fontSize: "12.5px" }}>
                  Kosten: {String(wBericht.kostenCent).replace(".", ",")} ct · Der Bericht wird nicht gespeichert.
                </p>
              </div>
            ) : (
              <p data-test="bericht-fehler" style={{ margin: "8px 0 0", color: "var(--warn)", fontSize: "var(--schrift-klein)" }}>
                {wBericht.grund === "deckel" ? "⚠️ Der Monatsdeckel ist erreicht."
                  : "⚠️ Das hat gerade nicht geklappt – bitte nochmal versuchen."}
              </p>
            ))}
          </>
        )}
      </Karte>
      )}

      <Karte test="eltern-gespraech">
        <b>Gesprächsimpulse</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Das sind keine Tests, sondern <b>Tür-Öffner</b> – Gespräche, die prägen, lange bevor es
          darauf ankommt. Sie passen gut zu dem, was Ihr Kind in „💪 Stark mit Leo“ übt.
        </p>
        <p data-test="gespraech-tages" style={{ background: T.grund, borderRadius: T.radiusKlein, padding: "10px 12px" }}>
          🌟 <b>Frage des Tages</b> ({gespraechDesTages(heute).bereich}):<br />„{gespraechDesTages(heute).frage}“
        </p>
        <p style={{ background: T.grund, borderRadius: T.radiusKlein, padding: "10px 12px", fontSize: "var(--schrift-klein)" }}>
          💡 <b>So klappt es am besten:</b> nebenbei fragen (Auto, Abendessen, Zähneputzen) statt im
          Verhör-Modus · selbst zuerst etwas Eigenes erzählen · Antworten stehen lassen, nicht sofort
          verbessern oder trösten · eine Frage pro Tag reicht völlig.
        </p>
        {GESPRAECH_BEREICHE.map((b) => (
          <details key={b.titel} data-test="gespraech-bereich" style={{ marginTop: 6 }}>
            <summary style={{ cursor: "pointer", fontWeight: 700 }}>{b.emoji} {b.titel}</summary>
            <ol style={{ margin: "6px 0 6px 18px", padding: 0 }}>
              {b.fragen.map((f, i) => <li key={i} style={{ marginBottom: 8 }}>{f}</li>)}
            </ol>
          </details>
        ))}
        <p style={{ marginTop: 8, color: T.textLeise, fontSize: "12.5px" }}>
          Alles bleibt im verschlüsselten Tresor – die App speichert keine Antworten. Die Fragen sind
          an eine Coaching-Fragensammlung angelehnt und für 8–10 Jahre übersetzt.
        </p>
      </Karte>
      </>)}
      {tab === "regeln" && (<>
      <Karte test="eltern-ziel">
        <b>Tagesziel</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          So viele Mini-Missionen (je 4 Aufgaben) füllen die Lernspur.
        </p>
        <Seg test="ziel" werte={[2, 3, 4, 5, 6].map((v) => ({ v, label: String(v) }))}
          aktiv={data.einstellungen.missionsZiel}
          auf={(v) => einstellung({ missionsZiel: v }, `Tagesziel auf ${v} Missionen`)} />
      </Karte>

      <Karte test="eltern-stufen">
        <b>🎚️ Stufen steuern</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          <b>Auto</b> = Stufen werden durchs Üben freigeschaltet · <b>1–3</b> = fest.
          Die Vorgabe je Lernfeld schlägt die globale.
        </p>
        <Seg test="stufe-global" werte={[{ v: 0, label: "Auto" }, { v: 1, label: "1" }, { v: 2, label: "2" }, { v: 3, label: "3" }]}
          aktiv={vorgabe.global}
          auf={(v) => einstellung({ stufenVorgabe: { ...vorgabe, global: v } }, `Globale Stufe: ${v === 0 ? "automatisch" : v}`)} />
        <details style={{ marginTop: 8 }}>
          <summary style={{ cursor: "pointer", color: T.textLeise }}>Je Lernfeld einstellen</summary>
          {/* 🎒 Klasse 1/2: die Lernfelder der Klasse; 3/4: die bewährte Liste */}
          {(data.profil.klasse <= 2
            ? bereicheFuerKlasse(data.profil.klasse).filter((b) => b.typ !== "modul").map((b) => ({ key: b.key, name: b.name }))
            : STUFEN_FELDER).map((f) => (
            <div key={f.key} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
              <span style={{ flex: 1, fontSize: "var(--schrift-klein)" }}>{f.name}</span>
              <div style={{ flex: 1 }}>
                <Seg werte={[{ v: 0, label: "Auto" }, { v: 1, label: "1" }, { v: 2, label: "2" }, { v: 3, label: "3" }]}
                  aktiv={vorgabe.felder[f.key] || 0} auf={(v) => feldVorgabe(f.key, v)} />
              </div>
            </div>
          ))}
        </details>
      </Karte>

      <Karte test="eltern-lernen">
        <b>Lernen</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          <b>Tagesform-Frage:</b> Beim ersten Üben des Tages fragt Leo, wie sich Lernen heute
          anfühlt. An schweren Tagen werden die Mini-Missionen kürzer (3 statt 4 Aufgaben), das
          Tagesziel kleiner und die Stufen steigen nicht – die Antwort gilt nur für den einen Tag
          und ist keine Bewertung.
        </p>
        <Seg test="tagesform-aktiv" werte={[{ v: 1, label: "An" }, { v: 0, label: "Aus" }]}
          aktiv={data.einstellungen.tagesformAktiv ? 1 : 0}
          auf={(v) => einstellung({ tagesformAktiv: v === 1 }, `Tagesform-Frage ${v === 1 ? "an" : "aus"}`)} />
        <p style={{ margin: "14px 0 8px" }}><b>Vorlesen</b></p>
        <p style={{ margin: "0 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Fragen und Antworten über die Sprachausgabe des Geräts vorlesen – ohne Internet, nichts verlässt das Gerät.
          <b> Auto</b> liest jede Frage von selbst vor (Standard in Klasse 1), <b>Knopf</b> zeigt einen Lautsprecher
          (Standard in Klasse 2).
        </p>
        <Seg test="vorlesen" werte={[{ v: "auto", label: "Auto" }, { v: "knopf", label: "Knopf" }, { v: "aus", label: "Aus" }]}
          aktiv={vorleseModus(data.einstellungen, data.profil.klasse)}
          auf={(v) => einstellung({ vorlesen: v }, `Vorlesen: ${v}`)} />
        <p style={{ margin: "14px 0 8px" }}><b>🤸 Bewegungspausen</b></p>
        <p style={{ margin: "0 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Nach dieser Fokuszeit schlägt Leo eine kurze Bewegungspause vor – das beste Mittel gegen
          Aufmerksamkeits-Ermüdung. Die Pausenzeit zählt nicht als Lernzeit.
        </p>
        <Seg test="pausen-aktiv" werte={[{ v: 1, label: "An" }, { v: 0, label: "Aus" }]}
          aktiv={data.einstellungen.pausenAktiv ? 1 : 0}
          auf={(v) => einstellung({ pausenAktiv: v === 1 }, `Bewegungspausen ${v === 1 ? "an" : "aus"}`)} />
        {data.einstellungen.pausenAktiv && (
          <div style={{ marginTop: 8 }}>
            <Seg test="pausen-intervall" werte={PAUSEN_INTERVALLE.map((v) => ({ v, label: `${v} Min` }))}
              aktiv={data.einstellungen.pausenIntervall}
              auf={(v) => einstellung({ pausenIntervall: v }, `Bewegungspause alle ${v} Minuten`)} />
          </div>
        )}
        <p data-test="fokus-rekord" style={{ margin: "12px 0 0", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          🔥 Fokus-Serien-Rekord: <b>{data.lernstand.fokusRekord}</b> gelöste Aufgaben am Stück
          (Abstand unter 90 Sekunden) – Dranbleiben zählt, nicht nur Richtigkeit.
        </p>
      </Karte>

      <Karte test="eltern-spiele">
        <b>Spiele & Lernzeit</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Deaktivierte Spiele verschwinden aus der Spielhalle – die Lernfelder bleiben immer verfügbar.
        </p>
        {SPIELE_SCHALTER.map((s) => (
          <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
            <span style={{ flex: 1, fontSize: "var(--schrift-klein)" }}>{s.name}</span>
            <div style={{ flex: 1 }}>
              <Seg test={`spiel-an-${s.id}`} werte={[{ v: 1, label: "An" }, { v: 0, label: "Aus" }]}
                aktiv={spielAktiv(data.einstellungen, s.id) ? 1 : 0}
                auf={(v) => einstellung(
                  { spieleAktiv: { ...data.einstellungen.spieleAktiv, [s.id]: v === 1 } },
                  `${s.name} ${v === 1 ? "eingeschaltet" : "ausgeblendet"}`,
                )} />
            </div>
          </div>
        ))}
        <p style={{ margin: "14px 0 8px" }}><b>Spiele freischalten (erst üben, dann spielen)</b></p>
        <p style={{ margin: "0 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Ist die Freischaltung an, kostet jeder Spielbesuch <b>1 Münze</b> – verdient pro Übungsrunde.
        </p>
        <Seg test="muenzen-aktiv" werte={[{ v: 1, label: "An" }, { v: 0, label: "Aus" }]}
          aktiv={data.einstellungen.muenzenAktiv ? 1 : 0}
          auf={(v) => einstellung({ muenzenAktiv: v === 1 }, `Münz-Freischaltung ${v === 1 ? "an" : "aus"}`)} />
        <button data-test="muenz-geschenk" style={{ width: "100%", marginTop: 8, background: T.weich, color: T.text, fontWeight: 700 }}
          onClick={() => logChange(
            { ...data, lernstand: { ...data.lernstand, muenzen: data.lernstand.muenzen + 3 } },
            "spiele", "geaendert", "3 Münzen geschenkt",
          )}>
          3 Münzen schenken (jetzt {data.lernstand.muenzen})
        </button>
        <p style={{ margin: "14px 0 8px" }}><b>Lernzeit pro Tag (Time-Boxing)</b></p>
        <p style={{ margin: "0 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Ist die Zeit um, zeigt die App einen freundlichen Stopp-Bildschirm. Gezählt wird nur,
          solange die App sichtbar ist. Empfohlen: <b>20 Minuten</b>.
        </p>
        <Seg test="zeit-limit" werte={ZEIT_STUFEN.map((v) => ({ v, label: v === 0 ? "Aus" : `${v}` }))}
          aktiv={data.einstellungen.zeitLimit}
          auf={(v) => einstellung({ zeitLimit: v }, `Tageslimit: ${v === 0 ? "aus" : v + " Minuten"}`)} />
        <p data-test="zeit-verbraucht" style={{ margin: "8px 0", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Heute verbraucht: <b>{Math.floor(zeitHeute(data.lernstand.zeit, heute).sek / 60)} Min</b>
          {data.einstellungen.zeitLimit > 0 ? ` von ${data.einstellungen.zeitLimit} Min` : ""}.
        </p>
        <button data-test="zeit-frei" style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700 }}
          onClick={() => logChange(
            { ...data, lernstand: { ...data.lernstand, zeit: { tag: heute, sek: 0 } } },
            "einstellungen", "geaendert", "Lernzeit für heute wieder freigegeben",
          )}>
          Heute wieder freigeben (Zähler auf 0)
        </button>
      </Karte>

      {modulAn(data, "ki") && modulAn(data, "schrift") && (
      <Karte test="eltern-saetze">
        <b>Persönliche Übungssätze</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Leo baut Abschreib-Sätze aus den Interessen Ihres Kindes fürs Schreib-Training.
          Sie sehen jeden Satz <b>vor</b> dem Einspielen und wählen aus – nichts landet ungeprüft beim Kind.
        </p>
        {data.einstellungen.eigeneSaetze.length > 0 && (
          <div data-test="eigene-saetze" style={{ background: T.grund, borderRadius: T.radiusKlein, padding: "8px 12px", marginBottom: 8 }}>
            <p style={{ margin: "0 0 4px", fontSize: "var(--schrift-klein)" }}>
              <b>Aktiv im Schreib-Training ({data.einstellungen.eigeneSaetze.length}):</b>
            </p>
            {data.einstellungen.eigeneSaetze.map((s, i) => (
              <p key={i} style={{ margin: "0 0 2px", fontSize: "var(--schrift-klein)" }}>{s}</p>
            ))}
            <button data-test="saetze-leeren"
              onClick={() => einstellung({ eigeneSaetze: [] }, "Eigene Übungssätze entfernt")}
              style={{ marginTop: 4, background: "transparent", color: T.textLeise, fontSize: "12.5px", height: "auto", minHeight: 0, padding: 0 }}>
              ✖️ Entfernen (zurück zu den Welt-Sätzen)
            </button>
          </div>
        )}
        {!data.einstellungen.ki.saetze ? (
          <p data-test="saetze-hinweis" style={{ margin: 0, color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
            Oben bei den KI-Funktionen „🔤 Persönliche Übungssätze“ freigeben, dann geht es hier los.
          </p>
        ) : (
          <>
            <input data-test="saetze-woerter" type="text" value={saetzeWoerter}
              onChange={(e) => setSaetzeWoerter(e.target.value)} maxLength={200}
              placeholder="Interessen, z. B.: Fußball, Pferde, Lego"
              style={{ width: "100%", boxSizing: "border-box", minHeight: "var(--touch)", borderRadius: T.radiusKlein, border: `1px solid ${T.rand}`, padding: "0 12px", background: T.grund, color: T.text }} />
            <button data-test="saetze-holen" disabled={!!vorschlaege?.laden || saetzeWoerter.trim().length < 2 || !ki?.verfuegbar}
              onClick={async () => {
                setVorschlaege({ laden: true });
                const e = await kiSaetze({ woerter: saetzeWoerter.trim(), modell: data.einstellungen.ki.modell });
                setVorschlaege(e.ok ? { saetze: e.saetze, auswahl: e.saetze.map(() => true), kostenCent: e.kostenCent } : { grund: e.grund });
              }}
              style={{ width: "100%", marginTop: 8, background: T.weich, color: T.text, fontWeight: 700 }}>
              {vorschlaege?.laden ? "Leo denkt sich Sätze aus …" : "Vorschläge holen"}
            </button>
            {vorschlaege && !vorschlaege.laden && (vorschlaege.saetze ? (
              <div data-test="saetze-vorschlaege" style={{ marginTop: 10 }}>
                {vorschlaege.saetze.map((s, i) => (
                  <label key={i} data-test="satz-vorschlag" style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, fontSize: "var(--schrift-klein)" }}>
                    <input type="checkbox" checked={vorschlaege.auswahl[i]}
                      onChange={() => setVorschlaege({ ...vorschlaege, auswahl: vorschlaege.auswahl.map((a, j) => (j === i ? !a : a)) })} />
                    {s}
                  </label>
                ))}
                <button data-test="saetze-einspielen" disabled={!vorschlaege.auswahl.some(Boolean)}
                  onClick={() => {
                    const gewaehlt = vorschlaege.saetze.filter((_, i) => vorschlaege.auswahl[i]).slice(0, 12);
                    einstellung({ eigeneSaetze: gewaehlt }, `${gewaehlt.length} eigene Übungssätze freigegeben`);
                    setVorschlaege(null);
                    setSaetzeWoerter("");
                  }}
                  style={{ width: "100%", marginTop: 6, background: T.primaer, color: T.primaerText, fontWeight: 700 }}>
                  ✓ Ausgewählte freigeben und einspielen
                </button>
                <p style={{ margin: "6px 0 0", color: T.textLeise, fontSize: "12.5px" }}>
                  Kosten: {String(vorschlaege.kostenCent).replace(".", ",")} ct · Ersetzt die bisherigen eigenen Sätze.
                </p>
              </div>
            ) : (
              <p data-test="saetze-fehler" style={{ margin: "8px 0 0", color: "var(--warn)", fontSize: "var(--schrift-klein)" }}>
                {vorschlaege.grund === "deckel" ? "⚠️ Der Monatsdeckel ist erreicht."
                  : "⚠️ Das hat gerade nicht geklappt – bitte nochmal versuchen."}
              </p>
            ))}
          </>
        )}
      </Karte>
      )}
      </>)}
      {tab === "plan" && modulAn(data, "plan") && (<>
      <Karte test="eltern-schule">
        <b>Schulzeiten &amp; Stundenplan</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Je Zeile ein Tag, die Fächer der 1. bis 6. Stunde mit Komma getrennt. „-“ lässt eine Stunde frei,
          „(AG)“ hinter dem Fach markiert sie als freiwillig. Der Plan bleibt verschlüsselt im Tresor und
          erscheint im Wochenplan unter „Schulstunden“.
        </p>
        <textarea data-test="schule-text" rows={5} spellCheck={false}
          value={schuleEntwurf ?? stundenplanAlsText(data.einstellungen.schule.stunden)}
          onChange={(e) => setSchuleEntwurf(e.target.value)}
          style={{ ...feld, minHeight: 132, padding: "8px 12px", fontFamily: "inherit", lineHeight: 1.5, resize: "vertical" }} />
        <button data-test="schule-speichern" disabled={schuleEntwurf === null}
          onClick={() => {
            einstellung({ schule: { ...data.einstellungen.schule, stunden: stundenplanAusText(schuleEntwurf) } }, "Stundenplan gespeichert");
            setSchuleEntwurf(null);
          }}
          style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700, opacity: schuleEntwurf === null ? 0.55 : 1 }}>
          Stundenplan speichern
        </button>
        <p style={{ margin: "12px 0 6px", fontSize: "var(--schrift-klein)" }}>
          <b>Mittag &amp; Spielzeit</b> <span style={{ color: T.textLeise }}>– 13 bis 14 Uhr an allen Tagen im Wochenplan blocken</span>
        </p>
        <Seg test="mittag" werte={[{ v: 1, label: "An" }, { v: 0, label: "Aus" }]}
          aktiv={data.einstellungen.schule.mittag ? 1 : 0}
          auf={(v) => einstellung({
            schule: { ...data.einstellungen.schule, mittag: v === 1 },
            festeTermine: v === 1
              ? mittagErzwingen(data.einstellungen.festeTermine)
              : data.einstellungen.festeTermine.filter((f) => !(f.beginn === 780 && f.name === "Mittag & Spielzeit")),
          }, `Mittag & Spielzeit ${v === 1 ? "geblockt" : "freigegeben"}`)} />
      </Karte>

      <Karte test="eltern-termine">
        <b>Termine für den Wochenplan</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Klassenarbeiten, Kompass-Tests und Wörter der Woche eintragen – sie erscheinen im
          Wochenplan des Kindes, und der 🦁-Wächter empfiehlt, das Üben davor zu verteilen.
        </p>
        {data.einstellungen.termine.length > 0 && (
          <div style={{ marginBottom: 8 }}>
            {[...data.einstellungen.termine].sort((a, b) => a.tag.localeCompare(b.tag)).map((t) => (
              <div key={t.id} data-test="termin-zeile" style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, fontSize: "var(--schrift-klein)" }}>
                <span style={{ flex: 1 }}>
                  {{ ka: "📝 Klassenarbeit", kompass: "Kompass-Test", wdw: "Wörter der Woche" }[t.art]}
                  {t.fach ? ` · ${t.fach}` : ""} · {t.tag.split("-").reverse().join(".")}
                </span>
                <button data-test="termin-edit" aria-label="Termin bearbeiten"
                  onClick={() => setTerminNeu({ tag: t.tag, art: t.art, fach: t.fach || "", editId: t.id })}
                  style={{ background: "transparent", color: T.textLeise, padding: 0, minHeight: 0, height: "auto" }}>
                  ✏️
                </button>
                <button data-test="termin-weg"
                  onClick={() => einstellung({ termine: data.einstellungen.termine.filter((x) => x.id !== t.id) }, "Termin entfernt")}
                  style={{ background: "transparent", color: T.textLeise, padding: 0, minHeight: 0, height: "auto" }}>
                  ✖
                </button>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <input data-test="termin-tag" type="date" value={terminNeu.tag}
            onChange={(e) => setTerminNeu({ ...terminNeu, tag: e.target.value })}
            style={{ ...feld, width: "auto", flex: "1 1 150px", marginBottom: 0 }} />
          <select data-test="termin-art" value={terminNeu.art}
            onChange={(e) => setTerminNeu({ ...terminNeu, art: e.target.value })}
            style={{ ...feld, width: "auto", flex: "1 1 170px", marginBottom: 0 }}>
            <option value="ka">📝 Klassenarbeit</option>
            <option value="kompass">Kompass-Test</option>
            <option value="wdw">Wörter der Woche</option>
          </select>
          <input data-test="termin-fach" type="text" maxLength={40} placeholder="Fach/Thema (optional)"
            value={terminNeu.fach} onChange={(e) => setTerminNeu({ ...terminNeu, fach: e.target.value })}
            style={{ ...feld, width: "auto", flex: "1 1 160px", marginBottom: 0 }} />
          <button data-test="termin-plus" disabled={!/^\d{4}-\d{2}-\d{2}$/.test(terminNeu.tag)}
            onClick={() => {
              const eintrag = { tag: terminNeu.tag, art: terminNeu.art, fach: terminNeu.fach.trim() };
              if (terminNeu.editId != null) {
                einstellung({ termine: data.einstellungen.termine.map((t) => (t.id === terminNeu.editId ? { ...t, ...eintrag } : t)) }, "Termin bearbeitet");
              } else {
                const id = data.einstellungen.termine.reduce((m, t) => Math.max(m, t.id), 0) + 1;
                einstellung({ termine: [...data.einstellungen.termine, { id, ...eintrag }].slice(0, 60) }, "Termin eingetragen");
              }
              setTerminNeu({ tag: "", art: "ka", fach: "" });
            }}
            style={{ flex: "0 0 auto", background: T.primaer, color: T.primaerText, fontWeight: 700 }}>
            {terminNeu.editId != null ? "✓ Speichern" : "+ Eintragen"}
          </button>
          {terminNeu.editId != null && (
            <button data-test="termin-edit-abbruch" onClick={() => setTerminNeu({ tag: "", art: "ka", fach: "" })}
              style={{ flex: "0 0 auto", background: "transparent", color: T.textLeise }}>
              Abbrechen
            </button>
          )}
        </div>
      </Karte>

      <Karte test="eltern-kategorien">
        <b>Plan-Kategorien</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Die Kategorien im Wochenplan anpassen: umbenennen, ausblenden oder eigene ergänzen.
          Eigene Kategorien erscheinen in der Auswahl und landen als ⭐-Eintrag im Plan.
        </p>
        {!katEntwurf ? (
          <button data-test="kat-bearbeiten"
            onClick={() => {
              const o = data.einstellungen.bausteine || {};
              setKatEntwurf({
                aus: [...(o.aus || [])], namen: { ...o.namen },
                eigene: (o.eigene || []).map((k) => ({ ...k })), neuName: "", neuEmoji: "",
              });
            }}
            style={{ background: T.weich, color: T.text, fontWeight: 700 }}>
            Kategorien anpassen
          </button>
        ) : (
          <>
            {BAUSTEINE.filter((b) => !b.verborgen).map((b) => (
              <div key={b.typ} data-test="kat-zeile" style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <input type="checkbox" data-test={`kat-an-${b.typ}`}
                  checked={!katEntwurf.aus.includes(b.typ)}
                  onChange={() => setKatEntwurf({
                    ...katEntwurf,
                    aus: katEntwurf.aus.includes(b.typ) ? katEntwurf.aus.filter((x) => x !== b.typ) : [...katEntwurf.aus, b.typ],
                  })}
                  style={{ width: 20, height: 20 }} />
                <span style={{ width: 24, textAlign: "center" }}>{b.emoji}</span>
                <input data-test={`kat-name-${b.typ}`} type="text" maxLength={18} placeholder={b.name}
                  value={katEntwurf.namen[b.typ] || ""}
                  onChange={(e) => setKatEntwurf({ ...katEntwurf, namen: { ...katEntwurf.namen, [b.typ]: e.target.value } })}
                  style={{ ...feld, marginBottom: 0, flex: 1, width: "auto", minHeight: 36 }} />
              </div>
            ))}
            {katEntwurf.eigene.map((k) => (
              <div key={k.id} data-test="kat-eigen-zeile" style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ width: 28 }} />
                <span style={{ width: 24, textAlign: "center" }}>{k.emoji}</span>
                <span style={{ flex: 1, fontWeight: 700 }}>{k.name}</span>
                <button data-test={`kat-eigen-weg-${k.id}`} aria-label="Eigene Kategorie entfernen"
                  onClick={() => setKatEntwurf({ ...katEntwurf, eigene: katEntwurf.eigene.filter((x) => x.id !== k.id) })}
                  style={{ background: "transparent", color: T.textLeise, padding: 0, minHeight: 0, height: "auto" }}>
                  ✖
                </button>
              </div>
            ))}
            <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
              <input data-test="kat-eigen-emoji" type="text" maxLength={4} placeholder="⭐"
                value={katEntwurf.neuEmoji} onChange={(e) => setKatEntwurf({ ...katEntwurf, neuEmoji: e.target.value })}
                style={{ ...feld, marginBottom: 0, width: 64, textAlign: "center" }} />
              <input data-test="kat-eigen-name" type="text" maxLength={18} placeholder="Eigene Kategorie (z. B. Lego-Zeit)"
                value={katEntwurf.neuName} onChange={(e) => setKatEntwurf({ ...katEntwurf, neuName: e.target.value })}
                style={{ ...feld, marginBottom: 0, flex: 1, width: "auto" }} />
              <button data-test="kat-eigen-plus" disabled={!katEntwurf.neuName.trim()}
                onClick={() => {
                  const id = katEntwurf.eigene.reduce((m, k) => Math.max(m, k.id), 0) + 1;
                  setKatEntwurf({
                    ...katEntwurf, neuName: "", neuEmoji: "",
                    eigene: [...katEntwurf.eigene, { id, name: katEntwurf.neuName.trim().slice(0, 18), emoji: katEntwurf.neuEmoji.trim() || "⭐" }].slice(0, 20),
                  });
                }}
                style={{ flex: "0 0 auto", background: T.weich, color: T.text, fontWeight: 700, opacity: katEntwurf.neuName.trim() ? 1 : 0.5 }}>
                + Hinzu
              </button>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button data-test="kat-speichern"
                onClick={() => {
                  const namen = {};
                  for (const [typ, name] of Object.entries(katEntwurf.namen)) {
                    const t = String(name).trim().slice(0, 18);
                    const original = BAUSTEINE.find((b) => b.typ === typ);
                    if (t && original && t !== original.name) namen[typ] = t;
                  }
                  einstellung({ bausteine: { aus: katEntwurf.aus, namen, eigene: katEntwurf.eigene } }, "Plan-Kategorien angepasst");
                  setKatEntwurf(null);
                }}
                style={{ flex: 1, background: T.primaer, color: T.primaerText, fontWeight: 700 }}>
                ✓ Kategorien speichern
              </button>
              <button data-test="kat-abbrechen" onClick={() => setKatEntwurf(null)}
                style={{ flex: 1, background: "transparent", color: T.textLeise }}>
                Abbrechen
              </button>
            </div>
          </>
        )}
      </Karte>
      </>)}
      {tab === "material" && (<>
      <Karte test="eltern-karten">
        <b>Karteikarten (Kompass-Vorbereitung)</b>
        {(() => {
          const aktiv = aktiveKarten(data.einstellungen);
          const z = kastenZaehler(aktiv, data.lernstand.karteikasten.stand);
          return (
            <p data-test="karten-stand" style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
              <b>{aktiv.length} Karten aktiv</b> ({data.einstellungen.eigeneKarten.length} eigene, {data.einstellungen.kartenAus.length} ausgeblendet) ·
              Kasten-Stand: {z[1]} · 📦 {z[2]} · {z[3]} · {data.lernstand.karteikasten.runden} Runden gespielt.
              Unter „⚙️ Karten verwalten“ könnt ihr Karten ausblenden und eigene anlegen (z. B. die Lernwörter der Woche).
            </p>
          );
        })()}
        <button data-test="karten-oeffnen" onClick={() => navTo("karten")}
          style={{ background: T.weich, color: T.text, fontWeight: 700 }}>
          Karten ansehen, verwalten &amp; drucken
        </button>
      </Karte>

      {modulAn(data, "plan") && (
      <Karte test="eltern-doks">
        <b>Unterlagen (Dokumenten-Ablage)</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          {data.doks.length === 0
            ? "Noch leer. Legt hier PDFs und Bilder ab (z. B. die Kompass-Hefte) – verschlüsselt im Tresor, nur für euch lesbar."
            : `${data.doks.length} Dokument${data.doks.length === 1 ? "" : "e"} abgelegt – verschlüsselt im Tresor. Das Kind sieht sie über die Startseite.`}
          {" "}Kompass-Hefte in der 🧭-Kategorie werden aus den Übungen heraus verlinkt.
        </p>
        <button data-test="doks-oeffnen" onClick={() => navTo("doks")}
          style={{ background: T.weich, color: T.text, fontWeight: 700 }}>
          Ablage öffnen
        </button>
      </Karte>
      )}
      </>)}
      {tab === "leo" && modulAn(data, "ki") && (<>
      <Karte test="eltern-ki">
        <b>KI-Funktionen</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Jede Funktion einzeln freigeben (Standard: aus). Der Kostendeckel wird vom Server hart
          durchgesetzt; der Schlüssel liegt nur dort. Antworten sind immer kurz: höchstens 2 Blasen,
          eine Mach-Aufgabe – kein Lesestoff.
        </p>
        {[
          { key: "erklaeren", name: "„Erklär es mir anders“ (nach Fehlversuchen)", da: true },
          ...(modulAn(data, "schrift") ? [{ key: "schrift", name: "Schrift-Blick (Foto vom Blatt prüfen)", da: true }] : []),
          { key: "aufsatz", name: "Aufsatz-Check (Foto vom Text)", da: true },
          { key: "bericht", name: "Wochenbericht", da: true },
          ...(modulAn(data, "schrift") ? [{ key: "saetze", name: "Persönliche Übungssätze", da: true }] : []),
        ].map((f) => (
          <div key={f.key} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, opacity: f.da ? 1 : 0.55 }}>
            <span style={{ flex: 1, fontSize: "var(--schrift-klein)" }}>{f.name}{f.da ? "" : " · kommt als Nächstes"}</span>
            <div style={{ flex: "0 0 128px" }}>
              {f.da ? (
                <Seg test={`ki-${f.key}`} werte={[{ v: 1, label: "An" }, { v: 0, label: "Aus" }]}
                  aktiv={data.einstellungen.ki[f.key] ? 1 : 0}
                  auf={(v) => einstellung({ ki: { ...data.einstellungen.ki, [f.key]: v === 1 } }, `KI „${f.key}“ ${v === 1 ? "freigegeben" : "ausgeschaltet"}`)} />
              ) : (
                <span style={{ fontSize: "var(--schrift-klein)", color: T.textLeise }}>bald</span>
              )}
            </div>
          </div>
        ))}
        <p style={{ margin: "14px 0 4px", fontSize: "var(--schrift-klein)" }}><b>Leo-Modell</b></p>
        <Seg test="ki-modell" werte={[
          { v: "haiku", label: "Haiku · ~0,03 ct" },
          { v: "sonnet", label: "Sonnet · ~0,5 ct" },
          { v: "opus", label: "Opus · ~1 ct" },
        ]}
          aktiv={data.einstellungen.ki.modell}
          auf={(v) => einstellung({ ki: { ...data.einstellungen.ki, modell: v } }, `Leo-Modell: ${v}`)} />
        <p style={{ margin: "4px 0 0", color: T.textLeise, fontSize: "12.5px" }}>
          Preis pro Erklärung. Haiku ist flott und günstig, Sonnet unser empfohlener
          Mittelweg, Opus die beste Qualität – alle laufen unter demselben Monatsdeckel.
        </p>
        <div style={{ marginTop: 12 }}>
          {ki === null ? (
            <p style={{ color: T.textLeise, fontSize: "var(--schrift-klein)" }}>Prüfe KI-Server …</p>
          ) : !ki.verfuegbar ? (
            <p data-test="ki-meldung" style={{ color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
              {ki.grund === "kein-schluessel" ? "⚠️ Der Worker findet den API-Schlüssel nicht. Er muss als Secret (nicht Text!) unter dem Namen „lernprofiapi“ in den Worker-Settings → Variables and Secrets liegen – Anleitung: docs/DEPLOY-CLOUDFLARE.md."
                : ki.grund === "kein-kv" ? "⚠️ Der KV-Namespace fehlt noch (gleicher Schritt wie beim Geräte-Abgleich) – docs/DEPLOY-CLOUDFLARE.md."
                : ki.grund === "kein-zugang" ? "⚠️ Cloudflare Access hat die Anfrage nicht freigegeben – bitte neu anmelden."
                : "Gerade keine Verbindung zum Server – die Schalter wirken, sobald er erreichbar ist."}
            </p>
          ) : (
            <>
              <p style={{ margin: "0 0 4px", fontSize: "var(--schrift-klein)" }}><b>Monatsdeckel</b></p>
              <Seg test="ki-deckel" werte={[300, 500, 1000].filter((v) => v <= (ki.maxDeckelCent || 1000)).map((v) => ({ v, label: `${v / 100} €` }))}
                aktiv={ki.deckelCent}
                auf={async (v) => { const e = await kiDeckelSetzen(v); if (e.ok) setKi({ ...ki, deckelCent: e.deckelCent }); }} />
              <p data-test="ki-verbrauch" style={{ margin: "10px 0 4px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
                {ki.monat}: <b>{(ki.verbrauchtCent / 100).toFixed(2).replace(".", ",")} €</b> von {(ki.deckelCent / 100).toFixed(2).replace(".", ",")} € verbraucht
                {ki.verbrauchtCent >= ki.deckelCent * 0.8 ? " · ⚠️ Deckel fast erreicht" : ""}
              </p>
              <div style={{ height: 10, background: T.weich, borderRadius: 5, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(100, (ki.verbrauchtCent / ki.deckelCent) * 100)}%`, background: ki.verbrauchtCent >= ki.deckelCent * 0.8 ? "var(--warn)" : "var(--ok)" }} />
              </div>
              {ki.posten?.length > 0 && (
                <p style={{ margin: "8px 0 0", color: T.textLeise, fontSize: "12.5px" }}>
                  Zuletzt: {ki.posten.slice(0, 4).map((p2) => `${p2.zweck} (${String(p2.cent).replace(".", ",")} ct)`).join(" · ")}
                </p>
              )}
              {ki.letzterFehler && (
                <p data-test="ki-letzter-fehler" style={{ margin: "8px 0 0", color: "var(--warn)", fontSize: "12.5px", wordBreak: "break-word" }}>
                  ⚠️ Letzter KI-Fehler ({new Date(ki.letzterFehler.zeit).toLocaleString("de-DE")} · {ki.letzterFehler.zweck}):{" "}
                  <code>{ki.letzterFehler.detail}</code>
                </p>
              )}
              <button data-test="ki-test" disabled={!!kiTest?.laden}
                onClick={async () => {
                  setKiTest({ laden: true });
                  const e = await kiErklaeren({
                    fach: "Test", bereich: "Verbindungstest", frage: "Wie viele Beine hat eine Spinne?",
                    loesung: "8", tipp: "Zähle nach.", modell: data.einstellungen.ki.modell,
                  });
                  setKiTest(e);
                  setKi(await kiStatus()); // Verbrauch + letzter Fehler frisch anzeigen
                }}
                style={{ width: "100%", marginTop: 10, background: T.weich, color: T.text, fontWeight: 700 }}>
                {kiTest?.laden ? "Teste …" : "KI-Verbindung testen (kostet ~1 Erklärung)"}
              </button>
              {kiTest && !kiTest.laden && (
                <p data-test="ki-test-ergebnis" style={{ margin: "8px 0 0", fontSize: "var(--schrift-klein)", color: kiTest.ok ? T.ok : "var(--warn)", wordBreak: "break-word" }}>
                  {kiTest.ok
                    ? `✅ Leo hat geantwortet (Modell ${data.einstellungen.ki.modell}, ${String(kiTest.kostenCent).replace(".", ",")} ct) – die Verbindung steht.`
                    : kiTest.grund === "deckel" ? "⚠️ Der Monatsdeckel ist erreicht – Deckel erhöhen oder nächsten Monat abwarten."
                    : kiTest.grund === "offline" ? "⚠️ Keine Verbindung zum Server (offline?)."
                    : <>⚠️ Der Server meldet: <code>{kiTest.detail || kiTest.grund}</code> – bei „401/invalid x-api-key“ stimmt der Schlüssel nicht (nach einer Rotation neu als Secret „lernprofiapi“ setzen), bei „credit“ fehlt Guthaben im Anthropic-Konto.</>}
                </p>
              )}
            </>
          )}
        </div>
      </Karte>
      </>)}
      {tab === "konto" && (<>
      <Karte test="eltern-konto">
        <b>Familien-Konto</b>
        <p data-test="konto-status" style={{ margin: "4px 0 10px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          {konto === null ? "Prüfe Konto-Status …"
            : konto.angemeldet && konto.art === "sitzung" ? <>✅ Angemeldet{konto.email ? <> als <b>{konto.email}</b></> : ""} – dieses Gerät sichert in euren Konto-Tresor.</>
            : konto.angemeldet && konto.art === "stamm" && konto.email ? <>✅ Stamm-Konto verknüpft ({konto.email}) – dieses Gerät läuft über den Familien-Zugang.</>
            : konto.angemeldet && konto.art === "stamm" ? "🔗 Dieses Gerät läuft über den Familien-Zugang (Cloudflare Access). Mit E-Mail + Eltern-Passwort macht ihr daraus ein echtes Konto – Grundlage für die Anmeldung auf neuen Geräten."
            : konto.grund === "offline" ? "Gerade keine Verbindung zum Server – Konto-Status kommt wieder, sobald Netz da ist."
            : "Nicht angemeldet. Mit E-Mail + Eltern-Passwort meldet ihr dieses Gerät an eurem Familien-Konto an."}
        </p>
        {konto?.angemeldet && konto.art === "stamm" && !konto.email && (
          <>
            <input data-test="konto-email" style={feld} type="email" placeholder="E-Mail"
              value={kontoForm.email} onChange={(e) => setKontoForm({ ...kontoForm, email: e.target.value })} />
            <input data-test="konto-passwort" style={feld} type="password" placeholder="Eltern-Passwort (dasselbe wie am Tresor)"
              value={kontoForm.passwort} onChange={(e) => setKontoForm({ ...kontoForm, passwort: e.target.value })} />
            <button data-test="konto-verknuepfen" onClick={stammVerknuepfen}
              style={{ width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 700 }}>
              🔗 Konto anlegen und verknüpfen
            </button>
          </>
        )}
        {konto !== null && !konto.angemeldet && konto.grund !== "offline" && (
          <>
            <input data-test="konto-email" style={feld} type="email" placeholder="E-Mail"
              value={kontoForm.email} onChange={(e) => setKontoForm({ ...kontoForm, email: e.target.value })} />
            <input data-test="konto-passwort" style={feld} type="password" placeholder="Eltern-Passwort"
              value={kontoForm.passwort} onChange={(e) => setKontoForm({ ...kontoForm, passwort: e.target.value })} />
            <button data-test="konto-anmelden" onClick={() => kontoAktion(() => kontoAnmelden(kontoForm.email, kontoForm.passwort))}
              style={{ width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 700 }}>
              Anmelden
            </button>
          </>
        )}
        {konto?.angemeldet && konto.art === "sitzung" && (
          <button data-test="konto-abmelden" onClick={() => kontoAktion(kontoAbmelden)}
            style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700 }}>
            🚪 Dieses Gerät vom Konto abmelden
          </button>
        )}
        {kontoMeldung && <p data-test="konto-meldung" style={{ margin: "8px 0 0", color: "var(--warn)", fontSize: "var(--schrift-klein)" }}>{kontoMeldung}</p>}

        <div style={{ marginTop: 14, borderTop: `1px solid ${T.rand}`, paddingTop: 10 }}>
          <b>Wiederherstellungs-Code</b>
          <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
            Euer Rettungsanker, falls das Eltern-Passwort verloren geht: Der Code öffnet den
            Tresor und ihr setzt ein neues Passwort. Druckt ihn aus und legt ihn sicher ab –
            ein neuer Code ersetzt den alten.
          </p>
          {!rett.code && (
            <>
              <input data-test="rett-pw" style={feld} type="password" placeholder="Eltern-Passwort (zur Bestätigung)"
                value={rett.pw} onChange={(e) => setRett({ ...rett, pw: e.target.value })} />
              <button data-test="rett-erzeugen" onClick={rettErzeugen}
                style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700 }}>
                Wiederherstellungs-Code erzeugen
              </button>
            </>
          )}
          {rett.code && (
            <>
              <p data-test="rett-code-anzeige" style={{
                margin: "8px 0", padding: "12px 10px", background: T.grund, borderRadius: T.radiusKlein,
                fontFamily: "ui-monospace, monospace", fontWeight: 800, fontSize: "var(--schrift)",
                textAlign: "center", letterSpacing: 1, userSelect: "all", overflowWrap: "anywhere",
              }}>{rett.code}</p>
              <button data-test="rett-drucken" onClick={rettDrucken}
                style={{ width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 700 }}>
                Jetzt ausdrucken (einzige Kopie!)
              </button>
            </>
          )}
          {rett.meldung && <p data-test="rett-meldung" style={{ margin: "8px 0 0", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>{rett.meldung}</p>}
        </div>

        {konto?.angemeldet && konto.kontoId === "stamm" && (
          <div style={{ marginTop: 14, borderTop: `1px solid ${T.rand}`, paddingTop: 10 }}>
            <b>Familien einladen</b>
            <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
              Jeder Code lässt genau EINE neue Familie ein Konto anlegen (Einrichtung →
              „Einladungs-Code"). Gebt ihn persönlich weiter – er wird nur hier angezeigt.
            </p>
            <button data-test="einladung-erzeugen" onClick={einladungNeu}
              style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700 }}>
              Neuen Einladungs-Code erzeugen
            </button>
            {einladungen.map((e) => (
              <div key={e.code} style={{ marginTop: 8, background: T.grund, borderRadius: T.radiusKlein, padding: 10 }}>
                <p data-test="einladung-code" style={{
                  margin: 0, fontFamily: "ui-monospace, monospace", fontWeight: 800,
                  textAlign: "center", letterSpacing: 1, userSelect: "all",
                }}>{e.code}</p>
                <p data-test="einladung-link" style={{
                  margin: "6px 0 8px", fontSize: "var(--schrift-klein)", color: T.textLeise,
                  textAlign: "center", userSelect: "all", overflowWrap: "anywhere",
                }}>{e.link}</p>
                <button data-test="einladung-kopieren" onClick={() => einladungKopieren(e)}
                  style={{ width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 700 }}>
                  Einladung kopieren (Text + Link)
                </button>
              </div>
            ))}
            {einladungMeldung && <p data-test="einladung-meldung" style={{ margin: "8px 0 0", color: "var(--warn)", fontSize: "var(--schrift-klein)" }}>{einladungMeldung}</p>}
          </div>
        )}

        {konto?.angemeldet && konto.email && (
          <details style={{ marginTop: 14 }}>
            <summary data-test="loesch-auf" style={{ cursor: "pointer", color: "var(--warn)", fontWeight: 700, fontSize: "var(--schrift-klein)" }}>
              🗑️ Konto und alle Server-Daten endgültig löschen
            </summary>
            <div style={{ marginTop: 8 }}>
              <p style={{ margin: "0 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
                Entfernt sofort und unwiderruflich: das Konto, die Tresor-Pakete und alle
                Dokumente vom Server. Die lokalen Daten auf euren Geräten bleiben erhalten.
              </p>
              <input data-test="loesch-pw" style={feld} type="password" placeholder="Eltern-Passwort (zur Bestätigung)"
                value={loeschPw} onChange={(e) => setLoeschPw(e.target.value)} />
              <button data-test="loesch-ok" onClick={kontoEntfernen} disabled={!loeschPw}
                style={{ width: "100%", background: "var(--warn)", color: "#fff", fontWeight: 700, opacity: loeschPw ? 1 : 0.5 }}>
                🗑️ Ja, endgültig löschen
              </button>
            </div>
          </details>
        )}
        <button data-test="zum-datenschutz" onClick={() => navTo("datenschutz")}
          style={{ width: "100%", marginTop: 10, background: "transparent", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Datenschutzerklärung anzeigen
        </button>
      </Karte>

      <Karte test="eltern-profil">
        <b>👤 Profil</b>
        <p style={{ margin: "4px 0 8px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Der Name bleibt verschlüsselt auf dem Gerät.
        </p>
        <input data-test="profil-name" style={feld} placeholder="Vorname (freiwillig)" value={data.profil.name}
          onChange={(e) => logChange({ ...data, profil: { ...data.profil, name: e.target.value } }, "profil", "geaendert", "Name angepasst")} />
        <p style={{ margin: "10px 0 6px", fontSize: "var(--schrift-klein)" }}>
          <b>Klasse</b> <span style={{ color: T.textLeise }}>– bestimmt Lernfelder, Kennenlern-Runde und Spiel-Fragen. Ein Wechsel setzt das Kennenlern-Ergebnis zurück; Münzen und Spielstände bleiben.</span>
        </p>
        <Seg test="klasse" werte={KLASSEN_WAEHLBAR.map((k) => ({ v: k, label: `Klasse ${k}` }))}
          aktiv={data.profil.klasse}
          auf={(k) => logChange(klasseWechseln(data, k), "profil", "geaendert", `Klasse ${k} eingestellt`)} />
        {/* 🧩 Was ist für diese Familie freigeschaltet? (reine Anzeige, v0.86) */}
        <p data-test="module-info" style={{ margin: "4px 0 0", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          {modulInfo(data)}
        </p>
      </Karte>

      <Karte test="eltern-sync">
        <b>Geräte-Abgleich</b>
        <p data-test="autosync-status" style={{
          margin: "4px 0 6px", fontSize: "var(--schrift-klein)",
          color: autoSync.stand === "konflikt" ? "var(--warn)" : T.textLeise,
        }}>
          {autoSync.stand === "ok" ? `🔄 Automatisch gesichert · Rev. ${autoSync.rev} · ${new Date(autoSync.zeit).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}${autoSync.geholt ? " (beim Anmelden vom Server geholt)" : ""}`
            : autoSync.stand === "wartet" || autoSync.stand === "laedt" ? "🔄 Auto-Sicherung läuft …"
            : autoSync.stand === "offline" ? "🔄 Auto-Sicherung wartet auf Netz – versucht es gleich wieder."
            : autoSync.stand === "konflikt" ? "⚠️ Auto-Sicherung angehalten: Auf dem Server liegt ein NEUERER Stand (anderes Gerät). Bitte unten entscheiden: holen oder überschreiben."
            : "🔄 Auto-Sicherung: an (springt bei der ersten Änderung an, sobald der Server erreichbar ist)."}
        </p>
        <p style={{ margin: "4px 0 10px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          {sync === null ? "Prüfe Verbindung …"
            : sync.verfuegbar ? <>Verbunden · Server-Stand Rev. {sync.rev}{sync.aktualisiert ? ` vom ${new Date(sync.aktualisiert).toLocaleString("de-DE")}` : " (noch leer)"}. Es wandern nur verschlüsselte Daten – der Server kann nichts lesen.</>
            : sync.grund === "nicht-eingerichtet" ? "Der Sync-Speicher (KV) ist noch nicht eingerichtet – Anleitung: docs/DEPLOY-CLOUDFLARE.md."
            : sync.grund === "kein-zugang" ? "Der Server hat die Anfrage nicht freigegeben – bitte oben im Familien-Konto anmelden (oder einmal neu über den Familien-Zugang)."
            : "Gerade keine Verbindung zum Server (offline?)."}
        </p>
        {sync?.verfuegbar && !frage && (
          <>
            <button data-test="sync-hoch" style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700, marginBottom: 8 }}
              onClick={() => syncAktion(() => hochladen(idbStorage), (e) => `✅ Auf dem Server gesichert (Rev. ${e.rev}).`)}>
              Diesen Stand auf den Server sichern
            </button>
            <button data-test="sync-runter" style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700, marginBottom: 8 }}
              onClick={() => setFrage("laden")}>
              Server-Stand auf dieses Gerät holen
            </button>
          </>
        )}
        {frage === "laden" && (
          <div data-test="sync-frage" style={{ background: T.grund, borderRadius: T.radiusKlein, padding: 10, marginBottom: 8 }}>
            <p style={{ margin: "0 0 8px" }}>⚠️ Das <b>ersetzt</b> den Stand auf diesem Gerät durch den Server-Stand. Fortfahren?</p>
            <button data-test="sync-laden-ja" onClick={ladenBestaetigt} style={{ width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 700, marginBottom: 6 }}>Ja, Server-Stand übernehmen</button>
            <button onClick={() => setFrage(null)} style={{ width: "100%", background: T.weich, color: T.text }}>Abbrechen</button>
          </div>
        )}
        {frage?.typ === "konflikt" && (
          <div data-test="sync-konflikt" style={{ background: T.grund, borderRadius: T.radiusKlein, padding: 10, marginBottom: 8 }}>
            <p style={{ margin: "0 0 8px" }}>⚠️ Auf dem Server liegt ein <b>neuerer Stand</b> (von einem anderen Gerät). Nichts wurde überschrieben. Was soll gelten?</p>
            <button onClick={ladenBestaetigt} style={{ width: "100%", background: T.primaer, color: T.primaerText, fontWeight: 700, marginBottom: 6 }}>Server-Stand übernehmen (empfohlen)</button>
            <button onClick={() => syncAktion(() => konfliktUeberschreiben(idbStorage, frage.serverRev), (e) => `✅ Server überschrieben (Rev. ${e.rev}).`)}
              style={{ width: "100%", background: T.weich, color: T.text, marginBottom: 6 }}>Trotzdem diesen Stand hochladen</button>
            <button onClick={() => setFrage(null)} style={{ width: "100%", background: T.weich, color: T.text }}>Abbrechen</button>
          </div>
        )}
        {syncMeldung && <p data-test="sync-meldung" style={{ color: T.ok, fontSize: "var(--schrift-klein)" }}>{syncMeldung}</p>}
      </Karte>

      <Karte test="eltern-daten">
        <b>Daten</b>
        <p style={{ margin: "4px 0 10px", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Backup regelmäßig sichern – es gibt keine Passwort-Wiederherstellung.
          Der Import versteht auch den „Lernstand sichern“-Export der bisherigen App.
        </p>
        <button data-test="export-knopf" onClick={exportieren}
          style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700, marginBottom: 8 }}>
          Backup als Datei sichern
        </button>
        <button data-test="import-knopf" onClick={() => datei.current?.click()}
          style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700, marginBottom: 8 }}>
          Lernstand aus Datei übernehmen (auch Alt-App)
        </button>
        <input ref={datei} type="file" accept="application/json,.json" hidden onChange={importieren} />
        {bericht && (
          <div data-test="import-bericht" style={{ background: T.grund, borderRadius: T.radiusKlein, padding: 10, fontSize: "var(--schrift-klein)" }}>
            <b>Übernahme-Bericht:</b>
            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              {bericht.map((b, i) => (
                <li key={i}>{b.status === "übernommen" ? "✅" : "🗑️"} <b>{b.feld}</b>{b.detail ? ` – ${b.detail}` : ""}</li>
              ))}
            </ul>
          </div>
        )}
        <details style={{ margin: "8px 0" }}>
          <summary style={{ cursor: "pointer", color: T.textLeise }}>Lern-PIN ändern</summary>
          <div style={{ marginTop: 8 }}>
            <input data-test="pin-neu-pw" type="password" placeholder="Eltern-Passwort" style={feld}
              value={pinNeu.pw} onChange={(e) => setPinNeu({ ...pinNeu, pw: e.target.value })} />
            <input data-test="pin-neu-pin" type="password" inputMode="numeric" maxLength={4}
              placeholder="Neue Lern-PIN (4 Ziffern)" style={feld}
              value={pinNeu.pin} onChange={(e) => setPinNeu({ ...pinNeu, pin: e.target.value.replace(/\D/g, "") })} />
            <button data-test="pin-neu-ok" onClick={pinAendern}
              style={{ width: "100%", background: T.weich, color: T.text, fontWeight: 700 }}>
              Speichern
            </button>
          </div>
        </details>
        {meldung && <p data-test="eltern-meldung" style={{ color: T.ok, fontSize: "var(--schrift-klein)" }}>{meldung}</p>}
        <button data-test="sperren-knopf" onClick={tresor.sperren}
          style={{ width: "100%", background: "transparent", color: T.textLeise, fontSize: "var(--schrift-klein)" }}>
          Tresor sperren
        </button>
      </Karte>
      </>)}
    </div>
  );
}
