"""Tables of DMG pp. 273-309 (task 8.4) typed from the page images where the text layer's table reader garbled them. T(header, "a|b|c" lines)."""
from xge86_tables import T, grid  # noqa: F401

D = "—"

QUICK = T(("CR", "Prof. Bonus", "Armor Class", "Hit Points", "Attack Bonus", "Damage/Round", "Save DC"), """0|+2|≤ 13|1–6|≤ +3|0–1|≤ 13
1/8|+2|13|7–35|+3|2–3|13
1/4|+2|13|36–49|+3|4–5|13
1/2|+2|13|50–70|+3|6–8|13
1|+2|13|71–85|+3|9–14|13
2|+2|13|86–100|+3|15–20|13
3|+2|13|101–115|+4|21–26|13
4|+2|14|116–130|+5|27–32|14
5|+3|15|131–145|+6|33–38|15
6|+3|15|146–160|+6|39–44|15
7|+3|15|161–175|+6|45–50|15
8|+3|16|176–190|+7|51–56|16
9|+4|16|191–205|+7|57–62|16
10|+4|17|206–220|+7|63–68|16
11|+4|17|221–235|+8|69–74|17
12|+4|17|236–250|+8|75–80|17
13|+5|18|251–265|+8|81–86|18
14|+5|18|266–280|+8|87–92|18
15|+5|18|281–295|+8|93–98|18
16|+5|18|296–310|+9|99–104|18
17|+6|19|311–325|+10|105–110|19
18|+6|19|326–340|+10|111–116|19
19|+6|19|341–355|+10|117–122|19
20|+6|19|356–400|+10|123–140|19
21|+7|19|401–445|+11|141–158|20
22|+7|19|446–490|+11|159–176|20
23|+7|19|491–535|+11|177–194|20
24|+7|19|536–580|+12|195–212|21
25|+8|19|581–625|+12|213–230|21
26|+8|19|626–670|+12|231–248|21
27|+8|19|671–715|+13|249–266|22
28|+8|19|716–760|+13|267–284|22
29|+9|19|761–805|+13|285–302|22
30|+9|19|806–850|+14|303–320|23""")
HIT_DICE = T(("Monster Size", "Hit Die", "Average HP per Die"), """Tiny|d4|2½
Small|d6|3½
Medium|d8|4½
Large|d10|5½
Huge|d12|6½
Gargantuan|d20|10½""")
EFFECTIVE_HP = T(("Expected Challenge Rating", "HP Multiplier for Resistances", "HP Multiplier for Immunities"), """1–4|× 2|× 2
5–10|× 1.5|× 2
11–16|× 1.25|× 1.5
17 or more|× 1|× 1.25""")
SPELL_DAMAGE = T(("Spell Level", "One Target", "Multiple Targets"), """Cantrip|1d10|1d6
1st|2d10|2d6
2nd|3d10|4d6
3rd|5d10|6d6
4th|6d10|7d6
5th|8d10|8d6
6th|10d10|11d6
7th|11d10|12d6
8th|12d10|13d6
9th|15d10|14d6""")
POWER = T(("Rarity", "Max Spell Level", "Max Bonus"), """Common|1st|—
Uncommon|3rd|+1
Rare|6th|+2
Very rare|8th|+3
Legendary|9th|+4""")
SPELL_COST = T(("Spell Level", "Point Cost"), """1st|2
2nd|3
3rd|5
4th|6
5th|7
6th|9
7th|10
8th|11
9th|13""")
NPC_FEATURES = T(("Race", "Ability Modifiers", "Features"), """Aarakocra|+2 Dex, +2 Wis|Dive Attack; talon attack action; speed 20 ft., fly 50 ft.; speaks Auran
Bullywug|−2 Int, −2 Cha|Amphibious, Speak with Frogs and Toads, Swamp Camouflage, Standing Leap; speed 20 ft., swim 40 ft.; speaks Bullywug
Dragonborn*|+2 Str, +1 Cha|Breath Weapon (use challenge rating instead of level to determine damage), Damage Resistance, Draconic Ancestry; speaks Common and Draconic
Drow*|+2 Dex, +1 Cha|Fey Ancestry, Innate Spellcasting feature of the drow, Sunlight Sensitivity; darkvision 120 ft.; speaks Elvish and Undercommon
Dwarf*|+2 Str or Wis, +2 Con|Dwarven Resilience, Stonecunning; speed 25 ft.; darkvision 60 ft.; speaks Common and Dwarvish
Elf*|+2 Dex, +1 Int or Wis|Fey Ancestry, Trance; darkvision 60 ft.; proficiency in the Perception skill; speaks Common and Elvish
Gnoll|+2 Str, −2 Int|Rampage; darkvision 60 ft.
Gnome*|+2 Int, +2 Dex or Con|Gnome Cunning; Small size; speed 25 ft.; darkvision 60 ft.; speaks Common and Gnomish
Gnome, deep|+1 Str, +2 Dex|Gnome Cunning, Innate Spellcasting, Stone Camouflage; Small size; speed 20 ft.; darkvision 120 ft.; speaks Gnomish, Terran, and Undercommon
Goblin|−2 Str, +2 Dex|Nimble Escape; Small size; darkvision 60 ft.; speaks Common and Goblin
Grimlock|+2 Str, −2 Cha|Blind Senses, Keen Hearing and Smell, Stone Camouflage; can't be blinded; blindsight 30 ft., or 10 ft. while deafened (blind beyond this radius); speaks Undercommon
Half-elf*|+1 Dex, +1 Int, +2 Cha|Fey Ancestry; darkvision 60 ft.; proficiency in two skills; speaks Common and Elvish
Half-orc*|+2 Str, +1 Con|Relentless Endurance; darkvision 60 ft.; proficiency in the Intimidation skill; speaks Common and Orc
Halfling*|+2 Dex, +1 Con or Cha|Brave, Halfling Nimbleness, Lucky; Small size; speed 25 ft.; speaks Common and Halfling
Hobgoblin|None|Martial Advantage; darkvision 60 ft.; speaks Common and Goblin
Kenku|+2 Dex|Ambusher, Mimicry; understands Auran and Common but speaks only through the use of its Mimicry trait
Kobold|−4 Str, +2 Dex|Pack Tactics, Sunlight Sensitivity; Small size; darkvision 60 ft.; speaks Common and Draconic
Kuo-toa|None|Amphibious, Otherworldly Perception, Slippery, Sunlight Sensitivity; speed 30 ft., swim 30 ft.; darkvision 120 ft.; speaks Undercommon
Lizardfolk|+2 Str, −2 Int|Hold Breath (15 min.); +3 natural armor bonus to AC; speed 30 ft., swim 30 ft.; speaks Draconic
Merfolk|None|Amphibious; speed 10 ft., swim 40 ft.; speaks Aquan and Common
Orc|+2 Str, −2 Int|Aggressive; darkvision 60 ft.; speaks Common and Orc
Skeleton|+2 Dex, −4 Int, −4 Cha|Vulnerable to bludgeoning damage; immune to poison damage and exhaustion; can't be poisoned; darkvision 60 ft.; can't speak but understands the languages it knew in life
Tiefling*|+1 Int, +2 Cha|Infernal Legacy (use challenge rating instead of level to determine spells), resistance to fire damage; darkvision 60 ft.; speaks Common and Infernal
Troglodyte|+2 Str, +2 Con, −4 Int, −4 Cha|Chameleon Skin, Stench, Sunlight Sensitivity; +1 natural armor bonus to AC; darkvision 60 ft.; speaks Troglodyte
Zombie|+1 Str, +2 Con, −6 Int, −4 Wis, −4 Cha|Undead Fortitude; immune to poison damage; can't be poisoned; darkvision 60 ft.; can't speak but understands the languages it knew in life""")
PASSAGE_WIDTH = T(("d12/d20", "Width"), """1–2|5 ft.
3–12|10 ft.
13–14|20 ft.
15–16|30 ft.
17|40 ft., with row of pillars down the middle
18|40 ft., with double row of pillars
19|40 ft. wide, 20 ft. high
20|40 ft. wide, 20 ft. high, gallery 10 ft. above floor allows access to level above""")

