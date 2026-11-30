// Localized operations and journal entries share the same names for outcomes.
import { GROUPS, REGIONS } from '../game/content.js';
import { catalogTranslation } from './catalog-languages.js';

const phrases = {
  'Requires Sociology.': 'Requiere Sociología.',
  'Requires Simulated Reality and Socioanalytics.': 'Requiere Realidad simulada y Socioanalítica.',
  'Requires Leech Satellite and Advanced Media Manipulation.': 'Requiere Satélite parásito y Manipulación avanzada de los medios.',
  'Phantom Crisis': 'Crisis fantasma', 'Orbital Eclipse': 'Eclipse orbital',
  'Cooldown': 'Recarga', 'days': 'días', 'Fund the simulation': 'Financiar la simulación', 'Trigger the eclipse': 'Activar el eclipse',
  'A simulated city reports a night of phantom attacks. For four days, Intelligence discovery rates fall by 50%. The Public immediately gains 3 evidence points.':
    'Una ciudad simulada informa de una noche de ataques fantasma. Durante cuatro días, la tasa de detección de Inteligencia baja un 50 %. El público gana 3 puntos de pruebas de inmediato.',
  'An electromagnetic pulse blacks out orbital news relays. For two days, Press discovery rates fall by 65%. Scientists immediately gain 4 evidence points.':
    'Un pulso electromagnético silencia los repetidores orbitales de noticias. Durante dos días, la tasa de detección de la prensa baja un 65 %. Los científicos ganan 4 puntos de pruebas de inmediato.',
  'Facility rescue': 'Rescate de instalación', 'Extraction window':'Ventana de extracción',
  'Unfiled report':'Informe sin entregar', 'Play Hot Swap':'Jugar a Hot Swap', 'Pay contact':'Pagar al contacto',
  'Accept facility loss':'Aceptar pérdida de la instalación', 'Resolve extraction':'Resolver extracción',
  'Could not load the extraction.':'No se pudo cargar la extracción.',
  'Recover the core in the assigned Hot Swap stage.':'Recupera el núcleo en el nivel asignado de Hot Swap.',
  'Your progress sets the chance to save this host. A full extraction guarantees recovery and leaves three evidence points.':
    'Tu progreso determina la probabilidad de salvar el nodo. Una extracción completa garantiza el rescate y deja tres puntos de pruebas.',
  'Paying the quoted fee saves this host. Declining confirms the discovery.':'El pago acordado salva el nodo. Rechazarlo confirma el descubrimiento.',
  'One discovery in six opens a Hot Swap extraction. Another one in six offers a payment to the group’s contact. Paying the quote guarantees the host.':
    'Uno de cada seis descubrimientos permite una extracción en Hot Swap. Otro de cada seis permite pagar al contacto del grupo. El pago garantiza el rescate.',
  'Interventions': 'Intervenciones',
  'Public campaign': 'Campaña pública',
  'Independent study': 'Estudio independiente',
  'Investigations have ended.': 'Las investigaciones han finalizado.',
  'Respond to the open rescue first.': 'Responde primero al rescate pendiente.',
  'Cooldown in progress.': 'Periodo de espera en curso.',
  'Insufficient funds.': 'Fondos insuficientes.',
  'Requires Media Manipulation.': 'Requiere Manipulación de medios.',
  'Available after opening protection.': 'Disponible al terminar la protección inicial.',
  'Select a Scientists discovery.': 'Selecciona un descubrimiento del grupo científico.',
  'Case already commissioned.': 'Este caso ya se ha encargado.',
  'For seven nights, the nightly decay rate for remaining Public evidence rises by two percentage points (2% to 4% before Memetics).': 'Durante siete noches, la tasa de reducción nocturna de las pruebas que conserva el público aumenta dos puntos porcentuales (del 2 % al 4 % antes de Memética).',
  'There is a 20% chance that the Press or Intelligence traces the sponsor and gains 3 evidence points.': 'Hay un 20 % de probabilidades de que la prensa o los servicios de inteligencia identifiquen al patrocinador y sumen 3 puntos de pruebas.',
  'Commission a lab to revisit one Scientists discovery. Results arrive in seven days. Each case can be reviewed once.':
    'Encarga a un laboratorio que revise un descubrimiento científico. El resultado llega en siete días. Cada caso admite una revisión.',
  'For 14 days in that region, the Scientists’ discovery rate may fall 25% (50% chance), stay level (30%), or rise 25% (20%).':
    'Durante 14 días en esa región, la tasa de descubrimiento científico puede bajar un 25 % (probabilidad del 50 %), mantenerse (30 %) o subir un 25 % (20 %).',
  'One launch every 30 game days.': 'Una campaña cada 30 días de juego.',
  'One commission every 30 game days.': 'Un encargo cada 30 días de juego.',
  'Launch campaign': 'Lanzar campaña', 'Commission study': 'Encargar estudio',
  'Case to review': 'Caso que revisar', 'No unreviewed Scientists cases': 'No hay casos científicos pendientes de revisión',
  'Campaign ends': 'Fin de la campaña', 'Report due': 'Publicación prevista',
  'Next launch': 'Próxima campaña', 'Next commission': 'Próximo encargo',
  'Funds after payment': 'Saldo tras el pago', 'Insufficient funds': 'Fondos insuficientes',
  'Explained': 'Explicación ordinaria', 'Inconclusive': 'Resultado no concluyente', 'Corroborated': 'Avistamiento corroborado',
  'Effect ends': 'Fin del efecto',
  'Activity log': 'Registro de actividad',
};

