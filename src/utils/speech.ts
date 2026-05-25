export function speak(text: string, lang: string = 'en-US'): void {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang
  utterance.rate = 0.85
  utterance.pitch = 1
  window.speechSynthesis.speak(utterance)
}

export function isSpeechAvailable(): boolean {
  return 'speechSynthesis' in window
}
