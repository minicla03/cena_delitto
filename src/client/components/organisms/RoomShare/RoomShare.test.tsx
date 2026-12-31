import { fireEvent, render, screen } from '@testing-library/react'
import { RoomShare } from './RoomShare'

describe('RoomShare senza appunti di sistema', () => {
  it('mostra il link da copiare a mano', async () => {
    vi.stubGlobal('navigator', {})
    render(<RoomShare code="ABC234" url="http://casa/s/ABC234" />)
    fireEvent.click(screen.getByRole('button', { name: 'Copia link' }))
    expect(await screen.findByText('Copialo a mano: http://casa/s/ABC234')).toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})
