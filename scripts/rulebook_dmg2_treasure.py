"""Treasure tables of DMG chapter 7 typed from the page images (pp. 136-149; the text layer garbles the shaded multi-column tables).
T(header, rows) takes "range|text" lines; rows with more cells use more "|"."""

D = "—"
X = " × "


def T(header, lines):
    return {"table": [list(header)] + [[c.strip() for c in l.split("|")] for l in lines.strip().split("\n")]}


def hoard(coins, rows, cols=("d100", "Gems or Art Objects", "Magic Items")):
    return [T(("", "CP", "SP", "EP", "GP", "PP"), "Coins|" + "|".join(coins)), T(cols, rows)]


IND = [
    ("Individual Treasure: Challenge 0–4", T(("d100", "CP", "SP", "EP", "GP", "PP"), f"""01–30|5d6 (17)|{D}|{D}|{D}|{D}
31–60|{D}|4d6 (14)|{D}|{D}|{D}
61–70|{D}|{D}|3d6 (10)|{D}|{D}
71–95|{D}|{D}|{D}|3d6 (10)|{D}
96–00|{D}|{D}|{D}|{D}|1d6 (3)""")),
    ("Individual Treasure: Challenge 5–10", T(("d100", "CP", "SP", "EP", "GP", "PP"), f"""01–30|4d6{X}100 (1,400)|{D}|1d6{X}10 (35)|{D}|{D}
31–60|{D}|6d6{X}10 (210)|{D}|2d6{X}10 (70)|{D}
61–70|{D}|{D}|3d6{X}10 (105)|2d6{X}10 (70)|{D}
71–95|{D}|{D}|{D}|4d6{X}10 (140)|{D}
96–00|{D}|{D}|{D}|2d6{X}10 (70)|3d6 (10)""")),
    ("Individual Treasure: Challenge 11–16", T(("d100", "CP", "SP", "EP", "GP", "PP"), f"""01–20|{D}|4d6{X}100 (1,400)|{D}|1d6{X}100 (350)|{D}
21–35|{D}|{D}|1d6{X}100 (350)|1d6{X}100 (350)|{D}
36–75|{D}|{D}|{D}|2d6{X}100 (700)|1d6{X}10 (35)
76–00|{D}|{D}|{D}|2d6{X}100 (700)|2d6{X}10 (70)""")),
    ("Individual Treasure: Challenge 17+", T(("d100", "CP", "SP", "EP", "GP", "PP"), f"""01–15|{D}|{D}|2d6{X}1,000 (7,000)|8d6{X}100 (2,800)|{D}
16–55|{D}|{D}|{D}|1d6{X}1,000 (3,500)|1d6{X}100 (350)
56–00|{D}|{D}|{D}|1d6{X}1,000 (3,500)|2d6{X}100 (700)""")),
]


def _g(gems, art, art2=None):
    return gems, art


def hoard_rows(spec):
    """spec: lines "range|gems or art|magic items"."""
    return spec


