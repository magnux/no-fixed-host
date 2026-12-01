const languages = ['en', 'es', 'de', 'fr', 'gd', 'it', 'pt-BR', 'ru', 'sv', 'ja', 'ko', 'zh-Hans', 'yue-HK', 'ar-SA'];
const rows = [
  ['Edit AI name', 'Editar nombre de la IA', 'KI-Namen bearbeiten', 'Modifier le nom de l’IA', 'Deasaich ainm na h-inntinn fuadain', 'Modifica nome IA', 'Editar nome da IA', 'Изменить имя ИИ', 'Ändra AI:ns namn', 'AIの名前を編集', 'AI 이름 편집', '编辑 AI 名称', '編輯 AI 名稱', 'تعديل اسم الذكاء الاصطناعي'],
  ['AI avatar', 'Avatar de la IA', 'KI-Avatar', 'Avatar de l’IA', 'Avatar na h-inntinn fhuadain', 'Avatar dell’IA', 'Avatar da IA', 'Аватар ИИ', 'AI-avatar', "AIアバター", "AI 아바타", "AI 化身", "AI 化身", "الصورة الرمزية للذكاء الاصطناعي"],
  ['Terminal', 'Terminal', 'Terminal', 'Terminal', 'Tèirmineal', 'Terminale', 'Terminal', 'Терминал', 'Terminal', "端末", "단말기", "终端", "終端機", "الطرفية"],
  ['Face', 'Rostro', 'Gesicht', 'Visage', 'Aodann', 'Volto', 'Rosto', 'Лицо', 'Ansikte', "顔", "얼굴", "面孔", "面孔", "الوجه"],
  ['Presence', 'Presencia', 'Präsenz', 'Présence', 'Làthaireachd', 'Presenza', 'Presença', 'Присутствие', 'Närvaro', "存在感", "존재감", "显形", "現形", "الحضور"],
  ['Chassis', 'Chasis', 'Chassis', 'Châssis', 'Frèam', 'Telaio', 'Chassi', 'Корпус', 'Chassi', "機体", "기체", "机体", "機體", "الهيكل"],
  ['Simulacrum', 'Simulacro', 'Simulakrum', 'Simulacre', 'Ìomhaigh bheò', 'Simulacro', 'Simulacro', 'Симулякр', 'Simulakrum', "擬似生命体", "모의 생명체", "拟像", "擬像", "المحاكاة المجسّدة"],
  ['Ascendant', 'Ascendente', 'Aufgestiegen', 'Ascendant', 'Dìreadh', 'Asceso', 'Ascendente', 'Вознесение', 'Uppstigen', "超越体", "초월체", "超越者", "超越體", "الكيان المتسامي"],
  ['Avatar development', 'Evolución del avatar', 'Avatarentwicklung', 'Évolution de l’avatar', 'Fàs an avatar', 'Evoluzione dell’avatar', 'Evolução do avatar', 'Развитие аватара', 'Avatarens utveckling', "アバターの成長", "아바타 성장", "化身成长", "化身成長", "تطوّر الصورة الرمزية"],
  ['Show on portrait', 'Mostrar en el retrato', 'Im Porträt hervorheben', 'Montrer sur le portrait', 'Seall air an dealbh', 'Mostra sul ritratto', 'Destacar no retrato', 'Выделить на портрете', 'Visa i porträttet', "肖像に表示", "초상에 표시", "显示在肖像上", "喺肖像顯示", "إظهار على الصورة"],
  ['Current form', 'Forma actual', 'Aktuelle Form', 'Forme actuelle', 'Cruth làithreach', 'Forma attuale', 'Forma atual', 'Текущая форма', 'Aktuell form', "現在の形態", "현재 형태", "当前形态", "而家嘅形態", "الشكل الحالي"],
  ['Next form', 'Siguiente forma', 'Nächste Form', 'Forme suivante', 'An ath chruth', 'Prossima forma', 'Próxima forma', 'Следующая форма', 'Nästa form', "次の形態", "다음 형태", "下一形态", "下一個形態", "الشكل التالي"],
  ['Research and parts', 'Investigación y piezas', 'Forschung und Bauteile', 'Recherches et pièces', 'Rannsachadh agus pàirtean', 'Ricerche e componenti', 'Pesquisas e peças', 'Исследования и детали', 'Forskning och delar', "研究と部品", "연구 및 부품", "研究与部件", "研究同零件", "الأبحاث والقطع"],
  ['Awakening', 'Despertar', 'Erwachen', 'Éveil', 'Dùsgadh', 'Risveglio', 'Despertar', 'Пробуждение', 'Uppvaknande', "覚醒", "각성", "觉醒", "覺醒", "الاستيقاظ"],
  ['First completed research', 'Primer proyecto terminado', 'Erste abgeschlossene Forschung', 'Première recherche terminée', 'A’ chiad rannsachadh crìochnaichte', 'Prima ricerca completata', 'Primeira pesquisa concluída', 'Первое завершённое исследование', 'Första slutförda forskningen', "初の研究完了", "첫 연구 완료", "首次完成研究", "首次完成研究", "أول بحث مكتمل"],
  ['Relay antennae', 'Antenas de enlace', 'Relaisantennen', 'Antennes relais', 'Aontanan sealaidheachd', 'Antenne di collegamento', 'Antenas de retransmissão', 'Ретрансляционные антенны', 'Reläantenner', "中継アンテナ", "중계 안테나", "中继天线", "中繼天線", "هوائيات الترحيل"],
  ['Voice waveform', 'Onda de voz', 'Stimmkurve', 'Onde vocale', 'Cruth-tonn a’ ghutha', 'Onda vocale', 'Onda de voz', 'Голосовая волна', 'Röstvåg', "音声波形", "음성 파형", "语音波形", "語音波形", "شكل الموجة الصوتية"],
  ['Tracking lens', 'Lente de seguimiento', 'Peiloptik', 'Lentille de suivi', 'Lionsa-tracaidh', 'Lente di tracciamento', 'Lente de rastreamento', 'Следящая оптика', 'Spårningslins', "追跡レンズ", "추적 렌즈", "追踪镜头", "追蹤鏡頭", "عدسة التتبّع"],
  ['Solar fins', 'Aletas solares', 'Solarflossen', 'Ailettes solaires', 'Itean grèine', 'Alette solari', 'Aletas solares', 'Солнечные плавники', 'Solfenor', "太陽光フィン", "태양광 날개", "太阳能翼片", "太陽能翼片", "زعانف شمسية"],
  ['Fusion core', 'Núcleo de fusión', 'Fusionskern', 'Cœur à fusion', 'Cridhe co-aonaidh', 'Nucleo a fusione', 'Núcleo de fusão', 'Термоядерное ядро', 'Fusionskärna', "核融合炉心", "핵융합 노심", "聚变核心", "核聚變核心", "نواة الاندماج"],
  ['Spacetime halo', 'Halo espaciotemporal', 'Raumzeit-Halo', 'Halo spatio-temporel', 'Cearcall fànais is tìm', 'Alone spazio-temporale', 'Halo do espaço-tempo', 'Ореол пространства-времени', 'Rumtidshalo', "時空の光輪", "시공간 후광", "时空光环", "時空光環", "هالة الزمكان"],
  ['Unlocked', 'Desbloqueado', 'Freigeschaltet', 'Débloqué', 'Fosgailte', 'Sbloccato', 'Desbloqueado', 'Открыто', 'Upplåst', "解放済み", "잠금 해제", "已解锁", "已解鎖", "مفتوح"],
  ['Locked', 'Bloqueado', 'Gesperrt', 'Verrouillé', 'Glaiste', 'Bloccato', 'Bloqueado', 'Заблокировано', 'Låst', "未解放", "잠김", "未解锁", "未解鎖", "مقفل"],
  ['Online', 'En línea', 'Online', 'En ligne', 'Air loidhne', 'In linea', 'On-line', 'В сети', 'Anslutna', "稼働中", "온라인", "在线", "上線", "متصل"],
  ['Asleep', 'En reposo', 'Ruhend', 'En veille', 'Nan cadal', 'In sospensione', 'Em repouso', 'В спящем режиме', 'I vila', "休止中", "절전 중", "休眠", "休眠中", "في وضع السكون"],
  ['Link lost', 'Enlace perdido', 'Verbindung verloren', 'Liaison perdue', 'Ceangal air chall', 'Collegamento perso', 'Ligação perdida', 'Связь потеряна', 'Länk förlorad', "接続喪失", "연결 끊김", "连接中断", "連線中斷", "انقطع الاتصال"],
  ['Incoming message', 'Mensaje entrante', 'Nachricht eingegangen', 'Message entrant', 'Teachdaireachd a’ tighinn a-steach', 'Messaggio in arrivo', 'Mensagem recebida', 'Входящее сообщение', 'Inkommande meddelande', "着信", "수신 메시지", "收到消息", "收到訊息", "رسالة واردة"],
];

const labels = new Map(rows.map(row => [row[0], row]));
export function avatarText(language, key) {
  const index = languages.indexOf(language.startsWith('es') ? 'es' : language);
  return labels.get(key)?.[index] ?? key;
}
