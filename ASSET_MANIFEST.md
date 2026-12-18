# Asset replacement

The runtime reads public/models, public/icons, public/art, public/data and public/audio. Preserve exact case and refresh the browser after replacement. Rebuild dist for deployment. Do not run the asset generators over edited assets. The generators are optional source art tools and overwrite matching files.

## Skins

All CH and FP files use metres, +Y up, −Z forward, X toward the character's right. The origin is midway between the soles. Approximate height is 1.84 m. Meshes have one rigid influence per vertex. Bind pose has level arms, identity joint rotations and straight legs. Export the T-pose as the skeleton rest pose, not an animation frame. GLTFLoader and SkeletonUtils clone the skeleton. Use the following case-sensitive joints.

    Hips
      Spine
        Chest
          Head
          Pack
          ArmL / ArmR
            ElbowL / ElbowR
              HandL / HandR
                GripL / GripR
      ThighL / ThighR
        KneeL / KneeR
          FootL / FootR

Keep the same joints in FP files even though the torso is invisible. Arm lengths are .31 and .283 m. The solver in src/rig.ts uses actual segment lengths. The local hand tool offset is relative to HandR. Gear uses Head, Chest, Hips and Pack. Preserve material prefixes Coat, Stripe, Pants, Boots and Gloves for recolouring. Joint naming and local axes must match for animation-compatible replacement. Export these loop names exactly.

Idle, Walk, Sprint, Crouch, Slide, Jump, Fall, Climb, Mantle, Balance, Exhausted, Talk, Use, Carry, Flare, Attack, Hit, Block.

The runtime applies arm IK after the clips. Fixtures, held objects and level shells are rigid props with no skeletal pose. ITEM files use an origin at the grip. GEAR previews and icons use local origins. Equipped soft garments use colour swaps on the skin. Hard accessories attach to sockets. Item names and icon IDs come from public/data/items.json. Regenerate icons with node scripts/icons.mjs while Vite runs on port 5173. The title, 2×2 portrait sheet, sky panorama and rock/ice/snow/steel atlas are AI-generated art. Audio files are synthesized PCM WAV effects.

## File inventory

- public/art/atlas.png
- public/art/mountain.png
- public/art/people.png
- public/art/title.png
- public/audio/bell.wav
- public/audio/crack.wav
- public/audio/hit.wav
- public/audio/item.wav
- public/audio/move.wav
- public/audio/step.wav
- public/audio/wind.wav
- public/data/items.json
- public/data/levels.json
- public/icons/anorak.png
- public/icons/axe.png
- public/icons/bar.png
- public/icons/beanie.png
- public/icons/boots.png
- public/icons/cash.png
- public/icons/cell.png
- public/icons/clip.png
- public/icons/coffee.png
- public/icons/down.png
- public/icons/flare.png
- public/icons/fleece.png
- public/icons/gloves.png
- public/icons/goggles.png
- public/icons/hat.png
- public/icons/haul.png
- public/icons/heat.png
- public/icons/hikers.png
- public/icons/laser.png
- public/icons/mask.png
- public/icons/med.png
- public/icons/mitts.png
- public/icons/nitro.png
- public/icons/o2.png
- public/icons/pack.png
- public/icons/pants.png
- public/icons/parka.png
- public/icons/radio.png
- public/icons/rope.png
- public/icons/scarf.png
- public/icons/shades.png
- public/icons/shell.png
- public/icons/shirt.png
- public/icons/spikes.png
- public/icons/thermal.png
- public/icons/torch.png
- public/icons/visor.png
- public/icons/water.png
- public/models/CH_NPC_Employee.glb
- public/models/CH_NPC_Guide.glb
- public/models/CH_NPC_Hippie.glb
- public/models/CH_NPC_HostileSurvivor.glb
- public/models/CH_NPC_Injured.glb
- public/models/CH_NPC_Rescue.glb
- public/models/CH_NPC_Shaman.glb
- public/models/CH_NPC_Tourist.glb
- public/models/CH_NPC_Worker.glb
- public/models/CH_Player_Female.glb
- public/models/CH_Player_Male.glb
- public/models/FP_Arms_Female.glb
- public/models/FP_Arms_Male.glb
- public/models/GEAR_Anorak.glb
- public/models/GEAR_Beanie.glb
- public/models/GEAR_Bibs.glb
- public/models/GEAR_Boots.glb
- public/models/GEAR_Crampons.glb
- public/models/GEAR_Fleece.glb
- public/models/GEAR_Gloves.glb
- public/models/GEAR_Goggles_01.glb
- public/models/GEAR_Hauler.glb
- public/models/GEAR_Jacket_Insulated_01.glb
- public/models/GEAR_Jacket_Shell.glb
- public/models/GEAR_Lamp.glb
- public/models/GEAR_Mask.glb
- public/models/GEAR_Mitts.glb
- public/models/GEAR_Pants.glb
- public/models/GEAR_Parka.glb
- public/models/GEAR_RescuePack.glb
- public/models/GEAR_Runners.glb
- public/models/GEAR_Scarf.glb
- public/models/GEAR_Shades.glb
- public/models/GEAR_Vest.glb
- public/models/GEAR_Visor.glb
- public/models/ITEM_Batteries.glb
- public/models/ITEM_Carabiner.glb
- public/models/ITEM_ClimbingRope.glb
- public/models/ITEM_Coffee.glb
- public/models/ITEM_EnergyBar.glb
- public/models/ITEM_FirstAidKit.glb
- public/models/ITEM_Flare.glb
- public/models/ITEM_Flashlight.glb
- public/models/ITEM_HandWarmers.glb
- public/models/ITEM_IceAxe.glb
- public/models/ITEM_Laser.glb
- public/models/ITEM_Money.glb
- public/models/ITEM_NitroglycerinCanister.glb
- public/models/ITEM_OxygenCanister.glb
- public/models/ITEM_Radio.glb
- public/models/ITEM_WaterBottle.glb
- public/models/LVL_01_SummitPlaza.glb
- public/models/LVL_02_SummitFacilities.glb
- public/models/LVL_03_SouthSummitRidge.glb
- public/models/LVL_04_DeathZone.glb
- public/models/LVL_05_HighAltitudeResort.glb
- public/models/LVL_06_WesternCwm.glb
- public/models/LVL_07_KhumbuIcefall.glb
- public/models/LVL_08_MountainCaverns.glb
- public/models/LVL_09_LowerMountainFacilities.glb
- public/models/LVL_10_MountainVillages.glb
