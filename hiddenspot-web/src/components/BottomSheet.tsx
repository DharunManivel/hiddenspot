import { useEffect, useRef, useState } from 'react'

interface Props {
  open: boolean
  onClose: () => void
  children: React.ReactNode
}

export function BottomSheet({ open, onClose, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (open) {
      setVisible(true)
      requestAnimationFrame(() => ref.current?.focus())
    } else {
      const timer = setTimeout(() => setVisible(false), 300)
      return () => clearTimeout(timer)
    }
  }, [open])

  if (!visible && !open) return null

  return (
    <>
      <div
        className="hs-sheet-backdrop"
        onClick={onClose}
        style={!open ? { animation: 'fadeOut 0.25s ease forwards' } : undefined}
      />
      <div
        className="hs-sheet"
        ref={ref}
        tabIndex={-1}
        style={!open ? { animation: 'sheetSlideDown 0.3s ease forwards' } : undefined}
      >
        <div className="hs-sheet-handle" />
        {children}
      </div>
    </>
  )
}
