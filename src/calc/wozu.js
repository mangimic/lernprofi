/* 🧭 „Wozu übe ich das?“ – ein Sinn-Satz je Lernfeld (Muster
   „Relevanz schlägt Routine“). Wird beim Rundenstart gezeigt:
   kurz, konkret, aus der Kinderwelt – nie belehrend. */
export const WOZU = {
  subj: "Wer das Subjekt findet, baut Sätze um wie ein Reporter.",
  praed: "Das Prädikat ist der Motor des Satzes – finde ihn, und du kannst jeden Satz lenken.",
  satzglied: "Sätze umstellen = deine Aufsätze klingen spannend statt immer gleich.",
  rede: "Wörtliche Rede macht deine Geschichten lebendig – wie Sprechblasen im Comic.",
  zeit: "Mit Zeitformen erzählst du, was war, ist und sein wird – wie ein Sportreporter.",
  wa: "Wortarten sind deine Werkzeugkiste: Du weißt, welches Wort welchen Job macht.",
  faelle: "Die 4 Fälle sagen dir, wem der Ball gehört und wen du anspielst.",
  gk: "Groß/klein richtig = deine Texte sehen sofort nach Profi aus.",
  gws: "Diese Wörter brauchst du in JEDEM Diktat – einmal sicher, immer sicher.",
  gesch: "Gute Geschichten schreibt, wer weiß, wie sie gebaut sind.",
  lesen: "Wer Texte knackt wie ein Detektiv, löst jede Aufgabe – in jedem Fach.",
  strategie: "Ableiten und Verlängern sind deine zwei Werkzeuge gegen fast jeden Schreibzweifel.",
  wortfam: "Kennst du EIN Wort einer Familie, kannst du die ganze Familie schreiben.",
  zusnomen: "Lange Wörter sind nur Bausteine – wer sie zerlegt, schreibt sie mühelos.",
  steigern: "Schnell, schneller, am schnellsten – so vergleichst du wie ein Sportreporter.",
  verbform: "Wer Verbformen bilden kann, erzählt in jeder Zeit – heute, gestern, damals.",
  dd: "das oder dass steht in fast jedem Text – knack den Trick, und es sitzt für immer.",
  doppel: "Doppelte Mitlaute hört man – wer sie schreibt, gewinnt beim Diktat.",
  vorgang: "Wer gut beschreibt, dem kann jeder folgen – vom Waffelrezept bis zur Bauanleitung.",
  bericht: "Wer berichten kann, erzählt genau, was passiert ist – wie ein Reporter oder die Polizei.",
  mrechnen: "Kopfrechnen brauchst du beim Einkaufen, beim Taschengeld – jeden Tag.",
  mzahlen: "Wer Zahlen versteht, liest Tabellen und Spielstände wie ein Trainer.",
  mgeo: "Formen und Flächen stecken in allem, was du baust – auch in der Blockwelt.",
  mgroessen: "Uhrzeiten, Meter, Gramm: Damit planst du Training, Rezepte und Angel-Touren.",
  mdaten: "Daten und Zufall: Damit durchschaust du Spiele – und Glücksversprechen.",
  sstrom: "Strom steckt überall – wer ihn versteht, bleibt sicher und kann mitreden.",
  srad: "Das brauchst du für die Radfahrprüfung – und für jeden Weg zur Schule.",
  skarte: "Mit Karten findest du dich überall zurecht – sogar ohne Handy.",
  sgemeinde: "So funktioniert deine Stadt – und du weißt, wer was entscheidet.",
  skoerper: "Dein Körper ist dein Team – kenn deine Spieler.",
  szeit: "Wer Geschichte kennt, versteht, warum heute alles so ist, wie es ist.",
  stark: "Stark mit Leo: die Sätze und Tricks, die dich auf dem Schulhof wirklich stark machen.",
  hoeren: "Genau hinhören = richtig schreiben. Du bist der Ton-Detektiv!",
  muhr: "Wer die Uhr lesen und Zeiten rechnen kann, ist pünktlich am Bus – und weiß, wie lange die Pause noch geht.",
  // 🏅 Mathekönner-Schwerpunkte
  mk1x1: "Das 1×1 ist dein Rechen-Turbo – sitzt es, löst du alles doppelt so schnell.",
  mkgesch: "Rechengeschichten sind Mathe im echten Leben: erst verstehen, dann rechnen.",
  mkzr: "Wer sich bis 10 000 auskennt, liest große Zahlen wie ein Profi.",
  // ⚖️ Rechenregeln
  mgleich: "Mit Gleichungen findest du jede fehlende Zahl – wie ein Mathe-Detektiv.",
  mklammer: "Wer die Rechenregeln kennt, rechnet lange Aufgaben richtig – Schritt für Schritt.",
  mschriftmal: "Schriftlich malnehmen schafft auch riesige Zahlen – ganz ohne Taschenrechner.",
  // 🇩🇪 Deutschland
  sdwissen: "Die wichtigsten Zahlen über Deutschland – wer sie kennt, kann bei jeder Nachricht mitreden.",
  sdprobetest: "Einmal alles wie in der echten Arbeit – danach weißt du genau, was du noch üben solltest.",
  sdhauptschreiben: "Wer die Hauptstädte richtig schreiben kann, holt sich im Test jeden Punkt.",
  sdlaender: "16 Länder, 16 Hauptstädte – damit weißt du bei jeder Reise und jeder Nachricht, wo das ist.",
  sdnachbarn: "Wer die Nachbarn kennt, weiß, wohin die Reise im Urlaub gehen kann.",
  sdnatur: "Seen, Flüsse und Berge – so liest du die Deutschlandkarte wie ein Profi.",
  // 📝 Wörter der Woche
  wochenwort: "Das sind DEINE Lernwörter für diese Woche – wer sie kann, schreibt das Diktat entspannt.",
  wochendiktat: "Hören, schreiben, prüfen – genau wie im echten Diktat, nur ohne Druck.",
  aufgabenwoerter: "Wer weiß, was eine Aufgabe will, antwortet passend – in jedem Fach und in jeder Arbeit.",
  // 🎵 Musik
  hymne: "Die Hymne erklingt bei jedem Länderspiel – und du kannst mitsingen und weißt, was sie bedeutet.",
};

export function wozuSatz(key) {
  return WOZU[key] || "";
}