LAIR = T(("d20", "Purpose"), """1|Armory stocked with weapons and armor
2|Audience chamber, used to receive guests
3|Banquet room for important celebrations
4|Barracks where the lair's defenders are quartered
5|Bedroom, for use by leaders
6|Chapel where the lair's inhabitants worship
7|Cistern or well for drinking water
8–9|Guardroom for the defense of the lair
10|Kennel for pets or guard beasts
11|Kitchen for food storage and preparation
12|Pen or prison where captives are held
13–14|Storage, mostly nonperishable goods
15|Throne room where the lair's leaders hold court
16|Torture chamber
17|Training and exercise room
18|Trophy room or museum
19|Latrine or bath
20|Workshop for the construction of weapons, armor, tools, and other goods""")
MAZE = T(("d20", "Purpose"), """1|Conjuring room, used to summon creatures that guard the maze
2–5|Guardroom for sentinels that patrol the maze
6–10|Lair for guard beasts that patrol the maze
11|Pen or prison accessible only by secret door, used to hold captives condemned to the maze
12|Shrine dedicated to a god or other entity
13–14|Storage for food, as well as tools used by the maze's guardians to keep the complex in working order
15–18|Trap to confound or kill those sent into the maze
19|Well that provides drinking water
20|Workshop where doors, torch sconces, and other furnishings are repaired and maintained""")
MINE = T(("d20", "Purpose"), """1–2|Barracks for miners
3|Bedroom for a supervisor or manager
4|Chapel dedicated to a patron deity of miners, earth, or protection
5|Cistern providing drinking water for miners
6–7|Guardroom
8|Kitchen used to feed workers
9|Laboratory used to conduct tests on strange minerals extracted from the mine
10–15|Lode where metal ore is mined (75 percent chance of being depleted)
16|Office used by the mine supervisor
17|Smithy for repairing damaged tools
18–19|Storage for tools and other equipment
20|Strong room or vault used to store ore for transport to the surface""")
PLANAR_GATE = T(("d100", "Purpose"), """01–03|Decorated foyer or antechamber
04–08|Armory used by the portal's guardians
09–10|Audience chamber for receiving visitors
11–19|Barracks used by the portal's guards
20–23|Bedroom for use by the high-ranking members of the order that guards the portal
24–30|Chapel dedicated to a deity or deities related to the portal and its defenders
31–35|Cistern providing fresh water
36–38|Classroom for use of initiates learning about the portal's secrets
39|Conjuring room for summoning creatures used to investigate or defend the portal
40–41|Crypt where the remains of those that died guarding the portal are kept
42–47|Dining room
48–50|Divination room used to investigate the portal and events tied to it
51–55|Dormitory for visitors and guards
56–57|Entry room or vestibule
58–59|Gallery for displaying trophies and objects related to the portal and those that guard it
60–67|Guardroom to protect or watch over the portal
68–72|Kitchen
73–77|Laboratory for conducting experiments relating to the portal and creatures that emerge from it
78–80|Library holding books about the portal's history
81–85|Pen or prison for holding captives or creatures that emerge from the portal
86–87|Planar junction, where the gate to another plane once stood (25 percent chance of being active)
88–90|Storage
91|Strong room or vault, for guarding valuable treasures connected to the portal or funds used to pay the planar gate's guardians
92–93|Study
94|Torture chamber, for questioning creatures that pass through the portal or that attempt to clandestinely use it
95–98|Latrine or bath
99–00|Workshop for constructing tools and gear needed to study the portal""")
STRONGHOLD = T(("d100", "Purpose"), """01–02|Antechamber where visitors seeking access to the stronghold wait
03–05|Armory holding high-quality gear, including light siege weapons such as ballistas
06|Audience chamber used by the master of the stronghold to receive visitors
07|Aviary or zoo for keeping exotic creatures
08–11|Banquet room for hosting celebrations and guests
12–15|Barracks used by elite guards
16|Bath outfitted with a marble floor and other luxurious accoutrements
17|Bedroom for use by the stronghold's master or important guests
18|Chapel dedicated to a deity associated with the stronghold's master
19–21|Cistern providing drinking water
22–25|Dining room for intimate gatherings or informal meals
26|Dressing room featuring a number of wardrobes
27–29|Gallery for the display of expensive works of art and trophies
30–32|Game room used to entertain visitors
33–50|Guardroom
51|Kennel where monsters or trained animals that protect the stronghold are kept
52–57|Kitchen designed to prepare exotic foods for large numbers of guests
58–61|Library with an extensive collection of rare books
62|Lounge used to entertain guests
63–70|Pantry, including cellar for wine or spirits
71–74|Sitting room for family and intimate guests
75–78|Stable
79–86|Storage for mundane goods and supplies
87|Strong room or vault for protecting important treasures (75 percent chance of being hidden behind a secret door)
88–92|Study, including a writing desk
93|Throne room, elaborately decorated
94–96|Waiting room where lesser guests are held before receiving an audience
97–98|Latrine or bath
99–00|Crypt belonging to the stronghold's master or someone else of importance""")
TEMPLE = T(("d100", "Purpose"), """01–03|Armory filled with weapons and armor, battle banners, and pennants
04–05|Audience chamber where priests of the temple receive commoners and low-ranking visitors
06–07|Banquet room used for celebrations and holy days
08–10|Barracks for the temple's military arm or its hired guards
11–14|Cells where the faithful can sit in quiet contemplation
15–24|Central temple built to accommodate rituals
25–28|Chapel dedicated to a lesser deity associated with the temple's major deity
29–31|Classroom used to train initiates and priests
32–34|Conjuring room, specially sanctified and used to summon extraplanar creatures
35–40|Crypt for a high priest or similar figure, hidden and heavily guarded by creatures and traps
41–42|Dining room (large) for the temple's servants and lesser priests
43|Dining room (small) for the temple's high priests
44–46|Divination room, inscribed with runes and stocked with soothsaying implements
47–50|Dormitory for lesser priests or students
51–56|Guardroom
57|Kennel for animals or monsters associated with the temple's deity
58–60|Kitchen (might bear a disturbing resemblance to a torture chamber in an evil temple)
61–65|Library, well stocked with religious treatises
66–68|Prison for captured enemies (in good or neutral temples) or those designated as sacrifices (in evil temples)
69–73|Robing room containing ceremonial outfits and items
74|Stable for riding horses and mounts belonging to the temple, or for visiting messengers and caravans
75–79|Storage holding mundane supplies
80|Strong room or vault holding important relics and ceremonial items, heavily trapped
81–82|Torture chamber, used in inquisitions (in good or neutral temples with a lawful bent) or for the sheer joy of causing pain (evil temples)
83–89|Trophy room where art celebrating key figures and events from mythology is displayed
90|Latrine or bath
91–94|Well for drinking water, defendable in the case of attack or siege
95–00|Workshop for repairing or creating weapons, religious items, and tools""")
TOMB = T(("d20", "Purpose"), """1|Antechamber for those that have come to pay respect to the dead or prepare themselves for burial rituals
2–3|Chapel dedicated to deities that watch over the dead and protect their resting places
4–8|Crypt for less important burials
9|Divination room, used in rituals to contact the dead for guidance
10|False crypt (trapped) to kill or capture thieves
11|Gallery to display the deeds of the deceased through trophies, statues, paintings and so forth
12|Grand crypt for a noble, high priest, or other important individual
13–14|Guardroom, usually guarded by undead, constructs, or other creatures that don't need to eat or sleep
15|Robing room for priests to prepare for burial rituals
16–17|Storage, stocked with tools for maintaining the tomb and preparing the dead for burial
18|Tomb where the wealthiest and most important folk are interred, protected by secret doors and traps
19–20|Workshop for embalming the dead""")
VAULT = T(("d20", "Purpose"), """1|Antechamber for visiting dignitaries
2|Armory containing mundane and magic gear used by the treasure vault's guards
3–4|Barracks for guards
5|Cistern providing fresh water
6–9|Guardroom to defend against intruders
10|Kennel for trained beasts used to guard the treasure vault
11|Kitchen for feeding guards
12|Watch room that allows guards to observe those who approach the dungeon
13|Prison for holding captured intruders
14–15|Strong room or vault, for guarding the treasure hidden in the dungeon, accessible only by locked or secret door
16|Torture chamber for extracting information from captured intruders
17–20|Trap or other trick designed to kill or capture creatures that enter the dungeon""")
GENERAL = T(("d100", "Purpose"), """01|Antechamber
02–03|Armory
04|Audience chamber
05|Aviary
06–07|Banquet room
08–10|Barracks
11|Bath or latrine
12|Bedroom
13|Bestiary
14–16|Cell
17|Chantry
18|Chapel
19–20|Cistern
21|Classroom
22|Closet
23–24|Conjuring room
25–26|Court
27–29|Crypt
30–31|Dining room
32–33|Divination room
34|Dormitory
35|Dressing room
36|Entry room or vestibule
37–38|Gallery
39–40|Game room
41–43|Guardroom
44–45|Hall
46–47|Hall, great
48–49|Hallway
50|Kennel
51–52|Kitchen
53–54|Laboratory
55–57|Library
58–59|Lounge
60|Meditation chamber
61|Observatory
62|Office
63–64|Pantry
65–66|Pen or prison
67–68|Reception room
69–70|Refectory
71|Robing room
72|Salon
73–74|Shrine
75–76|Sitting room
77–78|Smithy
79|Stable
80–81|Storage room
82–83|Strong room or vault
84–85|Study
86–88|Temple
89–90|Throne room
91|Torture chamber
92–93|Training or exercise room
94–95|Trophy room or museum
96|Waiting room
97|Nursery or schoolroom
98|Well
99–00|Workshop""")
CHAMBER_STATE = T(("d20", "Features"), """1–3|Rubble, ceiling partially collapsed
4–5|Holes, floor partially collapsed
6–7|Ashes, contents mostly burned
8–9|Used as a campsite
10–11|Pool of water; chamber's original contents are water damaged
12–16|Furniture wrecked but still present
17–18|Converted to some other use (roll on the General Dungeon Chambers table)
19|Stripped bare
20|Pristine and in original state""")
CONTENTS = T(("d100", "Contents"), """01–08|Monster (dominant inhabitant)
09–15|Monster (dominant inhabitant) with treasure
16–27|Monster (pet or allied creature)
28–33|Monster (pet or allied creature) guarding treasure
34–42|Monster (random creature)
43–50|Monster (random creature) with treasure
51–58|Dungeon hazard (see "Random Dungeon Hazards") with incidental treasure
59–63|Obstacle (see "Random Obstacles")
64–73|Trap (see "Random Traps")
74–76|Trap (see "Random Traps") protecting treasure
77–80|Trick (see "Random Tricks")
81–88|Empty room
89–94|Empty room with dungeon hazard (see "Random Dungeon Hazards")
95–00|Empty room with treasure""")
MOTIVATION = T(("d20", "Goals"), """1–2|Find a sanctuary
3–5|Conquer the dungeon
6–8|Seek an item in the dungeon
9–11|Slay a rival
12–13|Hide from enemies
14–15|Recover from a battle
16–17|Avoid danger
18–20|Seek wealth""")
HAZARDS = T(("d20", "Hazard"), """1–3|Brown mold
4–8|Green slime
9–10|Shrieker
11–15|Spiderwebs
16–17|Violet fungus
18–20|Yellow mold""")


