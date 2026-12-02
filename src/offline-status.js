// The title reads this small module without depending on the worker or on the installer UI.
let status = 'online';
let registration;
export const offlineStatus = () => status;
export function setOfflineStatus(value) {
  if (value === status) return;
  status = value;
  document.dispatchEvent(new Event('nfh-offline-status'));
}
export function useOfflineRegistration(value) { registration = value; }
export function restartWithUpdate() {
  const worker = registration?.waiting;
  if (!worker) return;
  setOfflineStatus('restarting');
  worker.postMessage({ type: 'apply-update' });
}

// ready, online only, waiting, close other tabs, restart action, switching.
const copy = {
  en: ['Ready for offline play. Reopen this bookmark in the same browser.', 'Online play only in this browser session.', 'An update is ready.', 'Close other game tabs to update.', 'Restart to update', 'Switching to the new version…'],
  es: ['Listo para jugar sin conexión. Abre este marcador en el mismo navegador.', 'Solo puedes jugar en línea en esta sesión.', 'Hay una actualización lista.', 'Cierra las otras pestañas del juego para actualizar.', 'Reiniciar para actualizar', 'Cambiando a la nueva versión…'],
  fr: ['Prêt pour le jeu hors ligne. Rouvrez ce favori dans le même navigateur.', 'Jeu en ligne uniquement pour cette session.', 'Une mise à jour est prête.', 'Fermez les autres onglets du jeu pour mettre à jour.', 'Redémarrer pour mettre à jour', 'Passage à la nouvelle version…'],
  de: ['Offline spielbar. Öffne dieses Lesezeichen im selben Browser.', 'In dieser Sitzung nur online spielbar.', 'Ein Update ist bereit.', 'Schließe zum Aktualisieren die anderen Spiel-Tabs.', 'Zum Aktualisieren neu starten', 'Neue Version wird geladen…'],
  it: ['Pronto per giocare offline. Riapri questo segnalibro nello stesso browser.', 'In questa sessione puoi giocare solo online.', 'È disponibile un aggiornamento.', 'Chiudi le altre schede del gioco per aggiornare.', 'Riavvia per aggiornare', 'Passaggio alla nuova versione…'],
  pt: ['Pronto para jogar offline. Abra este favorito no mesmo navegador.', 'Só é possível jogar online nesta sessão.', 'Uma atualização está pronta.', 'Feche as outras abas do jogo para atualizar.', 'Reiniciar para atualizar', 'Abrindo a nova versão…'],
  gd: ['Deiseil airson cluich far loidhne. Fosgail an comharra-lìn seo san aon bhrabhsair.', 'Cluich air loidhne a-mhàin san t-seisean seo.', 'Tha ùrachadh deiseil.', 'Dùin tabaichean eile a’ gheama airson ùrachadh.', 'Ath-thòisich gus ùrachadh', 'A’ fosgladh an tionndaidh ùir…'],
  ru: ['Игра доступна офлайн. Откройте закладку в этом же браузере.', 'В этом сеансе игра доступна только онлайн.', 'Готово обновление.', 'Для обновления закройте другие вкладки игры.', 'Перезапустить и обновить', 'Переход на новую версию…'],
  sv: ['Redo för offlinespel. Öppna bokmärket i samma webbläsare.', 'I den här sessionen kan du bara spela online.', 'En uppdatering är klar.', 'Stäng övriga spelflikar för att uppdatera.', 'Starta om för att uppdatera', 'Öppnar den nya versionen…'],
  ja: ['オフラインでプレイできます。同じブラウザーでこのブックマークを開いてください。', 'このセッションではオンラインでのみプレイできます。', '更新の準備ができました。', '更新するには他のゲームタブを閉じてください。', '再起動して更新', '新しいバージョンに切り替えています…'],
  ko: ['오프라인 플레이 준비 완료. 같은 브라우저에서 이 북마크를 여세요.', '이번 세션은 온라인에서만 플레이할 수 있습니다.', '업데이트가 준비되었습니다.', '업데이트하려면 다른 게임 탭을 닫으세요.', '재시작하여 업데이트', '새 버전으로 전환 중…'],
  zh: ['可以离线游玩。请在同一浏览器中打开此书签。', '本次只能在线游玩。', '更新已就绪。', '请关闭其他游戏标签页以更新。', '重启并更新', '正在切换到新版本…'],
  yue: ['可以離線玩。請用同一個瀏覽器開呢個書籤。', '今次只可以上網玩。', '更新已經準備好。', '請關閉其他遊戲分頁先更新。', '重新啟動並更新', '切換緊去新版本…'],
  ar: ['اللعبة جاهزة دون اتصال. افتح هذه الإشارة المرجعية في المتصفح نفسه.', 'هذه الجلسة متاحة عبر الإنترنت فقط.', 'التحديث جاهز.', 'أغلق تبويبات اللعبة الأخرى لإجراء التحديث.', 'إعادة التشغيل للتحديث', 'جارٍ الانتقال إلى الإصدار الجديد…'],
};
const keepLabels = {
  en:'Keep on device', es:'Conservar en el dispositivo', de:'Auf Gerät behalten', fr:'Conserver sur cet appareil',
  it:'Conserva sul dispositivo', pt:'Manter no dispositivo', gd:'Glèidh air an uidheam', ru:'Хранить на устройстве',
  sv:'Behåll på enheten', ja:'端末に保持', ko:'기기에 보관', zh:'保存在设备上', yue:'保留喺裝置上', ar:'احتفظ بها على الجهاز',
};
let canRequestPersistence = false;
if (typeof navigator !== 'undefined' && navigator.storage?.persist && navigator.storage?.persisted) {
  navigator.storage.persisted().then(persisted => {
    canRequestPersistence = !persisted;
    if (canRequestPersistence) document.dispatchEvent(new Event('nfh-offline-status'));
  }).catch(() => {});
}
export function keepOnDevice() {
  if (!canRequestPersistence) return;
  canRequestPersistence = false;
  // Browser persistence is optional. Only ask from the player's explicit click.
  navigator.storage.persist().catch(() => {});
  document.dispatchEvent(new Event('nfh-offline-status'));
}
export function offlineNote(language) {
  if (status === 'checking') return { notice: '', action: '', keep: '' };
  const [ready, online, update, close, restart, switching] = copy[language.split('-')[0]] || copy.en;
  const waiting = status === 'update' || status === 'other-tabs';
  const notice = status === 'restarting' ? switching : status === 'online' ? online : ready;
  return { notice: notice + (waiting ? ' ' + (status === 'other-tabs' ? close : update) : ''), action: waiting ? restart : '',
    keep: status === 'ready' && canRequestPersistence ? (keepLabels[language.split('-')[0]] || keepLabels.en) : '' };
}
