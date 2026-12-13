/* ============================================================
   📝 WÖRTER DER WOCHE – die Lernwörter aus dem Schulheft.
   Nächste Woche: nur WOCHENWOERTER austauschen – Übungs-Pool und
   Diktat entstehen daraus von selbst.
   Je Wort: Tag, Satz fürs Diktat, Rechtschreib-Strategie (regel),
   zwei typische Fehlschreibungen für „leicht“ (falsch) und zwei
   andere für den Lückensatz in „schwer“ (falsch2).
   Diese Woche: Montag zusammengesetzte Nomen (+ ck), Mittwoch
   i oder ie, Donnerstag Nachsilben -schaft/-keit/-nis/-ung.
   ============================================================ */

export const WOCHE_TITEL = "Lernwörter der Woche";

export const WOCHENWOERTER = [
  // ── Montag: zusammengesetzte Nomen ──
  { wort: "Honigglas", tag: "Montag", satz: "Das Honigglas steht auf dem Frühstückstisch.",
    regel: "Honig + Glas: Zwei g treffen sich – beide bleiben! Und Honig mit g, denn verlängert heißt es Ho-ni-ge.",
    falsch: ["Honiglas", "Honichglas"], falsch2: ["Honigklas", "Honigglass"] },
  { wort: "Schreibheft", tag: "Montag", satz: "Ich schreibe die Wörter in mein Schreibheft.",
    regel: "Schreib + Heft. Schreib mit b – verlängere: schrei-ben. Und ei wie in „schreiben“.",
    falsch: ["Schreipheft", "Schreibhefd"], falsch2: ["Schraibheft", "Schreibhäft"] },
  { wort: "Flüssigkleber", tag: "Montag", satz: "Mit dem Flüssigkleber klebe ich das Bild ein.",
    regel: "flüssig + Kleber. Kurzes ü → ss. Am Ende g: verlängere zu flüs-si-ge.",
    falsch: ["Flüsigkleber", "Flüssichkleber"], falsch2: ["Flüßigkleber", "Flüssigkleeber"] },
  { wort: "Leseecke", tag: "Montag", satz: "In der Leseecke liegen viele Bücher.",
    regel: "Lese + Ecke: Das e von „Lese“ und das E von „Ecke“ treffen sich → ee. Kurzes e in Ecke → ck.",
    falsch: ["Leseeke", "Lesecke"], falsch2: ["Leseekke", "Leeseecke"] },
  { wort: "wackeln", tag: "Montag", satz: "Mein Milchzahn fängt an zu wackeln.",
    regel: "Kurzes a → ck: wa-ckeln. Ein Verb → klein.",
    falsch: ["wakeln", "wakkeln"], falsch2: ["wackelen", "Wackeln"] },
  // ── Mittwoch: i oder ie ──
  { wort: "Pinsel", tag: "Mittwoch", satz: "Ich male mit einem dicken Pinsel.",
    regel: "Pin-sel: Das i ist KURZ → nur i, kein ie.",
    falsch: ["Piensel", "Pinzel"], falsch2: ["Pinssel", "Pinsl"] },
  { wort: "niemand", tag: "Mittwoch", satz: "Im Klassenzimmer war niemand mehr.",
    regel: "nie-mand: Das i ist LANG → ie (wie in „nie“). Am Ende d – merken wie bei „jemand“.",
    falsch: ["nimand", "niemant"], falsch2: ["niehmand", "Niemand"] },
  { wort: "zielen", tag: "Mittwoch", satz: "Beim Fußball muss ich genau auf das Tor zielen.",
    regel: "zie-len: langes i → ie. Familie: das Ziel, zielen, das Zielfoto.",
    falsch: ["zilen", "ziehlen"], falsch2: ["zihlen", "Zielen"] },
  { wort: "kriechen", tag: "Mittwoch", satz: "Die Schnecke kann nur langsam kriechen.",
    regel: "krie-chen: langes i → ie, danach ch.",
    falsch: ["krichen", "kriehen"], falsch2: ["krieschen", "kriechn"] },
  { wort: "quieken", tag: "Mittwoch", satz: "Die kleinen Ferkel quieken im Stall.",
    regel: "Qu wie in Quatsch, dann langes i → ie. Nach langem ie nur k, kein ck!",
    falsch: ["kwieken", "quiken"], falsch2: ["quiecken", "quieeken"] },
  // ── Donnerstag: Nachsilben machen Nomen ──
  { wort: "Verwandtschaft", tag: "Donnerstag", satz: "Zu Weihnachten besucht uns die ganze Verwandtschaft.",
    regel: "verwandt + schaft. In „verwandt“ steckt dt – denk an „die Verwandten“. -schaft macht ein Nomen → groß.",
    falsch: ["Verwantschaft", "Verwandschaft"], falsch2: ["Ferwandtschaft", "verwandtschaft"] },
  { wort: "Schwierigkeit", tag: "Donnerstag", satz: "Die Aufgabe macht mir keine Schwierigkeit.",
    regel: "schwierig + keit. Langes i → ie, am Ende g (schwie-ri-ge). -keit macht ein Nomen → groß.",
    falsch: ["Schwirigkeit", "Schwierichkeit"], falsch2: ["Schwierigkait", "schwierigkeit"] },
  { wort: "Ereignis", tag: "Donnerstag", satz: "Der Ausflug war ein tolles Ereignis.",
    regel: "-nis mit EINEM s (erst in der Mehrzahl zwei: Ereignisse). -nis macht ein Nomen → groß.",
    falsch: ["Ereigniss", "Ereichnis"], falsch2: ["Eraignis", "ereignis"] },
  { wort: "Behandlung", tag: "Donnerstag", satz: "Beim Zahnarzt bekomme ich eine Behandlung.",
    regel: "be + hand + lung. Hand mit d (Hän-de). -ung macht ein Nomen → groß, am Ende g.",
    falsch: ["Behantlung", "Behandlunk"], falsch2: ["Behandlong", "behandlung"] },
  { wort: "abhaken", tag: "Donnerstag", satz: "Ich darf jedes geschaffte Wort auf der Liste abhaken.",
    frage: "Einen Haken dahinter machen – welches Wort ist richtig?",
    regel: "ab + haken (von „der Haken“). Langes a → nur k! „abhacken“ mit ck heißt: mit dem Beil abschlagen.",
    falsch: ["abhacken", "abaken"], falsch2: ["apphaken", "Abhaken"] },
];

