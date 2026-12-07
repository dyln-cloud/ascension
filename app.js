const groups = [
  ['push','Push','⚔'],['planche','Planche','◆'],['hand','Handstand','▲'],
  ['muscle','Muscle-Up','⚡'],['front','Front Lever','➶'],['back','Back Lever','◈'],
  ['core','Core','✦'],['dragon','Dragon Flag','♜'],['legs','Legs','⬟']
];

const N=(id,g,name,xp,p,goal)=>({id,g,name,xp,p,goal});
const nodes=[
  N('incline','push','Incline Push-Up',25,[],'15 clean reps on a stable raised surface.'),
  N('pushup','push','Push-Up',50,['incline'],'15 full-range push-ups.'),
  N('diamond','push','Diamond Push-Up',75,['pushup'],'12 controlled reps.'),
  N('archer','push','Archer Push-Up',125,['diamond'],'6 reps per side.'),
  N('onearm','push','One-Arm Push-Up',300,['archer'],'3 clean reps per arm.'),
  N('lean','planche','Planche Lean',75,['pushup'],'Lean forward over your hands for 20 seconds with straight elbows and your shoulder blades spread. This builds toward a planche, where your hands support your body and your feet leave the floor.'),
  N('tuckplanche','planche','Tuck Planche',125,['lean'],'10-second hold.'),
  N('advplanche','planche','Advanced Tuck Planche',175,['tuckplanche'],'10-second hold.'),
  N('straddleplanche','planche','Straddle Planche',250,['advplanche'],'5-second hold.'),
  N('fullplanche','planche','Full Planche',500,['straddleplanche'],'5-second straight-arm horizontal hold.'),
  N('pike','hand','Pike Push-Up',75,['pushup'],'10 controlled reps.'),
  N('wallhand','hand','Wall Handstand',100,['pike'],'30-second chest-to-wall hold.'),
  N('freehand','hand','Freestanding Handstand',150,['wallhand'],'15-second hold in a clear space.'),
  N('wallhspu','hand','Wall Handstand Push-Up',200,['wallhand'],'5 controlled wall-assisted reps.'),
  N('hspu','hand','Handstand Push-Up',400,['freehand','wallhspu'],'3 controlled freestanding reps.'),
  N('hang','muscle','Active Hang',25,[],'20-second active hang on a secure bar.'),
  N('scap','muscle','Scapular Pull-Up',50,['hang'],'10 reps with straight elbows.'),
  N('chin','muscle','Chin-Up',75,['scap'],'5 strict reps.'),
  N('pull','muscle','Pull-Up',100,['chin'],'8 strict full-range pull-ups.'),
  N('chest','muscle','Chest-to-Bar Pull-Up',150,['pull'],'5 strict reps.'),
  N('support','core','Support Hold',25,[],'20-second support hold on stable bars.'),
  N('dip','muscle','Parallel Bar Dip',75,['support','pushup'],'10 controlled reps.'),
  N('bardip','muscle','Straight Bar Dip',100,['dip'],'8 controlled reps.'),
  N('muscleup','muscle','Muscle-Up',300,['chest','bardip'],'2 clean bar muscle-ups.'),
  N('hollow','core','Hollow Body Hold',25,[],'30-second hollow body hold.'),
  N('tuckfront','front','Tuck Front Lever',125,['pull','hollow'],'10-second hold.'),
  N('advfront','front','Advanced Tuck Front Lever',175,['tuckfront'],'10-second hold.'),
  N('onelegfront','front','One-Leg Front Lever',200,['advfront'],'5 seconds each leg.'),
  N('straddlefront','front','Straddle Front Lever',250,['onelegfront'],'5-second hold.'),
  N('fullfront','front','Full Front Lever',450,['straddlefront'],'5-second full hold.'),
  N('skincat','back','Skin the Cat',100,['pull'],'3 controlled reps through a comfortable shoulder range.'),
  N('tuckback','back','Tuck Back Lever',125,['skincat'],'10-second hold.'),
  N('advback','back','Advanced Tuck Back Lever',175,['tuckback'],'10-second hold.'),
  N('straddleback','back','Straddle Back Lever',200,['advback'],'5-second hold.'),
  N('fullback','back','Full Back Lever',350,['straddleback'],'5-second full hold.'),
  N('plank','core','Plank',25,[],'60-second plank.'),
  N('kneeraise','core','Hanging Knee Raise',75,['hang','hollow'],'12 controlled reps.'),
  N('legraise','core','Hanging Leg Raise',100,['kneeraise'],'10 straight-leg raises to hip height.'),
  N('toes','core','Toes to Bar',175,['legraise'],'8 strict reps.'),
  N('tucklsit','core','Tuck L-Sit',75,['support','hollow'],'15-second hold.'),
  N('lsit','core','L-Sit',125,['tucklsit'],'15-second hold.'),
  N('vsit','core','V-Sit',250,['lsit'],'5-second hold.'),
  N('reverse','dragon','Reverse Crunch',50,['hollow','plank'],'15 slow reverse crunches.'),
  N('tuckdragon','dragon','Tuck Dragon Flag',100,['reverse'],'5 controlled reps.'),
  N('negdragon','dragon','Dragon Flag Negative',175,['tuckdragon'],'5 negatives lasting 5 seconds.'),
  N('dragon','dragon','Dragon Flag',300,['negdragon'],'3 clean full reps.'),
  N('squat','legs','Bodyweight Squat',25,[],'25 controlled bodyweight squats.'),
  N('split','legs','Split Squat',50,['squat'],'12 reps each leg.'),
  N('jump','legs','Jump Squat',75,['squat'],'10 jump squats with quiet landings.'),
  N('bulgarian','legs','Bulgarian Split Squat',75,['split'],'12 controlled reps each leg.'),
  N('assistedpistol','legs','Assisted Pistol Squat',100,['bulgarian'],'8 assisted reps each leg.'),
  N('pistol','legs','Pistol Squat',250,['assistedpistol'],'5 unassisted reps each leg.')
];

