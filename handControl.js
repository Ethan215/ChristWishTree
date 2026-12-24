// The model and its runtime are fetched only after camera access is requested.
const assets = new URL('./hands/', import.meta.url);
const locateFile = file => new URL(file, assets).href;
const frameMs = 1000 / 12;

function loadScript() {
  if (window.Hands) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    const done = () => {
      clearTimeout(timer);
      el.remove();
      if (window.Hands) resolve();
      else reject(new Error('Hands could not be loaded'));
    };
    const timer = setTimeout(done, 18000);
    el.src = locateFile('hands.js');
    el.onload = el.onerror = done;
    document.head.appendChild(el);
  });
}

async function loadModel() {
  await loadScript();
  const model = new window.Hands({ locateFile });
  model.setOptions({
    maxNumHands: 1,
    modelComplexity: 0,
    minDetectionConfidence: 0.68,
    minTrackingConfidence: 0.6
  });
  try {
    await model.initialize();
    return model;
  } catch (error) {
    await model.close().catch(() => {});
    throw error;
  }
}

// Use finger extension relative to the palm, independent of left/right or roll.
// Ignore the thumb so it can rest naturally in all three poses.
function poseOf(result, video) {
  const world = result.multiHandWorldLandmarks?.[0];
  const points = world || result.multiHandLandmarks?.[0];
  if (points?.length !== 21) return 'none';
  const aspect = world ? 1 : video.videoHeight / video.videoWidth;
  const dist = (a, b) => Math.hypot(
    points[a].x - points[b].x, (points[a].y - points[b].y) * aspect,
    (points[a].z || 0) - (points[b].z || 0)
  );
  const palm = dist(0, 9);
  if (!(palm > 0)) return 'none';
  const fingers = [];  // index, middle, ring, little
  for (const base of [5, 9, 13, 17]) {
    const mid = base + 1, tip = base + 3;
    const length = dist(base, mid) + dist(mid, mid + 1) + dist(mid + 1, tip);
    const reach = dist(base, tip) / length;
    const extension = (dist(0, tip) - dist(0, mid)) / palm;
    if (reach > .87 && extension > .19) fingers.push('straight');
    else if (reach < .72 && extension < .08) fingers.push('curled');
    else fingers.push('unknown');
  }
  if (fingers.every(f => f === 'straight')) return 'open';
  if (!fingers.includes('straight') && fingers.filter(f => f === 'curled').length >= 3) return 'fist';
  const [index, middle, ring, little] = fingers;
  if (index === 'straight' && middle === 'straight' && ring === 'curled' && little === 'curled') return 'card';
  return 'none';
}

function filterPoses(onPose) {
  let sent = 'none', candidate = 'none', since = 0, last = 0;
  return (pose, now, dialogOpen) => {
    // A dialog is not a release. Keep a held V latched across closing it.
    if (dialogOpen) {
      if (pose === 'card') sent = 'card';
      else pose = 'none';
    }
    if (candidate !== pose || now - last > 420) {
      candidate = pose;
      since = now;
    }
    last = now;
    const hold = pose === 'card' ? 260 : pose === 'none' ? 250 : 500;
    if (sent === candidate || now - since < hold) return;
    sent = candidate;
    onPose(sent);
  };
}

export function createHandControl({ video, onPose, onState }) {
  let active = null, loading = null, model = null, sending = null;
  const release = stream => stream?.getTracks().forEach(track => track.stop());

  function finish(session, state) {
    if (!session || session !== active) return;
    active = null;
    clearTimeout(session.timer);
    clearTimeout(session.deadline);
    release(session.stream);
    video.pause();
    video.srcObject = null;
    if (state === 'failed') {
      // An interrupted model download or stalled frame must not block retries.
      const old = model;
      if (old && !sending) old.close().catch(() => {});
      loading = model = sending = null;
    } else if (model && !sending) {
      model.reset();
    }
    onPose('none');
    onState(state);
  }
  const stop = () => finish(active, 'off');

  function watchdog(session, ms) {
    clearTimeout(session.deadline);
    session.deadline = setTimeout(() => finish(session, 'failed'), ms);
  }
  async function tick(session) {
    if (active !== session) return;
    const now = performance.now();
    if (video.readyState >= 2 && session.lastTime !== video.currentTime && !sending) {
      session.lastTime = video.currentTime;
      let request;
      try {
        request = model.send({image:video});
        sending = request;
        await request;
        if (active !== session) return;
        watchdog(session, 9000);
      } catch {
        finish(session, 'failed');
        return;
      } finally {
        if (sending === request) {
          sending = null;
          if (!active && model) model.reset();
        }
      }
    }
    session.timer = setTimeout(() => tick(session), Math.max(16, frameMs - (performance.now() - now)));
  }

  async function start() {
    if (active || document.hidden) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      onState('missing');
      return;
    }
    const session = {};
    active = session;
    onState('loading');
    watchdog(session, 60000);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {facingMode:'user', width:{ideal:480}, height:{ideal:360}, frameRate:{ideal:15, max:24}},
        audio: false
      });
      // A permission prompt may outlive the cancel button or even a tab switch.
      if (session !== active) return release(stream);
      session.stream = stream;
      const track = stream.getVideoTracks()[0];
      if (!track || track.readyState === 'ended') return finish(session, 'missing');
      track.addEventListener('ended', () => finish(session, 'missing'), {once:true});
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      watchdog(session, 55000);
      loading ||= loadModel();
      const [hands] = await Promise.all([loading, video.play(), sending]);
      if (session !== active) return;
      model = hands;
      const observe = filterPoses(onPose);
      model.onResults(result => {
        if (active !== session) return;
        observe(poseOf(result, video), performance.now(), document.querySelector('dialog[open]'));
      });
      watchdog(session, 15000);
      onState('ready');
      tick(session);
    } catch (error) {
      const denied = ['NotAllowedError', 'SecurityError'].includes(error.name);
      const missing = ['NotFoundError', 'DevicesNotFoundError'].includes(error.name);
      finish(session, denied ? 'denied' : missing ? 'missing' : 'failed');
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  return { start, stop };
}
