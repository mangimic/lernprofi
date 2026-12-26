/* ============================================================
   🕵️ LOGIKRÄTSEL der Knobel-Ecke – selbst geschriebene Rätsel als Daten.
   Jeder Hinweis trägt neben dem Text eine Prüfung `p(z)`; `z` ist die
   Zuordnung { merkmal: { Tier: wert } }. Damit
   - beweisen die Tests, dass jedes Rätsel GENAU EINE Lösung hat und
     kein Hinweis überflüssig ist,
   - kann die App bei einer falschen Lösung zeigen, WELCHER Hinweis
     noch nicht passt (statt nur „falsch“ zu sagen).
   Jeder Wert kommt je Merkmal genau einmal vor.
   Stufe 1: 3 Tiere, 1 Merkmal · Stufe 2: 3×2 oder 4×1 · Stufe 3: 4×2 oder 3×3.
   ============================================================ */

export const TIER_BILD = {
  Fuchs: "🦊", Dachs: "🦡", Igel: "🦔", Bär: "🐻", Hase: "🐰", Eule: "🦉", Maus: "🐭", Frosch: "🐸",
  Ente: "🦆", Wolf: "🐺", Biber: "🦫", Löwe: "🦁", Reh: "🦌", Otter: "🦦", Katze: "🐱", Hund: "🐶", Eichhörnchen: "🐿️",
};

const platz = (z, tier) => Number(z.platz[tier]);

