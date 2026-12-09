"""Tables of Tasha's DM tools typed from the page images (the text copy's tables are jumbled). T(header, "a|b|c" lines)."""
from xge86_tables import T, grid  # noqa: F401

ASI = "Ability Score Improvement"
EXPERT = T(("Level", "Proficiency Bonus", "Features"), """1st|+2|Bonus Proficiencies, Helpful
2nd|+2|Cunning Action
3rd|+2|Expertise
4th|+2|Ability Score Improvement
5th|+3|—
6th|+3|Coordinated Strike
7th|+3|Evasion
8th|+3|Ability Score Improvement
9th|+4|—
10th|+4|Ability Score Improvement
11th|+4|Inspiring Help (1d6)
12th|+4|Ability Score Improvement
13th|+5|—
14th|+5|Reliable Talent
15th|+5|Expertise
16th|+5|Ability Score Improvement
17th|+6|—
18th|+6|Sharp Mind
19th|+6|Ability Score Improvement
20th|+6|Inspiring Help (2d6)""")
SPELLCASTER = T(("Level", "Proficiency Bonus", "Features", "Cantrips Known", "Spells Known", "1st", "2nd", "3rd", "4th", "5th"), """1st|+2|Bonus Proficiencies, Spellcasting|2|1|2|—|—|—|—
2nd|+2|—|2|2|2|—|—|—|—
3rd|+2|—|2|3|3|—|—|—|—
4th|+2|Ability Score Improvement|3|3|3|—|—|—|—
5th|+3|—|3|4|4|2|—|—|—
6th|+3|Potent Cantrips|3|4|4|2|—|—|—
7th|+3|—|3|5|4|3|—|—|—
8th|+3|Ability Score Improvement|3|5|4|3|—|—|—
9th|+4|—|3|6|4|3|2|—|—
10th|+4|—|4|6|4|3|2|—|—
11th|+4|—|4|7|4|3|3|—|—
12th|+4|Ability Score Improvement|4|7|4|3|3|—|—
13th|+5|—|4|8|4|3|3|1|—
14th|+5|Empowered Spells|4|8|4|3|3|1|—
15th|+5|—|4|9|4|3|3|2|—
16th|+5|Ability Score Improvement|4|9|4|3|3|2|—
17th|+6|—|4|10|4|3|3|3|1
18th|+6|Ability Score Improvement|4|10|4|3|3|3|1
19th|+6|—|4|11|4|3|3|3|2
20th|+6|Focused Casting|4|11|4|3|3|3|2""")
SPELLCASTING_ROLES = T(("Role", "Spell List", "Ability"), """Mage|Wizard|Intelligence
Healer|Cleric and Druid|Wisdom
Prodigy|Bard and Warlock|Charisma""")
WARRIOR = T(("Level", "Proficiency Bonus", "Features"), """1st|+2|Bonus Proficiencies, Martial Role
2nd|+2|Second Wind (1 use)
3rd|+2|Improved Critical
4th|+2|Ability Score Improvement
5th|+3|—
6th|+3|Extra Attack (1 extra)
7th|+3|Battle Readiness
8th|+3|Ability Score Improvement
9th|+4|—
10th|+4|Improved Defense
11th|+4|Indomitable (1 use)
12th|+4|Ability Score Improvement
13th|+5|—
14th|+5|Ability Score Improvement
15th|+5|Extra Attack (2 extra)
16th|+5|Ability Score Improvement
17th|+6|—
18th|+6|Indomitable (2 uses)
19th|+6|Ability Score Improvement
20th|+6|Second Wind (2 uses)""")


CREATURE_PAINTINGS = T(("Painting", "Number", "Letter"), """Gnolls|3|O
Werewolf|1|W
Kobolds|5|L
Beholder|1|B
Gelatinous Cubes|2|E
Dragons|3|A
Trolls|2|R""")
SKELETON_KEYS = T(("Lock", "Key"), """Bat|Three teeth
Snake|Five teeth
Spider|Six teeth
Wolf|Four teeth""")
GEM_INVENTORY = T(("Gem", "Amount", "Letter"), """Amber|9|I
Amethyst|14|N
Citrine|8|H
Garnet|5|E
Jade|18|R
Onyx|16|P
Quartz|1|A
Ruby|12|L
Sapphire|13|M""")
PASSWORDS = T(("Number Provided", "Response Required"), """One|Three
Two|Three
Three|Five
Four|Four
Five|Four
Six|Three
Eight|Five
Nine|Four
Eleven|Six
Thirteen|Eight""")
REMEMBERED_NAMES = T(("Alcove", "Name", "Letter"), """1|Sam|S
2|Delia|E
3|Fifi|F
4|Tobias|I
5|Johana|N
6|Alexia|A""")
MENU_ITEMS = T(("Item", "Price"), """Corn and lentil soup|12 cp
Rabbit stew|1 cp
Ale and cheese pastry|7 cp
Brandied ham and carrots|9 cp
Grilled fish and carrots|6 cp
Seared boar and potatoes|3 cp
Dragonfire mead|11 cp""")
MENU_SOLUTION = T(("Item (Price)", "Letter"), """Ale and cheese pastry (7 cp)|C (7th letter)
Brandied ham and carrots (9 cp)|H (9th letter)
Corn and lentil soup (12 cp)|I (12th letter)
Dragonfire mead (11 cp)|M (11th letter)
Grilled fish and carrots (6 cp)|E (6th letter)
Rabbit stew (1 cp)|R (1st letter)
Seared boar and potatoes (3 cp)|A (3rd letter)""")
EXACT_CHANGE = T(("", "", ""), """6|1|8
7|5|3
2|9|4""")
