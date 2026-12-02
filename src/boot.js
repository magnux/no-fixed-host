import { offlineStatus, setOfflineStatus, useOfflineRegistration } from './offline-status.js';

const panel = document.getElementById('offline-install');
const message = panel.querySelector('p');
const bar = panel.querySelector('progress');
const amount = panel.querySelector('output');
const retry = panel.querySelector('[data-install-retry]');
const online = panel.querySelector('[data-install-online]');
const workerURL = new URL('./sw.js', document.baseURI).href;
const installerCopy = {
  en: ['Installing No Fixed Host', 'Downloading the game and all minigames for offline play.', 'Play online instead', 'Resume download', 'The download stopped. Reconnect or free some space, then resume.', 'The game could not open. Reconnect and try again.'],
  es: ['Instalando No Fixed Host', 'Descargando el juego y los minijuegos para jugar sin conexión.', 'Jugar en línea', 'Reanudar descarga', 'La descarga se detuvo. Vuelve a conectarte o libera espacio y reanúdala.', 'No se pudo abrir el juego. Vuelve a conectarte e inténtalo de nuevo.'],
  de: ['No Fixed Host wird installiert', 'Spiel und Minispiele werden für das Offline-Spiel heruntergeladen.', 'Online spielen', 'Download fortsetzen', 'Download unterbrochen. Stelle die Verbindung wieder her oder schaffe Speicherplatz.', 'Das Spiel konnte nicht geöffnet werden. Prüfe die Verbindung und versuche es erneut.'],
  fr: ['Installation de No Fixed Host', 'Téléchargement du jeu et des mini-jeux pour jouer hors ligne.', 'Jouer en ligne', 'Reprendre', 'Téléchargement interrompu. Reconnectez-vous ou libérez de l’espace, puis reprenez.', 'Impossible d’ouvrir le jeu. Reconnectez-vous et réessayez.'],
  it: ['Installazione di No Fixed Host', 'Download del gioco e dei minigiochi per giocare offline.', 'Gioca online', 'Riprendi download', 'Download interrotto. Riconnettiti o libera spazio, poi riprendi.', 'Impossibile aprire il gioco. Riconnettiti e riprova.'],
  pt: ['Instalando No Fixed Host', 'Baixando o jogo e os minijogos para jogar offline.', 'Jogar online', 'Retomar download', 'Download interrompido. Reconecte ou libere espaço para continuar.', 'Não foi possível abrir o jogo. Reconecte e tente novamente.'],
  gd: ['A’ stàladh No Fixed Host', 'A’ luchdadh a-nuas a’ gheama agus nam meanbh-gheamannan airson cluich far loidhne.', 'Cluich air loidhne', 'Lean air an luchdadh a-nuas', 'Sguir an luchdadh a-nuas. Ceangail a-rithist no dèan àite bàn.', 'Cha deach an geama fhosgladh. Ceangail a-rithist is feuch a-rithist.'],
  ru: ['Установка No Fixed Host', 'Загрузка игры и мини-игр для игры офлайн.', 'Играть онлайн', 'Продолжить загрузку', 'Загрузка остановлена. Подключитесь к сети или освободите место.', 'Не удалось открыть игру. Подключитесь к сети и попробуйте снова.'],
  sv: ['Installerar No Fixed Host', 'Hämtar spelet och minispelen för offlinespel.', 'Spela online', 'Återuppta hämtningen', 'Hämtningen avbröts. Anslut igen eller frigör utrymme.', 'Kunde inte öppna spelet. Anslut igen och försök på nytt.'],
  ja: ['No Fixed Host をインストール中', 'オフラインプレイ用にゲームとミニゲームをダウンロードしています。', 'オンラインで遊ぶ', 'ダウンロードを再開', 'ダウンロードが止まりました。再接続するか空き容量を確保し、再開してください。', 'ゲームを開けませんでした。再接続してやり直してください。'],
  ko: ['No Fixed Host 설치 중', '오프라인 플레이를 위해 게임과 미니게임을 다운로드합니다.', '온라인으로 플레이', '다운로드 재개', '다운로드가 중지되었습니다. 다시 연결하거나 공간을 확보한 뒤 재개하세요.', '게임을 열 수 없습니다. 다시 연결한 뒤 시도하세요.'],
  zh: ['正在安装 No Fixed Host', '正在下载游戏及所有小游戏，供离线游玩。', '在线游玩', '继续下载', '下载已停止。请重新联网或释放空间，然后继续。', '无法打开游戏。请重新联网后重试。'],
  yue: ['正在安裝 No Fixed Host', '下載緊遊戲同所有小遊戲，方便離線玩。', '上網玩', '繼續下載', '下載停咗。請重新連線或者騰出空間，再繼續。', '開唔到遊戲。請重新連線再試。'],
  ar: ['جارٍ تثبيت No Fixed Host', 'يجري تنزيل اللعبة والألعاب المصغرة للعب دون اتصال.', 'اللعب عبر الإنترنت', 'استئناف التنزيل', 'توقف التنزيل. أعد الاتصال أو وفر بعض المساحة ثم استأنفه.', 'تعذر فتح اللعبة. أعد الاتصال وحاول مجددًا.'],
};
const browserLocale = navigator.language.toLowerCase();
const lang = /^(yue|zh-hk|zh-hant-hk)/.test(browserLocale) ? 'yue' : browserLocale.split('-')[0];
const [heading, downloading, playOnline, resume, stopped, loadError] = installerCopy[lang] || installerCopy.en;
panel.lang = installerCopy[lang] ? lang : 'en';
panel.dir = lang === 'ar' ? 'rtl' : 'ltr';
panel.querySelector('h1').textContent = heading;
online.textContent = playOnline;
retry.textContent = resume;
let launched = false;
let registration;

