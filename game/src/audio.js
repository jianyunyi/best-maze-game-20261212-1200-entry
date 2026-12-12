// A quiet, entirely synthesized underwater soundscape; starts only on a gesture.
export function createAudio() {
  let context, master, muted = false, lastDrip = 0, pad;
  function start() {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      context = new Audio(); master = context.createGain(); master.gain.value = muted ? 0 : .23; master.connect(context.destination);
      pad = context.createGain(); pad.gain.value = .025; pad.connect(master);
      for (const frequency of [73.42,110,146.83]) {
        const oscillator = context.createOscillator(); oscillator.type = 'sine'; oscillator.frequency.value = frequency;
        oscillator.connect(pad); oscillator.start();
      }
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }
  function tone(frequency, duration, gain = .2, type = 'sine', delay = 0, endFrequency) {
    if (!context || muted) return;
    const now = context.currentTime + delay, oscillator = context.createOscillator(), envelope = context.createGain();
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, now);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    envelope.gain.setValueAtTime(.0001, now); envelope.gain.exponentialRampToValueAtTime(gain, now + .015);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(envelope); envelope.connect(master); oscillator.start(now); oscillator.stop(now + duration + .02);
  }
  function play(type) {
    if (type === 'step') tone(90, .045, .08, 'triangle', 0, 45);
    if (type === 'shard') { tone(880,.25,.16); tone(1320,.35,.1,'sine',.07); }
    if (type === 'key') [523.25,659.25,1046.5].forEach((f,i) => tone(f,.45,.16,'sine',i * .09));
    if (type === 'oil') tone(240,.5,.14,'sine',0,600);
    if (type === 'gate') { tone(65,.2,.3,'triangle'); tone(140,.3,.1,'triangle',.1,60); }
    if (type === 'flare') { tone(90,.65,.2,'sawtooth',0,1400); tone(1800,.9,.1,'sine',.1,250); }
    if (type === 'chalk') tone(1400,.12,.07,'triangle',0,350);
    if (type === 'hit') { tone(320,.5,.25,'sawtooth',0,80); tone(466,.5,.08); }
    if (type === 'victory') [261.63,329.63,392,523.25,659.25,783.99,1046.5].forEach((f,i) => tone(f,1.1,.19,'sine',i * .13));
    if (type === 'click') tone(440,.1,.1,'triangle');
  }
  return { start, play, toggle() { muted = !muted; if (master) master.gain.setTargetAtTime(muted ? 0 : .23, context.currentTime, .06); return muted; }, update(time, portalDistance) {
    if (!context || muted) return;
    if (time - lastDrip > 7.5) { lastDrip = time; tone(1300,.2,.055,'sine',0,650); tone(850,.4,.03,'sine',.17); }
    pad.gain.setTargetAtTime(.025 + Math.max(0, 1 - portalDistance / 6) * .055, context.currentTime, .4);
  } };
}