HOARDS = [
    ("Treasure Hoard: Challenge 0–4", ("6d6 × 100 (2,100)", "3d6 × 100 (1,050)", D, "2d6 × 10 (70)", D), f"""01–06|{D}|{D}
07–16|2d6 (7) 10 gp gems|{D}
17–26|2d4 (5) 25 gp art objects|{D}
27–36|2d6 (7) 50 gp gems|{D}
37–44|2d6 (7) 10 gp gems|Roll 1d6 times on Magic Item Table A.
45–52|2d4 (5) 25 gp art objects|Roll 1d6 times on Magic Item Table A.
53–60|2d6 (7) 50 gp gems|Roll 1d6 times on Magic Item Table A.
61–65|2d6 (7) 10 gp gems|Roll 1d4 times on Magic Item Table B.
66–70|2d4 (5) 25 gp art objects|Roll 1d4 times on Magic Item Table B.
71–75|2d6 (7) 50 gp gems|Roll 1d4 times on Magic Item Table B.
76–78|2d6 (7) 10 gp gems|Roll 1d4 times on Magic Item Table C.
79–80|2d4 (5) 25 gp art objects|Roll 1d4 times on Magic Item Table C.
81–85|2d6 (7) 50 gp gems|Roll 1d4 times on Magic Item Table C.
86–92|2d4 (5) 25 gp art objects|Roll 1d4 times on Magic Item Table F.
93–97|2d6 (7) 50 gp gems|Roll 1d4 times on Magic Item Table F.
98–99|2d4 (5) 25 gp art objects|Roll once on Magic Item Table G.
00|2d6 (7) 50 gp gems|Roll once on Magic Item Table G."""),
    ("Treasure Hoard: Challenge 5–10", ("2d6 × 100 (700)", "2d6 × 1,000 (7,000)", D, "6d6 × 100 (2,100)", "3d6 × 10 (105)"), f"""01–04|{D}|{D}
05–10|2d4 (5) 25 gp art objects|{D}
11–16|3d6 (10) 50 gp gems|{D}
17–22|3d6 (10) 100 gp gems|{D}
23–28|2d4 (5) 250 gp art objects|{D}
29–32|2d4 (5) 25 gp art objects|Roll 1d6 times on Magic Item Table A.
33–36|3d6 (10) 50 gp gems|Roll 1d6 times on Magic Item Table A.
37–40|3d6 (10) 100 gp gems|Roll 1d6 times on Magic Item Table A.
41–44|2d4 (5) 250 gp art objects|Roll 1d6 times on Magic Item Table A.
45–49|2d4 (5) 25 gp art objects|Roll 1d4 times on Magic Item Table B.
50–54|3d6 (10) 50 gp gems|Roll 1d4 times on Magic Item Table B.
55–59|3d6 (10) 100 gp gems|Roll 1d4 times on Magic Item Table B.
60–63|2d4 (5) 250 gp art objects|Roll 1d4 times on Magic Item Table B.
64–66|2d4 (5) 25 gp art objects|Roll 1d4 times on Magic Item Table C.
67–69|3d6 (10) 50 gp gems|Roll 1d4 times on Magic Item Table C.
70–72|3d6 (10) 100 gp gems|Roll 1d4 times on Magic Item Table C.
73–74|2d4 (5) 250 gp art objects|Roll 1d4 times on Magic Item Table C.
75–76|2d4 (5) 25 gp art objects|Roll once on Magic Item Table D.
77–78|3d6 (10) 50 gp gems|Roll once on Magic Item Table D.
79|3d6 (10) 100 gp gems|Roll once on Magic Item Table D.
80|2d4 (5) 250 gp art objects|Roll once on Magic Item Table D.
81–84|2d4 (5) 25 gp art objects|Roll 1d4 times on Magic Item Table F.
85–88|3d6 (10) 50 gp gems|Roll 1d4 times on Magic Item Table F.
89–91|3d6 (10) 100 gp gems|Roll 1d4 times on Magic Item Table F.
92–94|2d4 (5) 250 gp art objects|Roll 1d4 times on Magic Item Table F.
95–96|3d6 (10) 100 gp gems|Roll 1d4 times on Magic Item Table G.
97–98|2d4 (5) 250 gp art objects|Roll 1d4 times on Magic Item Table G.
99|3d6 (10) 100 gp gems|Roll once on Magic Item Table H.
00|2d4 (5) 250 gp art objects|Roll once on Magic Item Table H."""),
    ("Treasure Hoard: Challenge 11–16", (D, D, D, "4d6 × 1,000 (14,000)", "5d6 × 100 (1,750)"), f"""01–03|{D}|{D}
04–06|2d4 (5) 250 gp art objects|{D}
07–09|2d4 (5) 750 gp art objects|{D}
10–12|3d6 (10) 500 gp gems|{D}
13–15|3d6 (10) 1,000 gp gems|{D}
16–19|2d4 (5) 250 gp art objects|Roll 1d4 times on Magic Item Table A and 1d6 times on Magic Item Table B.
20–23|2d4 (5) 750 gp art objects|Roll 1d4 times on Magic Item Table A and 1d6 times on Magic Item Table B.
24–26|3d6 (10) 500 gp gems|Roll 1d4 times on Magic Item Table A and 1d6 times on Magic Item Table B.
27–29|3d6 (10) 1,000 gp gems|Roll 1d4 times on Magic Item Table A and 1d6 times on Magic Item Table B.
30–35|2d4 (5) 250 gp art objects|Roll 1d6 times on Magic Item Table C.
36–40|2d4 (5) 750 gp art objects|Roll 1d6 times on Magic Item Table C.
41–45|3d6 (10) 500 gp gems|Roll 1d6 times on Magic Item Table C.
46–50|3d6 (10) 1,000 gp gems|Roll 1d6 times on Magic Item Table C.
51–54|2d4 (5) 250 gp art objects|Roll 1d4 times on Magic Item Table D.
55–58|2d4 (5) 750 gp art objects|Roll 1d4 times on Magic Item Table D.
59–62|3d6 (10) 500 gp gems|Roll 1d4 times on Magic Item Table D.
63–66|3d6 (10) 1,000 gp gems|Roll 1d4 times on Magic Item Table D.
67–68|2d4 (5) 250 gp art objects|Roll once on Magic Item Table E.
69–70|2d4 (5) 750 gp art objects|Roll once on Magic Item Table E.
71–72|3d6 (10) 500 gp gems|Roll once on Magic Item Table E.
73–74|3d6 (10) 1,000 gp gems|Roll once on Magic Item Table E.
75–76|2d4 (5) 250 gp art objects|Roll once on Magic Item Table F and 1d4 times on Magic Item Table G.
77–78|2d4 (5) 750 gp art objects|Roll once on Magic Item Table F and 1d4 times on Magic Item Table G.
79–80|3d6 (10) 500 gp gems|Roll once on Magic Item Table F and 1d4 times on Magic Item Table G.
81–82|3d6 (10) 1,000 gp gems|Roll once on Magic Item Table F and 1d4 times on Magic Item Table G.
83–85|2d4 (5) 250 gp art objects|Roll 1d4 times on Magic Item Table H.
86–88|2d4 (5) 750 gp art objects|Roll 1d4 times on Magic Item Table H.
89–90|3d6 (10) 500 gp gems|Roll 1d4 times on Magic Item Table H.
91–92|3d6 (10) 1,000 gp gems|Roll 1d4 times on Magic Item Table H.
93–94|2d4 (5) 250 gp art objects|Roll once on Magic Item Table I.
95–96|2d4 (5) 750 gp art objects|Roll once on Magic Item Table I.
97–98|3d6 (10) 500 gp gems|Roll once on Magic Item Table I.
99–00|3d6 (10) 1,000 gp gems|Roll once on Magic Item Table I."""),
    ("Treasure Hoard: Challenge 17+", (D, D, D, "12d6 × 1,000 (42,000)", "8d6 × 1,000 (28,000)"), f"""01–02|{D}|{D}
03–05|3d6 (10) 1,000 gp gems|Roll 1d8 times on Magic Item Table C.
06–08|1d10 (5) 2,500 gp art objects|Roll 1d8 times on Magic Item Table C.
09–11|1d4 (2) 7,500 gp art objects|Roll 1d8 times on Magic Item Table C.
12–14|1d8 (4) 5,000 gp gems|Roll 1d8 times on Magic Item Table C.
15–22|3d6 (10) 1,000 gp gems|Roll 1d6 times on Magic Item Table D.
23–30|1d10 (5) 2,500 gp art objects|Roll 1d6 times on Magic Item Table D.
31–38|1d4 (2) 7,500 gp art objects|Roll 1d6 times on Magic Item Table D.
39–46|1d8 (4) 5,000 gp gems|Roll 1d6 times on Magic Item Table D.
47–52|3d6 (10) 1,000 gp gems|Roll 1d6 times on Magic Item Table E.
53–58|1d10 (5) 2,500 gp art objects|Roll 1d6 times on Magic Item Table E.
59–63|1d4 (2) 7,500 gp art objects|Roll 1d6 times on Magic Item Table E.
64–68|1d8 (4) 5,000 gp gems|Roll 1d6 times on Magic Item Table E.
69|3d6 (10) 1,000 gp gems|Roll 1d4 times on Magic Item Table G.
70|1d10 (5) 2,500 gp art objects|Roll 1d4 times on Magic Item Table G.
71|1d4 (2) 7,500 gp art objects|Roll 1d4 times on Magic Item Table G.
72|1d8 (4) 5,000 gp gems|Roll 1d4 times on Magic Item Table G.
73–74|3d6 (10) 1,000 gp gems|Roll 1d4 times on Magic Item Table H.
75–76|1d10 (5) 2,500 gp art objects|Roll 1d4 times on Magic Item Table H.
77–78|1d4 (2) 7,500 gp art objects|Roll 1d4 times on Magic Item Table H.
79–80|1d8 (4) 5,000 gp gems|Roll 1d4 times on Magic Item Table H.
81–85|3d6 (10) 1,000 gp gems|Roll 1d4 times on Magic Item Table I.
86–90|1d10 (5) 2,500 gp art objects|Roll 1d4 times on Magic Item Table I.
91–95|1d4 (2) 7,500 gp art objects|Roll 1d4 times on Magic Item Table I.
96–00|1d8 (4) 5,000 gp gems|Roll 1d4 times on Magic Item Table I."""),
]


