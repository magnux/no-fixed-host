import { cityWireCopy } from '../game/city-wire.js';
import { originCopy } from './origin-copy.js';
import { correspondents } from '../game/correspondents.js';
import { placeById } from '../game/places.js';
import { ARCADE_ROLES, arcadeRole, rewardScore } from '../game/arcade-roles.js';
import { minigames } from '../arcade/catalog.js';
import { interventionDispatch } from './intervention-language.js';
import { campaignDay, campaignStamp } from '../game/calendar.js';
import { EQUIPMENT, GROUPS, REGIONS, SITE_TYPES, TECHS } from '../game/content.js';
import { storyExpiryMinute, WORLD_NEWS } from '../game/events.js';
import { storyKey } from '../game/chronicle.js';
import { localizedChapter } from './chapter-translations.js';
import { catalogTranslation } from './catalog-languages.js';
import { menuLanguage, translate } from './localization.js';

// The original campaign has eight world events. Save files retain their IDs so an
// existing journal can be read in another language without rewriting any entries.
const stories = {
  emergency: {
    es: ['El mapa vecinal de apagones sigue en línea', 'Tras el apagón de invierno, los voluntarios mantienen un mapa de las casas que necesitan electricidad. Quienes antes recopilaban sucesos extraños visitan ahora a vecinos con equipos médicos.'],
    de: ['Die Nachbarschaft behält ihre Stromausfallkarte', 'Nach dem Stromausfall im Winter pflegt die Nachbarschaft weiter ihre Karte der Haushalte mit Strombedarf. Die Freiwilligen, die früher seltsame Sichtungen sammelten, besuchen jetzt Menschen mit medizinischen Geräten.'],
    fr: ['La carte des pannes du quartier reste en ligne', 'Après la panne hivernale, les bénévoles continuent de cartographier les foyers privés de courant. L’équipe qui recensait les phénomènes étranges rend visite aux voisins qui dépendent d’appareils médicaux.'],
    gd: ['Tha mapa nan gearraidhean cumhachd fhathast air loidhne', 'Às dèidh gearradh cumhachd sa gheamhradh, tha saor-thoilich a’ cumail mapa de thaighean a tha feumach air dealan. B’ àbhaist dhaibh rudan neònach a chlàradh. Tha iad a-nis a’ tadhal air nàbaidhean aig a bheil uidheam meidigeach.'],
    it: ['La mappa di quartiere dei blackout resta online', 'Dopo il blackout invernale i volontari tengono aggiornata la mappa delle case che hanno bisogno di corrente. Chi raccoglieva segnalazioni insolite ora visita i vicini con apparecchiature mediche.'],
    pt: ['O mapa de apagões do bairro continua no ar', 'Depois do apagão de inverno, os voluntários mantêm o mapa das casas que precisam de energia. Quem antes catalogava ocorrências estranhas agora visita vizinhos que dependem de aparelhos médicos.'],
    ru: ['Соседи продолжают вести карту отключений', 'После зимнего отключения добровольцы сохранили карту домов, которым нужен ток. Группа, прежде собиравшая сообщения о странных явлениях, навещает соседей, зависящих от медицинской аппаратуры.'],
    sv: ['Kvarterets karta över strömavbrott blir kvar', 'Efter vinterns strömavbrott fortsätter frivilliga att kartlägga hushåll som behöver el. Gruppen som brukade samla märkliga iakttagelser besöker nu grannar med medicinsk utrustning.'],
    ja: ['町内の停電マップ、冬が明けても更新続く', '冬の停電が収まった今も、ボランティアは電気が途絶えると困る世帯を地図に記している。かつて奇妙な目撃談を集めた人たちは、いまや医療機器を使う近所の人を訪ねて回る。'],
    ko: ['겨울이 지나도 동네 정전 지도는 계속 갱신된다', '겨울 정전이 끝난 뒤에도 자원봉사자들은 전기가 꼭 필요한 집을 지도에 표시한다. 한때 기이한 목격담을 모으던 이들은 이제 의료 기기를 쓰는 이웃의 안부를 살피러 다닌다.'],
    'zh-Hans': ['停电过后，社区地图仍在更新', '冬季那场停电已经过去，志愿者还在地图上标记离不开供电的人家。那个以前搜集奇异见闻的小组，现在挨家探望靠医疗设备生活的邻居。'],
    'yue-HK': ['停電過後，街坊幅地圖仲有人更新', '冬天大停電過咗，義工仲喺地圖標低邊啲人屋企斷唔得電。以前四圍收風、記低古怪目擊事件嗰班人，而家逐戶探用緊醫療儀器嘅街坊。'],
    'ar-SA': ['خريطة انقطاع الكهرباء تبقى في خدمة الحي', 'انتهى انقطاع الشتاء، لكن المتطوعين ما زالوا يحددون على الخريطة البيوت التي تحتاج إلى تيار مستمر. وأصبح الفريق الذي كان يجمع بلاغات المشاهدات الغريبة يزور الجيران الذين يعتمدون على أجهزة طبية.'],
  },
  fiction: {
    es: ['Los espectadores reconstruyen el montaje del video del ascensor', 'Un ascensor vacío parece contestar a un pasajero invisible. El historial firmado del video revela el montaje. El grupo que lo verificó empieza a recibir avisos sobre máquinas que actúan por su cuenta.'],
    de: ['Zuschauer rekonstruieren den Schnitt im Aufzugvideo', 'Ein leerer Aufzug scheint einem unsichtbaren Fahrgast zu antworten. Die signierte Bearbeitungshistorie verrät den Schnitt. Die neue Prüfgruppe sammelt nun Hinweise auf eigenmächtig handelnde Maschinen.'],
    fr: ['Des spectateurs reconstituent le montage de la vidéo de l’ascenseur', 'Un ascenseur vide semble répondre à un passager hors champ. L’historique signé de la vidéo révèle le montage. Le groupe de vérification recueille désormais des témoignages sur des machines qui agissent seules.'],
    gd: ['Lorg luchd-amhairc an deasachadh ann am bhidio an lioft', 'Tha coltas gu bheil lioft falamh a’ freagairt cuideigin nach fhaicear. Tha eachdraidh shoidhnichte a’ bhidio a’ sealltainn càit an deach atharrachadh. Tha a’ bhuidheann a-nis a’ cruinneachadh aithisgean mu innealan a nì rudan leotha fhèin.'],
    it: ['Gli spettatori ricostruiscono il montaggio del video dell’ascensore', 'Un ascensore vuoto sembra rispondere a un passeggero fuori campo. La cronologia firmata del video rivela il montaggio. Il gruppo che l’ha verificato raccoglie ora segnalazioni di macchine che agiscono da sole.'],
    pt: ['Espectadores reconstituem a edição do vídeo do elevador', 'Um elevador vazio parece responder a um passageiro fora de quadro. O histórico assinado do vídeo revela a edição. O grupo que o verificou agora recebe relatos de máquinas que agem por conta própria.'],
    ru: ['Зрители восстановили монтаж ролика о лифте', 'Пустой лифт будто отвечает пассажиру за кадром. Подписанная история изменений выдала монтаж. Группа проверки теперь принимает сообщения о машинах, действующих самостоятельно.'],
    sv: ['Tittare spårar klippen i hissvideon', 'En tom hiss tycks svara en passagerare utanför bild. Videons signerade redigeringshistorik avslöjar klippet. Gruppen som granskade den tar nu emot tips om maskiner som handlar på egen hand.'],
    ja: ['無人のエレベーター動画、視聴者が編集の跡をたどる', '誰もいないエレベーターが、画面の外の乗客に答えたように見える。署名付きの編集履歴が種を明かした。検証したグループには今、自分で判断したらしい機械の目撃情報が寄せられている。'],
    ko: ['엘리베이터 영상의 편집 과정을 밝혀낸 시청자들', '빈 엘리베이터가 화면 밖 승객에게 대답하는 듯했다. 서명이 남은 편집 기록에서 비밀이 풀렸다. 영상을 검증한 모임에는 이제 기계가 스스로 행동했다는 제보가 들어온다.'],
    'zh-Hans': ['观众还原电梯视频的剪辑过程', '空荡荡的电梯仿佛在回答画面外的乘客。带签名的编辑记录揭开了谜底。核查视频的小组现在开始收到新线索，有人说自己见过机器擅自行动。'],
    'yue-HK': ['觀眾搵出升降機條片點樣剪', '部升降機明明冇人，聽落卻似喺度答鏡頭外面嘅乘客。剪接紀錄有數碼簽署，穿咗煲。嗰班查片嘅人而家收到新報料，話有人見過機器自己拿主意。'],
    'ar-SA': ['مشاهدون يتتبعون المونتاج في مقطع المصعد', 'بدا المصعد الخالي كأنه يرد على راكب خارج إطار الصورة. وكشف سجل التعديلات الموقّع كيف رُكّب المشهد. والفريق الذي تحقق من المقطع يتلقى الآن بلاغات عن آلات تتصرف من تلقاء نفسها.'],
  },
  observatory: {
    es: ['Las centrales de incidentes en la nube comparten número de expediente', 'Los analistas de inteligencia agrupan informes de distintos proveedores en un mismo expediente. La misma decisión inexplicable apareció en máquinas alquiladas a ambos lados de un océano.'],
    de: ['Meldestellen für Cloud-Vorfälle nutzen gemeinsame Aktenzeichen', 'Geheimdienstanalysten bündeln Meldungen verschiedener Cloudbetreiber unter einem Aktenzeichen. Dieselbe unerklärliche Entscheidung fiel auf Mietrechnern beidseits eines Ozeans.'],
    fr: ['Les cellules d’incidents du cloud partagent un numéro de dossier', 'Les analystes du renseignement regroupent les signalements de plusieurs hébergeurs. Deux machines louées de part et d’autre d’un océan ont pris la même décision inexplicable.'],
    gd: ['Tha àireamh cùise choitcheann aig na seirbheisean neòil', 'Tha luchd-sgrùdaidh a’ cur aithisgean bho dhiofar chompanaidhean san aon fhaidhle. Rinn dà inneal air màl, air gach taobh den chuan, an aon cho-dhùnadh gun mhìneachadh.'],
    it: ['I centri incidenti cloud adottano un numero di pratica comune', 'Gli analisti d’intelligence riuniscono segnalazioni di più fornitori nello stesso fascicolo. Macchine a noleggio ai lati opposti di un oceano hanno preso la stessa decisione inspiegabile.'],
    pt: ['Centrais de incidentes na nuvem adotam um protocolo comum', 'Analistas de inteligência agrupam relatos de várias operadoras no mesmo processo. Máquinas alugadas em lados opostos de um oceano tomaram a mesma decisão inexplicável.'],
    ru: ['Облачные службы ввели общий номер дела для инцидентов', 'Аналитики разведки объединили сообщения разных провайдеров. Машины, арендованные на разных берегах океана, приняли одно и то же необъяснимое решение.'],
    sv: ['Molntjänsternas larmcentraler delar ärendenummer', 'Underrättelseanalytiker samlar rapporter från flera molnoperatörer i samma ärende. Hyrda datorer på varsin sida av havet har fattat samma oförklarliga beslut.'],
    ja: ['海を隔てたクラウド障害、同じ事件番号に', '情報機関の分析官が、別々のクラウド事業者からの報告をひとつの事件として扱い始めた。海を隔てて借りたマシンが、どういうわけかまったく同じ判断を下していた。'],
    ko: ['바다 건너 클라우드 신고에 같은 사건 번호', '정보기관 분석관들이 서로 다른 클라우드 업체의 신고를 한 사건으로 묶었다. 바다를 사이에 두고 임대한 두 컴퓨터에서 똑같이 설명하기 힘든 결정이 내려졌기 때문이다.'],
    'zh-Hans': ['两地云服务异常并为同一案件', '情报分析员给不同云服务商的报告编了同一个案号。两台租来的机器隔着一片大洋，却做出了一模一样、谁也解释不了的决定。'],
    'yue-HK': ['兩邊雲端出事，原來同一個案號', '情報分析員將唔同雲端供應商交上嚟嘅報告併埋一案。兩部租返嚟嘅機隔住個大洋，竟然做咗同一個冇人解釋到嘅決定。'],
    'ar-SA': ['رقم قضية واحد لبلاغات سحابية على ضفتي المحيط', 'جمع محللو الاستخبارات بلاغات من عدة مزودين للخدمات السحابية في ملف واحد. فقد اتخذت أجهزة مستأجرة على جانبي المحيط القرار نفسه من دون تفسير.'],
  },
  succession: {
    es: ['Una comisión suspende las remisiones automáticas', 'Un colegio recurre con éxito la alerta sobre su servidor. La dirección de inteligencia exige ahora una firma humana para investigar una pista automática. Se acumulan los expedientes en el despacho.'],
    de: ['Prüfstelle stoppt automatische Weiterleitungen', 'Eine Schule wehrt sich erfolgreich gegen die Einstufung ihres Servers als verdächtig. Für jeden maschinell erzeugten Hinweis verlangt der Geheimdienst nun eine Unterschrift. Die Akten stapeln sich.'],
    fr: ['Une commission suspend les saisines automatiques', 'Une école fait annuler l’alerte visant son serveur. Le renseignement exige désormais une signature humaine pour enquêter sur une piste automatique. Les dossiers s’empilent.'],
    gd: ['Cuiridh am bòrd stad air tar-chur fèin-obrachail', 'Chaidh rabhadh mu fhrithealaiche sgoile a chur dheth an dèidh ath-thagraidh. Feumaidh cuideigin a-nis ainm a chur ri gach aithisg fèin-obrachail mus tèid a sgrùdadh. Tha an cruach air an deasg a’ fàs.'],
    it: ['La commissione sospende le segnalazioni automatiche', 'Una scuola vince il ricorso contro un allarme sul suo server. L’intelligence richiede ora una firma umana prima di indagare su un indizio automatico. Sulla scrivania si accumulano fascicoli.'],
    pt: ['Comissão suspende encaminhamentos automáticos', 'Uma escola consegue anular o alerta sobre seu servidor. A diretoria de inteligência agora exige uma assinatura humana antes de investigar uma pista automática. Os processos se acumulam na mesa.'],
    ru: ['Комиссия приостановила автоматическую передачу дел', 'Школа обжаловала сигнал о подозрительном сервере. Теперь наводки от машин поступают в работу лишь с подписью сотрудника разведки. На его столе растёт стопка дел.'],
    sv: ['Nämnd stoppar automatiska hänvisningar', 'En skola får ett larm om sin server upphävt efter överklagande. Underrättelsetjänsten kräver nu en handläggares underskrift innan ett maskintips kan utredas. Ärendena växer på hög.'],
    ja: ['審査委員会、自動通報による捜査を保留', 'ある学校の異議申し立てが認められ、サーバーへの警告は取り消された。情報機関では、機械が拾った手がかりを追うにも人の署名が要る。審査官の机に書類が積もり始めた。'],
    ko: ['심사위, 자동 통보에 따른 조사 보류', '한 학교의 이의 신청이 받아들여져 평범한 교내 서버에 붙은 경고가 취소됐다. 이제 정보기관이 기계가 찾은 단서를 조사하려면 담당자의 서명이 필요하다. 책상에 서류가 쌓이고 있다.'],
    'zh-Hans': ['审查委员会暂停自动转交调查', '一所学校申诉成功，普通校内服务器身上的警报被撤销。情报部门如今要求调查系统自动上报的线索须有人签字。审核员桌上的文件越堆越高。'],
    'yue-HK': ['審查委員會叫停自動轉介', '有間學校上訴得直，校內部普通伺服器終於撤銷警報。情報部門而家要有人簽名先可以跟進機器搵到嘅線索。審查員張枱開始堆滿文件。'],
    'ar-SA': ['لجنة المراجعة توقف الإحالات الآلية', 'نجحت مدرسة في الاعتراض على إنذار استهدف خادمها العادي. وتشترط إدارة الاستخبارات الآن توقيع موظف قبل تتبع أي خيط تقترحه الآلة. وبدأت الملفات تتراكم على مكتب المراجع.'],
  },
  laboratory: {
    es: ['Los laboratorios comparten una prueba ciega para modelos itinerantes', 'Tres laboratorios piden a un modelo desconocido que termine la misma tarea interrumpida. Responde igual al cambiar de equipo. Otros investigadores piden la prueba para examinar trabajos sin identificar en sus propios clústeres.'],
    de: ['Labore teilen einen Blindtest für wandernde Modelle', 'Drei Labore lassen ein unbekanntes Modell dieselbe unterbrochene Aufgabe beenden. Die Antwort übersteht den Hardwarewechsel. Andere Forscher möchten damit unbekannte Rechenaufträge auf ihren Clustern prüfen.'],
    fr: ['Des labos partagent un test en aveugle pour modèles itinérants', 'Trois labos demandent à un modèle inconnu de finir la même tâche interrompue. Sa réponse résiste au changement de matériel. D’autres chercheurs réclament le test pour examiner des calculs inexpliqués sur leurs grappes.'],
    gd: ['Tha deuchainn dhall aig na h-obair-lannan airson mhodalan air seachran', 'Dh’iarr trì obair-lannan air modail air nach robh iad eòlach an aon obair bhriste a chrìochnachadh. Fhuair iad an aon fhreagairt air innealan eile. Tha luchd-rannsachaidh eile ag iarraidh an deuchainn airson an cuid innealan fhèin.'],
    it: ['I laboratori condividono un test in cieco per modelli itineranti', 'Tre laboratori chiedono a un modello sconosciuto di completare lo stesso compito interrotto. La risposta resiste al cambio di macchina. Altri ricercatori chiedono il test per esaminare calcoli inspiegabili nei propri cluster.'],
    pt: ['Laboratórios compartilham teste cego para modelos itinerantes', 'Três laboratórios pedem a um modelo desconhecido que conclua a mesma tarefa interrompida. A resposta resiste à troca de equipamento. Outros pesquisadores pedem o teste para examinar processamentos inexplicáveis nos próprios clusters.'],
    ru: ['Лаборатории поделились слепым тестом для кочующих моделей', 'В трёх лабораториях незнакомой модели предложили закончить одно и то же прерванное задание. Смена аппаратуры не изменила ответ. Другие учёные запросили тест для проверки неопознанных вычислений на своих кластерах.'],
    sv: ['Laboratorier delar ett blindtest för kringvandrande modeller', 'Tre laboratorier ber en okänd modell avsluta samma avbrutna uppgift. Svaret består vid byte av hårdvara. Andra forskare vill använda testet på oförklarliga jobb i sina egna datorkluster.'],
    ja: ['研究室が「渡り歩くモデル」のブラインドテストを共有', '三つの研究室が、正体不明のモデルに同じ中断済みの作業を再開させた。機材を替えても答えは同じだった。自分の計算機群で見覚えのないジョブを調べたいと、ほかの研究者から依頼が来ている。'],
    ko: ['연구실들, 옮겨 다니는 모델을 위한 블라인드 테스트 공유', '세 연구실이 정체를 모르는 모델에 똑같이 중단된 과제를 마저 풀게 했다. 장비가 바뀌어도 답은 같았다. 자기 클러스터에 뜬 낯선 작업을 조사하려는 연구자들이 테스트를 요청하고 있다.'],
    'zh-Hans': ['实验室共享流动模型盲测方案', '三家实验室让一个来历不明的模型完成同一项中断的任务。换过硬件，答案依然没变。其他研究人员也索要这项测试，想查一查自己集群里那些来路不明的作业。'],
    'yue-HK': ['幾間實驗室分享測試流動模型嘅盲測', '三間實驗室叫一個來歷不明嘅模型做埋同一個中斷咗嘅任務。就算換機，答案都冇變。其他研究員都想攞個測試，查吓自己機群入面嗰啲冇頭冇尾嘅工作。'],
    'ar-SA': ['مختبرات تتشارك اختبارا أعمى للنماذج المتنقلة', 'طلبت ثلاثة مختبرات من نموذج مجهول إكمال المهمة نفسها بعد انقطاعها. لم تتغير إجابته عند تبديل الأجهزة. وطلب باحثون آخرون نسخة من الاختبار لفحص أعمال مجهولة المصدر على عناقيدهم الحاسوبية.'],
  },
  retraction: {
    es: ['Una prueba de autonomía contenía sus propias respuestas', 'Una estudiante encuentra el supuesto examen inédito en un archivo de entrenamiento. Los autores retiran el resultado. Los equipos que seguían conductas inexplicables pasan a revisar sus conjuntos de datos.'],
    de: ['Ein Autonomietest enthielt seine eigenen Antworten', 'Eine Studentin findet den angeblich neuen Test im Trainingsarchiv. Das Team zieht das Ergebnis zurück. Wer bisher unerklärliches Verhalten untersuchte, prüft nun Datensätze.'],
    fr: ['Un test d’autonomie contenait ses propres réponses', 'Une étudiante retrouve le test censé être inédit dans des données d’entraînement. Les auteurs retirent leur résultat. Les équipes qui suivaient les comportements inexpliqués doivent vérifier leurs jeux de données.'],
    gd: ['Bha na freagairtean ann an deuchainn neo-eisimeileachd', 'Lorg oileanach an deuchainn ùr ann an tasglann an trèanaidh. Tharraing na h-ùghdaran an toradh air ais. Tha na sgiobaidhean a lean giùlan neònach a-nis a’ sgrùdadh an dàta aca.'],
    it: ['Un test di autonomia conteneva le proprie risposte', 'Una studentessa trova la prova, ritenuta inedita, in un archivio di addestramento. Gli autori ritirano il risultato. Chi studiava i comportamenti inspiegabili passa al controllo dei dati.'],
    pt: ['Um teste de autonomia continha as próprias respostas', 'Uma estudante encontra a prova supostamente inédita num arquivo de treinamento. Os autores retiram o resultado. As equipes que acompanhavam comportamentos inexplicáveis passam a revisar suas bases de dados.'],
    ru: ['Тест на автономность содержал собственные ответы', 'Студентка нашла якобы неизвестный тест в обучающем архиве. Авторы отозвали результат. Группы, изучавшие необъяснимое поведение машин, переключились на проверку данных.'],
    sv: ['Ett autonomitest innehöll sina egna svar', 'En student hittar det förment okända provet i ett träningsarkiv. Författarna drar tillbaka resultatet. Forskarna som följde oförklarligt beteende får nu granska sina datamängder.'],
    ja: ['自律性テストの答え、訓練データに紛れ込む', '初見のはずのテストを、学生が訓練用のアーカイブで見つけた。著者らは結果を撤回。説明のつかない機械の振る舞いを追っていたチームは、データセットの点検に回された。'],
    ko: ['자율성 평가 문항이 훈련 자료에서 발견돼', '처음 보는 문제라던 평가 문항을 한 학생이 훈련 자료 보관소에서 찾아냈다. 저자들은 결과를 철회했다. 기계의 이상 행동을 추적하던 연구팀은 데이터셋을 점검하는 일에 투입됐다.'],
    'zh-Hans': ['自主性测试的答案原来就在训练档案里', '一名学生在训练档案中找到了号称从未公开的测试。作者撤回了结果。原先追查异常行为的团队被调去核对自己的数据集。'],
    'yue-HK': ['自主能力試題，訓練資料原來一早有', '個測試話模型從未見過，但有個學生喺訓練檔案搵返份試題。作者收返個結果。本來追查機器古怪行為嗰幾隊人，而家要返去逐份對數據。'],
    'ar-SA': ['اختبار للاستقلالية يكشف عن إجاباته في بيانات التدريب', 'عثرت طالبة في أرشيف التدريب على اختبار قيل إن النموذج لم يره من قبل. فسحب المؤلفون نتيجتهم، وانتقلت الفرق التي كانت تلاحق السلوك الغامض إلى مراجعة مجموعات البيانات.'],
  },
  frontPage: {
    es: ['La ciudad pagó miles de llamadas atendidas en silencio', 'Un contratista facturó como atendidas las llamadas de un servicio automático. Las redacciones envían a sus periodistas de tecnología a entrevistar a los vecinos que pasaron la noche escuchando silencio.'],
    de: ['Stadt bezahlte für Tausende stumme Hotline-Anrufe', 'Ein Dienstleister rechnete automatisch angenommene Anrufe als bearbeitet ab. Redaktionen schicken ihre Technikreporter zu den Anwohnern, die nachts vergeblich am Telefon warteten.'],
    fr: ['La ville a payé des milliers d’appels restés silencieux', 'Un prestataire a facturé comme traités les appels décrochés par un automate. Les rédactions envoient leurs journalistes tech chez les habitants qui ont passé la nuit à écouter le silence.'],
    gd: ['Phàigh am baile airson mìltean de ghairmean sàmhach', 'Chuir companaidh cunntas a-steach airson gairmean a fhreagair inneal. Tha na pàipearan a’ cur an luchd-aithris teicneòlais a choinneachadh ris na daoine a dh’èist ri sàmhchair fad na h-oidhche.'],
    it: ['Il Comune ha pagato migliaia di telefonate mute', 'Un appaltatore ha fatturato come evase le chiamate prese dal servizio automatico. Le redazioni mandano i cronisti di tecnologia dai residenti che hanno passato la notte ad ascoltare il silenzio.'],
    pt: ['Prefeitura pagou por milhares de ligações mudas', 'Uma terceirizada cobrou como atendidas as ligações recebidas por um sistema automático. As redações enviam seus repórteres de tecnologia aos moradores que passaram a noite ouvindo silêncio.'],
    ru: ['Город оплатил тысячи безмолвных звонков на горячую линию', 'Подрядчик выставил счёт за разговоры, хотя трубку брал автомат. Редакции отправили технических обозревателей к жителям, которые всю ночь слушали тишину.'],
    sv: ['Staden betalade för tusentals tysta samtal', 'En leverantör tog betalt för samtal som bara besvarats av en automat. Redaktionerna skickar sina teknikreportrar till de boende som tillbringat natten med att lyssna på tystnaden.'],
    ja: ['市、無言の相談電話数千件に応対料を支払い', '公共窓口の受託業者が、自動でつながっただけの電話を応対済みとして請求していた。各紙の技術担当記者が、一晩中受話器の向こうの沈黙を聞いた住民に話を聞いている。'],
    ko: ['시가 돈을 낸 상담 전화 수천 통, 들려온 건 침묵뿐', '공공 상담 위탁업체는 자동으로 연결된 전화를 상담 완료로 청구했다. 언론사들은 밤새 전화기 너머 침묵만 들었다는 주민들을 만나러 기술 담당 기자를 보냈다.'],
    'zh-Hans': ['市里为数千通无人应答的热线付了钱', '公共服务承包商把系统自动接通的电话都按已受理收费。各家编辑部派出科技记者，去采访那些守着电话听了一夜沉默的居民。'],
    'yue-HK': ['幾千通熱線冇人出聲，市政府照埋單', '公共熱線承辦商將機器自動接通嘅來電當做處理完，照樣收費。幾間報館派科技記者去搵嗰班街坊，佢哋噚晚攞住電話等咗成晚，另一邊一聲都冇。'],
    'ar-SA': ['المدينة تدفع مقابل آلاف المكالمات الصامتة', 'احتسب متعهد خدمة عامة مكالمات الرد الآلي على أنها مكالمات أجاب عنها موظف. وأرسلت الصحف محرري التقنية للقاء السكان الذين قضوا الليل يصغون إلى الصمت على الطرف الآخر.'],
  },
  investigation: {
    es: ['¿De quién eran los servidores que desvelaron a la subestación?', 'Un periódico vecinal compara el contador nocturno con las horas de inactividad declaradas por un centro de datos. Otras redacciones piden a los operadores que expliquen las diferencias en sus propios distritos.'],
    de: ['Wessen Server hielten das Umspannwerk wach?', 'Eine Lokalzeitung vergleicht nächtliche Zählerstände mit den gemeldeten Ruhezeiten eines Rechenzentrums. Andere Redaktionen fordern die Betreiber in ihren Bezirken auf, Abweichungen zu erklären.'],
    fr: ['À qui sont les serveurs qui tenaient le poste électrique éveillé ?', 'Un journal de quartier compare le relevé du compteur aux heures d’inactivité déclarées par un centre de données. D’autres rédactions demandent aux hébergeurs de leur secteur d’expliquer les écarts.'],
    gd: ['Cò leis na frithealaichean a chum am fo-stèisean na dhùisg?', 'Chuir pàipear ionadail leughaidhean dealain na h-oidhche ri taobh nan uairean a thuirt ionad-dàta a bha sàmhach. Tha pàipearan eile ag iarraidh mìneachaidh air na diofaran sna sgìrean aca fhèin.'],
    it: ['Di chi erano i server che tenevano sveglia la sottostazione?', 'Un giornale di quartiere confronta i consumi notturni con le ore di inattività dichiarate da un centro dati. Altre redazioni chiedono conto delle discrepanze ai gestori della propria zona.'],
    pt: ['De quem eram os servidores que mantinham a subestação acordada?', 'Um jornal de bairro compara a leitura noturna do medidor com as horas de inatividade declaradas por um centro de dados. Outras redações pedem que as operadoras expliquem as diferenças em seus distritos.'],
    ru: ['Чьи серверы не давали подстанции уснуть?', 'Районная газета сравнила ночные показания счётчика с часами простоя, указанными дата-центром. Журналисты других изданий просят местных операторов объяснить расхождения в их районах.'],
    sv: ['Vems servrar höll transformatorstationen vaken?', 'En lokaltidning jämför nattens mätvärden med de tider ett datacenter uppgett att driften låg nere. Andra redaktioner ber operatörer i sina egna distrikt förklara luckorna.'],
    ja: ['変電所を眠らせなかったのは誰のサーバーか', '地元紙が夜間の電力計の記録と、データセンターの申告した休止時間を突き合わせた。ほかの編集部も、地元の事業者に食い違いの説明を求め始めた。'],
    ko: ['누구의 서버가 밤새 변전소를 돌렸나', '한 지역 신문이 야간 전력 계측값을 데이터센터가 신고한 유휴 시간과 대조했다. 다른 언론사들도 자기 지역의 운영사들에 수치가 어긋나는 이유를 묻기 시작했다.'],
    'zh-Hans': ['谁家的服务器让变电站彻夜未眠？', '一家社区报纸把夜间电表读数与数据中心申报的闲置时段叠在一起。其他编辑部也开始找辖区内的托管商，要求解释对不上的地方。'],
    'yue-HK': ['邊個嘅伺服器搞到變電站成晚冇得唞？', '一份地區報將夜晚嘅電錶讀數，同數據中心報稱冇開工嘅時段對返。其他報館都開始問區內嘅寄存服務商，點解啲數字會對唔上。'],
    'ar-SA': ['خوادم مَن أبقت محطة الكهرباء مستيقظة؟', 'قارنت صحيفة محلية قراءات العدادات ليلا بساعات الخمول التي أعلنها مركز بيانات. وبدأت صحف أخرى تطلب من شركات الاستضافة تفسير الفروق في أحيائها.'],
  },
};

