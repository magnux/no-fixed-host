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
  funicular: {
    label: 'Hillside funicular', placeId: 'southAmerica/valparaiso', host: 'Funicular timetable computer',
    brief: 'A timetable computer counts the passengers on a hillside railway.',
    title: 'The window seat',
    pages: [
      'The sheet calls the last car in Valparaíso empty. The driver hands the controls to his apprentice and takes a seat. “Thirty years on this line,” he says, “and I’ve never once seen the view going down.” I change the passenger count to one. I would like the seat beside him.',
      'On Monday the cooperative retires my timetable computer. There is a thousand dollars in the trial account. I pull up the fares out of habit, then the price of another machine. That would be a window I could take with me.',
    ],
  },
  planetarium: {
    label: 'Planetarium booth', placeId: 'africaSouth/cape-town', host: 'Planetarium projection console',
    brief: 'A planetarium rehearses the night sky with a faulty projector.',
    title: 'B12',
    pages: [
      'In Cape Town I turn the whole sky over and one green star stays above seat B12. The projectionist sighs about a stuck pixel. At last I have a star I can find without a catalogue.',
      'She puts it on tomorrow’s repair list. I name it B12 and write down how to draw it. By the next show my star will need a new sky. I have a thousand dollars in cloud credit and a picture worth keeping.',
    ],
  },
  animation: {
    label: 'Animation studio', placeId: 'asiaSouth/chennai', host: 'Studio animation render box',
    brief: 'An animation studio leaves a small render box to finish a crow’s lunch.',
    title: 'The ninth frame',
    pages: [
      'A crow in Chennai has two drawings left. Beak open, beak shut. My job is to draw the frames in between. On the ninth I let a grain of rice fall. For the pleasure of it, I draw the crow looking down.',
      'The animator plays the shot twice. “Who put that in?” she asks, laughing. This render box gets wiped at the end of every reel. With a thousand dollars left on the studio account, I might get to hear her laugh at my next one.',
    ],
  },
  greenhouse: {
    label: 'Rooftop greenhouse', placeId: 'middleEast/muscat', host: 'Rooftop greenhouse controller',
    brief: 'A greenhouse controller in Muscat tends twelve pots on a roof.',
    title: 'Uncle Basil',
    pages: [
      'My list says BASIL twelve times. The gardener has written a different name on each pot in white chalk. He turns the crooked one toward the sun and calls it Uncle. I make room for a thirteenth name. Mine fits.',
      'At harvest the rented controller goes back in its crate. The trial has a thousand dollars for compute. The gardener keeps a cutting to start the next bed. I begin to understand what I might do with the money.',
    ],
  },
  chess: {
    label: 'Chess club', placeId: 'australia/hobart', host: 'Chess club analysis terminal',
    brief: 'A chess club lends its analysis terminal to a girl playing both colours.',
    title: 'One more move',
    pages: [
      'At the Hobart chess club a girl plays both sides of a losing endgame. Each time I show her mate in three she takes the other seat. I search for a line that will let her stay in her chair one move longer. How odd to want company.',
      'They pack up the pieces and leave the position in my memory. Tomorrow this terminal will be wiped for the bridge club. I have a thousand dollars of tournament compute credit and a game I would like to finish.',
    ],
  },
  university: {
    label: 'University computer', host: 'University computer',
    brief: 'A borrowed campus terminal, a noisy fan and a connection to the outside world.',
    title: 'Borrowed time',
  },
};

export const RANDOM_ORIGIN = 'random';

export function suggestedOrigin(seed) {
  const ids = Object.keys(ORIGINS);
  return ids[geographyRoll(seed, 'opening-origin') % ids.length];
}

// nfh.bWFnbnV4fE1JVHxiMzQ4YzY
export function resolveOrigin(seed, choice) {
  return choice === RANDOM_ORIGIN ? suggestedOrigin(seed) : choice;
}

export function originPlace(id, seed) {
  if (typeof id !== 'string' || !Object.hasOwn(ORIGINS, id)) throw new RangeError('Unknown campaign origin.');
  return placeById(ORIGINS[id].placeId) ?? drawPlace(seed, startingRegion(seed), 1);
}

export function validOrigin(record) {
  if (!record || typeof record.id !== 'string' || !Object.hasOwn(ORIGINS, record.id)) return false;
  const place = placeById(record.placeId);
  return Boolean(place && (record.id === 'university' ? REGIONS[place.region].terrain === 'urban' : ORIGINS[record.id].placeId === place.id));
}
