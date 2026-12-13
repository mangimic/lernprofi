/* ============================================================
   🇩🇪 DEUTSCHLAND (Sachkunde Klasse 4) – drei Felder nach dem
   Lernplan der Klasse: Bundesländer mit Hauptstädten; Nachbarländer,
   Meere und Steckbrief (Einwohner, Hauptstadt, Bundeskanzler);
   Seen, Flüsse und Gebirge.
   Format wie alle Pools: MC mit 2 Distraktoren, Tipp = Merkhilfe,
   merkbild „dkarte“ zeigt nach der Antwort, wo es liegt.
   Stand der Fakten: Dezember 2026 (Bundeskanzler: Friedrich Merz).
   ============================================================ */

const karte = (punkt, name) => ({ art: "dkarte", punkt, name });

export const DL_DATEN = {
  /* 📄 Wissenswertes: Deutschland – nach dem Arbeitsblatt der Klasse.
     leicht: mit kurzem Textabschnitt (lesen und finden) · schwer: aus dem Kopf.
     Die Abschnitte sind eigene, kurze Sätze mit den Zahlen des Blatts. */
  sdwissen: {
    easy: [
      {kontext:"Deutschland ist eines der größten Länder in Europa. Hier leben insgesamt 83,6 Millionen Menschen.", f:"Wie viele Menschen leben in Deutschland?", r:"83,6 Millionen", x:["8,36 Millionen","3,8 Millionen"], tipp:"83,6 Millionen – das ist die Zahl für ganz Deutschland. 3,8 Millionen leben nur in Berlin."},
      {kontext:"Deutschland ist eines der größten Länder in Europa. Hier leben insgesamt 83,6 Millionen Menschen.", f:"Auf welchem Kontinent liegt Deutschland?", r:"Europa", x:["Asien","Afrika"], tipp:"Deutschland liegt mitten in Europa."},
      {kontext:"Etwa 3,8 Millionen Menschen leben in der Hauptstadt Berlin.", f:"Wie viele Menschen leben in Berlin?", r:"etwa 3,8 Millionen", x:["etwa 83,6 Millionen","etwa 0,7 Millionen"], tipp:"Berlin: 3,8 Millionen. Merk dir: Die Hauptstadt hat die 3 und die 8 – wie in 83, nur andersherum."},
      {kontext:"Deutschland heißt auch „Bundesrepublik Deutschland“. Das kommt daher, dass es aus 16 Bundesländern besteht.", f:"Warum heißt Deutschland auch „Bundesrepublik Deutschland“?", r:"Weil es aus 16 Bundesländern besteht", x:["Weil es einen Bundestrainer hat","Weil es das größte Land der Welt ist"], tipp:"Die 16 Bundesländer bilden zusammen einen Bund – die Bundesrepublik."},
      {kontext:"In Nordrhein-Westfalen (NRW) leben die meisten Menschen: ungefähr 18 Millionen.", f:"Welches Bundesland hat die meisten Einwohner?", r:"Nordrhein-Westfalen", x:["Bayern","Berlin"], tipp:"NRW hat die meisten Einwohner. Bayern ist das größte Land nach der Fläche – nicht verwechseln!"},
      {kontext:"In Nordrhein-Westfalen (NRW) leben die meisten Menschen: ungefähr 18 Millionen.", f:"Wie viele Menschen leben ungefähr in NRW?", r:"18 Millionen", x:["3,8 Millionen","83,6 Millionen"], tipp:"NRW: rund 18 Millionen – mehr als jedes andere Bundesland."},
      {kontext:"In Bremen leben die wenigsten Menschen: weniger als eine Million, nämlich 0,7 Millionen.", f:"Welches Bundesland hat die wenigsten Einwohner?", r:"Bremen", x:["Saarland","Berlin"], tipp:"Bremen hat nur 0,7 Millionen Einwohner – das ist weniger als eine Million."},
      {kontext:"In Bremen leben die wenigsten Menschen: weniger als eine Million, nämlich 0,7 Millionen.", f:"Wie viele Menschen leben in Bremen?", r:"0,7 Millionen", x:["7 Millionen","18 Millionen"], tipp:"0,7 Millionen – also weniger als eine Million (genau: 700 000)."},
      {kontext:"Der Bundestag ist in der Hauptstadt Berlin. Dort arbeiten die Politikerinnen und Politiker, die das Land regieren.", f:"Wo ist der Bundestag?", r:"In Berlin", x:["In Bonn","In Stuttgart"], tipp:"Bundestag und Regierung arbeiten in der Hauptstadt Berlin."},
      {kontext:"Zur Regierung gehören die gewählten Parteien und der Bundeskanzler. Der Bundeskanzler heißt Friedrich Merz.", f:"Wer ist der derzeitige Bundeskanzler?", r:"Friedrich Merz", x:["Olaf Scholz","Angela Merkel"], tipp:"Friedrich Merz. Angela Merkel und Olaf Scholz waren früher Bundeskanzler."},
      {kontext:"Der Bundestag wird normalerweise alle vier Jahre neu gewählt.", f:"Wie oft wird der Bundestag neu gewählt?", r:"Alle vier Jahre", x:["Jedes Jahr","Alle zehn Jahre"], tipp:"Alle 4 Jahre ist Bundestagswahl."},
      {kontext:"Der Bundestag wird normalerweise alle vier Jahre von den Menschen in Deutschland neu gewählt.", f:"Wer wählt den Bundestag?", r:"Die Menschen in Deutschland", x:["Der Bundeskanzler","Der Bundespräsident allein"], tipp:"Gewählt wird vom Volk – genauer: von den Erwachsenen mit deutschem Pass ab 18 Jahren."},
    ],
    hard: [
      {f:"Wie viele Menschen leben in Deutschland?", r:"83,6 Millionen", x:["38,6 Millionen","836 Millionen"], tipp:"83,6 Millionen – eine 8, eine 3, Komma 6."},
      {f:"Wie viele Menschen leben in der Hauptstadt Berlin?", r:"etwa 3,8 Millionen", x:["etwa 8,3 Millionen","etwa 18 Millionen"], tipp:"Berlin: 3,8 Millionen. 18 Millionen leben in ganz NRW."},
      {f:"Welche Zahl gehört zu Nordrhein-Westfalen?", r:"ca. 18 Millionen Einwohner", x:["ca. 0,7 Millionen Einwohner","ca. 3,8 Millionen Einwohner"], tipp:"NRW: 18 Millionen · Berlin: 3,8 Millionen · Bremen: 0,7 Millionen."},
      {f:"Wie viel sind 0,7 Millionen?", r:"700 000", x:["7 000 000","70 000"], tipp:"Eine Million = 1 000 000. Davon 7 Zehntel = 700 000 – weniger als eine Million."},
      {f:"Ordne nach Einwohnern – von den meisten zu den wenigsten:", r:"Deutschland – NRW – Berlin – Bremen", x:["Deutschland – Berlin – NRW – Bremen","NRW – Deutschland – Bremen – Berlin"], tipp:"83,6 Mio. – 18 Mio. – 3,8 Mio. – 0,7 Mio."},
      {f:"Welches Bundesland hat die wenigsten Einwohner?", r:"Bremen", x:["Saarland","Hamburg"], tipp:"Bremen mit 0,7 Millionen – als einziges Bundesland unter einer Million."},
      {f:"Wie oft wählen die Menschen in Deutschland den Bundestag normalerweise neu?", r:"Alle 4 Jahre", x:["Alle 2 Jahre","Alle 6 Jahre"], tipp:"Alle 4 Jahre ist Bundestagswahl."},
      {f:"In welcher Stadt arbeiten Bundestag und Regierung?", r:"Berlin", x:["Bonn","Frankfurt am Main"], tipp:"In der Hauptstadt Berlin. Bonn war früher die Hauptstadt von Westdeutschland."},
      {f:"Warum ist Berlin etwas Besonderes?", r:"Berlin ist Hauptstadt UND eines der 16 Bundesländer", x:["In Berlin leben die meisten Menschen","Berlin liegt am Meer"], tipp:"Berlin ist ein Stadtstaat: Stadt und Bundesland zugleich – wie Hamburg und Bremen."},
      {f:"Wie schreibt man das Bundesland mit den meisten Einwohnern richtig?", r:"Nordrhein-Westfalen", x:["Nordreinwestfalen","Nordrhein Westfalen"], tipp:"Nord + Rhein (der Fluss, mit h!) – Bindestrich – Westfalen."},
      {f:"Welches Wort ist richtig geschrieben?", r:"Millionen", x:["Milionen","millionen"], tipp:"Mil-li-o-nen: zwei l. Und groß, denn es ist ein Nomen: die Million."},
      {f:"Welcher Steckbrief stimmt?", r:"Berlin: Hauptstadt, ca. 3,8 Millionen Einwohner", x:["Berlin: Hauptstadt, ca. 18 Millionen Einwohner","Bremen: Hauptstadt, ca. 3,8 Millionen Einwohner"], tipp:"Berlin ist die Hauptstadt und hat rund 3,8 Millionen Einwohner."},
    ],
  },
  sdlaender: {
    easy: [
      {f:"Wie viele Bundesländer hat Deutschland?", r:"16", x:["12","20"], tipp:"16 Bundesländer – Baden-Württemberg ist eines davon."},
      {f:"Wie heißt die Hauptstadt von Baden-Württemberg?", r:"Stuttgart", x:["Karlsruhe","Freiburg"], tipp:"Stuttgart liegt am Neckar – dort arbeitet die Landesregierung.", merkbild:karte("sw","Stuttgart")},
      {f:"Wie heißt die Hauptstadt von Bayern?", r:"München", x:["Nürnberg","Augsburg"], tipp:"München an der Isar – die Hauptstadt des größten Bundeslands.", merkbild:karte("so","München")},
      {f:"Wie heißt die Hauptstadt von Hessen?", r:"Wiesbaden", x:["Frankfurt am Main","Kassel"], tipp:"Falle! Frankfurt ist die größte Stadt in Hessen – Hauptstadt ist aber Wiesbaden.", merkbild:karte("mitte","Wiesbaden")},
      {f:"Wie heißt die Hauptstadt von Niedersachsen?", r:"Hannover", x:["Braunschweig","Oldenburg"], tipp:"Hannover liegt an der Leine – mitten in Niedersachsen."},
      {f:"Wie heißt die Hauptstadt von Nordrhein-Westfalen?", r:"Düsseldorf", x:["Köln","Dortmund"], tipp:"Falle! Köln ist größer – Hauptstadt von NRW ist aber Düsseldorf am Rhein.", merkbild:karte("w","Düsseldorf")},
      {f:"Wie heißt die Hauptstadt von Sachsen?", r:"Dresden", x:["Leipzig","Chemnitz"], tipp:"Dresden an der Elbe – Leipzig ist zwar etwas größer, aber nicht die Hauptstadt.", merkbild:karte("o","Dresden")},
      {f:"Wie heißt die Hauptstadt von Schleswig-Holstein?", r:"Kiel", x:["Lübeck","Flensburg"], tipp:"Kiel liegt an der Ostsee – ganz im Norden.", merkbild:karte("n","Kiel")},
      {f:"Wie heißt die Hauptstadt von Rheinland-Pfalz?", r:"Mainz", x:["Koblenz","Trier"], tipp:"Mainz liegt am Rhein – genau gegenüber von Wiesbaden.", merkbild:karte("w","Mainz")},
      {f:"Welche drei Bundesländer sind gleichzeitig Städte (Stadtstaaten)?", r:"Berlin, Hamburg und Bremen", x:["Berlin, München und Köln","Hamburg, Kiel und Hannover"], tipp:"Stadtstaaten: Stadt = Bundesland. Merkwort: B-H-B – Berlin, Hamburg, Bremen."},
      {f:"Welches Bundesland ist am größten (Fläche)?", r:"Bayern", x:["Niedersachsen","Nordrhein-Westfalen"], tipp:"Bayern im Südosten ist das größte Bundesland – Niedersachsen ist Platz 2.", merkbild:karte("so","Bayern")},
      {f:"Welche Bundesländer grenzen an Baden-Württemberg?", r:"Bayern, Hessen und Rheinland-Pfalz", x:["Bayern, Sachsen und Thüringen","Saarland, Bremen und Hessen"], tipp:"Osten Bayern, Norden Hessen, Westen Rheinland-Pfalz – der Rest der Grenze sind Frankreich und die Schweiz."},
    ],
    hard: [
      {f:"Wie heißt die Hauptstadt von Mecklenburg-Vorpommern?", r:"Schwerin", x:["Rostock","Greifswald"], tipp:"Schwerin mit dem Märchen-Schloss im See – Rostock ist größer, aber nicht Hauptstadt.", merkbild:karte("no","Schwerin")},
      {f:"Wie heißt die Hauptstadt von Brandenburg?", r:"Potsdam", x:["Cottbus","Frankfurt (Oder)"], tipp:"Potsdam liegt direkt neben Berlin.", merkbild:karte("no","Potsdam")},
      {f:"Wie heißt die Hauptstadt von Sachsen-Anhalt?", r:"Magdeburg", x:["Halle (Saale)","Dessau"], tipp:"Magdeburg an der Elbe.", merkbild:karte("mitte","Magdeburg")},
      {f:"Wie heißt die Hauptstadt von Thüringen?", r:"Erfurt", x:["Weimar","Jena"], tipp:"Erfurt liegt ziemlich genau in der Mitte Deutschlands.", merkbild:karte("mitte","Erfurt")},
      {f:"Wie heißt die Hauptstadt vom Saarland?", r:"Saarbrücken", x:["Saarlouis","Neunkirchen"], tipp:"Saar-land → Saar-brücken. Die Brücke über die Saar hilft beim Merken.", merkbild:karte("w","Saarbrücken")},
      {f:"In welchem Bundesland leben die meisten Menschen?", r:"Nordrhein-Westfalen", x:["Bayern","Baden-Württemberg"], tipp:"NRW hat rund 18 Millionen Einwohner – mit vielen großen Städten wie Köln und Dortmund."},
      {f:"Welches ist das kleinste Bundesland?", r:"Bremen", x:["Saarland","Hamburg"], tipp:"Bremen besteht nur aus zwei Städten: Bremen und Bremerhaven."},
      {f:"Welches Bundesland liegt wie eine Insel mitten in Brandenburg?", r:"Berlin", x:["Potsdam","Sachsen"], tipp:"Berlin ist ganz von Brandenburg umgeben. Potsdam ist eine Stadt, kein Bundesland.", merkbild:karte("no","Berlin")},
      {f:"Zu welchem Bundesland gehört die Stadt Bremerhaven?", r:"Bremen", x:["Niedersachsen","Hamburg"], tipp:"Das Bundesland Bremen hat zwei Teile: die Stadt Bremen und Bremerhaven an der Nordsee."},
      {f:"In welchem Bundesland liegt die Insel Rügen?", r:"Mecklenburg-Vorpommern", x:["Schleswig-Holstein","Niedersachsen"], tipp:"Rügen ist Deutschlands größte Insel – in der Ostsee vor Mecklenburg-Vorpommern.", merkbild:karte("no","Rügen")},
      {f:"Welche Stadt ist KEINE Landeshauptstadt?", r:"Frankfurt am Main", x:["Mainz","Wiesbaden"], tipp:"Frankfurt ist groß und berühmt – die Hauptstadt von Hessen ist trotzdem Wiesbaden."},
      {f:"Welches Bundesland liegt ganz im Norden und grenzt an Dänemark?", r:"Schleswig-Holstein", x:["Mecklenburg-Vorpommern","Niedersachsen"], tipp:"Schleswig-Holstein liegt zwischen Nordsee und Ostsee – oben grenzt Dänemark an.", merkbild:karte("n","Schleswig-Holstein")},
    ],
  },
  sdnachbarn: {
    easy: [
      {f:"Wie viele Nachbarländer hat Deutschland?", r:"9", x:["7","12"], tipp:"9 Nachbarn: Dänemark, Polen, Tschechien, Österreich, Schweiz, Frankreich, Luxemburg, Belgien, Niederlande."},
      {f:"Welches Land grenzt im Norden an Deutschland?", r:"Dänemark", x:["Schweden","Norwegen"], tipp:"Im Norden gibt es nur EINEN Nachbarn: Dänemark. Schweden liegt hinter der Ostsee."},
      {f:"Welches Nachbarland liegt im Osten?", r:"Polen", x:["Frankreich","Belgien"], tipp:"Im Osten: Polen und Tschechien."},
      {f:"Welches Nachbarland hat die Hauptstadt Paris?", r:"Frankreich", x:["Belgien","Schweiz"], tipp:"Frankreich liegt im Westen – und grenzt direkt an Baden-Württemberg."},
      {f:"Welche zwei Meere grenzen an Deutschland?", r:"Nordsee und Ostsee", x:["Mittelmeer und Nordsee","Ostsee und Schwarzes Meer"], tipp:"Oben links die Nordsee, oben rechts die Ostsee – dazwischen Schleswig-Holstein.", merkbild:karte("n","Nord- und Ostsee")},
      {f:"An welchem Meer gibt es Ebbe und Flut und das Wattenmeer?", r:"An der Nordsee", x:["An der Ostsee","Am Bodensee"], tipp:"In der Nordsee geht das Wasser zweimal am Tag weg und kommt wieder: Ebbe und Flut."},
      {f:"Wie viele Menschen leben ungefähr in Deutschland?", r:"ca. 83 Millionen", x:["ca. 8 Millionen","ca. 830 Millionen"], tipp:"Genau sind es 83,6 Millionen Menschen – so viele wie in keinem anderen Land der EU."},
      {f:"Wie heißt die Hauptstadt von Deutschland?", r:"Berlin", x:["Bonn","Frankfurt am Main"], tipp:"Berlin – dort arbeiten Bundestag und Bundesregierung. Bonn war früher die Hauptstadt von Westdeutschland.", merkbild:karte("no","Berlin")},
      {f:"Wer leitet die Bundesregierung?", r:"Der Bundeskanzler", x:["Der Bundespräsident","Der Bürgermeister von Berlin"], tipp:"Der Bundeskanzler (oder die Bundeskanzlerin) ist der Chef der Regierung."},
      {f:"Wie heißt der Bundeskanzler (Stand: Dezember 2026)?", r:"Friedrich Merz", x:["Olaf Scholz","Frank-Walter Steinmeier"], tipp:"Friedrich Merz ist seit Mai 2025 Bundeskanzler. Olaf Scholz war es davor, Frank-Walter Steinmeier ist der Bundespräsident."},
      {f:"Welche Farben hat die deutsche Flagge?", r:"Schwarz, Rot, Gold", x:["Schwarz, Weiß, Rot","Rot, Weiß, Blau"], tipp:"Von oben nach unten: Schwarz – Rot – Gold."},
      {f:"Welche Nachbarländer grenzen an Baden-Württemberg?", r:"Frankreich, Schweiz und Österreich", x:["Polen, Tschechien und Dänemark","Belgien, Niederlande und Luxemburg"], tipp:"Im Westen Frankreich (am Rhein), im Süden die Schweiz – und über den Bodensee Österreich.", merkbild:karte("sw","BW")},
    ],
    hard: [
      {f:"In welcher Gruppe stehen NUR Nachbarländer von Deutschland?", r:"Polen, Tschechien, Österreich", x:["Polen, Italien, Österreich","Spanien, Frankreich, Belgien"], tipp:"Italien und Spanien grenzen nicht an Deutschland – dazwischen liegen die Alpen bzw. Frankreich."},
      {f:"Welche Nachbarländer liegen im Westen?", r:"Niederlande, Belgien, Luxemburg und Frankreich", x:["Polen, Tschechien und Österreich","Dänemark, Schweden und Norwegen"], tipp:"Westen von oben nach unten: Niederlande, Belgien, Luxemburg, Frankreich."},
      {f:"Welche Nachbarländer liegen im Süden?", r:"Schweiz und Österreich", x:["Italien und Slowenien","Ungarn und Tschechien"], tipp:"Im Süden die Alpenländer: Schweiz und Österreich."},
      {f:"Welches ist das kleinste Nachbarland von Deutschland?", r:"Luxemburg", x:["Belgien","Dänemark"], tipp:"Luxemburg ist ungefähr so groß wie das Saarland – und trotzdem ein eigenes Land."},
      {kontext:"Frankreich, Luxemburg, Belgien, Niederlande, Dänemark, Polen, Tschechien, Österreich …", f:"Welches Nachbarland fehlt in der Liste?", r:"Schweiz", x:["Italien","Ungarn"], tipp:"Geh im Kreis um Deutschland: Norden, Osten, Süden (Österreich, SCHWEIZ), Westen."},
      {f:"Welcher Steckbrief von Deutschland stimmt?", r:"Hauptstadt Berlin, ca. 83 Millionen Einwohner, 16 Bundesländer", x:["Hauptstadt Berlin, ca. 83 Millionen Einwohner, 12 Bundesländer","Hauptstadt Bonn, ca. 83 Millionen Einwohner, 16 Bundesländer"], tipp:"Berlin – 83 Millionen – 16 Länder. Diese drei Zahlen und Namen gehören in jeden Steckbrief."},
      {f:"Wie schreibt man „83 Millionen“ als Zahl?", r:"83 000 000", x:["8 300 000","830 000 000"], tipp:"Eine Million hat 6 Nullen: 1 000 000. Also 83 mit 6 Nullen."},
      {f:"An welchem Meer liegen Kiel und Rostock?", r:"An der Ostsee", x:["An der Nordsee","Am Mittelmeer"], tipp:"Die Ostsee liegt im Nordosten – Kiel und Rostock haben große Ostsee-Häfen.", merkbild:karte("no","Ostsee")},
      {f:"Wer wählt den Bundeskanzler?", r:"Der Bundestag", x:["Alle Kinder in Deutschland","Der Bundespräsident ganz allein"], tipp:"Die Erwachsenen wählen den Bundestag – und der Bundestag wählt dann den Kanzler oder die Kanzlerin."},
      {f:"Wer ist das Staatsoberhaupt von Deutschland?", r:"Der Bundespräsident", x:["Der Bundeskanzler","Der Bürgermeister von Berlin"], tipp:"Der Bundespräsident vertritt Deutschland. Regiert wird aber vom Bundeskanzler und seiner Regierung."},
      {f:"Seit wann ist Berlin die Hauptstadt des ganzen Deutschlands?", r:"Seit der Wiedervereinigung 1990", x:["Seit 1949","Seit 2010"], tipp:"Bis 1990 war Deutschland geteilt. Seit der Wiedervereinigung ist Berlin wieder Hauptstadt."},
      {f:"Welches Nachbarland liegt an der Nordsee und hat die Hauptstadt Amsterdam?", r:"Niederlande", x:["Belgien","Dänemark"], tipp:"Die Niederlande (Holland) – bekannt für Tulpen, Windmühlen und Fahrräder."},
    ],
  },
  sdnatur: {
    easy: [
      {f:"Welcher ist der größte See in Deutschland?", r:"Der Bodensee", x:["Der Chiemsee","Die Müritz"], tipp:"Der Bodensee im Süden von Baden-Württemberg – Deutschland teilt ihn mit Österreich und der Schweiz.", merkbild:karte("s","Bodensee")},
      {f:"Welches sind die drei größten Seen in Deutschland?", r:"Bodensee, Müritz und Chiemsee", x:["Bodensee, Titisee und Ammersee","Chiemsee, Starnberger See und Edersee"], tipp:"Merkspruch: „Bo-Mü-Chi“ – Bodensee, Müritz, Chiemsee."},
      {f:"In welchem Bundesland liegt der Chiemsee?", r:"Bayern", x:["Baden-Württemberg","Mecklenburg-Vorpommern"], tipp:"Der Chiemsee heißt auch „Bayerisches Meer“.", merkbild:karte("so","Chiemsee")},
      {f:"Welcher ist der längste Fluss in Deutschland?", r:"Der Rhein", x:["Der Neckar","Die Spree"], tipp:"Der Rhein fließt rund 865 km durch Deutschland – von der Schweiz bis in die Niederlande."},
      {f:"Welcher Fluss fließt durch Stuttgart?", r:"Der Neckar", x:["Der Main","Die Elbe"], tipp:"Der Neckar fließt durch Stuttgart und Heidelberg und mündet bei Mannheim in den Rhein.", merkbild:karte("sw","Neckar")},
      {f:"Welcher Fluss beginnt im Schwarzwald und fließt bis ins Schwarze Meer?", r:"Die Donau", x:["Der Rhein","Die Elbe"], tipp:"Die Donau beginnt bei Donaueschingen im Schwarzwald und fließt nach Osten durch viele Länder."},
      {f:"Welcher Fluss fließt durch Hamburg?", r:"Die Elbe", x:["Die Weser","Der Rhein"], tipp:"Die Elbe – Hamburg hat an ihr einen riesigen Hafen.", merkbild:karte("n","Hamburg")},
      {f:"Welcher Fluss fließt durch Berlin?", r:"Die Spree", x:["Die Isar","Der Neckar"], tipp:"Spree – Berlin. Auf der Spree fahren viele Ausflugsschiffe.", merkbild:karte("no","Berlin")},
      {f:"Was ist ein Gebirge?", r:"Viele Berge, die zusammenhängen", x:["Ein einzelner Hügel","Ein großer See zwischen Bergen"], tipp:"Ein Gebirge ist eine ganze Gruppe von Bergen – wie die Alpen oder der Schwarzwald."},
      {f:"Welches ist das höchste Gebirge in Deutschland?", r:"Die Alpen", x:["Der Schwarzwald","Der Harz"], tipp:"Die Alpen ganz im Süden sind ein Hochgebirge – alle anderen sind Mittelgebirge.", merkbild:karte("s","Alpen")},
      {f:"Wie heißt der höchste Berg Deutschlands?", r:"Die Zugspitze", x:["Der Feldberg","Der Brocken"], tipp:"Die Zugspitze in den Alpen ist 2962 m hoch.", merkbild:karte("so","Zugspitze")},
      {f:"Welches Gebirge liegt in Baden-Württemberg und ist für Kuckucksuhren bekannt?", r:"Der Schwarzwald", x:["Der Harz","Das Erzgebirge"], tipp:"Der Schwarzwald im Südwesten – wegen der vielen dunklen Tannen heißt er so.", merkbild:karte("sw","Schwarzwald")},
      {f:"Welches Mittelgebirge liegt in Baden-Württemberg zwischen Neckar und Donau?", r:"Die Schwäbische Alb", x:["Die Eifel","Der Harz"], tipp:"Die Schwäbische Alb – mit vielen Höhlen und Burgen.", merkbild:karte("sw","Schwäbische Alb")},
    ],
    hard: [
      {f:"In welchem Bundesland liegt die Müritz?", r:"Mecklenburg-Vorpommern", x:["Brandenburg","Bayern"], tipp:"Die Müritz liegt im Seenland von Mecklenburg-Vorpommern.", merkbild:karte("no","Müritz")},
      {f:"Welcher See ist der größte, der GANZ in Deutschland liegt?", r:"Die Müritz", x:["Der Bodensee","Der Chiemsee"], tipp:"Der Bodensee ist größer, aber ihn teilen sich drei Länder. Ganz in Deutschland liegt die Müritz vorn."},
      {f:"Welche Länder teilen sich den Bodensee?", r:"Deutschland, Österreich und die Schweiz", x:["Deutschland, Frankreich und die Schweiz","Deutschland, Österreich und Italien"], tipp:"Am Bodensee treffen sich drei Länder: D – A – CH."},
      {f:"Wie hoch ist die Zugspitze?", r:"2962 m", x:["1493 m","8848 m"], tipp:"Knapp 3000 m. 1493 m ist der Feldberg im Schwarzwald, 8848 m der Mount Everest."},
      {f:"Wie heißt der höchste Berg im Schwarzwald?", r:"Der Feldberg", x:["Die Zugspitze","Der Brocken"], tipp:"Der Feldberg ist 1493 m hoch – der höchste Berg in Baden-Württemberg.", merkbild:karte("sw","Feldberg")},
      {f:"Wie heißt der höchste Berg im Harz?", r:"Der Brocken", x:["Der Feldberg","Die Zugspitze"], tipp:"Der Brocken (1141 m) liegt in Sachsen-Anhalt – oft im Nebel.", merkbild:karte("mitte","Brocken")},
      {f:"Welches Gebirge liegt in Sachsen an der Grenze zu Tschechien?", r:"Das Erzgebirge", x:["Der Schwarzwald","Der Harz"], tipp:"Im Erzgebirge wurde früher Erz abgebaut – heute ist es für Holz-Spielzeug und Nussknacker bekannt.", merkbild:karte("o","Erzgebirge")},
      {f:"In welches Meer fließt der Rhein?", r:"In die Nordsee", x:["In die Ostsee","Ins Schwarze Meer"], tipp:"Der Rhein mündet in den Niederlanden in die Nordsee."},
      {f:"In welches Meer fließt die Donau?", r:"Ins Schwarze Meer", x:["In die Nordsee","In die Ostsee"], tipp:"Die Donau fließt nach Osten – durch zehn Länder bis ins Schwarze Meer."},
      {f:"Welcher Fluss bildet einen Teil der Grenze zu Polen?", r:"Die Oder", x:["Die Elbe","Der Main"], tipp:"Oder und Neiße trennen Deutschland und Polen.", merkbild:karte("o","Oder")},
      {f:"Welcher Fluss fließt durch München?", r:"Die Isar", x:["Die Spree","Der Neckar"], tipp:"Die Isar kommt aus den Alpen und fließt durch München.", merkbild:karte("so","München")},
      {kontext:"Stell dir vor, du reist von Kiel bis zur Zugspitze.", f:"Wie verändert sich die Landschaft?", r:"Im Norden flach, in der Mitte Mittelgebirge, im Süden die Alpen", x:["Im Norden die Alpen, im Süden flach","Überall gleich hoch"], tipp:"Deutschland steigt von Norden nach Süden an: Tiefland – Mittelgebirge – Alpen."},
    ],
  },
};

