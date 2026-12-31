import { downloadJson, fileNameOf } from './download'

describe('fileNameOf', () => {
  it.each([
    ['Delitto a Villa Corvina', 'delitto-a-villa-corvina'],
    ['  Perché? È stato lui! ', 'perche-e-stato-lui'],
    ['', 'storia'],
    ['🕯️', 'storia'],
  ])('%s → %s', (title, expected) => {
    expect(fileNameOf(title)).toBe(expected)
  })
})

describe('downloadJson', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fa scaricare il testo con il nome indicato', async () => {
    const blobs: Blob[] = []
    URL.createObjectURL = (blob: Blob) => (blobs.push(blob), 'blob:prova')
    URL.revokeObjectURL = vi.fn()
    const clicked: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(`${this.href} ${this.download}`)
    })
    downloadJson('storia', '{"a":1}')
    expect(clicked).toEqual(['blob:prova storia.json'])
    expect(await blobs[0]!.text()).toBe('{"a":1}')
  })
})
