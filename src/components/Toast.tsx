import { useEffect, useRef } from 'react'

interface ToastProps {
  message: string
  /** Called when the message closes: after `duration`, or on click. */
  onDone: () => void
  /** How long the message stays on screen, in milliseconds. */
  duration?: number
}

/** Green confirmation pop-up at the bottom of the screen ("Pop-up · Avis publié"). */
export function Toast({ message, onDone, duration = 2000 }: ToastProps) {
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone
  // onDone runs once, whether the timer or a click comes first.
  const doneRef = useRef(false)

  function finish() {
    if (doneRef.current) return
    doneRef.current = true
    onDoneRef.current()
  }

  useEffect(() => {
    const timer = window.setTimeout(finish, duration)
    return () => window.clearTimeout(timer)
  }, [duration])

  return (
    <div role="status" aria-live="polite" className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2">
      <button
        type="button"
        onClick={finish}
        className="flex cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-full bg-[#4F7A45] px-5 py-3.5 leading-[1.4] text-white shadow-[0_8px_24px_rgba(0,0,0,0.22)]"
      >
        <span aria-hidden="true" className="text-[16px] font-bold">
          ✓
        </span>
        <span className="text-[15px] font-semibold">{message}</span>
      </button>
    </div>
  )
}
