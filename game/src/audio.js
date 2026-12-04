// audio.js — tiny procedural WebAudio: scan chirps, a drill grind, a soft
// discovery chime and a low wind bed. Created only after a user gesture.

export function createAudio() {
  let ctx = null;
  let master = null;
  let drillNodes = null;
  let windGain = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    startWind();
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noiseBuffer() {
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  function startWind() {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    windGain = ctx.createGain();
    windGain.gain.value = 0.05;
    src.connect(filter).connect(windGain).connect(master);
    src.start();
  }

  return {
    unlock() { ensure(); },
    setStorm(level) {
      if (!ctx || !windGain) return;
      windGain.gain.setTargetAtTime(0.05 + level * 0.22, ctx.currentTime, 0.4);
    },
    blip() { tone(880, 0.09, "sine", 0.35, 1320); },
    scanTick(progress) { tone(620 + progress * 720, 0.07, "triangle", 0.28); },
    discovery() {
      tone(659, 0.22, "sine", 0.5);
      setTimeout(() => tone(880, 0.3, "sine", 0.5), 110);
      setTimeout(() => tone(1318, 0.42, "sine", 0.42), 230);
    },
    charge() { tone(392, 0.35, "triangle", 0.4, 784); },
    alarm() { tone(220, 0.28, "square", 0.22, 185); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, "triangle", 0.5), i * 150));
    },
    lose() { tone(330, 0.9, "sawtooth", 0.25, 110); },
    drill(on) {
      if (!ensure()) return;
      if (on && !drillNodes) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer();
        src.loop = true;
        src.playbackRate.value = 2.6;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 900;
        filter.Q.value = 2.2;
        const gain = ctx.createGain();
        gain.gain.value = 0.12;
        src.connect(filter).connect(gain).connect(master);
        src.start();
        drillNodes = { src, gain };
      } else if (!on && drillNodes) {
        drillNodes.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        const dead = drillNodes;
        setTimeout(() => { try { dead.src.stop(); } catch { /* already stopped */ } }, 220);
        drillNodes = null;
      }
    },
  };
}
