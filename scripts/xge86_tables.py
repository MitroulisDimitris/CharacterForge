"""Tables of Xanathar's DM tools (pp. 88-146) typed from the page images (the text copy's tables are jumbled). T(header, "a|b|c" lines)."""

D = "—"


def T(header, lines):
    return {"table": [list(header)] + [[c.strip() for c in l.split("|")] for l in lines.strip().split("\n")]}


def grid(first, cols, rows):
    """rows: "label x x x ..." with " " between cells; "-" is the dash."""
    return {"table": [[first] + list(cols)] + [[r.split(" ")[0]] + [D if c == "-" else c for c in r.split(" ")[1:]] for r in rows.strip().split("\n")]}


SOLO = grid("Character Level", ["6 Characters", "5 Characters", "4 Characters"], """1st 2 2 1
2nd 4 3 2
3rd 5 4 3
4th 6 5 4
5th 9 8 7
6th 10 9 8
7th 11 10 9
8th 12 11 10
9th 13 12 11
10th 14 13 12
11th 15 14 13
12th 17 16 15
13th 18 17 16
14th 19 18 17
15th 20 19 18
16th 21 20 19
17th 22 21 20
18th 22 21 20
19th 23 22 21
20th 24 23 22""")

M1 = grid("Character Level", ["1/8", "1/4", "1/2", "1", "2", "3", "4", "5", "6"], """1st 1:2 1:1 3:1 5:1 - - - - -
2nd 1:3 1:2 1:1 3:1 6:1 - - - -
3rd 1:5 1:2 1:1 2:1 4:1 6:1 - - -
4th 1:8 1:4 1:2 1:1 2:1 4:1 6:1 - -
5th 1:12 1:8 1:4 1:2 1:1 2:1 3:1 5:1 6:1""")
M2 = grid("Character Level", ["1/8", "1/4", "1/2", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], """6th 1:12 1:9 1:5 1:2 1:1 2:1 2:1 4:1 5:1 6:1 - - -
7th 1:12 1:12 1:6 1:3 1:1 1:1 2:1 3:1 4:1 5:1 - - -
8th 1:12 1:12 1:7 1:4 1:2 1:1 2:1 3:1 3:1 4:1 6:1 - -
9th 1:12 1:12 1:8 1:4 1:2 1:1 1:1 2:1 3:1 4:1 5:1 6:1 -
10th 1:12 1:12 1:10 1:5 1:2 1:1 1:1 2:1 2:1 3:1 4:1 5:1 6:1""")
M3 = grid("Character Level", [str(i) for i in range(1, 16)], """11th 1:6 1:3 1:2 1:1 2:1 2:1 2:1 3:1 4:1 5:1 6:1 - - - -
12th 1:8 1:3 1:2 1:1 1:1 2:1 2:1 3:1 3:1 4:1 5:1 6:1 - - -
13th 1:9 1:4 1:2 1:2 1:1 1:1 2:1 2:1 3:1 3:1 4:1 5:1 6:1 - -
14th 1:10 1:4 1:3 1:2 1:1 1:1 2:1 2:1 3:1 3:1 4:1 4:1 5:1 6:1 -
15th 1:12 1:5 1:3 1:2 1:1 1:1 1:1 2:1 2:1 3:1 3:1 4:1 5:1 5:1 6:1""")
M4 = grid("Character Level", [str(i) for i in range(2, 21)], """16th 1:5 1:3 1:2 1:1 1:1 1:1 2:1 2:1 2:1 3:1 4:1 4:1 5:1 5:1 6:1 - - - -
17th 1:7 1:4 1:3 1:2 1:1 1:1 1:1 2:1 2:1 2:1 3:1 3:1 4:1 4:1 5:1 6:1 - - -
18th 1:7 1:5 1:3 1:2 1:1 1:1 1:1 2:1 2:1 2:1 3:1 3:1 4:1 4:1 5:1 6:1 6:1 - -
19th 1:8 1:5 1:3 1:2 1:2 1:1 1:1 1:1 2:1 2:1 2:1 3:1 3:1 4:1 4:1 5:1 6:1 6:1 -
20th 1:9 1:6 1:4 1:2 1:2 1:1 1:1 1:1 1:1 2:1 2:1 2:1 3:1 3:1 4:1 4:1 5:1 5:1 6:1""")
PERSONALITY = T(("d8", "Personality"), """1|Cowardly; looking to surrender
2|Greedy; wants treasure
3|Braggart; makes a show of bravery but runs from danger
4|Fanatic; ready to die fighting
5|Rabble; poorly trained and easily rattled
6|Brave; stands its ground
7|Joker; taunts its enemies
8|Bully; refuses to believe it can lose""")
RELATIONSHIP = T(("d6", "Relationship"), """1|Has a rival; wants one random ally to suffer
2|Is abused by others; hangs back, betrays at first opportunity
3|Is worshiped; allies will die for it
4|Is outcast by group; its allies ignore it
5|Is outcast by choice; cares only for itself
6|Is seen as a bully; its allies want to see it defeated""")
QUICK = grid("Character Level", ["1 Monster", "2 Monsters", "4 Monsters"], """1st 1/4 1/8 -
2nd 1/2 1/4 -
3rd 1/2 1/4 1/8
4th 1 1/2 1/4
5th 2 1 1/2
6th 2 1 1/2
7th 3 1 1/2
8th 3 2 1
9th 4 2 1
10th 4 2 1
11th 4 3 2
12th 5 3 2
13th 6 4 2
14th 6 4 2
15th 7 4 3
16th 7 4 3
17th 8 5 3
18th 8 5 3
19th 9 6 4
20th 10 6 4""")


