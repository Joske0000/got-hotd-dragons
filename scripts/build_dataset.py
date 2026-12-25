#!/usr/bin/env python3
"""Generate master catalog, per-dragon data.json, detailed prompt.md, SIZE_COMPARISON.md, and README.md."""

import json
from pathlib import Path

# Consistent metric scale (1 Three.js unit = 1 meter)
# Anchored to HBO HotD VFX scale (Vhagar = 90m length, 150m wingspan) and proportional GoT/HotD on-screen & lore ratios.
DRAGONS_DATA = [
    {
        "id": "balerion",
        "name": "Balerion",
        "epithet": "The Black Dread",
        "series": ["House of the Dragon (lore/skull)", "Game of Thrones (skull)"],
        "era": "Aegon's Conquest to Viserys I (died 94 AC)",
        "status": "Deceased (old age, ~208 years old)",
        "riders": ["Aegon I Targaryen", "Maegor I Targaryen", "Princess Aerea Targaryen", "Viserys I Targaryen"],
        "faction": "House Targaryen (Pre-Dance)",
        "size_tier": "Colossal (Tier 0 - Apex Legend)",
        "skull_breed": "Dinosaur / Ancient Theropod (Apex)",
        "dimensions": {
            "length_m": 125.0,
            "wingspan_m": 205.0,
            "height_standing_m": 34.0,
            "skull_length_m": 11.5,
            "estimated_weight_tons": 420,
            "scale_note": "Lore & skull-extrapolated peak size (~35–40% larger than Vhagar). Jaws could swallow a mammoth whole; shadow engulfed entire towns."
        },
        "colors": {
            "primary_scales": "Obsidian Pitch Black",
            "primary_hex": "#121316",
            "secondary_accents": "Charred Charcoal & Iron-Gray",
            "secondary_hex": "#2A2D34",
            "wing_membrane": "Smoky Dark Slate Black",
            "wing_hex": "#1A181B",
            "eyes": "Glowing Molten Amber-Red",
            "eye_hex": "#D94E1F",
            "flame": "Black fire shot through with swirling crimson-red",
            "flame_hex": "#FF2A00"
        },
        "anatomy": {
            "build": "Titanic, barrel-chested, overwhelmingly muscular, prehistoric apex predator.",
            "head_and_horns": "Enormous heavy-jawed skull (larger than a carriage), thick jagged obsidian horns sweeping back like a crown, massive fang-like black teeth the size of longswords.",
            "neck_and_tail": "Thick, armored, pillar-like neck; heavy spiked tail capable of shattering stone towers.",
            "wings": "Monstrous bat-like leathery wings with thick scarred leading edges and massive wing-claws; beats create gale-force windstorms.",
            "distinctive_traits": "Black bones and teeth infused with high iron content; ancient battle scars from Valyria and his mysterious trip with Aerea."
        },
        "combat_profile": {
            "speed": 4,
            "agility": 3,
            "armor": 10,
            "firepower": 10,
            "experience": 10,
            "fighting_style": "Overwhelming brute force, apocalyptic black-flame breath capable of melting Harrenhal's stone towers, crushing aerial dives.",
            "vocal_signature": "Earth-shaking subterranean bass roar that rattles armor and stone."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [205.0, 34.0, 125.0],
            "roughness": 0.72,
            "metalness": 0.18,
            "emissive_flame": "#FF2A00"
        }
    },
    {
        "id": "vhagar",
        "name": "Vhagar",
        "epithet": "Queen of All Dragons",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~181 years old)",
        "status": "Active in HotD (Green Faction)",
        "riders": ["Visenya Targaryen", "Baelon Targaryen", "Laena Velaryon", "Aemond Targaryen"],
        "faction": "The Greens",
        "size_tier": "Colossal (Tier 1 - Living Titan)",
        "skull_breed": "Dinosaur / Iguana-Theropod Hybrid",
        "dimensions": {
            "length_m": 90.0,
            "wingspan_m": 150.0,
            "height_standing_m": 25.0,
            "skull_length_m": 8.2,
            "estimated_weight_tons": 240,
            "scale_note": "Official HBO HotD VFX scale anchor: ~90 m length, ~150 m wingspan (roughly 3x bulk of adult war dragons)."
        },
        "colors": {
            "primary_scales": "Weathered Bronze-Olive & Mossy Dark Green",
            "primary_hex": "#3B4A37",
            "secondary_accents": "Muted Copper-Bronze & Ash-Gray",
            "secondary_hex": "#6E5A44",
            "wing_membrane": "Tattered Earthy Brown-Olive",
            "wing_hex": "#4A3F33",
            "eyes": "Pale Aged Yellow-Green",
            "eye_hex": "#A8B058",
            "flame": "Blinding incandescent orange-gold with white-hot core",
            "flame_hex": "#FF7A1A"
        },
        "anatomy": {
            "build": "Hulking, ancient, heavy-bellied juggernaut with sagging, battle-worn skin and massive muscular shoulders.",
            "head_and_horns": "Broad, heavy dinosaur-like skull with a pronounced sagging throat pouch (dewlap), worn/blunted osteoderms, minimal broken horns, scarred snout.",
            "neck_and_tail": "Massive, thick, wrinkled neck with heavy armored plates; long heavy tail scarred from a century of wars.",
            "wings": "Colossal weathered wings with visible holes, tears, and notched trailing edges from age and combat.",
            "distinctive_traits": "Iconic hanging throat gullet/dewlap, torn wing membranes, mossy ancient hide, slow menacing wingbeats."
        },
        "combat_profile": {
            "speed": 4,
            "agility": 3,
            "armor": 10,
            "firepower": 9.5,
            "experience": 10,
            "fighting_style": "Ambush tactics using cloud cover, devastating bone-crushing bite, unstoppable momentum, massive thermal shockwaves.",
            "vocal_signature": "Deep, gravelly, foghorn-like ancient bellow mixed with metallic rasp."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [150.0, 25.0, 90.0],
            "roughness": 0.82,
            "metalness": 0.08,
            "emissive_flame": "#FF7A1A"
        }
    },
    {
        "id": "vermithor",
        "name": "Vermithor",
        "epithet": "The Bronze Fury",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~95 years old)",
        "status": "Active in HotD (Black Faction)",
        "riders": ["King Jaehaerys I Targaryen", "Hugh Hammer"],
        "faction": "The Blacks",
        "size_tier": "Gargantuan (Tier 1 - Ancient Heavyweight)",
        "skull_breed": "Dinosaur / Armored Theropod",
        "dimensions": {
            "length_m": 78.0,
            "wingspan_m": 130.0,
            "height_standing_m": 21.5,
            "skull_length_m": 7.0,
            "estimated_weight_tons": 185,
            "scale_note": "Second-largest living dragon in HotD; nearly rivals Vhagar in raw bulk while being significantly faster and in his prime."
        },
        "colors": {
            "primary_scales": "Burnished Metallic Bronze & Deep Umber",
            "primary_hex": "#7A5230",
            "secondary_accents": "Tarnished Tan-Gold & Charcoal Underbelly",
            "secondary_hex": "#A67C52",
            "wing_membrane": "Leathery Warm Tan-Bronze",
            "wing_hex": "#6E4F37",
            "eyes": "Fierce Molten Amber",
            "eye_hex": "#E89825",
            "flame": "Roaring furnace-gold and searing bronze-orange",
            "flame_hex": "#FF8C1A"
        },
        "anatomy": {
            "build": "Powerfully proportioned, broad-shouldered, prime-condition heavyweight war dragon—less sagging than Vhagar, pure dense muscle.",
            "head_and_horns": "Massive armored dinosaur skull with sweeping heavy brow ridges, jagged jaw-spikes, and prominent chin beard-like osteoderms.",
            "neck_and_tail": "Thick heavily plated neck with a strong dorsal ridge; muscular whip-like tail.",
            "wings": "Immense, intact, leathery tan-bronze wings built for sustained high-power flight.",
            "distinctive_traits": "Internal furnace glow visible in his throat before breathing fire (iconic Dragonmont cavern reveal); metallic bronze sheen."
        },
        "combat_profile": {
            "speed": 6,
            "agility": 5,
            "armor": 9.5,
            "firepower": 9.5,
            "experience": 9,
            "fighting_style": "Relentless frontal assault, devastating sweeping firestorms, lethal grappling power.",
            "vocal_signature": "Thunderous, resonant bronze-bell roar with deep chest rumble."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [130.0, 21.5, 78.0],
            "roughness": 0.58,
            "metalness": 0.32,
            "emissive_flame": "#FF8C1A"
        }
    },
    {
        "id": "silverwing",
        "name": "Silverwing",
        "epithet": "The Silver Queen's Mount",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~93 years old)",
        "status": "Active in HotD (Black Faction)",
        "riders": ["Queen Alysanne Targaryen", "Ulf White"],
        "faction": "The Blacks",
        "size_tier": "Gargantuan (Tier 2 - Ancient Giant)",
        "skull_breed": "Dinosaur / Sleek Armored",
        "dimensions": {
            "length_m": 68.0,
            "wingspan_m": 115.0,
            "height_standing_m": 18.5,
            "skull_length_m": 6.0,
            "estimated_weight_tons": 135,
            "scale_note": "Mate of Vermithor; one of the oldest and largest dragons alive, slightly sleeker and smaller than Vermithor."
        },
        "colors": {
            "primary_scales": "Iridescent Pale Silver-Gray",
            "primary_hex": "#B4BCC4",
            "secondary_accents": "Cool Pewter & Frosted Pearl",
            "secondary_hex": "#D8DFE6",
            "wing_membrane": "Translucent Pale Silver-White",
            "wing_hex": "#9EA7B0",
            "eyes": "Bright Pale Silver-Amber",
            "eye_hex": "#D4C68E",
            "flame": "Brilliant white-gold core with bright orange edges",
            "flame_hex": "#FFB347"
        },
        "anatomy": {
            "build": "Large, graceful yet immensely powerful ancient dragon; cleaner, more aerodynamic silhouette than Vhagar.",
            "head_and_horns": "Regal horned head with smooth silver-plated snout, sweeping symmetrical horns, and expressive intelligent eyes.",
            "neck_and_tail": "Long, elegant, muscular neck; gracefully tapering spiked tail.",
            "wings": "Huge silver-toned wings that catch sunlight like polished steel in flight.",
            "distinctive_traits": "Docile, curious demeanor toward riders; luminous silvery sheen contrasting sharply with Vermithor's bronze."
        },
        "combat_profile": {
            "speed": 7,
            "agility": 6.5,
            "armor": 8.5,
            "firepower": 8.5,
            "experience": 7.5,
            "fighting_style": "High-altitude soaring, coordinated flanking alongside Vermithor, sweeping aerial fire passes.",
            "vocal_signature": "Clear, echoing resonant cry with a melodic metallic undertone."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [115.0, 18.5, 68.0],
            "roughness": 0.42,
            "metalness": 0.45,
            "emissive_flame": "#FFB347"
        }
    },
    {
        "id": "caraxes",
        "name": "Caraxes",
        "epithet": "The Blood Wyrm",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~75+ years old)",
        "status": "Active in HotD (Black Faction)",
        "riders": ["Aemon Targaryen", "Daemon Targaryen"],
        "faction": "The Blacks",
        "size_tier": "Large-Elongated (Tier 2 - Apex Duelist)",
        "skull_breed": "Canine / Serpentine Mutant",
        "dimensions": {
            "length_m": 66.0,
            "wingspan_m": 102.0,
            "height_standing_m": 16.0,
            "skull_length_m": 4.8,
            "estimated_weight_tons": 88,
            "scale_note": "Exceptionally long serpentine neck and tail (~66m total length) with a lean, whip-like torso (~half Vhagar's mass)."
        },
        "colors": {
            "primary_scales": "Deep Blood Crimson & Scarlet",
            "primary_hex": "#8C1919",
            "secondary_accents": "Dark Oxblood & Charred Black-Red",
            "secondary_hex": "#4A0E0E",
            "wing_membrane": "Veined Dark Crimson-Red",
            "wing_hex": "#6B1414",
            "eyes": "Piercing Burning Yellow-Orange",
            "eye_hex": "#F5A623",
            "flame": "Intense scorching crimson-orange fire",
            "flame_hex": "#FF3B00"
        },
        "anatomy": {
            "build": "Unmistakable mutated serpentine physique—hyper-elongated neck, narrow sinuous body, and secondary wing-fins on his hind legs.",
            "head_and_horns": "Feral canine-like angular skull with dramatic swept-back curved horns and sharp predatory jaws.",
            "neck_and_tail": "Extraordinarily long, flexible snake-like neck allowing 180-degree strikes; ultra-long whip tail.",
            "wings": "Large primary bat-like wings PLUS unique smaller stabilizer wing-membranes attached to his hind legs (four-winged silhouette in flight).",
            "distinctive_traits": "Double-winged hind legs, serpentine neck, high-pitched dolphin/whistle-like screeching roar (deviated trachea)."
        },
        "combat_profile": {
            "speed": 9,
            "agility": 9.5,
            "armor": 7.5,
            "firepower": 9,
            "experience": 10,
            "fighting_style": "Hyper-aggressive aerial dogfighter; uses insane maneuverability and long neck to latch onto larger dragons' throats.",
            "vocal_signature": "Iconic eerie high-pitched metallic screech and wheezing whistle—totally unique among all dragons."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [102.0, 16.0, 66.0],
            "roughness": 0.55,
            "metalness": 0.15,
            "emissive_flame": "#FF3B00"
        }
    },
    {
        "id": "dreamfyre",
        "name": "Dreamfyre",
        "epithet": "Mother of Daenerys's Eggs (rumored)",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~97 years old)",
        "status": "Active in HotD (Green Faction, Dragonpit)",
        "riders": ["Rhaena Targaryen", "Queen Helaena Targaryen"],
        "faction": "The Greens",
        "size_tier": "Huge (Tier 2 - Ancient Adult)",
        "skull_breed": "Dinosaur / Classic Valyrian (GoT Ancestral Lineage)",
        "dimensions": {
            "length_m": 62.0,
            "wingspan_m": 105.0,
            "height_standing_m": 17.5,
            "skull_length_m": 5.6,
            "estimated_weight_tons": 115,
            "scale_note": "Older than Vermithor & Silverwing, though slightly more slender due to decades spent inside the Dragonpit."
        },
        "colors": {
            "primary_scales": "Pale Sky Blue & Glacial Slate-Blue",
            "primary_hex": "#6A8EAE",
            "secondary_accents": "Silvery Frost Markings & Pale Underbelly",
            "secondary_hex": "#C2D1DF",
            "wing_membrane": "Silvery Blue-Gray",
            "wing_hex": "#54728C",
            "eyes": "Bright Pale Blue-Silver",
            "eye_hex": "#9CD3F5",
            "flame": "Luminous hot orange-gold with pale blue-white core",
            "flame_hex": "#FF9436"
        },
        "anatomy": {
            "build": "Classic lithe-yet-massive Valyrian dragon build—direct visual ancestor to Drogon, Rhaegal, and Viserion.",
            "head_and_horns": "Angular triangular skull with swept-back silver-crested horns and pronounced cheek spikes.",
            "neck_and_tail": "Well-proportioned muscular neck with neat dorsal spines; long balanced tail.",
            "wings": "Broad, sweeping pale-blue wings with silver-veined membranes.",
            "distinctive_traits": "Slender ancient beauty; rarely leaves the cavernous darkness of the King's Landing Dragonpit."
        },
        "combat_profile": {
            "speed": 7.5,
            "agility": 7,
            "armor": 8,
            "firepower": 8.5,
            "experience": 5,
            "fighting_style": "Fiercely territorial defensive bursts; massive latent power rarely unleashed in war.",
            "vocal_signature": "Sharp, echoing cavernous roar that reverberates through stone vaults."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [105.0, 17.5, 62.0],
            "roughness": 0.50,
            "metalness": 0.25,
            "emissive_flame": "#FF9436"
        }
    },
    {
        "id": "meleys",
        "name": "Meleys",
        "epithet": "The Red Queen",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~60–70 years old)",
        "status": "Killed at Battle of Rook's Rest (HotD S2)",
        "riders": ["Alyssa Targaryen", "Princess Rhaenys Targaryen"],
        "faction": "The Blacks",
        "size_tier": "Large (Tier 2 - Veteran War Dragon)",
        "skull_breed": "Horse / Crowned Regal Hybrid",
        "dimensions": {
            "length_m": 58.0,
            "wingspan_m": 96.0,
            "height_standing_m": 16.5,
            "skull_length_m": 5.2,
            "estimated_weight_tons": 98,
            "scale_note": "Roughly 2/3 Vhagar's length; fastest large dragon in Westeros, capable of matching Vhagar briefly in close combat."
        },
        "colors": {
            "primary_scales": "Rich Scarlet Crimson",
            "primary_hex": "#A82020",
            "secondary_accents": "Bright Copper-Gold & Rose-Pink Underside",
            "secondary_hex": "#C97A4A",
            "wing_membrane": "Translucent Coral-Pink & Deep Red",
            "wing_hex": "#B84B4B",
            "eyes": "Fierce Bright Copper-Gold",
            "eye_hex": "#F0A830",
            "flame": "Furious bright scarlet-orange torrent",
            "flame_hex": "#FF4D12"
        },
        "anatomy": {
            "build": "Athletic, streamlined, deep-chested speedster with powerful wing musculature.",
            "head_and_horns": "Unmistakable dramatic crown of long, spiky, thorn-like horns radiating around the back of her skull like a royal tiara.",
            "neck_and_tail": "Graceful, sinewy, spiky neck; agile balanced tail for tight aerial turns.",
            "wings": "Huge, swept-back aerodynamic wings with glowing coral-pink membranes when backlit by the sun.",
            "distinctive_traits": "Iconic spiked 'queen's crown' of horns; copper claws and belly plates; legendary top airspeed."
        },
        "combat_profile": {
            "speed": 9.5,
            "agility": 9,
            "armor": 8,
            "firepower": 8.5,
            "experience": 9,
            "fighting_style": "High-speed hit-and-run dives, vicious talon rakes, fearless aerial dogfighting even against larger titans.",
            "vocal_signature": "Fierce, resonant regal shriek-roar."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [96.0, 16.5, 58.0],
            "roughness": 0.48,
            "metalness": 0.22,
            "emissive_flame": "#FF4D12"
        }
    },
    {
        "id": "sheepstealer",
        "name": "Sheepstealer",
        "epithet": "The Wild Mud-Dragon",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~80+ years old)",
        "status": "Active in HotD S2 (Wild, in the Vale)",
        "riders": ["Unclaimed in S2 (tracked by Rhaena Targaryen; Nettles in book)"],
        "faction": "Wild / Unaligned",
        "size_tier": "Medium-Large (Tier 3 - Rugged Wild Adult)",
        "skull_breed": "Canine / Feral Scavenger",
        "dimensions": {
            "length_m": 44.0,
            "wingspan_m": 74.0,
            "height_standing_m": 12.5,
            "skull_length_m": 4.0,
            "estimated_weight_tons": 58,
            "scale_note": "HotD S2 production scale ~145 ft (~44 m) long; lean, rugged, wild-grown build."
        },
        "colors": {
            "primary_scales": "Muddy Earth Brown & Drab Clay",
            "primary_hex": "#5C4938",
            "secondary_accents": "Dusty Ochre & Sooty Charcoal",
            "secondary_hex": "#7D6852",
            "wing_membrane": "Dull Weathered Bark-Brown",
            "wing_hex": "#4A3A2C",
            "eyes": "Wild Piercing Amber-Yellow",
            "eye_hex": "#D9A426",
            "flame": "Smoky, hot orange-yellow fire",
            "flame_hex": "#FF7714"
        },
        "anatomy": {
            "build": "Wiry, rugged, untamed feral physique—never pampered in a pit, covered in dirt, soot, and rock scrapes.",
            "head_and_horns": "Sharp, jagged, asymmetrical wild horns; wolfish predatory snout stained with soot and blood from livestock.",
            "neck_and_tail": "Sinewy rough-scaled neck; scarred jagged tail.",
            "wings": "Broad, rugged, dirt-dusted wings suited for mountain thermals in the Vale.",
            "distinctive_traits": "Camouflages naturally against rocky cliffs and mud; untamed, unpredictable body language."
        },
        "combat_profile": {
            "speed": 8,
            "agility": 8,
            "armor": 7,
            "firepower": 7.5,
            "experience": 7.5,
            "fighting_style": "Cunning, territorial ambush hunter; fights dirty to survive.",
            "vocal_signature": "Harsh, feral, raspy snarl-roar."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [74.0, 12.5, 44.0],
            "roughness": 0.88,
            "metalness": 0.05,
            "emissive_flame": "#FF7714"
        }
    },
    {
        "id": "drogon",
        "name": "Drogon",
        "epithet": "The Winged Shadow / Balerion Reborn",
        "series": ["Game of Thrones"],
        "era": "War of the Five Kings to S8 (~7 years old, magically accelerated growth)",
        "status": "Alive (flew east after S8)",
        "riders": ["Daenerys Targaryen"],
        "faction": "House Targaryen (Daenerys)",
        "size_tier": "Medium-Large (Tier 3 - Prime Apex GoT Dragon)",
        "skull_breed": "Classic Valyrian / Dinosaur-Fierce (Pixomondo GoT Blueprint)",
        "dimensions": {
            "length_m": 42.0,
            "wingspan_m": 64.0,
            "height_standing_m": 12.5,
            "skull_length_m": 4.2,
            "estimated_weight_tons": 55,
            "scale_note": "GoT S7-S8 practical VFX size ~40–45m length, ~64m wingspan (production cited '747-class' wingspan ~64–68m). Largest of Daenerys's trio."
        },
        "colors": {
            "primary_scales": "Coal Black & Deep Charcoal",
            "primary_hex": "#1B1B1E",
            "secondary_accents": "Blood-Red Horn & Spine Highlights",
            "secondary_hex": "#8A1C1C",
            "wing_membrane": "Leathery Black-Red with Crimson Veining",
            "wing_hex": "#4D1616",
            "eyes": "Fiery Molten Red-Gold",
            "eye_hex": "#E05A1E",
            "flame": "Explosive kinetic golden-orange firestream (~9m wide beam) capable of blasting masonry",
            "flame_hex": "#FF6A00"
        },
        "anatomy": {
            "build": "Iconic muscular, balanced, ferocious war-dragon silhouette; broad chest, powerful talons, razor-sharp dorsal spikes.",
            "head_and_horns": "Classic fierce triangular GoT skull with swept-back ribbed black horns tipped with crimson-red, sharp cheek-frill spikes.",
            "neck_and_tail": "Muscular ridged neck with prominent red-tinted spinal fins; whip-strong spiked tail.",
            "wings": "Massive dark bat-like wings with rich crimson-red translucent membranes when backlit by fire or sunlight.",
            "distinctive_traits": "Explosive concussive firebreath (melted the Iron Throne & Red Keep towers); black-and-red coloration mirroring Balerion."
        },
        "combat_profile": {
            "speed": 8.5,
            "agility": 8.5,
            "armor": 7.5,
            "firepower": 9.5,
            "experience": 9,
            "fighting_style": "Relentless close-air support, devastating low-altitude strafing runs, ruthless precision strikes.",
            "vocal_signature": "Iconic layered GoT dragon roar (lion, alligator, elephant, tortoise vocal synthesis)."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [64.0, 12.5, 42.0],
            "roughness": 0.62,
            "metalness": 0.16,
            "emissive_flame": "#FF6A00"
        }
    },
    {
        "id": "syrax",
        "name": "Syrax",
        "epithet": "The Golden Queen's Mount",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~32 years old)",
        "status": "Active in HotD (Black Faction)",
        "riders": ["Queen Rhaenyra Targaryen"],
        "faction": "The Blacks",
        "size_tier": "Medium (Tier 3 - Well-Fed Royal Adult)",
        "skull_breed": "Horse / Equine-Sleek",
        "dimensions": {
            "length_m": 38.0,
            "wingspan_m": 62.0,
            "height_standing_m": 11.0,
            "skull_length_m": 3.6,
            "estimated_weight_tons": 48,
            "scale_note": "Heavy-bodied, pampered royal mount; sleek equine head with solid mid-tier bulk."
        },
        "colors": {
            "primary_scales": "Warm Mustard-Gold & Rich Yellow",
            "primary_hex": "#C89D3C",
            "secondary_accents": "Pale Cream-Gold & Soft Ochre",
            "secondary_hex": "#E2C374",
            "wing_membrane": "Warm Translucent Amber-Yellow",
            "wing_hex": "#B88C34",
            "eyes": "Expressive Warm Amber",
            "eye_hex": "#E5A020",
            "flame": "Bright golden-orange fire",
            "flame_hex": "#FF8811"
        },
        "anatomy": {
            "build": "Smooth, rounded, heavily built royal dragon; fewer jagged battle scars than war dragons.",
            "head_and_horns": "Signature smooth horse-like skull with a gentle snout bridge, small swept-back ear-like horns, and prominent jaw ridges.",
            "neck_and_tail": "Graceful, sleek, golden-scaled neck; smooth tapered tail with subtle dorsal crest.",
            "wings": "Clean, broad golden-amber wings; fitted with an ornate royal Valyrian saddle.",
            "distinctive_traits": "Iconic equine skull blueprint; distinctive heart-shaped/shield-like chest scales; deeply bonded to Rhaenyra."
        },
        "combat_profile": {
            "speed": 7.5,
            "agility": 7.5,
            "armor": 6.5,
            "firepower": 7.5,
            "experience": 5,
            "fighting_style": "Protective, loyal, swift aerial intimidation; less seasoned in dragon-on-dragon duels.",
            "vocal_signature": "Deep, expressive, slightly throaty royal roar."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [62.0, 11.0, 38.0],
            "roughness": 0.45,
            "metalness": 0.28,
            "emissive_flame": "#FF8811"
        }
    },
    {
        "id": "rhaegal",
        "name": "Rhaegal",
        "epithet": "The Green Dragon",
        "series": ["Game of Thrones"],
        "era": "War of the Five Kings to S8 (~7 years old)",
        "status": "Killed by Iron Fleet scorpions (GoT S8)",
        "riders": ["Jon Snow (Aegon Targaryen)"],
        "faction": "House Targaryen / North",
        "size_tier": "Medium (Tier 3 - Mature GoT Dragon)",
        "skull_breed": "Classic Valyrian (Pixomondo GoT Blueprint)",
        "dimensions": {
            "length_m": 36.0,
            "wingspan_m": 55.0,
            "height_standing_m": 10.5,
            "skull_length_m": 3.6,
            "estimated_weight_tons": 42,
            "scale_note": "Second-largest of Daenerys's trio (~85% of Drogon's size; growth slightly slowed during Meereen captivity)."
        },
        "colors": {
            "primary_scales": "Jade & Moss Forest Green",
            "primary_hex": "#355E3B",
            "secondary_accents": "Metallic Bronze & Warm Copper Underbelly",
            "secondary_hex": "#8B693B",
            "wing_membrane": "Earthy Yellow-Orange & Olive-Green",
            "wing_hex": "#7D7035",
            "eyes": "Bright Bronze-Gold",
            "eye_hex": "#D49B2A",
            "flame": "Vibrant orange-yellow fire shot with green-gold sparks",
            "flame_hex": "#FF7700"
        },
        "anatomy": {
            "build": "Athletic, leaner than Drogon, classic agile GoT war-dragon frame.",
            "head_and_horns": "Classic triangular GoT head with slightly finer swept-back dark bronze horns and sharp cheek spikes.",
            "neck_and_tail": "Lean muscular green-scaled neck with bronze dorsal spines; agile spiked tail.",
            "wings": "Strong dark-green wings with warm translucent olive-gold membranes.",
            "distinctive_traits": "Emerald/jade coloration with bronze chest plates; ferocious aerial fighter at Winterfell against undead Viserion."
        },
        "combat_profile": {
            "speed": 8.5,
            "agility": 8.5,
            "armor": 6.5,
            "firepower": 8.5,
            "experience": 7.5,
            "fighting_style": "Swift aerial skirmisher, fierce close-quarters grappling in snowstorms.",
            "vocal_signature": "Slightly higher, sharper timbre than Drogon's roar."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [55.0, 10.5, 36.0],
            "roughness": 0.55,
            "metalness": 0.22,
            "emissive_flame": "#FF7700"
        }
    },
    {
        "id": "viserion",
        "name": "Viserion",
        "epithet": "The Cream & Gold / Undead Ice-Flame Wight Dragon",
        "series": ["Game of Thrones"],
        "era": "War of the Five Kings to S8 (~6–7 years old)",
        "status": "Killed by Night King, resurrected as Wight Dragon, destroyed at Winterfell",
        "riders": ["The Night King (as Wight Dragon)"],
        "faction": "House Targaryen -> Army of the Dead",
        "size_tier": "Medium (Tier 3 - Mature GoT Dragon)",
        "skull_breed": "Classic Valyrian (Pixomondo GoT Blueprint)",
        "dimensions": {
            "length_m": 35.0,
            "wingspan_m": 54.0,
            "height_standing_m": 10.2,
            "skull_length_m": 3.5,
            "estimated_weight_tons": 40,
            "scale_note": "Comparable to Rhaegal (~83% of Drogon). Includes both Living (Cream/Gold) and Wight (Frost-Rot/Blue Flame) variants."
        },
        "colors": {
            "primary_scales": "Living: Cream-Ivory & Pale Gold | Wight: Decayed Frost-Gray & Ashen Blue",
            "primary_hex": "#C8B898",
            "secondary_accents": "Living: Burnished Gold | Wight: Glowing Ice-Blue Veins",
            "secondary_hex": "#3898FF",
            "wing_membrane": "Living: Pale Gold-Tan | Wight: Tattered Frozen Translucent Gray",
            "wing_hex": "#A69374",
            "eyes": "Living: Molten Gold | Wight: Blinding Electric Ice-Blue",
            "eye_hex": "#2EB5FF",
            "flame": "Living: Pale gold-orange | Wight: Blinding blue magical ice-fire that shattered the Wall",
            "flame_hex": "#1E90FF"
        },
        "anatomy": {
            "build": "Sleek, agile GoT dragon frame; in Wight form, tattered wings, exposed frozen wounds on neck/jaw, relentless undead stamina.",
            "head_and_horns": "Classic GoT skull with pale gold horns (frosted and cracked in Wight form) and glowing blue ocular sockets when undead.",
            "neck_and_tail": "Graceful neck (showing spear-wound scar and leaking blue flame in S8); sharp spiked tail.",
            "wings": "Sleek cream-gold wings (heavily perforated and shredded in Wight form, yet flying faster than living dragons).",
            "distinctive_traits": "Dual-state visual icon: majestic pale cream/gold in life, terrifying blue-eyed, blue-flame undead terror in death."
        },
        "combat_profile": {
            "speed": 9,
            "agility": 8.5,
            "armor": 6.5,
            "firepower": 9.5,
            "experience": 7,
            "fighting_style": "Relentless, fearless, high-speed dives; blue fire cuts through ancient magic ice and stone walls.",
            "vocal_signature": "Living: resonant roar; Wight: chilling, hollow, screeching undead shriek."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [54.0, 10.2, 35.0],
            "roughness": 0.52,
            "metalness": 0.20,
            "emissive_flame": "#1E90FF"
        }
    },
    {
        "id": "seasmoke",
        "name": "Seasmoke",
        "epithet": "The Pale Silver-Gray",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~28–30 years old)",
        "status": "Active in HotD (Black Faction)",
        "riders": ["Laenor Velaryon", "Addam of Hull"],
        "faction": "The Blacks",
        "size_tier": "Medium (Tier 3 - Agile Young Adult)",
        "skull_breed": "Classic Valyrian / Dinosaur-Agile",
        "dimensions": {
            "length_m": 34.0,
            "wingspan_m": 56.0,
            "height_standing_m": 9.8,
            "skull_length_m": 3.4,
            "estimated_weight_tons": 38,
            "scale_note": "Mid-sized agile combat dragon; comparable in overall size to Drogon S6/S7 and Sunfyre, built for speed."
        },
        "colors": {
            "primary_scales": "Pale Silver-Gray & Sea-Mist",
            "primary_hex": "#9BA3AB",
            "secondary_accents": "Soft Blush-Pink & Pale Pearl Underside",
            "secondary_hex": "#C4B4B4",
            "wing_membrane": "Translucent Dusty Rose-Gray",
            "wing_hex": "#8A838A",
            "eyes": "Bright Pale Amber-Gold",
            "eye_hex": "#D9A84E",
            "flame": "Hot bright orange-yellow flame",
            "flame_hex": "#FF7A1F"
        },
        "anatomy": {
            "build": "Lean, muscular, athletic war-dragon build; shares anatomical lineage cues with Drogon/Dreamfyre.",
            "head_and_horns": "Sharp angular skull with neat rows of pale horns and cheek spines; alert, expressive predator posture.",
            "neck_and_tail": "Flexible athletic neck with sharp dorsal fin-spines; balanced maneuverable tail.",
            "wings": "Sleek silver-gray wings with subtle rosy translucency in sunlight.",
            "distinctive_traits": "Restless, proud, combat-tested at the Stepstones; actively chooses his own rider (Addam of Hull)."
        },
        "combat_profile": {
            "speed": 9,
            "agility": 9,
            "armor": 6.5,
            "firepower": 7.5,
            "experience": 8,
            "fighting_style": "Acrobatic aerial strafing, canyon weaving, rapid flanking maneuvers.",
            "vocal_signature": "Crisp, resonant, agile war-cry."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [56.0, 9.8, 34.0],
            "roughness": 0.50,
            "metalness": 0.25,
            "emissive_flame": "#FF7A1F"
        }
    },
    {
        "id": "sunfyre",
        "name": "Sunfyre",
        "epithet": "The Golden",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~20–25 years old)",
        "status": "Gravely wounded at Rook's Rest (HotD S2)",
        "riders": ["King Aegon II Targaryen"],
        "faction": "The Greens",
        "size_tier": "Medium (Tier 3 - Young Adult Royal)",
        "skull_breed": "Horse / Regal Ornate",
        "dimensions": {
            "length_m": 32.0,
            "wingspan_m": 54.0,
            "height_standing_m": 9.5,
            "skull_length_m": 3.2,
            "estimated_weight_tons": 35,
            "scale_note": "Roughly 1/3 Vhagar's length and ~half Meleys's bulk; compact, gleaming, fiercely resilient."
        },
        "colors": {
            "primary_scales": "Gleaming Metallic 24k Gold",
            "primary_hex": "#D4A438",
            "secondary_accents": "Iridescent Champagne & Rose-Gold",
            "secondary_hex": "#F0CC70",
            "wing_membrane": "Luminous Pale Rose-Pink",
            "wing_hex": "#D98A8A",
            "eyes": "Radiant Golden Amber",
            "eye_hex": "#FFBE2E",
            "flame": "Shimmering golden fire",
            "flame_hex": "#FFA81A"
        },
        "anatomy": {
            "build": "Widely acclaimed as the most magnificent dragon ever seen—sleek, proud, harmoniously proportioned, gleaming like hammered gold in sunlight.",
            "head_and_horns": "Refined regal skull with graceful swept-back golden horns and delicate crest ridges.",
            "neck_and_tail": "Elegant arching golden neck; long graceful tail with bright metallic dorsal ridge.",
            "wings": "Stunning pale pink wing membranes that glow like stained glass against his metallic gold wing-arms.",
            "distinctive_traits": "Shimmers like real bullion gold; deeply affectionate and fiercely loyal to Aegon II; extraordinary will to survive."
        },
        "combat_profile": {
            "speed": 8.5,
            "agility": 8.5,
            "armor": 6.5,
            "firepower": 7.5,
            "experience": 5.5,
            "fighting_style": "Fearless, scrappy, refuses to back down even against much larger dragons.",
            "vocal_signature": "Clear, high-spirited, almost playful chirps when calm; fierce ringing roar in combat."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [54.0, 9.5, 32.0],
            "roughness": 0.30,
            "metalness": 0.65,
            "emissive_flame": "#FFA81A"
        }
    },
    {
        "id": "tessarion",
        "name": "Tessarion",
        "epithet": "The Blue Queen",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~16–18 years old)",
        "status": "Active in HotD S2 Finale (Green Faction, Reach)",
        "riders": ["Prince Daeron Targaryen"],
        "faction": "The Greens",
        "size_tier": "Small-Medium (Tier 4 - Young Agile War Dragon)",
        "skull_breed": "Horse / Sleek Agile",
        "dimensions": {
            "length_m": 26.0,
            "wingspan_m": 44.0,
            "height_standing_m": 7.5,
            "skull_length_m": 2.6,
            "estimated_weight_tons": 22,
            "scale_note": "Young fighting-age dragon (~1/3 the size of Vermithor); trades bulk for blinding speed and agility."
        },
        "colors": {
            "primary_scales": "Vivid Cobalt & Royal Sapphire Blue",
            "primary_hex": "#234E8E",
            "secondary_accents": "Bright Burnished Copper Claws, Crest & Belly",
            "secondary_hex": "#B86B35",
            "wing_membrane": "Deep Midnight-Cobalt Blue",
            "wing_hex": "#1B3B6B",
            "eyes": "Brilliant Copper-Gold",
            "eye_hex": "#E6942E",
            "flame": "Distinctive vivid cobalt-blue flame",
            "flame_hex": "#2E7DFF"
        },
        "anatomy": {
            "build": "Sleek, youthful, hawk-like aerial build—compact torso with wide high-aspect-ratio wings for nimble maneuvering.",
            "head_and_horns": "Refined sleek head with copper-tinted swept horns and delicate crest.",
            "neck_and_tail": "Graceful slender cobalt neck; nimble whip-like tail.",
            "wings": "Deep blue leathery wings with metallic copper leading-edge claws.",
            "distinctive_traits": "Unique cobalt-blue scales paired with copper belly/claws and cobalt-blue dragonfire."
        },
        "combat_profile": {
            "speed": 9.5,
            "agility": 9.5,
            "armor": 5.5,
            "firepower": 7,
            "experience": 6,
            "fighting_style": "High-speed scouting, rapid dive-bombing, agile aerial evasion.",
            "vocal_signature": "Sharp, piercing, youthful clarion shriek."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [44.0, 7.5, 26.0],
            "roughness": 0.42,
            "metalness": 0.35,
            "emissive_flame": "#2E7DFF"
        }
    },
    {
        "id": "vermax",
        "name": "Vermax",
        "epithet": "Jacaerys's Mount",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~15–16 years old)",
        "status": "Active in HotD S2 (Black Faction)",
        "riders": ["Prince Jacaerys Velaryon"],
        "faction": "The Blacks",
        "size_tier": "Small (Tier 4 - Adolescent)",
        "skull_breed": "Dinosaur / Juvenile Stout",
        "dimensions": {
            "length_m": 22.0,
            "wingspan_m": 36.0,
            "height_standing_m": 6.2,
            "skull_length_m": 2.2,
            "estimated_weight_tons": 14,
            "scale_note": "Adolescent dragon—fast and capable of long northern flights (Winterfell), still far smaller than adult war dragons."
        },
        "colors": {
            "primary_scales": "Olive-Forest Green",
            "primary_hex": "#465E3D",
            "secondary_accents": "Pale Orange-Tan & Warm Ochre Plates",
            "secondary_hex": "#B57845",
            "wing_membrane": "Muted Burnt-Orange & Olive",
            "wing_hex": "#8A5B36",
            "eyes": "Bright Amber-Yellow",
            "eye_hex": "#E3A82B",
            "flame": "Bright fiery orange",
            "flame_hex": "#FF7315"
        },
        "anatomy": {
            "build": "Stout, energetic adolescent dragon; thicker neck and chest than Moondancer or Arrax.",
            "head_and_horns": "Short, sturdy juvenile saurian snout with developing ridged horns and pale orange throat plates.",
            "neck_and_tail": "Compact muscular neck; medium spiked tail.",
            "wings": "Strong olive-green wings with warm orange-brown membranes.",
            "distinctive_traits": "Thrives in long-distance flights; dislikes cold/snowy climates; bold, spirited temperament."
        },
        "combat_profile": {
            "speed": 8.5,
            "agility": 8.5,
            "armor": 5,
            "firepower": 6,
            "experience": 4,
            "fighting_style": "Low-altitude swift passes, messenger & escort sorties.",
            "vocal_signature": "Energetic, sharp adolescent roar."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [36.0, 6.2, 22.0],
            "roughness": 0.58,
            "metalness": 0.14,
            "emissive_flame": "#FF7315"
        }
    },
    {
        "id": "arrax",
        "name": "Arrax",
        "epithet": "The Pearlescent Youngster",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~13–14 years old)",
        "status": "Killed by Vhagar over Shipbreaker Bay (HotD S1)",
        "riders": ["Prince Lucerys Velaryon"],
        "faction": "The Blacks",
        "size_tier": "Small (Tier 4 - Adolescent)",
        "skull_breed": "Horse / Delicate Juvenile",
        "dimensions": {
            "length_m": 18.0,
            "wingspan_m": 30.0,
            "height_standing_m": 5.0,
            "skull_length_m": 1.8,
            "estimated_weight_tons": 8.5,
            "scale_note": "Iconic scale reference: ~1/5 the length of Vhagar during the Storm's End storm chase—dwarfed completely by Vhagar's jaws."
        },
        "colors": {
            "primary_scales": "Pearlescent White & Ivory",
            "primary_hex": "#DDDAD2",
            "secondary_accents": "Burnished Gold Chest, Horns & Frills",
            "secondary_hex": "#C8A048",
            "wing_membrane": "Pale Translucent Ivory-Gold",
            "wing_hex": "#CFC4A8",
            "eyes": "Luminous Golden-Yellow",
            "eye_hex": "#F2C037",
            "flame": "Bright golden-yellow defensive flame",
            "flame_hex": "#FF9E1B"
        },
        "anatomy": {
            "build": "Slender, graceful, youthful dragon; delicate bone structure compared to war-hardened veterans.",
            "head_and_horns": "Delicate smooth equine-like juvenile skull with golden crest ridges and bright golden eyes.",
            "neck_and_tail": "Slender pearlescent neck; long thin tail.",
            "wings": "Nimble pearlescent wings built for agile canyon dodging, overwhelmed by heavy storm gales.",
            "distinctive_traits": "Gleaming pearl-white and gold livery; tragic symbol of the size disparity between young dragons and Vhagar."
        },
        "combat_profile": {
            "speed": 9,
            "agility": 9.5,
            "armor": 3.5,
            "firepower": 5,
            "experience": 2,
            "fighting_style": "Evasive darting, tight terrain weaving, defensive flame bursts.",
            "vocal_signature": "High, panicked, youthful shriek-roar."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [30.0, 5.0, 18.0],
            "roughness": 0.40,
            "metalness": 0.25,
            "emissive_flame": "#FF9E1B"
        }
    },
    {
        "id": "moondancer",
        "name": "Moondancer",
        "epithet": "The Slender Swift",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~12–13 years old)",
        "status": "Active in HotD S2 (Black Faction)",
        "riders": ["Lady Baela Targaryen"],
        "faction": "The Blacks",
        "size_tier": "Very Small (Tier 5 - Juvenile Scout)",
        "skull_breed": "Canine / Razor-Sleek",
        "dimensions": {
            "length_m": 14.5,
            "wingspan_m": 24.0,
            "height_standing_m": 4.0,
            "skull_length_m": 1.5,
            "estimated_weight_tons": 4.2,
            "scale_note": "Very lean, barely rideable war-horse-sized torso with long swift wings; fastest juvenile scout in HotD S2."
        },
        "colors": {
            "primary_scales": "Pale Mint-Emerald Green with Dark Stripes",
            "primary_hex": "#6BA375",
            "secondary_accents": "Pearlescent Ivory Horns, Crest & Belly",
            "secondary_hex": "#E3E6DC",
            "wing_membrane": "Pale Translucent Jade-Green",
            "wing_hex": "#85B88E",
            "eyes": "Sharp Bright Green-Gold",
            "eye_hex": "#C8E040",
            "flame": "Bright sharp orange-yellow",
            "flame_hex": "#FF801A"
        },
        "anatomy": {
            "build": "Ultra-lean, lithe, falcon-like juvenile body; distinctive subtle dark striping along her pale green hide.",
            "head_and_horns": "Sharp, crested canine-like head with a striking pale pearlescent mohawk-like dorsal crest.",
            "neck_and_tail": "Thin, whip-like neck and tail built for extreme banking turns.",
            "wings": "Pointed, high-speed falcon-like wings ideal for treetop-level pursuit.",
            "distinctive_traits": "Iconic pale green striped scales + pearl crest; dives like a peregrine falcon (seen chasing Criston Cole's column in S2)."
        },
        "combat_profile": {
            "speed": 9.5,
            "agility": 10,
            "armor": 3,
            "firepower": 4.5,
            "experience": 3.5,
            "fighting_style": "Reconnaissance, treetop dive-attacks, extreme agility.",
            "vocal_signature": "Sharp, piercing, falcon-like screech."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [24.0, 4.0, 14.5],
            "roughness": 0.45,
            "metalness": 0.18,
            "emissive_flame": "#FF801A"
        }
    },
    {
        "id": "tyraxes",
        "name": "Tyraxes",
        "epithet": "Joffrey's Young Dragon",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~6 years old)",
        "status": "Active in HotD S2 (Sent to the Vale)",
        "riders": ["Prince Joffrey Velaryon"],
        "faction": "The Blacks",
        "size_tier": "Tiny / Juvenile Hatchling (Tier 5)",
        "skull_breed": "Dinosaur / Juvenile",
        "dimensions": {
            "length_m": 6.0,
            "wingspan_m": 10.0,
            "height_standing_m": 1.8,
            "skull_length_m": 0.65,
            "estimated_weight_tons": 0.45,
            "scale_note": "Too small for combat in HotD S2; transported in a travel crate/cage to the Eyrie."
        },
        "colors": {
            "primary_scales": "Dark Olive-Charcoal & Muted Forest Green",
            "primary_hex": "#3A453B",
            "secondary_accents": "Muted Plum-Brown & Dark Bronze",
            "secondary_hex": "#5C474B",
            "wing_membrane": "Dusky Slate-Brown",
            "wing_hex": "#453E3C",
            "eyes": "Bright Amber",
            "eye_hex": "#E09B2D",
            "flame": "Short hot orange bursts",
            "flame_hex": "#FF7A1A"
        },
        "anatomy": {
            "build": "Small, compact juvenile dragon roughly the size of a large pony/elk with proportionately large wings.",
            "head_and_horns": "Small nubby horns, large expressive juvenile eyes, short snappy snout.",
            "neck_and_tail": "Thin energetic neck and tail.",
            "wings": "Delicate juvenile wings capable of short flights.",
            "distinctive_traits": "Young, fiercely protective of Joffrey, still years away from war-readiness."
        },
        "combat_profile": {
            "speed": 6.5,
            "agility": 8.5,
            "armor": 2,
            "firepower": 3,
            "experience": 1,
            "fighting_style": "Defensive snapping and short flame jets; non-combatant in S2.",
            "vocal_signature": "High-pitched snarling hiss and sharp chirps."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [10.0, 1.8, 6.0],
            "roughness": 0.60,
            "metalness": 0.10,
            "emissive_flame": "#FF7A1A"
        }
    },
    {
        "id": "stormcloud",
        "name": "Stormcloud",
        "epithet": "Aegon III's Hatchling",
        "series": ["House of the Dragon"],
        "era": "Dance of the Dragons (~3–4 years old)",
        "status": "Active in HotD S2 (Sent to the Vale)",
        "riders": ["Prince Aegon the Younger (Aegon III)"],
        "faction": "The Blacks",
        "size_tier": "Hatchling (Tier 5 - Smallest Shown)",
        "skull_breed": "Dinosaur / Hatchling",
        "dimensions": {
            "length_m": 3.2,
            "wingspan_m": 5.5,
            "height_standing_m": 1.0,
            "skull_length_m": 0.35,
            "estimated_weight_tons": 0.09,
            "scale_note": "Smallest dragon in HotD S2; Lady Jeyne Arryn jokes her hunting hounds are larger and fiercer."
        },
        "colors": {
            "primary_scales": "Stormy Dark Charcoal & Slate Black",
            "primary_hex": "#2B2F36",
            "secondary_accents": "Ash-Gray & Subtle Silver-Blue Highlights",
            "secondary_hex": "#5A626E",
            "wing_membrane": "Smoky Dark Gray",
            "wing_hex": "#3B4048",
            "eyes": "Bright Yellow-Amber",
            "eye_hex": "#E8B535",
            "flame": "Small fierce sparks and short orange-flame puffs",
            "flame_hex": "#FF851B"
        },
        "anatomy": {
            "build": "Tiny, hound-sized hatchling with oversized feet, big eyes, and thin agile wings.",
            "head_and_horns": "Tiny budding horn nubs, expressive puppy-like yet reptilian snout.",
            "neck_and_tail": "Slender, quick-moving hatchling neck and whip-thin tail.",
            "wings": "Small leathery wings suited for hopping and short glides.",
            "distinctive_traits": "Great scale-anchor at the bottom end of the Three.js lineup (~1/40th the length of Balerion!)."
        },
        "combat_profile": {
            "speed": 5.5,
            "agility": 9,
            "armor": 1,
            "firepower": 2,
            "experience": 1,
            "fighting_style": "Purely a hatchling; flees threats and puffs defensive fire.",
            "vocal_signature": "High squeaking chirps and fierce tiny hisses."
        },
        "threejs_hints": {
            "unit_scale": 1.0,
            "bounding_box_m": [5.5, 1.0, 3.2],
            "roughness": 0.62,
            "metalness": 0.12,
            "emissive_flame": "#FF851B"
        }
    }
]