async function launch() {
  if (launched) return;
  launched = true;
  try {
    await import('./game-entry.js');
    panel.hidden = true;
  } catch {
    // Includes an online-only launch on a broken connection.
    launched = false;
    panel.hidden = false;
    message.textContent = loadError;
    retry.hidden = false;
  }
}
function controlsPage() {
  return navigator.serviceWorker?.controller?.scriptURL === workerURL;
}
function failed() {
  if (launched || controlsPage()) return;
  panel.hidden = false;
  bar.hidden = true;
  amount.textContent = '';
  message.textContent = stopped;
  retry.hidden = false;
}
function watchWorker(worker) {
  if (!worker) return;
  const changed = () => {
    if (worker.state === 'installed' && controlsPage()) setOfflineStatus('update');
    if (worker.state === 'redundant' && !registration?.active) failed();
  };
  worker.addEventListener('statechange', changed);
  if (!controlsPage()) worker.postMessage({ type: 'progress' });
  changed();
}
async function install() {
  if (!controlsPage()) {
    panel.hidden = false;
    retry.hidden = true;
    bar.hidden = false;
    message.textContent = downloading;
  }
  try {
    const next = await navigator.serviceWorker.register(workerURL, { scope: './', updateViaCache: 'none' });
    if (registration !== next) {
      registration = next;
      useOfflineRegistration(next);
      next.addEventListener('updatefound', () => watchWorker(next.installing));
    }
    if (next.waiting && controlsPage()) setOfflineStatus('update');
    if (next.installing) watchWorker(next.installing);
    if (!controlsPage() && next.active && !next.installing) {
      await navigator.serviceWorker.ready;
      if (!controlsPage()) location.reload();
    }
    // Ordinary registration need not revalidate a previously registered script immediately.
    if (!next.installing && !next.waiting) await next.update();
  } catch { failed(); }
}
retry.addEventListener('click', () => controlsPage() ? location.reload() : install());
online.addEventListener('click', launch);

if (!import.meta.env.PROD || !window.isSecureContext || !('serviceWorker' in navigator) || !('caches' in window)) {
  launch();
} else {
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.source?.scriptURL !== workerURL || event.data?.source !== 'nfh-offline') return;
    const { type, loaded, total } = event.data;
    if (type === 'progress' && !launched && !controlsPage() && total > 0) {
      bar.max = total;
      bar.value = Math.min(loaded, total);
      amount.textContent = new Intl.NumberFormat(navigator.language, { style:'percent' }).format(bar.value / total);
    } else if (type === 'other-tabs') {
      setOfflineStatus('other-tabs');
    } else if (type === 'ready' && ['checking', 'online'].includes(offlineStatus())) {
      setOfflineStatus('ready');
    } else if (type === 'missing') {
      setOfflineStatus('online');
    } else if (type === 'failed') failed();
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!controlsPage()) return;
    if (!launched || offlineStatus() === 'restarting') location.reload();
    else setOfflineStatus('ready');
  });
  if (controlsPage()) {
    setOfflineStatus('checking');
    navigator.serviceWorker.controller.postMessage({ type: 'check' });
    launch();
  }
  install();
}
