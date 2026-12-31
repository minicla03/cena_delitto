import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SecretSheet } from './SecretSheet'

const sheet = {
  id: 'c',
  name: 'Contessa Livia',
  publicInfo: 'Vedova',
  secrets: 'Perché mente?\n\nNel <b>camino</b> c’è 🔥',
  goal: 'Scoprire chi',
  costume: 'Un guanto',
}

describe('SecretSheet', () => {
  it('è coperta all’apertura', () => {
    render(<SecretSheet playerName="Anna" sheet={sheet} />)
    expect(screen.queryByText(/camino/)).not.toBeInTheDocument()
    expect(screen.getByText('Contessa Livia')).toBeInTheDocument()
  })

  it('mostra il testo alla lettera, con i paragrafi', async () => {
    render(<SecretSheet playerName="Anna" sheet={sheet} />)
    await userEvent.click(screen.getByRole('button', { name: 'Rompi il sigillo' }))
    const text = screen.getByText(/camino/)
    expect(text.textContent).toBe(sheet.secrets)
    expect(text.querySelector('b')).toBeNull()
  })

  it('si ricopre col pulsante e quando la pagina va in secondo piano', async () => {
    render(<SecretSheet playerName="Anna" sheet={sheet} />)
    await userEvent.click(screen.getByRole('button', { name: 'Rompi il sigillo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Copri la scheda' }))
    expect(screen.queryByText(/camino/)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Rompi il sigillo' }))
    const hidden = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    fireEvent(document, new Event('visibilitychange'))
    hidden.mockRestore()
    expect(screen.queryByText(/camino/)).not.toBeInTheDocument()
  })

  it('si apre anche toccando la busta', async () => {
    render(<SecretSheet playerName="Anna" sheet={sheet} />)
    await userEvent.click(screen.getByText('Contessa Livia'))
    expect(screen.getByText(/camino/)).toBeInTheDocument()
  })

  it('avvisa ogni volta che il sigillo si rompe, non quando si copre', async () => {
    const onOpen = vi.fn()
    render(<SecretSheet playerName="Anna" sheet={sheet} onOpen={onOpen} />)
    await userEvent.click(screen.getByRole('button', { name: 'Rompi il sigillo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Copri la scheda' }))
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it('non mostra sezioni vuote', async () => {
    render(<SecretSheet playerName="Anna" sheet={{ ...sheet, costume: '' }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Rompi il sigillo' }))
    expect(screen.queryByText('Costume')).not.toBeInTheDocument()
  })

  it('senza personaggio spiega cosa aspettare', () => {
    render(<SecretSheet playerName="Anna" sheet={null} />)
    expect(screen.getByText(/Il regista non ti ha ancora assegnato/)).toBeInTheDocument()
  })
})