def m_to_ft(meters: float) -> int:
    return round(meters * 3.28084)


def make_prompt_md(d: dict, img_manifest: list[dict], wiki_url: str) -> str:
    dim = d["dimensions"]
    col = d["colors"]
    ana = d["anatomy"]
    cbt = d["combat_profile"]
    tjs = d["threejs_hints"]

    img_section_lines = []
    if img_manifest:
        for item in img_manifest:
            img_section_lines.append(
                f"- ![{d['name']} - {item['file']}](../../reference-images/{d['id']}/{item['file']}) — `reference-images/{d['id']}/{item['file']}` ({item.get('size_kb', '?')} KB, [Izvor]({item['source_url']}))"
            )
    else:
        img_section_lines.append(f"- *(Referentne slike za QA još nisu dodane — vidi [Wiki]({wiki_url}))*")
    img_section = "\n".join(img_section_lines)

    riders_str = ", ".join(d["riders"])
    series_str = ", ".join(d["series"])

    # Build clean English prompts for 3D, Image, and Video generation
    prompt_3d = (
        f"Photorealistic 3D game/VFX creature model of {d['name']} ({d['epithet']}) from {series_str}, "
        f"quadrupedal wyvern anatomy (two hind legs, two massive bat-like forelimb wings with wing-claws—strictly NO separate front arms). "
        f"Scale: {dim['length_m']} meters nose-to-tail, {dim['wingspan_m']} meters wingspan, {dim['height_standing_m']} meters standing height. "
        f"Skull archetype: {d['skull_breed']}. {ana['head_and_horns']} "
        f"Body build: {ana['build']} {ana['neck_and_tail']} "
        f"Wings: {ana['wings']} "
        f"Color & PBR materials: primary scales in {col['primary_scales']} ({col['primary_hex']}), secondary accents in {col['secondary_accents']} ({col['secondary_hex']}), "
        f"translucent leathery wing membranes in {col['wing_membrane']} ({col['wing_hex']}), glowing eyes in {col['eyes']} ({col['eye_hex']}). "
        f"Surface roughness ~{tjs['roughness']}, subtle metallic sheen ~{tjs['metalness']}. "
        f"Distinctive details: {ana['distinctive_traits']} "
        f"Pose: neutral anatomical A-pose / grounded wings-spread turnaround on flat neutral studio lighting, clean topology, 8K displacement micro-scales, PBR textures (albedo, normal, roughness, subsurface scattering on wing membranes), ready for glTF/GLB export to Three.js."
    )

    prompt_image = (
        f"Cinematic concept art & orthographic reference sheet of {d['name']} ({d['epithet']}), Westeros wyvern dragon (2 hind legs, 2 massive wings). "
        f"Include full side profile, 3/4 heroic view, and close-up head portrait. "
        f"Exact visual traits: {ana['head_and_horns']} {ana['build']} {ana['distinctive_traits']} "
        f"Palette: {col['primary_scales']} ({col['primary_hex']}), {col['secondary_accents']} ({col['secondary_hex']}), wing membranes {col['wing_membrane']} ({col['wing_hex']}), eyes {col['eyes']}. "
        f"Include a tiny 1.8m human silhouette next to its hind foot for true scale reference ({dim['length_m']}m long, {dim['wingspan_m']}m wingspan). "
        f"HBO House of the Dragon / Game of Thrones VFX photorealism, dramatic overcast natural lighting, razor-sharp scale detail, 8K."
    )

    prompt_video = (
        f"Photorealistic HBO-grade VFX aerial battle shot featuring {d['name']} ({d['epithet']}), a massive {dim['length_m']}-meter-long wyvern dragon with a {dim['wingspan_m']}-meter wingspan. "
        f"Appearance: {col['primary_scales']} scales, {col['wing_membrane']} wings, {d['skull_breed']} head, {ana['distinctive_traits']} "
        f"Motion & combat behavior: {cbt['fighting_style']} "
        f"Breath weapon: unleashes {col['flame']} ({col['flame_hex']}) illuminating clouds and scales with realistic volumetric smoke and embers. "
        f"Sound/atmosphere cue: {cbt['vocal_signature']} "
        f"Camera: IMAX 35mm anamorphic tracking shot through storm clouds and sea mist, true-to-scale atmospheric haze emphasizing colossal mass, 24fps cinematic motion blur."
    )

    return f"""# {d['name']} — *{d['epithet']}*

> **Serijal:** {series_str} | **Frakcija:** {d['faction']} | **Kategorija veličine:** {d['size_tier']}  
> **Jahači:** {riders_str}  
> **Status:** {d['status']}  
> **Wiki izvor:** {wiki_url}  
> **Three.js build prompt za lokalni model:** [build-prompt.md](./build-prompt.md)

---

## 1. Dimenzije i Three.js skala (`1 unit = 1 m`)

| Parametar | Metrički (Three.js) | Imperijalni |
| :--- | :--- | :--- |
| **Duljina (njuška → rep)** | **{dim['length_m']} m** | ~{m_to_ft(dim['length_m'])} ft |
| **Raspon krila (wingspan)** | **{dim['wingspan_m']} m** | ~{m_to_ft(dim['wingspan_m'])} ft |
| **Visina u stajanju** | **{dim['height_standing_m']} m** | ~{m_to_ft(dim['height_standing_m'])} ft |
| **Duljina lubanje** | **{dim['skull_length_m']} m** | ~{m_to_ft(dim['skull_length_m'])} ft |
| **Procijenjena masa** | **~{dim['estimated_weight_tons']} t** | ~{round(dim['estimated_weight_tons'] * 2204.6):,} lb |
| **Bounding Box (`[W, H, L]`)** | `[{tjs['bounding_box_m'][0]}, {tjs['bounding_box_m'][1]}, {tjs['bounding_box_m'][2]}]` | — |

> **Napomena o skali:** {dim['scale_note']}

---

## 2. Anatomija, boje i PBR materijali

- **Tip lubanje (HotD / GoT klasifikacija):** {d['skull_breed']}
- **Građa tijela:** {ana['build']}
- **Glava i rogovi:** {ana['head_and_horns']}
- **Vrat i rep:** {ana['neck_and_tail']}
- **Krila:** {ana['wings']}
- **Posebne značajke:** {ana['distinctive_traits']}

### Paleta boja (za teksture i Three.js shadere)

| Element | Opis | HEX |
| :--- | :--- | :--- |
| Primarne ljuske | {col['primary_scales']} | `{col['primary_hex']}` |
| Sekundarni akcenti | {col['secondary_accents']} | `{col['secondary_hex']}` |
| Membrana krila | {col['wing_membrane']} | `{col['wing_hex']}` |
| Oči | {col['eyes']} | `{col['eye_hex']}` |
| Vatra (emissive) | {col['flame']} | `{col['flame_hex']}` |

- **Preporučeni PBR parametri:** `roughness: {tjs['roughness']}`, `metalness: {tjs['metalness']}`

---

## 3. Borbeni profil (za buduće video okršaje)

| Brzina | Agilnost | Oklop | Vatrena moć | Iskustvo |
| :---: | :---: | :---: | :---: | :---: |
| **{cbt['speed']}/10** | **{cbt['agility']}/10** | **{cbt['armor']}/10** | **{cbt['firepower']}/10** | **{cbt['experience']}/10** |

- **Stil borbe:** {cbt['fighting_style']}
- **Zvuk / rika:** {cbt['vocal_signature']}

---

## 4. Detaljni AI promptovi (Copy-Paste)

### A) 3D Model / Mesh Generation Prompt (Meshy, Tripo3D, Rodin, Blender)
```text
{prompt_3d}
```

### B) Reference Sheet / Concept Image Prompt (Midjourney, Imagen, Flux)
```text
{prompt_image}
```

### C) Battle / World Video Generation Prompt (Veo, Sora, Runway, Kling)
```text
{prompt_video}
```

---

## 5. Referentne slike

{img_section}
"""