OBSTACLES = T(("d20", "Obstacle"), """1|Antilife aura with a radius of 1d10 \u00d7 10 ft.; while in the aura, living creatures can't regain hit points
2|Battering winds reduce speed by half, impose disadvantage on ranged attack rolls
3|Blade barrier blocks passage
4\u20138|Cave-in
9\u201312|Chasm 1d4 \u00d7 10 ft. wide and 2d6 \u00d7 10 ft. deep, possibly connected to other levels of the dungeon
13\u201314|Flooding leaves 2d10 ft. of water in the area; create nearby upward-sloping passages, raised floors, or rising stairs to contain the water
15|Lava flows through the area (50 percent chance of a stone bridge crossing it)
16|Overgrown mushrooms block progress and must be hacked down (25 percent chance of a mold or fungus dungeon hazard hidden among them)
17|Poisonous gas (deals 1d6 poison damage per minute of exposure)
18|Reverse gravity effect causes creatures to fall toward the ceiling
19|Wall of fire blocks passage
20|Wall of force blocks passage""")
TRAP_SEVERITY = T(("d6", "Damage Severity"), """1\u20132|Setback
3\u20135|Dangerous
6|Deadly""")
TRAP_EFFECTS = T(("d100", "Effect"), """01\u201304|Magic missiles shoot from a statue or object
05\u201307|Collapsing staircase creates a ramp that deposits characters into a pit at its lower end
08\u201310|Ceiling block falls, or entire ceiling collapses
11\u201312|Ceiling lowers slowly in locked room
13\u201314|Chute opens in floor
15\u201316|Clanging noise attracts nearby monsters
17\u201319|Touching an object triggers a disintegrate spell
20\u201323|Door or other object is coated with contact poison
24\u201327|Fire shoots out from wall, floor, or object
28\u201330|Touching an object triggers a flesh to stone spell
31\u201333|Floor collapses or is an illusion
34\u201336|Vent releases gas: blinding, acidic, obscuring, paralyzing, poisonous, or sleep-inducing
37\u201339|Floor tiles are electrified
40\u201343|Glyph of warding
44\u201346|Huge wheeled statue rolls down corridor
47\u201349|Lightning bolt shoots from wall or object
50\u201352|Locked room floods with water or acid
53\u201356|Darts shoot out of an opened chest
57\u201359|A weapon, suit of armor, or rug animates and attacks when touched (see "Animated Objects" in the Monster Manual)
60\u201362|Pendulum, either bladed or weighted as a maul, swings across the room or hall
63\u201367|Hidden pit opens beneath characters (25 percent chance that a black pudding or gelatinous cube fills the bottom of the pit)
68\u201370|Hidden pit floods with acid or fire
71\u201373|Locking pit floods with water
74\u201377|Scything blade emerges from wall or object
78\u201381|Spears (possibly poisoned) spring out
82\u201384|Brittle stairs collapse over spikes
85\u201388|Thunderwave knocks characters into a pit or spikes
89\u201391|Steel or stone jaws restrain a character
92\u201394|Stone block smashes across hallway
95\u201397|Symbol
98\u201300|Walls slide together""")
GENERAL_FEATURES = T(("d100", "Item"), """01|Arrow, broken
02\u201304|Ashes
05\u201306|Bones
07|Bottle, broken
08|Chain, corroded
09|Club, splintered
10\u201319|Cobwebs
20|Coin, copper
21\u201322|Cracks, ceiling
23\u201324|Cracks, floor
25\u201326|Cracks, wall
27|Dagger hilt
28\u201329|Damp ceiling
30\u201333|Dampness, wall
34|Dried blood
35\u201341|Dripping blood
42\u201344|Dung
45\u201349|Dust
50|Flask, cracked
51|Food scraps
52|Fungi (common)
53\u201355|Guano
56|Hair or fur
57|Hammer head, cracked
58|Helmet, badly dented
59|Iron bar, bent and rusted
60|Javelin head, blunt
61|Leather boot
62\u201364|Leaves and twigs
65\u201368|Mold (common)
69|Pick handle
70|Pole, broken (5 ft. long)
71|Pottery shards
72\u201373|Rags
74|Rope, rotten
75\u201376|Rubble and dirt
77|Sack, torn
78\u201380|Slime (harmless)
81|Spike, rusted
82\u201383|Sticks
84|Stones, small
85|Straw
86|Sword blade, broken
87|Teeth or fangs, scattered
88|Torch stub
89|Wall scratchings
90\u201391|Water, large puddle
92\u201393|Water, small puddle
94\u201395|Water, trickle
96|Wax blob (candle stub)
97|Wax drippings
98\u201300|Wood pieces, rotting""")
FURNISHINGS = T(("d100", "Item"), """01|Altar
02|Armchair
03|Armoire
04|Arras or curtain
05|Bag
06|Barrel (40 gallons)
07\u201308|Bed
09|Bench
10|Blanket
11|Box (large)
12|Brazier and charcoal
13|Bucket
14|Buffet cabinet
15|Bunks
16|Butt (huge cask, 125 gallons)
17|Cabinet
18|Candelabrum
19|Carpet (large)
20|Cask (40 gallons)
21|Chandelier
22|Charcoal
23\u201324|Chair, plain
25|Chair, padded
26|Chair, padded, or divan
27|Chest, large
28|Chest, medium
29|Chest of drawers
30|Closet (wardrobe)
31|Coal
32\u201333|Couch
34|Crate
35|Cresset
36|Cupboard
37|Cushion
38|Dais
39|Desk
40\u201342|Fireplace and wood
43|Fireplace with mantle
44|Firkin (small cask, 10 gallons)
45|Fountain
46|Fresco
47|Grindstone
48|Hamper
49|Hassock
50|Hogshead (large cask, 65 gallons)
51|Idol (large)
52|Keg (small barrel, 20 gallons)
53|Loom
54|Mat
55|Mattress
56|Pail
57|Painting
58\u201360|Pallet
61|Pedestal
62\u201364|Pegs
65|Pillow
66|Pipe (large cask, 105 gallons)
67|Quilt
68\u201370|Rug (small or medium)
71|Rushes
72|Sack
73|Sconce
74|Screen
75|Sheet
76\u201377|Shelf
78|Shrine
79|Sideboard
80|Sofa
81|Staff, normal
82|Stand
83|Statue
84|Stool, high
85|Stool, normal
86|Table, large
87|Table, long
88|Table, low
89|Table, round
90|Table, small
91|Table, trestle
92|Tapestry
93|Throne
94|Trunk
95|Tub
96|Tun (huge cask, 250 gallons)
97|Urn
98|Wall basin and font
99|Wood billets
00|Workbench""")
RELIGIOUS = T(("d100", "Item"), """01\u201305|Altar
06\u201308|Bells
09\u201311|Brazier
12|Candelabra
13\u201314|Candles
15|Candlesticks
16|Cassocks
17|Chimes
18\u201319|Cloth, altar
20\u201323|Columns or pillars
24|Curtain or tapestry
25|Drum
26\u201327|Font
28\u201329|Gong
30\u201335|Holy or unholy symbol
36\u201337|Holy or unholy writings
38\u201343|Idol
44\u201348|Incense burner
49|Kneeling bench
50\u201353|Lamp
54|Lectern
55|Mosaic
56\u201358|Offertory container
59|Paintings or frescoes
60\u201361|Pews
62|Pipes, musical
63|Prayer rug
64|Pulpit
65|Rail
66\u201369|Robes
70\u201371|Screen
72\u201376|Shrine
77|Side chairs
78\u201379|Stand
80\u201382|Statue
83|Throne
84\u201385|Thurible
86\u201390|Tripod
91\u201397|Vestments
98\u201399|Votive light
00|Whistle""")
MAGE = T(("d100", "Item"), """01\u201303|Alembic
04\u201305|Balance and weights
06\u201309|Beaker
10|Bellows
11\u201314|Book
15\u201316|Bottle
17|Bowl
18|Box
19\u201322|Brazier
23|Cage
24|Candle
25\u201326|Candlestick
27\u201328|Cauldron
29\u201330|Chalk
31\u201332|Crucible
33|Crystal ball
34|Decanter
35|Desk
36|Dish
37\u201340|Flask or jar
41|Funnel
42|Furnace
43\u201344|Herbs
45|Horn
46\u201347|Hourglass
48\u201349|Jug
50|Kettle
51|Ladle
52|Lamp or lantern
53|Lens (concave or convex)
54|Magic circle
55|Mortar and pestle
56|Pan
57\u201358|Parchment
59|Pentacle
60|Pentagram
61|Pipe, smoking
62|Pot
63|Prism
64\u201365|Quill
66\u201368|Retort
69|Rod, mixing or stirring
70\u201372|Scroll
73|Sexton
74\u201375|Skull
76|Spatula
77|Spoon, measuring
78|Stand
79|Stool
80|Stuffed animal
81|Tank (container)
82|Tongs
83|Tripod
84|Tube (container)
85\u201386|Tube (piping)
87|Tweezers
88\u201390|Vial
91|Water clock
92|Wire
93\u201300|Workbench""")
UTENSILS = T(("d100", "Item"), """01|Awl
02|Bandages
03|Basin
04\u201305|Basket
06\u201307|Book
08\u201309|Bottle
10|Bowl
11|Box
12\u201313|Brush
14|Candle
15|Candle snuffer
16|Candlestick
17|Cane or walking stick
18|Case
19|Casket (small)
20\u201321|Coffer
22|Cologne or perfume
23|Comb
24|Cup
25|Decanter
26\u201327|Dish
28|Ear spoon
29|Ewer
30|Flagon, mug, or tankard
31\u201332|Flask or jar
33|Food
34|Fork
35|Grater
36|Grinder
37|Horn, drinking
38|Hourglass
39|Jug or pitcher
40|Kettle
41|Key
42|Knife
43|Knucklebones or dice
44|Ladle
45\u201346|Lamp or lantern
47\u201348|Mirror
49|Needle(s)
50|Oil, cooking
51|Oil, fuel
52|Oil, scented
53|Pan
54\u201355|Parchment
56|Pipe, musical
57|Pipe, smoking
58|Plate, platter, or saucer
59|Pot
60\u201361|Pouch
62|Powder puff
63|Quill
64|Razor
65|Rope
66|Salve or unguent
67\u201368|Scroll
69|Shaker
70|Sifter or strainer
71\u201372|Soap
73|Spigot
74|Spoon
75|Stopper
76\u201377|Statuette or figurine
78\u201379|Thread
80\u201382|Tinderbox (with flint and steel)
83|Towel
84|Tray
85|Trivet or tripod
86|Tureen
87\u201388|Twine
89\u201390|Vase
91\u201392|Vial
93|Washcloth
94|Whetstone
95\u201396|Wig
97\u201398|Wool
99\u201300|Yarn""")