export const WOCHEN_TAGE = ["Montag", "Mittwoch", "Donnerstag"];

/** Was das Gerät im Diktat vorliest: Wort – Satz – Wort (wie die Lehrerin). */
export function diktatSprechText(w) {
  return `${w.wort}. ${w.satz} ${w.wort}.`;
}

/** Satz mit Lücke (für den Lückensatz und als Hörhilfe im Diktat). */
export function satzMitLuecke(w) {
  return w.satz.replace(w.wort, "___");
}

/* Strategie-Fragen zu den Mustern der Woche (zusätzlich in „schwer“). */
const REGEL_FRAGEN = [
  {f:"Warum schreibt man „Pinsel“ mit i, aber „niemand“ mit ie?", r:"Pinsel hat ein kurzes i, niemand ein langes", x:["Das ist reiner Zufall","Nomen schreibt man immer mit i"], tipp:"Sprich langsam: Pin-sel (kurz, zack!) – nie-mand (laaang). Langes i → meistens ie."},
  {f:"Woran erkennst du, dass „Ereignis“ ein Nomen ist?", r:"An der Nachsilbe -nis", x:["Am E am Anfang","Weil es lang ist"], tipp:"-schaft, -keit, -heit, -nis, -ung: Diese Nachsilben machen Nomen – also groß schreiben!"},
  {f:"Warum hat „Honigglas“ zwei g?", r:"Honig endet mit g und Glas beginnt mit G", x:["Weil das a lang ist","Weil es ein Verb ist"], tipp:"Zusammengesetzte Nomen: Zerlege das Wort in seine Teile – jeder Teil behält seine Buchstaben."},
  {f:"Warum schreibt man „wackeln“ mit ck, aber „abhaken“ nur mit k?", r:"In wackeln ist das a kurz, in abhaken lang", x:["Verben haben nie ck","ck kommt nur am Wortende"], tipp:"Kurzer Selbstlaut → ck (wa-ckeln). Langer Selbstlaut → k (ha-ken)."},
  {f:"Welches Wort ist großzuschreiben?", r:"Schwierigkeit", x:["schwierig","wackeln"], tipp:"Schwierigkeit hat die Nachsilbe -keit → Nomen → groß. schwierig ist ein Adjektiv, wackeln ein Verb."},
];