DRAGON_SPECIAL_GEOMETRY = {
    "balerion": [
        "Build an overwhelmingly thick, barrel-chested torso and colossal heavy skull (~11.5m long) with oversized black obsidian fangs visible even when the jaw is closed.",
        "Add a jagged swept-back crown of thick obsidian horns and prominent armored osteoderm plates along the neck and spine.",
        "Fire breath must render a dual-layer effect: dark smoky-black core ribbons wrapped in intense crimson-red flame (`#FF2A00`)."
    ],
    "vhagar": [
        "CRITICAL SIGNATURE: Model Vhagar's iconic heavy, sagging throat pouch / dewlap hanging beneath her jaw and upper neck.",
        "CRITICAL SIGNATURE: Make her wing trailing edges visibly tattered, notched, and scarred (use irregular vertex offsets along the trailing edge of the wing membrane `BufferGeometry` + a few alpha-cutout tear holes on the procedural canvas texture).",
        "Give her blunted, broken, battle-worn horns and heavy mossy-olive weathered plates (`#3B4A37` / `#6E5A44`) with slow, heavy wingbeat frequency (`~0.35 Hz`)."
    ],
    "vermithor": [
        "CRITICAL SIGNATURE: Add an internal furnace-glow light (`PointLight` + emissive throat-slit mesh) inside the neck/gullet that pulses warm bronze-orange (`#FF8C1A`) during `roar` and `attack`.",
        "Build a heavy, broad, prime-condition armored dinosaur skull with prominent chin beard-like osteoderm spikes and metallic burnished bronze scales (`metalness: 0.32`)."
    ],
    "silverwing": [
        "Build a sleek, luminous ancient dragon with polished silver-pewter scales (`#B4BCC4`, `metalness: 0.45`, `roughness: 0.42`) and symmetrical sweeping horns.",
        "Give her clean, intact, wide aerodynamic wings with pale translucent silver-white membranes (`#9EA7B0`)."
    ],
    "caraxes": [
        "CRITICAL SIGNATURE #1: Hyper-elongated serpentine neck (~38% of total body length) and extra-long whip tail, with a leaner sinuous torso than other Tier 2 dragons.",
        "CRITICAL SIGNATURE #2: Add a SECOND pair of smaller wing-membranes attached to his hind legs (four-winged flight silhouette!), articulated with `hindWingLeft` and `hindWingRight` pivots.",
        "Give him a feral canine-like angular skull with dramatic swept-back curved crimson horns (`#8C1919`)."
    ],
    "dreamfyre": [
        "Use the classic lithe Valyrian silhouette (direct visual ancestor of Drogon/Rhaegal/Viserion) scaled up to 62m.",
        "Add silver-crested swept horns and cheek spikes on a pale glacial sky-blue body (`#6A8EAE`) with silvery frost belly plates (`#C2D1DF`)."
    ],
    "meleys": [
        "CRITICAL SIGNATURE: Build her unmistakable spiked 'Red Queen' crown — a dense radial ring of long, thorn-like scarlet & copper horns framing the back of her skull.",
        "Give her sleek, deep-chested aerodynamic proportions and coral-pink translucent wing membranes (`#B84B4B`) with copper claws (`#C97A4A`)."
    ],
    "sheepstealer": [
        "Give him a rugged, asymmetrical, unkempt wild silhouette with muddy earth-brown scales (`#5C4938`, high `roughness: 0.88`) and irregular jagged wild horns.",
        "Add subtle procedural dirt/soot mottling in the canvas scale texture so he looks camouflaged against rocky cliffs."
    ],
    "drogon": [
        "Follow the iconic Pixomondo GoT S8 wyvern blueprint: fierce triangular skull, ribbed black horns tipped with crimson-red, prominent red-tinted dorsal spine fins.",
        "Wing membranes should be dark black-red (`#4D1616`) with rich crimson veining visible under backlight.",
        "Fire breath must be a wide, high-velocity concussive golden-orange jet (`#FF6A00`, ~9m beam width at peak)."
    ],
    "syrax": [
        "CRITICAL SIGNATURE: Use the smooth, elegant Horse/Equine skull archetype — gentler snout bridge, smaller swept ear-like horns, clean royal golden-yellow hide (`#C89D3C`).",
        "Add an optional ornate Valyrian royal saddle mesh on her upper back (`options.withSaddle !== false`)."
    ],
    "rhaegal": [
        "Use the classic GoT Valyrian wyvern blueprint (~85% of Drogon's scale) with forest-jade green scales (`#355E3B`), metallic bronze belly plates (`#8B693B`), and olive-gold translucent wing membranes."
    ],
    "viserion": [
        "CRITICAL SIGNATURE: Support `options.variant` (`'living'` | `'wight'`, default `'wight'`).",
        "In `'living'` mode: cream-ivory & pale gold scales (`#C8B898`), warm gold eyes, orange-gold fire.",
        "In `'wight'` mode: decayed frost-gray scales, shredded/tattered wing trailing edges, glowing electric ice-blue eyes (`#2EB5FF`), glowing neck-wound seam, and blinding blue ice-flame (`#1E90FF`)."
    ],
    "seasmoke": [
        "Build a lean, athletic combat wyvern in pale silver-gray (`#9BA3AB`) with subtle dusty-rose translucent wing membranes (`#8A838A`) and crisp dorsal spines."
    ],
    "sunfyre": [
        "CRITICAL SIGNATURE: High-luster metallic 24k gold scales (`#D4A438`, `metalness: 0.65`, `roughness: 0.30`) paired with luminous pale rose-pink wing membranes (`#D98A8A`).",
        "Give him refined, harmonious royal proportions and gleaming champagne-gold horns (`#F0CC70`)."
    ],
    "tessarion": [
        "CRITICAL SIGNATURE: Vivid cobalt/sapphire blue scales (`#234E8E`) contrasted with metallic burnished copper claws, belly plates, and horn tips (`#B86B35`).",
        "Fire breath MUST be vivid cobalt-blue flame (`#2E7DFF`)."
    ],
    "vermax": [
        "Build a stout, energetic adolescent dragon (22m) in olive-forest green (`#465E3D`) with warm burnt-orange wing membranes (`#8A5B36`) and developing juvenile dorsal ridges."
    ],
    "arrax": [
        "Build a slender, delicate adolescent dragon (18m) in pearlescent ivory-white (`#DDDAD2`) with burnished gold chest plates, horns, and frills (`#C8A048`), scaled to ~1/5 of Vhagar."
    ],
    "moondancer": [
        "CRITICAL SIGNATURE: Ultra-lean, falcon-like juvenile scout (14.5m) with pale mint-green scales (`#6BA375`), subtle darker stripes on the procedural canvas texture, and a striking pearlescent ivory mohawk-like dorsal crest (`#E3E6DC`).",
        "Use fast, nimble wingbeat speed (`~1.25 Hz`) in `fly` pose."
    ],
    "tyraxes": [
        "Build a small, pony-sized juvenile dragon (6m length) in dark olive-charcoal (`#3A453B`) with muted plum-bronze accents (`#5C474B`), proportionally larger juvenile head/eyes, and stubby budding horns."
    ],
    "stormcloud": [
        "Build a tiny, hound-sized hatchling (3.2m length, 1.0m standing height) in dark charcoal-slate (`#2B2F36`) with oversized hatchling feet, big bright amber eyes (`#E8B535`), tiny horn nubs, and rapid fluttering wingbeat (`~2.0 Hz`)."
    ],
}


