import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import css from './ConfirmDialog.module.css'

interface Props {
  title: string
  confirmLabel: string
  onConfirm(): void
  onCancel(): void
  children?: ReactNode
}

export function ConfirmDialog({ title, confirmLabel, onConfirm, onCancel, children }: Props) {
  const id = useId()
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const before = document.activeElement
    dialog.current?.querySelector('button')?.focus()
    return () => {
      if (before instanceof HTMLElement) before.focus()
    }
  }, [])

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onCancel()
    if (event.key !== 'Tab') return
    const buttons = [...(dialog.current?.querySelectorAll('button') ?? [])]
    const next = buttons.indexOf(document.activeElement as HTMLButtonElement) + (event.shiftKey ? -1 : 1)
    event.preventDefault()
    buttons.at(next % buttons.length)?.focus()
  }

  return (
    <div className={css.backdrop}>
      <div
        ref={dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-body`}
        className={css.dialog}
        onKeyDown={onKeyDown}
      >
        <Heading size="small" id={`${id}-title`}>{title}</Heading>
        <div id={`${id}-body`} className={css.body}>{children}</div>
        <div className={css.actions}>
          <Button look="outline" onClick={onCancel}>Annulla</Button>
          <Button onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  )
}
