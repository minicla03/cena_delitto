/** Come `crypto.randomUUID`, che però manca provando l'app sul Wi-Fi di casa senza https. */
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('')
