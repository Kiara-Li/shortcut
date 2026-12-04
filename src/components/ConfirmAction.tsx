import { useId, useRef } from 'react'
import { Button } from './ui/button'

/** The native dialog supplies focus containment, Escape and focus restoration. */
export function ConfirmAction({ label, question, confirmLabel, onConfirm, disabled = false }: {
  label: string
  question: string
  confirmLabel: string
  onConfirm: () => void
  disabled?: boolean
}) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  return <>
    <Button type="button" variant="ghost" className="reset-button" aria-haspopup="dialog" disabled={disabled} onClick={() => dialog.current?.showModal()}>{label}</Button>
    <dialog ref={dialog} aria-labelledby={titleId} className="confirm-dialog">
      <h2 id={titleId}>{question}</h2>
      <form method="dialog">
        <Button autoFocus type="submit" variant="secondary">Cancel</Button>
        <Button type="submit" variant="destructive" onClick={onConfirm}>{confirmLabel}</Button>
      </form>
    </dialog>
  </>
}
