import { useCallback } from 'react'
import { speak, isSpeechAvailable } from '../utils/speech'
import { useAppContext } from '../store/AppContext'

export function useSpeech() {
  const { state } = useAppContext()
  const available = isSpeechAvailable()

  const pronounce = useCallback((word: string) => {
    if (available && state.settings.soundEnabled) {
      speak(word)
    }
  }, [available, state.settings.soundEnabled])

  return { pronounce, available }
}