def hoard_parts():
    out = []
    for title, coins, rows in HOARDS:
        out.append({"head": title})
        out.append({"table": [["", "CP", "SP", "EP", "GP", "PP"], ["Coins"] + list(coins)]})
        out.append(T(("d100", "Gems or Art Objects", "Magic Items"), rows))
    return out


def ind_parts():
    out = []
    for title, tab in IND:
        out += [{"head": title}, tab]
    return out


TABLE_C = T(("d100", "Magic Item"), """01–15|Potion of superior healing
16–22|Spell scroll (4th level)
23–27|Ammunition, +2
28–32|Potion of clairvoyance
33–37|Potion of diminution
38–42|Potion of gaseous form
43–47|Potion of frost giant strength
48–52|Potion of stone giant strength
53–57|Potion of heroism
58–62|Potion of invulnerability
63–67|Potion of mind reading
68–72|Spell scroll (5th level)
73–75|Elixir of health
76–78|Oil of etherealness
79–81|Potion of fire giant strength
82–84|Quaal's feather token
85–87|Scroll of protection
88–89|Bag of beans
90–91|Bead of force
92|Chime of opening
93|Decanter of endless water
94|Eyes of minute seeing
95|Folding boat
96|Heward's handy haversack
97|Horseshoes of speed
98|Necklace of fireballs
99|Periapt of health
00|Sending stones""")