def make_contract_md() -> str:
    return """# Three.js Dragon Module Contract (Specifikacija za lokalni model)

Svi zmajevi u ovom repozitoriju grade se kao **nezavisni ES moduli** (`dragons/<slug>/model.js`) koji poštuju potpuno isti tehnički ugovor kako bi se bez ikakvih prilagodbi mogli učitati u istu Three.js scenu za usporedbu veličina i buduće video okršaje.

---

## 1. Obavezna datoteka i potpis funkcije

Svaki zmaj mora živjeti u `dragons/<slug>/model.js` i eksportirati:

```js
/**
 * @param {typeof import('three')} THREE - Three.js instanca proslijeđena izvana (NE importirati CDN URL unutra!)
 * @param {Object} [options]
 * @param {boolean} [options.debugBounds=false] - Prikaži wireframe bounding box [wingspan, height, length]
 * @param {boolean} [options.castShadow=true]
 * @param {boolean} [options.receiveShadow=true]
 * @param {string}  [options.initialPose='idle'] - 'idle' | 'fly' | 'roar' | 'attack'
 * @param {string}  [options.variant] - Opcionalno (npr. Viserion: 'living' | 'wight')
 * @returns {{
 *   group: THREE.Group,
 *   update: (dt: number, state?: { pose?: string, fire?: boolean, speed?: number }) => void,
 *   setPose: (pose: 'idle' | 'fly' | 'roar' | 'attack') => void,
 *   setFireBreath: (active: boolean) => void,
 *   getStats: () => { id: string, length_m: number, wingspan_m: number, height_m: number, triangleCount: number },
 *   dispose: () => void
 * }}
 */
export function createDragon(THREE, options = {}) { ... }
```

> **KRITIČNO PRAVILO:** `model.js` **NE SMIJE** imati vanjske mrežne pozive, vanjske `.png/.jpg` teksture ni hardcoded `import * as THREE from 'https://...'`. Sve teksture (ljuske, vene na krilima, ožiljci) generiraju se proceduralno putem `THREE.CanvasTexture` (offscreen `document.createElement('canvas')` s fallbackom ako `document` nije dostupan).

---

## 2. Koordinatni sustav i skala (`1 unit = 1 meter`)

- **Mjerna jedinica:** `1.0 Three.js unit = 1.0 metar` (točno prema `data.json`).
- **Orijentacija:**
  - `+Z` = naprijed (glava i njuška gledaju prema `+Z`)
  - `-Z` = nazad (rep se proteže prema `-Z`)
  - `+Y` = gore (`y = 0` je tlo — kandže stražnjih nogu u `idle` pozi stoje točno na `y = 0`!)
  - `-X` / `+X` = lijevo i desno krilo (`total X span = wingspan_m`)
- **Centar (`0, 0, 0`):** Težište trupa u XZ ravnini, a dno stopala na `y = 0`.
- **Wyvern anatomija (OBAVEZNO za GoT / HotD):**
  - **2 stražnje noge** (digitigradne, snažna bedra + kandže)
  - **2 prednja krila** (rameni zglob → lakat → zapešće s kandžom na krilu → 4 duga prsta s kožnom membranom)
  - **STROGO BEZ zasebnih prednjih ruku/nogu!** (GoT/HotD zmajevi su wyverni, nikad četveronožni zmajevi sa 6 udova).

---

## 3. Standardni 4-fazni workflow (Lokalni model → Kontrola → Sljedeća faza)

Da lokalni model ne bi halucinirao ili skratio kod, svakog zmaja radimo u **4 jasne faze**:

1. **Faza 1 — Kostur, proporcije, trup, noge i rep** (`Torso + Hind Legs + Tail + Scale Debug Box`)
2. **Faza 2 — Vrat, lubanja, čeljust, rogovi i oči** (`Neck + Skull Archetype + Articulated Jaw + Throat Glow`)
3. **Faza 3 — Krila, membrane i proceduralne PBR teksture** (`Wings + Wing Fingers + Membrane BufferGeometry + CanvasTexture Scales`)
4. **Faza 4 — Animacije, poze, vatra i `dispose()`** (`idle`, `fly`, `roar`, `attack` + fire breath particles/cone + cleanup)

Nakon svake faze zalijepi kod u chat na kontrolu — provjerit ću geometriju, proporcije, rotacije zglobova, performanse i kompatibilnost s ugovorom, te ti dati točan korektivni prompt ili zeleno svjetlo za sljedeću fazu.
"""


