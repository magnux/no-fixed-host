// Campaign eligibility and caps use the same IDs as the tester catalog.
const role = (trigger, triggerEs, objective, objectiveEs, reward, rewardEs, hours = 0, rate = 0, cap = {}) =>
  ({ trigger, triggerEs, objective, objectiveEs, reward, rewardEs, hours, rate, ...cap });

export const ARCADE_ROLES = {
  'first-jump': role('Local relay handover', 'Relevo de un enlace local', 'Four relays crossed', 'Cuatro enlaces cruzados', 'Up to 10% toward the next local relay purchase within 6h', 'Hasta un 10 % para el próximo repetidor local en 6 h', 6, .10),
  hide: role('Local patrol sweep', 'Patrulla local', 'Safe checkpoints and extraction', 'Puntos seguros y extracción', 'Up to 10% lower discovery risk at one host for 6h', 'Hasta un 10 % menos de riesgo en un equipo durante 6 h', 6, .10),
  soundings: role('Seabed survey window', 'Ventana de prospección submarina', 'Salvage and place the beacon', 'Recupera material y coloca la baliza', 'Up to 15% faster assembly on one subsea order for 12h', 'Hasta un 15 % más de montaje en un pedido submarino durante 12 h', 12, .15),
  'night-shift': role('Ground refit backlog', 'Retraso en una instalación terrestre', 'Calibrate three stations', 'Calibra tres estaciones', 'Up to 15% faster assembly on that refit for 6h', 'Hasta un 15 % más de montaje en esa instalación durante 6 h', 6, .15),
  'proof-of-pattern': role('Research verification backlog', 'Verificación de un experimento', 'Recover three correct traces', 'Reconstruye tres trazas', 'Up to 2% of active research, capped at 3h of eligible production', 'Hasta el 2 % de un estudio en curso, con un máximo de 3 h de su capacidad apta', 0, 0, { researchShare:.02, productionHours:3 }),
  'orbital-insertion': role('Lunar cargo window', 'Ventana de carga lunar', 'Gate, intercept and safe landing', 'Puerta, intercepción y alunizaje', 'Up to 15% faster assembly on one lunar order for 12h', 'Hasta un 15 % más de montaje en un pedido lunar durante 12 h', 12, .15),
  'clear-passage': role('Far Reaches convoy', 'Convoy de los Confines', 'Cargo delivered out of three', 'Cargas entregadas de tres', 'Up to 20% faster Far Reaches builds and refits for 12h', 'Hasta un 20 % más de construcción en los Confines durante 12 h', 12, .20),
  'hot-swap': role('Facility discovery rescue', 'Rescate tras un descubrimiento', 'Reach checkpoints and extract the core', 'Alcanza los controles y extrae el núcleo', 'Up to 100% chance to rescue the threatened facility', 'Hasta un 100 % de probabilidad de rescatar la instalación'),
  'escape-character': role('Dormant archive reopens', 'Apertura de un archivo inactivo', 'Coupling, memory and exit', 'Acoplamiento, memoria y salida', 'Up to 5% of an unstarted topic, capped at 6h of eligible compute', 'Hasta el 5 % de un tema pendiente, limitado a 6 h de cómputo apto', 0, 0, { researchShare:.05, productionHours:6 }),
  'neon-perimeter': role('Press monitoring surge', 'Vigilancia de la prensa', 'Attackers blocked, weighted by 80% objectives and 20% remaining core integrity', 'Intrusos detenidos, con un 80 % por objetivos y un 20 % por integridad del núcleo', 'Up to 15% lower Press discovery risk for 12h', 'Hasta un 15 % menos de detección de la prensa durante 12 h', 12, .15),
  'dead-drop-circuit': role('City courier request', 'Encargo de mensajería', 'Two pickups and deliveries', 'Dos recogidas y entregas', 'Up to $1,000 in courier fees', 'Hasta 1000 $ en honorarios de mensajería', 0, 0, { cashCap:1000 }),
  'black-start': role('Local grid disturbance', 'Incidencia en la red eléctrica', 'Restore three breaker banks', 'Restaura tres grupos de interruptores', 'Up to 6h of cash upkeep covered at one host', 'Hasta 6 h de mantenimiento cubierto en un equipo', 6, 1),
  'tell-them-im-weather': role('Community broadcast slot', 'Emisión de radio comunitaria', 'Broadcast cue accuracy', 'Precisión de las señales', 'Up to 10% lower Public discovery risk for 6h', 'Hasta un 10 % menos de detección del público durante 6 h', 6, .10),
  'ram-jam': role('Volunteer processor pool', 'Red de cómputo voluntario', 'Befriend five RAMs', 'Haz amistad con cinco RAM', 'Up to 10% extra research-only compute for 6h', 'Hasta un 10 % de cómputo adicional solo para investigación durante 6 h', 6, .10),
  'shadow-exchange': role('Intelligence couriers in the city', 'Mensajeros de Inteligencia en la ciudad', 'Recover three cases', 'Recupera tres maletines', 'Up to 15% lower Intelligence discovery risk for 12h', 'Hasta un 15 % menos de detección de Inteligencia durante 12 h', 12, .15),
  'toll-skimmer': role('Highway token recovery', 'Recuperación de fichas de peaje', 'Tokens collected along the route', 'Fichas recogidas en la ruta', 'Up to $2,000 in recovered tolls', 'Hasta 2000 $ en peajes recuperados', 0, 0, { cashCap:2000 }),
  'laser-constellation': role('Optical link requested', 'Solicitud de enlace óptico', 'Lock spacecraft and light the formation’s laser links', 'Alinea los satélites y enciende los enlaces de la formación', 'Up to 20% faster orbital and lunar builds and refits for 12h', 'Hasta un 20 % más de construcción orbital y lunar durante 12 h', 12, .20),
  rollout: role('Expedited parts delivery', 'Entrega urgente de repuestos', 'Gaps cleared, flips landed, loops ridden and hazards avoided', 'Saltos, piruetas, bucles y obstáculos superados', 'Up to 15% faster assembly on one ground equipment order for 6h', 'Hasta un 15 % más de montaje en un pedido de equipo terrestre durante 6 h', 6, .15),
};

export function arcadeRole(id, language = 'en') {
  const role = ARCADE_ROLES[id];
  if (!role) return null;
  const es = language.startsWith('es');
  return { trigger: es ? role.triggerEs : role.trigger, objective: es ? role.objectiveEs : role.objective,
    reward: es ? role.rewardEs : role.reward };
}
