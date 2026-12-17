# Blacktide model sources

Both kits are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The original Big Wheel title geometry, gold finish, wings and crown are shared with Neon Royale. The Blacktide ribbon below that title is a separate model.

## Quaternius

[The Pirate Kit](https://quaternius.com/packs/piratekit.html), November 2023. The [source glTF files](https://github.com/ibugithub/Pirate-Rpg/tree/5227b08ad3375d20b43d6e40af2e7d67115400d8/assets/pirateKit/glTF) contain embedded colour atlases.

* Ship_Large supplies the hull, spars, guns and masts. The game adds unfurled sails, rigging, cabin lights and the ivory emblem.
* Environment_House1, Environment_House2, Environment_Cliff1, Environment_PalmTree_1, Environment_PalmTree_2 and Environment_Dock form the settlement.
* Prop_Barrel, Prop_Cannon, Prop_Chest_Gold, Prop_Coins and Prop_Bottle_2 furnish the quarterdeck.
* Enemy_Tentacle supplies the textured arm profile and suckers. The renderer fits it along six animated curves.
* The felt and edge braid in Barbarossa-Hat.obj come from the hat on Characters_Captain_Barbarossa. They were separated, reoriented, reshaped for the ivory skull and assigned new materials. The ribbon adds a plume and jewel. See [Captain credits](Captain-CREDITS.txt) for the skull.

## Kenney

[Pirate Kit](https://kenney.nl/assets/pirate-kit) 2.0, [distribution and licence](https://github.com/jakevanhalder/Pirates/tree/2aba1b671ca08bba4dcdf85875df0692b43968d1/game/assets/models). The tower-complete-large, flag-high-pennant and rocks-a models use the kit's colormap.png. The lighthouse adds a glazed gallery, lantern and metal supports.

## Editing the scene

Edit the source meshes in Anchorage.blend and run `blender -b -t 6 --python-exit-code 1 -P anchorage.py` from the repository root to rebuild the indexed buffers with baked contact shading. Mesh names in the part property match the entries in anchorage.json. The locations in the Blender catalogue keep the pieces apart for editing. The placement, motion and lighting in the game come from src/harbor.js and its shaders.

To recreate the catalogue from the kits, put the named glTF and GLB files together, put Kenney's colormap.png under Textures and append `-- /path/to/models` to the command. This replaces edits to the catalogue. After any scene change, run `node harbor-bake.mjs` to refresh both offline stills.
