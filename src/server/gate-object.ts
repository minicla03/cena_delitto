import { DurableObject } from 'cloudflare:workers'

export class GateObject extends DurableObject<Env> {}
