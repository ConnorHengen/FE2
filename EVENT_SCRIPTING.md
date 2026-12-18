# Event scripting

Edit the events array for a chapter in public/data/levels.json. The source generator also has event(), goal() and obj() helpers. Each event needs an id, an at value in metres along the route, and an ordered actions array. Optional max limits the far side, x and r define a lateral interval, after requires a completed objective or interaction, and once set to false allows another run after leaving and returning.

```json
{"id":"crack","at":19,"actions":[["say","Run!"],["sound","crack"],["shake",0.65],["wait",8],["collapse","bridge"]]}
```

The trigger starts once the player enters its extent. Wait persists the instruction index and remaining seconds. Leaving does not cancel a running sequence. Simulation pauses during conversations and menus. Each independent event advances in authored order per tick. Checkpoint saves take place at campaign entry and important interactions.

| Operation | Payload |
|---|---|
| say, sound | Subtitle text or audio stem |
| shake, rocks, wait | Duration in seconds |
| open, close, collapse | Collider and prop ID |
| complete | Objective or state flag ID |
| actor | Actor ID and animation state |
| weather | Clear, Light snow, Blizzard or Night |
| give | Dictionary of item counts |
| camera | Heading in radians |
| checkpoint | None |
| fail | Death text |

The first incomplete goal supplies the marker and prompt. A goal is an array of ID, headline and hint. Object interactions can advance only the current goal. Provide a reachable source of required items before each gate. Use the campaign test to check for soft locks.
