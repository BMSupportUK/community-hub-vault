// Live feed status pill (Windows/Mac): maps a playback session's engine status to the
// on-screen label. Hidden (null) while the feed is healthy so the picture stays clean.
// Engine states: 2 buffering, 3 playing, 5 ended, 7 error.
// A player can keep its buffering flag while pictures or sound have already resumed.
// Remember real progress separately from the engine state so that recovery clears the pill.
function playbackAdvanced(session, s) {
  const current = {
    position: Number(s.position) || 0,
    frames: Number(s.videoFrames) || 0,
    audio: Number(s.audioBuffers) || 0,
  };
  const previous = session.feedProgress;
  session.feedProgress = current;
  if (!previous) return false;
  return current.position > previous.position + 0.01
    || current.frames > previous.frames
    || current.audio > previous.audio;
}
function feedStatus(session, s) {
  if (!session || !s || session.item?.kind !== 'live') return null;
  // Radio is healthy without a picture; never report it as black or permanently loading.
  if (session.radio) return null;
  const advanced = playbackAdvanced(session, s);
  const now = Date.now();
  if (!session.backup && s.state === 3 && now - session.since > 10000 && !(Number(s.w) > 0)) return 'black';
  if (s.state === 2 && session.ready) return advanced ? null : 'buffering';
  // First picture not shown yet: small "Loading channel…" indicator until it appears.
  if (!session.backup && s.state !== 7 && s.state !== 5 && !(Number(s.videoFrames) > 0) && !(Number(s.w) > 0)) return 'loading';
  return null;
}

const LABELS = { black: 'No picture', buffering: 'Buffering…', loading: 'Loading channel…' };

module.exports = { feedStatus, LABELS };
