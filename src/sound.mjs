// Original courier sound effects. Browser playback and the WAV exporter share
// this deterministic, monophonic synthesizer. No files are fetched at runtime.
export const sampleRate = 44100;
const durations = Object.freeze({
  tap: .12, step: .16, jump: .34, land: .27, pickup: .26, drop: .30,
  throw: .29, catch: .22, slap: .22, punch: .28, kick: .33, hit: .29,
  success: .80, switch: .20, glass: .64, slide: .46, wave: .55, fall: .64, splash: .76, bark: .50, meow: .57, nip: .23,
});
export const soundNames = Object.freeze(Object.keys(durations));

export function renderSound(name) {
  if (!soundNames.includes(name)) throw new RangeError('Unknown sound: ' + name);
  const rate = sampleRate, tau = Math.PI * 2;
  const data = new Float32Array(Math.ceil(durations[name] * rate));
  let seed = 931 * (soundNames.indexOf(name) + 1);
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function layer(at, seconds, gain, rise, tail, sample) {
    const start = Math.round(at * rate);
    const count = Math.min(Math.round(seconds * rate), data.length - start);
    const attack = Math.min(.95, rise / seconds);
    for (let i = 0; i < count; i++) {
      const x = i / (count - 1);
      const env = x < attack ? Math.sin(x / attack * Math.PI / 2)
        : ((1 - x) / (1 - attack)) ** tail;
      data[start + i] += gain * env * sample(x);
    }
  }
  // Frequency sweep with a quiet second partial for small phone speakers.
  function tone(at, seconds, from, to, gain, rise=.004, bend=2, tail=2, overtone=.19) {
    let phase = 0;
    layer(at, seconds, gain, rise, tail, x => {
      const freq = to + (from - to) * (1 - x) ** bend;
      phase += tau * freq / rate;
      return Math.sin(phase) + overtone * Math.sin(phase * 2.005);
    });
  }
  // Subtract two filtered copies of the same noise to isolate a frequency band.
  function hiss(at, seconds, low, high, gain, rise=.003, tail=2) {
    const a = 1 - Math.exp(-tau * low / rate);
    const b = 1 - Math.exp(-tau * high / rate);
    let slow = 0, fast = 0;
    layer(at, seconds, gain, rise, tail, () => {
      const white = 2 * random() - 1;
      slow += a * (white - slow);
      fast += b * (white - fast);
      return (fast - slow) * 2;
    });
  }
  function bell(at, seconds, pitch, gain) {
    tone(at, seconds, pitch * 1.006, pitch, gain, .006, 5, 2.3, .08);
    tone(at, seconds * .42, pitch * 2.76, pitch * 2.75, gain * .12, .002);
  }
  function knock(at, pitch, gain, length=.2) {
    tone(at, length, pitch * 2.3, pitch, gain, .002, 7, 2.6, .35);
    tone(at, length * .62, pitch * 3.2, pitch * 2.1, gain * .35, .002, 5);
    hiss(at, length * .47, 250, 2800, gain * .45);
  }
  function air(at, length, gain) {
    hiss(at, length, 130, 1030, gain, length * .48, 1.8);
    hiss(at + length * .18, length * .70, 1100, 5100, gain * .27, length * .27);
  }
  let target = .43;
  switch (name) {
    case 'bark':
      for(const at of [0,.231]){
        let phase=0;
        layer(at,.212,.53,.023,1.38,x=>{
          const hz=(at?292:252)+188*Math.sin(4.3*x)+random()*42;
          phase+=tau*hz/rate;
          return Math.tanh(1.8*Math.sin(phase)+.62*Math.sin(phase*2)+.36*Math.sin(phase*3.01));
        });
        hiss(at,.167,550,2200,.31,.024,1.28)
      }
      target=.29;break;
    case 'meow': {
      let phase=0;
      layer(0,.55,.63,.102,.74,x=>{
        phase+=tau*(413+206*Math.sin(x*4.5)+12*Math.sin(x*41))/rate;
        return Math.sin(phase)+.38*Math.sin(phase*2)+.19*Math.sin(phase*3)+.11*Math.sin(phase*4)
      });
      target=.32;break;
    }
    case 'nip':
      knock(0,172,.32,.12);tone(.02,.19,682,194,.43,.015,1.8);hiss(.019,.097,1100,4800,.17);
      target=.35;break;
    case 'tap':
      tone(0, .097, 890, 605, .67, .002, 4);
      hiss(0, .019, 1800, 6000, .18);
      target = .24;
      break;
    case 'step':
      hiss(0, .134, 140, 1850, .40, .018);
      knock(.022, 118, .44, .123);
      hiss(.033, .075, 1700, 4900, .12);
      target = .26;
      break;
    case 'jump':
      knock(0, 150, .36, .13);
      tone(.017, .30, 211, 810, .61, .025, 1.4, 1.35);
      air(.009, .22, .25);
      break;
    case 'land':
      knock(0, 92, .72, .241);
      knock(.041, 112, .32, .18);
      hiss(.02, .208, 100, 1800, .29, .023);
      break;
    case 'pickup':
      tone(0, .14, 286, 522, .54, .004, 3);
      bell(.069, .18, 784, .45);
      break;
    case 'drop':
      knock(0, 114, .65);
      hiss(0, .14, 380, 3500, .31);
      knock(.121, 156, .21, .13);
      knock(.20, 178, .09, .09);
      break;
    case 'throw':
      air(0, .28, .68);
      tone(.025, .212, 544, 184, .16, .071, 1.22);
      break;
    case 'catch':
      hiss(0, .156, 540, 4300, .33);
      knock(.006, 176, .52, .14);
      tone(.034, .17, 360, 490, .27, .012, 3);
      break;
    case 'slap':
      air(0, .115, .2);
      hiss(.061, .071, 1070, 8700, .66, .0014);
      hiss(.074, .131, 370, 3050, .55, .0016);
      tone(.062, .129, 502, 230, .39, .002, 4);
      break;
    case 'punch':
      air(0, .133, .39);
      knock(.067, 95, .87, .20);
      hiss(.065, .084, 700, 6700, .35, .002);
      break;
    case 'kick':
      air(0, .208, .77);
      knock(.128, 78, .9, .20);
      tone(.128, .18, 278, 90, .52, .003, 6, 2.4, .37);
      break;
    case 'hit':
      knock(0, 136, .52, .14);
      tone(.016, .25, 582, 159, .51, .009, 1.33, 1.7);
      tone(.021, .19, 666, 194, .22, .012, 1.6);
      break;
    case 'success':
      [523.25, 659.26, 783.99, 1046.5].forEach((freq, i) => {
        bell(.094 * i, .28 + i * .075, freq, .32);
        tone(.094 * i, .25, freq * .5, freq * .5, .18, .01);
      });
      bell(.444, .32, 1567.98, .105);
      target = .35;
      break;
    case 'switch':
      knock(0, 412, .45, .069);
      knock(.057, 259, .66, .134);
      hiss(.057, .063, 1000, 5600, .46);
      target = .34;
      break;
    case 'splash':
      // A short jet of water followed by high, rising bubble resonances.
      hiss(0, .48, 195, 1950, .41, .039, 1.71);
      hiss(.027, .50, 1450, 6960, .25, .051, 2.21);
      tone(.012, .13, 113, 245, .30, .012, 1.6);
      for (let i=0;i<18;i++){
        const t=.046+.566*(i/17)**1.49;
        const f=260+random()*600+340*t;
        tone(t,.064+.066*random(),f*.61,f*1.20,(.18+.12*random())*(1-t),.005,1.1,2.4,.07);
      }
      target=.405;
      break;
    case 'glass':
      hiss(0, .27, 1900, 9700, .33);
      for (let i = 0; i < 20; i++) {
        const t = .44 * (i / 20) ** 1.55;
        bell(t, .11 + .08 * random(), 1300 + 2470 * random(),
          .29 * (1 - t * 1.58) * (.50 + .49 * random()));
      }
      target = .34;
      break;
    case 'slide':
      hiss(0, .44, 158, 1440, .46, .067, 1.05);
      hiss(.01, .40, 1350, 4340, .095, .034, 1.34);
      tone(.016, .33, 288, 174, .089, .098, 1.83);
      for (let i = 0; i < 9; i++) knock(.033 + i * .039, 116 + 60 * random(), .071, .088);
      target = .29;
      break;
    case 'wave':
      tone(0, .257, 424, 756, .35, .035, 2);
      tone(.158, .317, 551, 897, .29, .034, 2);
      bell(.294, .24, 880, .087);
      target = .30;
      break;
    case 'fall':
      tone(0, .582, 687, 116, .33, .019, 1.1, 1.4);
      air(.067, .506, .21);
      knock(.474, 91, .27, .16);
      target = .34;
      break;
  }
  let peak = 0;
  for (const sample of data) peak = Math.max(peak, Math.abs(sample));
  const scale = target / (peak || 1);
  for (let i=0; i<data.length; i++) data[i] *= scale;
  return data;
}

let context, bus;
const cache = new Map();

// Call from a click or pointerdown. No audio is played until explicitly asked.
export function unlockAudio() {
  try {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return false;
    if (!context || context.state === 'closed') {
      context = new Audio();
      cache.clear();
      bus = context.createDynamicsCompressor();
      bus.threshold.value = -8;
      bus.knee.value = 6;
      bus.ratio.value = 8;
      bus.attack.value = .003;
      bus.release.value = .11;
      bus.connect(context.destination);
    }
    if (context.state !== 'running') context.resume().catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export function playSound(name, volume = 1) {
  if (!soundNames.includes(name) || !Number.isFinite(volume) || volume <= 0) return null;
  if (!unlockAudio()) return null;
  if (!cache.has(name)) {
    const samples = renderSound(name);
    const buffer = context.createBuffer(1, samples.length, sampleRate);
    buffer.getChannelData(0).set(samples);
    cache.set(name, buffer);
  }
  const source = context.createBufferSource();
  source.buffer = cache.get(name);
  const level = context.createGain();
  level.gain.value = Math.min(1, volume);
  source.connect(level);
  level.connect(bus);
  source.onended = () => { source.disconnect(); level.disconnect(); };
  source.start();
  return source;
}