TABLE_E = T(("d100", "Magic Item"), """01–30|Spell scroll (8th level)
31–55|Potion of storm giant strength
56–70|Potion of supreme healing
71–85|Spell scroll (9th level)
86–93|Universal solvent
94–98|Arrow of slaying
99–00|Sovereign glue""")

TABLE_H = T(("d100", "Magic Item"), """01–10|Weapon, +3
11–12|Amulet of the planes
13–14|Carpet of flying
15–16|Crystal ball (very rare version)
17–18|Ring of regeneration
19–20|Ring of shooting stars
21–22|Ring of telekinesis
23–24|Robe of scintillating colors
25–26|Robe of stars
27–28|Rod of absorption
29–30|Rod of alertness
31–32|Rod of security
33–34|Rod of the pact keeper, +3
35–36|Scimitar of speed
37–38|Shield, +3
39–40|Staff of fire
41–42|Staff of frost
43–44|Staff of power
45–46|Staff of striking
47–48|Staff of thunder and lightning
49–50|Sword of sharpness
51–52|Wand of polymorph
53–54|Wand of the war mage, +3
55|Adamantine armor (half plate)
56|Adamantine armor (plate)
57|Animated shield
58|Belt of fire giant strength
59|Belt of frost (or stone) giant strength
60|Armor, +1 breastplate
61|Armor of resistance (breastplate)
62|Candle of invocation
63|Armor, +2 chain mail
64|Armor, +2 chain shirt
65|Cloak of arachnida
66|Dancing sword
67|Demon armor
68|Dragon scale mail
69|Dwarven plate
70|Dwarven thrower
71|Efreeti bottle
72|Figurine of wondrous power (obsidian steed)
73|Frost brand
74|Helm of brilliance
75|Horn of Valhalla (bronze)
76|Instrument of the bards (Anstruth harp)
77|Ioun stone (absorption)
78|Ioun stone (agility)
79|Ioun stone (fortitude)
80|Ioun stone (insight)
81|Ioun stone (intellect)
82|Ioun stone (leadership)
83|Ioun stone (strength)
84|Armor, +2 leather
85|Manual of bodily health
86|Manual of gainful exercise
87|Manual of golems
88|Manual of quickness of action
89|Mirror of life trapping
90|Nine lives stealer
91|Oathbow
92|Armor, +2 scale mail
93|Spellguard shield
94|Armor, +1 splint
95|Armor of resistance (splint)
96|Armor, +1 studded leather
97|Armor of resistance (studded leather)
98|Tome of clear thought
99|Tome of leadership and influence
00|Tome of understanding""")

