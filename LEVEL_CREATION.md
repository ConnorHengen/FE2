# Building a chapter

Use scripts/world.mjs for the supplied geometry generator, or edit a chapter JSON and supply a matching external GLB. Run node scripts/world.mjs to regenerate the stock level set. Geometry and gameplay are independent at runtime. Scene nodes are in metres, y up, world z equals minus route coordinate s. Physics uses positive s. Keep entrances at x and s zero and y zero.

1. Create a named chapter with a model stem, weather and altitude. Use path(type, start, end, width, centreX, startHeight, endHeight) for floor strips. Ramps interpolate height linearly. Make neighboring floors meet. Overlapping paths prefer the first entry for surface effects.
2. Use blocks for solid cuboids in x, y, s, width, height, depth order. Areas, blocks and interactive colliders drive Rapier. The player capsule has radius 0.27 m and standing height 1.64 m. A fall below the level floor kills the player.
3. Add objects with unique IDs and positions. NPCs use role and lines. Shops use stock IDs. Loot uses quantity dictionaries. Climbing uses to coordinates in x, s, y order. Signs use x, y, s, width, height, text, background and yaw. Lights use x, y, s and colour.
4. Add goals, events and an exit. Spawn a fresh game when testing layout changes. Check both views and the minimap. Add waypoints to tests/campaign.test.ts.
5. Use steel, rock, ice, snow, glow or bridge prefixes for shared surface materials. A level is loaded on chapter entry. It can be replaced independently of the event graph.

## FE2 districts

scripts/districts.mjs adds optional branches before the main mesh pass. The extension flag skips the stock corridor builder for custom footprints. Match both sides of each connection in height and width. Keep the central walking line clear of scenery and add collision blocks for solids. Residential roof volumes project shelter inside lodge walls. A tent uses its own smaller footprint.

Navigation samples each walk surface at one metre intervals, removes blocked samples, and inserts directed climbing links. Set route to an array of [x,s] patrol stops, or give a resident a job with title, find (loot ID) and reward (item dictionary). Regenerate the world, run the route and add an explicit round-trip test when adding a branch.