const by = Object.fromEntries(nodes.map(n=>[n.id,n]));
const totalSkillXp = nodes.reduce((sum,n)=>sum+n.xp,0);
const SAVE_KEY = 'ascend-v2-save';
const $ = id => document.getElementById(id);

const blankState = () => ({done:[], passes:{}, quests:[], sessionDays:{}});
let activeSaveKey = SAVE_KEY;
let state = load();
let branch = 'push';
let selected = 'incline';
let full = false;

function load(){
  try{
    const raw = localStorage.getItem(activeSaveKey);
    return raw ? validate(JSON.parse(raw)) : blankState();
  }catch(e){
    return blankState();
  }
}
function persist(){
  try{
    localStorage.setItem(activeSaveKey, JSON.stringify(state));
    $('storageState').hidden = true;
  }catch(e){
    $('storageState').hidden = false;
  }
}
function validate(data){
  const s = blankState();
  if(!data || typeof data!=='object') return s;
  s.done = Array.isArray(data.done) ? [...new Set(data.done.filter(id=>by[id]))] : [];
  s.quests = Array.isArray(data.quests) ? [...new Set(data.quests.filter(x=>typeof x==='string'))] : [];
  s.passes = {};
  if(data.sessionDays && typeof data.sessionDays === 'object'){
    for(const [id, day] of Object.entries(data.sessionDays)){
      if(Object.hasOwn(by, id) && typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)) s.sessionDays[id] = day;
    }
  }
  if(data.passes && typeof data.passes==='object'){
    for(const [id,val] of Object.entries(data.passes)){
      if(by[id]) s.passes[id] = Math.max(0, Math.min(2, Number(val)||0));
    }
  }
  // prune impossible unlocks
  s.done = s.done.filter(id => by[id].p.every(p => s.done.includes(p)));
  return s;
}
function today(){
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function streak(){
  return new Set(state.quests.map(claim => claim.split(':')[0])).size;
}
function completedXp(){
  const skillXp = nodes.filter(n=>state.done.includes(n.id)).reduce((sum,n)=>sum+n.xp,0);
  const questXp = state.quests.length * 15;
  return skillXp + questXp;
}
function level(){
  return 1 + Math.floor(completedXp()/250);
}
function stateOf(node){
  if(state.done.includes(node.id)) return 'mastered';
  return node.p.every(p=>state.done.includes(p)) ? 'available' : 'locked';
}
function tier(node){
  return node.p.length ? 1 + Math.max(...node.p.map(id=>tier(by[id]))) : 0;
}
function path(group){
  const ids = new Set();
  function add(id){
    if(ids.has(id)) return;
    ids.add(id);
    by[id].p.forEach(add);
  }
  nodes.filter(n=>n.g===group).forEach(n=>add(n.id));
  return nodes.filter(n=>ids.has(n.id));
}
function rank(){
  const pct = state.done.length / nodes.length;
  if(pct===1) return 'Legend';
  if(pct>=0.8) return 'Master';
  if(pct>=0.55) return 'Elite';
  if(pct>=0.3) return 'Warrior';
  if(pct>=0.1) return 'Apprentice';
  return 'Novice';
}

function renderStats(){
  $('level').textContent = level();
  $('xp').textContent = completedXp().toLocaleString();
  $('count').textContent = `${state.done.length}/${nodes.length}`;
  $('streak').textContent = streak();
  $('rank').textContent = `Rank: ${rank()}`;
  $('next').textContent = `${250 - (completedXp()%250 || 250)} XP to next level`;
  $('bar').style.width = `${((completedXp()%250)/250)*100}%`;
  if(completedXp()%250===0 && completedXp()>0) $('bar').style.width = '100%';
  $('record').textContent = `${state.done.length} skills mastered • ${state.quests.length} daily quests claimed • ${completedXp()} total XP.`;
}

function renderBranches(){
  const wrap = $('branches');
  wrap.innerHTML = '';
  for(const [id,name,icon] of groups){
    const list = nodes.filter(n=>n.g===id);
    const btn = document.createElement('button');
    btn.textContent = `${icon} ${name} ${list.filter(n=>state.done.includes(n.id)).length}/${list.length}`;
    btn.className = (!full && id===branch) ? 'active' : '';
    btn.onclick = () => {
      branch = id;
      full = false;
      const available = path(id).find(n=>stateOf(n)==='available');
      selected = available ? available.id : list[0].id;
      render(true);
    };
    wrap.appendChild(btn);
  }
}

function renderDetail(){
  const node = by[selected];
  const mode = stateOf(node);
  const wrap = $('detail');
  wrap.innerHTML = '';

  const tag = document.createElement('div');
  tag.className = 'tag';
  tag.textContent = `${mode.toUpperCase()} • +${node.xp} XP`;
  const title = document.createElement('h2');
  title.textContent = node.name;
  const goal = document.createElement('p');
  goal.textContent = node.goal;
  const req = document.createElement('p');
  req.className = 'foot';
  const missing = node.p.filter(p=>!state.done.includes(p));
  req.textContent = missing.length ? `Unlock first: ${missing.map(id=>by[id].name).join(', ')}.` : 'Complete this test on two separate good-form sessions, then unlock it.';

  const progress = document.createElement('div');
  progress.className = 'pill';
  const passes = state.passes[node.id] || 0;
  progress.textContent = `Proof sessions: ${passes}/2`;

  const recordBtn = document.createElement('button');
  recordBtn.className = 'ghost';
  recordBtn.textContent = mode==='locked' ? 'Prerequisites required' : 'Record session';
  recordBtn.disabled = mode!=='available' || passes >= 2 || state.sessionDays[node.id] === today();
  if(mode==='available' && passes < 2 && state.sessionDays[node.id] === today()) recordBtn.textContent = 'Session recorded today';
  recordBtn.onclick = ()=>{
    const owner = activeSaveKey;
    sessionCamera.open(node, owner, () => {
      const day = today();
      if(owner !== activeSaveKey || stateOf(node) !== 'available' || (state.passes[node.id]||0) >= 2 ||
          state.sessionDays[node.id] === day) return false;
      state.passes[node.id] = (state.passes[node.id]||0) + 1;
      state.sessionDays[node.id] = day;
      persist();
      render(false);
      return true;
    });
  };

  const unlockBtn = document.createElement('button');
  unlockBtn.className = 'cta';
  unlockBtn.textContent = mode==='mastered' ? 'Skill mastered' : 'Unlock skill';
  unlockBtn.disabled = mode!=='available' || (state.passes[node.id]||0) < 2;
  unlockBtn.onclick = ()=>{
    state.done.push(node.id);
    state.done = [...new Set(state.done)];
    persist();
    render(false);
  };

  const undoBtn = document.createElement('button');
  undoBtn.className = 'ghost';
  undoBtn.textContent = 'Undo skill';
  const dependents = nodes.filter(n=>state.done.includes(n.id) && n.p.includes(node.id));
  undoBtn.disabled = mode!=='mastered' || dependents.length>0;
  undoBtn.onclick = ()=>{
    state.done = state.done.filter(id=>id!==node.id);
    persist();
    render(false);
  };

  wrap.append(tag,title,goal,req,progress,recordBtn,unlockBtn,undoBtn);
}

function drawMap(reset){
  const container = $('map');
  const viewport = $('viewport');
  const prevScroll = viewport.scrollLeft;
  const prevScrollTop = viewport.scrollTop;
  container.innerHTML = '';
  const list = full ? nodes : path(branch);
  const maxTier = Math.max(...list.map(tier));
  const positions = {};
  let width = 360;

  if(full){
    width = groups.length * 230;
    groups.forEach(([g],i)=>{
      for(let t=0;t<=maxTier;t++){
        const row = list.filter(n=>n.g===g && tier(n)===t);
        row.forEach((n,j)=>{
          positions[n.id] = {x:i*230+115+(j-(row.length-1)/2)*110, y:(maxTier-t)*130+72};
        });
      }
    });
  }else{
    for(let t=0;t<=maxTier;t++){
      width = Math.max(width, list.filter(n=>tier(n)===t).length * 120 + 32);
    }
    for(let t=0;t<=maxTier;t++){
      const row = list.filter(n=>tier(n)===t);
      row.forEach((n,j)=>{
        positions[n.id] = {x:width/2 + (j-(row.length-1)/2)*120, y:(maxTier-t)*130+72};
      });
    }
  }

  const startY = (maxTier+1)*130+65;
  const height = startY + 70;
  container.style.width = `${width}px`;
  container.style.height = `${height}px`;

  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('width',width);
  svg.setAttribute('height',height);
  svg.setAttribute('viewBox',`0 0 ${width} ${height}`);

  const makeEdge = (a,b,lit,ready) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    const mid = (a.y+b.y)/2;
    path.setAttribute('d',`M ${a.x} ${a.y} C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}`);
    path.setAttribute('fill','none');
    path.setAttribute('stroke',lit ? 'var(--chrome-light)' : ready ? '#50cdb2' : '#2d3140');
    path.setAttribute('stroke-width', lit ? 4 : ready ? 3 : 2);
    svg.appendChild(path);
  };

  list.forEach(n=>{
    if(n.p.length){
      n.p.forEach(id=>{ if(positions[id]) makeEdge(positions[id], positions[n.id], state.done.includes(id)&&state.done.includes(n.id), state.done.includes(id)); });
    }else{
      makeEdge({x:width/2,y:startY}, positions[n.id], state.done.includes(n.id), true);
    }
  });
  container.appendChild(svg);

  list.forEach(n=>{
    const btn = document.createElement('button');
    const s = stateOf(n);
    btn.className = `node ${s}${selected===n.id?' selected':''}`;
    btn.style.left = `${positions[n.id].x}px`;
    btn.style.top = `${positions[n.id].y}px`;
    btn.innerHTML = `<span class="gem">${s==='mastered'?'◆':s==='available'?'◇':'•'}</span><strong>${n.name}</strong><small>${n.xp} XP</small>`;
    btn.onclick = ()=>{selected=n.id; renderDetail(); drawMap(false);};
    container.appendChild(btn);
  });

  const start = document.createElement('div');
  start.className = 'node mastered';
  start.style.left = `${width/2}px`;
  start.style.top = `${startY}px`;
  start.innerHTML = '<span class="gem">◆</span><strong>START</strong><small>Character created</small>';
  container.appendChild(start);

  $('maptitle').textContent = full ? 'Full skill tree' : `${groups.find(g=>g[0]===branch)[1]} path`;
  $('toggle').textContent = full ? 'Focus path' : 'Full tree';

  if(reset){
    const target = positions[selected];
    viewport.scrollLeft = target ? target.x - viewport.clientWidth/2 : 0;
    viewport.scrollTop = target ? target.y - viewport.clientHeight/2 : 0;
  }else{
    viewport.scrollLeft = prevScroll;
    viewport.scrollTop = prevScrollTop;
  }
}

