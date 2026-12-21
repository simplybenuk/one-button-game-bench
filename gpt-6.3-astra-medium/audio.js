// A little pentatonic instrument. The first note unlocks audio on player input.
window.sound = (() => {
  let audio;
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

  return function sound(name, combo = 0) {
    try {
      if (!audio) {
        if (name !== "start") return;
        audio = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audio.state !== "running") audio.resume().catch(() => {});
    } catch {
      return;
    }

    const now = audio.currentTime;
    function note(hz, endHz, delay, length, type = "triangle", volume = 0.08) {
      const t = now + delay;
      const voice = audio.createOscillator();
      const amp = audio.createGain();
      voice.type = type;
      voice.frequency.setValueAtTime(hz, t);
      voice.frequency.exponentialRampToValueAtTime(endHz, t + length * 0.8);
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(volume, t + 0.005);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
      voice.connect(amp).connect(audio.destination);
      voice.start(t);
      voice.stop(t + length + 0.01);
    }

    function riff(root, steps, beat) {
      steps.forEach((step, i) => {
        const hz = root * 2 ** (step / 12);
        note(hz, hz, i * beat, beat * 2.6);
        note(hz * 2, hz * 2, i * beat, beat, "square", 0.012);
      });
    }

    switch (name) {
      case "start":
        riff(392, [0, 4, 7, 14], 0.076);
        break;
      case "dive":
        note(510, 94, 0, 0.22, "sine", 0.12);
        note(230, 480, 0.07, 0.09, "sine");
        note(300, 620, 0.13, 0.08, "sine", 0.046);
        break;
      case "launch":
        note(180, 1280, 0, 0.29, "triangle", 0.12);
        note(460, 1710, 0.055, 0.18, "sine", 0.055);
        break;
      case "coin": {
        const hz =
          523.25 * 2 ** (scale[Math.min(10, Math.max(0, combo | 0))] / 12);
        note(hz, hz, 0, 0.14, "square", 0.03);
        note(hz * 1.5, hz * 1.5, 0.04, 0.26, "sine", 0.07);
        break;
      }
      case "hurt":
        note(218, 45, 0, 0.27, "sawtooth", 0.067);
        note(131, 36, 0.035, 0.34, "triangle", 0.16);
        break;
      case "over":
        riff(196, [12, 9, 5, 4, 0], 0.16);
        note(98, 98, 0.64, 0.8);
        break;
      case "level":
        riff(392, [0, 7, 12, 16, 14, 19], 0.09);
        note(196, 196, 0.45, 0.55);
        break;
    }
  };
})();