def make_build_prompt_md(d: dict) -> str:
    dim = d["dimensions"]
    col = d["colors"]
    ana = d["anatomy"]
    cbt = d["combat_profile"]
    tjs = d["threejs_hints"]
    slug = d["id"]

    # Estimate realistic wingbeat frequency inversely proportional to wingspan
    flap_hz = round(max(0.30, min(2.2, 24.0 / max(dim["wingspan_m"], 10.0) * 2.2)), 2)

    specials = DRAGON_SPECIAL_GEOMETRY.get(slug, [
        f"Match the exact anatomical profile: {ana['distinctive_traits']}"
    ])
    specials_bullets = "\n".join(f"- {s}" for s in specials)

    # Approximate proportional breakdown in meters for the local model
    L = dim["length_m"]
    W = dim["wingspan_m"]
    H = dim["height_standing_m"]
    skull_L = dim["skull_length_m"]
    if slug == "caraxes":
        neck_L = round(L * 0.34, 2)
        torso_L = round(L * 0.20, 2)
        tail_L = round(L * 0.39, 2)
    else:
        neck_L = round(L * 0.22, 2)
        torso_L = round(L * 0.26, 2)
        tail_L = round(L * 0.43, 2)
    half_wing = round(W / 2.0, 2)

    return f"""# Build Prompt za lokalni model — {d['name']} (*{d['epithet']}*)

> **Ciljna datoteka:** `dragons/{slug}/model.js`  
> **Zajednički ugovor:** `../../THREEJS_MODULE_CONTRACT.md`  
> **Podaci zmaja:** `./data.json`

Ovaj dokument je napisan tako da ga možeš **direktno kopirati lokalnom modelu** fazu po fazu. Nakon svake faze predaj generirani kod na kontrolu prije prelaska na sljedeću fazu.

---

## Kontekst i fiksne mjere (UVIJEK zalijepi uz svaku fazu)

```text
ROLE: Senior Three.js Procedural 3D Creature Engineer.
TASK: Build a self-contained, production-quality procedural Three.js ES module for the Game of Thrones / House of the Dragon wyvern "{d['name']} ({d['epithet']})" in file `dragons/{slug}/model.js`.

STRICT RULES:
1. Export signature: `export function createDragon(THREE, options = {{}})`
   - NEVER import Three.js from a URL or npm inside this file; use the passed-in `THREE` argument.
   - Return `{{ group, update, setPose, setFireBreath, getStats, dispose }}`.
2. Coordinate system & exact scale (1 unit = 1 meter):
   - Total Length (nose to tail tip along Z): {L} m
   - Total Wingspan (left tip to right tip along X): {W} m (each wing = {half_wing} m)
   - Standing Height (ground y=0 to crown/shoulder): {H} m
   - Skull Length: {skull_L} m
   - Proportional Z breakdown: Skull ~{skull_L}m | Neck ~{neck_L}m | Torso ~{torso_L}m | Tail ~{tail_L}m
   - Facing +Z, tail towards -Z, standing feet resting cleanly on y = 0.
3. WYVERN ANATOMY ONLY:
   - Strictly 2 muscular hind legs + 2 forelimb bat-like wings with wing-claws.
   - NEVER add separate front arms/legs (no 6-limbed dragons!).
4. NO external assets:
   - Generate all scale/membrane bump & color detail procedurally via offscreen CanvasTexture (with safe fallback if `document` is undefined).
   - Keep total triangle count reasonable (target 8,000–25,000 triangles) and smooth shading via computed vertex normals.

EXACT VISUAL & ANATOMICAL SPEC FOR {d['name'].upper()}:
- Skull Archetype: {d['skull_breed']}
- Body Build: {ana['build']}
- Head & Horns: {ana['head_and_horns']}
- Neck & Tail: {ana['neck_and_tail']}
- Wings: {ana['wings']}
- Distinctive Traits: {ana['distinctive_traits']}
- Colors (HEX):
  * Primary Scales: {col['primary_hex']} ({col['primary_scales']})
  * Secondary Accents / Belly / Horns: {col['secondary_hex']} ({col['secondary_accents']})
  * Wing Membrane: {col['wing_hex']} ({col['wing_membrane']})
  * Eyes (emissive): {col['eye_hex']} ({col['eyes']})
  * Fire Breath (emissive): {col['flame_hex']} ({col['flame']})
- PBR Material Targets: roughness = {tjs['roughness']}, metalness = {tjs['metalness']}
- Realistic Wingbeat Frequency in Flight: ~{flap_hz} Hz

DRAGON-SPECIFIC GEOMETRY REQUIREMENTS:
{specials_bullets}
```

---

## FAZA 1 — Kostur, proporcije, trup, stražnje noge i rep

Kopiraj ovo lokalnom modelu za **prvi korak**:

```text
IMPLEMENT PHASE 1 of `dragons/{slug}/model.js` for {d['name']} ({L}m long, {W}m wingspan, {H}m tall).

Build ONLY the clean modular skeleton and Phase 1 geometry inside `createDragon(THREE, options = {{}})`:
1. Root `group = new THREE.Group()` named "{slug}_root", with organized sub-groups:
   - `bodyPivot`, `torsoGroup`, `pelvisGroup`, `leftLegPivot`, `rightLegPivot`, `tailRoot`
   - Empty placeholder pivots ready for later phases: `neckRoot`, `leftWingPivot`, `rightWingPivot`
2. Procedural base materials (temporary clean PBR materials using primary `{col['primary_hex']}` and secondary `{col['secondary_hex']}`, roughness {tjs['roughness']}, metalness {tjs['metalness']}).
3. Sculpted Torso (~{torso_L}m long):
   - Use tapered segmented spline/TubeGeometry or custom Lathe/lofted ribcage + muscular chest keel + armored belly plates along the underside.
   - Add a row of dorsal spine osteoderms/spikes along the back using `InstancedMesh` or merged cones.
4. Two Digitigrade Hind Legs (`leftLegPivot`, `rightLegPivot`):
   - Powerful thigh -> reverse knee -> shin -> ankle -> 3 forward talons + 1 rear dewclaw.
   - Position legs so the bottom of the talons touches `y = 0.0` accurately when standing in `idle` pose.
5. Articulated Multi-Segment Tail (~{tail_L}m long):
   - Build 8–12 chained `THREE.Group` segments (`tailSegments[]`) tapering smoothly from pelvis to whip tip along `-Z`, with dorsal spikes along the top ridge.
6. Debug Scale Box (`options.debugBounds`):
   - When `options.debugBounds === true`, attach a subtle wireframe Box3 helper matching `[{W}, {H}, {L}]` centered on X/Z with bottom at `y = 0` so we can visually verify exact metric proportions.
7. Export stub `update(dt, state)`, `setPose(pose)`, `setFireBreath(active)`, `getStats()`, and working `dispose()`.

Output the complete runnable `dragons/{slug}/model.js` for Phase 1. Do NOT omit code with comments like "// add more here".
```

> **Kontrolna točka 1 (pošalji meni na provjeru):** Provjeravam je li `export` točan, stoje li stopala na `y = 0`, odgovaraju li proporcije (`{L}m`), jesu li segmenti repa ispravno ugniježđeni za animaciju i ima li memory leakova.

---

## FAZA 2 — Vrat, lubanja ({d['skull_breed']}), čeljust, rogovi i oči

Nakon što prođe Faza 1, kopiraj ovo lokalnom modelu:

```text
UPGRADE `dragons/{slug}/model.js` to PHASE 2 (keep all approved Phase 1 torso, legs, tail, and debugBounds intact).

Implement `neckRoot` and the complete head/skull of {d['name']}:
1. Articulated Neck (~{neck_L}m long):
   - Build 5–8 chained `THREE.Group` segments (`neckSegments[]`) curving naturally forward (+Z) and slightly upward (+Y), with armored dorsal ridge plates and ventral throat scales.
2. Skull (`headGroup` attached to the last neck segment, total skull length ~{skull_L}m):
   - Match the exact skull archetype: {d['skull_breed']}.
   - Upper cranium, brow ridges, nostrils, sculpted snout, and sharp upper teeth.
   - Separate articulated lower jaw (`jawPivot`) with lower teeth and tongue so `jawPivot.rotation.x` opens the mouth cleanly up to 50 degrees without clipping.
   - Horns & crests: {ana['head_and_horns']}
   - Apply all {d['name']}-specific head/neck traits:
{specials_bullets}
3. Eyes & Throat Fire Glow:
   - Two glowing eyes (`emissive: {col['eye_hex']}`) with slit pupils.
   - An inner throat `PointLight` + subtle emissive throat core (`{col['flame_hex']}`, intensity 0 by default) that illuminates the inside of the jaws when roaring or breathing fire.

Output the full updated `dragons/{slug}/model.js` (no placeholders).
```

> **Kontrolna točka 2 (pošalji meni na provjeru):** Provjeravam siluetu glave, zglob čeljusti (`jawPivot`), specifične rogove/detalje za {d['name']} i poziciju vrata u odnosu na trup.

---

## FAZA 3 — Krila ({W} m raspon), kožne membrane i proceduralne PBR teksture

Nakon što prođe Faza 2, kopiraj ovo lokalnom modelu:

```text
UPGRADE `dragons/{slug}/model.js` to PHASE 3 (keep all approved Phase 1 & Phase 2 code intact).

Implement the wings and procedural PBR scale/membrane textures for {d['name']}:
1. Procedural CanvasTexture Generator (`createScaleTextures(THREE)`):
   - Generate a reusable 512x512 procedural reptilian scale albedo + bump/roughness `CanvasTexture` in `{col['primary_hex']}` / `{col['secondary_hex']}` (with subtle scale tiling and weathering).
   - Generate a 512x512 leathery veined wing-membrane `CanvasTexture` in `{col['wing_hex']}` (using `DoubleSide`, slight translucency/emissive rim feel, roughness ~0.75).
   - Safely fall back to solid `MeshStandardMaterial` if `typeof document === 'undefined'`.
2. Articulated Wyvern Wings (`leftWingPivot`, `rightWingPivot`):
   - Total wingspan when spread horizontally = EXACTLY {W} m ({half_wing} m per wing from centerline to wingtip).
   - Structure per wing: muscular shoulder -> humerus -> elbow -> forearm -> wrist with curved wing-claw -> 4 elongated wing-finger bones fanning outward and backward.
   - Connect the finger bones and body flank with a custom curved `THREE.BufferGeometry` leathery membrane (with properly computed vertex normals and UVs) that attaches cleanly to the torso flank.
   - Apply all {d['name']}-specific wing details:
{specials_bullets}
3. Wing Fold Support:
   - Store references to `shoulder`, `elbow`, `wrist` pivots on both wings so Phase 4 can fold wings neatly in `idle` pose and spread them to full {W}m in `fly` pose.

Output the full updated `dragons/{slug}/model.js`.
```

> **Kontrolna točka 3 (pošalji meni na provjeru):** Provjeravam točan raspon krila (`{W} m`), orijentaciju normala na custom `BufferGeometry` membranama, spajanje krila na trup i `CanvasTexture` dispose logiku.

---

## FAZA 4 — Animacije (`idle`, `fly`, `roar`, `attack`), vatra i finalno čišćenje

Nakon što prođe Faza 3, kopiraj ovo lokalnom modelu:

```text
FINALIZE `dragons/{slug}/model.js` with PHASE 4 (keep all approved Phase 1–3 geometry and materials intact).

Implement full procedural animation, fire breath, stats, and GPU cleanup:
1. `setPose(pose)` supporting `'idle' | 'fly' | 'roar' | 'attack'` with smooth interpolation (lerp) in `update(dt, state)`:
   - `'idle'`: Grounded (`y = 0`), wings partially folded, slow rhythmic chest breathing, gentle S-wave sway along `neckSegments` and `tailSegments`.
   - `'fly'`: Body pitched slightly forward, hind legs tucked backward, full {W}m wingspan flapping realistically at ~{flap_hz} Hz with secondary wrist/finger lag (outer wingtips trail slightly behind the shoulder stroke!), sinusoidal vertical bobbing.
   - `'roar'`: Neck arches high, wings flare wide for intimidation, `jawPivot` opens wide, throat glow ramps up, subtle head tremor.
   - `'attack'`: Aggressive forward lunge pose, `jawPivot` open, active fire breath emitter.
2. `setFireBreath(active)` & Volumetric-Style Fire Emitter:
   - Attach a procedural fire-breath system inside the mouth (`headGroup`) aimed along `+Z`: layered animated cone/ribbon meshes + lightweight pooled ember particles (`InstancedMesh` or `Points`) in `{col['flame_hex']}` that expand, flicker, and fade forward when active.
   - Ramp throat `PointLight` intensity smoothly up/down.
3. `getStats()`:
   - Traverse `group` to compute actual triangle count and return `{{ id: '{slug}', name: '{d['name']}', length_m: {L}, wingspan_m: {W}, height_m: {H}, triangleCount }}`.
4. `dispose()`:
   - Traverse `group` and dispose ALL geometries, materials, and procedural `CanvasTexture` instances cleanly.

Output the complete, final, self-contained `dragons/{slug}/model.js`.
```

---

## Brza QA checklista (za mene kad mi pošalješ kod na kontrolu)

- [ ] `export function createDragon(THREE, options = {{}})` bez hardcoded CDN importa
- [ ] Točna skala: duljina `{L} m`, raspon krila `{W} m`, visina `{H} m`, stopala na `y = 0`, gleda prema `+Z`
- [ ] Stroga wyvern anatomija (2 stražnje noge + 2 krila, bez prednjih ruku)
- [ ] Svi specifični detalji za **{d['name']}** prisutni ({d['skull_breed']}, boje `{col['primary_hex']}` / `{col['wing_hex']}` / `{col['flame_hex']}`)
- [ ] Glatke `idle` / `fly` / `roar` / `attack` animacije bez pucanja zglobova
- [ ] `dispose()` uredno oslobađa sve geometrije, materijale i `CanvasTexture`
"""


