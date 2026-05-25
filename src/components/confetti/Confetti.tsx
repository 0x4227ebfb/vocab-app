import { useEffect, useRef } from 'react'

interface Props {
  active: boolean
  intensity?: 'low' | 'medium' | 'high'
  onComplete?: () => void
}

const COLORS = ['#B8956A', '#D4B98A', '#7E9A6C', '#C4786B', '#8FA8C8', '#E8C87A', '#F0B8A0', '#A0C8B0']
const COUNTS = { low: 30, medium: 60, high: 100 }

export default function Confetti({ active, intensity = 'medium', onComplete }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    if (!active || !containerRef.current) return

    const container = containerRef.current
    const count = COUNTS[intensity]

    const fragments: HTMLDivElement[] = []
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div')
      const color = COLORS[Math.floor(Math.random() * COLORS.length)]
      const size = 6 + Math.random() * 8
      const left = Math.random() * 100
      const delay = Math.random() * 1.5
      const duration = 2 + Math.random() * 2.5
      const rotation = Math.random() * 720 - 360

      el.style.cssText = `
        position: absolute;
        top: -10px;
        left: ${left}%;
        width: ${size}px;
        height: ${size}px;
        background: ${color};
        border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
        opacity: 1;
        animation: confettiFall ${duration}s ease-out ${delay}s forwards;
        --rotate: ${rotation}deg;
      `
      container.appendChild(el)
      fragments.push(el)

      el.addEventListener('animationend', () => {
        el.remove()
        if (el === fragments[fragments.length - 1]) {
          timerRef.current = setTimeout(() => onComplete?.(), 200)
        }
      }, { once: true })
    }

    return () => {
      fragments.forEach(el => el.remove())
      clearTimeout(timerRef.current)
    }
  }, [active])

  if (!active) return null

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
      aria-hidden="true"
    />
  )
}
