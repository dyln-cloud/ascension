const movementTracking = (() => {
  const skills = {
    incline:['inclinePush',15], pushup:['push',15], diamond:['push',12], archer:['push',6,2], onearm:['push',3,2],
    lean:['plancheLean',20], tuckplanche:['tuckPlanche',10], advplanche:['tuckPlanche',10],
    straddleplanche:['planche',5], fullplanche:['planche',5],
    pike:['pike',10], wallhand:['handstand',30], freehand:['handstand',15], wallhspu:['handPush',5], hspu:['handPush',3],
    hang:['hang',20], scap:['scapPull',10], chin:['pull',5], pull:['pull',8], chest:['pull',5],
    support:['support',20], dip:['dip',10], bardip:['dip',8], muscleup:['muscleUp',2],
    hollow:['hollow',30], tuckfront:['tuckLever',10], advfront:['tuckLever',10], onelegfront:['oneLegLever',5,2],
    straddlefront:['lever',5], fullfront:['lever',5], skincat:['skinCat',3],
    tuckback:['tuckLever',10], advback:['tuckLever',10], straddleback:['lever',5], fullback:['lever',5],
    plank:['plank',60], kneeraise:['kneeRaise',12], legraise:['legRaise',10], toes:['toesBar',8],
    tucklsit:['tuckSit',15], lsit:['lSit',15], vsit:['vSit',5], reverse:['crunch',15],
    tuckdragon:['tuckDragon',5], negdragon:['dragonNegative',5], dragon:['dragon',3],
    squat:['squat',25], split:['splitSquat',12,2], jump:['jump',10], bulgarian:['splitSquat',12,2],
    assistedpistol:['pistol',8,2], pistol:['pistol',5,2]
  };
  const quests = {
    'incline-push':['inclinePush',16], push:['inclinePush',12], 'wall-push':['wallPush',24], 'scap-push':['scapPush',16],
    plank:['plank',40,1,true], 'side-plank':['sidePlank',15,2],
    'bird-dog':['birdDog',8,2], 'dead-bug':['deadBug',8,2], hollow:['hollow',30,1,true],
    'reverse-crunch':['crunch',16], squat:['splitSquat',24], 'split-squat':['splitSquat',8,2],
    'reverse-lunge':['splitSquat',8,2], 'wall-sit':['wallSit',45,1,true], bridge:['bridge',24],
    'calf-raise':['calf',30], 'step-up':['step',8,2], balance:['balance',30,2],
    hang:['hang',30,1,true], 'scap-pull':['scapPull',10], wrist:['visible',120,1,true],
    ankle:['ankle',10,2], hip:['hipSwitch',10], shoulder:['wallSlide',16], walk:['march',60,1,true]
  };
  const holds = new Set(['plancheLean','tuckPlanche','planche','handstand','hang','support','hollow',
    'tuckLever','oneLegLever','lever','plank','sidePlank','tuckSit','lSit','vSit','wallSit','balance','visible','march']);

  function profile(id) {
    const quest = id.startsWith('quest:');
    const [kind, target, sides = 1, accumulate = false] = quest ? quests[id.slice(6)] : skills[id];
    return {kind, target, sides, accumulate, unit: holds.has(kind) ? 's' : 'reps',
      review: !['pushup','squat','plank'].includes(id)};
  }

  function distance(a,b) {
    return Math.hypot(a.x-b.x,a.y-b.y);
  }

  function angle(a,b,c) {
    const scale = distance(a,b)*distance(c,b);
    if (!scale) return NaN;
    const dot = (a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y);
    return Math.acos(Math.max(-1,Math.min(1,dot/scale)))*180/Math.PI;
  }

  function classify(kind, s, other, f) {
    const [shoulder, elbow, wrist, hip, knee, ankle, heel, toe] = s;
    const [oppositeShoulder,,,oppositeHip,oppositeKnee,oppositeAnkle] = other;
    const arm = angle(shoulder,elbow,wrist), leg = angle(hip,knee,ankle), hipAngle = angle(shoulder,hip,knee);
    const straight = angle(shoulder,hip,ankle)>=150;
    const flat = Math.abs(shoulder.y-ankle.y) <= f*.75;
    const torsoFlat = Math.abs(shoulder.y-hip.y) <= f*.55;
    const overhead = wrist.y < shoulder.y-f*.4;
    const inverted = hip.y < shoulder.y-f*.6 && ankle.y < hip.y;
    const armsDown = wrist.y > shoulder.y+f*.35;
    const w = shoulder.y-wrist.y, h = (hip.y-shoulder.y)/f;
    const phases = (top,bottom) => top ? 'top' : bottom ? 'bottom' : '';
    switch(kind) {
      case 'push':
        // Use torso angle and elbow travel. Feet and the far arm are often obscured in a side view.
        if (Math.abs(shoulder.y-hip.y)>f*.83 || wrist.y<shoulder.y-f*.1) return 'invalid';
        return phases(arm>=140,arm<=118);
      case 'inclinePush': return straight && Math.abs(shoulder.x-ankle.x)>f*.85 ? phases(arm>=155,arm<=105) : 'invalid';
      case 'wallPush': return straight && Math.abs(wrist.x-shoulder.x)>f*.15 ? phases(arm>=150,arm<=115) : 'invalid';
      case 'pike': return hipAngle<130 && wrist.y>shoulder.y ? phases(arm>=155,arm<=100) : 'invalid';
      case 'handPush': return inverted ? phases(arm>=155,arm<=100) : 'invalid';
      case 'handstand': return inverted && straight && arm>=150 && armsDown;
      case 'plancheLean': return straight && flat && arm>=150 && wrist.y>shoulder.y && Math.abs(wrist.x-shoulder.x)>f*.12;
      case 'tuckPlanche': return torsoFlat && arm>=150 && armsDown && hipAngle<120 && ankle.y<wrist.y-f*.12;
      case 'planche': return straight && flat && arm>=150 && armsDown && ankle.y<wrist.y-f*.3;
      case 'hang': return overhead && arm>=145 && hip.y>shoulder.y && ankle.y>hip.y;
      case 'scapPull': return arm>=150 && wrist.y<shoulder.y ? phases(w<f*.95,w>f*1.15) : 'invalid';
      case 'scapPush': return flat && straight && arm>=145 ? phases(w< -f*.95,w> -f*.75) : 'invalid';
      case 'pull': return phases(arm<=95 && w<f*.35,arm>=155 && overhead);
      case 'support': return arm>=150 && armsDown && hip.y>shoulder.y && ankle.y>hip.y;
      case 'dip': return armsDown ? phases(arm>=155,arm<=100) : 'invalid';
      case 'muscleUp': return phases(arm>=150 && armsDown && hip.y>shoulder.y,arm>=150 && overhead);
      case 'tuckLever': return torsoFlat && overhead && arm>=140 && hipAngle<125 && leg<145;
      case 'oneLegLever': return torsoFlat && overhead && arm>=140 && leg>=145 &&
        angle(oppositeHip,oppositeKnee,oppositeAnkle)<145 && Math.abs(ankle.y-hip.y)<f*.6;
      case 'lever': return torsoFlat && overhead && arm>=140 && leg>=145 && Math.abs(ankle.y-hip.y)<f*.6;
      case 'skinCat': return phases(arm>=140 && overhead && hip.y>shoulder.y,hip.y<shoulder.y-f*.4 && wrist.y<hip.y);
      case 'plank': return straight && flat && ((elbow.y>shoulder.y && Math.abs(shoulder.x-elbow.x)<f*.35) ||
        (arm>=150 && wrist.y>shoulder.y && Math.abs(wrist.x-shoulder.x)<f*.4));
      case 'sidePlank': return straight && flat && elbow.y>shoulder.y && oppositeShoulder.y<shoulder.y-f*.12;
      case 'hollow': return torsoFlat && straight && ankle.y<hip.y+f*.15 && shoulder.y<hip.y-f*.08;
      case 'kneeRaise': return overhead ? phases(knee.y<=hip.y+f*.08 && leg<125,knee.y>hip.y+f*.35) : 'invalid';
      case 'legRaise': return overhead ? phases(ankle.y<=hip.y+f*.12 && leg>=145,ankle.y>hip.y+f*.75) : 'invalid';
      case 'toesBar': return overhead ? phases(distance(ankle,wrist)<f*.55,ankle.y>hip.y+f*.75) : 'invalid';
      case 'tuckSit': return armsDown && arm>=145 && knee.y<=hip.y+f*.15 && leg<135;
      case 'lSit': return armsDown && arm>=145 && leg>=150 && Math.abs(ankle.y-hip.y)<f*.3 && hipAngle<125;
      case 'vSit': return armsDown && arm>=145 && leg>=150 && ankle.y<hip.y-f*.35 && hipAngle<95;
      case 'crunch': return torsoFlat ? phases(knee.y<hip.y-f*.3 && hipAngle<100,hipAngle>120) : 'invalid';
      case 'tuckDragon': return phases(hip.y<shoulder.y-f*.25 && leg<140,Math.abs(hip.y-shoulder.y)<f*.2);
      case 'dragon': case 'dragonNegative': return straight
        ? phases(ankle.y<shoulder.y-f*.8,Math.abs(ankle.y-shoulder.y)<f*.42) : 'invalid';
      case 'squat': return phases(leg>=160 && hip.y<knee.y,leg<=110 && hip.y<ankle.y && hip.y>=knee.y-f*.2);
      case 'splitSquat': return phases(leg>=150 && hip.y<knee.y,leg<=112 && hip.y<ankle.y);
      case 'pistol': return angle(oppositeHip,oppositeKnee,oppositeAnkle)>145 && oppositeAnkle.y<ankle.y-f*.12
        ? phases(leg>=150,leg<=110 && hip.y<ankle.y) : 'invalid';
      case 'jump': return phases(leg>=155,leg<=110 && hip.y<ankle.y);
      case 'wallSit': return leg<=115 && leg>=65 && Math.abs(hip.y-knee.y)<f*.28 && hip.y<ankle.y;
      case 'calf': return phases(heel.y<toe.y-f*.12,Math.abs(heel.y-toe.y)<f*.08);
      case 'bridge': return phases(hipAngle>=145 && shoulder.y>=hip.y,knee.y<hip.y && hipAngle<135);
      case 'step': return phases(leg>=155 && ankle.y<oppositeAnkle.y-f*.18,knee.y>hip.y && leg<120);
      case 'balance': return leg>=150 && oppositeAnkle.y<ankle.y-f*.18;
      case 'birdDog': return phases(torsoFlat && leg>=150 && Math.abs(ankle.y-hip.y)<f*.35,knee.y>hip.y+f*.32);
      case 'deadBug': return torsoFlat ? phases(leg>=150 && hipAngle>=145,leg<125 && hipAngle<120) : 'invalid';
      case 'ankle': return phases(knee.y<ankle.y && Math.abs(knee.x-toe.x)<f*.18,Math.abs(knee.x-toe.x)>f*.32 && leg>=150);
      case 'hipSwitch': return phases(Math.abs(knee.x-oppositeKnee.x)<f*.3,Math.abs(knee.x-oppositeKnee.x)>f*.55);
      case 'wallSlide': return phases(arm>=145 && overhead,arm<=115 && wrist.y<elbow.y);
      case 'visible': return true;
      case 'march': return hip.y<ankle.y && hip.y<oppositeAnkle.y;
      default: return 'invalid';
    }
  }

  function create(id) {
    const config = profile(id);
    const channels = Array.from({length:config.sides},() => ({score:0,total:0,at:null,phase:'',last:0}));
    const ids = [[11,13,15,23,25,27,29,31],[12,14,16,24,26,28,30,32]];
    let at = null;
    let lastVisibleSide = null;
    const score = () => Math.min(...channels.map(channel=>channel.score));
    function reset(channel) {
      channel.at = null;
      channel.last = 0;
      channel.phase = '';
    }
    return {
      ...config, score,
      update(result, now, aspect) {
        const points = result.landmarks?.[0];
        if (at === null || now-at>(config.kind==='push' ? 650 : 500)) channels.forEach(reset);
        at = now;
        if (!points) {
          channels.forEach(channel=>{
            if(config.kind!=='push' || now-channel.last>650) reset(channel);
          });
          return 'Step back until your full body is visible.';
        }
        const sides = ids.map(side=>side.map(i=>({...points[i],x:points[i].x*aspect})));
        const landmarks = config.kind==='push' ? [0,1,2,3] : [0,1,2,3,4,5];
        const visibility = sides.map(side=>Math.min(...landmarks.map(i=>side[i].visibility ?? 0)));
        const requiresBoth = config.sides===2 || config.kind==='march' || config.kind==='hipSwitch';
        const threshold = config.kind==='push' ? .4 : .5;
        const bestSide = visibility[0]>=visibility[1] ? 0 : 1;
        const preferredSide = config.kind==='push' && lastVisibleSide!==null && visibility[lastVisibleSide]>=threshold
          ? lastVisibleSide : bestSide;
        const order = config.sides===2 ? [0,1] : [preferredSide];
        if(config.sides===1 && config.unit==='reps' && lastVisibleSide!==order[0]) reset(channels[0]);
        lastVisibleSide = order[0];
        for(let i=0;i<order.length;i++){
          const side = order[i], channel = channels[i];
          const feetRequired = config.kind==='calf' || config.kind==='ankle';
          if ((requiresBoth ? Math.min(...visibility) : visibility[side]) < threshold ||
              (feetRequired && sides[side].slice(6).some(p=>p.visibility<.5))){
            if(config.kind!=='push' || now-channel.last>650) reset(channel);
            continue;
          }
          const length = distance(sides[side][0],sides[side][3]);
          if (length<.04) {
            reset(channel);
            continue;
          }
          const phase = classify(config.kind,sides[side],sides[1-side],length);
          if (config.kind==='push' && phase!=='invalid') channel.last=now;
          if(config.unit==='s'){
            if(phase===true){
              if(channel.at===null) channel.at=now;
              if(config.accumulate && channel.last) channel.total+=now-channel.last;
              channel.last=now;
              channel.score=Math.max(channel.score,Math.floor((config.accumulate ? channel.total : now-channel.at)/1000));
            }else reset(channel);
          }else if(phase==='invalid'){
            if(config.kind!=='push' || now-channel.last>650) reset(channel);
          }else if(config.kind==='dragonNegative'){
            if(phase==='top' && channel.phase!=='top'){
              channel.phase='top';
              channel.at=now;
            }else if(phase==='bottom' && channel.phase==='top'){
              if(now-channel.at>=5000) channel.score++;
              reset(channel);
            }
          }else if(phase==='top'){
            if(channel.phase==='bottom') channel.score++;
            channel.phase='top';
          }else if(phase==='bottom' && channel.phase==='top'){
            channel.phase='bottom';
          }
        }
        if (config.sides===2) return 'Left ' + channels[0].score + ' · Right ' + channels[1].score;
        return config.unit==='s' ? 'Keep your position in frame.' : 'Move through each rep at a controlled pace.';
      }
    };
  }

  return {create, profile};
})();
