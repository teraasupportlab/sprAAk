# Twidde hAAnds v6.3 — Van schroot tot verkoop
Een originele beroepssimulatie voor Medewerker ICT, mbo 2, ROC Ter AA / Ter AA SupportLab.

## Installatie
- Pak de v6.3-update-ZIP uit in de root van de bestaande GitHub Pages-repository Twidde-hAAnds. Overschrijf de betreffende bestanden en behoud de bestaande assets en data.js uit v6. De v6.3-update is geen zelfstandige complete installatie.
- De startpagina is index.html. De nieuwe versie gebruikt data.js, app.js, game.css en gedeeld/stemmen.js. Oude topdesk.js, topdesk.css en assets/kantoor-pc.svg worden niet meer gebruikt en kunnen blijven staan of worden verwijderd.
- Er is geen serverbackend nodig. De TOPdesk-module is een zelfstandige oefenomgeving, niet de echte TOPdesk. Bestaande ICTMCC- en sprAAk-repositories worden niet gewijzigd.
- De oude v5-voortgang blijft in de browser staan. v6 begint bewust met een nieuwe, aparte bedrijfsadministratie (20 werkbonnen). Notities, voortgang, voorraad, saldo en transacties in v6 worden lokaal op dit apparaat en in deze browser opgeslagen. Gebruik PDF-export voor het portfolio.

## Nieuw in v6.3
- De schrootplaats begint met 16 kg ijzer, 4 kg koper, 6 kg aluminium en 3 kg printplaten (29 kg).
- Het magazijn begint met 33 geregistreerde onderdelen: 6 RAM-modules, 4 SSD's, 2 ATX-behuizingen, 2 Micro-ATX-behuizingen, 3 voedingen, 3 moederborden met CPU, 8 netwerkkabels en 5 HDMI-kabels. Dit is 34,3 fictieve kg. De beginsituatie is een bestaand bedrijf; openingsboekwaarde 434,50 AA, aanwezig vóór het spel. De liquide middelen blijven 1.000 AA; dit is geen nieuwe inkoop.
- Magazijn, materiaalbakken, Handel, marktmonitor en bedrijfsrapport gebruiken één voorraadregistratie. De aantallen in beeld worden bijgewerkt bij iedere voorraadmutatie. De sfeerfoto's zelf blijven statisch.
- Bij oude v6-saves wordt openingsvoorraad exact één keer toegevoegd met behoud van saldo, transacties, notities en werkbonnen. De totale opslaglimiet is 220 fictieve kg (vroeger 150), zodat zelfs een oude volle voorraad niet wordt overschreven.
- De eerste aanschaf van een passende ATX-kast wordt voor PC-001 gereserveerd. De reeds aanwezige vrije ATX-kasten zijn handelsvoorraad en gelden niet als de vereiste inkoophandeling. Eerder aangekochte kostprijs blijft bij migratie behouden. Gereserveerde originele PC-001-onderdelen en de gekochte kast zijn niet vrij verkoopbaar.
- De docenttest biedt ook een knop 'Bekijk Killroy opnieuw' zonder de spelvoortgang te wissen. De live v6.2-versie liet de nieuwe open kast correct zien; de animatieregels bevatten alleen verticale beweging van het hoofd, en horizontale beweging van de pupillen, eenmaal per start. De volledige animatie is nog niet visueel frame voor frame gecontroleerd.

## Nieuw in v6.2
- De oude PC-001 krijgt een aparte foto met geopend zijpaneel, gebaseerd op exact dezelfde werkbank en dezelfde beige gedeukte kast. Het zijpaneel met herkenbare deuk blijft naast de kast zichtbaar.
- Tijdens werkbon 2 verschijnt het open beeld zodra de juiste handeling is gekozen. De aanklikbare RAM-module, SSD, voeding en het moederbord liggen op de juiste plek in dat beeld. De nieuwe kast vanaf werkbon 6 gebruikt de bestaande andere scène.
- Killroy: handjes eerst, daarna het hoofd, beide pupillen kijken links en rechts terwijl het hoofd niet spiegelt of draait; dan gaat eerst het hoofd weer weg en ten slotte de handjes. De animatie speelt eenmaal.
- Update voor de bestaande repository schrootplAAts; behoud alle v6.1-bestanden die niet in deze ZIP staan. Bestaande leerling- en docentvoortgang blijft behouden.

