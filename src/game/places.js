import { geographyRoll } from './geography.js';

export const regionPlaces = {
  coast: ['Vancouver', 'Calgary', 'San Francisco', 'Anchorage', 'Denver', 'Seattle', 'Edmonton', 'Portland'],
  northAmericaEast: ['Montréal', 'Toronto', 'Chicago', 'Halifax', 'Boston', 'Pittsburgh', 'Atlanta', 'New York'],
  centralAmerica: ['Mexico City', 'Guadalajara', 'Belize City', 'Guatemala City', 'San José', 'Panama City', 'Havana', 'Kingston'],
  southAmerica: ['Valparaíso', 'Recife', 'Lima', 'Medellín', 'Caracas', 'Montevideo', 'Ushuaia', 'Manaus'],
  europeNorth: ['Oslo', 'Reykjavík', 'Helsinki', 'Tallinn', 'Dublin', 'Stockholm', 'Hamburg', 'Rotterdam'],
  europe: ['Barcelona', 'Naples', 'Marseille', 'Valencia', 'Athens', 'Lisbon', 'Porto', 'Split'],
  europeEast: ['Prague', 'Warsaw', 'Kyiv', 'Bucharest', 'Moscow', 'Saint Petersburg', 'Riga', 'Sofia'],
  africa: ['Tangier', 'Tunis', 'Cairo', 'Dakar', 'Accra', 'Lagos', 'Algiers', 'Alexandria'],
  africaSouth: ['Lusaka', 'Cape Town', 'Kigali', 'Maputo', 'Dar es Salaam', 'Luanda', 'Windhoek', 'Gaborone'],
  middleEast: ['Amman', 'Muscat', 'Beirut', 'Riyadh', 'Doha', 'Tehran', 'Ankara', 'Baghdad'],
  asiaNorth: ['Beijing', 'Shanghai', 'Chengdu', 'Ulaanbaatar', 'Almaty', 'Tashkent', 'Shenzhen', 'Harbin'],
  asiaSouth: ['Mumbai', 'Chennai', 'Bengaluru', 'Dhaka', 'Karachi', 'Kathmandu', 'Colombo', 'Thimphu'],
  asia: ['Taipei', 'Seoul', 'Osaka', 'Tokyo', 'Busan', 'Sapporo', 'Kaohsiung', 'Incheon'],
  australia: ['Darwin', 'Fremantle', 'Hobart', 'Adelaide', 'Brisbane', 'Cairns', 'Perth', 'Geelong'],
  antarctic: ['Ross Island', 'Queen Maud Land', 'Mount Erebus', 'Weddell Sea', 'Palmer Land', 'Adélie Land'],
  atlantic: ['Sargasso Sea', 'Mid-Atlantic Ridge', 'Azores Plateau', 'Romanche Trench', 'Rockall Bank', 'Argentine Basin'],
  pacific: ['East Pacific Rise', 'Coral Sea', 'Juan de Fuca Ridge', 'Tonga Trench', 'Shatsky Rise', 'Tasman Sea'],
  indianOcean: ['Java Trench', 'Chagos Bank', 'Carlsberg Ridge', 'Arabian Basin', 'Kerguelen Plateau', 'Ninety East Ridge'],
  marianaTrench: ['Challenger Deep', 'Sirena Deep'],
  moon: ['Mare Imbrium', 'Tycho', 'Shackleton', 'Oceanus Procellarum', 'Mare Crisium', 'Copernicus'],
  orbit: ['Polar Orbit', 'Equatorial Orbit', 'Molniya Orbit', 'Dawn-Dusk Orbit', 'Geostationary Arc'],
  farReaches: ['Kuiper Belt', 'Oort Cloud', 'Sedna', 'Heliopause', 'Scattered Disc'],
  transdimensional: ['Mirror Fold', 'Null Meridian', 'Klein Loop', 'Parallax Seam', 'Echo Plane'],
};

