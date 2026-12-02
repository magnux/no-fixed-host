// Floor-plan coordinates are used for both navigation and the little map above the room.
export const planNames = { linear:'Service corridor', serpent:'Switchback', vertical:'Lift shafts', noodle:'Cable maze' };
const opposite = {left:'right', right:'left', up:'down', down:'up'};
const vectors = {left:[-1,0], right:[1,0], up:[0,-1], down:[0,1]};

function shuffle(list, random) {
  for (let i=list.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
export function generatePlan(random, kind, corridor) {
  if (kind==='linear') return {kind, rooms:corridor.map((id,x)=>({id,x,y:0,left:corridor[x-1],right:corridor[x+1]}))};
  let cells;
  if (kind==='vertical') cells=[[0,0],[0,1],[0,2],[0,3],[0,4],[-1,1],[1,3]];
  if (kind==='serpent') cells=[[0,0],[1,0],[2,0],[2,1],[1,1],[0,1],[0,2]];
  if (kind==='noodle') {
    // Cutting opposite corners leaves a central junction surrounded by two potential loops.
    cells=[];
    for (let y=0;y<3;y++) for(let x=0;x<3;x++) if(x+y!==0&&x+y!==4) cells.push([x,y]);
  }
  const mirrorX=random()<.5?-1:1, mirrorY=random()<.5?-1:1;
  const swap=kind!=='vertical' && random()<.5;
  let nodes=cells.map(([x,y])=>({x:(swap?y:x)*mirrorX,y:(swap?x:y)*mirrorY,links:{}}));
  const link=(a,b)=>{
    const dir=Object.keys(vectors).find(k=>a.x+vectors[k][0]===b.x && a.y+vectors[k][1]===b.y);
    a.links[dir]=b;b.links[opposite[dir]]=a;
  };
  if(kind==='serpent') for(let i=1;i<nodes.length;i++)link(nodes[i-1],nodes[i]);
  else {
    const seen=new Set(), extra=[];
    function carve(a){
      seen.add(a);
      for(const b of shuffle(nodes.filter(b=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1),random)) {
        if(!seen.has(b)){link(a,b);carve(b);}
        else if(!Object.values(a.links).includes(b) && nodes.indexOf(a)<nodes.indexOf(b))extra.push([a,b]);
      }
    }
    carve(nodes[Math.floor(random()*nodes.length)]);
    if(kind==='noodle') {
      // Keep at least one branch or loop so the maze never degenerates into a corridor.
      for(const edge of shuffle(extra,random).slice(0,random()<.65?1:2)) link(...edge);
    }
  }
  const dock=kind==='serpent'?nodes[random()<.5?0:6]:nodes[Math.floor(random()*nodes.length)];
  dock.id='dock';
  const levels=new Map([[dock,0]]), queue=[dock];
  for(const a of queue) for(const b of Object.values(a.links)) if(!levels.has(b)){levels.set(b,levels.get(a)+1);queue.push(b);}
  const byDistance=shuffle(nodes.filter(n=>n!==dock),random).sort((a,b)=>levels.get(b)-levels.get(a));
  // Offset objective locations independently. Some runs have an exit near the entry,
  // others end on a different floor after the recording or coupling is recovered.
  byDistance.splice(Math.floor(random()*3),1)[0].id='cradle';
  const rest=shuffle(byDistance,random);
  for(const [i,id] of ['plenum','vault','relay','tanks','racks'].entries()) rest[i].id=id;
  return {kind,rooms:nodes.map(n=>({id:n.id,x:n.x,y:n.y,...Object.fromEntries(Object.entries(n.links).map(([dir,b])=>[dir,b.id]))}))};
}