TRAP_DC = T(("Trap Danger", "Save/Check DC", "Attack Bonus"), """Moderate|10|+5
Dangerous|15|+8
Deadly|20|+12""")
TRAP_DAMAGE = T(("Character Level", "Moderate", "Dangerous", "Deadly"), """1–4|5 (1d10)|11 (2d10)|22 (4d10)
5–10|11 (2d10)|22 (4d10)|55 (10d10)
11–16|22 (4d10)|55 (10d10)|99 (18d10)
17–20|55 (10d10)|99 (18d10)|132 (24d10)""")
TRAP_SPELL = T(("Character Level", "Moderate", "Dangerous", "Deadly"), """1–4|Cantrip|1st|2nd
5–10|1st|3rd|6th
11–16|3rd|6th|9th
17–20|6th|9th|9th + 5th""")
TRAP_XP = T(("Trap Level", "Experience Points"), """1–4|650
5–10|3,850
11–16|11,100
17–20|21,500""")

INGREDIENTS = T(("Item Rarity", "CR Range"), """Common|1–3
Uncommon|4–8
Rare|9–12
Very rare|13–18
Legendary|19+""")
CRAFT_TIME = T(("Item Rarity", "Workweeks*", "Cost*"), """Common|1|50 gp
Uncommon|2|200 gp
Rare|10|2,000 gp
Very rare|25|20,000 gp
Legendary|50|100,000 gp""")
POTION_CREATION = T(("Type", "Time", "Cost"), """Healing|1 day|25 gp
Greater healing|1 workweek|100 gp
Superior healing|3 workweeks|1,000 gp
Supreme healing|4 workweeks|10,000 gp""")
LOOT = T(("DC", "Value"), """10|50 gp, robbery of a struggling merchant
15|100 gp, robbery of a prosperous merchant
20|200 gp, robbery of a noble
25|1,000 gp, robbery of one of the richest figures in town""")
GAMBLING = T(("Result", "Value"), """0 successes|Lose all the money you bet, and accrue a debt equal to that amount.
1 success|Lose half the money you bet.
2 successes|Gain the amount you bet plus half again more.
3 successes|Gain double the amount you bet.""")
PIT = T(("Result", "Value"), """0 successes|Lose your bouts, earning nothing.
1 success|Win 50 gp.
2 successes|Win 100 gp.
3 successes|Win 200 gp.""")
RELIGIOUS = T(("Check Total", "Result"), """1–10|No effect. Your efforts fail to make a lasting impression.
11–20|You earn one favor.
21+|You earn two favors.""")
RELIGIOUS_COMP = T(("d6", "Complication"), """1|You have offended a priest through your words or actions.*
2|Blasphemy is still blasphemy, even if you did it by accident.
3|A secret sect in the temple offers you membership.
4|Another temple tries to recruit you as a spy.*
5|The temple elders implore you to take up a holy quest.
6|You accidentally discover that an important person in the temple is a fiend worshiper.""")
RESEARCH = T(("Check Total", "Outcome"), """1–5|No effect.
6–10|You learn one piece of lore.
11–20|You learn two pieces of lore.
21+|You learn three pieces of lore.""")

