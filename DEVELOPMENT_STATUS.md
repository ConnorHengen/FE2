# FE2 development status

Playable second iteration with ten compact chapters. The faster automated route takes about five minutes of simulated movement. Conversations, shopping, exploring and learning the controls add play time. This is an early campaign with placeholder art. It has not had commercial production, manual balance or accessibility testing.

## In this pass

- New routes through the observation deck, pump station and high tunnel. Enterable alpine outposts, east and west Camp IV, Ice Lab, Rope Depot, weather hut and village.
- Ten more wearable variants, including parkas, expedition bibs, light boots and load-bearing packs. Replacing one piece updates thermal, glare, speed, ice grip or capacity modifiers.
- Optional errands with dialogue choices, map targets and return rewards. Waypoint patrols, a fleeing worker, path search, an engineer who can climb the ladder and the shaman lessons.
- A pressure switch puzzle, crawl space, brittle ice, a rescue approach, running camera changes, landing feedback, buffered jumps and persistent weather transitions.

## Verification

- Twelve simulation and asset tests. The route driver supplies inputs to the fixed-step simulation and interacts with authored objects. Tests also cover equipment, actor navigation, revisiting the surveyor, shelter effects, trades, bridge failure, timer restoration, asset references and the T-pose.
- Chromium tests for the title, opening, inventory, preview, cameras and save/load. A separate accelerated browser playthrough drives the simulation and real chapter menus to the evacuation screen. The view runner uses fixed camera positions in each chapter.
- No physical gamepad test. Rendering relies on WebGL 2 and desktop controls. Saves are isolated from the first edition because the new actor graph and quest data need version 2.

## Known limitations

Stages are short and transition via chapter screens. Routes and climbs are authored. The navigation graph uses grid samples. The elevator ride uses a timed arrival, altitude change and animated doors. There is no general moving-platform simulation. First-person arms use the same skeleton convention and animation state as the body. Hands have no independent finger IK. Clothing uses palette changes plus socket props. Audio is synthesized. The game is still a prototype and has no production cinematics or voice performances.