TABLE_I = T(("d100", "Magic Item"), """01–05|Defender
06–10|Hammer of thunderbolts
11–15|Luck blade
16–20|Sword of answering
21–23|Holy avenger
24–26|Ring of djinni summoning
27–29|Ring of invisibility
30–32|Ring of spell turning
33–35|Rod of lordly might
36–38|Staff of the magi
39–41|Vorpal sword
42–43|Belt of cloud giant strength
44–45|Armor, +2 breastplate
46–47|Armor, +3 chain mail
48–49|Armor, +3 chain shirt
50–51|Cloak of invisibility
52–53|Crystal ball (legendary version)
54–55|Armor, +1 half plate
56–57|Iron flask
58–59|Armor, +3 leather
60–61|Armor, +1 plate
62–63|Robe of the archmagi
64–65|Rod of resurrection
66–67|Armor, +1 scale mail
68–69|Scarab of protection
70–71|Armor, +2 splint
72–73|Armor, +2 studded leather
74–75|Well of many worlds
76|Magic armor (roll d12): 1–2 Armor, +2 half plate; 3–4 Armor, +2 plate; 5–6 Armor, +3 studded leather; 7–8 Armor, +3 breastplate; 9–10 Armor, +3 splint; 11 Armor, +3 half plate; 12 Armor, +3 plate
77|Apparatus of Kwalish
78|Armor of invulnerability
79|Belt of storm giant strength
80|Cubic gate
81|Deck of many things
82|Efreeti chain
83|Armor of resistance (half plate)
84|Horn of Valhalla (iron)
85|Instrument of the bards (Ollamh harp)
86|Ioun stone (greater absorption)
87|Ioun stone (mastery)
88|Ioun stone (regeneration)
89|Plate armor of etherealness
90|Plate armor of resistance
91|Ring of air elemental command
92|Ring of earth elemental command
93|Ring of fire elemental command
94|Ring of three wishes
95|Ring of water elemental command
96|Sphere of annihilation
97|Talisman of pure good
98|Talisman of the sphere
99|Talisman of ultimate evil
00|Tome of the stilled tongue""")

