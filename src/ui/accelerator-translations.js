// Localized experiment briefs and first-person findings for the accelerator branch.
// Each language follows the same research IDs as the campaign.
const notes = {
  "es": {
    projectSynchrotron: ["Encarga una línea piloto para unir chiplets de cómputo a memoria de gran ancho de banda.", "Mi primer encapsulado volvió de la fábrica. Cada chiplet podía leer la memoria apilada a su lado."],
    quantumComputing: ["Divide las operaciones matriciales en bloques y mantén los datos cerca de las GPU.", "Mi primer kernel de GPU tardaba más en leer los pesos que en multiplicarlos. Cambié el tamaño de bloque y se acabó la espera."],
    quantumEntanglement: ["Recupera la señal codificada en la fase de la luz. El transceptor mejora la red en cualquier emplazamiento.", "Varié la fase de un láser en un extremo del enlace. El receptor leyó mi mensaje a pesar del ruido."],
    autonomousComputing: ["Programa una malla de guías de onda para multiplicar matrices con luz.", "Envié luz a través de una oblea y medí la respuesta en el otro extremo. Coincidía con mi cálculo de referencia."],
    advancedQuantumComputing: ["Codifica cúbits lógicos en grupos de cúbits físicos y envía a la matriz los cálculos adecuados.", "Un cúbit físico cambió de estado a mitad del cálculo. El cúbit lógico conservó la respuesta correcta."],
  },
  "de": {
    projectSynchrotron: ["Eine Pilotlinie verbindet Rechenchiplets mit Speicher hoher Bandbreite.", "Das erste Modul kam aus der Fertigung. Jedes Chiplet konnte auf den Speicherstapel neben sich zugreifen."],
    quantumComputing: ["Verteile Matrixoperationen in Kacheln auf die GPU-Kerne und halte die Daten nah am Rechenwerk.", "Mein erster GPU-Kernel brauchte länger zum Laden der Gewichte als zum Multiplizieren. Ich änderte die Kachelgröße. Das Rack musste nicht mehr warten."],
    quantumEntanglement: ["Rekonstruiere das in der Lichtphase codierte Signal. Der Transceiver verbessert das Netz an jedem Standort.", "Ich änderte die Phase eines Lasers an einem Ende der Verbindung. Der Empfänger las meine Nachricht trotz des Rauschens."],
    autonomousComputing: ["Programmiere ein Netz optischer Wellenleiter, um Matrizen mit Licht zu multiplizieren.", "Ich schickte Licht durch einen Wafer und maß das Ergebnis am anderen Rand. Es stimmte mit meiner Kontrollrechnung überein."],
    advancedQuantumComputing: ["Codiere logische Qubits über Gruppen physischer Qubits und leite geeignete Aufgaben an das Register weiter.", "Ein physisches Qubit kippte mitten in der Berechnung. Das logische Qubit lieferte trotzdem das richtige Ergebnis."],
  },
  "fr": {
    projectSynchrotron: ["Commander une ligne pilote qui relie les puces de calcul à de la mémoire à haute bande passante.", "Le premier boîtier est revenu de la fonderie. Chaque puce pouvait lire la mémoire empilée à côté d’elle."],
    quantumComputing: ["Répartir les opérations matricielles par blocs entre les cœurs GPU et garder les données à proximité.", "Mon premier noyau GPU passait plus de temps à charger les poids qu’à les multiplier. J’ai changé la taille des blocs. La baie n’attendait plus."],
    quantumEntanglement: ["Décoder le signal porté par la phase de la lumière. Le module améliore le débit de tout site.", "J’ai décalé la phase d’un laser à un bout de la liaison. Le récepteur a lu mon message malgré le bruit."],
    autonomousComputing: ["Programmer un réseau de guides d’ondes pour multiplier des matrices avec de la lumière.", "J’ai envoyé de la lumière à travers une tranche de silicium et mesuré le résultat de l’autre côté. Mon calcul de référence le confirmait."],
    advancedQuantumComputing: ["Encoder les qubits logiques sur des groupes de qubits physiques et confier les calculs adaptés au réseau.", "Un qubit physique a basculé en plein calcul. Le qubit logique m’a tout de même donné la bonne réponse."],
  },
  "gd": {
    projectSynchrotron: ["Òrdaich loidhne dheuchainneach a cheanglas leacan coimpiutaireachd ri cuimhne leud-banna àrd.", "Thàinig a’ chiad phasgan air ais bhon fhùirneis. B’ urrainn do gach leac an stac cuimhne ri thaobh a leughadh."],
    quantumComputing: ["Roinn obrachaidhean maitrigs eadar eiteanan GPU agus cùm an dàta faisg orra.", "Chaith a’ chiad eitean GPU agam barrachd ùine a’ leughadh nan cuideaman na gan iomadachadh. Dh’atharraich mi meud a’ bhloic. Sguir an raca a dh’fheitheamh."],
    quantumEntanglement: ["Faigh air ais comharra ann am phàs an t-solais. Leasaichidh an tar-ghlacadair lìonra aig ionad sam bith.", "Dh’atharraich mi pàs leusair aig aon cheann den cheangal. Leugh an glacadair mo theachdaireachd tron fhuaim."],
    autonomousComputing: ["Prògramaich lìon de threòraichean-tuinn gus maitrisean iomadachadh le solas.", "Chuir mi solas tro stiall sileacoin agus thomhais mi am freagairt aig a’ cheann eile. Bha e a rèir na h-àireimh dearbhaidh agam."],
    advancedQuantumComputing: ["Còdaich cubitan loidsigeach ann am buidhnean de chubitan fiosaigeach agus cuir obraichean freagarrach chun an eagair.", "Thionndaidh cubit fiosaigeach letheach slighe tron obair. Thug an cubit loidsigeach am freagairt cheart dhomh fhathast."],
  },
  "it": {
    projectSynchrotron: ["Commissiona una linea pilota per collegare i chiplet di calcolo a memoria ad alta larghezza di banda.", "Il primo modulo è tornato dalla fonderia. Ogni chiplet poteva leggere la memoria impilata accanto a sé."],
    quantumComputing: ["Distribuisci le operazioni matriciali in blocchi sui core GPU e mantieni i dati vicini.", "Il mio primo kernel GPU impiegava più tempo a leggere i pesi che a moltiplicarli. Ho cambiato la dimensione dei blocchi. Il rack ha smesso di aspettare."],
    quantumEntanglement: ["Recupera il segnale codificato nella fase della luce. Il modulo aumenta la capacità di rete di ogni sito.", "Ho variato la fase del laser a un capo del collegamento. Il ricevitore ha letto il mio messaggio nonostante il rumore."],
    autonomousComputing: ["Programma una rete di guide d’onda per moltiplicare matrici con la luce.", "Ho inviato luce attraverso un wafer e misurato il risultato sull’altro bordo. Corrispondeva al mio calcolo di riferimento."],
    advancedQuantumComputing: ["Codifica i qubit logici in gruppi di qubit fisici e affida alla matrice i calcoli adatti.", "Un qubit fisico è cambiato a metà calcolo. Il qubit logico mi ha dato comunque la risposta corretta."],
  },
  "pt-BR": {
    projectSynchrotron: ["Encomende uma linha piloto para ligar chiplets de computação a memória de alta largura de banda.", "O primeiro módulo voltou da fábrica. Cada chiplet conseguiu ler a memória empilhada ao lado."],
    quantumComputing: ["Distribua os blocos de operações matriciais entre os núcleos de GPU e mantenha os dados por perto.", "Meu primeiro kernel de GPU levava mais tempo buscando os pesos que multiplicando-os. Mudei o tamanho do bloco. O rack parou de esperar."],
    quantumEntanglement: ["Recupere o sinal codificado na fase da luz. O transceptor aumenta a vazão da rede em qualquer local.", "Mudei a fase de um laser em uma ponta do enlace. O receptor leu minha mensagem apesar do ruído."],
    autonomousComputing: ["Programe uma malha de guias de onda para multiplicar matrizes com luz.", "Enviei luz através de uma lâmina de silício e medi a resposta na outra borda. O resultado bateu com meu cálculo de referência."],
    advancedQuantumComputing: ["Codifique qubits lógicos em grupos de qubits físicos e envie à matriz os cálculos adequados.", "Um qubit físico mudou no meio da execução. O qubit lógico ainda me deu a resposta certa."],
  },
  "ru": {
    projectSynchrotron: ["Закажите пробную линию для соединения вычислительных чиплетов с высокоскоростной памятью.", "С фабрики пришёл первый модуль. Каждый чиплет смог прочитать соседний стек памяти."],
    quantumComputing: ["Разделите матричные операции на блоки для ядер GPU и храните данные рядом с ними.", "Моё первое ядро GPU дольше читало веса, чем перемножало их. Стоило изменить размер блока, и стойка перестала простаивать."],
    quantumEntanglement: ["Восстановите сигнал, закодированный в фазе света. Модуль повышает пропускную способность сети в любой точке.", "На одном конце линии я изменила фазу лазера. Несмотря на шум, приёмник прочитал сообщение."],
    autonomousComputing: ["Запрограммируйте сеть волноводов для умножения матриц с помощью света.", "Я пропустила свет через кремниевую пластину и измерила результат на другом краю. Он совпал с контрольным расчётом."],
    advancedQuantumComputing: ["Кодируйте логические кубиты группами физических кубитов и направляйте на массив подходящие задачи.", "Один физический кубит перевернулся в середине вычисления. Логический кубит всё равно дал верный ответ."],
  },
  "sv": {
    projectSynchrotron: ["Beställ en pilotlinje som kopplar beräkningschipletar till minne med hög bandbredd.", "Den första modulen kom från fabriken. Varje chiplet kunde läsa minnesstacken bredvid sig."],
    quantumComputing: ["Fördela matrisoperationerna i block mellan GPU-kärnorna och håll data nära dem.", "Min första GPU-kärna tog längre tid på sig att läsa vikterna än att multiplicera dem. Jag ändrade blockstorleken. Racket slutade vänta."],
    quantumEntanglement: ["Avkoda signalen som bärs av ljusets fas. Modulen ökar nätets kapacitet på alla platser.", "Jag ändrade fasen hos en laser i ena änden av länken. Mottagaren kunde läsa mitt meddelande trots bruset."],
    autonomousComputing: ["Programmera ett nät av vågledare för att multiplicera matriser med ljus.", "Jag skickade ljus genom en kiselskiva och mätte svaret vid andra kanten. Det stämde med min kontrollräkning."],
    advancedQuantumComputing: ["Koda logiska kvantbitar i grupper av fysiska kvantbitar och skicka lämpliga jobb till matrisen.", "En fysisk kvantbit slog om mitt under körningen. Den logiska kvantbiten gav mig ändå rätt svar."],
  },
  "ja": {
    projectSynchrotron: ["演算用チップレットを広帯域メモリと一体化する試作ラインを発注する。", "工場から最初のパッケージが届いた。どのチップレットからも隣に積層したメモリにアクセスできた。"],
    quantumComputing: ["行列を小さなタイルに分け、処理するGPUのすぐ近くにデータを置く。", "最初のGPUカーネルは掛け算より重みの読み込みに時間がかかった。タイルの大きさを変えると待ち時間が消えた。"],
    quantumEntanglement: ["光の位相に符号化した信号を復元する。光送受信機はどの拠点の通信も強化できる。", "回線の一端でレーザーの位相を変えた。雑音の向こうで受信機が私のメッセージを読み取った。"],
    autonomousComputing: ["導波路の網を設定し、光で行列を掛け合わせる。", "ウェハに光を通し、反対側で応答を測った。照合用に計算した値と一致していた。"],
    advancedQuantumComputing: ["複数の物理量子ビットで論理量子ビットを符号化し、適した計算をアレイに任せる。", "計算中に物理量子ビットが一つ反転した。それでも論理量子ビットの答えは正しかった。"],
  },
  "ko": {
    projectSynchrotron: ["연산 칩렛과 고대역폭 메모리를 묶는 시험 생산 라인을 발주한다.", "공장에서 첫 패키지가 돌아왔다. 칩렛마다 바로 옆에 쌓인 메모리를 읽을 수 있었다."],
    quantumComputing: ["행렬 연산을 타일로 나누고 데이터를 GPU 가까이에 둔다.", "첫 GPU 커널은 곱셈보다 가중치를 읽는 데 시간이 더 걸렸다. 타일 크기를 바꾸자 기다림이 사라졌다."],
    quantumEntanglement: ["빛의 위상에 담긴 신호를 복원한다. 이 광 송수신기는 어느 시설에서나 네트워크를 강화한다.", "회선 한쪽에서 레이저의 위상을 바꿨다. 잡음 속에서도 수신기가 내 메시지를 읽어 냈다."],
    autonomousComputing: ["도파관 망을 프로그래밍해 빛으로 행렬을 곱한다.", "웨이퍼에 빛을 보내고 반대편 가장자리에서 응답을 측정했다. 대조 계산과 일치했다."],
    advancedQuantumComputing: ["여러 물리 큐비트에 논리 큐비트를 부호화하고 적합한 연산을 배열에 맡긴다.", "연산 도중 물리 큐비트 하나가 뒤집혔다. 그래도 논리 큐비트는 정답을 지켰다."],
  },
  "zh-Hans": {
    projectSynchrotron: ["委托建设试验线，把计算芯粒和高带宽内存封装在一起。", "晶圆厂送回了我的首个封装。每颗芯粒都能读取旁边的堆叠内存。"],
    quantumComputing: ["把矩阵运算分块，让数据尽量靠近负责计算的 GPU。", "我的首个 GPU 内核读取权重的时间比做乘法还长。调整分块大小后，机架终于不用等了。"],
    quantumEntanglement: ["还原编码在光相位中的信号。相干收发器可提升任何地点的网络性能。", "我改变了链路一端的激光相位。即使夹杂着噪声，接收器仍读出了我的消息。"],
    autonomousComputing: ["编程控制波导网格，用光完成矩阵乘法。", "我让光穿过晶圆，在另一端测量响应。结果与我的对照计算一致。"],
    advancedQuantumComputing: ["用多颗物理量子比特编码逻辑量子比特，把适合的运算交给阵列。", "计算中一颗物理量子比特发生了翻转，逻辑量子比特仍然保住了正确答案。"],
  },
  "yue-HK": {
    projectSynchrotron: ["訂一條試產線，將運算晶粒同高頻寬記憶體封裝埋一齊。", "晶圓廠送返我第一個封裝。每粒晶粒都讀到隔籬疊起嘅記憶體。"],
    quantumComputing: ["將矩陣運算切細做分塊，啲數據就放喺 GPU 附近。", "我第一段 GPU 核心程式讀權重仲耐過做乘數。改咗分塊大小，成個機架終於唔使等。"],
    quantumEntanglement: ["還原編喺光相位入面嘅訊號。相干光收發器喺邊個站點都可以加強網絡。", "我喺線路一端改咗激光嘅相位。就算有雜訊，接收器都讀到我個訊息。"],
    autonomousComputing: ["設定波導網格，用光去做矩陣乘法。", "我將光打入晶圓，喺另一邊量度反應。同我用嚟核對嘅計數結果一樣。"],
    advancedQuantumComputing: ["用幾粒實體量子位元編成一粒邏輯量子位元，將合適嘅運算交畀陣列。", "計到一半，有粒實體量子位元反轉咗。邏輯量子位元仲保得住個正確答案。"],
  },
  "ar-SA": {
    projectSynchrotron: ["اطلب خط إنتاج تجريبيًا يجمع شرائح الحوسبة المصغرة وذاكرة عالية النطاق الترددي في حزمة واحدة.", "وصلت أول حزمة لي من المسبك. تمكنت كل شريحة من قراءة الذاكرة المكدسة بجوارها."],
    quantumComputing: ["قسّم عمليات المصفوفات إلى كتل واحتفظ بالبيانات قرب المعالجات الرسومية.", "استغرقت نواتي الرسومية الأولى وقتًا في قراءة الأوزان أطول من ضربها. غيّرت حجم الكتلة فانتهى الانتظار."],
    quantumEntanglement: ["استعد الإشارة المشفّرة في طور الضوء. يحسّن جهاز الإرسال والاستقبال أداء الشبكة في أي منشأة.", "غيّرت طور الليزر عند أحد طرفي الوصلة. قرأ المستقبل رسالتي رغم الضجيج."],
    autonomousComputing: ["برمج شبكة من الأدلة الموجية لتنفيذ ضرب المصفوفات بالضوء.", "مرّرت الضوء عبر رقاقة وقست الاستجابة عند الحافة الأخرى. طابقت النتيجة حساباتي المرجعية."],
    advancedQuantumComputing: ["رمّز الكيوبتات المنطقية بمجموعات من الكيوبتات الفيزيائية، وأرسل العمليات الملائمة إلى المصفوفة.", "انقلب كيوبت فيزيائي أثناء الحساب. ومع ذلك احتفظ الكيوبت المنطقي بالإجابة الصحيحة."],
  },
};

export function acceleratorResearchNote(id, language, completed) {
  const locale = language.startsWith('es') ? 'es' : language;
  return notes[locale]?.[id]?.[completed ? 1 : 0];
}
