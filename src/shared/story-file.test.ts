import { EMPTY_STORY, type Story } from './story'
import { parseStoryFile, storyFile } from './story-file'

const story: Story = {
  title: 'Delitto a Villa Corvina',
  intro: 'Prima riga\nseconda riga, con è, “virgolette” e 🕯️',
  characters: [
    { id: 'conte', name: 'Conte', publicInfo: 'p', secrets: 's', goal: 'o', costume: 'c', accusable: true, guilty: true },
  ],
  acts: [{ id: 'a1', title: 'Il brindisi', text: 't' }],
  clues: [{ id: 'c1', title: 'Guanto', text: 't', actId: 'a1', recipients: ['conte'] }],
  solution: 'fine',
}

describe('file della storia', () => {
  it('esportare e importare restituisce la stessa storia', () => {
    expect(parseStoryFile(storyFile(story))).toEqual(story)
  })

  it('contiene solo formato, versione e storia', () => {
    expect(JSON.parse(storyFile(story))).toEqual({ format: 'cena-delitto', version: 1, story })
  })

  it.each([
    ['testo qualunque', 'ciao'],
    ['file vuoto', ''],
    ['file tagliato', storyFile(story).slice(0, -20)],
    ['altro formato', JSON.stringify({ format: 'altro', version: 1, story })],
    ['versione futura', JSON.stringify({ format: 'cena-delitto', version: 2, story })],
    ['storia incompleta', JSON.stringify({ format: 'cena-delitto', version: 1, story: { title: 'x' } })],
    ['null', 'null'],
  ])('rifiuta: %s', (_, text) => {
    expect(parseStoryFile(text)).toBeNull()
  })

  it('accetta una storia vuota e un file salvato con la firma UTF-8', () => {
    expect(parseStoryFile('\uFEFF' + storyFile(EMPTY_STORY))).toEqual(EMPTY_STORY)
  })

  it('rifiuta identificatori doppi', () => {
    const [character] = story.characters
    expect(parseStoryFile(storyFile({ ...story, characters: [character!, character!] }))).toBeNull()
  })

  it('toglie i riferimenti a elementi che non esistono, senza rendere pubblico l’indizio', () => {
    const [clue] = story.clues
    const broken = { ...story, clues: [{ ...clue!, actId: 'boh', recipients: ['boh'] }] }
    expect(parseStoryFile(storyFile(broken))?.clues).toEqual([{ ...clue!, actId: null, recipients: [] }])
  })
})