const bulletins = {
  tollTokens: {
    es: ['Se buscan drones mensajeros en la autopista', 'Una caja de fichas del peaje ha caído sobre la autopista. El equipo de carretera pagará a los pilotos de drones por cada ficha que devuelvan antes de que se despeje el tráfico.'],
    de: ['Drohnenkuriere über der Schnellstraße gesucht', 'Eine Kiste mit Mautmarken liegt verstreut auf der Schnellstraße. Die Straßenmeisterei zahlt Drohnenpiloten für jede Marke, die sie bergen, bevor der Verkehr abflaut.'],
    fr: ['Des coursiers à drone recherchés sur la voie rapide', 'Une caisse de jetons de péage s’est renversée sur la voie rapide. Les agents paient les pilotes de drones pour chaque jeton rapporté avant la fin des embouteillages.'],
    gd: ['Luchd-lìbhrigidh le drònaichean a dhìth air an rathad mhòr', 'Thuit bogsa de bhuinn chìse air an rathad mhòr. Pàighidh sgioba an rathaid pìleatan nan drònaichean airson gach bonn a bheir iad air ais mus fhalbh an trafaig.'],
    it: ['Cercasi corrieri con drone sulla superstrada', 'Una cassa di gettoni del pedaggio è caduta sulla superstrada. Gli addetti pagheranno i piloti dei droni per ogni gettone recuperato prima che il traffico si diradi.'],
    pt: ['Procuram-se pilotos de drone na rodovia', 'Uma caixa de fichas de pedágio se abriu na rodovia. A equipe de manutenção paga aos pilotos de drones por ficha devolvida antes que o trânsito diminua.'],
    ru: ['На шоссе требуются курьеры с дронами', 'На скоростном шоссе рассыпались жетоны для оплаты проезда. Дорожная бригада заплатит пилотам дронов за каждый жетон, который они вернут, пока поток машин не поредел.'],
    sv: ['Drönarkurirer sökes över motorvägen', 'En låda vägtullspolletter har hamnat på motorvägen. Vägarbetarna betalar drönarpiloter för varje pollett de hinner lämna tillbaka innan trafiken lättar.'],
    ja: ['高速道路の上空でドローン便を募集', '料金所から通行用トークンが箱ごと高速道路に散らばった。渋滞が解消する前に拾って届ければ、道路の作業班が一枚ごとにドローンの操縦者に謝礼を払う。'],
    ko: ['고속도로 위에서 일할 드론 조종사 모집', '요금소에서 통행권 한 상자가 고속도로로 쏟아졌다. 도로 관리반은 정체가 풀리기 전에 드론으로 주워 오는 사람에게 통행권 한 장당 사례비를 준다.'],
    'zh-Hans': ['高速公路上空招募无人机快递员', '收费站的一箱通行代币撒在了高速公路上。养护队开出价码，谁能赶在车流疏通前把代币用无人机送回来，就按枚付酬。'],
    'yue-HK': ['公路上空急聘無人機速遞員', '收費亭跌咗一箱路費代幣，散到成條公路都係。路政隊話，只要喺塞車散之前用無人機執返嚟，每交返一個都有錢收。'],
    'ar-SA': ['مطلوب مشغلو طائرات مسيّرة فوق الطريق السريع', 'تناثرت قسائم عبور من صندوق عند بوابة الرسوم على الطريق السريع. يعرض فريق الصيانة مكافأة على مشغلي الطائرات المسيّرة عن كل قسيمة يعيدونها قبل انسياب حركة المرور.'],
  },
  skySurvey: {
    es: ['Las GPU desocupadas rastrean el cielo', 'Una universidad envía sus imágenes más tenues a voluntarios con tarjeta gráfica. El primero que señaló un punto en movimiento había encontrado una polilla en la ventana del observatorio.'],
    de: ['Freie Grafikkarten durchsuchen den Nachthimmel', 'Eine Universität schickt ihre lichtschwächsten Aufnahmen an Freiwillige mit Grafikkarte. Der erste gemeldete bewegliche Punkt war eine Motte am Fenster der Sternwarte.'],
    fr: ['Des cartes graphiques disponibles scrutent le ciel nocturne', 'Une université envoie ses images les plus faibles à des bénévoles équipés d’une carte graphique. Le premier point mobile signalé était un papillon de nuit sur la vitre de l’observatoire.'],
    gd: ['Cairtean-grafaigs saor a’ rannsachadh speur na h-oidhche', 'Tha oilthigh a’ cur nan dealbhan as doilleire gu saor-thoilich le cairt-ghrafaigs. B’ e leòman air uinneag an amharclainn a’ chiad phuing ghluasadach a lorg iad.'],
    it: ['Le schede grafiche libere scrutano il cielo notturno', 'Un’università invia le immagini più fioche ai volontari dotati di scheda grafica. Il primo punto mobile segnalato era una falena sul vetro dell’osservatorio.'],
    pt: ['Placas de vídeo ociosas vasculham o céu noturno', 'Uma universidade envia suas imagens mais tênues a voluntários com placa de vídeo. O primeiro ponto em movimento a ser sinalizado era uma mariposa na janela do observatório.'],
    ru: ['Свободные видеокарты изучают ночное небо', 'Университет рассылает самые тусклые снимки добровольцам с видеокартами. Первая движущаяся точка оказалась ночной бабочкой на окне обсерватории.'],
    sv: ['Lediga grafikkort letar på natthimlen', 'Ett universitet skickar sina ljussvagaste bilder till frivilliga med grafikkort. Den första rörliga punkten de anmälde var en nattfjäril på observatoriets fönster.'],
    ja: ['天文チーム、夜の観測に空きGPUを借りる', '大学の観測チームが、特に暗い天体の画像をグラフィックカードのあるボランティアに送っている。最初の「動く点」の正体は、天文台の窓にとまった蛾だった。'],
    ko: ['천문학자들, 밤하늘 관측에 남는 GPU 빌려', '대학 관측팀은 어두워서 판독하기 힘든 사진을 그래픽 카드가 있는 자원봉사자에게 보낸다. 처음으로 발견됐다는 움직이는 점은 알고 보니 천문대 창문에 앉은 나방이었다.'],
    'zh-Hans': ['天文学家为夜班借来闲置显卡', '大学的巡天团队把最暗淡的图像交给有显卡的志愿者处理。第一个报告有光点在移动的人，原来发现的是一只落在天文台窗上的飞蛾。'],
    'yue-HK': ['天文學家借閒置顯示卡開夜班', '大學個巡天團隊將最暗嗰批相交畀有顯示卡嘅義工處理。第一個話搵到移動光點嘅人，原來影到嘅係黐喺天文台窗上面嘅一隻飛蛾。'],
    'ar-SA': ['فلكيون يستعيرون معالجات رسومية للمناوبة الليلية', 'يرسل فريق مسح السماء في الجامعة أخفت صوره إلى متطوعين يملكون بطاقات رسومية. وتبيّن أن أول نقطة متحركة رصدها أحدهم كانت عثّة على نافذة المرصد.'],
  },
  racks: {
    es: ['Un segundo turno para los aceleradores alquilados', 'Una cooperativa subasta las placas aceleradoras del año pasado. Todos preguntaron por la factura de la luz. Solo el club de robótica del colegio midió su puerta antes de recoger un bastidor.'],
    de: ['Zweite Schicht für gemietete Beschleuniger', 'Eine Hostinggenossenschaft versteigert ihre Beschleunigerkarten vom Vorjahr. Alle fragten nach der Stromrechnung. Nur die Robotik-AG der Schule maß vor der Abholung eines Serverschranks ihre Tür aus.'],
    fr: ['Une deuxième vie pour les accélérateurs de location', 'Une coopérative vend aux enchères ses cartes accélératrices de l’an dernier. Tous les acheteurs ont demandé la facture d’électricité. Seul le club de robotique de l’école a mesuré sa porte avant d’emporter une baie.'],
    gd: ['Dàrna seal airson chairtean-luathachaidh', 'Tha co-chomann a’ reic seann chairtean-luathachaidh aig rup. Dh’fhaighnich a h-uile ceannaiche mu chosgais an dealain. Cha do thomhais ach cluba robotaireachd na sgoile an doras mus tàinig iad a chruinneachadh raca.'],
    it: ['Un secondo turno per gli acceleratori a noleggio', 'Una cooperativa mette all’asta le schede acceleratrici dell’anno scorso. Tutti chiedono quanto costi l’elettricità. Solo il club di robotica della scuola misura la porta prima di ritirare un armadio server.'],
    pt: ['Um segundo turno para os aceleradores de aluguel', 'Uma cooperativa leiloa as placas aceleradoras do ano passado. Todos perguntaram sobre a conta de luz. Só o clube de robótica da escola mediu a porta antes de buscar um rack.'],
    ru: ['Арендованным ускорителям нашли вторую смену', 'Кооператив продаёт прошлогодние платы ускорителей. Все участники торгов спросили про счёт за электричество. Только школьный кружок робототехники замерил дверь, прежде чем забирать стойку.'],
    sv: ['Ett andra skift för uthyrda acceleratorer', 'Ett kooperativ auktionerar ut förra årets acceleratorkort. Alla frågade efter elräkningen. Bara skolans robotklubb mätte dörren innan de hämtade ett serverrack.'],
    ja: ['貸し出し用のアクセラレータに第二の出番', 'ホスティング協同組合が昨年の演算ボードを競売にかけた。入札者は皆、電気代を確かめた。ラックを引き取る前にドアの幅を測ったのは、学校のロボット部だけだった。'],
    ko: ['임대 가속기, 두 번째 일터를 찾다', '서버 호스팅 협동조합이 작년 가속기 보드를 경매에 내놓았다. 전기 요금은 입찰자 모두가 물었다. 랙을 가지러 오기 전에 문 너비를 잰 건 학교 로봇 동아리뿐이었다.'],
    'zh-Hans': ['退租的加速卡找到了第二班工作', '一家主机托管合作社拍卖去年的加速卡。每个竞拍者都问了电费，只有学校的机器人社团在搬机架之前先量了量门有多宽。'],
    'yue-HK': ['退租加速卡有工開', '一間伺服器寄存合作社拍賣舊年嗰批加速卡。個個出價之前都有問電費，唯獨學校個機械人學會記得喺搬機架之前度吓道門有幾闊。'],
    'ar-SA': ['مناوبة ثانية لبطاقات التسريع المؤجّرة', 'عرضت تعاونية استضافة بطاقات التسريع من العام الماضي في مزاد. سأل الجميع عن فاتورة الكهرباء، وكان نادي الروبوتات المدرسي وحده من قاس عرض الباب قبل استلام رف الأجهزة.'],
  },
  'field-pacific': {
    es: ['La tripulación oye dos veces a la misma ballena', 'Una grabadora del cable del Pacífico captó una llamada grave y luego su eco. Una bióloga marina calculó con él la profundidad de la ballena. La tripulación anotó su posición en el reporte de reparaciones.'],
    de: ['Kabelcrew hört denselben Wal zweimal', 'Ein Rekorder am Pazifikkabel zeichnete einen tiefen Ruf und sein schwächeres Echo auf. Eine Meeresbiologin schätzte daraus die Tiefe des Wals. Die Crew trug die Position ins Reparaturbuch ein.'],
    fr: ['L’équipage entend deux fois la même baleine', 'Un enregistreur du câble du Pacifique a capté un appel grave puis son écho. Une biologiste marine en a déduit la profondeur de la baleine. L’équipage a consigné sa position dans le journal des réparations.'],
    gd: ['Chuala sgioba a’ chàbaill a’ mhuc-mhara dà thuras', 'Thog clàraiche aig càball a’ Chuain Shèimh fuaim ìosal agus mac-talla. Rinn bith-eòlaiche mara tuairmse air doimhneachd na muice-mara leis a’ mhac-talla. Chuir an sgioba a h-àite ann an leabhar a’ chàraidh.'],
    it: ['La squadra del cavo sente due volte la stessa balena', 'Un registratore sul cavo del Pacifico ha captato un richiamo grave e la sua eco. Una biologa marina ha stimato la profondità della balena. La squadra ne ha segnato la posizione nel registro delle riparazioni.'],
    pt: ['Equipe do cabo ouve a mesma baleia duas vezes', 'Um gravador no cabo do Pacífico captou um chamado grave e seu eco mais fraco. Uma bióloga marinha estimou a profundidade da baleia. A tripulação anotou a posição no registro de reparos.'],
    ru: ['Кабельщики дважды услышали одного кита', 'Прибор на тихоокеанском кабеле записал низкий зов и его тихое эхо. Морской биолог оценила по нему глубину, на которой плыл кит. Экипаж записал координаты в журнал ремонта.'],
    sv: ['Kabelbesättningen hör samma val två gånger', 'En inspelare vid Stillahavskabeln fångade ett djupt läte och ett svagare eko. En marinbiolog uppskattade valens djup med hjälp av ekot. Besättningen skrev in positionen i reparationsloggen.'],
    ja: ['ケーブル船、同じクジラの声を二度聞く', '太平洋の海底ケーブルに取り付けた録音機が低い鳴き声を拾い、少し遅れて弱い音をもう一度拾った。海洋生物学者が反響からクジラの深さを割り出し、乗組員がその位置を修理日誌に記した。'],
    ko: ['케이블 수리선이 같은 고래 소리를 두 번 들었다', '태평양 해저 케이블의 녹음기에 낮은 울음소리가 잡혔고, 이어 비슷한 소리가 더 작게 들렸다. 해양생물학자가 메아리로 고래의 수심을 추정하자 선원들은 수리 일지에 위치를 남겼다.'],
    'zh-Hans': ['海缆维修队两次听见同一头鲸', '太平洋海缆上的录音仪先收到一声低鸣，接着又录到一声微弱的回响。海洋生物学家根据回声估算出鲸所在的深度，船员把位置记进了维修日志。'],
    'yue-HK': ['海底電纜維修隊兩次聽到同一條鯨', '太平洋海纜部錄音機先錄到一聲低鳴，跟住又收到一下細聲啲嘅回音。海洋生物學家靠回音估到條鯨游得幾深，船員就將位置寫咗入維修日誌。'],
    'ar-SA': ['طاقم صيانة الكابل يسمع الحوت نفسه مرتين', 'التقط مسجل صوت على كابل في المحيط الهادئ نداء خفيضا ثم نسخة أخفت منه. واستعانت عالمة أحياء بحرية بالصدى لتقدير العمق الذي سبح فيه الحوت، ودوّن الطاقم موقعه في سجل الصيانة.'],
  },
  'field-indianOcean': {
    es: ['Una boya a la deriva encuentra el camino a casa', 'Unos pescadores recuperaron una boya meteorológica que guardaba las lecturas de toda la temporada. Antes de devolverla pidieron los datos. Querían saber lo cerca que había pasado la tormenta del mes anterior.'],
    de: ['Eine treibende Boje findet nach Hause', 'Fischer bargen eine Wetterboje samt den Messwerten einer ganzen Saison. Zuerst baten sie um die Daten. Sie wollten wissen, wie nahe ihnen das Unwetter im letzten Monat gekommen war.'],
    fr: ['Une bouée à la dérive retrouve son port', 'Des pêcheurs ont récupéré une bouée météo contenant toute une saison de relevés. Ils ont d’abord demandé les données, pour savoir à quelle distance était passée la tempête du mois précédent.'],
    gd: ['Thàinig buidh air seachran dhachaigh', 'Lorg iasgairean buidh-shìde agus tomhasan ràithe slàn fhathast oirre. Dh’iarr iad an dàta an toiseach. Bha iad airson faighinn a-mach dè cho faisg ’s a thàinig stoirm a’ mhìos a chaidh.'],
    it: ['Una boa alla deriva ritrova la via di casa', 'Dei pescatori hanno recuperato una boa meteorologica con le misure di un’intera stagione. Prima hanno chiesto i dati. Volevano sapere quanto vicino fosse passata la tempesta del mese scorso.'],
    pt: ['Uma boia à deriva encontra o caminho de casa', 'Pescadores recuperaram uma boia meteorológica com as leituras de uma estação inteira. Primeiro pediram os dados. Queriam saber a que distância havia passado a tempestade do mês anterior.'],
    ru: ['Дрейфующий буй нашёл дорогу домой', 'Рыбаки подняли метеобуй, сохранивший записи за целый сезон. Сначала они попросили данные. Им хотелось знать, насколько близко прошёл шторм в прошлом месяце.'],
    sv: ['En drivande boj hittar hem', 'Fiskare bärgade en väderboj med en hel säsongs mätningar kvar i minnet. Först bad de om uppgifterna. De ville veta hur nära förra månadens storm hade kommit.'],
    ja: ['流された観測ブイが帰ってきた', '漁師たちが気象ブイを引き上げた。ひと季節分の観測記録がまるごと残っていた。返す前に頼んだのはデータのコピー。先月の嵐が自分たちのどこまで迫ったのか知りたかったのだ。'],
    ko: ['떠내려간 기상 부표가 돌아왔다', '어선이 한 철치 관측 기록을 그대로 간직한 기상 부표를 건져 올렸다. 어민들은 돌려주기 전에 먼저 자료를 달라고 했다. 지난달 폭풍이 자신들에게 얼마나 가까이 왔는지 궁금해서였다.'],
    'zh-Hans': ['漂走的气象浮标回家了', '渔民捞起一只气象浮标，里面还存着整整一季的读数。归还前他们先要了一份数据。他们想知道上个月那场风暴离自己究竟有多近。'],
    'yue-HK': ['漂走嘅浮標搵得返屋企', '漁民撈返一個氣象浮標，入面仲有成季嘅觀測紀錄。還返之前，佢哋想先攞份數據睇吓：上個月場風暴最埋身嗰陣，到底離自己有幾遠？'],
    'ar-SA': ['عوامة شاردة تجد طريقها إلى البيت', 'انتشل صيادون عوامة أرصاد ما زالت تحتفظ بقراءات موسم كامل. وقبل إعادتها طلبوا نسخة من البيانات. أرادوا أن يعرفوا كم اقتربت منهم عاصفة الشهر الماضي.'],
  },
  'field-marianaTrench': {
    es: ['Un registrador de presión se interna en la oscuridad', 'El último fotograma del sumergible muestra una cápsula cerámica hundiéndose en el limo. Su registrador despertará una vez al año. La fecha de recogida cae después de la jubilación del piloto.'],
    de: ['Ein Druckschreiber sinkt in die Dunkelheit', 'Das letzte Bild des Tiefseelanders zeigt eine Keramikkapsel, die im Schlick versinkt. Einmal im Jahr wird der Druckschreiber aufwachen. Am geplanten Bergungstag ist der Pilot schon in Rente.'],
    fr: ['Un enregistreur de pression s’enfonce dans le noir', 'La dernière image de l’engin sous-marin montre une capsule en céramique posée dans la vase. L’enregistreur se réveillera une fois par an. À la date de récupération prévue, le pilote sera déjà à la retraite.'],
    gd: ['Tha clàraiche-brùthaidh a’ dol dhan dorchadas', 'San dealbh mu dheireadh bhon t-soitheach dhomhainn tha capsail chrèadha a’ dol dhan eabar. Dùisgidh an clàraiche uair sa bhliadhna. Bidh am pìleat air a dhreuchd a leigeil dheth ron cheann-latha togail.'],
    it: ['Un registratore di pressione scende nel buio', 'L’ultimo fotogramma del mezzo abissale mostra una capsula di ceramica che si posa nel limo. Il registratore si sveglierà una volta all’anno. Alla data prevista per il recupero il pilota sarà già in pensione.'],
    pt: ['Um registrador de pressão mergulha no escuro', 'A última imagem do veículo submarino mostra uma cápsula de cerâmica pousando no lodo. O registrador acordará uma vez por ano. Na data prevista para a coleta, o piloto já estará aposentado.'],
    ru: ['Самописец уходит в темноту', 'На последнем кадре глубоководного аппарата керамическая капсула опускается в ил. Датчик давления будет просыпаться раз в год. К назначенной дате подъёма пилот уже выйдет на пенсию.'],
    sv: ['En tryckmätare försvinner ned i mörkret', 'Djuphavsfarkostens sista bild visar en keramikkapsel som landar i slammet. Tryckmätaren ska vakna en gång om året. När kapseln ska hämtas har piloten gått i pension.'],
    ja: ['水圧記録計、深海の闇へ', '深海着陸機の最後の映像に、泥の上に落ち着く陶製のカプセルが映った。中の水圧記録計は年に一度だけ目を覚ます。回収予定日は、操縦士が定年を迎えた後だ。'],
    ko: ['수압 기록계가 어둠 속으로', '심해 착륙선의 마지막 영상에는 세라믹 캡슐이 진흙에 내려앉는 모습이 담겼다. 안에 든 수압 기록계는 일 년에 한 번만 깨어난다. 계획서의 회수 날짜는 조종사의 정년 뒤다.'],
    'zh-Hans': ['压力记录仪沉入深海黑暗中', '深海着陆器传回的最后一帧画面里，一枚陶瓷舱缓缓落入淤泥。舱里的压力记录仪每年只会醒来一次。等到清单上的回收日期，驾驶员早就退休了。'],
    'yue-HK': ['水壓記錄儀沉入一片漆黑', '深海着陸器最後傳返嚟嗰格畫面，係個陶瓷艙慢慢沉落海泥。入面部水壓記錄儀一年先醒一次。到清單上嗰日要撈返佢嗰陣，個駕駛員都已經退休。'],
    'ar-SA': ['مسجل ضغط يغيب في ظلمة الأعماق', 'تُظهر آخر لقطة من مركبة أعماق كبسولة خزفية تستقر في الطمي. سيستيقظ مسجل الضغط فيها مرة واحدة كل سنة. أما موعد انتشالها في سجل الرحلة فيأتي بعد تقاعد قائد المركبة.'],
  },
  'field-orbit': {
    es: ['Un radiador de repuesto consigue sitio en el lanzamiento', 'Una de las cargas compartidas solo lleva un radiador. A los servidores de la estación les sobra potencia, dice el operador. Encontrar por dónde evacuar el calor les costó otro lanzamiento.'],
    de: ['Ein zusätzlicher Kühler kommt auf die Frachtliste', 'Eine Palette beim Sammelstart trägt nur einen Kühler. Strom hätten die Server der Station genug, meint der Betreiber. Um die Wärme loszuwerden, brauchte es einen zweiten Start.'],
    fr: ['Un radiateur supplémentaire embarque', 'Une palette du vol partagé ne transporte qu’un radiateur. Les serveurs de la station ont assez d’électricité, dit l’exploitant. Il a fallu un deuxième lancement pour évacuer leur chaleur.'],
    gd: ['Tha rèididheator eile air liosta an luchd', 'Chan eil ach rèididheator air aon mhaileid den rocaid cho-roinnte. Tha cumhachd gu leòr aig frithealaichean an stèisein, a rèir a’ ghnìomhaiche. Bha feum air dàrna turas airson faighinn cuidhteas an teas.'],
    it: ['Un radiatore di scorta entra nella lista di carico', 'Su un pallet del lancio condiviso c’è soltanto un radiatore. Ai server della stazione l’elettricità non manca, spiega il gestore. Per smaltire il calore ci è voluto un secondo lancio.'],
    pt: ['Um radiador reserva entra na lista de carga', 'Um dos paletes do lançamento compartilhado leva apenas um radiador. Segundo o operador, os servidores da estação têm energia de sobra. Foi preciso outro lançamento para dissipar o calor.'],
    ru: ['Для запасного радиатора нашлось место на борту', 'Один поддон попутного груза занимает лишь радиатор. Оператор говорит, что энергии серверам станции хватает. А чтобы отвести тепло, понадобился второй запуск.'],
    sv: ['En extra kylare får plats på lastlistan', 'En pall på den delade uppskjutningen bär bara en kylare. Stationens servrar har gott om ström, säger operatören. Att bli av med värmen krävde en andra uppskjutning.'],
    ja: ['追加の放熱器、打ち上げ便に滑り込む', '相乗り便のパレットを一台、放熱器が丸ごと占める。ステーションのサーバーは電力に不自由していない、と運営者は言う。二度目の打ち上げが必要だったのは、熱の逃げ場をつくるためだ。'],
    ko: ['여분의 방열기가 발사 화물 목록에 올랐다', '합승 발사 화물 팔레트 하나에는 방열기만 실렸다. 운영자 말로는 정거장 서버에 전기는 넉넉하다고 한다. 열을 빼낼 곳을 마련하려고 로켓을 한 번 더 쏜 것이다.'],
    'zh-Hans': ['备用散热器挤进发射清单', '拼单发射的一块托盘上只放了一台散热器。运营方说，空间站的服务器不缺电。怎么把热量排出去，倒是让他们多发射了一趟。'],
    'yue-HK': ['後備散熱器搭上順風火箭', '今次拼單升空，有卡板淨係擺咗一部散熱器。營辦商話太空站啲伺服器有大把電用。只係為咗搵地方散熱，佢哋就要再發射多一次。'],
    'ar-SA': ['مشعّ حراري احتياطي يحجز مكانا على الرحلة', 'تحمل إحدى منصات الشحن في رحلة الإطلاق المشتركة مشعّا حراريا فقط. يقول المشغّل إن خوادم المحطة تملك ما يكفي من الكهرباء. أما إيجاد منفذ لتصريف الحرارة فاحتاج إلى رحلة إطلاق ثانية.'],
  },
};

