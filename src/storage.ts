import type { State } from './sim'
export const settings = { sound: 65, sensitivity: 100, resolution: 100, invert: false, gamepad: true }
Object.assign(settings, JSON.parse(localStorage.getItem('everestOptions') || '{}'))
const db = new Promise<IDBDatabase>((ok, fail) => {
  const q = indexedDB.open('FutureEverest2', 1)
  q.onupgradeneeded = () => q.result.createObjectStore('slots')
  q.onerror = () => fail(q.error)
  q.onsuccess = () => ok(q.result)
})
export async function slot(n: number, p?: State) {
  const store = (await db).transaction('slots', p ? 'readwrite' : 'readonly').objectStore('slots')
  const request = p ? store.put({ state: p, settings }, n) : store.get(n)
  return new Promise<{ state: State; settings: typeof settings } | undefined>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as any)
    request.onerror = () => reject(request.error)
  })
}