## Nieuw in v6.1
- Vaste interactieve plattegrond links: buiten zijn de poort en schrootplaats; binnen zijn magazijn, werkplaats, kantoor en verkoop met een verbindende gang. De plattegrond is schematisch; geen schaaltekening van een werkelijk gebouw.
- TOPdesk: opnieuw ingedeeld als lichte oefenomgeving met werkbon en status links, drie invulvelden rechts en vaste acties onderaan. Alles blijft binnen 1000 × 500, zonder pagina-scroll; lange tekst kan binnen de velden worden bekeken.
- Alle twintig werkbonnen, handelsfuncties en bestaande v6-voortgang blijven behouden.
- Via Stemmen onderaan kan de docent de verbinding met sprAAk, de gereedheid van beide Piper-profielen en de voorbereide teksten bekijken, beide stemmen testen en opnieuw laden.
- De preload maakt de vaste teksten en teksten van de huidige en volgende werkbon vooraf aan. Met één seriële centrale Piper-client en ontdubbelde audiobuffer worden dubbele verzoeken vermeden. Een eerste koude modellading kan langer duren.
- Profielen worden alleen gebruikt als ze centraal zijn goedgekeurd. De schermnaam hAArie koppelt aan het profiel hAArrie, en schrAAp aan schrAAp. Op 2 januari 2027 was schrAAp in de centrale studio nog niet goedgekeurd. Luister het profiel af, keur het goed en publiceer het geëxporteerde profiles.json in de sprAAk-repository. Daarna kan de verbinding in de game opnieuw worden getest.
- Lokale tests: alle twintig werkbonnen, docentmodus, gelijktijdige spoedmelding, budget/voorraad en gesimuleerde centrale spraakclient. De live centrale stemvoorbeelden zijn getest; de gamepagina met het eerder opgegeven adres gaf 404, dus de visuele browsercontrole en de koppeling met de live game moeten nog na publicatie plaatsvinden.

## Bediening
- 1000 × 500-pixel speelvlak, responsief geschaald. Geen pagina-scroll.
- Klik op een locatie op de vaste plattegrond links. Klik daarna op afgebeelde voorwerpen of de bijbehorende knop onder de foto. In de werkplaats kies je welk apparaat je bekijkt. De eerste twee opdrachten tonen een highlight; daarna verdwijnen de highlights en wordt de uitleg steeds korter.
- Klik op het fysieke notitieblok op de werkbank of in het kantoor. Maak zelf aantekeningen.
- Klik in het kantoor op het beeldscherm van de computer. TOPdesk, Marktprijzen, Handel en Bedrijfsadministratie verschijnen als vier programma's.
- Selecteer werkbonnen bovenaan. Bewaar eigen bevindingen, werkzaamheden en oplossing in TOPdesk. Afmelden is alleen mogelijk nadat alle handelingen van de werkbon zijn uitgevoerd en eigen notities en de drie TOPdesk-velden zijn ingevuld. Er is geen automatische inhoudelijke beoordeling van vrije tekst.
- Na afmelden: klik op Naar schrAAp, exporteer desgewenst de melding als PDF en pak de volgende werkbon. Afgehandelde meldingen zijn via de TOPdesk-keuzelijst opnieuw te bekijken.
- hAArie helpt op verzoek; hulpvragen en onjuiste keuzes worden geregistreerd. De laatste opdrachten zijn zelfstandig, maar bevatten nog steeds keuzevragen bij interactieve objecten.

## Opdrachten
1. Beschadigde schoolcomputer veilig ontvangen en onderzoeken.
2. PC-001 demonteren (RAM, SSD, voeding, moederbord).
3. Onderdelen afzonderlijk testen.
4. Magazijnvoorraad registreren.
5. Passende ATX-behuizing inkopen; Micro-ATX past niet bij het ATX-moederbord.
6. PC-001 opnieuw assembleren.
7. Schoon besturingssysteem installeren en bijwerken.
8. Eindtest en verkoopklaar maken.
9. Verkoopprijs vastleggen.
10. Telefonische bestelling aannemen.
11. PC-001 verkopen.
12. Nieuwe vrachtwagen ontvangen.
13. Partij sorteren, herbruikbare delen en oud metaal scheiden.
14. Papierstoring aan printer veilig verhelpen.
15. Onderhandelen over een leverancierpartij.
16. Computer volgens klantwens samenstellen en leveren.
17. Gesimuleerde veilige gegevensverwijdering.
18. Garantieclaim (beeldschermkabel) behandelen.
19. Zelfstandig partij verwerken, testen en minimaal 2 kg ijzer verkopen.
20. Urgente netwerkstoring naast werkbon 19. De telefoonmelding verschijnt na 25 seconden vanaf vrijgave van werkbon 19 of direct na de eerste afgeronde handeling van die werkbon. Wissel van werkbon via Werkbonnen of de oproep, bepaal zelf prioriteit en leg de keuze vast.