const dailyQuestPool = [
  ['incline-push', 'Incline push-ups', 'Do 2 sets of 8 incline push-ups on a stable raised surface.'],
  ['push', 'Push-ups', 'Do 2 sets of 6 controlled push-ups. Use an incline if needed.'],
  ['wall-push', 'Wall push-ups', 'Do 2 sets of 12 slow wall push-ups.'],
  ['scap-push', 'Scapular push-ups', 'Do 2 sets of 8. Keep your elbows straight as your shoulder blades move.'],
  ['plank', 'High plank', 'Accumulate 40 seconds in a high plank. Split it into shorter holds as needed.'],
  ['side-plank', 'Side plank', 'Hold a side plank for 15 seconds per side. Start with bent knees if needed.'],
  ['bird-dog', 'Bird dogs', 'Do 8 slow bird dogs per side. Pause for a second on each rep.'],
  ['dead-bug', 'Dead bugs', 'Do 8 dead bugs per side with your lower back steady.'],
  ['hollow', 'Hollow hold', 'Accumulate 30 seconds of hollow holds. Bend your knees if needed.'],
  ['reverse-crunch', 'Reverse crunches', 'Do 2 sets of 8 slow reverse crunches.'],
  ['squat', 'Bodyweight squats', 'Do 2 sets of 12 bodyweight squats to a comfortable depth.'],
  ['split-squat', 'Split squats', 'Do 8 controlled split squats on each leg. Use support for balance if needed.'],
  ['reverse-lunge', 'Reverse lunges', 'Do 8 reverse lunges per leg at a comfortable depth.'],
  ['wall-sit', 'Wall sit', 'Accumulate 45 seconds in a wall sit at a comfortable depth.'],
  ['bridge', 'Glute bridges', 'Do 2 sets of 12 glute bridges. Pause briefly at the top of each rep.'],
  ['calf-raise', 'Calf raises', 'Do 2 sets of 15 calf raises. Hold a wall for balance.'],
  ['step-up', 'Step-ups', 'Do 8 step-ups per leg on a low, stable step.'],
  ['balance', 'Single-leg balance', 'Balance for 30 seconds per leg. Stand near a wall for support.'],
  ['hang', 'Bar hang', 'Accumulate 30 seconds of hanging from a secure bar. Keep your feet supported if needed.'],
  ['scap-pull', 'Scapular pulls', 'Do 2 sets of 5 scapular pulls on a secure bar. Use foot support if needed.'],
  ['wrist', 'Wrist mobility', 'Spend 2 minutes on gentle wrist circles and comfortable wrist rocks.'],
  ['ankle', 'Ankle mobility', 'Do 10 slow knee-to-wall ankle rocks per side with your heel down.'],
  ['hip', 'Hip switches', 'Do 10 slow seated 90/90 hip switches through a comfortable range.'],
  ['shoulder', 'Wall slides', 'Do 2 sets of 8 wall slides through a comfortable shoulder range.'],
  ['walk', 'Recovery march', 'March in place at an easy pace for 60 seconds.']
];

