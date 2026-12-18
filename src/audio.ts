import { settings } from './storage'
let context: AudioContext
const clips = new Map<string, AudioBuffer>()
export async function wake() {
  if (context) return
  context = new AudioContext()
  await Promise.all(
    ['hit', 'bell', 'item', 'crack', 'move', 'step', 'wind'].map(async (id) => {
      clips.set(
        id,
        await context.decodeAudioData(await (await fetch('./audio/' + id + '.wav')).arrayBuffer()),
      )
    }),
  )
}
export function play(key: string, vol = 1) {
  const b = clips.get(key)
  if (!b || !settings.sound) return
  const src = context.createBufferSource(),
    v = context.createGain()
  v.gain.value = (vol * settings.sound) / 160
  src.buffer = b
  src.connect(v).connect(context.destination)
  src.start()
}