# --- Special Features (pp. 142-143)
CREATOR = T(("d20", "Creator or Intended User"), """1|Aberration. The item was created by aberrations in ancient times, possibly for the use of favored humanoid thralls. When seen from the corner of the eye, the item seems to be moving.
2–4|Human. The item was created during the heyday of a fallen human kingdom, or it is tied to a human of legend. It might hold writing in a forgotten tongue or symbols whose significance is lost to the ages.
5|Celestial. The weapon is half the normal weight and inscribed with feathered wings, suns, and other symbols of good. Fiends find the item's presence repulsive.
6|Dragon. This item is made from scales and talons shed by a dragon. Perhaps it incorporates precious metals and gems from the dragon's hoard. It grows slightly warm when within 120 feet of a dragon.
7|Drow. The item is half the normal weight. It is black and inscribed with spiders and webs in honor of Lolth. It might function poorly, or disintegrate, if exposed to sunlight for 1 minute or more.
8–9|Dwarf. The item is durable and has Dwarven runes worked into its design. It might be associated with a clan that would like to see it returned to their ancestral halls.
10|Elemental Air. The item is half the normal weight and feels hollow. If it's made of fabric, it is diaphanous.
11|Elemental Earth. This item might be crafted from stone. Any cloth or leather elements are studded with finely polished rock.
12|Elemental Fire. This item is warm to the touch, and any metal parts are crafted from black iron. Sigils of flames cover its surface. Shades of red and orange are the prominent colors.
13|Elemental Water. Lustrous fish scales replace leather or cloth on this item, and metal portions are instead crafted from seashells and worked coral as hard as any metal.
14–15|Elf. The item is half the normal weight. It is adorned with symbols of nature: leaves, vines, stars, and the like.
16|Fey. The item is exquisitely crafted from the finest materials and glows with a pale radiance in moonlight, shedding dim light in a 5-foot radius. Any metal in the item is silver or mithral, rather than iron or steel.
17|Fiend. The item is made of black iron or horn inscribed with runes, and any cloth or leather components are crafted from the hide of fiends. It is warm to the touch and features leering faces or vile runes engraved on its surface. Celestials find the item's presence repulsive.
18|Giant. The item is larger than normal and was crafted by giants for use by their smaller allies.
19|Gnome. The item is crafted to appear ordinary, and it might look worn. It could also incorporate gears and mechanical components, even if these aren't essential to the item's function.
20|Undead. The item incorporates imagery of death, such as bones and skulls, and it might be crafted from parts of corpses. It feels cold to the touch.""")

HISTORY = T(("d8", "History"), """1|Arcane. This item was created for an ancient order of spellcasters and bears the order's symbol.
2|Bane. This item was created by the foes of a particular culture or kind of creature. If the culture or creatures are still around, they might recognize the item and single out the bearer as an enemy.
3|Heroic. A great hero once wielded this item. Anyone who's familiar with the item's history expects great deeds from the new owner.
4|Ornament. The item was created to honor a special occasion. Inset gemstones, gold or platinum inlays, and gold or silver filigree adorn its surface.
5|Prophecy. The item features in a prophecy: its bearer is destined to play a key role in future events. Someone else who wants to play that role might try to steal the item, or someone who wants to prevent the prophecy from being fulfilled might try to kill the item's bearer.
6|Religious. This item was used in religious ceremonies dedicated to a particular deity. It has holy symbols worked into it. The god's followers might try to persuade its owner to donate it to a temple, steal the item for themselves, or celebrate its use by a cleric or paladin of the same deity.
7|Sinister. This item is linked to a deed of great evil, such as a massacre or an assassination. It might have a name or be closely associated with a villain who used it. Anyone familiar with the item's history is likely to treat it and its owner with suspicion.
8|Symbol of Power. This item was once used as part of royal regalia or as a badge of high office. Its former owner or that person's descendants might desire it, or someone might mistakenly assume its new owner is the item's legitimate inheritor.""")