export const LOGIK_RAETSEL = [
  // ── Stufe 1 ──
  { id: "fische", stufe: 1, titel: "Am See", text: "Drei Tiere waren angeln. Jedes hat einen anderen Fisch gefangen.",
    tiere: ["Fuchs", "Dachs", "Igel"], merkmale: [{ key: "fisch", name: "Fisch", werte: ["Hecht", "Barsch", "Karpfen"] }],
    hinweise: [
      { t: "Der Fuchs hat keinen Barsch und keinen Karpfen gefangen.", p: (z) => z.fisch.Fuchs !== "Barsch" && z.fisch.Fuchs !== "Karpfen" },
      { t: "Der Igel hat keinen Karpfen gefangen.", p: (z) => z.fisch.Igel !== "Karpfen" },
    ] },
  { id: "getraenke", stufe: 1, titel: "Im Café", text: "Drei Tiere bestellen Getränke. Jedes nimmt etwas anderes: heißen Kakao, kalten Saft oder heißen Tee.",
    tiere: ["Bär", "Hase", "Eule"], merkmale: [{ key: "glas", name: "Getränk", werte: ["Kakao", "Saft", "Tee"] }],
    hinweise: [
      { t: "Der Hase trinkt nichts Heißes.", p: (z) => z.glas.Hase === "Saft" },
      { t: "Die Eule mag keinen Kakao.", p: (z) => z.glas.Eule !== "Kakao" },
    ] },
  { id: "muetzen", stufe: 1, titel: "Mützenwetter", text: "Drei Tiere tragen Mützen. Jede hat eine andere Farbe.",
    tiere: ["Maus", "Frosch", "Ente"], merkmale: [{ key: "farbe", name: "Mütze", werte: ["Rot", "Blau", "Grün"] }],
    hinweise: [
      { t: "Die Mütze vom Frosch ist nicht grün.", p: (z) => z.farbe.Frosch !== "Grün" },
      { t: "Die Maus trägt Blau.", p: (z) => z.farbe.Maus === "Blau" },
    ] },
  { id: "sport", stufe: 1, titel: "Sportfest", text: "Drei Tiere machen Sport. Jedes hat eine andere Sportart.",
    tiere: ["Wolf", "Löwe", "Biber"], merkmale: [{ key: "sport", name: "Sport", werte: ["Fußball", "Tennis", "Schwimmen"] }],
    hinweise: [
      { t: "Der Biber braucht für seinen Sport viel Wasser.", p: (z) => z.sport.Biber === "Schwimmen" },
      { t: "Der Wolf braucht für seinen Sport keinen Schläger.", p: (z) => z.sport.Wolf !== "Tennis" },
    ] },
  { id: "wettlauf3", stufe: 1, titel: "Der Wettlauf", text: "Drei Tiere laufen um die Wette. Wer kommt auf welchen Platz?",
    tiere: ["Reh", "Hase", "Fuchs"], merkmale: [{ key: "platz", name: "Platz", werte: ["1", "2", "3"] }],
    hinweise: [
      { t: "Das Reh war schneller als der Hase.", p: (z) => platz(z, "Reh") < platz(z, "Hase") },
      { t: "Der Fuchs kam als Letzter ins Ziel.", p: (z) => platz(z, "Fuchs") === 3 },
    ] },
  { id: "baumhaus", stufe: 1, titel: "Das Baumhaus", text: "Im Baumhaus gibt es drei Stockwerke. In jedem wohnt ein Tier.",
    tiere: ["Eule", "Eichhörnchen", "Igel"], merkmale: [{ key: "stock", name: "Stockwerk", werte: ["unten", "Mitte", "oben"] }],
    hinweise: [
      { t: "Der Igel klettert nicht gern: Er wohnt ganz unten.", p: (z) => z.stock.Igel === "unten" },
      { t: "Die Eule wohnt höher als das Eichhörnchen.", p: (z) => ["unten", "Mitte", "oben"].indexOf(z.stock.Eule) > ["unten", "Mitte", "oben"].indexOf(z.stock.Eichhörnchen) },
    ] },

  // ── Stufe 2 ──
  { id: "ausflug", stufe: 2, titel: "Der Ausflug", text: "Drei Tiere packen Rucksack und Flasche ein. Beides gibt es in Rot, Gelb und Blau.",
    tiere: ["Hase", "Igel", "Dachs"], merkmale: [
      { key: "ruck", name: "Rucksack", werte: ["Rot", "Gelb", "Blau"] }, { key: "fl", name: "Flasche", werte: ["Rot", "Gelb", "Blau"] }],
    hinweise: [
      { t: "Bei keinem Tier haben Rucksack und Flasche dieselbe Farbe.", p: (z) => ["Hase", "Igel", "Dachs"].every((x) => z.ruck[x] !== z.fl[x]) },
      { t: "Der Rucksack vom Hasen ist rot.", p: (z) => z.ruck.Hase === "Rot" },
      { t: "Die gelbe Flasche gehört nicht dem Hasen.", p: (z) => z.fl.Hase !== "Gelb" },
      { t: "Der Igel hat den blauen Rucksack.", p: (z) => z.ruck.Igel === "Blau" },
    ] },
  { id: "angelplatz", stufe: 2, titel: "Der beste Angelplatz", text: "Drei Tiere angeln an drei verschiedenen Plätzen. Jedes fängt einen anderen Fisch.",
    tiere: ["Otter", "Ente", "Bär"], merkmale: [
      { key: "ort", name: "Platz", werte: ["Steg", "Boot", "Ufer"] }, { key: "fisch", name: "Fisch", werte: ["Forelle", "Barsch", "Aal"] }],
    hinweise: [
      { t: "Der Bär sitzt im Boot.", p: (z) => z.ort.Bär === "Boot" },
      { t: "Der Aal wurde auf dem Steg gefangen.", p: (z) => ["Otter", "Ente", "Bär"].some((x) => z.ort[x] === "Steg" && z.fisch[x] === "Aal") },
      { t: "Der Otter war nicht auf dem Steg.", p: (z) => z.ort.Otter !== "Steg" },
      { t: "Der Bär hat keine Forelle gefangen.", p: (z) => z.fisch.Bär !== "Forelle" },
    ] },
  { id: "pizza", stufe: 2, titel: "Pizza-Abend", text: "Drei Tiere essen Pizza. Jedes hat einen anderen Belag und ein anderes Getränk.",
    tiere: ["Maus", "Katze", "Hund"], merkmale: [
      { key: "belag", name: "Belag", werte: ["Käse", "Pilze", "Paprika"] }, { key: "glas", name: "Getränk", werte: ["Saft", "Wasser", "Limo"] }],
    hinweise: [
      { t: "Die Maus nimmt Käse.", p: (z) => z.belag.Maus === "Käse" },
      { t: "Wer Pilze isst, trinkt Wasser.", p: (z) => ["Maus", "Katze", "Hund"].some((x) => z.belag[x] === "Pilze" && z.glas[x] === "Wasser") },
      { t: "Der Hund mag keine Pilze.", p: (z) => z.belag.Hund !== "Pilze" },
      { t: "Der Hund trinkt keinen Saft.", p: (z) => z.glas.Hund !== "Saft" },
    ] },
  { id: "wettlauf4", stufe: 2, titel: "Das große Rennen", text: "Vier Tiere rennen um die Wette. Wer kommt auf welchen Platz?",
    tiere: ["Fuchs", "Hase", "Reh", "Igel"], merkmale: [{ key: "platz", name: "Platz", werte: ["1", "2", "3", "4"] }],
    hinweise: [
      { t: "Der Igel wurde Letzter.", p: (z) => platz(z, "Igel") === 4 },
      { t: "Das Reh kam direkt vor dem Fuchs ins Ziel.", p: (z) => platz(z, "Reh") + 1 === platz(z, "Fuchs") },
      { t: "Der Hase hat nicht gewonnen.", p: (z) => platz(z, "Hase") !== 1 },
    ] },
  { id: "haeuser4", stufe: 2, titel: "Vier Häuser", text: "Vier Häuser stehen nebeneinander. Haus 1 steht ganz links, Haus 4 ganz rechts.",
    tiere: ["Biber", "Maus", "Eule", "Frosch"], merkmale: [{ key: "platz", name: "Haus", werte: ["1", "2", "3", "4"] }],
    hinweise: [
      { t: "Die Eule wohnt ganz links.", p: (z) => platz(z, "Eule") === 1 },
      { t: "Der Frosch wohnt genau zwischen der Maus und dem Biber.", p: (z) => Math.abs(platz(z, "Frosch") - platz(z, "Maus")) === 1 && Math.abs(platz(z, "Frosch") - platz(z, "Biber")) === 1 },
      { t: "Der Biber wohnt nicht direkt neben der Eule.", p: (z) => Math.abs(platz(z, "Biber") - platz(z, "Eule")) !== 1 },
    ] },
  { id: "raketen", stufe: 2, titel: "Drei Raketen", text: "Drei Tiere fliegen ins All. Jede Rakete hat eine andere Farbe und ein anderes Ziel.",
    tiere: ["Löwe", "Wolf", "Bär"], merkmale: [
      { key: "ziel", name: "Ziel", werte: ["Mars", "Mond", "Saturn"] }, { key: "farbe", name: "Rakete", werte: ["Silber", "Rot", "Grün"] }],
    hinweise: [
      { t: "Die rote Rakete fliegt zum Mond.", p: (z) => ["Löwe", "Wolf", "Bär"].some((x) => z.ziel[x] === "Mond" && z.farbe[x] === "Rot") },
      { t: "Der Wolf fliegt zum Saturn.", p: (z) => z.ziel.Wolf === "Saturn" },
      { t: "Der Bär hat keine rote Rakete.", p: (z) => z.farbe.Bär !== "Rot" },
      { t: "Die Rakete vom Wolf ist nicht grün.", p: (z) => z.farbe.Wolf !== "Grün" },
    ] },

  // ── Stufe 3 ──
  { id: "zelte", stufe: 3, titel: "Im Zeltlager", text: "Vier Tiere zelten. Jedes hat ein eigenes Zelt und isst etwas anderes.",
    tiere: ["Fuchs", "Dachs", "Igel", "Hase"], merkmale: [
      { key: "zelt", name: "Zelt", werte: ["Rot", "Blau", "Gelb", "Grün"] }, { key: "essen", name: "Essen", werte: ["Suppe", "Nudeln", "Brot", "Obst"] }],
    hinweise: [
      { t: "Der Fuchs schläft im blauen Zelt.", p: (z) => z.zelt.Fuchs === "Blau" },
      { t: "Im gelben Zelt gibt es Suppe.", p: (z) => Object.keys(z.zelt).some((x) => z.zelt[x] === "Gelb" && z.essen[x] === "Suppe") },
      { t: "Der Igel isst Nudeln.", p: (z) => z.essen.Igel === "Nudeln" },
      { t: "Das Zelt vom Dachs ist nicht gelb.", p: (z) => z.zelt.Dachs !== "Gelb" },
      { t: "Der Igel schläft nicht im roten Zelt.", p: (z) => z.zelt.Igel !== "Rot" },
      { t: "Der Fuchs isst kein Brot.", p: (z) => z.essen.Fuchs !== "Brot" },
    ] },
  { id: "boote", stufe: 3, titel: "Das Bootsrennen", text: "Vier Tiere fahren ein Bootsrennen. Jedes Boot hat eine andere Farbe.",
    tiere: ["Otter", "Biber", "Ente", "Frosch"], merkmale: [
      { key: "platz", name: "Platz", werte: ["1", "2", "3", "4"] }, { key: "farbe", name: "Boot", werte: ["Rot", "Blau", "Weiß", "Grün"] }],
    hinweise: [
      { t: "Das rote Boot gewinnt.", p: (z) => Object.keys(z.platz).some((x) => platz(z, x) === 1 && z.farbe[x] === "Rot") },
      { t: "Die Ente wird Zweite.", p: (z) => platz(z, "Ente") === 2 },
      { t: "Der Frosch fährt das grüne Boot.", p: (z) => z.farbe.Frosch === "Grün" },
      { t: "Der Biber kommt direkt nach der Ente ins Ziel.", p: (z) => platz(z, "Biber") === platz(z, "Ente") + 1 },
      { t: "Das Boot der Ente ist nicht blau.", p: (z) => z.farbe.Ente !== "Blau" },
    ] },
  { id: "tueren", stufe: 3, titel: "Bunte Haustüren", text: "Vier Häuser stehen nebeneinander, Haus 1 ganz links. Jede Haustür hat eine andere Farbe.",
    tiere: ["Maus", "Eule", "Igel", "Bär"], merkmale: [
      { key: "platz", name: "Haus", werte: ["1", "2", "3", "4"] }, { key: "farbe", name: "Tür", werte: ["Rot", "Gelb", "Blau", "Grün"] }],
    hinweise: [
      { t: "Der Bär wohnt in Haus 3.", p: (z) => platz(z, "Bär") === 3 },
      { t: "Haus 1 hat die rote Tür.", p: (z) => Object.keys(z.platz).some((x) => platz(z, x) === 1 && z.farbe[x] === "Rot") },
      { t: "Die Eule wohnt direkt neben dem Bären, aber nicht in Haus 4.", p: (z) => Math.abs(platz(z, "Eule") - platz(z, "Bär")) === 1 && platz(z, "Eule") !== 4 },
      { t: "Der Igel hat eine blaue Tür.", p: (z) => z.farbe.Igel === "Blau" },
      { t: "Die Tür vom Bären ist nicht gelb.", p: (z) => z.farbe.Bär !== "Gelb" },
    ] },
  { id: "ferien", stufe: 3, titel: "Ferienzeit", text: "Drei Tiere verreisen. Jedes hat ein anderes Ziel, fährt anders und bleibt unterschiedlich lange.",
    tiere: ["Löwe", "Reh", "Dachs"], merkmale: [
      { key: "ort", name: "Ziel", werte: ["Berge", "Meer", "See"] }, { key: "fahrt", name: "Fahrt", werte: ["Zug", "Auto", "Rad"] },
      { key: "tage", name: "Tage", werte: ["3", "5", "7"] }],
    hinweise: [
      { t: "Wer ans Meer fährt, nimmt den Zug.", p: (z) => Object.keys(z.ort).some((x) => z.ort[x] === "Meer" && z.fahrt[x] === "Zug") },
      { t: "Der Dachs fährt mit dem Rad.", p: (z) => z.fahrt.Dachs === "Rad" },
      { t: "Das Reh fährt in die Berge.", p: (z) => z.ort.Reh === "Berge" },
      { t: "Wer mit dem Auto fährt, bleibt am längsten.", p: (z) => Object.keys(z.ort).some((x) => z.fahrt[x] === "Auto" && z.tage[x] === "7") },
      { t: "Der Löwe bleibt länger als der Dachs.", p: (z) => Number(z.tage.Löwe) > Number(z.tage.Dachs) },
    ] },
  { id: "tore", stufe: 3, titel: "Das Fußballspiel", text: "Vier Tiere haben Fußball gespielt. Jedes hat eine andere Trikotnummer und eine andere Zahl an Toren.",
    tiere: ["Wolf", "Hase", "Fuchs", "Bär"], merkmale: [
      { key: "tore", name: "Tore", werte: ["0", "1", "2", "3"] }, { key: "nr", name: "Nummer", werte: ["4", "7", "9", "11"] }],
    hinweise: [
      { t: "Der Hase hat die meisten Tore geschossen.", p: (z) => z.tore.Hase === "3" },
      { t: "Der Wolf hat genau ein Tor weniger als der Fuchs.", p: (z) => Number(z.tore.Wolf) + 1 === Number(z.tore.Fuchs) },
      { t: "Die Nummer 9 hat genau 2 Tore geschossen.", p: (z) => Object.keys(z.nr).some((x) => z.nr[x] === "9" && z.tore[x] === "2") },
      { t: "Der Bär trägt die kleinste Nummer.", p: (z) => z.nr.Bär === "4" },
      { t: "Der Wolf trägt nicht die 7.", p: (z) => z.nr.Wolf !== "7" },
    ] },
  { id: "musik", stufe: 3, titel: "Die Musikprobe", text: "Drei Tiere üben für ein Konzert: verschiedene Instrumente, verschiedene Tage, verschiedene Pausen-Snacks.",
    tiere: ["Eule", "Igel", "Frosch"], merkmale: [
      { key: "inst", name: "Instrument", werte: ["Flöte", "Trommel", "Geige"] }, { key: "tag", name: "Tag", werte: ["Montag", "Mittwoch", "Freitag"] },
      { key: "snack", name: "Snack", werte: ["Apfel", "Keks", "Brezel"] }],
    hinweise: [
      { t: "Die Eule übt am Freitag.", p: (z) => z.tag.Eule === "Freitag" },
      { t: "Am Montag wird getrommelt.", p: (z) => Object.keys(z.tag).some((x) => z.tag[x] === "Montag" && z.inst[x] === "Trommel") },
      { t: "Der Igel spielt nicht Trommel.", p: (z) => z.inst.Igel !== "Trommel" },
      { t: "Am Mittwoch ist die Geige nicht dran.", p: (z) => Object.keys(z.tag).every((x) => z.tag[x] !== "Mittwoch" || z.inst[x] !== "Geige") },
      { t: "Der Frosch isst weder Apfel noch Keks.", p: (z) => z.snack.Frosch === "Brezel" },
      { t: "Wer am Mittwoch übt, isst keinen Apfel.", p: (z) => Object.keys(z.tag).every((x) => z.tag[x] !== "Mittwoch" || z.snack[x] !== "Apfel") },
    ] },
];