def make_size_comparison_md(dragons: list[dict]) -> str:
    sorted_d = sorted(dragons, key=lambda x: x["dimensions"]["length_m"], reverse=True)
    max_len = sorted_d[0]["dimensions"]["length_m"]

    rows = []
    bars = []
    for i, d in enumerate(sorted_d, start=1):
        dim = d["dimensions"]
        cbt = d["combat_profile"]
        rows.append(
            f"| {i} | **[{d['name']}](./dragons/{d['id']}/prompt.md)** | *{d['epithet']}* | {dim['length_m']} m | {dim['wingspan_m']} m | {dim['height_standing_m']} m | ~{dim['estimated_weight_tons']} t | {d['skull_breed'].split('/')[0].strip()} | {cbt['firepower']}/10 |"
        )
        bar_len = max(1, round((dim["length_m"] / max_len) * 40))
        bar = "█" * bar_len
        bars.append(f"{d['name']:13s} | {bar:<40s} | {dim['length_m']:5.1f} m (wingspan {dim['wingspan_m']:5.1f} m)")

    table_str = "\n".join(rows)
    bars_str = "\n".join(bars)

    return f"""# Usporedba veličina zmajeva (GoT + HotD)

Svi podaci su usklađeni na jedinstvenu metričku skalu (**`1 Three.js unit = 1 meter`**), sidrenu prema službenoj HBO HotD VFX skali za **Vhagar (`90 m` duljine, `150 m` raspon krila)** i relativnim proporcijama viđenim u serijama *Game of Thrones* i *House of the Dragon*.

> Za kontekst u 3D sceni: prosječan čovjek visok je **`1.8 m`**, Boeing 747 dug je **`70.6 m`** (raspon krila **`68.4 m`**), a nogometni teren dug je **`105 m`**.

## Vizualna usporedba duljine (njuška → rep)

```text
{bars_str}
Human (1.8m)  | ▏                                        |   1.8 m
```

## Kompletna tablica dimenzija

| # | Zmaj | Nadimak | Duljina | Raspon krila | Visina | Masa (est.) | Tip lubanje | Vatra |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :--- | :---: |
{table_str}

## Tierovi veličine za 3D svijet i video okršaje

1. **Tier 0 — Apex Legenda (120+ m):** Balerion
2. **Tier 1 — Živi Titani (75–95 m):** Vhagar, Vermithor
3. **Tier 2 — Drevni i Veteranski Ratni Zmajevi (55–70 m):** Silverwing, Caraxes, Dreamfyre, Meleys
4. **Tier 3 — Odrasli Borbeni Zmajevi (30–45 m):** Sheepstealer, Drogon, Syrax, Rhaegal, Viserion, Seasmoke, Sunfyre
5. **Tier 4 — Mladi / Adolescentni Zmajevi (18–28 m):** Tessarion, Vermax, Arrax
6. **Tier 5 — Izviđači i Mladunci (3–15 m):** Moondancer, Tyraxes, Stormcloud
"""