CHAMBER = T(("d20", "Chamber"), """1\u20132|Square, 20 \u00d7 20 ft.\u00b9
3\u20134|Square, 30 \u00d7 30 ft.\u00b9
5\u20136|Square, 40 \u00d7 40 ft.\u00b9
7\u20139|Rectangle, 20 \u00d7 30 ft.\u00b9
10\u201312|Rectangle, 30 \u00d7 40 ft.\u00b9
13\u201314|Rectangle, 40 \u00d7 50 ft.\u00b2
15|Rectangle, 50 \u00d7 80 ft.\u00b2
16|Circle, 30 ft. diameter\u00b9
17|Circle, 50 ft. diameter\u00b2
18|Octagon, 40 \u00d7 40 ft.\u00b2
19|Octagon, 60 \u00d7 60 ft.\u00b2
20|Trapezoid, roughly 40 \u00d7 60 ft.\u00b2""")
CHAMBER_EXITS = T(("d20", "Normal Chamber", "Large Chamber"), """1\u20133|0|0
4\u20135|0|1
6\u20138|1|1
9\u201311|1|2
12\u201313|2|2
14\u201315|2|3
16\u201317|3|3
18|3|4
19|4|5
20|4|6""")
SPELL_POINTS = T(("Class Level", "Spell Points", "Max Spell Level"), """1st|4|1st
2nd|6|1st
3rd|14|2nd
4th|17|2nd
5th|27|3rd
6th|32|3rd
7th|38|4th
8th|44|4th
9th|57|5th
10th|64|5th
11th|73|6th
12th|73|6th
13th|83|7th
14th|83|7th
15th|94|8th
16th|94|8th
17th|107|9th
18th|114|9th
19th|123|9th
20th|133|9th""")

