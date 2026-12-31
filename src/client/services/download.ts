/** Un nome di file leggibile ricavato da un titolo. */
export function fileNameOf(title: string): string {
  const name = title
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return name || 'storia'
}

export function downloadJson(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${name}.json`
  link.click()
  // Safari legge il file dopo il clic: liberarlo subito annullerebbe lo scaricamento.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
