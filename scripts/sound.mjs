import fs from 'node:fs'
for (let [key, hz, d] of [
  ['hit', 99, 0.24],
  ['bell', 880, 0.64],
  ['item', 560, 0.28],
  ['crack', 39, 1.7],
  ['move', 740, 0.085],
  ['step', 120, 0.18],
  ['wind', 55, 3],
]) {
  let size = Math.floor(d * 22050),
    a = Buffer.alloc(44 + size * 2)
  a.write('RIFF')
  a.writeUInt32LE(a.length - 8, 4)
  a.write('WAVEfmt ', 8)
  a.writeUInt32LE(16, 16)
  a.writeUInt16LE(1, 20)
  a.writeUInt16LE(1, 22)
  a.writeUInt32LE(22050, 24)
  a.writeUInt32LE(44100, 28)
  a.writeUInt16LE(2, 32)
  a.writeUInt16LE(16, 34)
  a.write('data', 36)
  a.writeUInt32LE(size * 2, 40)
  let noise = 0
  for (let i = 0; i < size; i++) {
    let t = i / 22050,
      f = t * hz * 6.283
    noise = noise * 0.92 + (Math.random() - 0.5) * 0.32
    let v =
      key === 'wind'
        ? noise * Math.sin((t / d) * 3.14)
        : Math.exp((-5 * t) / d) *
          (['crack', 'step', 'hit'].includes(key)
            ? noise + 0.35 * Math.sin(f * (1 - (0.24 * t) / d))
            : Math.sin(f) * 0.37 + 0.22 * Math.sin(f * 1.5))
    a.writeInt16LE(Math.max(-32000, Math.min(32000, v * 25200)), 44 + i * 2)
  }
  fs.writeFileSync('public/audio/' + key + '.wav', a)
}