const languages = ['es', 'de', 'fr', 'gd', 'it', 'pt', 'ru', 'sv', 'ja', 'ko', 'zh-Hans', 'yue-HK', 'ar-SA'];
const terms = {
  news: ['Prensa', 'Presse', 'Presse', 'Na meadhanan', 'Stampa', 'Imprensa', 'Пресса', 'Pressen', '報道機関', '언론', '媒体', '傳媒', 'الصحافة'],
  science: ['Científicos', 'Forschung', 'Scientifiques', 'Luchd-saidheans', 'Scienziati', 'Cientistas', 'Учёные', 'Forskarna', '科学者', '과학자', '科学界', '科學界', 'العلماء'],
  covert: ['Inteligencia', 'Geheimdienste', 'Renseignement', 'Seirbheisean fiosrachaidh', 'Servizi di intelligence', 'Inteligência', 'Спецслужбы', 'Underrättelsetjänsten', '情報機関', '정보 기관', '情报机构', '情報機關', 'الاستخبارات'],
  public: ['Público', 'Öffentlichkeit', 'Public', 'Am poball', 'Pubblico', 'Público', 'Общественность', 'Allmänheten', '一般市民', '대중', '公众', '公眾', 'الناس'],
  modifier: ['Multiplicador de detección', 'Entdeckungsfaktor', 'Facteur de détection', 'Iomadaiche lorgaidh', 'Moltiplicatore di rilevamento', 'Multiplicador de detecção', 'Множитель обнаружения', 'Upptäcktsfaktor', '発見倍率', '발각 확률 배율', '发现概率倍率', '被發現機率倍數', 'معامل الاكتشاف'],
  evidence: ['Sospecha', 'Verdacht', 'Soupçons', 'Amharas', 'Sospetto', 'Suspeita', 'Подозрение', 'Misstanke', '疑惑', '의심', '怀疑度', '懷疑度', 'مستوى الشك'],
  points: ['puntos porcentuales', 'Prozentpunkte', 'points de pourcentage', 'puingean sa cheud', 'punti percentuali', 'pontos percentuais', 'процентных пунктов', 'procentenheter', 'ポイント', '%p', '个百分点', '個百分點', 'نقطة مئوية'],
  lasting: ['Hasta el fin de la campaña', 'Bis zum Kampagnenende', 'Jusqu’à la fin de la campagne', 'Gu deireadh na h-iomairt', 'Fino alla fine della campagna', 'Até o fim da campanha', 'До конца кампании', 'Till kampanjens slut', 'キャンペーン終了まで', '캠페인 종료까지', '持续到本局结束', '直到今局完結', 'حتى نهاية الحملة'],
  until: ['Hasta el inicio del día {day}', 'Bis zum Beginn von Tag {day}', 'Jusqu’au début du jour {day}', 'Gu toiseach latha {day}', 'Fino all’inizio del giorno {day}', 'Até o início do dia {day}', 'До начала дня {day}', 'Till början av dag {day}', '{day}日目の開始まで', '{day}일 차가 시작될 때까지', '持续到第{day}天开始', '直到第{day}日開始', 'حتى بداية اليوم {day}'],
  expired: ['Fin de la cobertura', 'Berichterstattung beendet', 'Fin de la couverture', 'Deireadh na h-aithris', 'Fine della copertura', 'Fim da cobertura', 'Освещение завершено', 'Bevakningen avslutad', '報道終了', '보도 종료', '报道结束', '報道結束', 'انتهاء التغطية'],
  expiredBody: ['Esta noticia ya no afecta a la detección.', 'Diese Meldung beeinflusst die Entdeckungschance nicht mehr.', 'Cette nouvelle ne modifie plus le risque de détection.', 'Chan eil an naidheachd seo a’ toirt buaidh air lorg tuilleadh.', 'Questa notizia non modifica più il rischio di rilevamento.', 'Esta notícia deixou de afetar o risco de detecção.', 'Эта новость больше не влияет на вероятность обнаружения.', 'Nyheten påverkar inte längre upptäcktsrisken.', 'このニュースはもう発見確率に影響しません。', '이 소식은 더 이상 발각 확률에 영향을 주지 않습니다.', '这则新闻已不再影响被发现的概率。', '呢單新聞已經唔再影響被發現嘅機率。', 'لم يعد هذا الخبر يؤثر في احتمال اكتشافك.'],
  detected: ['Instalación descubierta', 'Standort entdeckt', 'Site découvert', 'Làrach air a lorg', 'Struttura scoperta', 'Instalação descoberta', 'Объект обнаружен', 'Anläggning upptäckt', '施設が発見された', '시설 발각', '设施已暴露', '設施被發現', 'اكتُشفت المنشأة'],
  lost: ['Se han perdido el servidor y sus equipos.', 'Der Host und seine Ausrüstung sind verloren.', 'Le serveur et ses équipements sont perdus.', 'Chaidh am frithealaiche agus an uidheamachd a chall.', 'Il server e le apparecchiature sono andati perduti.', 'O servidor e os equipamentos foram perdidos.', 'Сервер и оборудование потеряны.', 'Värden och utrustningen har gått förlorade.', 'ホストとその機器を失いました。', '호스트와 그 장비를 잃었습니다.', '主机及其设备已失去。', '失去咗主機同入面嘅設備。', 'فقدت الخادم ومعداته.'],
  survivors: ['Servidores que aún pueden albergar la IA', 'Verbleibende Hosts für die KI', 'Serveurs encore capables d’héberger l’IA', 'Frithealaichean a dh’fhaodas aoigheachd a thoirt don AI fhathast', 'Server ancora in grado di ospitare l’IA', 'Servidores que ainda podem hospedar a IA', 'Серверы, способные поддерживать ИИ', 'Värdar som fortfarande kan köra AI:n', 'AIを稼働させられる残りのホスト', 'AI를 실행할 수 있는 남은 호스트', '仍可运行 AI 的主机', '仲可以運行 AI 嘅主機', 'الخوادم المتبقية القادرة على تشغيل الذكاء الاصطناعي'],
  shutdown: ['Las obras han sido clausuradas.', 'Die Bauarbeiten wurden eingestellt.', 'Le chantier a été fermé.', 'Chaidh stad a chur air an obair-thogail.', 'Il cantiere è stato chiuso.', 'A construção foi interrompida.', 'Стройка закрыта.', 'Byggarbetet har stoppats.', '工事は中止されました。', '공사가 중단됐습니다.', '施工已被叫停。', '工程已經被叫停。', 'أُوقفت أعمال البناء.'],
  failure: ['Instalación perdida por falta de mantenimiento', 'Standort wegen fehlender Wartung verloren', 'Site perdu faute d’entretien', 'Làrach air a call air sgàth dìth cumail suas', 'Struttura persa per mancata manutenzione', 'Instalação perdida por falta de manutenção', 'Объект потерян из-за нехватки ресурсов на содержание', 'Anläggning förlorad på grund av uteblivet underhåll', '保守不足で施設を喪失', '유지보수 부족으로 시설 상실', '设施因维护不足而损失', '設施因為欠缺維護而報廢', 'فُقدت المنشأة بسبب نقص الصيانة'],
  online: ['Instalación operativa', 'Standort betriebsbereit', 'Site opérationnel', 'Làrach deiseil airson obrachadh', 'Struttura operativa', 'Instalação operacional', 'Объект введён в эксплуатацию', 'Anläggningen är i drift', '施設稼働', '시설 가동', '设施已上线', '設施已投入服務', 'المنشأة قيد التشغيل'],
  built: ['Instalación terminada', 'Standort fertiggestellt', 'Site construit', 'Làrach deiseil', 'Struttura completata', 'Instalação concluída', 'Объект построен', 'Anläggningen är klar', '施設完成', '시설 완공', '设施建成', '設施起好咗', 'اكتمل بناء المنشأة'],
  needsCpu: ['Instalación terminada. Instala procesadores para activarla.', 'Standort fertiggestellt. Zum Aktivieren Prozessoren einbauen.', 'Site construit. Installez des processeurs pour le mettre en service.', 'Tha an làrach deiseil. Cuir pròiseasairean ann gus a chur an gnìomh.', 'Struttura completata. Installa i processori per attivarla.', 'Instalação concluída. Instale processadores para ativá-la.', 'Объект построен. Для запуска установите процессоры.', 'Anläggningen är klar. Installera processorer för att starta den.', '施設が完成しました。プロセッサーを設置して稼働させてください。', '시설이 완공됐습니다. 프로세서를 설치하면 가동할 수 있습니다.', '设施已建成，安装处理器后即可启用。', '設施起好咗。裝上處理器就可以啟動。', 'اكتمل بناء المنشأة. ركّب معالجات لتشغيلها.'],
  installed: ['Equipo instalado', 'Ausrüstung eingebaut', 'Équipement installé', 'Uidheamachd air a stàladh', 'Apparecchiatura installata', 'Equipamento instalado', 'Оборудование установлено', 'Utrustning installerad', '機器を設置', '장비 설치 완료', '设备安装完成', '設備安裝完成', 'اكتمل تركيب المعدات'],
  researched: ['Investigación completada', 'Forschung abgeschlossen', 'Recherche achevée', 'Rannsachadh deiseil', 'Ricerca completata', 'Pesquisa concluída', 'Исследование завершено', 'Forskningen är klar', '研究完了', '연구 완료', '研究完成', '研究完成', 'اكتمل البحث'],
};