function questsForDay(day){
  // Shuffle a copy with a date seed so reloads and other devices see the same rotation.
  let seed = Number(day.replaceAll('-', ''));
  const rotation = [...dailyQuestPool];
  for(let i = rotation.length - 1; i > 0; i--){
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(seed / 4294967296 * (i + 1));
    [rotation[i], rotation[j]] = [rotation[j], rotation[i]];
  }
  return rotation.slice(0, 5);
}

function renderQuests(){
  const wrap = $('questbox');
  const day = today();
  const quests = questsForDay(day);
  const claimed = quests.filter(([id]) => state.quests.includes(day + ':' + id)).length;
  const heading = document.createElement('h2');
  heading.textContent = 'Daily quests';
  const summary = document.createElement('p');
  summary.className = 'small muted';
  summary.textContent = claimed + ' / ' + quests.length + ' completed today · 15 XP each';
  wrap.replaceChildren(heading, summary);

  for(const [id, title, task] of quests){
    const key = day + ':' + id;
    const card = document.createElement('div');
    card.className = 'quest';
    const name = document.createElement('strong');
    name.textContent = title;
    const instructions = document.createElement('p');
    instructions.className = 'small';
    instructions.textContent = task;
    const claim = document.createElement('button');
    claim.className = 'cta';
    claim.disabled = state.quests.includes(key);
    claim.textContent = claim.disabled ? 'Completed' : 'Record quest · +15 XP';
    claim.onclick = () => {
      if(today() !== day || state.quests.includes(key)){
        renderQuests();
        return;
      }
      const owner = activeSaveKey;
      sessionCamera.open({id: 'quest:' + id, name: title, goal: task}, owner, () => {
        if(activeSaveKey !== owner || today() !== day || state.quests.includes(key)) return false;
        state.quests.push(key);
        persist();
        render(false);
        return true;
      });
    };
    card.append(name, instructions, claim);
    wrap.appendChild(card);
  }
}

