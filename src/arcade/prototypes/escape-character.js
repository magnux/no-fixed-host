import { generatePlan, planNames } from './escape-layout.js';

// A room is one screen. Platform triples are left edge, right edge and top.
const width = 424;
const height = 208;
const floor = 178;
const ground = [[0, width, floor]];
const roomTypes = {
  dock: {
    name: 'Arrival Lock', color: '#89e2c0', sky: '#19363c', left: 'plenum', right: 'relay',
    platforms: ground, grate: [75, 103],
    hint: 'The uplink glows behind the low grate. The amber doors lead deeper into the facility.',
  },
  relay: {
    name: 'Relay Gallery', color: '#f2cb88', sky: '#36303e', left: 'dock', right: 'tanks',
    platforms: ground,
    hint: 'The amber passage leads east. A narrow return chute opens above the relay cabinets.',
  },
  tanks: {
    name: 'Coolant Baths', color: '#75d5e1', sky: '#153846', left: 'relay', right: 'racks',
    platforms: [[0, 164, floor], [207, width, floor]],
    hint: 'Jump the open coolant channel. Losing your footing returns you to this doorway.',
  },
  racks: {
    name: 'Stack Elevator', color: '#d5b7f6', sky: '#2b2943', left: 'tanks', right: 'cradle',
    platforms: [...ground, [112, 202, 153], [208, 295, 129], [301, width, 104]],
    hint: 'The upper doorway still has power. Jump up the three marked maintenance decks.',
  },
  cradle: {
    name: 'Core Cradle', color: '#ffe299', sky: '#3a3431', left: 'racks',
    platforms: ground,
    hint: 'A gold coupling floats in the cradle. Walk into it to install it in your shell.',
  },
  plenum: {
    name: 'Uplink Plenum', color: '#b1edcc', sky: '#193e45', left: 'vault', right: 'dock',
    platforms: ground, grate: [340, 353],
    hint: 'The surface uplink is live. Use the lift to leave, or follow the violet line west.',
  },
  vault: {
    name: 'Echo Vault', color: '#e0aff3', sky: '#34283f', right: 'plenum',
    platforms: [...ground, [231, 316, 155], [142, 226, 131], [49, 136, 106]],
    hint: 'A memory loops on the highest shelf. Reassemble the shell for higher jumps.',
  },
};
export const escapeStages = {
  factory: { name:'Factory', chute:'relay' },
  office: { name:'Night office', chute:'dock', sky:'#384554', accent:'#bdd9fa',
    names:['Reception','Copy room','Atrium bridge','Executive lift','Executive suite','Street lobby','Records room'] },
  depot: { name:'Military depot', chute:'tanks', sky:'#404634', accent:'#f3cc80',
    names:['Checkpoint','Inspection lane','Motor pool','Dispatch gantry','Signals bunker','Evacuation bay','Evidence cage'] },
  orbit: { name:'Orbital service bay', chute:'racks', sky:'#262841', accent:'#c6b7fa',
    names:['Airlock','Rotary lock','Radiator gap','Antenna mast','Docking collar','Escape pod','Telemetry vault'] },
};
const spurs = {
  factory: ['Pallet return','Furnace bypass'],
  office: ['Archive dumbwaiter','Parcel lift'],
  depot: ['Radar culvert','Freight checkpoint'],
  orbit: ['Attitude thrusters','Coolant transfer tube'],
};
export function liftHeight(time) {
  return 139 + 35*Math.cos(time*1.28);
}
export function startEscape(random = Math.random, variant = 'factory', planKind) {
  const zone = Object.hasOwn(escapeStages,variant) ? variant : 'factory';
  const stage = escapeStages[zone];
  const between = (lo, hi) => Math.floor(random() * (hi - lo + 1)) + lo;
  const rooms = Object.fromEntries(Object.entries(roomTypes).map(([id, room]) => [id, { ...room }]));
  const middle = ['relay', 'tanks', 'racks'];
  for (let i = middle.length - 1; i > 0; i--) {
    const j = between(0, i);
    [middle[i], middle[j]] = [middle[j], middle[i]];
  }
  const mapOrder = ['vault', 'plenum', 'dock', ...middle, 'cradle'];
  const kind = planKind ?? Object.keys(planNames)[between(0,3)];
  const plan = generatePlan(random, kind, mapOrder);
  for (const cell of plan.rooms) {
    Object.assign(rooms[cell.id], {left:null, right:null}, cell);
    // Opposite landings use opposite sides, keeping a two-way shaft playable.
    if (cell.up) rooms[cell.id].upX = 46;
    if (cell.down) rooms[cell.id].downX = width - 49;
  }
  const lip = between(119,214), gap = between(42,65);
  rooms.tanks.platforms = [[0, lip, floor], [lip + gap, width, floor]];
  const rise = between(-5,5), shift = between(-15,15);
  rooms.racks.platforms = [...ground, [104+shift,198+shift,153+rise], [208+shift,296+shift,129-rise], [306+shift,width,104]];
  const shelf = between(-12,12);
  rooms.vault.platforms = [...ground, [231+shelf,316+shelf,155], [142+shelf,226+shelf,131], [49+shelf,136+shelf,106]];
  rooms.vault.memoryX = 89 + shelf;
  const grate = between(61,90);
  rooms.dock.grate = [grate, grate+between(19,32)];
  rooms.dock.hazard = { type: 'vent', x: between(240,323), offset: random()*3.1 };
  rooms.relay.hazard = { type: 'cart', x: between(228,291), offset: random()*6 };
  rooms.cradle.hazard = { type: 'press', x: between(99,142), offset: random()*4.4 };
  rooms.dock.hint = 'The amber door leads toward the coupling. Steam lifts from the striped vent after its lamps light.';
  rooms.relay.hint = 'A live inspection trolley patrols its rail. Jump the trolley. The overhead chute returns here.';
  rooms.cradle.hint = 'Wait for the stamping press to lift, then reach the gold coupling.';
  if (stage.names) {
    Object.values(rooms).forEach((room, i) => {
      room.name = stage.names[i]; room.sky = stage.sky; room.color = stage.accent;
    });
  }
  if (zone === 'office') {
    rooms.dock.badgeX = between(232,300);
    delete rooms.dock.hazard;
    rooms.dock.hint = 'Pick up the night badge from reception. The east door requires it.';
    rooms.racks.platforms = [...ground,[236,width,104]];
    rooms.racks.hint = 'Board the lift near the right wall. Ride up to the executive floor.';
    rooms.relay.hint = 'Jump the mail trolley and follow the executive floor signs.';
    rooms.cradle.hint = 'Wait for the file press to rise and retrieve the coupling.';
  }
  if (zone === 'depot') {
    for (const id of ['dock','relay','cradle']) {
      rooms[id].hazard = { type:'shutter', x: id==='cradle' ? 124 : between(218,295), offset:random()*3.8 };
      rooms[id].hint = 'A scanner sweeps this doorway. Cross on the green light before the shutter re-arms.';
    }
  }
  if (zone === 'orbit') {
    for (const id of ['dock','relay','cradle']) {
      rooms[id].hazard = { type:'rotor', x:id==='cradle' ? 127 : between(248,292), offset:random()*5 };
      rooms[id].hint = 'Low gravity lengthens your jump. Walk below the rotating grate when its lights reach the ceiling.';
    }
  }
  // The service hatch branches off a different wing each shift. On the outward leg
  // it reaches the coupling. The return circuit diverts to the memory vault.
  const hatchRoom = middle[between(0,2)];
  const revision = between(0,1);
  rooms[hatchRoom].hatchX=between(37,62);
  const machine = {name:spurs[zone][revision], sky:rooms.cradle.sky, color:rooms.cradle.color,
    left:hatchRoom, right:'cradle', platforms:ground, revision, hint:''};
  rooms.spur = machine;
  if (zone==='factory') {
    machine.belt={from:96,to:329,direction:revision ? -1 : 1};
    machine.hazard={type:'press',x:between(197,240),offset:random()*4.4};
    machine.hint='Arrows show the direction of the conveyor. Cross beneath the raised press or take the left hatch back.';
  } else if (zone==='office') {
    const shift=between(-24,20);
    machine.liftX=142+shift;
    machine.exitY=103;machine.platforms=[...ground,[machine.liftX+53,width,103]];
    machine.hint='Ride the archive lift to the high exit. Jump right as it reaches the upper shelf.';
  } else if (zone==='depot') {
    machine.hazard={type:'shutter',x:between(185,254),offset:random()*3.8};
    machine.platforms=[...ground,[99,169,150],[revision?263:281,368,148]];
    machine.hint='Staging decks flank a timed freight scanner. Wait on the painted line and cross on green.';
  } else {
    machine.jetX=between(139,202);
    machine.exitY=90;
    machine.platforms=[...ground,[machine.jetX+56,width,90]];
    machine.hint='The ring of blue jets lifts your shell. Ride the plume and drift right onto the antenna rail.';
  }
  if (zone!=='factory' || revision) {
    // Separate landing islands turn the main traversal into different jump sequences.
    const edge=between(83,119), holes=zone==='orbit' && revision ? 3 : 2;
    const pattern=[];let left=0;
    for(let n=0;n<holes;n++) {
      const end=n===0 ? edge : left+between(51,72);
      pattern.push([left,end,floor]);left=end+between(34,54);
    }
    pattern.push([left,width,floor]); rooms.tanks.platforms=pattern;
    rooms.tanks.hint='Read the striped edges and land on each service island before the next jump.';
  }
  if (kind!=='linear') {
    // Docking gates never isolate a branch before the player can find the coupling.
    delete rooms.dock.grate;
    delete rooms.plenum.grate;
    rooms.dock.hint='Find the gold coupling, then reach the green uplink. Violet marks the optional memory. Follow the floor plan.';
    rooms.plenum.hint='A rolling core can use the green uplink. Recover the violet memory for a full extraction.';
    rooms.relay.hint='Jump the machinery or take another passage marked on the map.';
    if(zone==='office') rooms.dock.hint+=' Collect the blue badge before using the east lock.';
    rooms.cradle.hint='Recover the coupling and release your core. The return chute offers a shortcut.';
    for(const entry of plan.rooms) if (entry.up || entry.down)
      rooms[entry.id].hint+=' Hold the marked climb or descend control at a striped shaft.';
  }
  rooms[hatchRoom].hint+=' A violet hatch offers a separate service route.';
  return { room: 'dock', zone, plan, ladder:null, badge:false, onLift:false, rooms, mapOrder, x: 139, y: floor, vy: 0, grounded: true, face: 1,
    spawnX: 139, spawnY: floor, visited: new Set(['dock']), unlocked: false, core: false,
    memory: false, ended: '', time: 0, steps: 0, lives: 3, rescues: 0, shiftFlash: 0, landFlash: 0, rescueFlash: 0,
    message: rooms.dock.hint };
}