SCROLL = T(("Spell Level", "Time", "Cost"), """Cantrip|1 day|15 gp
1st|1 day|25 gp
2nd|3 days|250 gp
3rd|1 workweek|500 gp
4th|2 workweeks|2,500 gp
5th|4 workweeks|5,000 gp
6th|8 workweeks|15,000 gp
7th|16 workweeks|25,000 gp
8th|32 workweeks|50,000 gp
9th|48 workweeks|250,000 gp""")
SCROLL_COMP = T(("d6", "Complication"), """1|You bought up the last of the rare ink used to craft scrolls, angering a wizard in town.
2|The priest of a temple of good accuses you of trafficking in dark magic.*
3|A wizard eager to collect one of your spells in a book presses you to sell the scroll.
4|Due to a strange error in creating the scroll, it is instead a random spell of the same level.
5|The rare parchment you bought for your scroll has a barely visible map on it.
6|A thief attempts to break into your workroom.*""")
BASE_PRICE = T(("Rarity", "Base Price*"), """Common|100 gp
Uncommon|400 gp
Rare|4,000 gp
Very rare|40,000 gp
Legendary|200,000 gp""")
OFFER = T(("Check Total", "Offer"), """1–10|50% of base price
11–20|100% of base price
21+|150% of base price""")
SALE_COMP = T(("d6", "Complication"), """1|Your enemy secretly arranges to buy the item to use it against you.*
2|A thieves' guild, alerted to the sale, attempts to steal your item.*
3|A foe circulates rumors that your item is a fake.*
4|A sorcerer claims your item as a birthright and demands you hand it over.
5|Your item's previous owner, or surviving allies of the owner, vow to retake the item by force.
6|The buyer is murdered before the sale is finalized.*""")
TRAIN_COMP = T(("d6", "Complication"), """1|Your instructor disappears, forcing you to spend one workweek finding a new one.*
2|Your teacher instructs you in rare, archaic methods, which draw comments from others.
3|Your teacher is a spy sent to learn your plans.*
4|Your teacher is a wanted criminal.
5|Your teacher is a cruel taskmaster.
6|Your teacher asks for help dealing with a threat.""")
WAGES = T(("Check Total", "Earnings"), """9 or lower|Poor lifestyle for the week
10–14|Modest lifestyle for the week
15–20|Comfortable lifestyle for the week
21+|Comfortable lifestyle for the week + 25 gp""")
WORK_COMP = T(("d6", "Complication"), """1|A difficult customer or a fight with a coworker reduces the wages you earn by one category.*
2|Your employer's financial difficulties result in your not being paid.*
3|A coworker with ties to an important family in town takes a dislike to you.*
4|Your employer is involved with a dark cult or a criminal enterprise.
5|A crime ring targets your business for extortion.*
6|You gain a reputation for laziness (unjustified or not, as you choose), giving you disadvantage on checks made for this downtime activity for the next six workweeks you devote to it.*""")
PROF = T(("Proficiency", "Items"), """Herbalism kit|Antitoxin, potion of healing
Leatherworker's tools|Leather armor, boots
Smith's tools|Armor, weapons
Weaver's tools|Cloaks, robes""")

MINOR = T(("Level/CR", "Common", "Uncommon", "Rare", "Very Rare", "Legendary"), """1–4|6|2|1|0|0
5–10|10|12|5|1|0
11–16|3|6|9|5|1
17+|0|0|4|9|6
Total|19|20|19|15|7""")
MAJOR = T(("Level/CR", "Uncommon", "Rare", "Very Rare", "Legendary"), """1–4|2|0|0|0
5–10|5|1|0|0
11–16|1|2|2|1
17+|0|1|2|3
Total|8|4|4|4""")
TIER = T(("Character Level", "Minor Items", "Major Items", "All Items"), """1–4|9|2|11
5–10|28|6|34
11–16|24|6|30
17–20|19|6|25
Total|80|20|100""")

