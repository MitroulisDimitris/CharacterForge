"""Writes src/systems/dnd5e/data2014/spells45.ts: the 2014 spells of 4th and 5th level (PHB, Xanathar's, Tasha's) and
their class lists, for levels 6-10 (task 3 of docs/levels-6-10.md, 2026-12-03).

  python scripts/spells45.py

- Stats (school, casting time, range, components, material, duration, concentration, ritual): SRD 5.1 spells from
  public/srd-spells.json; the others from the book's own header lines (scripts/out/spelltext-raw.json, made by
  spelltext.py, plus scripts/spelltext-manual.json), with the slips fixed in HEAD_FIXES (checked on the pages).
- save / attack / damage: read from the full text (public/spell-text-2014.json); DAMAGE overrides where the first dice
  in the text aren't the spell's main roll.
- desc: a one-line summary per spell (DESC), written from the full text.
- Class lists: read off the page images (PHB p207-211, XGE p147-149, TCE p27, 30, 35, 52, 57, 65, 70, 75). "@TCE" = on
  that list only with Tasha's. The sorcerer list is the `sorcerer` flag (with `listBook` for Tasha's additions).
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NAMES = [l.split("|") for l in (ROOT / "scripts/spells45-names.txt").read_text(encoding="utf-8").splitlines() if l.strip()]
SRD = {s["name"].lower(): s for s in json.loads((ROOT / "public/srd-spells.json").read_text(encoding="utf-8"))}
ALIAS = {v.lower(): k.lower() for k, v in json.loads((ROOT / "scripts/srd-alias.json").read_text(encoding="utf-8")).items()}
RAW = json.loads((ROOT / "scripts/out/spelltext-raw.json").read_text(encoding="utf-8"))
RAW.update({k: v for k, v in json.loads((ROOT / "scripts/spelltext-manual.json").read_text(encoding="utf-8")).items() if not k.startswith("_")})
TEXT = json.loads((ROOT / "public/spell-text-2014.json").read_text(encoding="utf-8"))

L4 = {
    # TCE p12 (levels 13 and up)
    "artificer": "Arcane Eye|Elemental Bane|Fabricate|Freedom of Movement|Leomund's Secret Chest|Mordenkainen's Faithful Hound|Mordenkainen's Private Sanctum|Otiluke's Resilient Sphere|Stone Shape|Stoneskin|Summon Construct",
    "bard": "Compulsion|Confusion|Dimension Door|Freedom of Movement|Greater Invisibility|Hallucinatory Terrain|Locate Creature|Polymorph|Charm Monster|Phantasmal Killer@TCE",
    "cleric": "Banishment|Control Water|Death Ward|Divination|Freedom of Movement|Guardian of Faith|Locate Creature|Stone Shape|Aura of Life@TCE|Aura of Purity@TCE",
    "druid": "Blight|Confusion|Conjure Minor Elementals|Conjure Woodland Beings|Control Water|Dominate Beast|Freedom of Movement|Giant Insect|Grasping Vine|Hallucinatory Terrain|Ice Storm|Locate Creature|Polymorph|Stone Shape|Stoneskin|Wall of Fire|Charm Monster|Elemental Bane|Guardian of Nature|Watery Sphere|Divination@TCE|Fire Shield@TCE|Summon Elemental",
    "paladin": "Aura of Life|Aura of Purity|Banishment|Death Ward|Locate Creature|Staggering Smite|Find Greater Steed",
    "ranger": "Conjure Woodland Beings|Freedom of Movement|Grasping Vine|Locate Creature|Stoneskin|Guardian of Nature|Dominate Beast@TCE|Summon Elemental",
    "warlock": "Banishment|Blight|Dimension Door|Hallucinatory Terrain|Charm Monster|Elemental Bane|Shadow of Moil|Sickening Radiance|Summon Greater Demon|Summon Aberration",
    "wizard": "Arcane Eye|Banishment|Blight|Confusion|Conjure Minor Elementals|Control Water|Dimension Door|Evard's Black Tentacles|Fabricate|Fire Shield|Greater Invisibility|Hallucinatory Terrain|Ice Storm|Leomund's Secret Chest|Locate Creature|Mordenkainen's Faithful Hound|Mordenkainen's Private Sanctum|Otiluke's Resilient Sphere|Phantasmal Killer|Polymorph|Stone Shape|Stoneskin|Wall of Fire|Charm Monster|Elemental Bane|Sickening Radiance|Storm Sphere|Summon Greater Demon|Vitriolic Sphere|Watery Sphere|Divination@TCE|Summon Aberration|Summon Construct|Summon Elemental",
}
L5 = {
    "artificer": "Animate Objects|Bigby's Hand|Creation|Greater Restoration|Skill Empowerment|Transmute Rock|Wall of Stone",
    "bard": "Animate Objects|Awaken|Dominate Person|Dream|Geas|Greater Restoration|Hold Monster|Legend Lore|Mass Cure Wounds|Mislead|Modify Memory|Planar Binding|Raise Dead|Scrying|Seeming|Teleportation Circle|Skill Empowerment|Synaptic Static|Rary's Telepathic Bond@TCE",
    "cleric": "Commune|Contagion|Dispel Evil and Good|Flame Strike|Geas|Greater Restoration|Hallow|Insect Plague|Legend Lore|Mass Cure Wounds|Planar Binding|Raise Dead|Scrying|Dawn|Holy Weapon|Summon Celestial",
    "druid": "Antilife Shell|Awaken|Commune with Nature|Conjure Elemental|Contagion|Geas|Greater Restoration|Insect Plague|Mass Cure Wounds|Planar Binding|Reincarnate|Scrying|Tree Stride|Wall of Stone|Control Winds|Maelstrom|Transmute Rock|Wrath of Nature|Cone of Cold@TCE",
    # PHB p209 prints "Destructive Smite"; the spell is Destructive Wave (PHB p231).
    "paladin": "Banishing Smite|Circle of Power|Destructive Wave|Dispel Evil and Good|Geas|Raise Dead|Holy Weapon|Summon Celestial",
    "ranger": "Commune with Nature|Conjure Volley|Swift Quiver|Tree Stride|Steel Wind Strike|Wrath of Nature|Greater Restoration@TCE",
    "warlock": "Contact Other Plane|Dream|Hold Monster|Scrying|Danse Macabre|Enervation|Far Step|Infernal Calling|Negative Energy Flood|Synaptic Static|Wall of Light|Mislead@TCE|Planar Binding@TCE|Teleportation Circle@TCE",
    "wizard": "Animate Objects|Bigby's Hand|Cloudkill|Cone of Cold|Conjure Elemental|Contact Other Plane|Creation|Dominate Person|Dream|Geas|Hold Monster|Legend Lore|Mislead|Modify Memory|Passwall|Planar Binding|Rary's Telepathic Bond|Scrying|Seeming|Telekinesis|Teleportation Circle|Wall of Force|Wall of Stone|Control Winds|Danse Macabre|Dawn|Enervation|Far Step|Immolation|Infernal Calling|Negative Energy Flood|Skill Empowerment|Steel Wind Strike|Synaptic Static|Transmute Rock|Wall of Light",
}
# Lower-level spells found missing while checking the lists (PHB p209 ranger 3rd level; rangers reach 3rd-level slots at 9th).
EXTRA = {"Lightning Arrow": (3, ["ranger"]), "Conjure Barrage": (3, ["ranger"]), "Blinding Smite": (3, ["paladin"])}
# Sorcerer list (PHB p209, XGE p148); Tasha's adds Fire Shield and Bigby's Hand (TCE p65).
SORCERER = set("Banishment|Blight|Confusion|Dimension Door|Dominate Beast|Greater Invisibility|Ice Storm|Polymorph|Stoneskin|Wall of Fire|Charm Monster|Sickening Radiance|Storm Sphere|Vitriolic Sphere|Watery Sphere|Animate Objects|Cloudkill|Cone of Cold|Creation|Dominate Person|Hold Monster|Insect Plague|Seeming|Telekinesis|Teleportation Circle|Wall of Stone|Control Winds|Enervation|Far Step|Immolation|Skill Empowerment|Synaptic Static|Wall of Light".split("|"))
SORCERER_TCE = {"Fire Shield", "Bigby's Hand"}

# Header slips in the scan (checked on the pages).
HEAD_FIXES = {"Conjure Barrage": {"material": "one piece of ammunition or a thrown weapon"}, "Far Step": {"time": "1 bonus action"}, "Conjure Volley": {"material": "one piece of ammunition or one thrown weapon"}}
# Where the SRD file differs from the book's header (checked on the pages): ranges without their area, a garbled material.
SRD_FIXES = {
    "Antilife Shell": {"range": "Self (10-ft. radius)"},
    "Cone of Cold": {"range": "Self (60-ft. cone)"},
    "Legend Lore": {"material": "incense worth at least 250 gp, which the spell consumes, and four ivory strips worth at least 50 gp each"},
}

# The spell's main roll where the first dice in the text aren't it (or there are two parts).
DAMAGE = {
    "Lightning Arrow": "4d8 Lightning (half on a miss) + 2d8 around", "Conjure Barrage": "3d8 (weapon's type)", "Blinding Smite": "+3d8 Radiant",
    "Dimension Door": "", "Dream": "3d6 Psychic (nightmare)", "Geas": "5d10 Psychic (when it disobeys)",
    "Ice Storm": "2d8 Bludgeoning + 4d6 Cold", "Flame Strike": "4d6 Fire + 4d6 Radiant", "Destructive Wave": "5d6 Thunder + 5d6 Radiant/Necrotic",
    "Mass Cure Wounds": "3d8 + mod healing", "Contact Other Plane": "6d6 Psychic (on a failed INT save)", "Enervation": "4d8 Necrotic",
    "Wall of Fire": "5d8 Fire", "Evard's Black Tentacles": "3d6 Bludgeoning", "Fire Shield": "2d8 Fire/Cold (to attackers)",
    "Guardian of Faith": "20 Radiant (60 total)", "Phantasmal Killer": "4d10 Psychic per turn", "Bigby's Hand": "4d8 Force (Clenched Fist)",
    "Cloudkill": "5d8 Poison", "Insect Plague": "4d10 Piercing", "Conjure Volley": "8d8 (weapon's type)", "Immolation": "8d6 Fire",
    "Holy Weapon": "+2d8 Radiant per hit", "Guardian of Nature": "+1d6 Force per hit (Primal Beast)", "Storm Sphere": "2d6 Bludgeoning; 4d6 Lightning bolt",
    "Vitriolic Sphere": "10d4 Acid + 5d4 Acid", "Negative Energy Flood": "5d12 Necrotic", "Wrath of Nature": "4d6 Slashing; 3d8 Bludgeoning rock",
    "Wall of Light": "4d8 Radiant", "Transmute Rock": "4d8 Bludgeoning (falling mud)", "Elemental Bane": "+2d6 of the chosen type", "Shadow of Moil": "2d8 Necrotic (to attackers)",
    "Blight": "8d8 Necrotic", "Contagion": "", "Cone of Cold": "8d8 Cold", "Banishing Smite": "+5d10 Force", "Staggering Smite": "+4d6 Psychic",
    "Steel Wind Strike": "6d10 Force", "Synaptic Static": "8d6 Psychic", "Dawn": "4d10 Radiant", "Sickening Radiance": "4d10 Radiant", "Maelstrom": "6d6 Bludgeoning",
    "Sickening": "", "Summon Aberration": "", "Summon Construct": "", "Summon Elemental": "", "Summon Celestial": "",
    "Animate Objects": "", "Summon Greater Demon": "", "Infernal Calling": "", "Danse Macabre": "", "Giant Insect": "", "Conjure Elemental": "",
    "Conjure Minor Elementals": "", "Conjure Woodland Beings": "", "Grasping Vine": "", "Watery Sphere": "", "Control Water": "", "Control Winds": "",
    "Antilife Shell": "", "Mordenkainen's Faithful Hound": "4d8 Piercing", "Raise Dead": "", "Reincarnate": "", "Telekinesis": "", "Wall of Stone": "", "Wall of Force": "",
}
# Saves that aren't the first ability named in the text, or no save at all.
SAVE = {"Lightning Arrow": "DEX", "Blinding Smite": "CON", "Hold Monster": "WIS", "Hallow": None, "Contact Other Plane": "INT", "Aura of Purity": None, "Circle of Power": None, "Charm Monster": "WIS", "Death Ward": None, "Freedom of Movement": None,
        "Guardian of Nature": None, "Fire Shield": None, "Holy Weapon": "CON", "Skill Empowerment": None, "Stoneskin": None, "Greater Restoration": None,
        "Swift Quiver": None, "Raise Dead": None, "Mass Cure Wounds": None, "Find Greater Steed": None, "Infernal Calling": None, "Summon Greater Demon": None,
        "Conjure Elemental": None, "Animate Objects": None, "Danse Macabre": None, "Wall of Stone": "DEX", "Wall of Force": None, "Dream": "WIS",
        "Legend Lore": None, "Polymorph": "WIS", "Telekinesis": None, "Contagion": "CON", "Bigby's Hand": "STR", "Summon Aberration": None,
        "Summon Construct": None, "Summon Elemental": None, "Summon Celestial": None, "Storm Sphere": "STR", "Wall of Light": "CON", "Wrath of Nature": "DEX",
        "Transmute Rock": "STR", "Enervation": "DEX", "Watery Sphere": "STR", "Banishing Smite": None, "Staggering Smite": "WIS", "Elemental Bane": "CON"}
ATTACK = {"Contagion": "melee", "Steel Wind Strike": "melee", "Storm Sphere": "ranged", "Wall of Light": "ranged", "Bigby's Hand": "melee", "Wrath of Nature": "ranged"}

DESC = {
    "Conjure Barrage": "A 60-ft cone of copies of your weapon or ammunition: DEX save for half.",
    "Blinding Smite": "Your next melee weapon hit deals extra radiant damage and blinds the target until it succeeds on a CON save.",
    "Lightning Arrow": "Your next ranged weapon attack becomes a lightning bolt (half damage even on a miss), and creatures within 10 ft of the target make a DEX save.",
    "Arcane Eye": "An invisible floating eye you can move and see through (darkvision 30 ft) for the duration.",
    "Aura of Life": "Allies within 30 ft resist necrotic damage and can't have their HP maximum reduced; a living ally at 0 HP regains 1 HP at the start of its turn.",
    "Aura of Purity": "Allies within 30 ft can't be diseased, resist poison, and have Advantage on saves against blinded, charmed, deafened, frightened, paralyzed, poisoned and stunned.",
    "Banishment": "A creature that fails a CHA save is sent away: to a harmless demiplane, or home for good if it's from another plane and the spell lasts the full minute.",
    "Blight": "Draining necromantic energy: CON save for half. No effect on undead or constructs; plants are hit harder.",
    "Compulsion": "Creatures that fail a WIS save must spend their movement where you direct each turn (as a bonus action).",
    "Confusion": "Creatures in a 10-ft sphere that fail a WIS save act randomly each turn and can't take reactions.",
    "Conjure Minor Elementals": "Summon elementals (one of CR 2, two of CR 1, four of CR 1/2 or eight of CR 1/4) that obey you.",
    "Conjure Woodland Beings": "Summon fey (one of CR 2, two of CR 1, four of CR 1/2 or eight of CR 1/4) that obey you.",
    "Control Water": "Command water in a cube up to 100 ft: flood, part it, redirect its flow, or make a whirlpool.",
    "Death Ward": "The first time the target would drop to 0 HP it drops to 1 instead; also stops one instant-death effect.",
    "Dimension Door": "Teleport up to 500 ft, to a place you can see or describe, with one willing creature.",
    "Divination": "Ask your god one question about something within the next 7 days; the DM gives a truthful reply.",
    "Dominate Beast": "A beast that fails a WIS save is charmed and obeys your telepathic commands; it saves again when it takes damage.",
    "Evard's Black Tentacles": "A 20-ft square of grasping tentacles: difficult terrain, and creatures that fail a DEX save take damage and are Restrained.",
    "Fabricate": "Turn raw materials into finished products of the same material (no fine work without the right tools).",
    "Fire Shield": "Warm or chill shield: resistance to cold or fire, and melee attackers within 5 ft take 2d8 of the other type.",
    "Freedom of Movement": "The target ignores difficult terrain and can't be paralyzed, restrained or slowed by magic.",
    "Giant Insect": "Turn centipedes, spiders, wasps or a scorpion into giant versions that obey you.",
    "Grasping Vine": "A vine pulls a creature that fails a DEX save 20 ft toward it; again each turn as a bonus action.",
    "Greater Invisibility": "The target is invisible, even while it attacks or casts spells.",
    "Guardian of Faith": "A spectral guardian deals 20 radiant damage (DEX save for half) to foes that come within 10 ft, up to 60 in total.",
    "Hallucinatory Terrain": "Natural terrain in a 150-ft cube looks, sounds and smells like another kind of terrain.",
    "Ice Storm": "Hail in a 20-ft-radius cylinder: DEX save for half, and the area becomes difficult terrain until your next turn.",
    "Leomund's Secret Chest": "Hide a chest and its contents on the Ethereal Plane and call it back with its miniature replica.",
    "Locate Creature": "Sense the direction to a creature you know (or the nearest of a kind) within 1,000 ft; running water blocks it.",
    "Mordenkainen's Faithful Hound": "An invisible watchdog barks at intruders and bites hostile creatures within 5 ft.",
    "Mordenkainen's Private Sanctum": "Secure an area up to a 100-ft cube against sound, sight, divination, teleportation and planar travel, as you choose.",
    "Otiluke's Resilient Sphere": "A sphere of force traps a creature (DEX save) or object; nothing gets in or out until the spell ends.",
    "Phantasmal Killer": "The target's worst fear: Frightened, and psychic damage each turn until it succeeds on a WIS save.",
    "Polymorph": "Turn a creature into a beast of CR up to its level (WIS save to resist); it reverts at 0 HP of the new form.",
    "Staggering Smite": "Your next melee hit deals extra psychic damage; on a failed WIS save the target has Disadvantage and no reactions until its next turn ends.",
    "Stone Shape": "Shape stone up to 5 ft in any dimension into any form you like.",
    "Stoneskin": "The target resists nonmagical bludgeoning, piercing and slashing damage.",
    "Wall of Fire": "A wall of fire up to 60 ft long; creatures in it when it appears take damage (DEX save for half), and the hot side burns those nearby.",
    "Animate Objects": "Up to ten objects come to life and fight for you (larger objects count as more).",
    "Antilife Shell": "A 10-ft barrier around you keeps out every creature except undead and constructs.",
    "Awaken": "A beast or plant gains INT 10, speech and is charmed by you for 30 days.",
    "Banishing Smite": "Your next weapon hit deals extra force damage; if the target has 50 HP or fewer left, it's banished while the spell lasts.",
    "Bigby's Hand": "A Large hand of force that punches, shoves, grapples or shields at your command.",
    "Circle of Power": "Allies within 30 ft have Advantage on saves against magic, and take no damage instead of half when they succeed.",
    "Cloudkill": "A 20-ft sphere of poison fog that drifts 10 ft away from you each turn: CON save for half.",
    "Commune": "Ask your god up to three yes-or-no questions.",
    "Commune with Nature": "Learn up to three facts about the land within 3 miles (300 ft underground).",
    "Cone of Cold": "A 60-ft cone of cold: CON save for half; creatures it kills become frozen statues.",
    "Conjure Elemental": "Summon an elemental of CR 5 or lower from a matching element; it turns hostile if your concentration breaks.",
    "Conjure Volley": "A 40-ft-radius volley of copies of your ammunition or thrown weapon: DEX save for half.",
    "Contact Other Plane": "Ask an otherworldly entity five questions, after a DC 15 INT save against psychic damage and madness.",
    "Contagion": "Melee spell attack that gives the target a magical disease after it fails three CON saves.",
    "Creation": "Make a nonliving object of up to a 5-ft cube; how long it lasts depends on the material.",
    "Destructive Wave": "Creatures of your choice within 30 ft take thunder plus radiant or necrotic damage and fall Prone (CON save for half, not prone).",
    "Dispel Evil and Good": "Celestials, elementals, fey, fiends and undead have Disadvantage against you; end the spell to drive one away or break a charm.",
    "Dominate Person": "A humanoid that fails a WIS save is charmed and obeys your telepathic commands; it saves again when it takes damage.",
    "Dream": "Speak to a sleeping creature in its dreams, or send it a nightmare that harms it.",
    "Flame Strike": "A 10-ft-radius column of divine fire: DEX save for half.",
    "Geas": "A creature that fails a WIS save must follow your command for 30 days or take psychic damage when it disobeys.",
    "Greater Restoration": "End a charm, petrification, curse, ability score or HP maximum reduction, or one level of exhaustion.",
    "Hallow": "Make an area of up to 60-ft radius holy or unholy, keeping out chosen creature types, with an extra effect of your choice.",
    "Hold Monster": "A creature that fails a WIS save is Paralyzed; it saves again at the end of each of its turns.",
    "Insect Plague": "A 20-ft sphere of biting locusts: difficult terrain, lightly obscured, CON save for half each turn.",
    "Legend Lore": "Learn the significant lore about a legendary person, place or object.",
    "Mass Cure Wounds": "Up to six creatures in a 30-ft sphere regain hit points.",
    "Mislead": "You turn invisible while an illusory double moves, speaks and acts for you.",
    "Modify Memory": "A charmed creature (WIS save) forgets, recalls or changes a memory of the last 24 hours.",
    "Passwall": "Open a passage up to 5 ft wide, 8 ft tall and 20 ft deep through wood, plaster or stone.",
    "Planar Binding": "Bind a celestial, elemental, fey or fiend to serve you for 24 hours if it fails a CHA save.",
    "Raise Dead": "Bring back a creature dead for up to 10 days with 1 HP; it has a penalty that fades as it rests.",
    "Rary's Telepathic Bond": "Up to eight willing creatures can talk telepathically, at any distance on the same plane.",
    "Reincarnate": "A creature dead up to 10 days returns in a new body of a random race.",
    "Scrying": "See and hear a creature (WIS save, harder if you know it well) or a place through an invisible sensor.",
    "Seeming": "Give any number of creatures a new illusory look (unwilling ones make a CHA save).",
    "Swift Quiver": "Your quiver never runs out, and you can make two ranged attacks as a bonus action each turn.",
    "Telekinesis": "Move a creature (contested check) or an object up to 1,000 lb with your mind, each turn.",
    "Teleportation Circle": "Open a portal to a permanent teleportation circle whose sigils you know.",
    "Tree Stride": "Step into a tree and out of another of the same kind within 500 ft, as often as you like.",
    "Wall of Force": "An invisible wall of force that nothing physical can pass; only disintegrate destroys it.",
    "Wall of Stone": "A wall of ten 10-ft stone panels that you can shape; after 10 minutes it's permanent.",
    "Charm Monster": "A creature that fails a WIS save is charmed by you for 1 hour (Advantage on the save if you're fighting it).",
    "Elemental Bane": "A creature that fails a CON save loses its resistance to the chosen damage type and takes extra damage from it.",
    "Find Greater Steed": "Summon a loyal mount (griffon, pegasus, peryton, dire wolf, rhinoceros or saber-toothed tiger) you can talk to telepathically.",
    "Guardian of Nature": "Become a Primal Beast (faster, darkvision, Advantage on STR attacks, extra force damage) or a Great Tree (temp HP, tough, slows foes).",
    "Shadow of Moil": "Shadows hide you (heavily obscured), give you radiant resistance and hurt creatures that hit you from within 10 ft.",
    "Sickening Radiance": "A 30-ft sphere of green light: radiant damage and a level of exhaustion on a failed CON save; no hiding by invisibility.",
    "Storm Sphere": "A 20-ft whirling sphere: STR save or damage, difficult terrain; a bonus action each turn shoots a lightning bolt from it.",
    "Summon Greater Demon": "Summon a demon of CR 5 or lower that obeys you until it succeeds on a CHA save.",
    "Vitriolic Sphere": "A 20-ft burst of acid: DEX save; on a failure more acid damage at the end of its next turn.",
    "Watery Sphere": "A 5-ft sphere of water that can trap creatures (STR save) and roll over others.",
    "Control Winds": "Command the wind in a 100-ft cube: gusts, a downdraft or an updraft.",
    "Danse Macabre": "Up to five corpses rise as zombies or skeletons under your command, adding your spellcasting modifier to attacks and damage.",
    "Dawn": "A 30-ft cylinder of sunlight: radiant damage on a failed CON save, again for those ending a turn in it; you can move it.",
    "Enervation": "A tendril drains life (DEX save for less); you heal half the necrotic damage and can repeat it each turn.",
    "Far Step": "Teleport up to 60 ft now, and again as a bonus action each turn.",
    "Holy Weapon": "A weapon sheds light and deals extra radiant damage; end it early for a blinding radiant burst.",
    "Immolation": "Flames wreathe a creature (DEX save for half) and keep burning it each turn until it saves.",
    "Infernal Calling": "Summon a devil of CR 6 or lower that follows your commands only if you win contests against it.",
    "Maelstrom": "A 30-ft swirling pool: difficult terrain, and creatures starting their turn there take damage and are pulled in (STR save).",
    "Negative Energy Flood": "Necrotic damage (CON save for half); a creature killed rises as a zombie. Undead gain temporary HP instead.",
    "Skill Empowerment": "A creature gains expertise in one skill it's proficient in.",
    "Steel Wind Strike": "Melee spell attacks against up to five creatures, then teleport next to one of them.",
    "Synaptic Static": "A 20-ft psychic burst (INT save for half); those who fail subtract a d6 from attacks and checks for a minute.",
    "Transmute Rock": "Turn rock into deep mud (restrains) or mud into stone.",
    "Wall of Light": "A wall of light that blinds and burns; you can shoot beams from it, shortening it each time.",
    "Wrath of Nature": "Grass, trees, roots and rocks in a 60-ft cube rise against your enemies each turn.",
    "Summon Aberration": "Call an aberrant spirit (Beholderkin, Slaad or Star Spawn) that fights beside you.",
    "Summon Construct": "Call a construct spirit (Clay, Metal or Stone) that fights beside you.",
    "Summon Elemental": "Call an elemental spirit (Air, Earth, Fire or Water) that fights beside you.",
    "Summon Celestial": "Call a celestial spirit (Avenger with a radiant bow, or Defender with a mace) that fights and heals beside you.",
}

ABIL = {"strength": "STR", "dexterity": "DEX", "constitution": "CON", "intelligence": "INT", "wisdom": "WIS", "charisma": "CHA"}


def norm_time(t):
    t = t.strip().rstrip(",")
    t = re.sub(r",.*$", "", t)
    return {"1 action": "1A", "1 bonus action": "1BA", "1 reaction": "1R"}.get(t.lower(), t)


def norm_range(r):
    r = r.strip()
    r = re.sub(r"(\d)[- ]feet", r"\1 ft.", r)
    r = re.sub(r"(\d)-foot", r"\1-ft.", r)
    r = re.sub(r"\bfeet\b", "ft.", r)
    return r[0].upper() + r[1:]


def costly(material):
    m = re.search(r"([\d,]+)\s*gp", material or "")
    if not m:
        return None
    gp = int(m.group(1).replace(",", ""))
    return {"gp": gp, "item": material[0].upper() + material[1:], "consumed": bool(re.search(r"consume", material, re.I))}


def from_srd(s):
    dur = s["duration"]
    conc = bool(s["requires_concentration"])
    dur = re.sub(r"^(Concentration, )?[Uu]p to ", "", dur)
    mat = (s.get("material") or "").strip().rstrip(".")
    if mat:
        mat = mat[0].lower() + mat[1:]
    return {"school": s["school"].capitalize(), "time": norm_time(s["casting_time"]), "range": norm_range(s["range"]), "components": s["components"].replace(" ", ""),
            "material": mat or None, "duration": dur, "concentration": conc, "ritual": bool(s["can_be_cast_as_ritual"])}


def from_book(name, e):
    st = " ".join(e["stats"])
    time = re.search(r"Casting Time:\s*(.*?)(?= Range:|$)", st).group(1)
    rng = re.search(r"Range:\s*(.*?)(?= Components:|$)", st).group(1)
    comp = re.search(r"Components:\s*(.*)$", st).group(1).replace("|", " ")
    comp = re.sub(r"\s+", " ", comp)
    mat = re.search(r"M \((.*)\)", comp)
    letters = ",".join(x for x in ["V", "S", "M"] if re.search(rf"(^|[ ,.]){x}([ ,.(]|$)", comp.split("(")[0].replace("8", "S")))
    dur = re.sub(r"^Duration:\s*", "", e["duration"]).strip()
    conc = dur.lower().startswith("concentration")
    dur = re.sub(r"^Concentration[.,]\s*[Uu]p to ", "", dur)
    school = re.search(r"(abjuration|conjuration|divination|enchantment|evocation|illusion|necromancy|transmutation)", e["level"], re.I).group(1).capitalize()
    out = {"school": school, "time": norm_time(time.replace("bunus", "bonus")), "range": norm_range(rng), "components": letters,
           "material": re.sub(r"\s+", " ", mat.group(1)).replace("eye- ball", "eyeball").replace("at least", "at least") if mat else None,
           "duration": dur[0].upper() + dur[1:], "concentration": conc, "ritual": "ritual" in e["level"].lower()}
    for k, v in HEAD_FIXES.get(name, {}).items():
        out[k] = norm_time(v) if k == "time" else v
    return out


def detect(name, text):
    t = " ".join(x for x in text if isinstance(x, str))
    save = SAVE.get(name, "__")
    if save == "__":
        m = re.search(r"(strength|dexterity|constitution|intelligence|wisdom|charisma) saving throw", t, re.I)
        save = ABIL[m.group(1).lower()] if m else None
    attack = ATTACK.get(name)
    if not attack:
        m = re.search(r"(melee|ranged) spell attack", t, re.I)
        attack = m.group(1).lower() if m else None
    if name in DAMAGE:
        dmg = DAMAGE[name] or None
    else:
        m = re.search(r"(\d+d\d+(?: \+ \d+)?) (acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder) damage", t, re.I)
        dmg = f"{m.group(1)} {m.group(2).capitalize()}" if m else None
    return save, attack, dmg


def ts(v):
    return json.dumps(v, ensure_ascii=False)


def main():
    lists = {}
    for table in (L4, L5):
        for cls, names in table.items():
            lists.setdefault(cls, []).extend(names.split("|"))
    for n, (_, classes) in EXTRA.items():
        for c in classes:
            lists.setdefault(c, []).append(n)
    on_list = {n.split("@")[0] for v in lists.values() for n in v} | SORCERER | SORCERER_TCE
    four = {n.split("@")[0] for v in L4.values() for n in v.split("|")}
    rows = []
    for name, book in NAMES:
        s = SRD.get(name.lower()) or SRD.get(ALIAS.get(name.lower(), ""))
        st = {**from_srd(s), **SRD_FIXES.get(name, {})} if s else from_book(name, RAW[name])
        # the level from the lists on the pages; the header (SRD or the scan) must agree where it can be read
        lvl = EXTRA[name][0] if name in EXTRA else 4 if name in four else 5
        head = s["level"][:1] if s else RAW[name]["level"].strip()[:1]
        if head in "12345" and int(head) != lvl:
            raise SystemExit(f"level mismatch {name}: lists say {lvl}, header {head}")
        save, attack, dmg = detect(name, TEXT[name]["text"])
        if name not in DESC:
            raise SystemExit(f"no desc: {name}")
        if name not in on_list:
            raise SystemExit(f"on no class list: {name}")
        e = {"name": name, "level": lvl, **{k: v for k, v in st.items() if v not in (None, False)}}
        c = costly(st.get("material"))
        if c:
            e["costly"] = c
        if save:
            e["save"] = save
        if attack:
            e["attack"] = attack
        if dmg:
            e["damage"] = dmg
        e["book"] = book
        e["sorcerer"] = name in SORCERER or name in SORCERER_TCE
        if name in SORCERER_TCE:
            e["listBook"] = "TCE"
        e["desc"] = DESC[name]
        rows.append(e)
    rows.sort(key=lambda e: (e["level"], e["name"]))
    lines = [
        "// 4th- and 5th-level spells for the 2014 rules (plus three 3rd-level ranger and paladin spells missing before: Lightning Arrow, Conjure Barrage, Blinding Smite) (PHB, Xanathar's, Tasha's) and their class lists, for levels 6-10.",
        "// Made by scripts/spells45.py (stats from the SRD 5.1 or the book's header lines, lists read off the book pages);",
        "// edit that script, not this file. Full text: public/spell-text-2014.json.",
        'import type { Spell } from "../data/spells";',
        "",
        "export const SPELLS_45: Spell[] = [",
    ]
    for e in rows:
        lines.append("  " + ts(e) + ",")
    lines += ["];", "", "/** 4th- and 5th-level class lists (\"@TCE\" = only with Tasha's). The sorcerer list is the `sorcerer` flag. */",
              "export const LISTS_45: Record<string, string[]> = " + json.dumps(lists, ensure_ascii=False, indent=2) + ";", ""]
    out = ROOT / "src/systems/dnd5e/data2014/spells45.ts"
    out.write_text("\n".join(lines), encoding="utf-8")
    print(len(rows), "spells ->", out)
    for e in rows:
        print(f"{e['level']} {e['name']:32} {e['school'][:5]} {e['time']:10} {e['range']:24} {e['components']:6} {e.get('duration',''):22} {'C' if e.get('concentration') else ' '}{'R' if e.get('ritual') else ' '} {e.get('save') or '':3} {e.get('attack') or '':6} {e.get('damage') or ''} | {(e.get('material') or '')[:40]}")


if __name__ == "__main__":
    main()