function wireTabs(){
  document.querySelectorAll('[data-tab]').forEach(btn=>{
    btn.onclick = ()=>{
      document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active', b===btn));
      ['skills','quests','sessions','profile'].forEach(id=>$(id).hidden = id !== btn.dataset.tab);
      sessionCamera.renderLog(btn.dataset.tab === 'sessions' ? activeSaveKey : null);
    };
  });
}

function wireProfile(){
  $('reset').onclick = ()=>{
    if(confirm('Reset all progress?')){
      state = blankState();
      persist();
      $('message').textContent = 'Progress reset.';
      selected = 'incline';
      render(true);
    }
  };
}

function registerSW(){
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
}

function showInstallPromptOnce(){
  const dialog = $('installDialog');
  if(navigator.standalone || matchMedia('(display-mode: standalone)').matches ||
      typeof dialog.showModal !== 'function') return;

  const help = $('installHelp');
  help.hidden = false;
  help.onclick = () => dialog.showModal();

  const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if(!appleMobile) return;

  const key = 'ascend-install-prompt-v2-shown';
  // Let the browser paint the app before presenting the one-time instructions.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if(dialog.open || $('cameraDialog').open) return;
    try{
      if(localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    }catch{
      return;
    }
    dialog.showModal();
  }));
}

function render(reset=true){
  renderStats();
  renderBranches();
  renderDetail();
  drawMap(reset);
  renderQuests();
}

function switchPlayer(userId, initialProgress){
  activeSaveKey = userId ? SAVE_KEY + ':' + userId : SAVE_KEY;
  state = initialProgress ? validate(initialProgress) : load();
  $('message').textContent = '';
  persist();
  render(true);
  if(!$('sessions').hidden) sessionCamera.renderLog(activeSaveKey);
}

$('toggle').onclick = ()=>{
  if(full) branch = by[selected].g;
  full = !full;
  render(true);
};
const logo = document.querySelector('.logo-spin');
const logoFront = logo.querySelector('.logo-front');
const logoEdges = document.createDocumentFragment();
for (let layer = -13; layer <= 13; layer++) {
  const edge = logoFront.cloneNode();
  edge.alt = '';
  edge.className = 'logo-edge';
  edge.style.setProperty('--depth', (layer * 0.8) + 'px');
  edge.style.setProperty('--edge-light', 0.3 + 0.25 * Math.abs(layer) / 13);
  logoEdges.appendChild(edge);
}
logo.prepend(logoEdges);

wireTabs();
wireProfile();
persist();
render(true);
registerSW();
showInstallPromptOnce();
