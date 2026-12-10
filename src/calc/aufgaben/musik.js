/* ============================================================
   🎵 MUSIK (Klasse 3/4) – erstes Feld: die deutsche Nationalhymne.
   Text (3. Strophe des „Lieds der Deutschen“, August Heinrich
   Hoffmann von Fallersleben, 1841 – gemeinfrei), Melodie (Joseph
   Haydn, 1797), Geschichte, Bedeutung der Wörter und Verhalten.
   Format wie alle Pools: MC mit 2 Distraktoren, Tipp = Merkhilfe.
   ============================================================ */

/** Die Nationalhymne – Zeile für Zeile (auch fürs Lesen am Stück). */
export const HYMNE_ZEILEN = [
  "Einigkeit und Recht und Freiheit",
  "für das deutsche Vaterland!",
  "Danach lasst uns alle streben",
  "brüderlich mit Herz und Hand!",
  "Einigkeit und Recht und Freiheit",
  "sind des Glückes Unterpfand;",
  "blüh im Glanze dieses Glückes,",
  "blühe, deutsches Vaterland!",
];
const HYMNE_TEXT = HYMNE_ZEILEN.join(" / ");

export const MUSIK_DATEN = {
  hymne: {
    easy: [
      {f:"Was ist eine Nationalhymne?", r:"Ein feierliches Lied, das für ein Land steht", x:["Ein Lied nur für Weihnachten","Ein Lied, das sich jede Schule selbst ausdenkt"], tipp:"Jedes Land hat seine Hymne. Sie erklingt bei feierlichen Anlässen."},
      {f:"Aus welchem Lied stammt die deutsche Nationalhymne?", r:"Aus dem „Lied der Deutschen“", x:["Aus „Freude, schöner Götterfunken“","Aus „O Tannenbaum“"], tipp:"Das „Lied der Deutschen“ heißt auch Deutschlandlied. „Freude, schöner Götterfunken“ ist die Hymne Europas."},
      {f:"Welche Strophe des Lieds ist unsere Nationalhymne?", r:"Die dritte Strophe", x:["Die erste Strophe","Alle drei Strophen"], tipp:"Nur die DRITTE Strophe ist die Nationalhymne."},
      {f:"Wie beginnt die Nationalhymne?", r:"Einigkeit und Recht und Freiheit", x:["Freude, schöner Götterfunken","Alle Vögel sind schon da"], tipp:"Die drei wichtigen Wörter stehen gleich am Anfang: Einigkeit – Recht – Freiheit."},
      {f:"Ergänze: „Einigkeit und Recht und Freiheit für das deutsche …“", r:"Vaterland", x:["Volk","Heimatland"], tipp:"„… für das deutsche Vaterland!“ – Vaterland ist ein altes Wort für Heimatland."},
      {f:"Ergänze: „Danach lasst uns alle streben brüderlich mit Herz und …“", r:"Hand", x:["Mut","Verstand"], tipp:"„… mit Herz und Hand!“ – Herz und Hand reimt sich auf Vaterland."},
      {f:"Ergänze: „Einigkeit und Recht und Freiheit sind des Glückes …“", r:"Unterpfand", x:["Untergang","Unterland"], tipp:"„Unterpfand“ ist ein altes Wort für Sicherheit oder Garantie: Einigkeit, Recht und Freiheit sichern unser Glück."},
      {f:"Ergänze: „Blüh im Glanze dieses Glückes, blühe, deutsches …“", r:"Vaterland", x:["Sonnenland","Märchenland"], tipp:"Die Hymne beginnt und endet mit dem Vaterland."},
      {f:"Wer hat den Text der Nationalhymne geschrieben?", r:"August Heinrich Hoffmann von Fallersleben", x:["Joseph Haydn","Johann Wolfgang von Goethe"], tipp:"Hoffmann von Fallersleben war Dichter – er hat auch Kinderlieder wie „Alle Vögel sind schon da“ geschrieben."},
      {f:"Wer hat die Melodie der Nationalhymne komponiert?", r:"Joseph Haydn", x:["Ludwig van Beethoven","Wolfgang Amadeus Mozart"], tipp:"Joseph Haydn, ein Komponist aus Österreich, schrieb die Melodie schon 1797."},
      {f:"Wann hört man die Nationalhymne oft?", r:"Bei Länderspielen und Siegerehrungen", x:["Bei jedem Einkauf im Supermarkt","In jeder Schulpause"], tipp:"Zum Beispiel vor einem Fußball-Länderspiel oder bei Olympia, wenn eine deutsche Sportlerin gewinnt."},
      {f:"Wie verhält man sich, wenn die Nationalhymne gespielt wird?", r:"Aufstehen, ruhig zuhören oder mitsingen", x:["Weiterreden und essen","Laut dazwischenrufen"], tipp:"Man steht auf und ist leise – aus Respekt, so wie bei den Hymnen anderer Länder auch."},
      {kontext:HYMNE_TEXT, f:"Lies die Nationalhymne. Welche drei Werte sind am wichtigsten?", r:"Einigkeit, Recht und Freiheit", x:["Glück, Glanz und Gold","Herz, Hand und Land"], tipp:"Einigkeit und Recht und Freiheit – sie kommen sogar zweimal vor."},
    ],
    hard: [
      {f:"In welchem Jahr wurde der Text geschrieben?", r:"1841", x:["1914","1990"], tipp:"1841 – also vor fast 200 Jahren. Damals gab es noch kein gemeinsames Deutschland, nur viele kleine Länder."},
      {f:"Wo hat Hoffmann von Fallersleben den Text geschrieben?", r:"Auf der Insel Helgoland", x:["In Berlin","Auf der Zugspitze"], tipp:"Er machte Urlaub auf Helgoland in der Nordsee und schrieb dort 1841 das Lied."},
      {f:"Wofür wurde Haydns Melodie ursprünglich geschrieben?", r:"Für ein Lied für den Kaiser von Österreich", x:["Für ein Weihnachtslied","Für ein Fußball-Lied"], tipp:"1797 schrieb Haydn „Gott erhalte Franz den Kaiser“. Hoffmann von Fallersleben dichtete später neue Worte zur Melodie."},
      {f:"Wie viele Strophen hat das „Lied der Deutschen“?", r:"3", x:["2","5"], tipp:"Drei Strophen – die dritte ist die Nationalhymne."},
      {f:"Was bedeutet „Einigkeit“?", r:"Zusammenhalten – alle gehören zusammen", x:["Jeder macht nur, was er will","Immer allein sein"], tipp:"Als das Lied entstand, war Deutschland in viele kleine Länder geteilt. Die Menschen wünschten sich ein einiges Land."},
      {f:"Was bedeutet „Recht“ in der Hymne?", r:"Gerechte Gesetze, die für alle gelten", x:["Wer am stärksten ist, bestimmt","Nur der König darf entscheiden"], tipp:"Recht heißt: Für alle gelten dieselben Regeln – auch für Mächtige."},
      {f:"Was bedeutet „Freiheit“ in der Hymne?", r:"Man darf seine Meinung sagen und sein Leben selbst gestalten", x:["Man muss sich an keine Regeln halten","Nur Erwachsene dürfen etwas sagen"], tipp:"Freiheit heißt nicht „ohne Regeln“ – sondern: Jeder darf denken, sagen und glauben, was er möchte, solange er andere nicht verletzt."},
      {f:"Was bedeutet „brüderlich“?", r:"Wie Geschwister: freundlich und füreinander da", x:["Streng und laut","Nur für Jungen"], tipp:"Gemeint sind alle Menschen – Mädchen und Jungen, Frauen und Männer. Sie sollen zusammenhalten wie Geschwister."},
      {f:"Welche Zeile kommt nach „… für das deutsche Vaterland!“?", r:"Danach lasst uns alle streben", x:["Blüh im Glanze dieses Glückes","Sind des Glückes Unterpfand"], tipp:"Reihenfolge: Einigkeit … – für das deutsche Vaterland – DANACH lasst uns alle streben – brüderlich mit Herz und Hand."},
      {f:"Welche Zeile ist die letzte der Nationalhymne?", r:"Blühe, deutsches Vaterland!", x:["Brüderlich mit Herz und Hand!","Sind des Glückes Unterpfand"], tipp:"Ende: „blüh im Glanze dieses Glückes, blühe, deutsches Vaterland!“"},
      {f:"Seit wann ist offiziell nur die dritte Strophe die Nationalhymne?", r:"Seit 1991, nach der Wiedervereinigung", x:["Seit 1841","Seit 2006"], tipp:"Nach der Wiedervereinigung 1990 haben Bundespräsident und Bundeskanzler 1991 festgelegt: Nur die dritte Strophe ist die Hymne."},
      {f:"Warum singt man die erste Strophe heute nicht mehr?", r:"Sie wurde in der Zeit des Nationalsozialismus missbraucht", x:["Sie ist zu lang","Niemand kennt mehr die Melodie"], tipp:"In der ersten Strophe heißt es „Deutschland über alles“. Die Nationalsozialisten haben das missbraucht. Darum singt man nur die dritte Strophe – mit Einigkeit, Recht und Freiheit."},
      {f:"Wie klingt die Nationalhymne?", r:"Feierlich und ruhig", x:["Schnell und wild","Lustig wie ein Faschingslied"], tipp:"Die Hymne wird langsam und würdevoll gesungen – sie ist ein feierliches Lied."},
    ],
  },
};

export const MUSIK_BEREICHE = [
  { key: "hymne", emoji: "🎵", name: "Die Nationalhymne" },
];