_ENV = ("Monsters", "Challenge Rating (XP)")
FOREST = T(_ENV, """Awakened shrub, baboon, badger, cat, commoner, deer, hyena, owl|0 (10 XP)
Bandit, blood hawk, flying snake, giant rat, giant weasel, guard, kobold, mastiff, poisonous snake, stirge, tribal warrior, twig blight|1/8 (25 XP)
Blink dog, boar, constrictor snake, elk, giant badger, giant bat, giant frog, giant lizard, giant owl, giant poisonous snake, giant wolf spider, goblin, kenku, needle blight, panther, pixie, pseudodragon, sprite, swarm of ravens, winged kobold, wolf|1/4 (50 XP)
Ape, black bear, giant wasp, gnoll, hobgoblin, lizardfolk, orc, satyr, scout, swarm of insects, vine blight, worg|1/2 (100 XP)
Brown bear, bugbear, dire wolf, dryad, faerie dragon (yellow or younger), giant hyena, giant spider, giant toad, goblin boss, half-ogre, harpy, tiger, yuan-ti pureblood|1 (200 XP)
Ankheg, awakened tree, bandit captain, berserker, centaur, druid, ettercap, faerie dragon (green or older), giant boar, giant constrictor snake, giant elk, gnoll pack lord, grick, lizardfolk shaman, ogre, orc Eye of Gruumsh, orog, pegasus, swarm of poisonous snakes, wererat, will-o'-wisp|2 (450 XP)
Displacer beast, green hag, hobgoblin captain, owlbear, phase spider, veteran, werewolf, yuan-ti malison|3 (700 XP)
Banshee, couatl, gnoll fang of Yeenoghu, wereboar, weretiger|4 (1,100 XP)
Gorgon, revenant, shambling mound, troll, unicorn, werebear|5 (1,800 XP)
Giant ape, grick alpha, oni, yuan-ti abomination|7 (2,900 XP)
Young green dragon|8 (3,900 XP)
Treant|9 (5,000 XP)
Guardian naga, young gold dragon|10 (5,900 XP)
Adult green dragon|15 (13,000 XP)
Adult gold dragon|17 (18,000 XP)
Ancient green dragon|22 (30,000 XP)
Ancient gold dragon|24 (36,500 XP)""")
GRASSLAND = T(_ENV, """Cat, commoner, deer, eagle, goat, hyena, jackal, vulture|0 (10 XP)
Blood hawk, flying snake, giant weasel, guard, poisonous snake, stirge, tribal warrior|1/8 (25 XP)
Axe beak, boar, elk, giant poisonous snake, giant wolf spider, goblin, panther (leopard), pteranodon, riding horse, wolf|1/4 (50 XP)
Cockatrice, giant goat, giant wasp, gnoll, hobgoblin, jackalwere, orc, scout, swarm of insects, worg|1/2 (100 XP)
Bugbear, giant eagle, giant hyena, giant vulture, goblin boss, hippogriff, lion, scarecrow, thri-kreen, tiger|1 (200 XP)
Allosaurus, ankheg, centaur, druid, giant boar, giant elk, gnoll pack lord, griffon, ogre, orc Eye of Gruumsh, orog, pegasus, rhinoceros|2 (450 XP)
Ankylosaurus, hobgoblin captain, manticore, phase spider, veteran|3 (700 XP)
Couatl, elephant, gnoll fang of Yeenoghu, wereboar, weretiger|4 (1,100 XP)
Bulette, gorgon, triceratops|5 (1,800 XP)
Chimera, cyclops|6 (2,300 XP)
Tyrannosaurus rex|8 (3,900 XP)
Young gold dragon|10 (5,900 XP)
Adult gold dragon|17 (18,000 XP)
Ancient gold dragon|24 (36,500 XP)""")

