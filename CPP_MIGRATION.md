# Native migration

Port src/sim.ts as a fixed 60 Hz rules layer first. Keep the plain versioned state and JSON tables. Compare snapshots on both runtimes with the same input sequences as tests/run.ts. Replace Physics.move with a capsule sweep and slide adapter in Chaos or another native physics library. Keep s positive toward the next area and convert axes at the rendering boundary. Multiply metres by 100 for Unreal. Recheck camera sweeps, step height and fall speed after conversion.

Move the script interpreter into a subsystem with saved per-event cursors. Replace GLTFLoader and the skeleton solver with imported skeletal meshes and two-bone animation nodes. Export the bind pose separately from clips. Map HTML to UMG, Web Audio to native sound cues and IndexedDB to versioned save objects. Port assets and behavior explicitly. A native runtime is not included.
