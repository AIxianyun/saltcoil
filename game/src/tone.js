// Short original tones made in the browser. Nothing is fetched.

let audio = null;
let armed = false;

export function armSaltTones() {
  if (armed) return;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  audio = new Context();
  armed = true;
  if (audio.state === "suspended") audio.resume();
}

function tone(freq, seconds, type, gain) {
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(amp);
  amp.connect(audio.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export function playGatherTone() {
  tone(520, 0.09, "sine", 0.05);
  tone(780, 0.12, "sine", 0.04);
}

export function playStrikeTone() {
  tone(180, 0.08, "square", 0.03);
  tone(90, 0.14, "sawtooth", 0.02);
}

export function playPlaceTone() {
  tone(140, 0.12, "triangle", 0.05);
}

export function playEatTone() {
  tone(440, 0.08, "sine", 0.04);
  tone(660, 0.1, "sine", 0.03);
}

export function playNightTone() {
  tone(110, 0.4, "sine", 0.04);
}

export function playSaltTone(name) {
  if (!armed) return;
  if (name === "gather" || name === "cake") playGatherTone();
  else if (name === "strike" || name === "swing" || name === "hurt") playStrikeTone();
  else if (name === "place" || name === "cook" || name === "spin") playPlaceTone();
  else if (name === "eat") playEatTone();
  else if (name === "night" || name === "fail") playNightTone();
}
