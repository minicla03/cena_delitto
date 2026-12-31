import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import stack from '../stack.module.css'
import css from './RoomShare.module.css'

interface Props {
  code: string
  /** Indirizzo d'ingresso dei giocatori. */
  url: string
}

export function RoomShare({ code, url }: Props) {
  const [message, setMessage] = useState('')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copiato.')
    } catch {
      // Gli appunti possono essere negati, o mancare del tutto senza https.
      setMessage(`Copialo a mano: ${url}`)
    }
  }
  // Chi chiude il menu di condivisione non ha commesso un errore.
  const share = () => navigator.share({ title: 'Cena con delitto', url }).catch(() => undefined)

  return (
    <section className={stack.stack}>
      <Heading level={1}>Invita i giocatori</Heading>
      <div className={css.card}>
        <QRCodeSVG value={url} size={220} level="M" marginSize={2} bgColor="#f7efdd" fgColor="#241f1a" title="QR code d’ingresso" />
        <p className={css.code}>{code}</p>
      </div>
      <div className={stack.bar}>
        {'share' in navigator && <Button onClick={() => void share()}>Condividi</Button>}
        <Button look="outline" onClick={() => void copy()}>Copia link</Button>
      </div>
      <p role="status">{message}</p>
    </section>
  )
}