BUYING = T(("Check Total", "Items Acquired"), """1–5|Roll 1d6 times on Magic Item Table A.
6–10|Roll 1d4 times on Magic Item Table B.
11–15|Roll 1d4 times on Magic Item Table C.
16–20|Roll 1d4 times on Magic Item Table D.
21–25|Roll 1d4 times on Magic Item Table E.
26–30|Roll 1d4 times on Magic Item Table F.
31–35|Roll 1d4 times on Magic Item Table G.
36–40|Roll 1d4 times on Magic Item Table H.
41+|Roll 1d4 times on Magic Item Table I.""")
PRICE = T(("Rarity", "Asking Price*"), """Common|(1d6 + 1) × 10 gp
Uncommon|1d6 × 100 gp
Rare|2d10 × 1,000 gp
Very rare|(1d4 + 1) × 10,000 gp
Legendary|2d6 × 25,000 gp""")
PURCHASE = T(("d12", "Complication"), """1|The item is a fake, planted by an enemy.*
2|The item is stolen by the party's enemies.*
3|The item is cursed by a god.
4|The item's original owner will kill to reclaim it; the party's enemies spread news of its sale.*
5|The item is at the center of a dark prophecy.
6|The seller is murdered before the sale.*
7|The seller is a devil looking to make a bargain.
8|The item is the key to freeing an evil entity.
9|A third party bids on the item, doubling its price.*
10|The item is an enslaved, intelligent entity.
11|The item is tied to a cult.
12|The party's enemies spread rumors that the item is an artifact of evil.*""")
CAR_L = T(("d8", "Complication"), """1|A pickpocket lifts 1d10 × 5 gp from you.*
2|A bar brawl leaves you with a scar.*
3|You have fuzzy memories of doing something very, very illegal, but can't remember exactly what.
4|You are banned from a tavern after some obnoxious behavior.*
5|After a few drinks, you swore in the town square to pursue a dangerous quest.
6|Surprise! You're married.
7|Streaking naked through the streets seemed like a great idea at the time.
8|Everyone is calling you by some weird, embarrassing nickname, like Puddle Drinker or Bench Slayer, and no one will say why.*""")
CAR_M = T(("d8", "Complication"), """1|You accidentally insulted a guild master, and only a public apology will let you do business with the guild again.*
2|You swore to complete some quest on behalf of a temple or a guild.
3|A social gaffe has made you the talk of the town.*
4|A particularly obnoxious person has taken an intense romantic interest in you.*
5|You have made a foe out of a local spellcaster.*
6|You have been recruited to help run a local festival, play, or similar event.
7|You made a drunken toast that scandalized the locals.
8|You spent an additional 100 gp trying to impress people.""")
CAR_U = T(("d8", "Complication"), """1|A pushy noble family wants to marry off one of their scions to you.*
2|You tripped and fell during a dance, and people can't stop talking about it.
3|You have agreed to take on a noble's debts.
4|You have been challenged to a joust by a knight.*
5|You have made a foe out of a local noble.
6|A boring noble insists you visit each day and listen to long, tedious theories of magic.
7|You have become the target of a variety of embarrassing rumors.*
8|You spent an additional 500 gp trying to impress people.""")

RIVALS = T(("d20", "Rival"), """1|Tax collector who is convinced the characters are dodging fees
2|Politician who is concerned that the characters are causing more trouble than they solve
3|High priest who worries the characters are diminishing the temple's prestige
4|Wizard who blames the characters for some recent troubles
5|Rival adventuring party
6|Bard who loves a scandal enough to spark one
7|Childhood rival or member of a rival clan
8|Scorned sibling or parent
9|Merchant who blames the characters for any business woes
10|Newcomer out to make a mark on the world
11|Sibling or ally of defeated enemy
12|Official seeking to restore a tarnished reputation
13|Deadly foe disguised as a social rival
14|Fiend seeking to tempt the characters to evil
15|Spurned romantic interest
16|Political opportunist seeking a scapegoat
17|Traitorous noble looking to foment a revolution
18|Would-be tyrant who brooks no opposition
19|Exiled noble looking for revenge
20|Corrupt official worried that recent misdeeds will be revealed""")

INDIV = T(("Level Gained", "Lifestyle", "Reward"), """2–4|Modest|75 gp
5–10|Comfortable|150 gp
11–16|Wealthy|550 gp
17–20|Aristocratic|5,500 gp""")
BY_TIER = T(("Magic Item Table", "Available at Tiers", "Point Cost"), """A|1–4|4
B|1–4|4
C|1–4|4
D|2–4|8
E|3–4|8
F|1–4|8
G|2–4|10
H|3–4|10
I|3–4|12""")
POTIONS = T(("Potion of…", "Cost", "Potion of…", "Cost"), """Healing|50 gp|Water breathing|100 gp
Climbing|75 gp|Superior healing|500 gp
Animal friendship|100 gp|Supreme healing|5,000 gp
Greater healing|100 gp|Invisibility|5,000 gp""")
SCROLLS = T(("Spell Level", "Cost", "Spell Level", "Cost"), """Cantrip|25 gp|3rd|300 gp
1st|75 gp|4th|500 gp
2nd|150 gp|5th|1,000 gp""")
