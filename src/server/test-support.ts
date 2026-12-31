import { exports } from 'cloudflare:workers'

export const PASSWORD = 'prova-segreta'

export function call(method: string, path: string, body?: unknown, ip = '10.0.0.1'): Promise<Response> {
  return exports.default.fetch(`https://x/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip },
    ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  })
}

async function created<T>(response: Promise<Response>): Promise<T> {
  const res = await response
  if (!res.ok) throw new Error(`richiesta fallita: ${res.status} ${await res.text()}`)
  return res.json()
}

export const newRoom = () => created<{ code: string; token: string }>(call('POST', '/rooms', { password: PASSWORD }))

export const join = (code: string, name: string) =>
  created<{ token: string; rejoinCode: string }>(call('POST', `/rooms/${code}/players`, { name }))
