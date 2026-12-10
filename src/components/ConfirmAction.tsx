import { useId, useRef } from 'react'
import { Button } from './ui/button'

/** The native dialog supplies focus containment, Escape and focus restoration; a click on the backdrop cancels. */
export function ConfirmAction({ label, question, confirmLabel, onConfirm, disabled = false }: {
  label: string
  question: string
  confirmLabel: string
  onConfirm: () => void
  disabled?: boolean
}) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  return <>
    <Button type="button" variant="ghost" className="reset-button" aria-haspopup="dialog" disabled={disabled} onClick={() => { dialog.current?.showModal(); body.current?.focus() }}>{label}</Button>
    <dialog ref={dialog} aria-labelledby={titleId} className="confirm-dialog"
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close() }}>
      {/* Focus lands on the body, not a button, so opening by mouse shows no focus ring; Tab reaches both. */}
      <div ref={body} className="confirm-dialog-body" tabIndex={-1}>
      <h2 id={titleId}>{question}</h2>
      <form method="dialog">
        <Button type="submit" variant="secondary">Cancel</Button>
        <Button type="submit" onClick={onConfirm}>{confirmLabel}</Button>
      </form>
      </div>
    </dialog>
  </>
}
