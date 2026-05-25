import { useState, useRef, useCallback, useEffect } from 'react'

export function useTimer() {
  const [elapsed, setElapsed] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined)
  const startTimeRef = useRef<number>(0)

  const start = useCallback(() => {
    startTimeRef.current = Date.now() - elapsed * 1000
    intervalRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000))
    }, 1000)
  }, [elapsed])

  const pause = useCallback(() => {
    clearInterval(intervalRef.current)
  }, [])

  const reset = useCallback(() => {
    clearInterval(intervalRef.current)
    setElapsed(0)
    startTimeRef.current = 0
  }, [])

  useEffect(() => {
    return () => clearInterval(intervalRef.current)
  }, [])

  return { elapsed, start, pause, reset }
}