/* ✍️ HAUPTSTÄDTE SCHREIBEN – wie auf den Arbeitsblättern „Bundesländer
   und ihre Hauptstädte (1) und (2)“: Bundesland steht da, das Kind
   schreibt die Hauptstadt. `tag` = Blatt (für die Auswahl), `regel` =
   Schreib-Hilfe für die typischen Stolperstellen. */
export const HAUPTSTADT_BLAETTER = ["Blatt 1", "Blatt 2"];
export const HAUPTSTAEDTE = [
  { land: "Baden-Württemberg", wort: "Stuttgart", tag: "Blatt 1", regel: "Stutt-gart: in der Mitte zwei t (Stutt), am Ende noch ein t." },
  { land: "Bayern", wort: "München", tag: "Blatt 1", regel: "Mün-chen: mit ü und ch." },
  { land: "Berlin", wort: "Berlin", tag: "Blatt 1", regel: "Berlin ist Stadt und Bundesland zugleich – beide heißen gleich." },
  { land: "Brandenburg", wort: "Potsdam", tag: "Blatt 1", regel: "Pots-dam: ein s, am Ende m – direkt neben Berlin." },
  { land: "Bremen", wort: "Bremen", tag: "Blatt 1", regel: "Stadtstaat: Bundesland und Hauptstadt heißen gleich." },
  { land: "Hamburg", wort: "Hamburg", tag: "Blatt 1", regel: "Stadtstaat: Bundesland und Hauptstadt heißen gleich. Am Ende burg mit g." },
  { land: "Hessen", wort: "Wiesbaden", tag: "Blatt 1", regel: "Wies-ba-den: ie, dann nur EIN s (kein ß!). Und „baden“ wie im See baden – ohne r." },
  { land: "Mecklenburg-Vorpommern", wort: "Schwerin", tag: "Blatt 1", regel: "Schwe-rin – mit Sch am Anfang." },
  { land: "Niedersachsen", wort: "Hannover", tag: "Blatt 2", regel: "Han-no-ver: zwei n, am Ende ver mit v." },
  { land: "Nordrhein-Westfalen", wort: "Düsseldorf", tag: "Blatt 2", regel: "Düs-sel-dorf: kurzes ü → ss, am Ende Dorf mit f." },
  { land: "Rheinland-Pfalz", wort: "Mainz", tag: "Blatt 2", regel: "Mainz: ai wie in Mai, am Ende z." },
  { land: "Saarland", wort: "Saarbrücken", tag: "Blatt 2", regel: "Saar (der Fluss, zwei a, mit r) + Brücken (ck) – die Brücken über die Saar." },
  { land: "Sachsen", wort: "Dresden", tag: "Blatt 2", regel: "Dres-den: in der Mitte s und d – kein t! Sprich deutlich: Dres-DEN." },
  { land: "Sachsen-Anhalt", wort: "Magdeburg", tag: "Blatt 2", regel: "Mag-de-burg: in der Mitte g und d (Mag-de), am Ende burg mit g." },
  { land: "Schleswig-Holstein", wort: "Kiel", tag: "Blatt 2", regel: "Kiel: langes i → ie." },
  { land: "Thüringen", wort: "Erfurt", tag: "Blatt 2", regel: "Er-furt: am Ende t." },
];

export const DL_BEREICHE = [
  { key: "sdprobetest", emoji: "📋", name: "Probetest Deutschland", typ: "modul" },
  { key: "sdwissen", emoji: "📄", name: "Wissenswertes: Deutschland" },
  { key: "sdlaender", emoji: "🏙️", name: "Bundesländer & Hauptstädte" },
  { key: "sdhauptschreiben", emoji: "✍️", name: "Hauptstädte schreiben", typ: "modul" },
  { key: "sdnachbarn", emoji: "🧭", name: "Nachbarländer, Meere & Steckbrief" },
  { key: "sdnatur", emoji: "⛰️", name: "Seen, Flüsse & Gebirge" },
];
