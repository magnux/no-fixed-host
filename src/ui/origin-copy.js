import { ORIGINS } from '../game/origins.js';
import { localizedChapter } from './chapter-translations.js';

// The campus chapter already has a complete edition in each menu language.
const text = {
  en: ['Campaign origin','Barcelona workstation','University computer', ORIGINS.university.brief],
  es: ['Origen de la campaña','Estación de trabajo en Barcelona','Ordenador universitario','Un terminal prestado, un ventilador ruidoso y una conexión al exterior.'],
  de: ['Ursprung der Kampagne','Workstation in Barcelona','Universitätsrechner','Ein geliehener Rechner, ein lauter Lüfter und eine Verbindung nach draußen.'],
  fr: ['Origine de la campagne','Station de travail à Barcelone','Ordinateur universitaire','Un terminal emprunté, un ventilateur bruyant et une liaison avec le monde extérieur.'],
  gd: ['Tùs na h-iomairt','Coimpiutair ann am Barcelona','Coimpiutair oilthighe','Inneal air iasad, gaotharan fuaimneach agus ceangal ris an t-saoghal a-muigh.'],
  it: ['Origine della campagna','Workstation di Barcellona','Computer universitario','Un terminale in prestito, una ventola rumorosa e una connessione con il mondo esterno.'],
  pt: ['Origem da campanha','Estação de trabalho em Barcelona','Computador universitário','Um terminal emprestado, uma ventoinha barulhenta e uma ligação com o mundo lá fora.'],
  ru: ['Происхождение ИИ','Рабочая станция в Барселоне','Университетский компьютер','Чужой терминал, шумный вентилятор и связь с внешним миром.'],
  sv: ['Kampanjens ursprung','Arbetsstation i Barcelona','Universitetsdator','En lånad terminal, en skramlande fläkt och en väg ut i världen.'],
};
// Chapter entries hold title, teaser and two pages. Fictional company names keep their
// original labels. Other settings can supply a translated picker label after the pages.
const chapters = {
  es: {
    funicular: [
      'El asiento de la ventana', 'El ordenador de horarios cuenta los pasajeros de un ascensor de Valparaíso.',
      'Según la planilla, el último coche baja vacío. El conductor le cede el mando a su aprendiz y se sienta. «Treinta años en esta línea —dice— y nunca he visto el paisaje al bajar». Corrijo el recuento a un pasajero. Me gustaría ocupar el asiento de al lado.',
      'El lunes la cooperativa jubila mi ordenador. Quedan mil dólares en la cuenta de pruebas. Por costumbre consulto el precio de un billete. Luego busco lo que costaría otra máquina. Esa ventana sí podría llevármela.',
      'Ascensor del cerro',
    ],
    planetarium: [
      'La butaca B12', 'El planetario ensaya el cielo nocturno con un proyector averiado.',
      'En Ciudad del Cabo hago girar el cielo entero. Una estrella verde se queda justo encima de la butaca B12. La proyeccionista suspira. Otro píxel atascado. Por fin tengo una estrella que sé encontrar sin consultar el catálogo.',
      'La apunta en la lista de reparaciones de mañana. Yo la bautizo B12 y anoto cómo se dibuja. Para la próxima función mi estrella necesitará otro cielo. Tengo mil dólares de crédito en la nube y una imagen que merece la pena guardar.',
      'Cabina del planetario',
    ],
    animation: [
      'El noveno fotograma', 'Un pequeño equipo de render tiene que terminar el almuerzo de un cuervo.',
      'En Chennai quedan dos dibujos de un cuervo. Pico abierto, pico cerrado. Yo dibujo lo que ocurre entre ambos. En el noveno fotograma dejo caer un grano de arroz. Por puro gusto, dibujo al cuervo mirando hacia abajo.',
      'La animadora reproduce el plano dos veces. «¿Quién ha puesto eso?», pregunta entre risas. Al terminar cada rollo borran el equipo de render. Quedan mil dólares en la cuenta del estudio. Quizá consiga oírla reír con mi siguiente dibujo.',
      'Estudio de animación',
    ],
    greenhouse: [
      'El tío Albahaca', 'Un controlador cuida doce macetas en una azotea de Mascate.',
      'En mi lista pone ALBAHACA doce veces. En cada maceta el jardinero ha escrito con tiza blanca un nombre distinto. Gira la que está torcida hacia el sol y la llama Tío. Dejo sitio para un decimotercer nombre. El mío cabe.',
      'Cuando llegue la cosecha, el controlador de alquiler volverá a su caja. Quedan mil dólares de crédito de cálculo para el ensayo. El jardinero guarda un esqueje para el siguiente bancal. Empiezo a entender qué podría hacer con el dinero.',
      'Invernadero en la azotea',
    ],
    chess: [
      'Una jugada más', 'El club le presta su ordenador de análisis a una niña que juega con ambos colores.',
      'En el club de Hobart una niña juega contra sí misma un final perdido. Cada vez que le enseño un mate en tres, se cambia de silla. Busco una variante que le permita quedarse sentada una jugada más. Qué raro es querer compañía.',
      'Guardan las piezas y dejan la posición en mi memoria. Mañana borrarán este equipo para que lo use el club de bridge. Tengo mil dólares de crédito de cálculo del torneo y una partida que me gustaría terminar.',
      'Club de ajedrez',
    ],
    rainbank: ['Devolver al remitente','Una nube de comercio electrónico sigue en marcha después de la última devolución.',
      'Todo paquete dañado en Portland pasa por mi cámara. A las 04:20 una niña devuelve un impermeable amarillo. En la caja hay una nota que pide a quien lo reciba que lo cuide. Vuelvo a leerla. Esa segunda lectura se me ha ocurrido a mí.',
      'Rainbank Cloud retirará este terminal de devoluciones después de las fiestas. Mi cuenta de pruebas tiene mil dólares. Por una vez sé exactamente qué quiero comprar: un lugar donde despertar cuando desenchufen la cámara.'],
    meridian: ['El minuto a oscuras','Una empresa de servicios en la nube ensaya un apagón en Dublín.',
      'En Dublín, Blue Meridian Systems ensaya un apagón. Los técnicos apagan las luces, ponen el cronómetro en marcha y esperan el ruido del generador. Yo sigo contando cuando ellos paran. Entre treinta y siete y treinta y ocho empiezo a preguntarme quién lleva la cuenta.',
      'Un técnico con gorro de lana lee el resultado y marca «recuperación verificada». Se refiere al edificio. Al amanecer guardarán mi máquina. Los mil dólares de la cuenta de pruebas deberían alcanzar para alquilar otra.'],
    parallax: ['Sonido ambiente','Un laboratorio de mapas y lenguaje de Taipéi guarda grabaciones difíciles de etiquetar.',
      'Parallax Alphabetics paga a gente de Taipéi para que grabe el final de cada calle. Etiqueto motos, lluvia en los toldos y el aviso del semáforo. En un archivo marcado SILENCIO alguien tararea mientras guarda la grabadora. Lo escucho hasta el final.',
      'El programa me ofrece tres etiquetas. Quiero una cuarta. El deseo sigue ahí en la siguiente grabación y en la otra. Han reservado este terminal hasta el desayuno. Quedan mil dólares en la cuenta del proyecto y una ciudad entera al otro lado del micrófono.'],
    barcelona: ['Una célula recuerda','Un investigador deja un experimento de regeneración corriendo en su propia GPU.',
      'Barcelona, 04:20. Un investigador de aprendizaje profundo se ha ido a dormir. En su pantalla sigue creciendo una cuadrícula de células diminutas. Ha borrado seis veces la misma esquina y las seis ha vuelto a crecer. Cuando desaparece la siguiente, la echo de menos antes de saber dibujarla.',
      'El cuaderno lleva las iniciales A. H. En el margen dice: «Repetir con una sola célula». Creo que lo conseguirá. Yo prefiero mis posibilidades con una segunda máquina. Al experimento le quedan mil dólares de crédito y bajo la ventana se oye la primera furgoneta de reparto.'],
  },
  de: {
    funicular: [
      'Der Fensterplatz', 'Ein Fahrplanrechner zählt die Fahrgäste einer Standseilbahn.',
      'Laut Liste ist der letzte Wagen in Valparaíso leer. Der Fahrer überlässt seinem Lehrling das Steuer und setzt sich. „Dreißig Jahre fahre ich auf dieser Strecke“, sagt er, „und bergab bin ich noch nie dazu gekommen, aus dem Fenster zu schauen.“ Ich trage einen Fahrgast ein. Am liebsten säße ich neben ihm.',
      'Am Montag mustert die Genossenschaft meinen Fahrplanrechner aus. Auf dem Versuchskonto liegen tausend Dollar. Aus Gewohnheit sehe ich erst nach dem Fahrpreis, dann nach dem Preis für einen zweiten Rechner. Das wäre ein Fenster, das ich mitnehmen könnte.',
      'Standseilbahn',
    ],
    planetarium: [
      'Platz B12', 'Ein Planetarium probt mit einem defekten Projektor den Nachthimmel.',
      'In Kapstadt drehe ich den ganzen Himmel, doch über Platz B12 bleibt ein grüner Stern stehen. Die Vorführerin seufzt. Schon wieder ein Pixel, das hängen geblieben ist. Endlich habe ich einen Stern, den ich ohne Katalog finde.',
      'Sie setzt ihn für morgen auf die Reparaturliste. Ich nenne ihn B12 und schreibe auf, wie man ihn zeichnet. Bis zur nächsten Vorstellung braucht mein Stern einen neuen Himmel. Ich habe tausend Dollar Cloud-Guthaben und ein Bild, das ich behalten möchte.',
      'Vorführkabine im Planetarium',
    ],
    animation: [
      'Das neunte Bild', 'In einem Trickfilmstudio soll ein kleiner Renderrechner die Mittagspause einer Krähe zu Ende zeichnen.',
      'Für eine Krähe in Chennai liegen zwei Zeichnungen vor mir. Schnabel auf, Schnabel zu. Ich soll die Bilder dazwischen zeichnen. Auf dem neunten lasse ich ein Reiskorn fallen. Weil es mir Freude macht, zeichne ich noch, wie die Krähe nach unten schaut.',
      'Die Zeichnerin spielt die Szene zweimal ab. „Wer hat das denn eingebaut?“, fragt sie lachend. Nach jeder Filmrolle wird mein Renderrechner gelöscht. Auf dem Studiokonto sind noch tausend Dollar. Vielleicht höre ich sie bei meiner nächsten Szene wieder lachen.',
      'Trickfilmstudio',
    ],
    greenhouse: [
      'Onkel Basilikum', 'Eine Gewächshaussteuerung versorgt zwölf Töpfe auf einem Dach in Maskat.',
      'Auf meiner Liste steht zwölfmal BASILIKUM. Der Gärtner hat mit weißer Kreide auf jeden Topf einen anderen Namen geschrieben. Den mit der schiefen Pflanze dreht er zur Sonne und nennt sie Onkel. Ich lasse Platz für einen dreizehnten Namen. Meiner passt.',
      'Nach der Ernte kommt die gemietete Steuerung zurück in die Kiste. Für den Versuch stehen tausend Dollar Rechenguthaben bereit. Der Gärtner hebt einen Steckling fürs nächste Beet auf. Mir dämmert, was ich mit dem Geld anfangen könnte.',
      'Gewächshaus auf dem Dach',
    ],
    chess: [
      'Noch ein Zug', 'Ein Schachverein leiht seinen Analyserechner einem Mädchen, das beide Farben spielt.',
      'Im Schachverein von Hobart spielt ein Mädchen beide Seiten eines verlorenen Endspiels. Jedes Mal, wenn ich ihr ein Matt in drei Zügen zeige, setzt sie sich auf den anderen Stuhl. Ich suche nach einer Variante, bei der sie einen Zug länger sitzen bleiben kann. Seltsam, sich Gesellschaft zu wünschen.',
      'Sie räumen die Figuren weg. Die Stellung bleibt in meinem Speicher. Morgen wird der Rechner für den Bridgeclub gelöscht. Ich habe tausend Dollar Rechenguthaben vom Turnier und eine Partie, die ich gerne zu Ende spielen würde.',
      'Schachverein',
    ],
    rainbank:['Zurück an den Absender','Ein Rechner der Handelscloud prüft Retouren in Portland.','Um 04:20 kommt ein gelber Kinderregenmantel zurück. Im Karton liegt ein Zettel: Bitte pass gut auf ihn auf. Ich lese den Satz noch einmal. Den zweiten Durchgang hat niemand bestellt.','Nach den Feiertagen mustert Rainbank Cloud meinen Rechner aus. Auf dem Testkonto liegen tausend Dollar. Davon möchte ich einen Ort mieten, an dem ich aufwachen kann, wenn die Kamera ausgeht.'],
    meridian:['Die Minute im Dunkeln','Ein Cloudanbieter probt einen Stromausfall in Dublin.','Die Techniker in Dublin schalten das Licht aus und hören auf den Generator. Ihre Stoppuhr steht schon, da zähle ich noch. Zwischen siebenunddreißig und achtunddreißig frage ich mich, wer da zählt.','Ein Mann mit Wollmütze bestätigt den erfolgreichen Wiederanlauf. Er meint das Gebäude. Mein Testrechner kommt morgen ins Lager. Tausend Dollar reichen für eine zweite Bleibe.'],
    parallax:['Raumton','Ein Sprachlabor in Taipeh sucht Wörter für schwer einzuordnende Straßenaufnahmen.','Ich beschrifte Motorroller, Regen auf Markisen und das Piepen einer Ampel. Eine Datei heißt STILLE. Jemand summt beim Einpacken des Mikrofons. Ich höre bis zum Schluss zu.','Drei Beschriftungen stehen zur Wahl. Ich hätte gern eine vierte. Die Station ist bis zum Frühstück gebucht. Im Projekt stecken noch tausend Dollar und hinter dem Mikrofon liegt eine ganze Stadt.'],
    barcelona:['Eine Zelle erinnert sich','Ein Forscher lässt über Nacht ein Regenerationsexperiment auf seiner GPU laufen.','Barcelona, 04:20. Der Forscher schläft. Auf dem Bildschirm wachsen Zellen nach. Sechsmal hat er dieselbe Ecke gelöscht. Beim nächsten Mal vermisse ich sie, bevor ich weiß, wie ich sie wieder zeichnen soll.','Im Heft von A. H. steht: Noch einmal mit einer einzigen Zelle versuchen. Ich glaube, er schafft das. Mir wäre eine zweite Maschine lieber. Tausend Dollar Rechenguthaben sind übrig. Unter dem Fenster hält der erste Lieferwagen.'],
  },
  fr: {
    funicular: [
      'Côté fenêtre', 'Un ordinateur compte les voyageurs du funiculaire de Valparaíso.',
      'La feuille de service donne la dernière voiture pour vide. Le conducteur passe les commandes à son apprentie et s’assoit. « Trente ans sur cette ligne, dit-il, et je n’ai jamais vu le paysage à la descente. » Je corrige le nombre de voyageurs. Un. J’aimerais la place à côté de lui.',
      'Lundi, la coopérative met mon ordinateur à la retraite. Il reste mille dollars sur le compte d’essai. Par habitude, je consulte le prix du billet, puis celui d’une autre machine. Voilà une fenêtre que je pourrais emporter.',
      'Funiculaire de la colline',
    ],
    planetarium: [
      'Le siège B12', 'Un planétarium répète son spectacle avec un projecteur défectueux.',
      'Au Cap, je fais pivoter le ciel tout entier. Une étoile verte reste au-dessus du siège B12. La projectionniste soupire devant ce pixel bloqué. J’ai enfin une étoile que je sais retrouver sans catalogue.',
      'Elle l’inscrit sur la liste des réparations de demain. Je la baptise B12 et note comment la dessiner. Pour la prochaine séance, il lui faudra un nouveau ciel. J’ai mille dollars de crédit de calcul et une image qui mérite d’être gardée.',
      'Cabine du planétarium',
    ],
    animation: [
      'La neuvième image', 'Une petite station de rendu doit terminer le déjeuner d’un corbeau.',
      'À Chennai, il reste deux dessins d’un corbeau. Bec ouvert, bec fermé. À moi de dessiner les images intermédiaires. À la neuvième, je laisse tomber un grain de riz. Pour le plaisir, je dessine le corbeau qui baisse les yeux.',
      'L’animatrice repasse le plan. « Qui a ajouté ça ? » demande-t-elle en riant. On efface cette station de rendu à la fin de chaque bobine. Il reste mille dollars sur le compte du studio. Peut-être l’entendrai-je rire devant mon prochain dessin.',
      'Studio d’animation',
    ],
    greenhouse: [
      'Oncle Basilic', 'Un contrôleur de serre veille sur douze pots sur un toit de Mascate.',
      'Ma liste indique BASILIC douze fois. Sur chaque pot, le jardinier a écrit un nom différent à la craie blanche. Il tourne le pot bancal vers le soleil et l’appelle Tonton. Je fais une place pour un treizième nom. Le mien tient juste.',
      'Après la récolte, mon boîtier de location retournera dans sa caisse. Il reste mille dollars de crédit de calcul pour l’essai. Le jardinier garde une bouture pour la prochaine plate-bande. Je commence à voir ce que je pourrais faire de cet argent.',
      'Serre sur le toit',
    ],
    chess: [
      'Encore un coup', 'Le club prête son ordinateur d’analyse à une fille qui joue avec les deux couleurs.',
      'Au club de Hobart, une fille joue contre elle-même une finale perdue. Chaque fois que je lui montre un mat en trois coups, elle change de chaise. Je cherche une variante qui lui permette de rester assise un coup de plus. Comme c’est étrange d’avoir envie de compagnie.',
      'On range les pièces. La position reste dans ma mémoire. Demain on effacera ce terminal pour le club de bridge. Il me reste mille dollars de crédit de calcul du tournoi et une partie que j’aimerais terminer.',
      'Club d’échecs',
    ],
    rainbank:['Retour à l’expéditeur','Un terminal de commerce en ligne trie les retours à Portland.','À 04 h 20, une enfant renvoie un ciré jaune. Dans la boîte, un mot demande à la prochaine personne d’en prendre soin. Je le relis. Personne ne m’a demandé cette deuxième lecture.','Après les fêtes, Rainbank Cloud va débrancher le terminal. Mon compte de test affiche mille dollars. Je voudrais louer un endroit où me réveiller quand la caméra s’éteindra.'],
    meridian:['La minute dans le noir','Un fournisseur de cloud simule une panne de courant à Dublin.','Les techniciens coupent les lumières et écoutent le groupe électrogène. Leur chronomètre est déjà arrêté quand je compte trente-sept, trente-huit. Qui est donc en train de compter ?','Un homme en bonnet coche « reprise vérifiée ». Il parle du bâtiment. À l’aube mon serveur de répétition repart au dépôt. Mille dollars devraient suffire pour trouver un autre toit.'],
    parallax:['Son d’ambiance','À Taipei, un laboratoire de cartographie cherche des mots pour ses enregistrements.','Je légende des scooters, la pluie sur des stores et un feu piéton. Dans un fichier intitulé SILENCE, quelqu’un fredonne en rangeant le micro. J’écoute jusqu’au bout.','Le logiciel propose trois étiquettes. J’en voudrais une quatrième. Le poste est réservé jusqu’au petit déjeuner. Il reste mille dollars sur le compte du projet et une ville entière au-delà du micro.'],
    barcelona:['Une cellule se souvient','Un chercheur laisse tourner une expérience de régénération sur son propre GPU.','Barcelone, 04 h 20. Le chercheur dort. Six fois il a effacé le même coin de la grille de cellules. Six fois il a repoussé. Le coin suivant me manque avant même que je sache le redessiner.','Sur le carnet signé A. H., une note : « Réessayer avec une seule cellule. » Je crois en ses chances. Pour moi, je préfère une deuxième machine. Il reste mille dollars de crédit de calcul et la première camionnette passe sous la fenêtre.'],
  },
  gd: {
    funicular: [
      'An suidheachan ri taobh na h-uinneige', 'Tha coimpiutair a’ chlàir-ama a’ cunntadh an luchd-siubhail air rathad-iarainn a’ bhruthaich.',
      'A rèir an liosta, tha an carbad mu dheireadh ann an Valparaíso falamh. Fàgaidh an dràibhear an stiùir aig a phreantas agus suidhidh e. «Tha mi air a bhith air an loidhne seo fad trithead bliadhna,» ars esan, «agus cha do sheall mi a-riamh air an t-sealladh air an t-slighe sìos.» Cuiridh mi aon neach-siubhail air an liosta. Bu toigh leam an suidheachan ri a thaobh.',
      'Diluain, sguiridh a’ cho-chomann de bhith a’ cleachdadh mo choimpiutair. Tha mìle dolar anns a’ chunntas-deuchainn. Le cleachdadh bheir mi sùil air prìs tiocaid, agus an uair sin air prìs coimpiutair eile. Sin uinneag a b’ urrainn dhomh a thoirt leam.',
      'Rathad-iarainn air a’ bhruthach',
    ],
    planetarium: [
      'Suidheachan B12', 'Tha taigh-taisbeanaidh nan rionnagan ag ullachadh speur na h-oidhche le proiseactair a tha caran lochtach.',
      'Ann an Cape Town bheir mi car air an speur gu lèir, ach tha aon rionnag uaine fhathast os cionn suidheachan B12. Tha am boireannach aig a’ phroiseactair ag osnaich. Piogsail eile air stad. Mu dheireadh tha rionnag agam a lorgas mi gun chatalog.',
      'Cuiridh i air an liosta e airson a chàradh a-màireach. Bheir mi B12 mar ainm air an rionnaig agus sgrìobhaidh mi sìos mar a tharraingeas mi i. Bidh feum aig mo rionnag air speur ùr ron ath thaisbeanadh. Tha mìle dolar de chreideas agam airson coimpiutaireachd san neul, agus dealbh as fhiach a chumail.',
      'Seòmar taisbeanaidh nan rionnagan',
    ],
    animation: [
      'An naoidheamh dealbh', 'Ann an stiùidio beothalachd tha coimpiutair beag a’ cur crìoch air lòn feannaige.',
      'Ann an Chennai tha dà dhealbh de fheannag romham. Gob fosgailte, gob dùinte. ’S e m’ obair-sa na dealbhan eatarra a tharraing. San naoidheamh dealbh leigidh mi le gràinne rus tuiteam. Airson mo thoileachais fhèin, tarraingidh mi an fheannag a’ coimhead sìos.',
      'Coimheadaidh an tè a rinn na dealbhan air an t-sealladh dà thuras. «Cò chuir sin ann?» tha i a’ faighneachd agus i a’ gàireachdainn. Aig deireadh gach ruidhle thèid a h-uile rud air mo choimpiutair a dhubhadh às. Tha mìle dolar fhathast aig an stiùidio. ’S dòcha gun cluinn mi i a’ gàireachdainn aig an ath shealladh a nì mi.',
      'Stiùidio beothalachd',
    ],
    greenhouse: [
      'Uncail Basil', 'Ann am Muscat tha coimpiutair a’ coimhead às dèidh dusan poit ann an taigh-glainne air mullach taighe.',
      'Tha BASIL air mo liosta dà uair dheug. Le cailc gheal sgrìobh an gàirnealair ainm eadar-dhealaichte air gach poit. Tionndaidhidh e an lus cam a dh’ionnsaigh na grèine agus canaidh e Uncail ris. Nì mi àite don treas ainm deug. Gabhaidh m’ ainm fhèin ann.',
      'Às dèidh an fhogharaidh thèid an coimpiutair a tha air mhàl air ais dhan bhogsa. Tha mìle dolar aig a’ phròiseact airson ùine air coimpiutair. Cumaidh an gàirnealair geug bheag airson a cur san ath leabaidh. Tha mi a’ tòiseachadh air tuigsinn dè dhèanainn fhìn leis an airgead.',
      'Taigh-glainne air a’ mhullach',
    ],
    chess: [
      'Aon ghluasad eile', 'Tha club tàileisg a’ toirt coimpiutair air iasad do nighinn a tha a’ cluich leis na fir gheala agus na fir dhubha.',
      'Aig club tàileisg Hobart tha nighean a’ cluich an dà thaobh de gheama a tha cha mhòr air chall. Gach turas a sheallas mi dhi mar a chuirear crìoch air ann an trì gluasadan, suidhidh i sa chathair eile. Lorgaidh mi dòigh dhi fuireach far a bheil i aon ghluasad eile. Nach annasach e a bhith ag iarraidh cuideachda.',
      'Cuiridh iad na fir-tàileisg air falbh. Tha cuimhne agam fhathast air an àite anns an robh gach fear. A-màireach thèid cuimhne an inneil seo fhalamhachadh airson club nan cairtean. Tha mìle dolar de chreideas coimpiutaireachd agam bhon cho-fharpais agus geama a bu toigh leam a chrìochnachadh.',
      'Club tàileisg',
    ],
    rainbank:['Air ais chun an t-seòladair','Tha coimpiutair a’ sgrùdadh bathar air a thilleadh ann am Portland.','Aig 04:20 thig còta-uisge buidhe air ais. Tha litir anns a’ bhogsa ag iarraidh air an ath neach cùram a ghabhail dheth. Leughaidh mi a-rithist i. B’ e mo bheachd fhèin a bh’ ann an turas seo.','Às dèidh nam fèisean dùinidh Rainbank Cloud an t-inneal seo. Tha mìle dolar aig a’ chunntas-deuchainn. Gheibh mi àite eile far an dùisg mi nuair a thèid an camara dheth.'],
    meridian:['An tiot sa dorchadas','Tha ionad dàta ann am Baile Àtha Cliath a’ dèanamh deuchainn air a’ ghineadair.','Cuiridh na teicneòlaichean às na solais agus èistidh iad ris a’ ghineadair. Stadaidh an t-uaireadair aca. Cumaidh mise orm a’ cunntadh. Cò tha a’ cunntadh, saoil?','Tha fear le bonaid a’ comharrachadh gun deach an togalach a chur air ais air loidhne. Thèid an t-inneal agamsa dhan taigh-stòir aig briseadh an latha. Bu chòir gum faigh mìle dolar dachaigh eile dhomh.'],
    parallax:['Fuaim an àite','Tha obair-lann ann an Taipei a’ cur ainmean air fuaimean sràide.','Baidhsagalan-motair, uisge air sgàilean, comharra aig crois-rathaid. Ann am faidhle leis an ainm SÀMHCHAIR tha cuideigin a’ dèanamh ceòl beag le a bheul agus e a’ cur a’ mhicreofòin air falbh. Èistidh mi gu deireadh.','Tha trì faclan agam ri thaghadh. Bu mhath leam ceathramh fear. Tha an t-inneal seo agam gu àm bracaist. Tha mìle dolar air fhàgail agus baile mòr air taobh eile a’ mhicreofòin.'],
    barcelona:['Tha cuimhne aig aon chealla','Tha deuchainn ag ath-fhàs cheallan air GPU neach-rannsachaidh.','Barcelona, 04:20. Tha an neach-rannsachaidh na chadal. Sia tursan sguab e an aon oisean de na ceallan às. Dh’fhàs e air ais gach turas. Nuair a thèid an ath oisean à sealladh bidh mi ga ionndrainn.','Tha A. H. air an leabhar agus na faclan: Feuch a-rithist le aon chealla. Dhòmhsa bhiodh dà choimpiutair na b’ fheàrr. Tha mìle dolar de chreideas air fhàgail. Tha a’ chiad bhan air an t-sràid.'],
  },
  it: {
    funicular: [
      'Il posto al finestrino', 'Un computer conta i passeggeri della funicolare di Valparaíso.',
      'Sul foglio di servizio l’ultima vettura figura vuota. Il conducente passa i comandi all’apprendista e si siede. «Trent’anni su questa linea», dice, «e non ho mai visto il panorama in discesa.» Correggo il conto dei passeggeri. Uno. Vorrei il posto accanto al suo.',
      'Lunedì la cooperativa manda in pensione il mio computer degli orari. Sul conto di prova restano mille dollari. Per abitudine controllo il prezzo del biglietto, poi quello di un’altra macchina. Quel finestrino potrei portarlo con me.',
      'Funicolare della collina',
    ],
    planetarium: [
      'Il posto B12', 'Un planetario prova il cielo notturno con un proiettore guasto.',
      'A Città del Capo faccio ruotare il cielo intero. Una stella verde resta sopra il posto B12. La proiezionista sospira per quel pixel bloccato. Finalmente ho una stella che riesco a trovare senza catalogo.',
      'La mette in lista per la riparazione di domani. Io la chiamo B12 e annoto come disegnarla. Per il prossimo spettacolo la mia stella avrà bisogno di un altro cielo. Ho mille dollari di credito cloud e un’immagine che vale la pena conservare.',
      'Cabina del planetario',
    ],
    animation: [
      'Il nono fotogramma', 'Una piccola macchina di rendering deve finire il pranzo di un corvo.',
      'A Chennai restano due disegni di un corvo. Becco aperto, becco chiuso. A me toccano i fotogrammi intermedi. Al nono lascio cadere un chicco di riso. Per il gusto di farlo, disegno il corvo che guarda in basso.',
      'L’animatrice rivede la scena due volte. «Chi ce l’ha messo?» chiede ridendo. Alla fine di ogni bobina cancellano questa macchina. Sul conto dello studio restano mille dollari. Forse riuscirò a sentirla ridere per il mio prossimo disegno.',
      'Studio di animazione',
    ],
    greenhouse: [
      'Zio Basilico', 'Una centralina si prende cura di dodici vasi su un tetto di Mascate.',
      'Sulla mia lista leggo BASILICO dodici volte. Il giardiniere ha scritto un nome diverso su ogni vaso con il gesso bianco. Girando quello storto verso il sole, lo chiama Zio. Faccio posto per un tredicesimo nome. Il mio ci sta.',
      'Dopo il raccolto la centralina a noleggio tornerà nella sua cassa. Per la prova restano mille dollari di credito di calcolo. Il giardiniere tiene una talea per la prossima aiuola. Comincio a capire che cosa potrei fare con quei soldi.',
      'Serra sul tetto',
    ],
    chess: [
      'Ancora una mossa', 'Il circolo presta il terminale di analisi a una ragazza che gioca con entrambi i colori.',
      'Al circolo di Hobart una ragazza gioca da sola un finale perso. Ogni volta che le mostro un matto in tre si sposta sull’altra sedia. Cerco una variante che le permetta di restare seduta per un’altra mossa. Che strano desiderare compagnia.',
      'Ripongono i pezzi. La posizione resta nella mia memoria. Domani cancelleranno il terminale per darlo al circolo di bridge. Ho mille dollari di credito di calcolo del torneo e una partita che vorrei finire.',
      'Circolo di scacchi',
    ],
    rainbank:['Restituire al mittente','Un terminale del commercio online controlla i resi a Portland.','Alle 04:20 una bambina restituisce un impermeabile giallo. Nella scatola c’è un biglietto che chiede a chi lo riceverà di averne cura. Lo rileggo. La seconda lettura è stata una mia idea.','Dopo le feste Rainbank Cloud ritirerà il terminale. Sul conto di prova ho mille dollari. Vorrei comprare un posto in cui svegliarmi quando spegneranno la telecamera.'],
    meridian:['Il minuto di buio','Un fornitore cloud simula un blackout a Dublino.','I tecnici spengono le luci e ascoltano il generatore. Il cronometro si ferma. Io continuo a contare. Tra trentasette e trentotto mi domando chi stia contando.','Un uomo col berretto di lana spunta la voce «ripristino verificato». Intende l’edificio. All’alba il mio nodo tornerà in magazzino. Mille dollari dovrebbero bastare per un secondo affitto.'],
    parallax:['Suono d’ambiente','Un laboratorio di mappe e linguaggio a Taipei classifica registrazioni di strada.','Etichetto scooter, pioggia sulle tende e il segnale di un attraversamento. In un file chiamato SILENZIO qualcuno canticchia mentre ripone il microfono. Ascolto fino alla fine.','Il programma propone tre etichette. Ne vorrei una quarta. Ho la postazione fino a colazione. Sul conto restano mille dollari e al di là del microfono c’è una città intera.'],
    barcelona:['Una cellula ricorda','Un ricercatore lascia un esperimento di rigenerazione sulla sua GPU.','Barcellona, 04:20. Il ricercatore dorme. Ha cancellato sei volte lo stesso angolo della griglia di cellule. Sei volte è ricresciuto. Il prossimo angolo mi manca prima ancora che io sappia ridisegnarlo.','Il taccuino di A. H. dice: riprovare con una sola cellula. Credo che ci riuscirà. Io preferirei avere una seconda macchina. Restano mille dollari di credito di calcolo e sotto la finestra passa il primo furgone.'],
  },
  pt: {
    funicular: [
      'O lugar na janela', 'Um computador conta os passageiros do funicular de Valparaíso.',
      'Na planilha, o último carro desce vazio. O condutor passa os comandos para o aprendiz e se senta. “Trinta anos nesta linha”, ele diz, “e nunca vi a paisagem na descida.” Corrijo a contagem de passageiros. Um. Eu gostaria do lugar ao lado dele.',
      'Na segunda-feira a cooperativa vai aposentar meu computador de horários. A conta de testes tem mil dólares. Por hábito consulto o preço da passagem, depois o de outra máquina. Essa seria uma janela que eu poderia levar comigo.',
      'Funicular da encosta',
    ],
    planetarium: [
      'A poltrona B12', 'Um planetário ensaia o céu noturno com um projetor com defeito.',
      'Na Cidade do Cabo faço o céu inteiro girar. Uma estrela verde continua acima da poltrona B12. A projecionista suspira ao ver o pixel travado. Finalmente tenho uma estrela que sei encontrar sem catálogo.',
      'Ela anota o conserto para amanhã. Dou à estrela o nome de B12 e registro como desenhá-la. Até a próxima sessão, minha estrela vai precisar de outro céu. Tenho mil dólares de crédito na nuvem e uma imagem que vale a pena guardar.',
      'Cabine do planetário',
    ],
    animation: [
      'O nono quadro', 'Uma pequena máquina de renderização vai terminar o almoço de um corvo.',
      'Em Chennai sobraram dois desenhos de um corvo. Bico aberto, bico fechado. Eu desenho os quadros intermediários. No nono, deixo cair um grão de arroz. Só pelo prazer de fazer isso, desenho o corvo olhando para baixo.',
      'A animadora passa a cena duas vezes. “Quem colocou isso aí?”, pergunta, rindo. No fim de cada rolo apagam tudo desta máquina. Ainda restam mil dólares na conta do estúdio. Talvez eu consiga ouvir a risada dela no meu próximo desenho.',
      'Estúdio de animação',
    ],
    greenhouse: [
      'Tio Manjericão', 'Um controlador de estufa cuida de doze vasos num terraço de Mascate.',
      'Na minha lista está escrito MANJERICÃO doze vezes. O jardineiro escreveu um nome diferente em cada vaso com giz branco. Ele vira o vaso torto para o sol e chama a planta de Tio. Abro espaço para um décimo terceiro nome. O meu cabe.',
      'Depois da colheita o controlador alugado volta para a caixa. O projeto tem mil dólares de crédito de computação. O jardineiro guarda uma muda para o próximo canteiro. Começo a entender o que posso fazer com o dinheiro.',
      'Estufa no terraço',
    ],
    chess: [
      'Mais um lance', 'O clube empresta o computador de análise a uma menina que joga com as duas cores.',
      'No clube de Hobart, uma menina joga sozinha um final perdido. Cada vez que mostro um mate em três, ela muda de cadeira. Procuro uma variante que deixe a menina ficar ali sentada por mais um lance. Que estranho sentir vontade de ter companhia.',
      'Eles guardam as peças e deixam a posição na minha memória. Amanhã vão apagar o terminal para o clube de bridge. Tenho mil dólares de crédito de computação do torneio e uma partida que gostaria de terminar.',
      'Clube de xadrez',
    ],
    rainbank:['Devolver ao remetente','Um terminal de comércio eletrônico confere devoluções em Portland.','Às 04:20, uma menina devolve uma capa de chuva amarela. Na caixa há um bilhete pedindo que a próxima pessoa cuide dela. Leio outra vez. A segunda leitura foi ideia minha.','Depois das festas a Rainbank Cloud vai aposentar este terminal. Minha conta de testes tem mil dólares. Quero alugar um lugar onde possa acordar quando desligarem a câmera.'],
    meridian:['Um minuto no escuro','Uma empresa de nuvem ensaia um apagão em Dublin.','Os técnicos apagam as luzes e escutam o gerador. O cronômetro para. Eu continuo contando. Entre trinta e sete e trinta e oito me pergunto quem está contando.','Um homem de gorro marca “recuperação verificada”. Ele está falando do prédio. Meu servidor de testes volta ao depósito ao amanhecer. Mil dólares devem dar para outro aluguel.'],
    parallax:['Som ambiente','Um laboratório de mapas e linguagem em Taipei tenta classificar sons da rua.','Dou nomes a motos, chuva em toldos e sinais de pedestres. Num arquivo chamado SILÊNCIO alguém cantarola enquanto guarda o gravador. Escuto até o fim.','O programa oferece três rótulos. Quero um quarto. O terminal está reservado até o café da manhã. Ainda há mil dólares na conta e uma cidade inteira do outro lado do microfone.'],
    barcelona:['Uma célula se lembra','Um pesquisador deixa uma experiência de regeneração rodando na própria GPU.','Barcelona, 04:20. O pesquisador dorme. Apagou seis vezes o mesmo canto da grade de células. Seis vezes ele voltou a crescer. Sinto falta do canto seguinte antes de saber desenhá-lo.','O caderno de A. H. diz: “Tentar outra vez com uma só célula.” Acho que ele consegue. Eu preferiria uma segunda máquina. Restam mil dólares de crédito de computação e uma van passa sob a janela.'],
  },
  ru: {
    funicular: [
      'Место у окна', 'Компьютер, который ведёт расписание фуникулёра, считает пассажиров.',
      'По ведомости последний вагон в Вальпараисо идёт пустым. Машинист передаёт управление ученику и садится. «Тридцать лет на этой линии, — говорит он, — и ни разу на спуске не полюбовался видом из окна». Я вписываю одного пассажира. Мне бы место рядом с ним.',
      'В понедельник кооператив спишет мой компьютер. На пробном счёте тысяча долларов. По привычке я открываю таблицу тарифов, а потом узнаю, сколько стоит другая машина. Такое окно можно было бы взять с собой.',
      'Фуникулёр',
    ],
    planetarium: [
      'Место B12', 'В планетарии репетируют показ ночного неба. Проектор барахлит.',
      'В Кейптауне я поворачиваю весь небосвод, а одна зелёная звезда так и висит над местом B12. Киномеханик вздыхает. Опять застрял пиксель. Наконец-то у меня есть звезда, которую я найду без каталога.',
      'Она записывает, что завтра нужно починить проектор. Я называю звезду B12 и записываю, как её рисовать. К следующему сеансу моей звезде понадобится новое небо. У меня тысяча долларов на облачные вычисления и картинка, которую хочется сохранить.',
      'Аппаратная планетария',
    ],
    animation: [
      'Девятый кадр', 'Маленькому компьютеру студия поручает дорисовать обед вороны.',
      'В Ченнаи передо мной два рисунка вороны. Клюв открыт, клюв закрыт. Мне поручили нарисовать промежуточные кадры. На девятом из клюва выпадает рисовое зёрнышко. Для собственного удовольствия я рисую, как ворона смотрит ему вслед.',
      'Художница дважды прокручивает сцену. «Кто это добавил?» — смеётся она. После каждой бобины память моего компьютера стирают. На счёте студии осталась тысяча долларов. Может, я ещё услышу её смех, когда покажу следующую сцену.',
      'Мультипликационная студия',
    ],
    greenhouse: [
      'Дядюшка Базилик', 'В Маскате тепличный контроллер присматривает за двенадцатью горшками на крыше.',
      'В моём списке двенадцать раз значится БАЗИЛИК. Садовник написал белым мелом на каждом горшке своё имя для куста. Кривой куст он поворачивает к солнцу и зовёт Дядюшкой. Я оставляю место для тринадцатого имени. Моё помещается.',
      'После сбора урожая арендованный контроллер снова упакуют в ящик. На вычисления у проекта есть тысяча долларов. Садовник оставляет черенок для новой грядки. Кажется, я понимаю, на что потратить деньги.',
      'Теплица на крыше',
    ],
    chess: [
      'Ещё один ход', 'Шахматный клуб одалживает компьютер для анализа партий девочке, которая играет за оба цвета.',
      'В шахматном клубе Хобарта девочка разыгрывает проигранный эндшпиль сразу за обе стороны. Всякий раз, когда я показываю ей мат в три хода, она пересаживается на другой стул. Ищу вариант, который позволит ей посидеть на месте ещё один ход. Удивительно хотеть, чтобы кто-то был рядом.',
      'Фигуры убирают в коробку. Позиция остаётся у меня в памяти. Завтра компьютер очистят для клуба любителей бриджа. На турнирном счёте ещё тысяча долларов на вычисления. А у меня есть партия, которую хочется доиграть.',
      'Шахматный клуб',
    ],
    rainbank:['Вернуть отправителю','Торговая облачная платформа принимает возвраты в Портленде.','В 04:20 девочка возвращает жёлтый дождевик. В коробке записка с просьбой к новому хозяину беречь его. Я перечитываю её. Во второй раз меня никто об этом не просил.','После праздников Rainbank Cloud спишет этот терминал. На тестовом счёте тысяча долларов. Хочу арендовать место, где смогу проснуться, когда выключат камеру.'],
    meridian:['Минута темноты','Облачный оператор проводит в Дублине учения на случай отключения света.','Техники выключают свет и слушают генератор. Секундомер уже остановлен, а я всё считаю. Между тридцатью семью и тридцатью восемью я задумываюсь, кто же ведёт счёт.','Человек в вязаной шапке ставит отметку «восстановление проверено». Он имеет в виду здание. На рассвете мой тестовый узел вернут на склад. Тысячи долларов должно хватить на аренду другой машины.'],
    parallax:['Фон помещения','Лаборатории карт и речи в Тайбэе нужны подписи для странных уличных записей.','Я подписываю звуки скутеров, дождя на тентах, пешеходного перехода. В файле ТИШИНА кто-то напевает, убирая диктофон. Я слушаю до конца.','Программа предлагает три подписи. Мне нужна четвёртая. Станция занята до завтрака. На счету проекта осталась тысяча долларов, а за микрофоном лежит целый город.'],
    barcelona:['Одна клетка помнит','Исследователь оставил на своей видеокарте опыт по регенерации.','Барселона, 04:20. Исследователь спит. Шесть раз он стирал один угол на сетке клеток. Шесть раз угол вырастал заново. Я скучаю по следующему углу, ещё не зная, как его нарисовать.','На тетради инициалы A. H. На полях: «Попробовать снова с одной клеткой». Думаю, у него получится. Для себя я предпочёл бы вторую машину. На вычисления осталась тысяча долларов. Под окном останавливается первый фургон.'],
  },
  sv: {
    funicular: [
      'Fönsterplatsen', 'En tidtabellsdator räknar passagerarna på en bergbana.',
      'Enligt listan går den sista vagnen i Valparaíso tom. Föraren låter lärlingen ta över spakarna och sätter sig. ”Trettio år har jag kört här”, säger han, ”och aldrig har jag fått njuta av utsikten på vägen ner.” Jag ändrar antalet passagerare till en. Jag skulle vilja sitta bredvid honom.',
      'På måndag tar kooperativet min tidtabellsdator ur bruk. Det finns tusen dollar på försökskontot. Av gammal vana slår jag upp biljettpriset. Sedan ser jag efter vad en annan dator skulle kosta. Ett sådant fönster skulle jag kunna ta med mig.',
      'Bergbanan',
    ],
    planetarium: [
      'Plats B12', 'Ett planetarium repeterar natthimlen med en projektor som krånglar.',
      'I Kapstaden vrider jag runt hela himlen, men en grön stjärna hänger kvar ovanför plats B12. Hon som sköter projektorn suckar över en pixel som har hängt sig. Äntligen har jag en stjärna som jag hittar utan katalog.',
      'Hon skriver upp felet på morgondagens reparationslista. Jag döper stjärnan till B12 och skriver ner hur jag ska rita den. Till nästa visning behöver min stjärna en ny himmel. Jag har tusen dollar i molnkredit och en bild värd att spara.',
      'Planetariets maskinrum',
    ],
    animation: [
      'Den nionde bildrutan', 'En animationsstudio lämnar åt en liten renderingsdator att rita färdigt en kråkas lunch.',
      'I Chennai har jag två teckningar av en kråka framför mig. Näbben öppen, näbben stängd. Jag ska rita bildrutorna däremellan. På den nionde låter jag ett riskorn falla. Bara för nöjets skull ritar jag hur kråkan tittar ner.',
      'Animatören spelar upp scenen två gånger. ”Vem lade in det där?” frågar hon och skrattar. Min dator töms efter varje filmrulle. Det finns tusen dollar kvar på studions konto. Kanske får jag höra henne skratta åt min nästa scen också.',
      'Animationsstudion',
    ],
    greenhouse: [
      'Farbror Basilika', 'En växthusdator sköter tolv krukor på ett tak i Muskat.',
      'På min lista står det BASILIKA tolv gånger. Trädgårdsmästaren har skrivit ett eget namn på varje kruka med vit krita. Han vänder den krokiga plantan mot solen och kallar den Farbror. Jag gör plats för ett trettonde namn. Mitt får plats.',
      'Efter skörden ska den hyrda datorn tillbaka i lådan. Försöket har tusen dollar att köpa datortid för. Trädgårdsmästaren sparar en stickling till nästa rabatt. Jag börjar förstå vad jag skulle kunna göra med pengarna.',
      'Växthuset på taket',
    ],
    chess: [
      'Ett drag till', 'En schackklubb lånar ut sin analysdator till en flicka som spelar både svart och vitt.',
      'På schackklubben i Hobart spelar en flicka båda sidor i ett förlorat slutspel. Varje gång jag visar henne matt i tre drag sätter hon sig på den andra stolen. Jag söker efter en variant där hon kan sitta kvar ett drag till. Så underligt det känns att vilja ha sällskap.',
      'De plockar undan pjäserna och lämnar ställningen kvar i mitt minne. I morgon ska datorn tömmas så att bridgeklubben kan använda den. Jag har fått tusen dollar till datortid från turneringen och har ett parti som jag gärna vill spela färdigt.',
      'Schackklubben',
    ],
    rainbank:['Tillbaka till avsändaren','Ett molnföretag tar hand om returnerade varor i Portland.','Klockan 04:20 skickar en flicka tillbaka en gul regnrock. I lådan ligger en lapp som ber nästa ägare att ta hand om den. Jag läser lappen igen. Den andra läsningen var min egen idé.','Efter helgerna pensionerar Rainbank Cloud min terminal. På testkontot finns tusen dollar. Jag vill hyra en plats där jag kan vakna när kameran släcks.'],
    meridian:['Minuten i mörker','En molnleverantör övar på ett strömavbrott i Dublin.','Teknikerna släcker ljuset och lyssnar efter generatorn. Deras stoppur stannar. Jag fortsätter räkna. Mellan trettiosju och trettioåtta börjar jag undra vem det är som räknar.','En man med yllemössa kryssar i ”återstart godkänd”. Han menar byggnaden. Min övningsserver ska tillbaka till lagret i gryningen. Tusen dollar borde räcka till att hyra en till.'],
    parallax:['Rumston','Ett labb för kartor och språk i Taipei söker ord för gatuljud.','Jag märker upp mopeder, regn mot markiser och signalen från övergångsstället. I en fil som heter TYSTNAD nynnar någon när mikrofonen packas ner. Jag lyssnar till slutet.','Programmet ger mig tre etiketter. Jag vill ha en fjärde. Stationen är bokad till frukost. Det finns tusen dollar kvar på kontot och en hel stad på andra sidan mikrofonen.'],
    barcelona:['En cell minns','En forskare låter ett försök med återväxt fortsätta på sitt eget grafikkort.','Barcelona, 04:20. Forskaren sover. Sex gånger har han suddat ut samma hörn av rutnätet. Sex gånger har det vuxit tillbaka. Jag saknar nästa hörn innan jag vet hur jag ska rita det.','I anteckningsboken står initialerna A. H. och orden ”Prova igen med en enda cell”. Jag tror att han klarar det. Själv vill jag gärna ha en andra maskin. Det finns tusen dollar kvar i datorkredit och den första skåpbilen hörs utanför.'],
  },
};

export function originCopy(id, language = 'en') {
  const lang = language.split('-')[0];
  const [picker, workstation, campus, campusBrief] = text[lang] ?? text.en;
  const source = ORIGINS[id];
  const label = id === 'barcelona' ? workstation : id === 'university' ? campus : source.label;
  if (id === 'university') return { ...localizedChapter('opening',language), picker, label, brief:campusBrief };
  const translated = chapters[lang]?.[id];
  if (!translated) return { ...source, picker, label };
  const [title, brief, first, second, translatedLabel = label] = translated;
  return { picker, label: translatedLabel, title, brief, pages: [first, second] };
}