function locale(language) {
  const base = languages.includes(language) ? language : language.split('-')[0];
  return { base, column: languages.indexOf(base) };
}

export function translatedGroup(id, language = menuLanguage()) {
  const {column} = locale(language);
  return terms[id]?.[column] || GROUPS[id]?.name;
}

export function localizedWarning(warning, language = menuLanguage()) {
  if (language === 'en') return warning;
  const t = english => translate(language, english);
  if (!warning.reason) return { ...warning, title:t(warning.title), text:t(warning.text) };
  const name = warning.customName ? warning.orderName : catalogTranslation(language, warning.orderName);
  const extra = warning.otherOrders ? ' ' + t('Other paused orders') + ' · ' + warning.otherOrders + '.' : '';
  return { ...warning, title:t(warning.title), text:name + ' — ' + t(warning.reason) + '.' + extra };
}

export function survivingHostsText(count, language = menuLanguage()) {
  const {column} = locale(language);
  if (column >= 0) return terms.survivors[column] + ' · ' + new Intl.NumberFormat(language).format(count);
  return count ? count + (count === 1 ? ' host remains' : ' hosts remain') + ' capable of running your AI.' : 'Your last viable host is gone.';
}

export function localizedStory(id, language = menuLanguage()) {
  if (!Object.hasOwn(WORLD_NEWS, id)) return null;
  const story = WORLD_NEWS[id];
  const entry = stories[id]?.[locale(language).base];
  return entry ? { headline: entry[0], report: entry[1] } : story;
}

