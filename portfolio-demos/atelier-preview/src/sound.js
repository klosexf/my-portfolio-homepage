import { keys } from './pose.js'
// A small original plucked-string canon. The visitor starts the audio context.
export function installSound(button) {
  let audio,
    master,
    bell,
    enabled = false,
    beat = 0,
    nextTime = 0,
    timer,
    chapter = 0
  const phrases = [
    [50, 57, 62, 65, 69, 74],
    [46, 53, 62, 65, 67, 70],
    [48, 55, 60, 64, 67, 72],
    [45, 52, 61, 64, 69, 76],
  ]
  const line = [0, 2, 3, 4, 1, 2, 5, 3, 0, 1, 2, 5, 1, 4, 3, 2]
  function play(midi, t, strength) {
    const freq = 440 * Math.pow(2, (midi - 69) / 12)
    const voice = audio.createOscillator(),
      envelope = audio.createGain()
    voice.setPeriodicWave(bell)
    voice.frequency.value = freq
    envelope.gain.setValueAtTime(0, t)
    envelope.gain.linearRampToValueAtTime(strength, t + 0.036)
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + 3.6)
    voice.connect(envelope).connect(master)
    voice.start(t)
    voice.stop(t + 3.72)
  }
  function schedule() {
    while (nextTime < audio.currentTime + 0.65) {
      const chord = phrases[Math.floor(beat / 8) % 4]
      if (beat % 8 === 0) play(chord[0] - 12, nextTime, 0.27)
      play(chord[line[beat % 16]] + (chapter === 2 ? 5 : 0), nextTime, beat % 4 === 0 ? 0.21 : 0.115)
      if (beat % 8 === 5) play(chord[3] + 12, nextTime + 0.27, 0.048)
      nextTime += 0.58
      beat++
    }
  }
  function update() {
    clearInterval(timer)
    const active = enabled && !document.hidden
    master.gain.setTargetAtTime(active ? 0.36 : 0, audio.currentTime, 0.12)
    if (active) {
      nextTime = audio.currentTime + 0.02
      schedule()
      timer = setInterval(schedule, 230)
    }
  }
  button.onclick = async () => {
    if (!audio) {
      audio = new AudioContext()
      master = audio.createGain()
      master.gain.value = 0
      master.connect(audio.destination)
      bell = audio.createPeriodicWave(
        new Float32Array(6),
        new Float32Array([0, 1, 0.39, 0.185, 0.08, 0.028]),
      )
      document.addEventListener('visibilitychange', update)
    }
    await audio.resume()
    enabled = !enabled
    button.setAttribute('aria-pressed', String(enabled))
    button.title = enabled ? '关闭声音' : '开启声音'
    button.setAttribute('aria-label', button.title)
    update()
  }
  // Keep the score opt-in. Short one-shot transients use the same audio
  // clock and gain, and are never re-triggered by a stationary scroll.
  function texture(hz, seconds, gain, Q = 1) {
    if (!enabled || document.hidden) return
    const n = Math.ceil(seconds * audio.sampleRate)
    const b = audio.createBuffer(1, n, audio.sampleRate)
    const data = b.getChannelData(0)
    for (let j = 0; j < n; j++)
      data[j] = (Math.random() * 2 - 1) * Math.min(1, j / 125) * Math.exp((-4 * j) / n)
    const source = audio.createBufferSource(),
      band = audio.createBiquadFilter(),
      volume = audio.createGain()
    source.buffer = b
    band.type = 'bandpass'
    band.frequency.value = hz
    band.Q.value = Q
    volume.gain.value = gain
    source.connect(band).connect(volume).connect(master)
    source.start()
  }
  const cues = [
    [-0.649, () => texture(3250, 0.32, 0.16)],
    [-0.598, () => texture(1930, 0.055, 0.2, 2.4)],
    [-0.49, () => texture(1610, 0.29, 0.23)],
    [0.169, () => texture(1580, 0.19, 0.1)],
    [0.387, () => play(81, audio.currentTime, 0.12)],
    [1.317, () => play(74, audio.currentTime, 0.105)],
    [2.369, () => texture(1750, 0.067, 0.33)],
    [2.682, () => texture(460, 0.36, 0.22)],
    ...[0.29, 0.367, 0.427, 0.49].map((value, i) => [
      3 + value,
      () => {
        texture(2910 + i * 730, 0.17, 0.38, 8)
        play(81 + i * 2, audio.currentTime, 0.034)
      },
    ]),
    [5.34, () => texture(660, 0.31, 0.15)],
    [5.59, () => texture(905, 0.25, 0.115)],
    [7.305, () => texture(4950,.83,.13,1.7)],
    [8.171, () => play(86,audio.currentTime,.092)],
    [8.565, () => texture(3100,.38,.13)],
    [9.26, () => texture(910,.25,.17)],
    [9.488, () => play(64,audio.currentTime,.095)],
    ...[.107,.211,.332].map((t,i)=>[10+t,()=>play([69,73,76][i],audio.currentTime,.104)]),
    [10.633, () => texture(1780,.51,.111)],
    [6.291, () => texture(2940, 0.042, 0.21)],
    [6.33, () => play(83, audio.currentTime, 0.094)],
    ...keys.map((k) => [4 + k.down, () => texture(1210 + 620 * k.amount, 0.074, 0.49)]),
  ]
  document.addEventListener('atelierhour', () => {
    if (!enabled) return
    texture(3310, 0.39, 0.105)
    play(76, audio.currentTime, 0.088)
    play(71, audio.currentTime + 0.24, 0.12)
  })
  let previous
  document.addEventListener('ateliercheck', () => {
    if (enabled) {
      texture(1360, 0.103, 0.36)
      play(81, audio.currentTime, 0.145)
    }
  })
  document.addEventListener('ateliersave', () => {
    if (enabled) {
      texture(2370, 0.08, 0.32)
      play(86, audio.currentTime, 0.12)
    }
  })
  const setChapter = (i) => {
    chapter = i
  }
  setChapter.shutter = () => {
    texture(2230, 0.062, 0.26, 2)
    if (enabled) play(81, audio.currentTime + 0.095, 0.085)
  }
  setChapter.follow = (p) => {
    if (enabled && !document.hidden) {
      if (previous != null && p > previous && p - previous < 0.16)
        for (const [at, fx] of cues) if (previous < at && p >= at) fx()
    }
    previous = p
  }
  return setChapter
}
