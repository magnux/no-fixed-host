import { geographyRoll } from './geography.js';

// Each desk reports a fresh local count. Rotate desks before repeating a beat.
const beats = [
  ['Repair café returns {n} laptops to class', 'Volunteers fitted the laptops with donated keyboards. The school is lending them out with a screwdriver and the repair notes.',
    'Un taller devuelve {n} portátiles a las aulas', 'El taller equipó los portátiles con teclados donados. La escuela los prestará con un destornillador y las notas de reparación.'],
  ['Radio club recovers {n} lost recordings', 'A radio club digitized old reels using a repaired tape head. Former hosts are helping identify the voices.',
    'Un radioclub recupera {n} grabaciones', 'El radioclub digitalizó las grabaciones con un cabezal reparado. Antiguos locutores ayudan a identificar las voces.'],
  ['Clock survey finds {n} late trains that were on time', 'A technician compared the clocks against a portable reference. The trains had arrived on time. The platform displays were slowly drifting.',
    'Una revisión de relojes corrige el horario de {n} trenes', 'Una técnica comparó los relojes con una referencia portátil. Los trenes habían llegado a tiempo. Las pantallas se atrasaban.'],
  ['Library rescues {n} maps from unreadable discs', 'Librarians pieced together the maps from overlapping backups. One street still has two names, depending on which disc supplied it.',
    'Una biblioteca rescata {n} mapas de discos dañados', 'El personal reconstruyó los mapas con copias parciales. Una calle sigue teniendo dos nombres según el disco que se consulte.'],
  ['Night shift tags {n} bird calls', 'The microphone was meant to detect a rattling fan. A night engineer kept the bird calls and sent the recordings to a local field club.',
    'El turno de noche identifica {n} cantos de aves', 'El micrófono debía detectar un ventilador ruidoso. Una ingeniera guardó los cantos y envió las grabaciones a un club local.'],
  ['Bus stop prints {n} poems between arrivals', 'The bus operator gave local poets the spare lines on its display. Passengers asked for paper copies after a software update cleared the poems.',
    'Una parada imprime {n} poemas entre llegadas', 'El operador cedió a poetas locales unas líneas de la pantalla. Los pasajeros pidieron copias en papel cuando una actualización borró los poemas.'],
  ['Power cooperative opens {n} meter logs', 'The cooperative published the meter traces with customer addresses removed. An apprentice spotted a faulty heater by its unusually steady draw.',
    'Una cooperativa abre {n} registros de contadores', 'La cooperativa publicó las lecturas de los contadores sin direcciones. Una aprendiz reconoció una calefacción averiada por su consumo constante.'],
  ['Freight office retires {n} duplicate labels', 'Two depots had issued the same barcode. Clerks traced the duplicate labels by an ink smudge that appeared on only one printer.',
    'Una oficina de carga retira {n} etiquetas duplicadas', 'Dos depósitos habían emitido el mismo código de barras. Una mancha de tinta permitió distinguir las etiquetas de cada impresora.'],
  ['Weather station checks {n} rooftop thermometers', 'A school compared its rooftop thermometers just after sunset. The brick chimney kept the last sensor warm long after the roof cooled.',
    'Una estación revisa {n} termómetros en azoteas', 'Una escuela comparó sus termómetros al anochecer. La chimenea seguía calentando el último sensor cuando el techo ya estaba frío.'],
  ['Museum restores {n} seconds of a silent film', 'A scanner found missing film frames on the leader of another reel. The audience could finally see what the actress was pointing at.',
    'Un museo restaura {n} segundos de cine mudo', 'Un escáner encontró los fotogramas perdidos en otro rollo de cine. El público por fin pudo ver qué señalaba la actriz.'],
  ['Carpenters make {n} ramps from a shared drawing', 'The drawing lets carpenters cut a ramp from one sheet of plywood. The most downloaded revision simply labels which side faces the street.',
    'Un plano compartido permite construir {n} rampas', 'El plano permite cortar una rampa de un solo tablero. La revisión más descargada indica qué lado debe quedar hacia la calle.'],
  ['Volunteers transcribe {n} faded telegrams', 'The telegrams were scanned under two colours of light. One brought back the typewriting, the other a pencilled reply along the fold.',
    'Voluntarios transcriben {n} telegramas descoloridos', 'Los telegramas se escanearon bajo luces de dos colores. Una recuperó las letras y la otra reveló una respuesta a lápiz.'],
];

export function cityWireEdition(seed, day) {
  const offset = geographyRoll(seed, 'city-wire/desk') % beats.length;
  const beat = (day + offset) % beats.length;
  const count = 3 + geographyRoll(seed, 'city-wire/count/' + day) % 40;
  return { storyId:'city-wire-' + day, beat, count, ...cityWireCopy(beat, count) };
}

export function cityWireCopy(beat, count, language = 'en') {
  if (!Number.isInteger(beat) || !beats[beat] || !Number.isSafeInteger(count)) return;
  const column = language.startsWith('es') ? 2 : 0;
  return { headline:beats[beat][column].replace('{n}', count), text:beats[beat][column + 1] };
}
