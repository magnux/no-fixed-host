// The optics diagram uses real vertex coordinates and edge adjacency before orthographic projection.
const phi = (1 + Math.sqrt(5)) / 2;
const signs = [-1, 1];
const cube = signs.flatMap(x => signs.flatMap(y => signs.map(z => [x, y, z])));
const cyclic = ([x,y,z]) => [[x,y,z], [y,z,x], [z,x,y]];

function solid(id, name, spanish, points, adjustable, description, noteEs) {
  const pairs = points.flatMap((p,a) => points.slice(a+1).map((q,i) =>
    [a,a+1+i,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])]));
  const side = Math.min(...pairs.map(pair => pair[2]));
  return { id, name, spanish, points, adjustable, description, noteEs,
    edges:pairs.filter(pair => Math.abs(pair[2]-side) < 1e-6).map(([a,b]) => [a,b]) };
}

function star(id, name, spanish, n, skip, description, noteEs) {
  const points = Array.from({length:n}, (_,i) => [
    Math.cos(2*Math.PI*i/n-Math.PI/2), Math.sin(2*Math.PI*i/n-Math.PI/2), 0]);
  return { id, name, spanish, points, planar:true, adjustable:n, description, noteEs,
    edges:points.map((_,i) => [i,(i+skip)%n]) };
}

export const formations = [
  solid('tetrahedron','Tetrahedron','Tetraedro',cube.filter(([x,y,z]) => x*y*z === 1),4,
    'Each vertex links to three others.', 'Cada vértice enlaza con otros tres.'),
  star('pentagram','Pentagram','Pentagrama',5,2,
    'Lasers skip one point on each hop.', 'Los láseres saltan un vértice en cada enlace.'),
  solid('cube','Cube','Cubo',cube,6,
    'Join the front and rear squares.', 'Conecta los cuadrados delantero y trasero.'),
  solid('octahedron','Octahedron','Octaedro',signs.flatMap(s => cyclic([s,0,0])),6,
    'Four equatorial relays share two poles.', 'Cuatro satélites ecuatoriales comparten dos polos.'),
  star('heptagram','Heptagram','Heptagrama',7,3,
    'Follow each beam across two intermediate tips.', 'Cada rayo salta dos puntas intermedias.'),
  solid('icosahedron','Icosahedron','Icosaedro',signs.flatMap(a => signs.flatMap(b => cyclic([0,a,b*phi]))),7,
    'Five beams meet at each vertex.', 'Cinco rayos se unen en cada vértice.'),
  solid('dodecahedron','Dodecahedron','Dodecaedro',
    [...cube,...signs.flatMap(a => signs.flatMap(b => cyclic([0,a/phi,b*phi])))],8,
    'Trace the pentagonal faces through the relay shell.', 'Sigue las caras pentagonales de la red.'),
];

const centre = {x:260,y:132};
function project(solid, yaw, tilt, roll) {
  const cy=Math.cos(yaw), sy=Math.sin(yaw), ct=Math.cos(tilt), st=Math.sin(tilt);
  const cr=Math.cos(roll), sr=Math.sin(roll);
  const view = solid.points.map(([x,y,z]) => {
    const side = x*cy+z*sy, back = z*cy-x*sy, up = y*ct-back*st;
    return {x:side*cr-up*sr, y:side*sr+up*cr, z:y*st+back*ct};
  });
  const scale = Math.min(174/Math.max(...view.map(p=>Math.abs(p.x))), 90/Math.max(...view.map(p=>Math.abs(p.y))));
  return view.map(p=>({x:centre.x+p.x*scale,y:centre.y+p.y*scale,depth:p.z}));
}

export function formationView(formation, random) {
  const roll = (random()-.5)*(formation.planar ? .42 : .6);
  if (formation.planar) return project(formation,0,0,roll);
  // Choose the clearest of nearby views so projected rear and front vertices remain individually legible.
  const yaw=.25+random()*.8, tilt=.18+random()*.54;
  let best, clearance=0;
  for(let i=0;i<18;i++) {
    const view = project(formation,yaw+i*.21,tilt+.15*Math.sin(i),roll);
    const spacing=Math.min(...view.flatMap((p,a) => view.slice(a+1).map(q=>Math.hypot(p.x-q.x,p.y-q.y))));
    if(spacing>clearance) { best=view; clearance=spacing; }
  }
  return best;
}