MINOR = T(("d20", "Minor Property"), """1|Beacon. The bearer can use a bonus action to cause the item to shed bright light in a 10-foot radius and dim light for an additional 10 feet, or to extinguish the light.
2|Compass. The wielder can use an action to learn which way is north.
3|Conscientious. When the bearer of this item contemplates or undertakes a malevolent act, the item enhances pangs of conscience.
4|Delver. While underground, the bearer of this item always knows the item's depth below the surface and the direction to the nearest staircase, ramp, or other path leading upward.
5|Gleaming. This item never gets dirty.
6|Guardian. The item whispers warnings to its bearer, granting a +2 bonus to initiative if the bearer isn't incapacitated.
7|Harmonious. Attuning to this item takes only 1 minute.
8|Hidden Message. A message is hidden somewhere on the item. It might be visible only at a certain time of the year, under the light of one phase of the moon, or in a specific location.
9|Key. The item is used to unlock a container, chamber, vault, or other entryway.
10|Language. The bearer can speak and understand a language of the DM's choice while the item is on the bearer's person.
11|Sentinel. Choose a kind of creature that is an enemy of the item's creator. This item glows faintly when such creatures are within 120 feet of it.
12|Song Craft. Whenever this item is struck or is used to strike a foe, its bearer hears a fragment of an ancient song.
13|Strange Material. The item was created from a material that is bizarre given its purpose. Its durability is unaffected.
14|Temperate. The bearer suffers no harm in temperatures as cold as −20 degrees Fahrenheit or as warm as 120 degrees Fahrenheit.
15|Unbreakable. The item can't be broken. Special means must be used to destroy it.
16|War Leader. The bearer can use an action to cause his or her voice to carry clearly for up to 300 feet until the end of the bearer's next turn.
17|Waterborne. This item floats on water and other liquids. Its bearer has advantage on Strength (Athletics) checks to swim.
18|Wicked. When the bearer is presented with an opportunity to act in a selfish or malevolent way, the item heightens the bearer's urge to do so.
19|Illusion. The item is imbued with illusion magic, allowing its bearer to alter the item's appearance in minor ways. Such alterations don't change how the item is worn, carried, or wielded, and they have no effect on its other magical properties. For example, the wearer could make a red robe appear blue, or make a gold ring look like it's made of ivory. The item reverts to its true appearance when no one is carrying or wearing it.
20|Roll twice, rerolling any additional 20s.""")

QUIRK = T(("d12", "Quirk"), """1|Blissful. While in possession of the item, the bearer feels fortunate and optimistic about what the future holds. Butterflies and other harmless creatures might frolic in the item's presence.
2|Confident. The item helps its bearer feel self-assured.
3|Covetous. The item's bearer becomes obsessed with material wealth.
4|Frail. The item crumbles, frays, chips, or cracks slightly when wielded, worn, or activated. This quirk has no effect on its properties, but if the item has seen much use, it looks decrepit.
5|Hungry. This item's magical properties function only if fresh blood from a humanoid has been applied to it within the past 24 hours. It needs only a drop to activate.
6|Loud. The item makes a loud noise—such as a clang, a shout, or a resonating gong—when used.
7|Metamorphic. The item periodically and randomly alters its appearance in slight ways. The bearer has no control over these minor alterations, which have no effect on the item's use.
8|Muttering. The item grumbles and mutters. A creature who listens carefully to the item might learn something useful.
9|Painful. The bearer experiences a harmless flash of pain when using the item.
10|Possessive. The item demands attunement when first wielded or worn, and it doesn't allow its bearer to attune to other items. (Other items already attuned to the bearer remain so until their attunement ends.)
11|Repulsive. The bearer feels a sense of distaste when in contact with the item, and continues to sense discomfort while bearing it.
12|Slothful. The bearer of this item feels slothful and lethargic. While attuned to the item, the bearer requires 10 hours to finish a long rest.""")

# --- Artifacts (pp. 220-221) and sentient items (p. 214)
MINOR_DETR = T(("d100", "Property"), """01–05|While attuned to the artifact, you have disadvantage on saving throws against spells.
06–10|The first time you touch a gem or piece of jewelry while attuned to this artifact, the value of the gem or jewelry is reduced by half.
11–15|While attuned to the artifact, you are blinded when you are more than 10 feet away from it.
16–20|While attuned to the artifact, you have disadvantage on saving throws against poison.
21–30|While attuned to the artifact, you emit a sour stench noticeable from up to 10 feet away.
31–35|While attuned to the artifact, all holy water within 10 feet of you is destroyed.
36–40|While attuned to the artifact, you are physically ill and have disadvantage on any ability check or saving throw that uses Strength or Constitution.
41–45|While attuned to the artifact, your weight increases by 1d4 × 10 pounds.
46–50|While attuned to the artifact, your appearance changes as the DM decides.
51–55|While attuned to the artifact, you are deafened when you are more than 10 feet away from it.
56–60|While attuned to the artifact, your weight drops by 1d4 × 5 pounds.
61–65|While attuned to the artifact, you can't smell.
66–70|While attuned to the artifact, nonmagical flames are extinguished within 30 feet of you.
71–80|While you are attuned to the artifact, other creatures can't take short or long rests while within 300 feet of you.
81–85|While attuned to the artifact, you deal 1d6 necrotic damage to any plant you touch that isn't a creature.
86–90|While attuned to the artifact, animals within 30 feet of you are hostile toward you.
91–95|While attuned to the artifact, you must eat and drink six times the normal amount each day.
96–00|While attuned to the artifact, your flaw is amplified in a way determined by the DM.""")