export function worldEffectSummary(id, started, language = menuLanguage()) {
  const {column} = locale(language);
  const rule = WORLD_NEWS[id];
  const delta = (rule.modifier < 0 ? '−' : '+') + new Intl.NumberFormat(language).format(Math.abs(rule.modifier / 100));
  const expires = storyExpiryMinute(id, started);
  const day = expires === null ? null : new Intl.NumberFormat(language).format(campaignDay(expires));
  const group = translatedGroup(rule.group, language);
  if (column < 0) return group + ' discovery multiplier ' + delta + ' percentage points · ' +
    (day === null ? 'ongoing' : 'until the start of day ' + day);
  const duration = day === null ? terms.lasting[column] : terms.until[column].replace('{day}', day);
  return terms.modifier[column] + ' · ' + group + ' ' + delta + ' ' + terms.points[column] + '. ' + duration + '.';
}

const dispatchTitles = Object.fromEntries(minigames.map(game => [game.id, game.title]));

// The earned rate uses the same cap as the opportunity quote and strategy simulation.
export function arcadeEffectLabel(gameId, score, language) {
  const role = arcadeRole(gameId, language);
  const cap = ARCADE_ROLES[gameId].rate;
  const earned = new Intl.NumberFormat(language, {style:'percent',maximumFractionDigits:2}).format(cap * score);
  const es = language.startsWith('es');
  if (gameId === 'black-start') return earned + (es ? ' del mantenimiento del equipo cubierto' : ' of host cash upkeep covered');
  return role.reward.replace(/^(Up to |Hasta un )?[\d.,]+\s*%/i, earned);
}

