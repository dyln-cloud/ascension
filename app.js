'use strict';
const $=id=>document.getElementById(id), groups=[['push','Push'],['planche','Planche'],['hand','Handstand'],['muscle','Muscle-up'],['front','Front lever'],['back','Back lever'],['core','Core'],['dragon','Dragon flag'],['legs','Legs']];
const raw=`incline|push|Incline push-up|25||15 clean reps on a stable raised surface
pushup|push|Push-up|50|incline|15 full-range reps
 diamond|push|Diamond push-up|75|pushup|12 controlled reps
archer|push|Archer push-up|125|diamond|6 reps per side
onearm|push|One-arm push-up|300|archer|3 clean reps per arm
lean|planche|Planche lean|75|pushup|20 seconds with straight elbows and protracted shoulders
tuckplanche|planche|Tuck planche|125|lean|10-second hold
advplanche|planche|Advanced tuck planche|175|tuckplanche|10-second hold
straddleplanche|planche|Straddle planche|250|advplanche|5-second hold
fullplanche|planche|Full planche|500|straddleplanche|5-second straight-arm horizontal hold
pike|hand|Pike push-up|75|pushup|10 controlled reps
wallhand|hand|Wall handstand|100|pike|30-second chest-to-wall hold; practice safe exits first
freehand|hand|Freestanding handstand|150|wallhand|15-second hold in a clear space
wallhspu|hand|Wall handstand push-up|200|wallhand|5 controlled wall-assisted reps through safe range
hspu|hand|Handstand push-up|400|freehand,wallhspu|3 controlled freestanding reps
hang|muscle|Active hang|25||20 seconds on a secure bar
scap|muscle|Scapular pull-up|50|hang|10 reps with straight elbows
chin|muscle|Chin-up|75|scap|5 strict reps
pull|muscle|Pull-up|100|chin|8 strict reps
chest|muscle|Chest-to-bar pull-up|150|pull|5 strict reps
support|core|Support hold|25||20 seconds on stable parallel bars
dip|muscle|Parallel bar dip|75|support,pushup|10 controlled pain-free reps
bardip|muscle|Straight bar dip|100|dip|8 controlled reps
muscleup|muscle|Muscle-up|300|chest,bardip|2 clean bar muscle-ups
hollow|core|Hollow body hold|25||30 seconds with lower back on floor; bend knees if needed
tuckfront|front|Tuck front lever|125|pull,hollow|10-second straight-arm hold
advfront|front|Advanced tuck front lever|175|tuckfront|10-second hold
onelegfront|front|One-leg front lever|200|advfront|5 seconds each leg
straddlefront|front|Straddle front lever|250|onelegfront|5-second hold
fullfront|front|Full front lever|450|straddlefront|5-second horizontal hold
skincat|back|Skin the cat|100|pull|3 controlled reps through comfortable shoulder range; use low rings and spotter
tuckback|back|Tuck back lever|125|skincat|10-second hold
advback|back|Advanced tuck back lever|175|tuckback|10-second hold
straddleback|back|Straddle back lever|200|advback|5-second hold
fullback|back|Full back lever|350|straddleback|5-second hold
plank|core|Plank|25||60-second straight-body hold
kneeraise|core|Hanging knee raise|75|hang,hollow|12 controlled reps
legraise|core|Hanging leg raise|100|kneeraise|10 straight-leg raises to hip height
toes|core|Toes to bar|175|legraise|8 strict reps
tucklsit|core|Tuck L-sit|75|support,hollow|15-second hold
lsit|core|L-sit|125|tucklsit|15-second hold
vsit|core|V-sit|250|lsit|5-second hold
reverse|dragon|Reverse crunch|50|hollow,plank|15 slow reps
tuckdragon|dragon|Tuck dragon flag|100|reverse|5 controlled reps with secure anchor
negdragon|dragon|Dragon flag negative|175|tuckdragon|5 negatives lasting 5 seconds; support upper back, not neck
dragon|dragon|Dragon flag|300|negdragon|3 clean full reps
squat|legs|Bodyweight squat|25||25 controlled reps to comfortable depth
split|legs|Split squat|50|squat|12 reps each leg
jump|legs|Jump squat|75|squat|10 reps with quiet landings
bulgarian|legs|Bulgarian split squat|75|split|12 controlled reps each leg
assistedpistol|legs|Assisted pistol squat|100|bulgarian|8 reps each leg
pistol|legs|Pistol squat|250|assistedpistol|5 unassisted reps each leg`;
const nodes=raw.split('\n').map(s=>{let [id,g,name,xp,p,goal]=s.trim().split('|');return{id,g,name,xp:+xp,p:p?p.split(','):[],goal}}),by=Object.fromEntries(nodes.map(n=>[n.id,n])), total=nodes.reduce((a,n)=>a+n.xp,0), key='ascension-v1';
const blank=()=>({done:[],passes:{},quests:[],logs:[]});let data=blank(),branch='push',selected='incline',full=false;
function day(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function validate(v){if(Array.isArray(v))v={...blank(),done:v};if(!v||!Array.isArray(v.done)||!Array.isArray(v.quests)||!Array.isArray(v.logs)||!v.passes||typeof v.passes!=='object')throw Error('Invalid backup');let done=[...new Set(v.done)];if(done.some(id=>!by[id]||by[id].p.some(p=>!done.includes(p))))throw Error('Invalid skills');let quests=[...new Set(v.quests)].filter(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d));let passes={};for(let id of Object.keys(v.passes))if(by[id]&&typeof v.passes[id]==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.passes[id]))passes[id]=v.passes[id];let logs=v.logs.filter(x=>x&&typeof x.exercise==='string'&&typeof x.result==='string'&&typeof x.date==='string').map(x=>({exercise:x.exercise.slice(0,100),result:x.result.slice(0,1000),date:x.date.slice(0,10)}));return{done,passes,quests,logs}}
try{let x=localStorage.getItem(key);if(x)data=validate(JSON.parse(x))}catch(e){}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch(e){$('message').textContent='Local saving unavailable. Export a backup.'}}
function state(n){return data.done.includes(n.id)?'mastered':n.p.every(p=>data.done.includes(p))?'available':'locked'}
function xp(){return nodes.filter(n=>data.done.includes(n.id)).reduce((a,n)=>a+n.xp,0)+data.quests.length*15}
function tier(n){return n.p.length?1+Math.max(...n.p.map(p=>tier(by[p]))):0}
function path(g){let ids=new Set();function add(id){if(ids.has(id))return;ids.add(id);by[id].p.forEach(add)}nodes.filter(n=>n.g===g).forEach(n=>add(n.id));return nodes.filter(n=>ids.has(n.id))}
function stats(){let x=xp(),pct=data.done.length/nodes.length;$('level').textContent=1+Math.floor(x/250);$('xp').textContent=x.toLocaleString();$('count').textContent=data.done.length+'/'+nodes.length;$('bar').style.width=(x%250/250*100)+'%';$('rank').textContent='Rank: '+(pct===1?'Legend':pct>=.8?'Master':pct>=.55?'Elite':pct>=.3?'Warrior':pct>=.1?'Apprentice':'Novice');$('next').textContent=(250-x%250)+' XP to next level';$('record').textContent=`${data.done.length} mastered skills · ${data.logs.length} logged sessions · ${data.quests.length} completed daily quests`}
function detail(){let n=by[selected],s=state(n),d=$('detail');d.replaceChildren();let tag=document.createElement('small');tag.className='tag';tag.textContent=s.toUpperCase()+' · +'+n.xp+' XP';let title=document.createElement('h2');title.textContent=n.name;let p=document.createElement('p');p.textContent=n.goal;let note=document.createElement('small');let blocked=n.p.filter(p=>!data.done.includes(p));note.textContent=blocked.length?'Unlock first: '+blocked.map(p=>by[p].name).join(', '):s==='mastered'?'Achievement earned.':data.passes[n.id]?'First test passed on '+data.passes[n.id]+'. Pass again on another day.':'Pass the test on two separate days to unlock.';let b=document.createElement('button');b.className='action';b.disabled=s!=='available'||data.passes[n.id]===day();b.textContent=s==='locked'?'Prerequisites required':s==='mastered'?'Mastered':data.passes[n.id]===day()?'Test recorded today':data.passes[n.id]?'Pass second test · unlock':'Record first test pass';b.onclick=()=>{if(state(n)!=='available'||data.passes[n.id]===day())return;if(data.passes[n.id]){data.done.push(n.id);delete data.passes[n.id]}else data.passes[n.id]=day();save();render(false)};d.append(tag,title,p,note,b)}
function render(reset){stats();detail();$('branches').replaceChildren();for(let [id,name] of groups){let b=document.createElement('button'),ns=nodes.filter(n=>n.g===id);b.textContent=name+' '+ns.filter(n=>state(n)==='mastered').length+'/'+ns.length;b.className=branch===id&&!full?'active':'';b.onclick=()=>{branch=id;full=false;selected=(path(id).find(n=>state(n)==='available')||ns.at(-1)).id;render(true)};$('branches').append(b)}draw(reset);quests();history()}
function draw(reset){const el=$('map'),vp=$('viewport'),old=vp.scrollLeft;el.replaceChildren();let ns=full?nodes:path(branch),max=Math.max(...ns.map(tier)),pos={},w=330;if(full){w=groups.length*340;groups.forEach(([g],i)=>{for(let t=0;t<=max;t++){let row=ns.filter(n=>n.g===g&&tier(n)===t);row.forEach((n,j)=>pos[n.id]={x:i*340+170+(j-(row.length-1)/2)*108,y:(max-t)*130+62})}})}else{for(let t=0;t<=max;t++)w=Math.max(w,ns.filter(n=>tier(n)===t).length*116+16);for(let t=0;t<=max;t++){let row=ns.filter(n=>tier(n)===t);row.forEach((n,j)=>pos[n.id]={x:w/2+(j-(row.length-1)/2)*116,y:(max-t)*130+62})}}let sy=(max+1)*130+62,h=sy+60;el.style.width=w+'px';el.style.height=h+'px';let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width',w);svg.setAttribute('height',h);function edge(a,b,lit,ready){let e=document.createElementNS(svg.namespaceURI,'path'),m=(a.y+b.y)/2;e.setAttribute('d',`M${a.x} ${a.y} C${a.x} ${m},${b.x} ${m},${b.x} ${b.y}`);e.setAttribute('fill','none');e.setAttribute('stroke',lit?'#eac674':ready?'#50bea3':'#2d444e');e.setAttribute('stroke-width',lit?4:3);svg.append(e)}ns.forEach(n=>{if(n.p.length)n.p.forEach(p=>edge(pos[p],pos[n.id],state(n)==='mastered',data.done.includes(p)));else edge({x:w/2,y:sy},pos[n.id],state(n)==='mastered',true)});el.append(svg);function make(n,p,s){let b=document.createElement('button');b.className='node '+s+(n.id===selected?' selected':'');b.style.left=p.x+'px';b.style.top=p.y+'px';let g=document.createElement('span');g.className='gem';g.textContent=s==='mastered'?'◆':s==='available'?'◇':'·';let name=document.createElement('strong');name.textContent=n.name;let x=document.createElement('small');x.textContent=n.xp+' XP';b.append(g,name,x);b.onclick=()=>{if(!by[n.id])return;selected=n.id;detail();el.querySelectorAll('.selected').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');$('detail').scrollIntoView({behavior:'smooth',block:'start'})};el.append(b)}ns.forEach(n=>make(n,pos[n.id],state(n)));make({id:'start',name:'START',xp:0},{x:w/2,y:sy},'mastered');$('maptitle').textContent=full?'WORLD TREE':groups.find(g=>g[0]===branch)[1].toUpperCase()+' PATH';$('toggle').textContent=full?'Focus path':'Full tree';vp.scrollLeft=reset?(full?w/2-vp.clientWidth/2:0):old;if(reset)vp.scrollTop=vp.scrollHeight}
function quests(){let el=$('questbox');el.replaceChildren();let h=document.createElement('h2');h.textContent='Daily quest';let p=document.createElement('p');p.textContent='Complete a planned training, mobility, or recovery session appropriate to your ability. +15 XP. Rest days count.';let b=document.createElement('button');b.className='action';b.disabled=data.quests.includes(day());b.textContent=b.disabled?'Quest complete today':'Claim daily quest';b.onclick=()=>{if(!data.quests.includes(day())){data.quests.push(day());save();render(false)}};el.append(h,p,b)}
function history(){let el=$('history');el.replaceChildren();let h=document.createElement('h2');h.textContent='Session history';el.append(h);if(!data.logs.length)el.append('No sessions logged yet.');for(let l of [...data.logs].reverse()){let d=document.createElement('div');d.className='history';let name=document.createElement('strong');name.textContent=l.exercise+' · '+l.date;let p=document.createElement('p');p.textContent=l.result;d.append(name,p);el.append(d)}}
$('logform').onsubmit=e=>{e.preventDefault();data.logs.push({date:day(),exercise:$('exercise').value,result:$('result').value});save();e.target.reset();render(false)};$('toggle').onclick=()=>{full=!full;render(true)};document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(t=>{t.classList.toggle('active',t===b);$(t.dataset.tab).hidden=t!==b});if(b.dataset.tab==='skills')draw(true)});$('export').onclick=()=>{$('backup').value=JSON.stringify(data);$('message').textContent='Backup ready.'};$('copy').onclick=async()=>{ $('backup').value=JSON.stringify(data);try{await navigator.clipboard.writeText($('backup').value);$('message').textContent='Copied.'}catch(e){$('backup').select();$('message').textContent='Select and copy manually.'}};$('restore').onclick=()=>{try{let v=validate(JSON.parse($('backup').value));if(!confirm('Replace current progress with this backup?'))return;data=v;save();render(false);$('message').textContent='Restored.'}catch(e){$('message').textContent='Invalid backup. Progress unchanged.'}};render(true);if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