BY_CR = [
    ("Challenge 0 (0\u201310 XP)", "Awakened shrub, baboon, badger, bat, cat, commoner, crab, crawling claw, deer, eagle, frog, giant fire beetle, goat, hawk, homunculus, hyena, jackal, lemure, lizard, myconid sprout, octopus, owl, quipper, rat, raven, scorpion, sea horse, shrieker, spider, vulture, weasel"),
    ("Challenge 1/8 (25 XP)", "Blood hawk, camel, cultist, flumph, flying snake, giant crab, giant rat, giant weasel, guard, kobold, manes, mastiff, merfolk, monodrone, mule, noble, poisonous snake, pony, slaad tadpole, stirge, tribal warrior, twig blight"),
    ("Challenge 1/4 (50 XP)", "Aarakocra, acolyte, axe beak, blink dog, boar, bullywug, constrictor snake, draft horse, dretch, drow, duodrone, elk, flying sword, giant badger, giant bat, giant centipede, giant frog, giant lizard, giant owl, giant poisonous snake, giant wolf spider, goblin, grimlock, kenku, kuo-toa, mud mephit, needle blight, panther, pixie, pseudodragon, pteranodon, riding horse, skeleton, smoke mephit, sprite, steam mephit, swarm of bats, swarm of rats, swarm of ravens, troglodyte, violet fungus, winged kobold, wolf, zombie"),
    ("Challenge 1/2 (100 XP)", "Ape, black bear, cockatrice, crocodile, darkmantle, deep gnome, dust mephit, gas spore, giant goat, giant sea horse, giant wasp, gnoll, gray ooze, hobgoblin, ice mephit, jackalwere, lizardfolk, magma mephit, magmin, myconid adult, orc, piercer, reef shark, rust monster, sahuagin, satyr, scout, shadow, swarm of insects, thug, tridrone, vine blight, warhorse, warhorse skeleton, worg"),
    ("Challenge 1 (200 XP)", "Animated armor, brass dragon wyrmling, brown bear, bugbear, copper dragon wyrmling, death dog, dire wolf, dryad, duergar, faerie dragon (young), fire snake, ghoul, giant eagle, giant hyena, giant octopus, giant spider, giant toad, giant vulture, goblin boss, half-ogre, harpy, hippogriff, imp, kuo-toa whip, lion, quadrone, quaggoth spore servant, quasit, scarecrow, specter, spy, swarm of quippers, thri-kreen, tiger, yuan-ti pureblood"),
    ("Challenge 2 (450 XP)", "Allosaurus, ankheg, awakened tree, azer, bandit captain, berserker, black dragon wyrmling, bronze dragon wyrmling, carrion crawler, centaur, cult fanatic, druid, ettercap, faerie dragon (old), gargoyle, gelatinous cube, ghast, giant boar, giant constrictor snake, giant elk, gibbering mouther, githzerai monk, gnoll pack lord, green dragon wyrmling, grick, griffon, hunter shark, intellect devourer, lizardfolk shaman, merrow, mimic, minotaur skeleton, myconid sovereign, nothic, ochre jelly, ogre, ogre zombie, orc Eye of Gruumsh, orog, pegasus, pentadrone, peryton, plesiosaurus, polar bear, poltergeist (specter), priest, quaggoth, rhinoceros, rug of smothering, saber-toothed tiger, sahuagin priestess, sea hag, silver dragon wyrmling, spined devil, swarm of poisonous snakes, wererat, white dragon wyrmling, will-o'-wisp"),
    ("Challenge 3 (700 XP)", "Ankylosaurus, basilisk, bearded devil, blue dragon wyrmling, bugbear chief, displacer beast, doppelganger, giant scorpion, githyanki warrior, gold dragon wyrmling, green hag, grell, hell hound, hobgoblin captain, hook horror, killer whale, knight, kuo-toa monitor, manticore, minotaur, mummy, nightmare, owlbear, phase spider, quaggoth thonot, spectator, veteran, water weird, werewolf, wight, winter wolf, yeti, yuan-ti malison"),
    ("Challenge 4 (1,100 XP)", "Banshee, black pudding, bone naga, chuul, couatl, elephant, ettin, flameskull, ghost, gnoll fang of Yeenoghu, helmed horror, incubus, lamia, lizard king/queen, orc war chief, red dragon wyrmling, sea hag (in coven), shadow demon, succubus, wereboar, weretiger"),
    ("Challenge 5 (1,800 XP)", "Air elemental, barbed devil, barlgura, beholder zombie, bulette, cambion, drow elite warrior, earth elemental, fire elemental, flesh golem, giant crocodile, giant shark, gladiator, gorgon, green hag (in coven), half-red dragon veteran, hill giant, mezzoloth, night hag, otyugh, red slaad, revenant, roper, sahuagin baron, salamander, shambling mound, triceratops, troll, umber hulk, unicorn, vampire spawn, water elemental, werebear, wraith, xorn, young remorhaz"),
    ("Challenge 6 (2,300 XP)", "Chasme, chimera, cyclops, drider, galeb duhr, githzerai zerth, hobgoblin warlord, invisible stalker, kuo-toa archpriest, mage, mammoth, medusa, vrock, wyvern, young brass dragon, young white dragon"),
    ("Challenge 7 (2,900 XP)", "Blue slaad, drow mage, giant ape, grick alpha, mind flayer, night hag (in coven), oni, shield guardian, stone giant, young black dragon, young copper dragon, yuan-ti abomination"),
    ("Challenge 8 (3,900 XP)", "Assassin, chain devil, cloaker, drow priestess of Lolth, fomorian, frost giant, githyanki knight, green slaad, hezrou, hydra, mind flayer arcanist, spirit naga, tyrannosaurus rex, young bronze dragon, young green dragon"),
    ("Challenge 9 (5,000 XP)", "Abominable yeti, bone devil, clay golem, cloud giant, fire giant, glabrezu, gray slaad, nycaloth, treant, young blue dragon, young silver dragon"),
    ("Challenge 10 (5,900 XP)", "Aboleth, death slaad, deva, guardian naga, stone golem, yochlol, young gold dragon, young red dragon"),
    ("Challenge 11 (7,200 XP)", "Behir, dao, djinni, efreeti, gynosphinx, horned devil, marid, remorhaz, roc"),
    ("Challenge 12 (8,400 XP)", "Arcanaloth, archmage, erinyes"),
    ("Challenge 13 (10,000 XP)", "Adult brass dragon, adult white dragon, beholder (not in lair), nalfeshnee, rakshasa, storm giant, ultroloth, vampire, young red shadow dragon"),
    ("Challenge 14 (11,500 XP)", "Adult black dragon, adult copper dragon, beholder (in lair), death tyrant (not in lair), ice devil"),
    ("Challenge 15 (13,000 XP)", "Adult bronze dragon, adult green dragon, death tyrant (in lair), mummy lord (not in lair), purple worm, vampire (spellcaster), vampire (warrior), mummy lord (in lair), planetar"),
    ("Challenge 16 (15,000 XP)", "Adult blue dragon, adult silver dragon, iron golem, marilith"),
    ("Challenge 17 (18,000 XP)", "Adult blue dracolich, adult gold dragon, adult red dragon, androsphinx, death knight, dragon turtle, goristro"),
    ("Challenge 18 (20,000 XP)", "Demilich (not in lair)"),
    ("Challenge 19 (22,000 XP)", "Balor"),
    ("Challenge 20 (25,000 XP)", "Ancient brass dragon, ancient white dragon, demilich (in lair), pit fiend"),
    ("Challenge 21 (33,000 XP)", "Ancient black dragon, ancient copper dragon, lich (not in lair), solar"),
    ("Challenge 22 (41,000 XP)", "Ancient bronze dragon, ancient green dragon, lich (in lair)"),
    ("Challenge 23 (50,000 XP)", "Ancient blue dragon, ancient silver dragon, empyrean, kraken"),
    ("Challenge 24 (62,000 XP)", "Ancient gold dragon, ancient red dragon"),
    ("Challenge 30 (155,000 XP)", "Tarrasque"),
]

