// The model and its runtime are fetched only after camera access is requested.
const assets = new URL('./hands/', import.meta.url);
const locateFile = file => new URL(file, assets).href;
const frameMs = 1000 / 20;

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
// Only the zoom control needs the thumb. Static poses work with either hand.
function readHand(result, video) {
  const world = result.multiHandWorldLandmarks?.[0];
  const points = world || result.multiHandLandmarks?.[0];
  if (points?.length !== 21) return null;
  const aspect = world ? 1 : video.videoHeight / video.videoWidth;
  const dist = (a, b) => Math.hypot(
    points[a].x - points[b].x, (points[a].y - points[b].y) * aspect,
    (points[a].z || 0) - (points[b].z || 0)
  );
  const palm = dist(0, 9);
  if (!(palm > 0)) return null;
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
  if (fingers.every(f => f === 'straight')) return {pose:'open'};
  const [index, middle, ring, little] = fingers;
  if (index === 'straight' && middle === 'straight' && ring === 'curled' && little === 'curled') return {pose:'card'};
  const screen = result.multiHandLandmarks?.[0];
  const folded = fingers.slice(1);
  const pointing = index === 'straight' || dist(0,8) > 1.08 * palm;
  if (screen?.length === 21 && pointing && !folded.includes('straight') && folded.filter(f => f === 'curled').length >= 2) {
    // Horizontal motion follows the mirrored camera preview. Palm units keep
    // the pinch independent of how far the hand is from the camera.
    return {pose:'none', x:1-screen[8].x, gap:dist(4,8)/palm};
  }
  if (!fingers.includes('straight') && fingers.filter(f => f === 'curled').length >= 3) return {pose:'fist'};
  return null;
}

function trackMotion(onMotion) {
  let anchor, mode, last, moved;
  return (hand, now) => {
    if (!Number.isFinite(hand?.x) || !Number.isFinite(hand?.gap)) {
      anchor = null;
      return;
    }
    if (!anchor || now - last > 300) {
      anchor = hand;
      mode = null;
    }
    last = now;
    const dx = hand.x - anchor.x, dg = hand.gap - anchor.gap;
    if (Math.abs(dx) > .38 || Math.abs(dg) > 1.1) {
      anchor = hand;
      mode = null;
      return;
    }
    // Lock the dominant motion until the hand pauses. Spreading the thumb
    // also moves the index, which should not rotate the tree during a pinch.
    if (mode && now - moved > 240) mode = null;
    if (!mode) {
      const slide = Math.abs(dx)/.04, pinch = Math.abs(dg)/.14;
      if (Math.max(slide, pinch) < 1) return;
      mode = pinch >= slide ? 'zoom' : 'rotate';
    }
    const amount = mode === 'zoom' ? dg : dx;
    if (Math.abs(amount) < (mode === 'zoom' ? .034 : .007)) return;
    anchor = hand;
    moved = now;
    onMotion(mode, amount);
  };
}

function filterPoses(onPose) {
  let sent = 'none', candidate = 'none', since = 0, last = 0;
  return (pose, now, dialogOpen) => {
    // A dialog is not a release. Keep a held V latched across closing it.
    if (dialogOpen) {
      if (pose === 'card') sent = 'card';
      else pose = 'none';
    }
    const consecutive = candidate === pose && now - last <= 420;
    if (!consecutive) {
      candidate = pose;
      since = now;
    }
    last = now;
    // Each result comes from a new frame. One confirmation filters stray V
    // detections without waiting for a timer on top of camera latency.
    if (sent === candidate || !consecutive) return;
    if (pose !== 'card' && now - since < (pose === 'none' ? 250 : 500)) return;
    sent = candidate;
    onPose(sent);
  };
}

export function createHandControl({ video, onPose, onState, onMotion = () => {} }) {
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
        video: {facingMode:'user', width:{ideal:480}, height:{ideal:360}, frameRate:{ideal:24, max:24}},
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
      const move = trackMotion(onMotion);
      model.onResults(result => {
        if (active !== session) return;
        const hand = readHand(result, video), now = performance.now();
        const dialogOpen = document.querySelector('dialog[open]');
        move(dialogOpen ? null : hand, now);
        observe(hand?.pose || 'none', now, dialogOpen);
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
