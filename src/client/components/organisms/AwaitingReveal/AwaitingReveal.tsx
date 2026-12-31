import { Candlestick } from '../../atoms/Candlestick/Candlestick'
import { Heading } from '../../atoms/Heading/Heading'
import stack from '../stack.module.css'

export function AwaitingReveal() {
  return (
    <div className={`${stack.stack} ${stack.center}`}>
      <Candlestick />
      <Heading level={1} size="large">Le accuse sono raccolte</Heading>
      <p>Posate i telefoni: il regista sta per rivelare la verità.</p>
    </div>
  )
}