DEATH_TRAP = T(("d20", "Purpose"), """1|Antechamber or waiting room for spectators
2\u20138|Guardroom fortified against intruders
9\u201311|Vault for holding important treasures, accessible only by locked or secret door (75 percent chance of being trapped)
12\u201314|Room containing a puzzle that must be solved to bypass a trap or monster
15\u201319|Trap designed to kill or capture creatures
20|Observation room, allowing guards or spectators to observe creatures moving through the dungeon""")
STOCKING = [
    {"head": "Dungeon: Death Trap"}, DEATH_TRAP, {"head": "Dungeon: Lair"}, LAIR, {"head": "Dungeon: Maze"}, MAZE, {"head": "Dungeon: Mine"}, MINE,
    {"head": "Dungeon: Planar Gate"}, PLANAR_GATE, {"head": "Dungeon: Stronghold"}, STRONGHOLD, {"head": "Dungeon: Temple or Shrine"}, TEMPLE,
    {"head": "Dungeon: Tomb"}, TOMB, {"head": "Dungeon: Treasure Vault"}, VAULT, {"head": "General Dungeon Chambers"}, GENERAL,
]

AIR = T(("d100", "Effect"), """01\u201360|Clear and damp
61\u201370|Clear and drafty
71\u201380|Clear but cold
81\u201383|Foggy or misty and cold
84\u201385|Clear, with mist covering floor
86\u201390|Clear and warm
91\u201393|Hazy and humid
94\u201396|Smoky or steamy
97\u201398|Clear, with smoke covering ceiling
99\u201300|Clear and windy""")
ODORS = T(("d100", "Effect"), """01\u201303|Acrid
04\u201305|Chlorine
06\u201339|Dank or moldy
40\u201349|Earthy
50\u201357|Manure
58\u201361|Metallic
62\u201365|Ozone
66\u201370|Putrid
71\u201375|Rotting vegetation
76\u201377|Salty and wet
78\u201382|Smoky
83\u201389|Stale
90\u201395|Sulfurous
96\u201300|Urine""")
