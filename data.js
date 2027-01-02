/* Twidde hAAnds — fictieve lesomgeving, alle bedragen zijn AA. */
const GOODS = {
 iron:['Oud ijzer','kg',.25,1,'metaal'], copper:['Koper','kg',7.4,1,'metaal'], aluminium:['Aluminium','kg',1.45,1,'metaal'], boards:['Printplaten','kg',5.2,1,'metaal'],
 ram:['DDR4 8 GB','stuk',17,.3,'onderdeel'], ssd:['SSD 512 GB','stuk',29,.3,'onderdeel'], atx:['ATX-behuizing','stuk',32,5,'onderdeel'], matx:['Micro-ATX-behuizing','stuk',23,4,'onderdeel'], psu:['Voeding 500 W','stuk',28,2,'onderdeel'], motherboard:['ATX-moederbord + CPU','stuk',62,2,'onderdeel'], cable:['Netwerkkabel','stuk',5,.1,'onderdeel'], hdmi:['HDMI-kabel','stuk',7,.1,'onderdeel']
};
const A=(id,loc,object,label,ok,wrong,feedback,fx)=>({id,loc,object,label,ok,wrong,feedback,fx});
const J=(title,brief,steps)=>({title,brief,steps});
const JOBS=[
J('Een beschadigde schoolcomputer','Een vrachtwagen brengt een beschadigde desktop. Onderzoek de pc zonder hem onder spanning te zetten.',[
 A('receive','gate','truck','Ontvang de chauffeur','Controleer de afleverbon',['Open de afgesloten container','Laat de vrachtwagen staan'],'Drie schoolcomputers ontvangen. De eerste kast is gedeukt.','receive'),
 A('isolate','work','cord','Maak de werkplek veilig','Controleer of de netstekker los is',['Druk op de aan-uitknop','Open de voeding'],'De pc is losgekoppeld. De voeding blijft gesloten.'),
 A('damage','work','case','Onderzoek de buitenkant','Controleer de deuk en luister naar los materiaal',['Sluit de stekker aan','Verkoop de pc direct'],'De kast is beschadigd; er ligt vermoedelijk iets los. Deze pc krijgt nummer PC-001.')]),
J('Demonteer PC-001','De kast is niet meer geschikt. Haal de herbruikbare onderdelen uit PC-001. Bewaar ze voor de nieuwe pc.',[
 A('safe','work','cord','Controleer spanningsloos werken','Stekker los, ESD-maatregelen en werkplek controleren',['Stekker aansluiten','Voeding openen'],'Veilige werkplek ingericht.'),
 A('open','work','case','Open de behuizing','Verwijder het zijpaneel',['Forceer het moederbord','Schud de kast leeg'],'Zijpaneel los; het losse schroefje is verwijderd.'),
 A('ramout','work','ram','Verwijder het RAM-geheugen','Open de DIMM-vergrendeling en pak de module aan de randen',['Trek zonder ontgrendelen','Raak de contacten aan'],'RAM-module apart gelabeld.'),
 A('ssdout','work','ssd','Verwijder de SSD','Maak de SSD volgens de bevestiging los',['Buig de SSD omhoog zonder schroef los te maken','Wis de SSD zonder toestemming'],'SSD apart gelabeld voor controle.'),
 A('psuout','work','psu','Verwijder de voeding','Koppel de voedingsconnectors los en demonteer de gesloten voeding',['Maak de voeding zelf open','Trek aan de draden'],'Gesloten voeding apart gelabeld.'),
 A('disassemble','work','motherboard','Verwijder het moederbord','Maak de resterende connectors en bevestigingen los',['Trek aan de kabels','Gooi de complete pc bij oud ijzer'],'Moederbord, RAM, SSD en voeding zijn apart gelabeld. Kapotte kast gaat naar het metaalvak.','dismantle')]),
J('Test de onderdelen','Bepaal welke onderdelen van PC-001 herbruikbaar zijn.',[
 A('testram','work','ram','Test het geheugen','Gebruik een geschikte testopstelling en geheugentest',['Keur goed op uiterlijk alleen','Forceer RAM in een ander slot'],'DDR4-module slaagt voor de gesimuleerde geheugentest.'),
 A('testssd','work','ssd','Controleer de SSD','Controleer gezondheid en leesbaarheid zonder privébestanden te openen',['Open persoonlijke bestanden','Keur goed zonder controle'],'SSD voldoet aan de technische controle.'),
 A('testpsu','work','psu','Test de gesloten voeding','Gebruik een geschikte veilige testopstelling onder begeleiding',['Open de netvoeding','Overbrug willekeurige aansluitingen'],'Voeding slaagt voor de gesimuleerde controle.'),
 A('testparts','work','motherboard','Test het moederbord','Visuele controle en test met bekende goede onderdelen',['Alle onderdelen zonder test goedkeuren','Voeding openmaken'],'Alle vier de onderdelen slagen voor de gesimuleerde controle.','tested')]),
J('Registreer de voorraad','De geteste onderdelen moeten traceerbaar in het magazijn terechtkomen.',[
 A('register','warehouse','shelf','Registreer PC-001 onderdelen','Label de vier geteste onderdelen en leg ze op voorraad',['Meng ze met ongeteste onderdelen','Verkoop alles direct'],'De onderdelen zijn geregistreerd in de voorraad.','register')]),
J('Koop een geschikte behuizing','Het moederbord van PC-001 heeft ATX-formaat. Koop een passende behuizing. Vergelijk de marktprijzen.',[
 A('buycase','office','computer','Koop een ATX-behuizing','Open Handel en koop een ATX-behuizing',['Koop een Micro-ATX-behuizing zonder te controleren','Koop een extra moederbord'],'De ATX-behuizing is geschikt voor het ATX-moederbord.','case')]),
J('Bouw PC-001 opnieuw op','Stel de pc samen met de eerder geteste onderdelen en de passende behuizing.',[
 A('fit','work','case','Plaats het moederbord','Controleer afstandsbusjes en ATX-formaat',['Monteer zonder afstandsbusjes','Gebruik de gedeukte kast'],'Het ATX-moederbord past.'),
 A('ramfit','work','ram','Plaats het geheugen','Lijn de inkeping uit en sluit de vergrendeling',['Forceer de module','Gebruik een niet-passend geheugentype'],'RAM zit in het passende slot.'),
 A('ssdfit','work','ssd','Plaats de SSD','Monteer en bevestig de SSD volgens het type',['Laat de SSD los in de kast liggen','Forceer een connector'],'SSD is correct bevestigd.'),
 A('psufit','work','psu','Plaats de voeding','Monteer de gesloten voeding en controleer de luchtstroom',['Open de voeding','Blokkeer de ventilator'],'De voeding is correct gemonteerd.'),
 A('assemble','work','components','Sluit de onderdelen aan','Controleer alle passende connectors en sluit de kast',['Forceer een connector','Sluit de netspanning aan voor montage'],'PC-001 is opnieuw geassembleerd met de oorspronkelijke onderdelen.','assemble')]),
J('Installeer het systeem','Maak PC-001 klaar voor hergebruik met een geschikt, schoon besturingssysteem.',[
 A('os','work','monitor','Installeer het besturingssysteem','Gebruik een geautoriseerd installatiebeeld en kies de juiste schijf',['Gebruik een onbekende USB-stick','Kopieer persoonlijke bestanden van de vorige eigenaar'],'Schone gesimuleerde installatie voltooid.'),
 A('updates','work','monitor','Werk het systeem bij','Installeer updates en controleer drivers',['Schakel updates permanent uit','Sla de drivers over'],'Updates en drivers zijn in orde.')]),
J('Maak PC-001 verkoopklaar','Controleer de complete pc voordat hij naar de verkoopruimte gaat.',[
 A('boot','work','monitor','Voer de eindtest uit','Test start, beeld, opslag, RAM en netwerk',['Kijk alleen of het lampje brandt','Verkoop zonder test'],'Alle gesimuleerde eindtests slagen.'),
 A('ready','sales','stock','Maak de pc verkoopklaar','Reinig, label en plaats PC-001 op voorraad',['Plaats een ongeteste pc in de etalage','Verwijder het serienummer'],'PC-001 is verkoopklaar.','ready')]),
J('Bepaal de verkoopprijs','Bereken een verantwoorde prijs voor PC-001. De koper heeft maximaal 300 AA beschikbaar.',[
 A('price','sales','counter','Stel verkoopprijs in','Open de verkoopadministratie en bepaal een prijs',['Kies een willekeurige prijs zonder rekening te houden met kosten','Geef de pc gratis weg'],'Verkoopprijs is geregistreerd.','price')]),
J('Telefonische bestelling','Een klant heeft een computer nodig voor eenvoudig kantoorwerk en heeft maximaal 300 AA.',[
 A('phoneorder','office','phone','Neem de bestelling aan','Vraag naar gebruik, budget en afleverafspraak',['Beloof een willekeurig apparaat','Vraag om het wachtwoord van de klant'],'De klant wil een geteste kantoor-pc en gaat akkoord met een passende prijs.','order')]),
J('Verkoop PC-001','Lever de gereviseerde pc aan de klant en verwerk de opbrengst.',[
 A('sellpc','sales','counter','Verkoop PC-001','Controleer prijs, eindtest en bestelling; boek de verkoop',['Verkoop een ongetest apparaat','Boek dubbel af'],'PC-001 krijgt een tweede leven. De verkoop is geboekt.','sellpc')]),
J('Een nieuwe vrachtwagen arriveert','De toegangspoortbel gaat. Een leverancier brengt zes afgedankte computers.',[
 A('delivery','gate','truck','Ontvang de vrachtwagen','Controleer afleverbon en aantal; inspecteer op transportschade',['Teken zonder controle','Laat de vrachtwagen onbewaakt lossen'],'Zes computers ontvangen en de levering geregistreerd.','delivery')]),
J('Sorteer de binnenkomende partij','Scheid herbruikbare onderdelen en materialen. Houd de voorraad overzichtelijk.',[
 A('sort','yard','bins','Sorteer de partij','Scheid geteste herbruikbare delen, ijzer, koper, aluminium en printplaten',['Gooi alles in één container','Meng batterijen met oud ijzer'],'Materialen en geteste onderdelen zijn geregistreerd.','sort')]),
J('Printer met papierstoring','Een printer loopt vast. Los de storing veilig op en controleer of hij weer afdrukt.',[
 A('printeroff','work','printer','Controleer de printer','Schakel uit, trek stekker los en laat hete onderdelen afkoelen',['Trek papier weg terwijl de printer draait','Raak de hete fuser aan'],'De printer is veiliggesteld.'),
 A('jam','work','printer','Verwijder de papierstoring','Verwijder papier volgens de papierroute en controleer op resten',['Gebruik een scherp metalen voorwerp','Trek het papier hard los'],'Papierresten verwijderd.'),
 A('printtest','work','printer','Test de printer','Sluit kleppen, zet aan en voer testafdruk uit',['Verkoop zonder test','Print met geopende klep'],'De testafdruk is geslaagd.')]),
J('Onderhandel met een leverancier','De leverancier biedt een partij werkende onderdelen aan. Vergelijk met de markt en maak een zakelijke keuze.',[
 A('negotiate','office','phone','Onderhandel over de partij','Vraag naar staat, aantallen en prijs; bied 95 AA',['Betaal 250 AA zonder controle','Accepteer een onbekende partij zonder lijst'],'De leverancier accepteert 95 AA voor een geteste partij.','negotiate')]),
J('Bouw een computer op maat','Een klant wil een geteste kantoor-pc met 8 GB RAM, 512 GB SSD en netwerk. Budget 320 AA.',[
 A('spec','sales','counter','Leg klantwensen vast','Bevestig ATX, 8 GB DDR4, 512 GB SSD en budget',['Kies incompatibele onderdelen','Negeer het budget'],'De klantwensen zijn bevestigd.'),
 A('custom','work','components','Bouw de kantoor-pc','Gebruik geschikte geteste onderdelen en een ATX-behuizing',['Gebruik ongeteste onderdelen','Plaats DDR4 in een verkeerd slot'],'De maatwerk-pc is geassembleerd.','custom'),
 A('customtest','work','monitor','Test de maatwerk-pc','Controleer hardware, schoon systeem en netwerk',['Verkoop direct zonder test','Sla de netwerkcontrole over'],'De maatwerk-pc voldoet aan de klantwens.','customtest'),
 A('customsell','sales','counter','Lever de maatwerk-pc','Verwerk de afgesproken verkoop van 290 AA',['Verkoop voor 500 AA','Lever een ongeteste pc'],'De klant betaalt 290 AA.','customsell')]),
J('Veilig gegevens verwijderen','Oude opslagschijven kunnen persoonsgegevens bevatten. Verwerk ze volgens de afgesproken procedure.',[
 A('wipe','work','components','Verwerk de oude schijven','Controleer toestemming, voer gesimuleerde veilige verwijdering uit en registreer resultaat',['Bekijk bestanden van de vorige eigenaar','Verwijder alleen de snelkoppelingen'],'Gesimuleerde gegevensverwijdering geregistreerd. Er zijn geen echte schijven gewist.')]),
J('Garantieclaim behandelen','Een klant meldt dat een eerder gekochte pc geen beeld geeft.',[
 A('claim','office','phone','Neem de garantieclaim aan','Vraag naar symptomen, aankoop en afgesproken garantie',['Geef meteen de klant de schuld','Vraag het klantwachtwoord'],'Garantieclaim geaccepteerd.'),
 A('hdmi','work','monitor','Onderzoek de beeldverbinding','Controleer bronkeuze en test met een bekende goede HDMI-kabel',['Vervang meteen het moederbord','Open de monitorvoeding'],'De kabel is defect.'),
 A('replacehdmi','work','monitor','Herstel de beeldverbinding','Vervang de kabel en voer een beeldtest uit',['Verkoop een nieuwe pc zonder overleg','Sla de beeldtest over'],'Beeld hersteld; garantieafhandeling kost één HDMI-kabel.','hdmi')]),
J('Zelfstandig een partij verwerken','Verwerk vier binnengekomen computers. Maak zelf een planning, onderzoek de apparatuur en verhandel minstens 2 kg ijzer.',[
 A('batch','gate','truck','Ontvang de partij','Controleer afleverbon, aantallen en conditie',['Laat alles zonder registratie binnen','Gooi de hele partij weg'],'Vier afgedankte systemen zijn ontvangen.','batch'),
 A('batchsort','yard','bins','Scheid materiaal','Sorteer bruikbare onderdelen en metaal',['Meng alles','Verkoop persoonlijke harde schijven'],'De partij is gesorteerd.','batchsort'),
 A('batchtest','work','components','Test de bruikbare onderdelen','Controleer de gelabelde onderdelen in een veilige testopstelling',['Keur alles goed zonder test','Open een voeding'],'Bruikbare onderdelen zijn getest.'),
 A('tradeiron','office','computer','Verhandel oud ijzer','Verkoop minimaal 2 kg ijzer via Handel',['Verkoop geteste onderdelen zonder controle','Verkoop zonder de markt te bekijken'],'Minstens 2 kg oud ijzer is verkocht.','tradeiron')]),
J('Urgente klantmelding','Een klant belt: de netwerkverbinding ligt eruit en hij moet vandaag werken. Behandel deze melding naast werkbon 19. Noteer je prioriteitskeuze.',[
 A('urgentcall','office','phone','Neem de urgente melding op','Vraag naar impact, locatie en bereikbaarheid',['Wacht tot alle andere klussen klaar zijn','Beloof herstel zonder diagnose'],'De klant kan niet werken; hoge prioriteit geregistreerd.'),
 A('network','work','network','Onderzoek de netwerkverbinding','Controleer kabel, linklampje en test een goede kabel',['Vervang direct de pc','Verander willekeurige netwerkinstellingen'],'Defecte netwerkkabel vastgesteld.'),
 A('netfix','work','network','Herstel de verbinding','Vervang de kabel en voer een verbindingstest uit',['Sluit niet-geteste kabel aan','Sla de eindcontrole over'],'Link en gesimuleerde verbindingstest zijn in orde.','cable')])
];
const ROOM_NAMES={gate:'Poort',work:'Werkplaats',warehouse:'Magazijn',office:'Kantoor',sales:'Verkoop',yard:'Schrootplaats'};
const INTRO=[
 ['Welkom bij Twidde hAAnds!','Hè hè, doar bende dan! Ik ben schrAAp, de bedrijfsleider. Hier geven we oude computers een twidde kans.'],
 ['Een bedrijf runnen','Ge begint met duizend TerAA-tjes én de voorraad die al in het bedrijf ligt. Onderzoek spullen, test onderdelen, koop verstandig in en verkoop alleen wat goed werkt.'],
 ['Ge staot er nie alleen voor','Vroag ut hAArie as ge vastloopt. Ik help oe in het begin; later regelen jullie het zelf.'],
 ['De poortbel gaat!','D’r staat un vrachtwagen voor de poort. Loop mar mee, dan beginnen we aan de eerste werkbon.']
];