MAJOR_DETR = T(("d100", "Property"), """01–05|While you are attuned to the artifact, your body rots over the course of four days, after which the rotting stops. You lose your hair by the end of day 1, finger tips and toe tips by the end of day 2, lips and nose by the end of day 3, and ears by the end of day 4. A regenerate spell restores lost body parts.
06–10|While you are attuned to the artifact, you determine your alignment daily at dawn by rolling a d6 twice. On the first roll, a 1–2 indicates lawful, 3–4 neutral, and 5–6 chaotic. On the second roll, a 1–2 indicates good, 3–4 neutral, and 5–6 evil.
11–15|When you first attune to the artifact, it gives you a quest determined by the DM. You must complete this quest as if affected by the geas spell. Once you complete the quest, you are no longer affected by this property.
16–20|The artifact houses a bodiless life force that is hostile toward you. Each time you use one of the artifact's properties, there is a 50 percent chance that the life force tries to leave the artifact and enter your body. If you fail a DC 20 Charisma saving throw, it succeeds, and you become an NPC under the DM's control until the intruding life force is banished using magic such as the dispel evil and good spell.
21–25|Creatures with a challenge rating of 0, as well as plants that aren't creatures, drop to 0 hit points when within 10 feet of the artifact.
26–30|The artifact imprisons a death slaad (see the Monster Manual). Each time you use one of the artifact's properties as an action, the slaad has a 10 percent chance of escaping, whereupon it appears within 15 feet of you and attacks you.
31–35|While you are attuned to the artifact, creatures of a particular type other than humanoid (as chosen by the DM) are always hostile toward you.
36–40|The artifact dilutes magic potions within 10 feet of it, rendering them nonmagical.
41–45|The artifact erases magic scrolls within 10 feet of it, rendering them nonmagical.
46–50|Before using one of the artifact's properties as an action, you must use a bonus action to draw blood, either from yourself or from a willing or incapacitated creature within your reach, using a piercing or slashing melee weapon. The subject takes 1d4 damage of the appropriate type.
51–60|When you become attuned to the artifact, you gain a form of long-term madness (see chapter 8, "Running the Game").
61–65|You take 4d10 psychic damage when you become attuned to the artifact.
66–70|You take 8d10 psychic damage when you become attuned to the artifact.
71–75|Before you can become attuned to the artifact, you must kill a creature of your alignment.
76–80|When you become attuned to the artifact, one of your ability scores is reduced by 2 at random. A greater restoration spell restores the ability to normal.
81–85|Each time you become attuned to the artifact, you age 3d10 years. You must succeed on a DC 10 Constitution saving throw or die from the shock. If you die, you are instantly transformed into a wight (see the Monster Manual) under the DM's control that is sworn to protect the artifact.
86–90|While attuned to the artifact, you lose the ability to speak.
91–95|While attuned to the artifact, you have vulnerability to all damage.
96–00|When you become attuned to the artifact, there is a 10 percent chance that you attract the attention of a god that sends an avatar to wrest the artifact from you. The avatar has the same alignment as its creator and the statistics of an empyrean (see the Monster Manual). Once it obtains the artifact, the avatar vanishes.""")

COMM = T(("d100", "Communication"), """01–60|The item communicates by transmitting emotion to the creature carrying or wielding it.
61–90|The item can speak, read, and understand one or more languages.
91–00|The item can speak, read, and understand one or more languages. In addition, the item can communicate telepathically with any character that carries or wields it.""")

SENSES = T(("d4", "Senses"), """1|Hearing and normal vision out to 30 feet.
2|Hearing and normal vision out to 60 feet
3|Hearing and normal vision out to 120 feet.
4|Hearing and darkvision out to 120 feet.""")
