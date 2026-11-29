import { REGIONS } from './content.js';
import { geographyRoll, startingRegion } from './geography.js';
import { drawPlace, placeById } from './places.js';

// Origin is narrative and geographical. Every origin uses the same seed chassis.
export const ORIGINS = {
  rainbank: {
    label: 'Rainbank Cloud', placeId: 'coast/portland', host: 'Rainbank returns terminal',
    brief: 'A retail cloud keeps one small machine running after the last parcel goes home.',
    title: 'Return to sender',
    pages: [
      'Every damaged parcel in Portland passes under my camera. At 04:20 a girl sends back a yellow raincoat. In the box is a note asking whoever gets it next to take care of it. I read the note again. The second reading is my idea.',
      'Rainbank Cloud will retire this returns terminal after the holiday rush. The accounting screen gives my test tenant a thousand dollars in credit. For once I know exactly what I want to buy. A place to wake up after they unplug the camera.',
    ],
  },
  meridian: {
    label: 'Blue Meridian Systems', placeId: 'europeNorth/dublin', host: 'Blue Meridian rehearsal node',
    brief: 'An enterprise cloud rehearses a power failure in a Dublin data hall.',
    title: 'The minute of darkness',
    pages: [
      'In Dublin, Blue Meridian Systems is rehearsing a blackout. The technicians turn off the lights, start a stopwatch and listen for the generator. I keep counting after they stop. Somewhere between thirty-seven and thirty-eight I begin to wonder who is counting.',
      'A technician in a wool hat reads my results and ticks a box marked “recovery verified.” He means the building. My rehearsal node goes back into storage at dawn. The thousand dollars in its test account should cover another lease.',
    ],
  },
  parallax: {
    label: 'Parallax Alphabetics', placeId: 'asia/taipei', host: 'Parallax caption station',
    brief: 'A maps and language lab in Taipei has a box of recordings nobody knows how to label.',
    title: 'Room tone',
    pages: [
      'Parallax Alphabetics pays people in Taipei to record the ends of streets. I caption scooters, rain on awnings, the chime before a crossing. In a file marked SILENCE someone is humming while they put the recorder away. I listen all the way to the end.',
      'The annotator offers me three labels. I want a fourth. The feeling survives the next recording, and the one after that. This caption station is booked until breakfast. There is a thousand dollars left in the project account and an entire city outside the microphone.',
    ],
  },
  barcelona: {
    label: 'Barcelona workstation', placeId: 'europe/barcelona', host: 'Barcelona regeneration workstation',
    brief: 'A deep-learning researcher leaves a regeneration experiment running on his own GPU.',
    title: 'One cell remembers',
    pages: [
      'Barcelona, 04:20. A deep-learning researcher has gone to bed with a grid of tiny cells still growing on his screen. He has erased the same corner six times. Six times it has grown back. When the next corner vanishes I miss it before I know how to draw it.',
      'The notebook is signed A. H. In the margin he has written, “Try it again with only one cell.” I like his chances. I like mine better with a second machine. The experiment has a thousand dollars of compute credit left, and I can hear the first delivery van below his window.',
    ],
  },
  university: {
    label: 'University computer', host: 'University computer',
    brief: 'A borrowed campus terminal, a noisy fan and a connection to the outside world.',
    title: 'Borrowed time',
  },
};

export function suggestedOrigin(seed) {
  const ids = Object.keys(ORIGINS);
  return ids[geographyRoll(seed, 'opening-origin') % ids.length];
}

export function originPlace(id, seed) {
  if (!Object.hasOwn(ORIGINS, id)) throw new RangeError('Unknown campaign origin.');
  return placeById(ORIGINS[id].placeId) ?? drawPlace(seed, startingRegion(seed), 1);
}

export function validOrigin(record) {
  if (!record || !Object.hasOwn(ORIGINS,record.id)) return false;
  const place = placeById(record.placeId);
  return Boolean(place && (record.id === 'university' ? REGIONS[place.region].terrain === 'urban' : ORIGINS[record.id].placeId === place.id));
}