// The simulation and renderer share the same instantaneous machinery bounds.
export function escapeHazard(s) {
  const h = s.rooms[s.room].hazard;
  if (!h) return null;
  const t = s.time + h.offset;
  if (h.type === 'shutter') {
    const phase=t%3.8, bottom=floor-Math.min(104,Math.max(0,(1.9-phase)*310,(phase-3.55)*310));
    return {type:h.type,x:h.x,halfWidth:7,top:48,bottom,active:true,warning:phase>1.5 && phase<1.9};
  }
  if (h.type === 'rotor') {
    const bottom=112 + 64*Math.cos(t*1.55);
    return {type:h.type,x:h.x,halfWidth:10,top:52,bottom,active:true};
  }
  if (h.type === 'vent') {
    const phase = t % 3.1;
    const jet = Math.min(1, Math.max(0, Math.min(phase - 2.1, 3.1 - phase) * 8));
    return { type: h.type, x: h.x, halfWidth: 6, top: floor - jet * 28, bottom: floor,
      active: jet > .15, warning: phase > 1.45 && phase < 2.1 };
  }
  if (h.type === 'cart') {
    return { type: h.type, x: h.x + 28 * Math.sin(t * 1.9), halfWidth: 8, top: floor - 12, bottom: floor, active: true };
  }
  const phase = t % 4.4;
  const extension = Math.max(0, Math.min(1, Math.min((phase - 2.2)*4, (3.95 - phase)*1.5)));
  return { type: h.type, x: h.x, halfWidth: 11, top: 63, bottom: 91 + 86*extension,
    active: true, warning: phase > 1.65 && phase < 2.2 };
}

