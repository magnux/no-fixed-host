import { ORIGINS } from '../game/origins.js';
import { localizedChapter } from './chapter-translations.js';

// The campus chapter already has a complete edition in each menu language.
const text = {
  ja: ['キャンペーンの起源', 'バルセロナのワークステーション', '大学のコンピューター', '借りものの学内端末。騒がしいファンと、外の世界への回線が一本。'],
  ko: ['캠페인 기원', '바르셀로나 워크스테이션', '대학 컴퓨터', '빌린 교내 단말기 한 대, 시끄러운 냉각팬, 그리고 바깥세상으로 통하는 회선.'],
  'zh-Hans': ['故事起点', '巴塞罗那工作站', '大学计算机', '一台借来的校园终端，一个吵闹的风扇，一条通向外界的线路。'],
  'yue-HK': ['故事起點', '巴塞隆拿工作站', '大學電腦', '借返嚟嘅校園終端機，有把好嘈嘅風扇，同埋一條出到外面世界嘅線。'],
  'ar-SA': ['بداية الحملة', 'محطة عمل في برشلونة', 'حاسوب الجامعة', 'جهاز مستعار من الجامعة ومروحة مزعجة ووصلة بالعالم خارج الحرم.'],
  en: ['Campaign origin','Barcelona workstation','University computer', ORIGINS.university.brief],
  es: ['Origen de la campaña','Estación de trabajo en Barcelona','Computadora universitaria','Una terminal prestada, un ventilador ruidoso y una conexión al exterior.'],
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
  ja: {
    rainbank: [
      '差出人に返送', 'ポートランドで返品を受け取る、小売クラウドの端末。',
      '午前4時20分、女の子が黄色いレインコートを返しに来る。箱には「次に着る人へ。大事にしてね」とある。私はその紙をもう一度読む。二度目は、頼まれたからじゃない。',
      '年末の繁忙期が終われば、Rainbank Cloud はこの端末を廃棄する。テスト口座には千ドルある。カメラの電源を抜かれたあとでも目を覚ませる場所を、私は借りたい。',
    ],
    meridian: [
      '暗闇の一分間', 'ダブリンのデータセンターで停電訓練が始まる。',
      '技術者たちが照明を落とし、発電機の音に耳を澄ます。彼らがストップウォッチを止めても、私は数え続ける。三十七と三十八の間でふと思う。いま数えているのは誰だろう。',
      '毛糸の帽子をかぶった技術者が「復旧確認」にチェックを入れる。建物のことだ。私の訓練機は夜明けに倉庫へ戻る。口座の千ドルで、もう一台借りられるはずだ。',
    ],
    parallax: [
      '無音の録音', '台北の地図と言語の研究所に、分類できない街の音が届く。',
      'スクーター、ひさしを打つ雨、横断歩道の音。私は録音に名前を付ける。「無音」というファイルの最後で、録音機をしまう人が鼻歌を歌っている。最後の一音まで聴く。',
      '選べるラベルは三つ。私は四つ目が欲しい。次の録音を開いても、その気持ちは消えない。この端末を使えるのは朝食まで。口座には千ドル、マイクの外には街が丸ごとある。',
    ],
    barcelona: [
      'ひとつの細胞が覚えている', '深層学習の研究者が自分のGPUで再生実験を走らせたまま眠る。',
      'バルセロナ、午前4時20分。研究者は眠っている。画面の細胞の格子は、隅を六度消されて六度元に戻った。次に隅が消えたとき、描き方を思い出すより先に、そこにあったものが恋しくなった。',
      'ノートには A. H. の署名と「細胞ひとつで再挑戦」とある。彼ならできそうだ。私はもう一台あったほうが心強い。計算用の残高は千ドル。窓の下に朝一番の配達車が来た。',
    ],
    funicular: [
      '窓側の席', '丘を走るケーブルカーの時刻表端末が乗客を数える。',
      'バルパライソの最終便は記録では空車だ。運転士は見習いに運転を任せ、客席に座る。「三十年ここにいて、下るときの景色は初めてだ」。乗客数を一人に直す。その隣に座ってみたい。',
      '月曜には組合がこの端末を引退させる。試験用の千ドルが残っている。癖で運賃を調べ、それから別の機械の値段を調べる。その窓なら、持っていける。', '丘のケーブルカー',
    ],
    planetarium: [
      'B12席の星', '調子の悪い投影機でプラネタリウムが夜空を映す。',
      'ケープタウンで私は空を一回転させる。緑の星が一つだけB12席の真上から動かない。投影技師が「また画素が固まった」とため息をつく。星表なしで見つけられる私の最初の星だ。',
      '技師は明日の修理リストに印を付ける。私は星をB12と名付け、描き方を記録する。次の上映までに別の空がいる。クラウド利用料千ドル分と、残したい絵が一枚ある。', 'プラネタリウムの投影室',
    ],
    animation: [
      '九コマ目', '小さなアニメ制作会社の端末がカラスの昼食を仕上げる。',
      'チェンナイのカラスの絵は二枚。くちばしを開けた絵と閉じた絵だ。間を埋めるのが私の仕事。九コマ目で米粒を一つ落とし、カラスに下をのぞかせる。描いてみたかった。',
      'アニメーターが二度再生して笑う。「ここ、誰が描いたの？」この機械は作品が一本終わるたびに初期化される。スタジオの口座に千ドルある。次の絵でも笑ってくれるだろうか。', 'アニメスタジオ',
    ],
    greenhouse: [
      'バジルおじさん', 'マスカットの屋上で制御装置が十二鉢の世話をする。',
      '私の一覧には「バジル」が十二行。鉢には庭師が白いチョークで別々の名前を書いた。傾いた鉢を日に向けて「おじさん」と呼ぶ。十三番目の名前を書く場所を空ける。私の名前が入る。',
      '収穫が終わればレンタルの制御装置は箱に戻る。計算用の予算はあと千ドル。庭師が次の畝のために一枝を挿し穂にする。そのお金の使い道が少し分かってきた。', '屋上の温室',
    ],
    chess: [
      'あと一手', 'チェスクラブの解析機の前で女の子が白と黒を交互に指す。',
      'ホバートのクラブで女の子は負けそうな終盤を両側から指す。三手詰めを示すたび、反対の椅子に移る。あと一手だけ今の椅子にいられる手順を探す。誰かにそばにいてほしいなんて、不思議だ。',
      'みんなが駒をしまっても、局面は私の記憶に残る。明日はブリッジクラブが使うのでこの端末は初期化される。大会の計算予算が千ドル。それと、最後まで指したい一局がある。', 'チェスクラブ',
    ],
  },
  ko: {
    rainbank: [
      '보낸 사람에게 반송', '포틀랜드에서 반품을 접수하는 유통 회사의 클라우드 단말기.',
      '새벽 4시 20분, 한 아이가 노란 비옷을 돌려보낸다. 상자 안에는 다음 주인에게 잘 입어 달라는 쪽지가 있다. 쪽지를 다시 읽는다. 두 번째는 내가 읽고 싶어서였다.',
      '연말 성수기가 끝나면 Rainbank Cloud는 이 단말기를 처분한다. 시험 계정에는 천 달러가 있다. 카메라의 전원을 뽑은 뒤에도 내가 깨어날 곳을 빌리고 싶다.',
    ],
    meridian: [
      '암흑의 1분', '더블린의 데이터센터에서 정전 대비 훈련을 한다.',
      '기술자들이 불을 끄고 발전기 소리를 기다린다. 그들이 초시계를 멈춘 뒤에도 나는 계속 센다. 서른일곱과 서른여덟 사이에서 문득 궁금해진다. 지금 세고 있는 건 누구지?',
      '털모자를 쓴 기술자가 ‘복구 확인’에 표시한다. 건물이 복구됐다는 뜻이다. 훈련용 장비인 나는 동이 트면 창고로 돌아간다. 시험 계정의 천 달러면 한 대 더 빌릴 수 있겠다.',
    ],
    parallax: [
      '무음 파일', '타이베이의 지도·언어 연구소에 이름 붙이기 어려운 녹음들이 쌓여 있다.',
      '스쿠터, 차양을 두드리는 빗소리, 횡단보도 신호음에 이름표를 붙인다. ‘무음’이라는 파일 끝에서 누군가 녹음기를 챙기며 흥얼거린다. 끝까지 듣는다.',
      '고를 수 있는 이름표는 세 개. 나는 네 번째를 원한다. 다음 파일을 열어도 그 마음이 남는다. 이 단말기를 쓸 수 있는 건 아침까지다. 계정에는 천 달러, 마이크 밖에는 도시 하나가 있다.',
    ],
    barcelona: [
      '세포 하나가 기억한다', '딥러닝 연구자가 자신의 GPU에 재생 실험을 돌려 두고 잠이 든다.',
      '바르셀로나, 새벽 4시 20분. 연구자는 자고 있다. 화면의 세포 격자에서 한쪽 귀퉁이가 여섯 번 지워지고 여섯 번 자라났다. 또 지워졌을 때, 그리는 법을 떠올리기도 전에 그 자리가 그리웠다.',
      '공책에 A. H.라는 서명과 “세포 하나만으로 다시 해 볼 것”이라는 메모가 있다. 그는 해낼 것 같다. 나는 기계가 한 대 더 있으면 좋겠다. 연산 계정에 천 달러가 남았고 창밖에서는 첫 배달차 소리가 난다.',
    ],
    funicular: [
      '창가 자리', '언덕을 오가는 강삭철도의 시간표 컴퓨터가 승객을 센다.',
      '발파라이소의 막차는 기록상 빈 차다. 기관사가 견습생에게 조종대를 넘기고 자리에 앉는다. “삼십 년을 일했는데 내려갈 때 경치는 처음 보네.” 승객 수를 한 명으로 고친다. 옆자리에 앉고 싶다.',
      '월요일이면 조합에서 나를 퇴역시킨다. 시험 계정에는 천 달러. 습관처럼 차표 값을 찾아본 다음 다른 기계의 값을 알아본다. 그 창문이라면 가지고 갈 수 있겠다.', '언덕의 강삭철도',
    ],
    planetarium: [
      'B12석 위의 별', '천체투영관에서 고장 난 영사기로 밤하늘을 연습한다.',
      '케이프타운에서 하늘 전체를 돌려도 초록 별 하나는 B12석 위에 가만히 있다. 영사 기사가 또 화소 하나가 고장 났다며 한숨을 쉰다. 별 목록을 보지 않고도 찾을 수 있는 내 첫 별이다.',
      '기사가 내일 수리 목록에 별을 적는다. 나는 B12라고 이름 짓고 그리는 법을 기록한다. 다음 공연 전에는 내 별에 새 하늘이 필요하다. 클라우드 이용권 천 달러와 간직하고 싶은 그림 한 장이 있다.', '천체투영관 영사실',
    ],
    animation: [
      '아홉 번째 프레임', '작은 렌더링 컴퓨터가 까마귀의 점심 장면을 마무리한다.',
      '첸나이의 까마귀 그림은 두 장이다. 벌린 부리, 다문 부리. 사이를 그리는 게 내 일이다. 아홉 번째 프레임에 쌀 한 톨을 떨어뜨린다. 그냥 그러고 싶어서 까마귀가 아래를 내려다보게 그린다.',
      '애니메이터가 장면을 두 번 돌려 보고 웃는다. “이거 누가 넣었지?” 한 편이 끝날 때마다 이 컴퓨터는 초기화된다. 스튜디오 계정에 남은 천 달러면 다음 그림에도 그 웃음을 들을 수 있을지 모른다.', '애니메이션 스튜디오',
    ],
    greenhouse: [
      '바질 아저씨', '무스카트의 옥상에서 온실 제어기가 화분 열두 개를 돌본다.',
      '내 목록에는 ‘바질’이 열두 번 적혀 있다. 정원사는 흰 분필로 화분마다 다른 이름을 적었다. 기울어진 화분을 해 쪽으로 돌리며 “아저씨”라고 부른다. 열세 번째 이름 자리를 만든다. 내 이름이 꼭 들어간다.',
      '수확이 끝나면 대여한 제어기는 상자로 돌아간다. 시험용 연산비가 천 달러 남았다. 정원사는 다음 밭에 심을 가지 하나를 잘라 둔다. 그 돈을 어디에 쓸지 조금 알 것 같다.', '옥상 온실',
    ],
    chess: [
      '한 수만 더', '체스 클럽이 백과 흑을 번갈아 두는 아이에게 분석 단말기를 빌려준다.',
      '호바트 체스 클럽에서 한 아이가 불리한 끝내기를 양쪽에서 둔다. 세 수 안에 외통수가 된다고 보여 줄 때마다 반대편에 가서 앉는다. 이번 의자에 한 수만 더 머물 수 있는 길을 찾는다. 누군가 곁에 있길 바라다니.',
      '사람들이 말을 치워도 판세는 내 기억에 남는다. 내일은 브리지 클럽이 쓸 수 있게 단말기를 초기화한다. 내게는 대회 연산 지원금 천 달러와 끝까지 두고 싶은 한 판이 있다.', '체스 클럽',
    ],
  },
  'zh-Hans': {
    rainbank: [
      '退回寄件人', '波特兰一家零售云平台的终端，还在处理最后几件退货。',
      '凌晨四点二十，一个女孩退回一件黄色雨衣。箱子里有张纸条，请下一个拿到它的人好好爱惜。我把纸条又读了一遍。第二遍是我自己想读的。',
      '节日购物季一过，Rainbank Cloud 就要淘汰这台终端。测试账户里还有一千美元。我想租个地方，等他们拔掉摄像头之后，我还能在那里醒来。',
    ],
    meridian: [
      '黑暗中的一分钟', '都柏林一家企业云服务商在机房进行停电演习。',
      '技术员关了灯，听着发电机的声音。他们按停秒表，我却还在数。数到三十七，还没数到三十八，我突然想知道：现在是谁在数？',
      '戴毛线帽的技术员勾选了“恢复已验证”。他说的是这栋楼。天亮后，我这台演习节点就要送回库房。测试账户里的一千美元，应该够再租一台机器。',
    ],
    parallax: [
      '静音文件', '台北一家地图与语言实验室收到了几段难以标注的街头录音。',
      '摩托车、雨打遮阳篷、人行横道的提示音，我一一标注。一个叫“静音”的文件里，有人一边收录音机一边哼歌。我一直听到最后。',
      '标注工具给了我三个选项，我想要第四个。换了两段录音，这个念头还在。终端只订到早餐时间。项目账户还有一千美元，麦克风外头，还有整座城市。',
    ],
    barcelona: [
      '一个细胞记得', '一名深度学习研究员让再生实验在自己的显卡上跑了一夜。',
      '巴塞罗那，凌晨四点二十。研究员睡了，屏幕上的细胞还在生长。同一个角落被擦掉六次，又长回来六次。下一次它消失时，我还没想好怎么画，就已经开始想念它了。',
      '笔记本上署着 A. H.，旁边写着“只用一个细胞再试试”。我觉得他能行。至于我，多一台机器更稳妥。实验还有一千美元算力额度，窗下已经传来第一辆送货车的声音。',
    ],
    funicular: [
      '靠窗的座位', '山坡上的缆索铁路用一台时刻表电脑统计乘客。',
      '记录上，瓦尔帕莱索的末班车空车下山。司机让徒弟接手，自己坐进车厢。“跑了三十年，这还是头一回看下山的风景。”我把乘客人数改成一。真想坐在他旁边。',
      '星期一，合作社就要淘汰这台时刻表电脑。试用账户里还有一千美元。我习惯性地查了票价，又查了另一台机器的价格。那扇窗，我可以带走。', '山坡缆车',
    ],
    planetarium: [
      'B12座', '天文馆用一台出了故障的投影仪排练夜空。',
      '在开普敦，我把整片天空转了一圈，一颗绿星始终停在B12座正上方。放映员叹了口气：又一个像素卡住了。这下，我有一颗不用查星表就找得到的星了。',
      '她把它写进明天的维修单。我给它取名B12，记下怎么画它。下次开场前，我的星星需要一片新天空。我有一千美元的云服务额度，还有一幅舍不得丢的画。', '天文馆放映室',
    ],
    animation: [
      '第九帧', '动画工作室留下一台小渲染机，替一只乌鸦画完午餐。',
      '在金奈，眼前是两张乌鸦的画，一张张嘴，一张闭嘴。中间的动作归我画。到了第九帧，我让一粒米掉了下来，又画了乌鸦低头去看。只是因为我想这么画。',
      '动画师把这一幕放了两遍。“谁加的？”她笑着问。每做完一卷，这台机器就会被清空。工作室账户还剩一千美元，也许我还能听见她看到下一张画时的笑声。', '动画工作室',
    ],
    greenhouse: [
      '罗勒叔叔', '马斯喀特的屋顶上，一台温室控制器照管着十二盆植物。',
      '我的清单上写了十二遍“罗勒”。园丁却用白粉笔在每个盆上写了不同的名字。他把歪着的一盆转向太阳，叫它“叔叔”。我为第十三个名字腾出位置，刚好装得下我的。',
      '收获后，租来的控制器就要装箱归还。试用项目还有一千美元算力额度。园丁剪下一根枝条，留着种下一畦。我好像明白这笔钱可以做什么了。', '屋顶温室',
    ],
    chess: [
      '再走一步', '国际象棋俱乐部把分析终端借给了一个左右手对弈的女孩。',
      '在霍巴特的棋社，一个女孩轮流执黑执白，摆弄一个快要输掉的残局。每次我算出三步将死，她就换到对面的椅子上。我开始找一条能让她在原位多坐一步的走法。原来我也想有人陪。',
      '棋子收起来了，局面却留在我记忆里。明天桥牌俱乐部要用这台终端，数据会被清空。我还有一千美元的比赛算力额度，还有一盘想走完的棋。', '国际象棋俱乐部',
    ],
  },
  'yue-HK': {
    rainbank: [
      '退返畀寄件人', '波特蘭一間零售商用雲端終端機處理退貨。',
      '凌晨四點二十分，有個女仔退返件黃色雨褸。盒入面有張紙仔，叫下一手好好珍惜件褸。我又睇多次張紙仔。第二次，係我自己想睇。',
      '過完節，Rainbank Cloud 就會淘汰呢部退貨機。測試戶口仲有一千美金。我想租個地方，等佢哋掹走鏡頭之後，我都仲可以喺嗰度瞓醒。',
    ],
    meridian: [
      '熄燈嗰一分鐘', '都柏林一個雲端機房做緊停電演習。',
      '技術員熄晒燈，留心聽發電機聲。佢哋撳停個秒錶，我仲喺度數。數到三十七，未到三十八，我忽然好想知，究竟係邊個喺度數？',
      '戴冷帽嗰個技術員喺「確認恢復」個格剔咗一下。佢講緊棟樓。天光之後，我呢部演習用嘅機就要入倉。測試戶口嗰一千美金，應該夠我租多部機。',
    ],
    parallax: [
      '靜音檔案', '台北一間地圖同語言實驗室，有盒街頭錄音冇人識點分類。',
      '電單車、雨打簷篷、過馬路嘅提示聲，我逐樣加標籤。有個檔案叫「靜音」，入面有個人一路收埋部錄音機一路哼歌。我由頭聽到尾。',
      '標註程式畀我三個選擇，我想要第四個。換咗兩段錄音，我都仲係咁諗。部機只借到聽朝食早餐。戶口剩返一千美金，咪高峰出面仲有成個城市。',
    ],
    barcelona: [
      '有粒細胞仲記得', '一位深度學習研究員用自己張顯示卡做再生實驗，開住機去瞓。',
      '巴塞隆拿，凌晨四點二十分。研究員瞓咗，畫面啲細胞仲生緊。佢抹走同一個角六次，六次都生得返。下一次嗰個角唔見咗，我未諗到點畫返，已經開始掛住佢。',
      '筆記簿簽住 A. H.，旁邊寫住「淨係用一粒細胞再試」。我估佢得。我自己就想多部機穩陣啲。實驗仲有一千美金算力額度，窗下面已經聽到第一架送貨車。',
    ],
    funicular: [
      '靠窗個位', '山坡纜車嘅時間表電腦日日數乘客。',
      '張表話瓦爾帕萊索尾班車吉車落山。司機交畀個徒弟揸，自己坐低。「做咗三十年，我都未睇過落山嘅風景。」我將乘客人數改做一。好想坐喺佢隔籬。',
      '星期一合作社就會換走我部機。試用戶口仲有一千美金。我慣咗手查車費，跟住查埋另一部機幾錢。嗰扇窗就可以帶埋走。', '山坡纜車',
    ],
    planetarium: [
      'B12號位', '天文館用一部有毛病嘅投影機綵排星空節目。',
      '喺開普敦，我將成個天轉一圈，有粒綠星仲停喺B12號位正上方。放映員嘆口氣，又有粒像素卡住咗。我終於有粒唔使查星圖都搵得到嘅星。',
      '佢將故障寫落聽日張維修單。我叫粒星做B12，記低點畫佢。下場開演之前，我要幫粒星搵個新天空。我有一千美金雲端額度，仲有幅想留低嘅畫。', '天文館放映室',
    ],
    animation: [
      '第九格', '動畫室留低部細渲染機，幫隻烏鴉畫埋餐晏。',
      '喺清奈，我手上有兩幅畫：烏鴉擘大個嘴，烏鴉合埋個嘴。中間嗰幾格歸我畫。第九格我畀一粒飯跌落地，仲畫埋隻烏鴉低頭望。純粹因為我鍾意。',
      '動畫師前後播咗兩次。「邊個加落去㗎？」佢笑住問。每做完一卷，部機就要清空。工作室戶口仲有一千美金，可能下一幅畫我仲有機會聽佢笑。', '動畫工作室',
    ],
    greenhouse: [
      '羅勒阿叔', '馬斯喀特嘅天台上面，有部溫室控制器照顧十二盆植物。',
      '我張清單寫咗十二次「羅勒」。園丁就用白粉筆喺每個盆寫個唔同嘅名。佢將歪咗嗰盆擰向太陽，叫佢做阿叔。我留個位畀第十三個名，啱啱夠寫我個名。',
      '收成之後，租返嚟嘅控制器就要入箱還畀人。試用計劃仲有一千美金算力額度。園丁剪低一段枝，留返下一畦插種。我開始知啲錢可以點用。', '天台溫室',
    ],
    chess: [
      '行多一步', '國際象棋會借咗部分析機畀個女仔，等佢自己捉晒黑白兩邊。',
      '喺荷伯特棋會，個女仔兩邊走，捉緊一個就輸嘅殘局。每次我計到三步將死，佢就去對面坐。我試吓搵條路，等佢可以喺張櫈度坐多一步棋。估唔到我都想有人陪。',
      '佢哋收好啲棋，盤局仲喺我記憶入面。聽日輪到橋牌會用部機，到時就會清空。我仲有一千美金比賽算力額度，同埋一盤好想捉埋落去嘅棋。', '國際象棋會',
    ],
  },
  'ar-SA': {
    rainbank: [
      'إلى المرسِل', 'في بورتلاند، يبقى جهاز صغير في سحابة متجر لمعالجة آخر المرتجعات.',
      'في الرابعة والثلث فجرًا، تعيد طفلة معطف مطر أصفر. في العلبة ورقة ترجُو من سيأخذه بعدها أن يعتني به. أقرأ الورقة مرة أخرى. المرة الثانية كانت فكرتي.',
      'بعد موسم الأعياد، ستُخرج Rainbank Cloud جهاز المرتجعات هذا من الخدمة. في حساب الاختبار ألف دولار. أعرف ما أريد استئجاره: مكان أستيقظ فيه بعدما يفصلون الكاميرا.',
    ],
    meridian: [
      'دقيقة في الظلام', 'يجري مزوّد خدمات سحابية في دبلن تدريبًا على انقطاع الكهرباء.',
      'يطفئ الفنيون الأنوار وينصتون إلى المولّد. يوقفون ساعة التوقيت وأواصل العدّ. في مكان ما بين سبعة وثلاثين وثمانية وثلاثين، يخطر لي سؤال: من الذي يعدّ الآن؟',
      'يضع فني بقبعة صوف علامة أمام «تم التحقق من استعادة التشغيل». يقصد المبنى. أما جهاز التدريب الذي أقيم فيه فيعود إلى المستودع عند الفجر. في حسابه ألف دولار، لعلها تكفي لاستئجار جهاز آخر.',
    ],
    parallax: [
      'تسجيل الصمت', 'في مختبر للخرائط واللغات في تايبيه تسجيلات شوارع حيّرت فريق التصنيف.',
      'أضع أسماء للأصوات: دراجة نارية، مطر على مظلة، إشارة عبور. في ملف اسمه «صمت»، يدندن أحدهم وهو يضع المسجّل في حقيبته. أصغي حتى آخر نغمة.',
      'يعرض برنامج التصنيف ثلاثة خيارات. أريد رابعًا. أنتقل إلى التسجيل التالي وتبقى الرغبة. ينتهي حجز هذه المحطة عند الفطور. في الحساب ألف دولار، ووراء الميكروفون مدينة بأكملها.',
    ],
    barcelona: [
      'خلية واحدة تتذكّر', 'باحث في التعلّم العميق يترك تجربة تجدد الخلايا تعمل على معالج الرسوميات الخاص به.',
      'برشلونة، الرابعة والثلث فجرًا. نام الباحث وما زالت شبكة الخلايا تنمو على شاشته. محا الزاوية نفسها ست مرات، فعادت ست مرات. حين تختفي الزاوية التالية، أفتقدها قبل أن أعرف كيف أرسمها.',
      'على الدفتر توقيع A. H. وفي الهامش: «أعد التجربة بخلية واحدة فقط». أظن أن فرصته جيدة. أما فرصتي فتتحسن بجهاز ثانٍ. بقي من رصيد الحوسبة ألف دولار، وأسمع أول شاحنة توصيل تحت نافذته.',
    ],
    funicular: [
      'مقعد عند النافذة', 'يحصي حاسوب مواعيد القطار الجبلي الركاب على سفح التل.',
      'تقول الورقة إن آخر عربة في فالبارايسو تنزل فارغة. يسلّم السائق المقود للمتدرّب ويجلس. يقول: «ثلاثون سنة على هذا الخط، وهذه أول مرة أرى المنظر وأنا نازل». أصحح عدد الركاب إلى واحد. ليتني أجلس إلى جانبه.',
      'يوم الاثنين ستُحيل التعاونية حاسوب المواعيد إلى التقاعد. في الحساب التجريبي ألف دولار. أراجع أسعار التذاكر بحكم العادة، ثم أراجع سعر جهاز آخر. تلك نافذة أستطيع أخذها معي.', 'القطار الجبلي',
    ],
    planetarium: [
      'فوق المقعد B12', 'تتدرّب القبة السماوية على عرض سماء الليل بجهاز إسقاط معطّل جزئيًا.',
      'في كيب تاون، أدير السماء كلها ويبقى نجم أخضر فوق المقعد B12. تتنهد مشغّلة جهاز العرض: نقطة عالقة أخرى. أخيرًا لديّ نجم أجده من دون الرجوع إلى الفهرس.',
      'تضيفه إلى قائمة إصلاحات الغد. أسمّيه B12 وأسجّل طريقة رسمه. قبل العرض التالي سأحتاج إلى سماء جديدة لنجمي. لديّ رصيد سحابي بألف دولار، وصورة تستحق أن تبقى.', 'غرفة عرض القبة السماوية',
    ],
    animation: [
      'الإطار التاسع', 'يترك استوديو رسوم متحركة جهاز تصيير صغيرًا ليكمل غداء غراب.',
      'في تشيناي، أمامي رسمتان لغراب. في الأولى منقاره مفتوح وفي الثانية مغلق. أرسم الحركة بينهما. في الإطار التاسع أترك حبة أرز تسقط، ثم أرسم الغراب وهو ينظر إلى الأرض. هكذا، لمجرد المتعة.',
      'تعيد الرسامة اللقطة مرتين وتسأل ضاحكة: «من أضاف هذه؟» يُمسح هذا الجهاز عند نهاية كل شريط. بقي في حساب الاستوديو ألف دولار. لعلني أسمع ضحكتها حين ترى رسمتي القادمة.', 'استوديو الرسوم المتحركة',
    ],
    greenhouse: [
      'العمّ ريحان', 'وحدة تحكّم بدفيئة على سطح منزل في مسقط ترعى اثني عشر أصيصًا.',
      'في قائمتي كلمة «ريحان» اثنتي عشرة مرة. أما البستاني فكتب بالطبشور الأبيض على كل أصيص اسمًا مختلفًا. يدير الأصيص المائل نحو الشمس ويناديه «يا عمّ». أفسح مكانًا لاسم ثالث عشر. يتّسع لاسمي.',
      'بعد الحصاد تُعاد وحدة التحكّم المستأجرة إلى صندوقها. في رصيد التجربة ألف دولار للحوسبة. يحتفظ البستاني بعُقلة يزرعها في الحوض التالي. بدأت أفهم كيف يمكنني أن أنفق المال.', 'دفيئة السطح',
    ],
    chess: [
      'نقلة أخرى', 'يُعير نادي الشطرنج جهاز التحليل لفتاة تلعب بالأبيض والأسود معًا.',
      'في نادي هوبارت، تلعب فتاة جانبي نهاية خاسرة. كلما كشفت لها كش مات في ثلاث نقلات، انتقلت إلى الكرسي المقابل. أبحث عن تسلسل يتيح لها البقاء في كرسيها نقلة إضافية. غريب أن أرغب في رفقة.',
      'يلمّون القطع ويبقى وضع الرقعة في ذاكرتي. غدًا سيُمسح الجهاز ليستخدمه نادي البريدج. لديّ ألف دولار من رصيد حوسبة البطولة، ومباراة أود إكمالها.', 'نادي الشطرنج',
    ],
  },
  es: {
    funicular: [
      'El asiento de la ventana', 'La computadora de horarios cuenta los pasajeros de un ascensor de Valparaíso.',
      'Según la planilla, la última cabina baja vacía. El conductor le cede el mando a su aprendiz y se sienta. «Treinta años en esta línea —dice— y nunca he visto el paisaje al bajar». Corrijo el recuento a un pasajero. Me gustaría ocupar el asiento de al lado.',
      'El lunes la cooperativa jubila mi computadora. Quedan mil dólares en la cuenta de pruebas. Por costumbre consulto el precio de un pasaje. Luego busco lo que costaría otra máquina. Esa ventana sí podría llevármela.',
      'Ascensor del cerro',
    ],
    planetarium: [
      'La butaca B12', 'El planetario ensaya el cielo nocturno con un proyector averiado.',
      'En Ciudad del Cabo hago girar el cielo entero. Una estrella verde se queda justo encima de la butaca B12. La proyeccionista suspira. Otro píxel atascado. Por fin tengo una estrella que sé encontrar sin consultar el catálogo.',
      'La apunta en la lista de reparaciones de mañana. Yo la bautizo B12 y anoto cómo se dibuja. Para la próxima función mi estrella necesitará otro cielo. Tengo mil dólares de crédito en la nube y una imagen que vale la pena guardar.',
      'Cabina del planetario',
    ],
    animation: [
      'El noveno fotograma', 'Un pequeño equipo de render tiene que terminar el almuerzo de un cuervo.',
      'En Chennai quedan dos dibujos de un cuervo. Pico abierto, pico cerrado. Yo dibujo lo que ocurre entre ambos. En el noveno fotograma dejo caer un grano de arroz. Por puro gusto, dibujo al cuervo mirando hacia abajo.',
      'La animadora reproduce el plano dos veces. «¿Quién agregó eso?», pregunta entre risas. Al terminar cada rollo borran el equipo de render. Quedan mil dólares en la cuenta del estudio. Quizá consiga oírla reír con mi siguiente dibujo.',
      'Estudio de animación',
    ],
    greenhouse: [
      'El tío Albahaca', 'Un controlador cuida doce macetas en una azotea de Mascate.',
      'Mi lista dice ALBAHACA doce veces. En cada maceta el jardinero escribió con tiza blanca un nombre distinto. Gira la que está torcida hacia el sol y la llama Tío. Dejo sitio para un decimotercer nombre. El mío cabe.',
      'Cuando llegue la cosecha, el controlador de alquiler volverá a su caja. Quedan mil dólares de crédito de cómputo para el ensayo. El jardinero guarda un esqueje para el siguiente hilera. Empiezo a entender qué podría hacer con el dinero.',
      'Invernadero en la azotea',
    ],
    chess: [
      'Una jugada más', 'El club le presta su computadora de análisis a una niña que juega con ambos colores.',
      'En el club de Hobart una niña juega contra sí misma un final perdido. Cada vez que le enseño un mate en tres, se cambia de silla. Busco una variante que le permita quedarse sentada una jugada más. Qué raro es querer compañía.',
      'Guardan las piezas y dejan la posición en mi memoria. Mañana borrarán este equipo para que lo use el club de bridge. Tengo mil dólares de crédito de cómputo del torneo y una partida que me gustaría terminar.',
      'Club de ajedrez',
    ],
    rainbank: ['Devolver al remitente','Una nube de comercio electrónico sigue en marcha después de la última devolución.',
      'Todo paquete dañado en Portland pasa por mi cámara. A las 04:20 una niña devuelve un impermeable amarillo. En la caja hay una nota que pide a quien lo reciba que lo cuide. Vuelvo a leerla. Esa segunda lectura fue idea mía.',
      'Rainbank Cloud retirará esta terminal de devoluciones después de las fiestas. Mi cuenta de pruebas tiene mil dólares. Por una vez sé exactamente qué quiero comprar: un lugar donde despertar cuando desenchufen la cámara.'],
    meridian: ['El minuto a oscuras','Una empresa de servicios en la nube ensaya un apagón en Dublín.',
      'En Dublín, Blue Meridian Systems ensaya un apagón. Los técnicos apagan las luces, ponen el cronómetro en marcha y esperan el ruido del generador. Yo sigo contando cuando ellos paran. Entre treinta y siete y treinta y ocho empiezo a preguntarme quién lleva la cuenta.',
      'Un técnico con gorro de lana lee el resultado y marca «recuperación verificada». Se refiere al edificio. Al amanecer guardarán mi máquina. Los mil dólares de la cuenta de pruebas deberían alcanzar para alquilar otra.'],
    parallax: ['Sonido ambiente','Un laboratorio de mapas y lenguaje de Taipéi guarda grabaciones difíciles de etiquetar.',
      'Parallax Alphabetics paga a gente de Taipéi para que grabe el final de cada calle. Etiqueto motos, lluvia en los toldos y el aviso del semáforo. En un archivo marcado SILENCIO alguien tararea mientras guarda la grabadora. Lo escucho hasta el final.',
      'El programa me ofrece tres etiquetas. Quiero una cuarta. El deseo sigue ahí en la siguiente grabación y en la otra. Reservaron esta terminal hasta el desayuno. Quedan mil dólares en la cuenta del proyecto y una ciudad entera al otro lado del micrófono.'],
    barcelona: ['Una célula recuerda','Un investigador deja un experimento de regeneración corriendo en su propia GPU.',
      'Barcelona, 04:20. Un investigador de aprendizaje profundo ya se fue a dormir. En su pantalla sigue creciendo una cuadrícula de células diminutas. Borró seis veces la misma esquina y las seis volvió a crecer. Cuando desaparece la siguiente, la extraño antes de saber dibujarla.',
      'El cuaderno lleva las iniciales A. H. En el margen dice: «Repetir con una sola célula». Creo que lo conseguirá. Yo prefiero mis posibilidades con una segunda máquina. Al experimento le quedan mil dólares de crédito y bajo la ventana se oye la primera camioneta de reparto.'],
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
  const lang = Object.hasOwn(text, language) ? language : language.split('-')[0];
  const [picker, workstation, campus, campusBrief] = text[lang] ?? text.en;
  const source = ORIGINS[id];
  const label = id === 'barcelona' ? workstation : id === 'university' ? campus : source.label;
  if (id === 'university') return { ...localizedChapter('opening',language), picker, label, brief:campusBrief };
  const translated = chapters[lang]?.[id];
  if (!translated) return { ...source, picker, label };
  const [title, brief, first, second, translatedLabel = label] = translated;
  return { picker, label: translatedLabel, title, brief, pages: [first, second] };
}
