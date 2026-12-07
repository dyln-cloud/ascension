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
  N('lean','planche','Planche Lean',75,['pushup'],'20-second hold with straight elbows and protracted shoulders.'),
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

const blankState = () => ({done:[], passes:{}, quests:[]});
let state = load();
let branch = 'push';
let selected = 'incline';
let full = false;

function load(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? validate(JSON.parse(raw)) : blankState();
  }catch(e){
    return blankState();
  }
}
function persist(){
  try{
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    $('storageState').textContent = 'Local save active';
  }catch(e){
    $('storageState').textContent = 'Saving blocked — use backups';
  }
}
function validate(data){
  const s = blankState();
  if(!data || typeof data!=='object') return s;
  s.done = Array.isArray(data.done) ? [...new Set(data.done.filter(id=>by[id]))] : [];
  s.quests = Array.isArray(data.quests) ? [...new Set(data.quests.filter(x=>typeof x==='string'))] : [];
  s.passes = {};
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
  return state.quests.length;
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
  recordBtn.textContent = mode==='locked' ? 'Prerequisites required' : 'Record good session';
  recordBtn.disabled = mode==='locked' || mode==='mastered';
  recordBtn.onclick = ()=>{
    state.passes[node.id] = Math.min(2, (state.passes[node.id]||0)+1);
    persist();
    render(false);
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
    viewport.scrollLeft = full ? Math.max(0,width/2-viewport.clientWidth/2) : 0;
  }else{
    viewport.scrollLeft = prevScroll;
  }
}

function renderQuests(){
  const wrap = $('questbox');
  wrap.innerHTML = '';
  const todayDone = state.quests.includes(today());

  const h = document.createElement('h2');
  h.textContent = 'Daily quest';
  const q1 = document.createElement('div');
  q1.className = 'quest';
  q1.innerHTML = `<strong>The climb never stops</strong><p class="small">Do one honest training, mobility, or recovery session today. Rest days count if you intentionally recover.</p><p class="small muted">Reward: +15 XP</p>`;
  const claim = document.createElement('button');
  claim.className = 'cta';
  claim.textContent = todayDone ? 'Quest already claimed today' : 'Claim daily quest';
  claim.disabled = todayDone;
  claim.onclick = ()=>{
    state.quests.push(today());
    state.quests = [...new Set(state.quests)];
    persist();
    render(false);
  };
  q1.appendChild(claim);

  const q2 = document.createElement('div');
  q2.className = 'quest';
  q2.innerHTML = `<strong>Current focus</strong><p class="small">Your next available unlock is <b>${nextAvailable()?.name || 'everything mastered'}</b>.</p><p class="small muted">Tip: record 2 good sessions before unlocking a skill.</p>`;

  wrap.append(h,q1,q2);
}
function nextAvailable(){
  return nodes.find(n=>stateOf(n)==='available');
}

function renderInstallHint(){
  const hint = $('installHint');
  const status = $('installStatus');
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  const ua = navigator.userAgent || '';
  const isiPhone = /iPhone|iPad|iPod/i.test(ua);
  if(standalone){
    hint.hidden = true;
    return;
  }
  if(isiPhone){
    hint.hidden = false;
    status.textContent = location.hostname.includes('github.io') ? 'You are on a web-app friendly URL.' : 'You may need to open the live GitHub Pages URL first.';
  }else{
    hint.hidden = false;
    status.textContent = 'If you want home-screen install on iPhone, use Safari on the live site URL.';
  }
}

function wireTabs(){
  document.querySelectorAll('[data-tab]').forEach(btn=>{
    btn.onclick = ()=>{
      document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active', b===btn));
      ['skills','quests','profile'].forEach(id=>$(id).hidden = id !== btn.dataset.tab);
    };
  });
}

function wireProfile(){
  $('export').onclick = ()=>{
    $('backup').value = JSON.stringify(state);
    $('message').textContent = 'Backup generated.';
  };
  $('copy').onclick = async ()=>{
    $('backup').value = JSON.stringify(state);
    try{
      await navigator.clipboard.writeText($('backup').value);
      $('message').textContent = 'Backup copied.';
    }catch(e){
      $('backup').select();
      $('message').textContent = 'Select and copy the backup manually.';
    }
  };
  $('restore').onclick = ()=>{
    try{
      state = validate(JSON.parse($('backup').value));
      persist();
      $('message').textContent = 'Backup restored.';
      render(false);
    }catch(e){
      $('message').textContent = 'That backup code is invalid.';
    }
  };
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

function render(reset=true){
  renderStats();
  renderBranches();
  renderDetail();
  drawMap(reset);
  renderQuests();
  renderInstallHint();
}

$('toggle').onclick = ()=>{ full = !full; render(true); };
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
