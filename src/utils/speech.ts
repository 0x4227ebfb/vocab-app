let preferredVoice: SpeechSynthesisVoice | null = null
let voicesLoaded = false

function loadVoices(): void {
  if (voicesLoaded || !('speechSynthesis' in window)) return
  const voices = window.speechSynthesis.getVoices()
  if (voices.length === 0) return
  voicesLoaded = true

  // Prefer high-quality voices in order: Google > Microsoft > Apple > others
  const enVoices = voices.filter(v => v.lang.startsWith('en'))
  preferredVoice =
    enVoices.find(v => v.name.includes('Google')) ||
    enVoices.find(v => v.name.includes('Microsoft') && v.name.includes('Natural')) ||
    enVoices.find(v => v.name.includes('Samantha')) || // macOS high-quality
    enVoices.find(v => v.name.includes('Alex')) ||     // macOS
    enVoices.find(v => v.lang === 'en-US' && v.name.includes('Microsoft')) ||
    enVoices.find(v => v.lang === 'en-US') ||
    enVoices[0] ||
    null
}

// Try to load voices immediately (they may not be ready yet)
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices()
  window.speechSynthesis.onvoiceschanged = loadVoices
}

export function speak(text: string, lang: string = 'en-US'): void {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()

  // Refresh voices if needed
  if (!preferredVoice) loadVoices()

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang
  utterance.rate = 0.85
  utterance.pitch = 1
  if (preferredVoice && preferredVoice.lang.startsWith('en')) {
    utterance.voice = preferredVoice
  }
  window.speechSynthesis.speak(utterance)
}

export function isSpeechAvailable(): boolean {
  return 'speechSynthesis' in window
}