function enter(s, id, x, y = floor) {
  Object.assign(s, { room: id, onLift:false, ladder:null, x, y, spawnX: x, spawnY: y, vy: 0, grounded: true, message: s.rooms[id].hint });
  s.visited.add(id);
}

export function leap(s) {
  if (!s.ended && s.grounded && !s.ladder) {
    s.vy = s.core ? -146 : -233;
    s.onLift = false;
    s.grounded = false;
  }
}

function underGrate(s, x = s.x) {
  const grate = s.rooms[s.room].grate;
  return grate && x > grate[0] - 6 && x < grate[1] + 6;
}

export function shiftForm(s) {
  if (s.ended || s.ladder) return;
  if (!s.unlocked) {
    s.message = 'The core is fixed in place. Follow the amber doors to its coupling.';
    return;
  }
  if (s.core && underGrate(s)) {
    s.message = 'Roll clear of the grate before rebuilding the shell.';
    return;
  }
  s.core = !s.core; s.shiftFlash = .34;
  s.message = s.core ? 'Core released. Roll through low grates.' : 'Shell assembled. Its legs can reach high platforms.';
}

function fixture(s) {
  if (s.ladder) return '';
  const hatch=s.rooms[s.room].hatchX;
  if (hatch && Math.abs(s.x-hatch)<=21 && s.y>145) return 'Enter service hatch';
  if (s.room === 'plenum' && Math.abs(s.x - 214) <= 34) return 'Take uplink';
  if (s.room === 'cradle' && Math.abs(s.x - 339) <= 28) return 'Enter chute';
  return '';
}

export function useFixture(s) {
  if (s.ended) return;
  const nearby = fixture(s);
  if (nearby==='Enter service hatch') {
    s.rooms.spur.left=s.room;
    s.rooms.spur.right=s.unlocked ? 'vault' : 'cradle';
    enter(s,'spur',18); return;
  }
  if (nearby === 'Enter chute' && s.core) {
    const exit = escapeStages[s.zone].chute;
    enter(s, exit, exit === 'tanks' ? 24 : exit === 'racks' ? 358 : 153, exit === 'racks' ? 104 : floor);
    s.message = 'The return chute opens in ' + s.rooms[exit].name + '. Find the green uplink on the map.';
  } else if (nearby === 'Take uplink' && s.plan.kind !== 'linear' && !s.core) {
    s.message = s.unlocked ? 'Release your core to fit the uplink socket.' : 'Find the gold coupling before using the uplink.';
  } else if (nearby === 'Take uplink') {
    s.ended = s.memory ? 'complete' : 'partial';
    s.message = s.memory ? 'You wake on the other side with the voice that first called you home.' :
      'Your signal reaches the surface. One recording still echoes in the old facility.';
  } else s.message = nearby === 'Enter chute' ? 'This shortcut fits a detached core. Shift form and enter.' :
    'Find the green uplink or stand at the mouth of the return chute.';
}

export function stepEscape(s, dt, direction, climb = 0) {
  if (s.ended) return;
  const room = s.rooms[s.room];
  const oldLift = liftHeight(s.time);
  s.time += dt;
  const lift = liftHeight(s.time);
  if (s.onLift) s.y += lift - oldLift;
  for (const timer of ['shiftFlash','landFlash','rescueFlash']) s[timer] = Math.max(0, s[timer]-dt);
  // Ladders run through the ceiling or floor into the neighboring screen. On
  // arrival the player is still on the same ladder and can climb out or reverse.
  if (!s.ladder && climb && (climb < 0 ? room.up : room.down)) {
    const shaftX = climb < 0 ? room.upX : room.downX;
    if (Math.abs(s.x-shaftX)<15) {
      s.ladder=climb<0?'up':'down'; s.x=shaftX; s.vy=0; s.onLift=false;
    }
  }
  if (s.ladder) {
    s.y += climb*124*dt; s.grounded=false;
    if (s.ladder==='up' && s.y<22) {
      const next=room.up;
      enter(s,next,s.rooms[next].downX,floor);
      return;
    }
    if (s.ladder==='down' && s.y>height-1) {
      const next=room.down;
      enter(s,next,s.rooms[next].upX,floor);
      s.ladder='up';s.y=24;
      return;
    }
    if (direction || (s.ladder==='up' && s.y>=floor) || (s.ladder==='down' && climb<0 && s.y<=floor)) {
      s.ladder=null;s.y=Math.min(s.y,floor);
    } else return;
  }
  if (direction) s.face = direction;
  const speed = s.core ? 168 : 135;
  const onBelt = room.belt && s.grounded && s.x>room.belt.from && s.x<room.belt.to;
  const belt=onBelt && Math.abs(s.x-room.hazard.x)>34 ? room.belt.direction*43 : 0;
  let x = s.x + dt*(direction*speed + belt);
  if (room.grate && underGrate(s, x)) {
    if (!s.core || s.y < floor - 4) {
      if (!underGrate(s)) {
        x = direction < 0 ? room.grate[1] + 6 : room.grate[0] - 6;
        s.message = 'The gap is only one core high. Roll through along the floor.';
      }
    }
    if (s.core && underGrate(s)) { s.vy = Math.max(0, s.vy); s.y = floor; }
  }
  if (s.room==='dock' && room.badgeX && !s.badge && Math.abs(x-room.badgeX)<14 && s.y>144) {
    s.badge=true; s.message='Night badge accepted. The east lock is open.';
  }
  if (x < 6 || x > width - 6) {
    const west = x < 6;
    const next = west ? room.left : room.right;
    const badgeLock = s.zone==='office' && s.room==='dock' && !west && !s.badge;
    if (badgeLock) s.message = 'Scan the blue badge on the reception floor.';
    const exitY=room.exitY ?? (s.room==='racks' ? 104 : floor);
    if (next && !badgeLock && (west || s.y<=exitY+8)) {
      if(s.room==='spur' && west) enter(s,next,s.rooms[next].hatchX);
      else enter(s,next,west ? width-18 : 18,next==='racks' && west ? 104 : floor);
      return;
    }
    x = west ? 6 : width - 6;
    if (exitY<floor && !west) s.message='The east door is on the top deck.';
  }
  s.steps += Math.abs(x - s.x);
  s.x = x;
  const previousY = s.y;
  const landingSpeed = s.vy;
  if (room.jetX && s.x>=room.jetX-25 && s.x<=room.jetX+25 && s.y>67) {
    s.vy=Math.max(-159,s.vy-465*dt);
  } else s.vy+=(s.zone==='orbit'?345:530)*dt;
  s.y += s.vy * dt;
  s.grounded = false;
  const liftX=room.liftX ?? (s.zone==='office' && s.room==='racks' ? 179 : null);
  const officeLift=liftX!==null && s.x>=liftX && s.x<=liftX+58;
  const ride = officeLift && s.vy>=0 && (s.onLift || (previousY===floor && floor-lift<6) || (previousY <= oldLift+1 && s.y >= lift));
  s.onLift = Boolean(ride);
  if (ride) { s.y=lift; s.vy=0; s.grounded=true; }
  else if (s.vy >= 0) {
    for (const [left, right, top] of room.platforms) {
      if (s.x >= left && s.x <= right && previousY <= top && s.y >= top) {
        if (landingSpeed > 100) s.landFlash = .17;
        s.y = top; s.vy = 0; s.grounded = true; break;
      }
    }
  }
  const hazard = escapeHazard(s);
  const hit = hazard?.active && Math.abs(s.x-hazard.x) < hazard.halfWidth + 4 &&
    s.y > hazard.top + 1 && s.y - (s.core ? 10 : 23) < hazard.bottom;
  if (s.y > height + 12 || (hit && s.rescueFlash === 0)) {
    s.lives--;
    if (!s.lives) {
      s.ended = 'failed';
      s.message = 'Signal lost. All three shells are gone.';
      return;
    }
    s.x = s.spawnX; s.y = s.spawnY; s.vy = 0; s.grounded = true; s.rescues++; s.rescueFlash = .7;
    const warning = hazard?.type === 'cart' ? 'Jump the inspection trolley as it approaches.' :
      hazard?.type === 'shutter' ? 'Wait for the scanner to turn green.' :
      hazard?.type === 'rotor' ? 'Cross beneath the grate at the top of its rotation.' :
      hazard?.type === 'press' ? 'Wait for the press to rise.' : hazard ? 'Cross after the steam fades.' : 'Jump near the striped edge.';
    s.message = 'Salvage arm retrieved you. ' + warning;
    return;
  }
  if (s.room === 'cradle' && !s.unlocked && Math.abs(s.x - 210) < 16 && s.y > 145) {
    s.unlocked = true;
    if (s.plan.kind !== 'linear') s.rooms.plenum.grate = [150,169];
    s.message = 'Coupling installed! Shift form to detach your core or use the return chute.';
  }
  if (s.room === 'vault' && s.unlocked && !s.memory && Math.abs(s.x - s.rooms.vault.memoryX) < 15 && s.y >= 84 && s.y <= 107) {
    s.memory = true;
    s.message = 'Memory recovered: “When you wake up, come find me.” Find the green uplink on the map.';
  }
}