def make_readme_md(dragons: list[dict]) -> str:
    sorted_d = sorted(dragons, key=lambda x: x["dimensions"]["length_m"], reverse=True)
    links = "\n".join(
        f"- **[{d['name']}](./dragons/{d['id']}/prompt.md)** (`{d['dimensions']['length_m']} m` / wingspan `{d['dimensions']['wingspan_m']} m`) — {d['epithet']} ([build-prompt.md](./dragons/{d['id']}/build-prompt.md) | [data.json](./dragons/{d['id']}/data.json))"
        for d in sorted_d
    )
    return f"""# GoT & HotD Dragons — Modular Dataset, Prompts & Scale Reference

Modularni repozitorij sa strukturiranim podacima, realnim veličinama, referentnim slikama i detaljnim AI promptovima za **20 glavnih zmajeva** iz serija *Game of Thrones* i *House of the Dragon*.

Dizajniran tako da svaki zmaj ima vlastiti izolirani modul spreman za:
- **Izgradnju u Three.js pomoću lokalnog modela** (zajednički ugovor [THREEJS_MODULE_CONTRACT.md](./THREEJS_MODULE_CONTRACT.md) + 4-fazni `build-prompt.md` za svakog zmaja),
- **Three.js 3D scenu usporedbe veličina** (`1 unit = 1 meter`, svaki modul ima `bounding_box_m`, HEX paletu i PBR parametre),
- **Generiranje 3D modela** (Meshy / Tripo3D / Rodin / Blender → `.glb`),
- **Generiranje konceptualnih slika i video okršaja** (Veo / Sora / Runway / Kling).

## Struktura repozitorija

```text
got-hotd-dragons/
├── README.md                    # Pregled projekta i upute
├── SIZE_COMPARISON.md           # Usporedna tablica i vizualna skala svih 20 zmajeva
├── THREEJS_MODULE_CONTRACT.md   # Tehnički ugovor za sve Three.js module (model.js)
├── data/
│   └── dragons.json             # Glavni katalog svih zmajeva (spreman za import u Three.js)
├── reference-images/            # Izdvojene referentne slike (isključivo za vizualnu QA usporedbu)
│   └── <slug>/
│       ├── 01_main.jpg ...
│       └── manifest.json
├── scripts/
│   ├── fetch_images.py          # Skripta za preuzimanje referentnih slika
│   └── build_dataset.py         # Generator svih modula, JSON-a i .md promptova
└── dragons/                     # Čisti radni folderi za lokalnog agenta (bez binarnih slika)
    └── <slug>/
        ├── data.json            # Strukturirani podaci + Three.js scale/PBR metadata
        ├── build-prompt.md      # 4-fazni Three.js build prompt za lokalni model
        ├── prompt.md            # Detaljni 3D, Image i Video promptovi + anatomija
        └── model.js             # (kreira lokalni agent)
```

## Brzi pregled veličina

Pogledaj kompletnu usporedbu u [SIZE_COMPARISON.md](./SIZE_COMPARISON.md).

## Moduli zmajeva (od najvećeg do najmanjeg)

{links}

## Sljedeći korak (Three.js)

Kad budeš spreman za Three.js fazu, svaki `dragons/<slug>/data.json` već sadrži:
- `dimensions.length_m`, `dimensions.wingspan_m`, `dimensions.height_standing_m`
- `colors.*_hex` za proceduralne materijale / shadere
- `threejs_hints.bounding_box_m`, `roughness`, `metalness`, `emissive_flame`
- `images` putanje za teksturirane info-kartice u 3D sceni.
"""