const leicht = (w) => ({
  f: w.frage || "Welches Wort ist richtig geschrieben?", r: w.wort, x: w.falsch, tipp: w.regel,
});
const schwer = (w) => ({
  kontext: satzMitLuecke(w), f: "Welches Wort gehört in die Lücke?", r: w.wort, x: w.falsch2, tipp: w.regel,
});

/** Der Übungs-Pool: leicht = jedes Wort einmal, schwer = Lückensätze + Strategie-Fragen. */
export const WOCHE_DATEN = {
  wochenwort: {
    easy: WOCHENWOERTER.map(leicht),
    hard: [...WOCHENWOERTER.map(schwer), ...REGEL_FRAGEN],
  },
};

export const WOCHE_BEREICHE = [
  { key: "wochenwort", emoji: "📝", name: "Wörter der Woche" },
  { key: "wochendiktat", emoji: "🔊", name: "Diktat der Woche", typ: "modul" },
];

/** Prüft ein getipptes Diktat-Wort. Groß/klein zählt (wie im Diktat). */
export function diktatPruefen(eingabe, wort) {
  const e = String(eingabe || "").trim();
  if (e === wort) return { richtig: true, hinweis: "" };
  if (!e) return { richtig: false, hinweis: "Du hast noch nichts geschrieben." };
  if (e.toLowerCase() === wort.toLowerCase()) {
    return { richtig: false, hinweis: wort[0] === wort[0].toUpperCase() ? "Fast! Das Wort ist ein Nomen – groß schreiben." : "Fast! Das Wort schreibt man klein." };
  }
  return { richtig: false, hinweis: "" };
}

/** Wo weicht die Eingabe ab? Liefert je Buchstabe des richtigen Worts { z, ok } –
    ok=false markiert die Stelle ab dem ersten Unterschied bis zum letzten (von hinten verglichen). */
export function diktatVergleich(eingabe, wort) {
  const e = String(eingabe || "").trim();
  let vorn = 0;
  while (vorn < wort.length && vorn < e.length && wort[vorn] === e[vorn]) vorn++;
  let hinten = 0;
  while (hinten < wort.length - vorn && hinten < e.length - vorn && wort[wort.length - 1 - hinten] === e[e.length - 1 - hinten]) hinten++;
  const bloecke = [...wort].map((z, i) => ({ z, ok: i < vorn || i >= wort.length - hinten }));
  // Nur ein Buchstabe zu viel (abhacken → abhaken): die Stelle daneben markieren
  if (e !== wort && bloecke.every((b) => b.ok)) bloecke[Math.min(vorn, wort.length - 1)].ok = false;
  return bloecke;
}

/** Reihenfolge fürs Diktat: deterministisch gemischt (Seed), Tag-Filter optional.
    `woerter` erlaubt andere Listen mit { wort, tag } (z. B. die Hauptstädte). */
export function diktatListe(tag, rng, woerter = WOCHENWOERTER) {
  const liste = woerter.filter((w) => !tag || w.tag === tag);
  const a = liste.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
