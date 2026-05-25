import { useCallback, useEffect, useRef } from 'react'
import { playClick, playDing, playBuzz, playComplete, initAudio } from '../utils/sound'
import { useAppContext } from '../store/AppContext'

export function useAudio() {
  const { state } = useAppContext()
  const enabled = state.settings.soundEnabled
  const typingEnabled = state.settings.typingSoundEnabled
  const initialized = useRef(false)

  useEffect(() => {
    const unlock = () => {
      if (!initialized.current) {
        initAudio()
        initialized.current = true
      }
      document.removeEventListener('click', unlock)
      document.removeEventListener('keydown', unlock)
    }
    document.addEventListener('click', unlock)
    document.addEventListener('keydown', unlock)
    return () => {
      document.removeEventListener('click', unlock)
      document.removeEventListener('keydown', unlock)
    }
  }, [])

  const click = useCallback(() => {
    if (enabled && typingEnabled) playClick()
  }, [enabled, typingEnabled])

  const ding = useCallback(() => {
    if (enabled) playDing()
  }, [enabled])

  const buzz = useCallback(() => {
    if (enabled) playBuzz()
  }, [enabled])

  const complete = useCallback(() => {
    if (enabled) playComplete()
  }, [enabled])

  return { click, ding, buzz, complete }
}