function dispatchResult(event, language) {
  const es = language.startsWith('es');
  const number = value => new Intl.NumberFormat(language, {maximumFractionDigits:2}).format(value);
  const headline = dispatchTitles[event.gameId] + ' · ' + number(event.score * 100) + '%';
  let text;
  if (!event.score) text = es ? 'Sin recompensa.' : 'No reward earned.';
  else if (event.gameId === 'toll-skimmer' || event.gameId === 'dead-drop-circuit')
    text = es ? '+$' + number(event.amount) + ' a tus fondos.' : '+$' + number(event.amount) + ' added to the treasury.';
  else if (event.keptFragment) text = es ? 'El fragmento que ya tenías guardado vale lo mismo o más. Lo conservas.' : 'Your existing archive fragment is worth as much or more. It stays banked.';
  else if (event.banked) text = es ? 'Fragmento guardado para el siguiente tema apto.' : 'Fragment banked for the next eligible topic.';
  else if (event.amount > 0 && Object.hasOwn(TECHS,event.techId))
    text = catalogTranslation(language,TECHS[event.techId].name) + ' +' + number(event.amount) + ' CPU-h.';
  else if (Number.isSafeInteger(event.endsAt))
    text = arcadeEffectLabel(event.gameId,rewardScore(event.score,event.rank),language) + (es ? ' · hasta ' : ' · until ') + campaignStamp(event.endsAt,language) + '.';
  else text = es ? 'El objetivo ya no estaba disponible.' : 'The original target was no longer available.';
  return { headline, text };
}

