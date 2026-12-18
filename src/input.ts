import { settings } from './storage'
const keys = new Set<string>()
let buttons: boolean[] = [],
  axes: number[] = []
export function listen(press: (key: string) => void, turn: (x: number, y: number) => void) {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    keys.add(e.code)
    if (!e.repeat) press(e.code)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    keys.clear()
    press('Blur')
  })
  window.addEventListener('wheel', (e) => press(e.deltaY > 0 ? 'KeyR' : 'KeyQ'))
  document.addEventListener('contextmenu', (e) => e.preventDefault())
  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement || e.buttons === 1) turn(e.movementX, e.movementY)
  })
  window.addEventListener('mousedown', (e) => {
    if (e.target === document.querySelector('#game')) {
      if (e.button === 0) press('Click')
      else keys.add('Block')
    }
  })
  window.addEventListener('mouseup', () => keys.delete('Block'))
  return (dt: number) => {
    const pad = settings.gamepad && navigator.getGamepads?.()[0]
    axes = []
    if (pad) {
      axes = pad.axes.map((n) => (Math.abs(n) < 0.17 ? 0 : n))
      turn((axes[2] || 0) * dt * 1150, (axes[3] || 0) * dt * 960)
      const map = [
        'Space',
        'PadBack',
        'KeyE',
        'KeyF',
        'KeyQ',
        'KeyR',
        'Block',
        'Attack',
        'KeyI',
        'KeyP',
        'ShiftLeft',
        'KeyV',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ]
      pad.buttons.forEach((b, i) => {
        if (b.pressed && !buttons[i]) press(map[i])
        buttons[i] = b.pressed
      })
    } else buttons = []
    const down = (...codes: string[]) => codes.some((c) => keys.has(c))
    turn(
      (+down('ArrowRight') - +down('ArrowLeft')) * dt * 920,
      (+down('ArrowDown') - +down('ArrowUp')) * dt * 650,
    )
    return {
      x: +down('KeyD') - +down('KeyA') + (axes[0] || 0),
      z: +down('KeyW') - +down('KeyS') - (axes[1] || 0),
      run: down('ShiftLeft', 'ShiftRight') || !!buttons[10],
      low: down('ControlLeft', 'KeyC') || !!buttons[1],
      jump: down('Space') || !!buttons[0],
      block: down('Block') || !!buttons[6],
    }
  }
}