function permutationen(liste) {
  if (liste.length <= 1) return [liste];
  return liste.flatMap((x, i) => permutationen([...liste.slice(0, i), ...liste.slice(i + 1)]).map((r) => [x, ...r]));
}

/** Alle Zuordnungen, die zu den Hinweisen passen (`ohne`: Index eines weggelassenen Hinweises). */
export function logikLoesungen(raetsel, ohne = -1) {
  let teil = [{}];
  for (const m of raetsel.merkmale) {
    const reihen = permutationen(m.werte).map((w) => Object.fromEntries(raetsel.tiere.map((t, i) => [t, w[i]])));
    teil = teil.flatMap((z) => reihen.map((r) => ({ ...z, [m.key]: r })));
  }
  return teil.filter((z) => raetsel.hinweise.every((h, i) => i === ohne || h.p(z)));
}

/** Indizes der Hinweise, die zur (vollständigen) Zuordnung noch nicht passen. */
export function logikVerletzt(raetsel, z) {
  return raetsel.hinweise.map((h, i) => (h.p(z) ? -1 : i)).filter((i) => i >= 0);
}

/** Setzt einen Wert. Jeder Wert gibt es nur einmal: Hat ihn schon ein anderes Tier, wird er dort frei. */
export function logikSetzen(raetsel, z, key, tier, wert) {
  const alt = z[key] || {};
  const neu = Object.fromEntries(Object.entries(alt).filter(([t, w]) => t !== tier && w !== wert));
  if (alt[tier] !== wert) neu[tier] = wert; // noch einmal tippen = wieder leer
  return { ...z, [key]: neu };
}

export function logikVoll(raetsel, z) {
  return raetsel.merkmale.every((m) => raetsel.tiere.every((t) => z[m.key]?.[t]));
}
