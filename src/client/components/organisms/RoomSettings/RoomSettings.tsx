import type { Command } from '../../../../shared/protocol'
import type { Settings } from '../../../../shared/story'
import { useSubmit } from '../../../hooks/useSubmit'
import { Heading } from '../../atoms/Heading/Heading'
import { Select } from '../../atoms/Select/Select'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import stack from '../stack.module.css'

interface Props {
  settings: Settings
  onCommand(command: Command): Promise<void>
}

const SHORT = [30, 45, 60, 90, 120, 180, 240, 300]
const LONG = [60, 120, 180, 240, 300, 420, 600]

const FIELDS = [
  { key: 'voteSeconds', label: 'Votazione', choices: SHORT },
  { key: 'defenseSeconds', label: 'Difesa', choices: SHORT },
  { key: 'accusationSeconds', label: 'Accusa finale', choices: LONG },
] as const

export function RoomSettings({ settings, onCommand }: Props) {
  const { run, error } = useSubmit(onCommand)
  return (
    <section className={stack.stack}>
      <Heading size="small">Durate</Heading>
      <ErrorText>{error}</ErrorText>
      {FIELDS.map(({ key, label, choices }) => (
        <Select
          key={key}
          label={label}
          value={String(settings[key])}
          options={choices.map((seconds) => ({ value: String(seconds), label: durationText(seconds) }))}
          onChange={(value) => void run({ type: 'settings.save', settings: { ...settings, [key]: Number(value) } })}
        />
      ))}
    </section>
  )
}

function durationText(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  if (minutes === 0) return `${rest} secondi`
  const text = minutes === 1 ? '1 minuto' : `${minutes} minuti`
  return rest ? `${text} e ${rest}` : text
}