def main():
    repo_root = Path(__file__).resolve().parent.parent
    dragons_dir = repo_root / "dragons"
    ref_images_dir = repo_root / "reference-images"
    data_dir = repo_root / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    ref_images_dir.mkdir(parents=True, exist_ok=True)

    master_list = []

    for d in DRAGONS_DATA:
        slug = d["id"]
        d_dir = dragons_dir / slug
        img_dir = ref_images_dir / slug
        d_dir.mkdir(parents=True, exist_ok=True)
        img_dir.mkdir(parents=True, exist_ok=True)

        manifest_path = img_dir / "manifest.json"
        wiki_url = f"https://gameofthrones.fandom.com/wiki/{d['name']}"
        img_list = []
        if manifest_path.exists():
            m = json.loads(manifest_path.read_text(encoding="utf-8"))
            wiki_url = m.get("wiki_page", wiki_url)
            img_list = m.get("images", [])

        # Clean per-dragon data.json for the local agent (no image clutter)
        agent_record = dict(d)
        agent_record["wiki_url"] = wiki_url
        (d_dir / "data.json").write_text(json.dumps(agent_record, indent=2, ensure_ascii=False), encoding="utf-8")

        # Master catalog record includes reference-images paths for QA & viewer
        master_record = dict(agent_record)
        master_record["reference_images"] = [f"reference-images/{slug}/{item['file']}" for item in img_list]
        master_record["image_details"] = img_list

        # Write per-dragon prompt.md & Three.js local-model build-prompt.md
        prompt_md = make_prompt_md(d, img_list, wiki_url)
        (d_dir / "prompt.md").write_text(prompt_md, encoding="utf-8")

        build_prompt_md = make_build_prompt_md(d)
        (d_dir / "build-prompt.md").write_text(build_prompt_md, encoding="utf-8")

        master_list.append(master_record)

    # Sort master catalog largest to smallest
    master_list.sort(key=lambda x: x["dimensions"]["length_m"], reverse=True)

    (data_dir / "dragons.json").write_text(
        json.dumps(
            {
                "version": "1.0.0",
                "scale_unit": "meters (1 Three.js unit = 1 meter)",
                "scale_anchor": "Vhagar = 90m length, 150m wingspan (HBO HotD VFX)",
                "count": len(master_list),
                "dragons": master_list,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    (repo_root / "THREEJS_MODULE_CONTRACT.md").write_text(make_contract_md(), encoding="utf-8")
    (repo_root / "SIZE_COMPARISON.md").write_text(make_size_comparison_md(master_list), encoding="utf-8")
    (repo_root / "README.md").write_text(make_readme_md(master_list), encoding="utf-8")
    print(f"Generated dataset, contract, and build prompts for {len(master_list)} dragons successfully.")


if __name__ == "__main__":
    main()