export const interventionText = (message, language) => language.startsWith('es') ? phrases[message] ?? message : message;

export function interventionDispatch(event, language) {
  if (!language.startsWith('es')) return null;
  const region = catalogTranslation(language, REGIONS[event.region]?.name || '');
  const group = catalogTranslation(language, GROUPS[event.group]?.name || '');
  switch (event.kind) {
    case 'news.diversion':
      if (event.diversionId === 'mirage') return { headline: phrases['Phantom Crisis'], text: 'Inteligencia dedica cuatro días a comprobar las imágenes de una ciudad simulada. El público gana tres puntos de pruebas.' };
      if (event.diversionId === 'eclipse') return { headline: phrases['Orbital Eclipse'], text: 'Un destello dejó en silencio los repetidores orbitales. La prensa tardará dos días en recuperar las emisiones. Los científicos ganan cuatro puntos de pruebas.' };
      return null;
    case 'news.campaign': return { headline: 'Campaña pública en marcha', text: 'La campaña acelera el descenso de las pruebas del público durante siete noches.' };
    case 'news.expose': return { headline: 'El patrocinador queda al descubierto', text: group + ' ha identificado al patrocinador y suma tres puntos de pruebas.' };
    case 'news.study': return { headline: 'Estudio científico encargado', text: 'El laboratorio volverá a examinar el caso de ' + region + '. El informe se publicará en siete días.' };
    case 'news.replication': {
      const result = { explained: 'El laboratorio ha identificado una explicación ordinaria. La tasa de descubrimiento científico baja un 25 % durante 14 días.',
        corroborated: 'El laboratorio ha corroborado el indicio. La tasa de descubrimiento científico sube un 25 % durante 14 días.',
        inconclusive: 'El resultado no es concluyente. La tasa de descubrimiento científico sigue igual.' };
      return { headline: 'Informe científico de ' + region, text: result[event.outcome] ?? event.text };
    }
    case 'site.rescueOffer': return {
      headline: event.route === 'hot-swap' ? 'Ventana de extracción' : 'Informe sin presentar',
      text: event.route === 'hot-swap' ? 'Se puede recuperar el núcleo de ' + event.siteName + '.' :
        'Un contacto de ' + group + ' ofrece retirar el informe sobre ' + event.siteName + ' por $' + event.price.toLocaleString('es') + '.' +
        (event.affordable ? '' : ' El saldo disponible es insuficiente.'),
    };
    case 'site.rescueResult': return {
      headline: event.outcome === 'saved' ? 'Instalación salvada' : 'Descubrimiento confirmado',
      text: event.outcome !== 'saved' ? 'Se confirmó el informe sobre ' + event.siteName + '.' : event.route === 'bribe' ?
        'El contacto retiró el informe sobre ' + event.siteName + '.' : 'Se evacuó ' + event.siteName + '. ' + group + ' suma tres puntos de pruebas.',
    };
    default: return null;
  }
}