## Handel en administratie
- Startkapitaal: 1.000 TerAA-tjes (AA). Totale opslagcapaciteit: 220 fictieve kg; minstens 70 AA werkkapitaal blijft gereserveerd bij gewone inkopen.
- De marktprijzen zijn fictief. De prijzen volgen een vaste, veranderende reeks per handelsdag: geen echte koersen, geen echte transacties. De grafiek toont beschikbare recente spelprijzen.
- Iedere afgesloten werkbon begint een nieuwe handelsdag. Handmatig vooruitgaan kost 2 AA opslagkosten.
- Inkoopprijs is 112% van marktwaarde, verkoopprijs 91% (afgerond op centen). Prijsverschillen en voorraadkosten maken wachten of te duur inkopen risicovol.
- Voorraad kan niet negatief worden; de onderdelen van PC-001 blijven gereserveerd totdat hij is opgebouwd. Verkoop van PC-001 boekt de opbrengst en de gereserveerde kostprijs van de hergebruikte onderdelen plus de ingekochte kast. Vrije handelsvoorraad gebruikt gemiddelde kostprijzen.
- De administratie toont omzet, inkoop, gerealiseerd resultaat, geschatte verkoopwaarde voorraad, afgeronde werkbonnen, hergebruik, verkocht materiaal, hulpvragen en onjuiste keuzes. Resultaat is omzet min kostprijs verkochte voorraad en opslagkosten; niet hetzelfde als het kassaldo. Alle prijzen, gewichten, tests en bedrijfsgebeurtenissen zijn simulaties.
- Bedrijfsrapport en afzonderlijke TOPdesk-meldingen kunnen via het browser-afdrukvenster als PDF worden opgeslagen.

## Stemmen en geluid
- De centrale sprAAk-interface is overgenomen uit de bestaande SupportLab-spraakbridge. Gebruikt de goedgekeurde profielen **schrAAp** en **hAArrie** op https://teraasupportlab.github.io/sprAAk/.
- Intro en vooraf bekende teksten worden met RobotSpraak.vooraf aangeboden aan de centrale Piper-stem en gecachet. De Spraakbridge laadt alleen de centrale goedgekeurde profielen. Luister-knoppen blijven beschikbaar.
- Bij onbereikbare centrale spraak blijft het spel tekstueel bruikbaar. De centrale Piper-koppeling moet op GitHub Pages worden getest; er is geen live verbinding in de lokale test.
- Poortbel en telefoon zijn korte lokaal gesynthetiseerde geluidseffecten, zonder externe audio.

## Docenttest
Voeg na publicatie **?docent=1** toe aan de URL. Klik na de intro op **Docenttest** rechtsboven en kies een werkbon. De voorgaande onderdelen, voorraad en bedrijfsstatus worden voor die test voorbereid. Dit is aparte lokale testopslag; leerlingvoortgang wordt niet veranderd. De docentmodus is een praktische testfunctie, geen beveiligde omgeving.

## Controle
- JavaScript-syntax gecontroleerd.
- Logische test van alle 20 werkbonnen, inclusief verkeerde kast, voortijdig afmelden, voorraad- en budgetinvarianten, en het afronden van werkbon 20 vóór 19.
- Test opnieuw uitvoeren: vanuit de root `node tests/logic-test.cjs`. Het is een logische test met een minimale DOM-stub, geen visuele browser-test.
- Volledig visueel gedrag, hotspots op echte schermen, PDF-afdrukdialoog en live spraak moeten na publicatie nog in een browser worden gecontroleerd.
- Alle 20 docenttest-startpunten zijn apart logisch gecontroleerd met `node tests/teacher-test.cjs`.
