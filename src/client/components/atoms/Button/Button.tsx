import type { ButtonHTMLAttributes } from 'react'
import css from './Button.module.css'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `solid` per l'azione principale, `outline` per le altre, `link` per le minori, `danger` per ciò che elimina. */
  look?: 'solid' | 'outline' | 'link' | 'danger' | 'onWax' | 'onWaxOutline'
  small?: boolean
}

export function Button({ look = 'solid', small = false, type = 'button', className = '', ...rest }: Props) {
  return <button type={type} className={`${css.button} ${css[look]} ${small ? css.small : ''} ${className}`} {...rest} />
}
