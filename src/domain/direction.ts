import type { DirectionCommand } from '../shared/protocol'
import { settingsSchema } from '../shared/story'
import { endBlackout, startBlackout } from './blackout'
import { fail, ok, type Result } from './result'
import type { Ctx, Room } from './room'

/** I comandi con cui l'admin dà il ritmo alla serata. */
export function direct(room: Room, command: DirectionCommand, ctx: Ctx): Result {
  switch (command.type) {
    case 'cast.distribute':
      return room.phase === 'preparation' ? ok({ ...room, distributed: true }) : fail('wrong_phase')

    case 'game.start':
      if (room.phase !== 'preparation') return fail('wrong_phase')
      return ok({ ...room, phase: 'running', distributed: true, currentActId: room.story.acts[0]?.id ?? null })

    case 'act.goto':
      if (room.phase !== 'running') return fail('wrong_phase')
      if (!room.story.acts.some((act) => act.id === command.id)) return fail('not_found')
      return ok({ ...room, currentActId: command.id })

    case 'clue.unlock':
      if (room.phase !== 'running') return fail('wrong_phase')
      if (!room.story.clues.some((clue) => clue.id === command.id)) return fail('not_found')
      return ok({ ...room, unlocked: { [command.id]: ctx.now, ...room.unlocked } })

    case 'clue.withdraw': {
      if (room.phase !== 'running') return fail('wrong_phase')
      const { [command.id]: _withdrawn, ...unlocked } = room.unlocked
      return ok({ ...room, unlocked })
    }

    case 'blackout.start':
      return startBlackout(room, command.text, ctx)

    case 'blackout.end':
      return ok(endBlackout(room))

    case 'settings.save': {
      const settings = settingsSchema.safeParse(command.settings)
      return settings.success ? ok({ ...room, settings: settings.data }) : fail('invalid')
    }
  }
}
