# Future Everest

A single-player, first- or third-person mountain adventure for desktop browsers with WebGL 2. Ten short connected stages take you from a broken summit lift to a village evacuation. Altitudes and geography are fictional. This game is not a mountain safety guide.

## Run

Use Node 22.12 or newer. Run `npm ci` and `npm run dev`. Open http://localhost:3000. For a static release use `npm run build` and serve the contents of dist over HTTP. No backend, account or MCP server is needed. Saves live in IndexedDB per site and browser. There is one checkpoint slot and three manual slots.

## Controls

| Action | Keyboard and mouse | Standard controller |
|---|---|---|
| Move and look | WASD and mouse or arrows | Sticks |
| Sprint, crouch, jump | Shift, C, Space | L3, B, A |
| Talk, trade, search, grip | E | X |
| Climb or back off | W or S after gripping | Left stick |
| Attack, guard | Left click or X, right mouse | RT, LT |
| Cycle, use | Q or R, F | LB or RB, Y |
| View | V | R3 |
| Pack, map, gear | I, M, G | Select then navigate tabs |
| Pause or back | P or Esc | Start or B |
| Navigate menus | Arrows and Enter, or click | D-pad and A |

Click the canvas to recapture the pointer. Some browsers reserve the first Escape for releasing it. Hold sprint and press crouch to slide. Pick a quick slot with 1–3 before opening inventory. Select an item to inspect it and use the Slot button to assign it.

## Field notes

Use the minimap's red dot and gold flags. Search the locker before leaving the plaza. Listen to Baba Anand and walk slowly across his beam. The blue segments are heat, the continuous cyan bar is stamina, and red is health. Oxygen holds stamina full. Warm up inside a building, cave or orange shelter. Equip acquired gear in the Gear tab. At the icefall, search the case left of the ladder bridge and equip crampons. Walk with the fragile canister. Keep a flare for rescue.

## Checks and tools

- `npm test` runs the full route through the fixed-step simulation, a GLB rest-pose check, trading, timed events and survival tests.
- `npm run playtest` exercises the opening, gear, inventory, cameras and save/load through Chromium. Start `npx vite --port 5173` separately, or set BASE to the running URL. Set CHROME to the Chromium executable if needed. Screenshots go to captures.
- See ASSET_MANIFEST.md, EVENT_SCRIPTING.md, LEVEL_CREATION.md and CPP_MIGRATION.md for authoring details. DEVELOPMENT_STATUS.md tracks limitations.

## FE2 field guide

The red marker tracks the primary objective. A gold square tracks an accepted local errand. Turn in local errands before leaving their chapter. Sunny’s request carries over into Camp IV. Press Q and R to switch inventory tabs. Look for an optional deck beside the first plaza, a route west of the summit bridge, and a radio hut across the camp from the infirmary.

In the service room, stand south of the cargo crate and press E. Walk it north onto the striped plate. A chime confirms the lock. Use the breaker on the west wall. At Khumbu, cross the buckling ladder promptly. In the village, activate the beacon and let Rescue Six land before boarding.

The pause menu can restart the current chapter from its entry snapshot. FE2 uses separate version 2 saves. A previous edition’s browser saves will not appear here.

With Vite running on port 5173, use `npm run route` for the accelerated browser campaign and `npm run views` for rendered chapter checks. The route test instruments a dev-server response only in the test browser. No debug interface ships in the production build.
