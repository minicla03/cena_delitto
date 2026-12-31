import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChoiceList } from './ChoiceList'

const options = [
  { value: 'a', label: 'Conte' },
  { value: 'b', label: 'Cuoca', hint: 'Bruno' },
]

describe('ChoiceList', () => {
  it('è un gruppo con nome, e segna la scelta', () => {
    render(<ChoiceList legend="Chi accusi?" options={options} value="b" onChange={vi.fn()} />)
    expect(screen.getByRole('radiogroup', { name: 'Chi accusi?' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Cuoca/ })).toBeChecked()
  })

  it('si sceglie col tocco e con le frecce', async () => {
    const onChange = vi.fn()
    render(<ChoiceList legend="Chi accusi?" options={options} value="a" onChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: /Cuoca/ }))
    expect(onChange).toHaveBeenLastCalledWith('b')
    screen.getByRole('radio', { name: 'Conte' }).focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(onChange).toHaveBeenCalledTimes(2)
  })
})
