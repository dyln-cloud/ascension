const sessionCamera = (() => {
  const element = id => document.getElementById(id);
  const dialog = element('cameraDialog');
  const preview = element('cameraPreview');
  const status = element('cameraStatus');
  const counter = element('cameraCounter');
  const start = element('cameraStart');
  const stop = element('cameraStop');
  const log = element('sessionLog');
  const maxSeconds = 150;
  let current;
  let landmarker;
  let database;
  let logRequest = 0;
  let playbackUrl;

  function openDatabase() {
    if (!database) {
      database = new Promise((resolve, reject) => {
        const request = indexedDB.open('ascend-session-log', 1);
        request.onupgradeneeded = () => {
          request.result.createObjectStore('clips', {keyPath: 'id'}).createIndex('owner', 'owner');
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Close other ASCEND tabs and try again.'));
      }).catch(error => {
        database = null;
        throw error;
      });
    }
    return database;
  }

  async function clips(mode, action) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('clips', mode);
      const request = action(transaction.objectStore('clips'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  }

  function openTracker() {
    if (!landmarker) {
      landmarker = (async () => {
        const assets = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304';
        const {FilesetResolver, PoseLandmarker} = await import(assets + '/vision_bundle.mjs');
        const wasm = await FilesetResolver.forVisionTasks(assets + '/wasm');
        return PoseLandmarker.createFromOptions(wasm, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'
          },
          runningMode: 'VIDEO',
          numPoses: 1
        });
      })().catch(error => {
        landmarker = null;
        throw error;
      });
    }
    return landmarker;
  }

  function release(set) {
    cancelAnimationFrame(set.frame);
    clearTimeout(set.timer);
    set.stream?.getTracks().forEach(track => track.stop());
    if (current === set) preview.srcObject = null;
  }

  function discard() {
    const set = current;
    if (!set || set.saving) return;
    current = null;
    if (set.recorder?.state === 'recording') set.recorder.stop();
    release(set);
    preview.srcObject = null;
    if (dialog.open) dialog.close();
  }

  function updateCounter(set) {
    counter.value = set.score + ' / ' + set.target + ' ' + set.movement.unit;
    counter.classList.toggle('hit', set.score >= set.target);
  }

  async function open(node, owner, credit) {
    if (current) return;
    const movement = movementTracking.create(node.id);
    const set = {node, owner, credit, movement, target: movement.target, score: 0};
    current = set;
    start.disabled = true;
    start.hidden = false;
    stop.hidden = true;
    counter.hidden = true;
    element('cameraCancel').disabled = false;
    element('cameraTitle').textContent = 'Record ' + node.name;
    element('cameraInstructions').textContent = node.goal + ' Place your phone where it can see your full body from the side.';
    status.textContent = 'Requesting camera access…';
    if (typeof dialog.showModal !== 'function') {
      current = null;
      alert('Camera sessions need a browser with recording support. Try Safari on iPhone.');
      return;
    }
    dialog.showModal();
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error('Camera recording is unavailable. Open ASCEND in Safari over HTTPS.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({audio: false, video: {
        facingMode: {ideal: 'user'}, width: {ideal: 640}, height: {ideal: 480}, frameRate: {ideal: 24, max: 30}
      }});
      if (current !== set) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      set.stream = stream;
      preview.srcObject = stream;
      await preview.play();
      await openDatabase();
      if (current !== set) return;
      if (set.target) {
        status.textContent = 'Loading live pose tracking…';
        try {
          set.tracker = await openTracker();
        } catch {
          throw new Error('Could not load live tracking. Check your connection and try again.');
        }
      }
      if (current !== set) return;
      start.disabled = false;
      status.textContent = set.target
        ? 'Live tracking is ready. Keep your full body in frame.'
        : 'After recording, confirm that you met the skill goal to count the session.';
    } catch (error) {
      if (current !== set) return;
      release(set);
      status.textContent = error.name === 'NotAllowedError'
        ? 'Camera access was denied. Allow camera access in Safari and reopen Record session.'
        : error.message || 'Could not start the camera.';
    }
  }

  function track(set, now) {
    if (set.recorder.state !== 'recording') return;
    if (preview.readyState >= 2 && preview.currentTime !== set.videoTime && now - set.lastFrame >= 70) {
      set.videoTime = preview.currentTime;

      set.lastFrame = now;
      try {
        const result = set.tracker.detectForVideo(preview, now);
        const cue = set.movement.update(result, now, preview.videoWidth / preview.videoHeight);
        const score = set.movement.score();
        if (score !== set.score) {
          set.score = score;
          updateCounter(set);
        }
        if (status.textContent !== cue) status.textContent = cue;
      } catch {
        status.textContent = 'Tracking stopped. Finish to keep the clip, then retry for skill credit.';
        set.score = 0;
        counter.hidden = true;
        return;
      }
    }
    set.frame = requestAnimationFrame(time => track(set, time));
  }

  start.onclick = () => {
    const set = current;
    if (!set?.stream || start.disabled) return;
    const mimeType = ['video/mp4','video/webm'].find(type => MediaRecorder.isTypeSupported(type));
    try {
      set.recorder = new MediaRecorder(set.stream, mimeType ? {mimeType, videoBitsPerSecond: 1300000} : undefined);
      const chunks = [];
      set.recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      set.recorder.onerror = () => {
        if (current !== set) return;
        set.failed = true;
        set.saving = false;
        release(set);
        stop.hidden = true;
        element('cameraCancel').disabled = false;
        status.textContent = 'Recording failed. Close and try again.';
      };
      set.recorder.onstop = () => finish(set, chunks);
      set.recorder.start();
      set.startedAt = Date.now();
      set.lastFrame = 0;
      start.hidden = true;
      stop.hidden = false;
      status.textContent = 'Recording…';
      counter.hidden = false;
      updateCounter(set);
      if (set.tracker) set.frame = requestAnimationFrame(time => track(set, time));
      set.timer = setTimeout(() => stop.click(), maxSeconds * 1000);
    } catch {
      start.disabled = true;
      release(set);
      status.textContent = 'This browser could not start recording.';
    }
  };

  stop.onclick = () => {
    if (current?.recorder?.state !== 'recording') return;
    current.saving = true;
    element('cameraCancel').disabled = true;
    stop.hidden = true;
    status.textContent = 'Saving video…';
    current.recorder.stop();
  };

  async function finish(set, chunks) {
    release(set);
    if (current !== set || set.failed) return;
    set.saving = true;
    stop.hidden = true;
    element('cameraCancel').disabled = true;
    try {
      const seconds = Math.round((Date.now() - set.startedAt) / 1000);
      const clip = new Blob(chunks, {type: set.recorder.mimeType || chunks[0]?.type});
      if (!clip.size || seconds < 2) throw new Error('Record at least two seconds to save a clip.');
      const reached = set.score >= set.target;
      const minimum = set.movement.unit === 's'
        ? set.target * set.movement.sides
        : Math.max(2, Math.ceil(set.target * set.movement.sides * 0.75));
      const needsReview = set.movement.review || (set.node.id === 'pushup' && !reached);
      const passed = needsReview
        ? seconds >= minimum && confirm('Review the tracked result: ' + set.score + '/' + set.target + ' ' +
          set.movement.unit + '. Did you complete the listed goal in this recording?')
        : reached;
      const entry = {
        id: crypto.randomUUID(), owner: set.owner, title: set.node.name,
        date: Date.now(), seconds, blob: clip, score: set.score, target: set.target,
        unit: set.movement.unit
      };
      await clips('readwrite', store => store.add(entry));
      const credited = passed && set.credit();
      status.textContent = credited ? (set.node.id.startsWith('quest:') ? 'Quest completed. +15 XP. Clip saved to Log.' : 'Clip saved to Log. Session counted toward mastery.')
        : 'Clip saved to Log.' + (passed ? '' : ' No credit was added for this recording.');
    } catch (error) {
      status.textContent = error.name === 'QuotaExceededError'
        ? 'Device storage is full. Remove a clip from Log and try again.'
        : error.message || 'Could not save the clip. No session credit was added.';
    } finally {
      set.saving = false;
      element('cameraCancel').disabled = false;
    }
  }

  element('cameraCancel').onclick = discard;
  dialog.oncancel = event => { event.preventDefault(); discard(); };
  window.addEventListener('pagehide', discard);

  async function renderLog(owner) {
    const requestId = ++logRequest;
    log.replaceChildren();
    if (playbackUrl) URL.revokeObjectURL(playbackUrl);
    playbackUrl = null;
    if (!owner) return;
    try {
      const entries = await clips('readonly', store => store.index('owner').getAll(owner));
      if (requestId !== logRequest) return;
      if (!entries.length) log.textContent = 'No recordings yet.';
      entries.sort((a,b) => b.date - a.date);
      for (const entry of entries) {
        const card = document.createElement('article');
        card.className = 'quest';
        const title = document.createElement('strong');
        title.textContent = entry.title;
        const details = document.createElement('p');
        details.className = 'small muted';
        details.textContent = new Date(entry.date).toLocaleString() + ' · ' + entry.seconds + ' s video' +
          (entry.target ? ' · ' + entry.score + '/' + entry.target + ' ' + entry.unit : '');
        const play = document.createElement('button');
        play.textContent = 'Play clip';
        play.onclick = () => {
          log.querySelector('video')?.remove();
          if (playbackUrl) URL.revokeObjectURL(playbackUrl);
          playbackUrl = URL.createObjectURL(entry.blob);
          const video = document.createElement('video');
          video.className = 'session-video';
          video.controls = true;
          video.playsInline = true;
          video.src = playbackUrl;
          card.append(video);
          video.play().catch(() => {});
        };
        const remove = document.createElement('button');
        remove.textContent = 'Delete clip';
        remove.onclick = async () => {
          if (!confirm('Delete this video from this device?')) return;
          remove.disabled = true;
          try {
            await clips('readwrite', store => store.delete(entry.id));
            if (requestId === logRequest) renderLog(owner);
          } catch {
            details.textContent = 'Could not delete this clip.';
            remove.disabled = false;
          }
        };
        const buttons = document.createElement('div');
        buttons.className = 'row';
        buttons.append(play, remove);
        card.append(title, details, buttons);
        log.append(card);
      }
    } catch {
      if (requestId === logRequest) log.textContent = 'The video log is unavailable in this browser.';
    }
  }

  return {open, renderLog};
})();
