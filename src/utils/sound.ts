let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    }
    if (ctx.state === 'suspended') {
      ctx.resume()
    }
    return ctx
  } catch {
    return null
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delay: number = 0
): void {
  const c = getCtx()
  if (!c) return
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.value = freq
  const startTime = c.currentTime + delay
  gain.gain.setValueAtTime(volume, startTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)
  osc.connect(gain)
  gain.connect(c.destination)
  osc.start(startTime)
  osc.stop(startTime + duration + 0.01)
}

export function playClick(): void {
  playTone(800, 0.03, 'sine', 0.04)
}

export function playDing(): void {
  playTone(523, 0.12, 'sine', 0.25, 0)
  playTone(659, 0.15, 'sine', 0.25, 0.1)
}

export function playBuzz(): void {
  playTone(150, 0.2, 'sawtooth', 0.2, 0)
  playTone(140, 0.2, 'sawtooth', 0.15, 0.05)
}

export function playComplete(): void {
  playTone(262, 0.15, 'sine', 0.25, 0)
  playTone(330, 0.15, 'sine', 0.25, 0.15)
  playTone(392, 0.15, 'sine', 0.25, 0.3)
  playTone(523, 0.3, 'sine', 0.3, 0.45)
}

export function playCelebration(): void {
  playTone(262, 0.12, 'sine', 0.2, 0)
  playTone(330, 0.12, 'sine', 0.2, 0.1)
  playTone(392, 0.12, 'sine', 0.2, 0.2)
  playTone(523, 0.12, 'sine', 0.2, 0.3)
  playTone(659, 0.15, 'sine', 0.25, 0.4)
  playTone(784, 0.25, 'sine', 0.3, 0.5)
}

export function playFanfare(): void {
  playTone(262, 0.15, 'sine', 0.2, 0)
  playTone(330, 0.15, 'sine', 0.2, 0.15)
  playTone(392, 0.15, 'sine', 0.2, 0.3)
  playTone(523, 0.2, 'sine', 0.25, 0.45)
  playTone(659, 0.2, 'sine', 0.25, 0.6)
  playTone(784, 0.15, 'sine', 0.2, 0.75)
  playTone(1047, 0.4, 'sine', 0.35, 0.9)
}

export function initAudio(): void {
  getCtx()
}