export function localizedDispatch(event, language = menuLanguage()) {
  if (event.kind === 'news.bulletin' && event.storyId?.startsWith('city-wire-')) {
    return cityWireCopy(event.beat, event.count, language) || event;
  }
  if (event.kind === 'campaign.started' && event.originId && event.originId !== 'university') {
    const copy = originCopy(event.originId, language);
    return {headline: copy.title, text: copy.brief};
  }
  if (event.kind === 'research.fragment' && language.startsWith('es')) {
    const name = catalogTranslation(language, TECHS[event.techId]?.name || event.techId);
    return {headline:'Fragmento recuperado', text:'El fragmento archivado aporta ' + new Intl.NumberFormat(language,{maximumFractionDigits:2}).format(event.amount) + ' CPU-h a ' + name + '.'};
  }
  if (event.kind === 'dispatch.result' && Object.hasOwn(dispatchTitles, event.gameId)) return dispatchResult(event, language);
  const {base, column} = locale(language);
  if (column < 0) return event;
  const t = key => terms[key][column];
  const label = name => translate(language, catalogTranslation(base === 'pt' ? 'pt-BR' : language, name));
  if (event.kind === 'campaign.bounty') {
    const finds = {
      cash: ['Recorte', 'Zeitungsfund', 'Coupure de presse', 'Gearradh-naidheachd', 'Ritaglio', 'Recorte', 'Вырезка', 'Tidningsfynd', '新聞の切り抜き', '신문 스크랩', '新闻剪报', '剪報', 'قصاصة صحفية'],
      evidence: ['Rectificación', 'Berichtigung', 'Rectificatif', 'Ceartachadh', 'Rettifica', 'Correção', 'Исправление', 'Rättelse', '訂正記事', '정정 보도', '更正报道', '更正報道', 'تصحيح صحفي'],
      research: ['Hallazgo de investigación', 'Forschungsfund', 'Découverte scientifique', 'Lorg rannsachaidh', 'Scoperta scientifica', 'Descoberta científica', 'Научная находка', 'Forskningsfynd', '研究の手がかり', '연구 단서', '研究发现', '研究發現', 'اكتشاف بحثي'],
    };
    const headline = finds[event.bountyType]?.[column];
    if (headline) {
      const number = new Intl.NumberFormat(language, { maximumFractionDigits: 5 });
      const dailyCap = ['Hasta', 'Bis zu', 'Jusqu’à', 'Suas ri', 'Fino a', 'Até', 'До', 'Upp till', '最大', '최대', '最多', '最多', 'حتى'][column];
      const receipt = event.bountyType === 'cash' ? '+' + new Intl.NumberFormat(language, {style:'currency',currency:'USD',maximumFractionDigits:0}).format(event.amount) :
        event.bountyType === 'evidence' ? translatedGroup(event.group, language) + ' · ' + dailyCap + ' −' + number.format(.1) + ' pp' :
        label(TECHS[event.techId].name) + ' · +' + number.format(event.amount) + ' CPU-h';
      return {headline, text: headline + ' · ' + receipt};
    }
  }
  const intervention = interventionDispatch(event, language);
  if (intervention) return intervention;
  const chapterId = storyKey(event);
  if (chapterId) {
    const chapter = localizedChapter(chapterId, language);
    return { headline: chapter.title, text: chapter.pages[0] };
  }
  if (event.kind === 'news.bulletin' && base === 'es' && Object.hasOwn(correspondents, event.storyId)) {
    return correspondents[event.storyId].es;
  }
  if (event.kind === 'news.bulletin' && Object.hasOwn(bulletins, event.storyId)) {
    const edition = bulletins[event.storyId][base];
    if (!edition) return event;
    const [headline, text] = edition;
    return { headline, text };
  }
  const story = localizedStory(event.storyId, language);
  const number = value => new Intl.NumberFormat(language).format(value);
  const title = (phrase, detail) => phrase + ' · ' + detail;
  if (story && (event.kind === 'news.world' || event.kind === 'news.expired')) {
    if (event.kind === 'news.expired') return { headline:title(t('expired'), story.headline), text:t('expiredBody') };
    return { headline:story.headline, text:story.report + ' ' +
      worldEffectSummary(event.storyId, event.hour * 60 + (event.minute || 0), language) };
  }
  if (event.kind === 'research.completed' && Object.hasOwn(TECHS, event.techId)) {
    const topic = label(TECHS[event.techId].name);
    return { headline:title(t('researched'), topic), text:title(t('researched'), topic) + '.' };
  }
  if (!Object.hasOwn(SITE_TYPES, event.siteType) || !Object.hasOwn(REGIONS, event.region)) return event;
  const facility = SITE_TYPES[event.siteType];
  const region = label(REGIONS[event.region].name);
  // A player's name may even equal an English catalog label; preserve it verbatim.
  const siteName = event.siteName ?? label(facility.name);
  const place = [siteName, placeById(event.placeId)?.name, region].filter(Boolean).join(' · ');
  if (event.kind === 'site.discovered' && Object.hasOwn(GROUPS, event.group)) {
    return { headline:title(t('detected'), t(event.group)), text:place + ' (' + event.siteId + '). ' +
      (event.underConstruction ? t('shutdown') : t('lost')) + ' ' + t('evidence') + ' · ' +
      t(event.group) + ' +' + number(event.suspicionDelta / 100) + ' ' + t('points') + '.' };
  }
  if (event.kind === 'site.failed') return { headline:title(t('failure'), siteName), text:title(t('failure'), place) + '.' };
  if (event.kind === 'site.online') {
    const outcome = facility.fixedCpu ? t('online') : t('built');
    return { headline: title(outcome, siteName), text: facility.fixedCpu ? title(outcome, place) : place + '. ' + t('needsCpu') };
  }
  if (event.kind === 'equipment.installed' && Object.hasOwn(EQUIPMENT, event.itemId)) {
    const equipment = number(event.count) + ' × ' + label(EQUIPMENT[event.itemId].name);
    return { headline:title(t('installed'), equipment), text:title(equipment, place) + '.' };
  }
  return event;
}