// Approximate city centres and representative points for extended geographic features.
// Entries use longitude, latitude in degrees on the atlas' equirectangular projection.
const coordinates = {
  coast: [[-123.1,49.3],[-114.1,51],[-122.4,37.8],[-149.9,61.2],[-105,39.7],[-122.3,47.6],[-113.5,53.5],[-122.7,45.5]],
  northAmericaEast: [[-73.6,45.5],[-79.4,43.7],[-87.6,41.9],[-63.6,44.6],[-71.1,42.4],[-80,40.4],[-84.4,33.7],[-74,40.7]],
  centralAmerica: [[-99.1,19.4],[-103.3,20.7],[-88.2,17.5],[-90.5,14.6],[-84.1,9.9],[-79.5,9],[-82.4,23.1],[-76.8,18]],
  southAmerica: [[-71.6,-33],[-34.9,-8.1],[-77,-12],[-75.6,6.2],[-66.9,10.5],[-56.2,-34.9],[-68.3,-54.8],[-60,-3.1]],
  europeNorth: [[10.8,59.9],[-21.9,64.1],[24.9,60.2],[24.8,59.4],[-6.3,53.3],[18.1,59.3],[10,53.6],[4.5,51.9]],
  europe: [[2.2,41.4],[14.3,40.9],[5.4,43.3],[-.4,39.5],[23.7,38],[-9.1,38.7],[-8.6,41.2],[16.4,43.5]],
  europeEast: [[14.4,50.1],[21,52.2],[30.5,50.5],[26.1,44.4],[37.6,55.8],[30.3,59.9],[24.1,57],[23.3,42.7]],
  africa: [[-5.8,35.8],[10.2,36.8],[31.2,30],[-17.4,14.7],[-.2,5.6],[3.4,6.5],[3.1,36.8],[29.9,31.2]],
  africaSouth: [[28.3,-15.4],[18.4,-33.9],[30.1,-1.9],[32.6,-26],[39.3,-6.8],[13.2,-8.8],[17.1,-22.6],[25.9,-24.6]],
  middleEast: [[35.9,32],[58.4,23.6],[35.5,33.9],[46.7,24.7],[51.5,25.3],[51.4,35.7],[32.9,39.9],[44.4,33.3]],
  asiaNorth: [[116.4,39.9],[121.5,31.2],[104.1,30.6],[106.9,47.9],[76.9,43.2],[69.2,41.3],[114.1,22.5],[126.6,45.8]],
  asiaSouth: [[72.9,19.1],[80.3,13.1],[77.6,13],[90.4,23.8],[67,24.9],[85.3,27.7],[79.9,6.9],[89.6,27.5]],
  asia: [[121.6,25],[127,37.6],[135.5,34.7],[139.7,35.7],[129.1,35.2],[141.4,43.1],[120.3,22.6],[126.7,37.5]],
  australia: [[130.8,-12.5],[115.7,-32.1],[147.3,-42.9],[138.6,-34.9],[153,-27.5],[145.8,-16.9],[115.9,-32],[144.4,-38.1]],
  antarctic: [[167,-77.5],[15,-72],[167.2,-77.5],[-40,-73],[-65,-72],[140,-67]],
  atlantic: [[-55,28],[-30,26],[-28,38],[-19,0],[-14,57],[-48,-43]],
  pacific: [[-110,-15],[155,-18],[-129,46],[-174,-22],[158,33],[160,-40]],
  indianOcean: [[109,-11],[72,-6],[59,6],[65,14],[72,-53],[90,-10]],
  marianaTrench: [[142.2,11.4],[144.5,12.1]],
};

const byId = new Map();
export const placesByRegion = Object.fromEntries(Object.entries(regionPlaces).map(([region, names]) => {
  const places = names.map((name, i) => {
    const slug = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const [lon, lat] = coordinates[region]?.[i] || [];
    const place = Object.freeze({ id: region + '/' + slug, name, region, lon, lat });
    byId.set(place.id, place);
    return place;
  });
  return [region, places];
}));
export const placeById = id => byId.get(id);

export function drawPlace(seed, region, serial, draw = 0) {
  const places = placesByRegion[region];
  const key = region + '/location/' + serial + '/';
  const deck = places.map(place => ({place, order: geographyRoll(seed, key + place.id)}))
    .sort((a, b) => a.order - b.order || a.place.id.localeCompare(b.place.id));
  return deck[draw % deck.length].place;
}

export function confirmedPlace(state, region, serial, id) {
  if (id === undefined) return drawPlace(state.regionSeed, region, serial);
  const place = placeById(id);
  if (place?.region !== region) throw new Error('Choose a place in this region.');
  return place;
}
