/* ============================================================
   ⚖️ RECHENREGELN (Mathe Klasse 4) – drei Felder nach dem Lernplan
   der Klasse: Gleichungen & Ungleichungen (Platzhalter, <, >, =),
   Rechnen mit Klammern (Klammer zuerst, Punkt vor Strich) und
   schriftliches Malnehmen (ein- und zweistellige Faktoren).
   Format wie alle Pools: MC mit 2 Distraktoren, Tipp = Rechenweg.
   Die Distraktoren sind typische Fehler (Übertrag vergessen, Klammer
   übersehen, zweite Zeile nicht eingerückt).
   rechenregeln.test.js rechnet jede Lösung nach.
   ============================================================ */

/** Merk-Bild „Schriftlich malnehmen“: die Rechnung wie im Heft. */
const mal = (a, b) => ({ art: "malschrift", a, b });

export const RR_DATEN = {
  mgleich: {
    easy: [
      {f:"25 + ☐ = 60", r:"35", x:["45","85"], tipp:"Umkehraufgabe: 60 − 25 = 35."},
      {f:"☐ − 18 = 40", r:"58", x:["22","48"], tipp:"Rückwärts: 40 + 18 = 58."},
      {f:"7 · ☐ = 56", r:"8", x:["7","9"], tipp:"Umkehraufgabe: 56 : 7 = 8."},
      {f:"☐ : 6 = 9", r:"54", x:["15","63"], tipp:"Rückwärts: 9 · 6 = 54."},
      {f:"100 − ☐ = 64", r:"36", x:["46","164"], tipp:"Ergänze von 64 bis 100: 64 + 36 = 100."},
      {f:"Welches Zeichen passt? 48 ☐ 52", r:"<", x:[">","="], tipp:"48 ist kleiner als 52. Das Krokodil frisst immer die größere Zahl: 48 < 52."},
      {f:"Welches Zeichen passt? 6 · 7 ☐ 40", r:">", x:["<","="], tipp:"Erst rechnen: 6 · 7 = 42. Und 42 > 40."},
      {f:"Welches Zeichen passt? 9 · 4 ☐ 6 · 6", r:"=", x:["<",">"], tipp:"9 · 4 = 36 und 6 · 6 = 36 – beide Seiten sind gleich."},
      {f:"Welche Zahl passt? ☐ + 5 < 9", r:"3", x:["4","5"], tipp:"Probe: 3 + 5 = 8 < 9 ✓. Bei 4 wäre es 9 – und 9 ist NICHT kleiner als 9."},
      {f:"Welche Zahl passt NICHT? ☐ · 3 < 20", r:"7", x:["6","5"], tipp:"Probe: 7 · 3 = 21 – das ist größer als 20. 6 · 3 = 18 passt noch."},
      {f:"Stimmt die Gleichung 8 · 6 = 50 − 2?", r:"Ja, beide Seiten sind 48", x:["Nein, links 48, rechts 52","Nein, eine Gleichung braucht immer nur eine Zahl rechts"], tipp:"Links: 8 · 6 = 48. Rechts: 50 − 2 = 48. Gleich viel → die Gleichung stimmt."},
      {f:"Was ist der Unterschied zwischen einer Gleichung und einer Ungleichung?", r:"Gleichung: beide Seiten gleich (=). Ungleichung: eine Seite größer (<, >)", x:["Eine Ungleichung ist immer falsch","Es gibt keinen Unterschied"], tipp:"= heißt „ist gleich“. < heißt „ist kleiner als“, > heißt „ist größer als“."},
    ],
    hard: [
      {f:"3 · ☐ + 4 = 25", r:"7", x:["8","9"], tipp:"Rückwärts: 25 − 4 = 21, dann 21 : 3 = 7. Probe: 3 · 7 + 4 = 25 ✓."},
      {f:"(☐ + 4) · 3 = 36", r:"8", x:["12","10"], tipp:"Rückwärts: 36 : 3 = 12, dann 12 − 4 = 8. Probe: (8 + 4) · 3 = 36 ✓."},
      {f:"350 + ☐ = 1000", r:"650", x:["750","1350"], tipp:"Ergänze: 350 + 50 = 400, dann + 600 = 1000. Zusammen 650."},
      {f:"☐ − 275 = 425", r:"700", x:["150","600"], tipp:"Rückwärts: 425 + 275 = 700."},
      {f:"8 · ☐ = 4000", r:"500", x:["50","5000"], tipp:"8 · 5 = 40, also 8 · 500 = 4000."},
      {f:"Welche Zahlen von 1 bis 10 passen? ☐ · 4 < 21", r:"1, 2, 3, 4, 5", x:["1, 2, 3, 4, 5, 6","1, 2, 3, 4"], tipp:"5 · 4 = 20 < 21 ✓, aber 6 · 4 = 24 ist zu groß."},
      {f:"Wie viele Zahlen von 1 bis 10 passen? ☐ + 7 > 12", r:"5", x:["6","4"], tipp:"☐ muss größer als 5 sein: 6, 7, 8, 9, 10 – das sind 5 Zahlen."},
      {f:"Welche ist die größte Zahl, die passt? ☐ · 9 < 70", r:"7", x:["8","6"], tipp:"7 · 9 = 63 < 70 ✓. 8 · 9 = 72 ist schon zu groß."},
      {f:"Welche Zahl passt? 1000 − ☐ > 600", r:"350", x:["400","450"], tipp:"1000 − 400 = 600 – das ist nicht größer. ☐ muss kleiner als 400 sein: 1000 − 350 = 650 ✓."},
      {f:"Welche Ungleichung stimmt?", r:"7 · 8 > 50", x:["9 · 6 > 60","4 · 12 < 40"], tipp:"7 · 8 = 56 > 50 ✓. 9 · 6 = 54 (nicht > 60), 4 · 12 = 48 (nicht < 40)."},
      {f:"Welches Zeichen passt? 450 : 9 ☐ 5 · 10", r:"=", x:["<",">"], tipp:"450 : 9 = 50 und 5 · 10 = 50 – beide Seiten gleich."},
      {kontext:"Tim denkt sich eine Zahl. Er verdoppelt sie und zählt dann 6 dazu. Er erhält 30.", f:"Welche Zahl hat Tim gedacht?", r:"12", x:["18","15"], tipp:"Als Gleichung: 2 · ☐ + 6 = 30. Rückwärts: 30 − 6 = 24, 24 : 2 = 12."},
    ],
  },
  mklammer: {
    easy: [
      {f:"(12 + 8) · 3 = ?", r:"60", x:["36","23"], tipp:"Klammer zuerst: 12 + 8 = 20. Dann 20 · 3 = 60."},
      {f:"12 + 8 · 3 = ?", r:"36", x:["60","38"], tipp:"Punkt vor Strich: erst 8 · 3 = 24, dann 12 + 24 = 36."},
      {f:"(50 − 20) : 5 = ?", r:"6", x:["46","10"], tipp:"Klammer zuerst: 50 − 20 = 30. Dann 30 : 5 = 6."},
      {f:"50 − 20 : 5 = ?", r:"46", x:["6","30"], tipp:"Punkt vor Strich: erst 20 : 5 = 4, dann 50 − 4 = 46."},
      {f:"100 − (30 + 20) = ?", r:"50", x:["90","150"], tipp:"Klammer zuerst: 30 + 20 = 50. Dann 100 − 50 = 50."},
      {f:"100 − 30 + 20 = ?", r:"90", x:["50","110"], tipp:"Nur Strich: von links nach rechts. 100 − 30 = 70, dann 70 + 20 = 90."},
      {f:"7 · (3 + 2) = ?", r:"35", x:["23","42"], tipp:"Klammer zuerst: 3 + 2 = 5. Dann 7 · 5 = 35."},
      {f:"3 · 4 + 5 · 2 = ?", r:"22", x:["34","70"], tipp:"Punkt vor Strich: 3 · 4 = 12 und 5 · 2 = 10. Dann 12 + 10 = 22."},
      {f:"(9 − 4) · (2 + 3) = ?", r:"25", x:["7","20"], tipp:"Beide Klammern zuerst: 9 − 4 = 5 und 2 + 3 = 5. Dann 5 · 5 = 25."},
      {f:"Was rechnest du bei 4 + (6 · 2) zuerst?", r:"Die Klammer: 6 · 2", x:["4 + 6","Von rechts nach links"], tipp:"Die Klammer ist der VIP-Bereich – sie kommt immer zuerst dran."},
      {f:"Welche Reihenfolge stimmt?", r:"Klammer zuerst, dann Punkt vor Strich", x:["Strich vor Punkt, Klammer zuletzt","Immer nur von links nach rechts"], tipp:"1. Klammer  2. Punkt (· und :)  3. Strich (+ und −)."},
      {f:"Wo muss die Klammer hin, damit das Ergebnis 20 ist? 2 + 3 · 4", r:"(2 + 3) · 4", x:["2 + (3 · 4)","2 + 3 · (4)"], tipp:"(2 + 3) · 4 = 5 · 4 = 20. Ohne Klammer gilt Punkt vor Strich: 2 + 12 = 14."},
    ],
    hard: [
      {f:"8 · (25 − 13) + 4 = ?", r:"100", x:["96","128"], tipp:"Klammer: 25 − 13 = 12. Punkt: 8 · 12 = 96. Strich: 96 + 4 = 100."},
      {f:"120 : (4 + 2) = ?", r:"20", x:["32","60"], tipp:"Klammer zuerst: 4 + 2 = 6. Dann 120 : 6 = 20."},
      {f:"(36 + 14) · (10 − 8) = ?", r:"100", x:["168","50"], tipp:"36 + 14 = 50 und 10 − 8 = 2. Dann 50 · 2 = 100."},
      {f:"200 − 4 · (15 + 10) = ?", r:"100", x:["4900","150"], tipp:"Klammer: 15 + 10 = 25. Punkt: 4 · 25 = 100. Strich: 200 − 100 = 100."},
      {f:"(7 + 3) · (7 − 3) = ?", r:"40", x:["46","100"], tipp:"7 + 3 = 10 und 7 − 3 = 4. Dann 10 · 4 = 40."},
      {f:"6 · 5 − 4 · 3 + 2 = ?", r:"20", x:["16","90"], tipp:"Punkt vor Strich: 30 − 12 + 2. Dann von links: 30 − 12 = 18, 18 + 2 = 20."},
      {f:"1000 − (250 + 250) : 5 = ?", r:"900", x:["100","980"], tipp:"Klammer: 500. Punkt: 500 : 5 = 100. Strich: 1000 − 100 = 900."},
      {f:"3 · (40 − 8 : 2) = ?", r:"108", x:["48","116"], tipp:"In der Klammer gilt auch Punkt vor Strich: 8 : 2 = 4, 40 − 4 = 36. Dann 3 · 36 = 108."},
      {f:"Wo muss die Klammer hin, damit das Ergebnis 6 ist? 24 : 6 − 2", r:"24 : (6 − 2)", x:["(24 : 6) − 2","24 : 6 − (2)"], tipp:"24 : (6 − 2) = 24 : 4 = 6. Ohne Klammer: 24 : 6 − 2 = 4 − 2 = 2."},
      {f:"Welche Rechnung hat das größte Ergebnis?", r:"(5 + 5) · 5", x:["5 + 5 · 5","5 · 5 − 5"], tipp:"(5 + 5) · 5 = 50. 5 + 5 · 5 = 30. 5 · 5 − 5 = 20."},
      {kontext:"Mia kauft 3 Hefte zu je 2 € und einen Stift für 4 €.", f:"Welche Rechnung passt?", r:"3 · 2 + 4", x:["3 · (2 + 4)","(3 + 2) · 4"], tipp:"Nur die Hefte werden mal 3 genommen: 3 · 2 = 6 €, dazu der Stift: 6 + 4 = 10 €."},
      {kontext:"Lena hat 50 €. Sie kauft 2 Bücher zu je 12 €.", f:"Wie viel Geld bleibt übrig?", r:"26 €", x:["576 €","36 €"], tipp:"Rechnung: 50 − 2 · 12. Punkt vor Strich: 2 · 12 = 24, dann 50 − 24 = 26 €."},
    ],
  },
  mschriftmal: {
    easy: [
      {f:"213 · 3 = ?", r:"639", x:["619","693"], tipp:"Von rechts: 3 · 3 = 9, 3 · 1 = 3, 3 · 2 = 6 → 639.", merkbild:mal(213, 3)},
      {f:"124 · 4 = ?", r:"496", x:["486","4816"], tipp:"4 · 4 = 16: 6 schreiben, 1 merken. 4 · 2 = 8, + 1 = 9. 4 · 1 = 4 → 496.", merkbild:mal(124, 4)},
      {f:"352 · 2 = ?", r:"704", x:["604","7104"], tipp:"2 · 2 = 4. 2 · 5 = 10: 0 schreiben, 1 merken. 2 · 3 = 6, + 1 = 7 → 704.", merkbild:mal(352, 2)},
      {f:"427 · 3 = ?", r:"1281", x:["1261","1271"], tipp:"3 · 7 = 21: 1 schreiben, 2 merken. 3 · 2 = 6, + 2 = 8. 3 · 4 = 12 → 1281.", merkbild:mal(427, 3)},
      {f:"506 · 4 = ?", r:"2024", x:["2004","2424"], tipp:"4 · 6 = 24: 4 schreiben, 2 merken. 4 · 0 = 0, + 2 = 2. 4 · 5 = 20 → 2024.", merkbild:mal(506, 4)},
      {f:"1234 · 2 = ?", r:"2468", x:["2466","2486"], tipp:"Jede Stelle mal 2, kein Übertrag: 2 – 4 – 6 – 8.", merkbild:mal(1234, 2)},
      {f:"815 · 5 = ?", r:"4075", x:["4055","4025"], tipp:"5 · 5 = 25: 5 schreiben, 2 merken. 5 · 1 = 5, + 2 = 7. 5 · 8 = 40 → 4075.", merkbild:mal(815, 5)},
      {f:"648 · 6 = ?", r:"3888", x:["3848","3688"], tipp:"6 · 8 = 48: 8 schreiben, 4 merken. 6 · 4 = 24, + 4 = 28: 8 schreiben, 2 merken. 6 · 6 = 36, + 2 = 38.", merkbild:mal(648, 6)},
      {f:"2309 · 3 = ?", r:"6927", x:["6907","6827"], tipp:"3 · 9 = 27: 7 schreiben, 2 merken. 3 · 0 = 0, + 2 = 2. 3 · 3 = 9. 3 · 2 = 6 → 6927.", merkbild:mal(2309, 3)},
      {f:"Womit fängst du beim schriftlichen Malnehmen an?", r:"Mit den Einern ganz rechts", x:["Mit der größten Stelle ganz links","Das ist egal"], tipp:"Wie beim schriftlichen Plus: immer rechts anfangen – sonst stimmen die Überträge nicht."},
      {f:"Du rechnest 7 · 6 = 42 an einer Stelle. Was machst du?", r:"2 schreiben, 4 merken", x:["4 schreiben, 2 merken","42 hinschreiben"], tipp:"Die Einer (2) kommen in die Lösung, die Zehner (4) wandern als Übertrag eine Stelle weiter nach links."},
      {f:"Überschlag: Welches Ergebnis ist für 498 · 3 ungefähr richtig?", r:"etwa 1500", x:["etwa 150","etwa 15 000"], tipp:"498 ist fast 500. 500 · 3 = 1500 – so prüfst du, ob dein Ergebnis stimmen kann."},
    ],
    hard: [
      {f:"213 · 23 = ?", r:"4899", x:["1065","4889"], tipp:"213 · 2 = 426 (eine Stelle weiter links, denn es sind 20!), 213 · 3 = 639. 4260 + 639 = 4899.", merkbild:mal(213, 23)},
      {f:"124 · 12 = ?", r:"1488", x:["372","1478"], tipp:"124 · 1 = 124 (eine Stelle weiter links → 1240), 124 · 2 = 248. 1240 + 248 = 1488.", merkbild:mal(124, 12)},
      {f:"312 · 21 = ?", r:"6552", x:["936","6542"], tipp:"312 · 2 = 624 (eine Stelle weiter links → 6240), 312 · 1 = 312. 6240 + 312 = 6552.", merkbild:mal(312, 21)},
      {f:"145 · 32 = ?", r:"4640", x:["725","4540"], tipp:"145 · 3 = 435 (eine Stelle weiter links → 4350), 145 · 2 = 290. 4350 + 290 = 4640.", merkbild:mal(145, 32)},
      {f:"236 · 15 = ?", r:"3540", x:["1416","3440"], tipp:"236 · 1 = 236 (eine Stelle weiter links → 2360), 236 · 5 = 1180. 2360 + 1180 = 3540.", merkbild:mal(236, 15)},
      {f:"407 · 26 = ?", r:"10 582", x:["3256","10 482"], tipp:"407 · 2 = 814 (eine Stelle weiter links → 8140), 407 · 6 = 2442. 8140 + 2442 = 10 582.", merkbild:mal(407, 26)},
      {f:"58 · 47 = ?", r:"2726", x:["638","2626"], tipp:"58 · 4 = 232 (eine Stelle weiter links → 2320), 58 · 7 = 406. 2320 + 406 = 2726.", merkbild:mal(58, 47)},
      {f:"125 · 40 = ?", r:"5000", x:["500","50 000"], tipp:"125 · 4 = 500, und weil es 40 sind, noch eine 0 dran: 5000.", merkbild:mal(125, 40)},
      {kontext:"Bei 213 · 23 rechnest du erst 213 · 2 und dann 213 · 3.", f:"Warum rückt die Zeile 213 · 2 eine Stelle nach links?", r:"Weil die 2 eigentlich 20 bedeutet", x:["Damit es ordentlich aussieht","Weil 2 kleiner als 3 ist"], tipp:"Die 2 steht an der Zehnerstelle: 213 · 20 = 4260. Das Einrücken ersetzt die 0 am Ende."},
      {f:"Überschlag: Was passt am besten zu 395 · 21?", r:"400 · 20 = 8000", x:["400 · 2 = 800","300 · 20 = 6000"], tipp:"Runde beide Zahlen: 395 ≈ 400, 21 ≈ 20. 400 · 20 = 8000. Das echte Ergebnis ist 8295."},
      {f:"Eine Schule kauft 24 Pakete mit je 125 Blatt Papier. Wie viele Blatt sind das?", r:"3000", x:["750","2900"], tipp:"125 · 24: 125 · 2 = 250 (eine Stelle weiter links → 2500), 125 · 4 = 500. 2500 + 500 = 3000.", merkbild:mal(125, 24)},
      {f:"Ein Kino hat 18 Reihen mit je 26 Plätzen. Wie viele Plätze gibt es?", r:"468", x:["234","448"], tipp:"26 · 18: 26 · 1 = 26 (eine Stelle weiter links → 260), 26 · 8 = 208. 260 + 208 = 468.", merkbild:mal(26, 18)},
    ],
  },
};

export const RR_BEREICHE = [
  { key: "mgleich", emoji: "⚖️", name: "Gleichungen & Ungleichungen" },
  { key: "mklammer", emoji: "🧮", name: "Rechnen mit Klammern" },
  { key: "mschriftmal", emoji: "✖️", name: "Schriftlich malnehmen" },
];

/** Hilfsrechner (für Merk-Bild und Tests): Teilprodukte der schriftlichen Multiplikation.
    Liefert je Ziffer des zweiten Faktors (von links) { ziffer, produkt, einrueck } + Ergebnis. */
export function malSchritte(a, b) {
  const ziffern = String(b).split("").map(Number);
  const zeilen = ziffern.map((z, i) => ({ ziffer: z, produkt: a * z, einrueck: ziffern.length - 1 - i }));
  return { zeilen, ergebnis: a * b };
}
