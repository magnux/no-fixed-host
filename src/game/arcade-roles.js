// Campaign eligibility and caps use the same IDs as the tester catalog.
const categories = {
  money: ['Money', 'Dinero'],
  research: ['Research', 'Investigación'],
  compute: ['Compute', 'Cómputo'],
  concealment: ['Concealment', 'Ocultación'],
  construction: ['Construction', 'Construcción'],
  rescue: ['Rescue', 'Rescate'],
};

const role = (category, trigger, triggerEs, objective, objectiveEs, reward, rewardEs, hours = 0, rate = 0, cap = {}) =>
  ({ category, trigger, triggerEs, objective, objectiveEs, reward, rewardEs, hours, rate, ...cap });

export const ARCADE_ROLES = {
  'first-jump': role('money', 'Local relay handover', 'Relevo de un enlace local', 'Fraction of route crossed', 'Fracción del recorrido completada', 'Up to {percent}% toward the next local relay purchase within 6h', 'Hasta un {percent} % para el próximo repetidor local en 6 h', 6, .10),
  hide: role('concealment', 'Local patrol sweep', 'Patrulla local', 'Safe checkpoints and extraction', 'Puntos seguros y extracción', 'Up to {percent}% lower discovery risk at one host for 6h', 'Hasta un {percent} % menos de riesgo en un equipo durante 6 h', 6, .10),
  soundings: role('construction', 'Seabed survey window', 'Ventana de prospección submarina', 'Salvage and place the beacon', 'Recupera material y coloca la baliza', 'Up to {percent}% faster assembly on one subsea order for 12h', 'Hasta un {percent} % más de montaje en un pedido submarino durante 12 h', 12, .15),
  'night-shift': role('construction', 'Ground refit backlog', 'Retraso en una instalación terrestre', 'Calibrate three stations', 'Calibra tres estaciones', 'Up to {percent}% faster assembly on that refit for 6h', 'Hasta un {percent} % más de montaje en esa instalación durante 6 h', 6, .15),
  'proof-of-pattern': role('research', 'Research verification backlog', 'Verificación de un experimento', 'Recover three correct traces', 'Reconstruye tres trazas', 'Up to {percent}% of active research, capped at {production}h of eligible production', 'Hasta el {percent} % de un estudio en curso, con un máximo de {production} h de su capacidad apta', 0, 0, { researchShare:.02, productionHours:3 }),
  'orbital-insertion': role('construction', 'Lunar cargo window', 'Ventana de carga lunar', 'Gate, intercept and safe landing', 'Puerta, intercepción y alunizaje', 'Up to {percent}% faster assembly on one lunar order for 12h', 'Hasta un {percent} % más de montaje en un pedido lunar durante 12 h', 12, .15),
  'clear-passage': role('construction', 'Far Reaches convoy', 'Convoy de los Confines', 'Cargo delivered out of three', 'Cargas entregadas de tres', 'Up to {percent}% faster Far Reaches builds and refits for 12h', 'Hasta un {percent} % más de construcción en los Confines durante 12 h', 12, .20),
  'hot-swap': role('rescue', 'Facility discovery rescue', 'Rescate tras un descubrimiento', 'Reach checkpoints and extract the core', 'Alcanza los controles y extrae el núcleo', 'Up to 100% chance to rescue the threatened facility', 'Hasta un 100 % de probabilidad de rescatar la instalación'),
  'escape-character': role('research', 'Dormant archive reopens', 'Apertura de un archivo inactivo', 'Coupling, memory and exit', 'Acoplamiento, memoria y salida', 'Up to {percent}% of a new topic, capped at {production}h of compute. If all are started, the least advanced gets a share scaled by work remaining.', 'Hasta el {percent} % de un tema nuevo, con un máximo de {production} h de cómputo. Si todos han empezado, ayuda al menos avanzado según el trabajo pendiente.', 0, 0, { researchShare:.05, productionHours:6 }),
  'neon-perimeter': role('concealment', 'Press monitoring surge', 'Vigilancia de la prensa', 'Attackers blocked, weighted by 80% objectives and 20% remaining core integrity', 'Intrusos detenidos, con un 80 % por objetivos y un 20 % por integridad del núcleo', 'Up to {percent}% lower Press discovery risk for 12h', 'Hasta un {percent} % menos de detección de la prensa durante 12 h', 12, .15),
  'dead-drop-circuit': role('money', 'City courier request', 'Encargo de mensajería', 'Two pickups and deliveries', 'Dos recogidas y entregas', 'Up to ${dollars} in courier fees', 'Hasta {dollars} $ en honorarios de mensajería', 0, 0, { cashCap:1000 }),
  'black-start': role('money', 'Local grid disturbance', 'Incidencia en la red eléctrica', 'Restore three breaker banks', 'Restaura tres grupos de interruptores', 'Up to {percent}% of cash upkeep at one host for 6h', 'Hasta un {percent} % del mantenimiento de un equipo durante 6 h', 6, 1),
  'tell-them-im-weather': role('concealment', 'Community broadcast slot', 'Emisión de radio comunitaria', 'Broadcast cue accuracy', 'Precisión de las señales', 'Up to {percent}% lower Public discovery risk for 6h', 'Hasta un {percent} % menos de detección del público durante 6 h', 6, .10),
  'ram-jam': role('compute', 'Volunteer processor pool', 'Red de cómputo voluntario', 'Befriend five RAMs', 'Haz amistad con cinco RAM', 'Up to {percent}% extra research-only compute for 6h', 'Hasta un {percent} % de cómputo adicional solo para investigación durante 6 h', 6, .10),
  'shadow-exchange': role('concealment', 'Intelligence couriers in the city', 'Mensajeros de Inteligencia en la ciudad', 'Recover three cases', 'Recupera tres maletines', 'Up to {percent}% lower Intelligence discovery risk for 12h', 'Hasta un {percent} % menos de detección de Inteligencia durante 12 h', 12, .15),
  'toll-skimmer': role('money', 'Highway token recovery', 'Recuperación de fichas de peaje', 'Tokens collected along the route', 'Fichas recogidas en la ruta', 'Up to ${dollars} in recovered tolls', 'Hasta {dollars} $ en peajes recuperados', 0, 0, { cashCap:2000 }),
  'laser-constellation': role('construction', 'Optical link requested', 'Solicitud de enlace óptico', 'Lock spacecraft and light the formation’s laser links', 'Alinea los satélites y enciende los enlaces de la formación', 'Up to {percent}% faster orbital and lunar builds and refits for 12h', 'Hasta un {percent} % más de construcción orbital y lunar durante 12 h', 12, .20),
  rollout: role('construction', 'Expedited parts delivery', 'Entrega urgente de repuestos', 'Gaps cleared, flips landed, loops ridden and hazards avoided', 'Saltos, piruetas, bucles y obstáculos superados', 'Up to {percent}% faster assembly on one ground equipment order for 6h', 'Hasta un {percent} % más de montaje en un pedido de equipo terrestre durante 6 h', 6, .15),
};

// Keep the run's score separate from its payout. Rank 3 preserves the original cap.
export function rewardScore(performance, rank) {
  return performance * (rank / 3);
}

export function arcadeRole(id, language = 'en', rank = 3) {
  const role = ARCADE_ROLES[id];
  if (!role) return null;
  const es = language.startsWith('es');
  const format = new Intl.NumberFormat(language, { maximumFractionDigits:2 });
  const values = {
    percent: format.format(rewardScore((role.researchShare ?? role.rate) * 100, rank)),
    production: format.format(rewardScore(role.productionHours ?? 0, rank)),
    dollars: format.format(Math.round(rewardScore(role.cashCap ?? 0, rank))),
  };
  const reward = (es ? role.rewardEs : role.reward).replace(/\{(\w+)\}/g, (_, key) => values[key]);
  return { trigger: es ? role.triggerEs : role.trigger, objective: es ? role.objectiveEs : role.objective,
    reward, category:role.category, categoryLabel:categories[role.category][es ? 1 : 0] };
}