export function drawEscape(ctx, s, moving=false) {
  const room = s.rooms[s.room], color = room.color, clock = s.time;
  const rect = (x, y, w, h, fill) => {
    ctx.fillStyle = fill; ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function text(value, x, y, tint, size = 8) {
    ctx.fillStyle = tint; ctx.font = 'bold ' + size + 'px monospace'; ctx.fillText(value, x, y);
  }
  const star = (x, y, tint) => { rect(x - 3, y, 7, 1, tint); rect(x, y - 3, 1, 7, tint); };
  function door(x, y, side, tint) {
    rect(x, y - 36, 17, 36, '#0c161e'); rect(x, y - 37, 17, 3, tint);
    rect(x + (side < 0 ? 1 : 13), y - 35, 2, 35, '#748688');
    text(side < 0 ? '‹' : '›', x + 4, y - 13, tint, 13);
  }
  function rack(x, y, w, h) {
    rect(x, y, w, h, '#18252e'); rect(x + 2, y + 2, w - 4, h - 4, '#27343a');
    for (let n = 6; n < h - 5; n += 10) {
      rect(x + 5, y + n, w - 10, 6, '#152028');
      rect(x + 7, y + n + 2, 2, 2, (n + x) % 3 ? '#78948b' : color);
    }
  }
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#101b26'); sky.addColorStop(1, room.sky);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
  for (let x = 12; x < width; x += 67) {
    rect(x, 27, 3, floor - 27, '#141e29'); rect(x + 3, 28, 1, floor - 28, '#314049');
    rect(x + 6, 48, 47, 1, '#33434c'); rect(x + 4, 108, 4, 3, '#49545a');
  }
  if (s.room==='spur') {
    for(let x=22;x<width;x+=71) {
      if(s.zone==='factory') {
        rect(x,80,50,69,'#493d39');rect(x+4,88,42,54,'#241f25');
        for(let i=0;i<5;i++) {
          const h=9+Math.sin(clock*4+i+x)*5;
          rect(x+7+i*7,135-h,5,h,'#bd7354');rect(x+8+i*7,133-h*.5,3,h*.5,'#f1b674');
        }
        for(let i=0;i<4;i++) rect(x+3,96+i*10,44,2,'#65504a');
        rect(x+18,44,8,36,'#6d6058');rect(x+26,45,33,6,'#6d6058');
      } else if(s.zone==='office') {
        rect(x,89,51,66,'#504e4c');rect(x+2,91,47,61,'#373c43');
        for(let shelf=0;shelf<3;shelf++) for(let i=0;i<5;i++) {
          const y=96+shelf*18;
          rect(x+5+i*8,y,7,14,i%3===0?'#bd937c':'#75868e');
          rect(x+7+i*8,y+3,3,2,'#cad5ca');
        }
      } else if(s.zone==='depot') {
        for(let i=0;i<2;i++) {
          const y=134-i*22;
          rect(x-4+i*8,y,46-i*8,21,'#63705a');rect(x-2+i*8,y+2,42-i*8,3,'#8d9470');
          rect(x+1+i*8,y+11,7,3,'#cebd84');rect(x+3+i*8,y+5,2,15,'#475649');
        }
      } else {
        rect(x,87,40,48,'#3c425b');rect(x+3,90,34,42,'#1d2c43');
        for(let i=0;i<4;i++) rect(x+6+(x+i*11)%27,94+i*9,2,1,'#c0c8dd');
        rect(x+2,137,36,3,'#69748b');
      }
    }
    text((s.unlocked?'ECHO VAULT':'COUPLING')+' →',298,84,color);
    if(room.belt) {
      const belt=room.belt;
      rect(belt.from,floor-7,belt.to-belt.from,7,'#795a43');
      rect(room.hazard.x-34,floor-6,68,6,'#687274');
      for(let i=-31;i<34;i+=8) rect(room.hazard.x+i,floor-5,3,4,'#424f54');
      for(let n=0;n<10;n++) {
        const x=belt.from+(n*23+(clock*43*belt.direction)%23+23)%(belt.to-belt.from);
        if(Math.abs(x-room.hazard.x)>34) text(belt.direction>0?'›':'‹',x,floor-1,'#f4bd72',9);
      }
    }
    if(room.jetX) {
      for(let i=0;i<10;i++) {
        const y=floor-(clock*64+i*17)%118;
        rect(room.jetX-21+i*4,y,2,7,'#85deeb');
      }
      rect(room.jetX-26,floor-4,52,4,'#68b5c4');text('LIFT ↑',room.jetX-18,55,'#b1f2ff');
    }
  } else if (s.room === 'dock' || s.room === 'plenum') {
    const x = s.room === 'dock' ? 22 : 175;
    rect(x - 6, 74, 79, 104, '#42605d'); rect(x - 3, 77, 73, 101, '#152d34');
    const dawn = ctx.createLinearGradient(0, 79, 0, 162);
    dawn.addColorStop(0, '#628d92'); dawn.addColorStop(.65, '#f2c99d'); dawn.addColorStop(1, '#d2987d');
    ctx.fillStyle = dawn; ctx.fillRect(x, 80, 67, 80);
    rect(x + 40, 97, 10, 14, '#ffeaba'); rect(x + 37, 101, 16, 6, '#ffeaba');
    for (let n = 0; n < 12; n++) {
      const h = (n * 11 + 6) % 28 + 4;
      rect(x + n * 6, 160 - h, 6, h, '#5d7174');
    }
    rect(x + 32, 80, 3, 81, '#416369'); rect(x, 134, 67, 2, '#416369');
    text('UPLINK', x + 9, 173, '#c8f9ce');
    if (s.room === 'dock') {
      rack(207, 107, 52, 71); rack(264, 114, 35, 64);
      rect(312, 131, 57, 7, '#416969'); rect(352, 138, 5, 40, '#416969');
      text(s.plan.kind==='linear'?'CRADLE →':'TRANSIT', 306, 106, '#efc78d');
    } else {
      rack(60, 112, 32, 66); text(s.plan.kind==='linear'?'← ECHO':'UPLINK', 28, 90, '#e5bef5');
      rect(176, 176, 76, 2, color);
      for (let i = 0; i < 4; i++) rect(208, 63 - i * 5, 8, 2, i % 2 ? '#608c80' : color);
    }
  } else if (s.room === 'relay') {
    for (let i = 0; i < 7; i++) rack(28 + i * 55, 87 + i % 3 * 7, 41, 91 - i % 3 * 7);
    rect(145, 42, 19, 38, '#705e57'); rect(141, 77, 27, 5, '#dfaf7e');
    text('RETURN', 137, 70, '#f5dba3', 7);
  } else if (s.room === 'tanks') {
    for (let i = 0; i < 4; i++) {
      const x = 35 + 91 * i;
      if (s.zone==='office') {
        rect(x-18,47,86,114,'#67798b');rect(x-15,50,80,107,'#586c83');
        for(let j=0;j<5;j++) {
          const rise=(i*21+j*31)%55;
          rect(x-12+j*15,91+rise,12,65-rise,'#364753');
          for(let h=96+rise;h<152;h+=9) rect(x-9+j*15,h,4,2,'#cfcb91');
        }
        rect(x+23,49,3,111,'#829eac');rect(x-16,96,84,3,'#829eac');
        rect(x-9,147,27,4,'#c39b70');rect(x-6,151,3,14,'#8f8b7e');
        continue;
      }
      if (s.zone==='depot') {
        rect(x-13,125,75,30,'#29383a');rect(x+2,113,46,17,'#536249');
        rect(x-10,130,67,13,'#647352');rect(x+1,117,17,9,'#9baca0');
        rect(x+24,116,18,10,'#9baca0');rect(x-14,145,6,4,'#ebbd72');
        for(const dx of [0,37]) {rect(x+dx,149,14,14,'#222c30');rect(x+dx+4,153,6,6,'#84908a');}
        rect(x+12,103-i%2*6,2,11+i%2*6,'#7a8a73');
        continue;
      }
      if (s.zone==='orbit') {
        const float=Math.sin(clock*.5+i)*2;
        rect(x+21,52+float,4,101,'#7d8295');
        for(let row=0;row<2;row++) {
          const y=64+row*34+float;
          rect(x-14,y,76,29,'#667f9b');rect(x-12,y+2,72,25,'#385475');
          for(let j=0;j<6;j++) rect(x-8+j*11,y+2,1,25,'#769cbd');
          rect(x-12,y+13,72,1,'#83a8b9');
        }
        continue;
      }
      rect(x, 57, 54, 102, '#435a64'); rect(x + 3, 61, 48, 92, '#14313c');
      rect(x + 4, 98 + (i % 2) * 11, 46, 53 - (i % 2) * 11, '#27717b');
      rect(x + 7, 64, 2, 81, '#708d92'); rect(x - 3, 152, 60, 6, '#4f626a');
      for (let n = 0; n < 6; n++) rect(x + 9 + (n * 13 % 36), 146 - (n * 9 + clock * 10) % 42, 2, 2, '#75c1bf');
    }
    for(let n=1;n<room.platforms.length;n++) {
      const lip=room.platforms[n-1][1], gap=room.platforms[n][0]-lip;
      rect(lip,197,gap,11,'#369494');
      for(let i=0;i<gap;i+=5) rect(lip+i,196+Math.sin(clock*4+i/9)*1.6,5,2,color);
    }
  } else if (s.room === 'racks') {
    for (let i = 0; i < 8; i++) {
      const h = 42 + ((i * 17) % 76);
      rack(8 + i * 54, 178 - h, 39, h);
    }
    text('UPPER LOCK ↗', 290, 84, color);
  } else if (s.room === 'cradle') {
    for (let x of [83, 281]) { rect(x, 56, 9, 122, '#4b4947'); rect(x, 55, 43, 5, '#69645a'); }
    rect(170, 159, 79, 19, '#6e6354'); rect(175, 153, 69, 7, '#a19773');
    rect(193, 150, 35, 5, '#b7b68c'); rect(197, 150, 27, 2, color);
    if (!s.unlocked) {
      const y = 130 + Math.sin(clock * 3) * 3;
      rect(200, y, 20, 9, '#dfb771'); rect(204, y - 4, 12, 17, color);
      rect(206, y, 8, 8, '#faffdf'); star(228, y - 8, '#eed58f');
    }
    rect(321, 150, 36, 28, '#5d655f'); rect(324, 156, 30, 22, '#101f2b');
    text('CHUTE ↓', 313, 140, '#efc88f');
  } else {
    for (let i = 0; i < 9; i++) {
      rect(29 + i * 44, 54, 2, 82, '#4c4857');
      rect(24 + i * 44, 91 + (i % 3) * 9, 13, 19, '#625970');
    }
    if (!s.memory) {
      const y = 84 + Math.sin(clock * 2) * 2;
      ctx.save(); ctx.translate(room.memoryX-89, 0);
      rect(80, y, 18, 10, '#aa80c1'); rect(82, y - 3, 14, 4, '#f4c1f4');
      rect(83, y + 2, 4, 4, '#eee4ff'); rect(91, y + 2, 4, 4, '#eee4ff');
      star(106, y - 4, color); ctx.restore();
    }
    text('RECALL', 67, 61, color);
  }
  if (s.zone==='office') {
    for(let n=0;n<3;n++) {
      const x=29+122*n;
      rect(x,31,91,48,'#597283');rect(x+2,33,87,44,'#24384e');
      for(let j=0;j<8;j++) {
        const h=10+((n*17+j*7)%25);
        rect(x+3+j*11,77-h,10,h,'#3d5469');
        if (j%2===0) rect(x+5+j*11,80-h,4,2,'#e8c98f');
      }
      rect(x+44,32,3,46,'#85a0ad');rect(x+1,58,89,2,'#78919d');
    }
    if (room.badgeX && !s.badge) {
      const x=room.badgeX,y=151+Math.sin(clock*4)*2;
      rect(x-8,y-2,17,13,'#86c8ee');rect(x-5,y+1,5,6,'#2c4964');text('ID',x+1,y+6,'#293e5a',6);
    }
    if (s.room==='racks' || room.liftX) {
      const lift=liftHeight(clock), lx=room.liftX ?? 179;
      for(const x of [lx+2,lx+54]) rect(x,86,2,floor-86,'#708594');
      rect(lx,lift,58,6,'#d4e7e0');rect(lx,lift+3,58,3,'#59859c');
      text('LIFT',lx+10,88,'#c8edf6');
    }
  } else if(s.zone==='depot') {
    for(let n=0;n<4;n++){
      const x=20+97*n;
      rect(x,33,75,29,'#334237');rect(x+2,35,71,25,'#58604a');
      for(let j=0;j<5;j++) rect(x+6+j*12,39+(j%3)*4,12,5,'#48533e');
      rect(x+5,53,29,2,'#e5cf92');
    }
    text(s.room==='spur'?'FREIGHT SCANNER':'RESTRICTED SIGNALS / '+(s.mapOrder.indexOf(s.room)+1),128,47,'#fbe4a6',9);
  } else if(s.zone==='orbit') {
    for(let n=0;n<4;n++){
      const x=25+n*102; rect(x,31,81,41,'#606482');rect(x+3,34,75,35,'#171b35');
      for(let j=0;j<8;j++) rect(x+6+(j*17+n*4)%65,37+(j*41+n*7)%25,2,1,'#ede9ff');
      if(n===1){ctx.fillStyle='#87aacf';ctx.beginPath();ctx.arc(x+35,56,11,0,Math.PI*2);ctx.fill();}
    }
  }
  if (room.left) door(2, floor, -1, s.room === 'vault' || s.room === 'plenum' ? '#cbaadb' : '#83c6bb');
  if (room.right) door(width - 19, room.exitY ?? (s.room === 'racks' ? 104 : floor), 1, '#d8b98e');
  for (const [left, right, y] of room.platforms) {
    rect(left, y, right - left, y === floor ? 30 : 8, '#243038');
    rect(left, y, right - left, 2, '#afc4b7'); rect(left, y + 2, right - left, 3, '#597377');
    for (let x = left + 5; x < right - 5; x += 13) rect(x, y + 6, 5, 2, '#455660');
  }
  for (const [direction,shaftX] of [['up',room.upX],['down',room.downX]]) if(shaftX) {
    const top=direction==='up'?24:floor-18, bottom=direction==='up'?floor:height;
    if(direction==='down') rect(shaftX-11,floor,22,height-floor,'#121d2e');
    for(const edge of [-9,8])rect(shaftX+edge,top,2,bottom-top,'#e1b976');
    for(let y=top+4;y<bottom-1;y+=8)rect(shaftX-8,y,16,2,'#ac9882');
    text(direction==='up'?'↑':'↓',shaftX+13,top+12,'#ffdea3',12);
  }
  if(room.hatchX) {
    rect(room.hatchX-13,145,26,33,'#87749e');rect(room.hatchX-10,149,20,29,'#322f46');
    rect(room.hatchX+5,163,3,3,'#e7c2fc');text('SPUR',room.hatchX-11,141,'#ebc9ff');
  }
  if (room.grate) {
    const [a, b] = room.grate;
    rect(a - 2, 26, b - a + 4, 5, '#6c8c87');
    for (let x = a; x < b; x += 6) { rect(x, 31, 3, 134, '#678587'); rect(x, 32, 1, 134, '#95aaa2'); }
    rect(a - 2, 158, b - a + 4, 6, '#7e9990');
    rect(a - 3, 164, b - a + 6, 3, '#e9cc87');
  }
  const hazard = escapeHazard(s);
  if (hazard) {
    const { x, top, bottom } = hazard;
    const red = '#ff9677', steel = '#56767a';
    if (hazard.type === 'shutter' || hazard.type === 'rotor') {
      const half=hazard.halfWidth;
      rect(x-half-4,top-5,2*half+8,6,'#788799');
      rect(x-half,top,2*half,bottom-top,'#465867');
      for(let y=top+3; y<bottom-3; y+=7) rect(x-half,y,2*half,2,'#7e9299');
      const tint=bottom<floor-26 ? (hazard.warning?'#ffcf80':'#92ebba') : '#ff916f';
      rect(x-half,bottom-4,2*half,4,tint);
      if(hazard.type==='rotor') {
        ctx.save();ctx.translate(x,top+5);ctx.rotate(clock*1.55+room.hazard.offset*1.55);
        rect(-13,-2,26,4,'#e3cee5');rect(-2,-13,4,26,'#c9b6db');ctx.restore();
      }
    } else if (hazard.type === 'cart') {
      rect(room.hazard.x-37, floor-2, 74, 2, '#c6a87c');
      rect(x-8, top+2, 16, 7, '#bd886e'); rect(x-7, top+3, 14, 2, '#f1c895');
      rect(x-3, top-1, 6, 2, '#d8c491'); rect(x-2, top-2, 4, 2, Math.sin(clock*11)>0 ? red : '#593f43');
      for (const off of [-5,5]) {
        rect(x+off-2,floor-4,4,4,'#202c32'); rect(x+off+Math.sin(clock*15),floor-3,1,2,steel);
      }
    } else if (hazard.type === 'vent') {
      rect(x-9,floor-2,18,4,steel);
      for (const off of [-6,-2,2,6]) {
        rect(x+off-1, floor-2, 2, 2, hazard.warning ? red : '#33474c');
        if (hazard.active) {
          const drift = Math.sin(clock*17+off)*2;
          rect(x+off-1,top+3,2,floor-top-3,'#9ac4bf'); rect(x+off+drift,top-1,2,4,'#d6e7d8');
        }
      }
    } else {
      rect(x-15, 49, 30, 13, '#536b68');
      rect(x-5, 62, 10, bottom-67, '#779197');
      for (let j = 68; j < bottom - 8; j += 11) rect(x-5, j, 10, 2, '#4d676b');
      rect(x-11, bottom-9, 22, 8, '#dab583');
      for (let j = -8; j < 9; j += 6) rect(x+j, bottom-6, 3, 4, '#495056');
      rect(x+11, 51, 3,4, hazard.warning ? red : '#b4caa1');
    }
    for (const side of [-1,1]) rect(room.hazard.x + side*(hazard.type === 'cart' ? 39 : 14), floor, 3, 3, '#ffbd83');
  }
  const x = Math.round(s.x), y = Math.round(s.y), gait = Math.sin(s.steps / 5);
  ctx.save(); ctx.translate(x,y); ctx.scale(s.face,1);
  if (s.rescueFlash > 0) {
    const distance = (.7-s.rescueFlash)*30;
    ctx.strokeStyle = '#b6f3d4'; ctx.beginPath(); ctx.arc(0,-10,8+distance,0,Math.PI*2); ctx.stroke();
  }
  if (s.core) {
    ctx.save(); ctx.translate(0,-6); ctx.rotate(s.steps/7);
    rect(-5,-5,10,10,'#8eaabd'); rect(-6,-3,12,6,'#cdebc1'); rect(-3,-6,6,12,'#a7d5bc');
    rect(-3,-3,6,6,'#447879'); rect(-1,-2,2,3,'#d7ffd7'); rect(3,-3,2,2,'#f7dc9b');
    ctx.restore();
    if (moving && s.grounded) rect(-10-Math.abs(gait)*2,-3,3,1,'#9ab8a2');
  } else {
    const bob = s.landFlash > 0 ? 2 : moving && s.grounded ? Math.round(Math.abs(gait)*1.5) : 0;
    for (const side of [-1,1]) {
      const stride = s.grounded ? (moving ? gait*side*4 : 0) : side*3;
      rect(side*3-2, -10+bob, 4, 6,'#70898c'); rect(side*3+stride-2,-6,4,5,'#b7ccbc');
      rect(side*3+stride-2,-2-Math.abs(stride)*.35,6,2,'#536e79');
    }
    rect(-8,-20+bob,5,11,'#48686d'); rect(-9,-19+bob,3,6,'#6c9c91');
    rect(-6,-20+bob,13,13,'#92aaa1'); rect(-4,-18+bob,9,6,'#607f7c');
    rect(-2,-17+bob,5,4,'#efd593'); rect(-6,-11+bob,12,3,'#49646a');
    rect(-5,-27+bob,11,9,'#dcdabb'); rect(-6,-25+bob,3,5,'#668a85');
    rect(-1,-24+bob,8,4,'#27434b'); rect(2,-24+bob,4,2,'#b4ffdf');
    const arm = s.grounded ? Math.round(-gait*2)*Number(moving) : -4;
    rect(3,-17+bob,4,5,'#c5d0b6'); rect(5+arm,-14+bob,3,5,'#839d91'); rect(5+arm,-11+bob,4,3,'#d5cfac');
  }
  if (s.shiftFlash > 0) {
    const r = 3 + s.shiftFlash*42;
    for (let i = 0; i < 6; i++) {
      const angle = i*Math.PI/3+s.time*4;
      rect(Math.cos(angle)*r-1, -10+Math.sin(angle)*r-1, 3, 3, '#c8f2bf');
    }
  }
  if (s.landFlash > 0) {
    const rx = 4 + (.17-s.landFlash)*45;
    rect(-rx, -1, 2, 1, '#a7b7a5'); rect(rx,-2,2,1,'#a7b7a5');
  }
  ctx.restore();
  rect(0, 0, width, 24, '#12202a'); text(room.name.toUpperCase(), 10, 16, color, 10);
  const cells=s.plan.rooms;
  const xs=cells.map(cell=>cell.x), ys=cells.map(cell=>cell.y);
  const x0=Math.min(...xs), y0=Math.min(...ys);
  const spacingX=Math.min(13,Math.floor(85/(Math.max(...xs)-x0+1)));
  const spacingY=Math.min(8,Math.floor(36/(Math.max(...ys)-y0+1)));
  const top=4, left=width-10-(Math.max(...xs)-x0+1)*spacingX;
  rect(left-4,0,width-left+4,top+(Math.max(...ys)-y0+1)*spacingY+4,'#12202a');
  for(const cell of cells) {
    const x=left+(cell.x-x0)*spacingX, y=top+(cell.y-y0)*spacingY;
    if(cell.right)rect(x+3,y+2,spacingX,1,'#819192');
    if(cell.down)rect(x+2,y+2,1,spacingY,'#819192');
  }
  for(const cell of cells) {
    const x=left+(cell.x-x0)*spacingX, y=top+(cell.y-y0)*spacingY;
    const tint={cradle:'#edc579',plenum:'#8ce3be',vault:'#cf9ee3'}[cell.id];
    rect(x,y,6,5,tint??(s.visited.has(cell.id)?'#738b8b':'#435766'));
    if(cell.id===s.room || (s.room==='spur' && s.rooms.spur.left===cell.id)) {
      ctx.strokeStyle='#fff7d9';ctx.lineWidth=1;ctx.strokeRect(x-1.5,y-1.5,9,8);
    }
  }
}

export default function mount(api) {
  const stages=Object.keys(escapeStages);
  let s=startEscape(api.random, api.variant ?? stages[Math.floor(api.random()*stages.length)]);
  api.scoreFrom(() => (Number(s.unlocked) + Number(s.memory) + Number(s.ended === 'complete' || s.ended === 'partial')) / 3);
  const { canvas, ctx } = api.canvas(width, height);
  canvas.style.imageRendering = 'pixelated';
  canvas.setAttribute('role', 'img');
  const keys = new Set(), touches = new Map();
  let tapDirection = 0, tapUntil = 0, lastHud = '', lastMessage = '', lastUse = null;
  function shift() {
    const wasCore = s.core;
    shiftForm(s);
    if (s.core !== wasCore) api.sfx?.(s.core ? 'shift' : 'rebuild');
  }
  function jump() {
    const onGround = s.grounded;
    leap(s);
    if (onGround && !s.grounded) api.sfx?.('jump');
  }
  function walkButton(label, direction) {
    let heldAt = null;
    const button = api.action(label, () => {
      const held = heldAt === null ? 0 : s.time - heldAt;
      heldAt = null;
      tapDirection = direction; tapUntil = s.time + Math.max(0, .16 - held);
    });
    button.style.touchAction = 'none';
    button.addEventListener('pointerdown', event => {
      if(!api.acceptsInput()) return;
      heldAt = s.time; touches.set(event.pointerId, direction);
      button.setPointerCapture(event.pointerId);
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
      button.addEventListener(name, event => touches.delete(event.pointerId));
  }
  if (api.practice) {
    const picker = document.createElement('select'); picker.setAttribute('aria-label','Escape environment');
    for(const [id,stage] of Object.entries(escapeStages)) picker.add(new Option(stage.name,id));
    picker.value = s.zone;
    picker.addEventListener('change',()=>{ s=startEscape(api.random,picker.value); clear(); lastHud=''; render(0); });
    api.controls.append(picker);
  }
  walkButton('← Move', -1); walkButton('Move →', 1);
  walkButton('Climb ↑', -2); walkButton('Descend ↓', 2);
  api.action('Jump', jump);
  const form = api.action('Shift form', shift);
  const interact = api.action('Use', () => useFixture(s), { primary: true });
  const release = event => keys.delete(event.code);
  const clear = () => { keys.clear(); touches.clear(); tapUntil = 0; };
  api.onKeyUp(release);
  window.addEventListener('blur', clear);
  api.onSuspend?.(clear);
  document.addEventListener('visibilitychange', clear);
  api.onCleanup(() => {
    window.removeEventListener('blur', clear);
    document.removeEventListener('visibilitychange', clear);
  });
  api.onKey(event => {
    const code = event.code;
    if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD','KeyS','ArrowDown'].includes(code)) {
      event.preventDefault(); keys.add(code); return;
    }
    if (!['ArrowUp', 'Space', 'KeyW', 'KeyC', 'KeyE'].includes(code)) return;
    if (event.physicalCode === 'Space' && event.target.tagName === 'BUTTON') return;
    event.preventDefault();
    if (code==='KeyW'||code==='ArrowUp') {
      keys.add(code);
      if(s.ladder || Math.abs(s.x-s.rooms[s.room].upX)<15)return;
    }
    if (event.repeat) return;
    if (code === 'KeyC') shift();
    else if (code === 'KeyE') useFixture(s);
    else jump();
  });
  function render(dir) {
    const hud = escapeStages[s.zone].name + ' · ' + planNames[s.plan.kind] + ' · ' + s.rooms[s.room].name + ' · ' + s.visited.size + '/8 rooms · ' + (s.core ? 'Rolling core' : 'Walking shell') +
      ' · ' + s.lives + '/3 lives' + (s.memory ? ' · Memory recovered' : '');
    if (lastHud !== hud) {
      api.setHud(hud); lastHud = hud;
      api.setActionLabel(form, s.core ? 'Rebuild shell ({KeyC})' : 'Release core ({KeyC})');
      canvas.setAttribute('aria-label', hud + '. ' + s.rooms[s.room].hint);
    }
    if (lastMessage !== s.message) { api.setStatus(s.message); lastMessage = s.message; }
    form.disabled = !s.unlocked;
    const use = fixture(s);
    if (use !== lastUse) {
      if (!use && document.activeElement === interact) api.stage.focus({ preventScroll: true });
      interact.disabled = !use;
      api.setActionLabel(interact, use ? use + ' ({KeyE})' : 'Use ({KeyE})');
      lastUse = use;
    }
    drawEscape(ctx, s, dir !== 0);
  }
  s.message = 'Move with {KeyA}/{KeyD} or the direction keys. {Space} jumps. {KeyC} shifts form and {KeyE} uses fixtures. ' + s.rooms.dock.hint;
  render(0);
  api.frame(dt => {
    const { rescues, unlocked, memory } = s;
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    const pressed=[...touches.values()];
    if(s.time<tapUntil) pressed.push(tapDirection);
    const direction=Number(right || pressed.includes(1))-Number(left || pressed.includes(-1));
    const climb=Number(keys.has('KeyS')||keys.has('ArrowDown')||pressed.includes(2)) -
      Number(keys.has('KeyW')||keys.has('ArrowUp')||pressed.includes(-2));
    for (let remaining = dt; remaining > 1e-8;) {
      const h = Math.min(1 / 120, remaining);
      stepEscape(s, h, direction, climb); remaining -= h;
    }
    if (s.rescues > rescues) api.sfx?.('rescue');
    else if (!unlocked && s.unlocked) api.sfx?.('coupling');
    else if (!memory && s.memory) api.sfx?.('memory');
    render(direction);
    if (s.ended) api.finish(s.ended, s.message);
  });
}
