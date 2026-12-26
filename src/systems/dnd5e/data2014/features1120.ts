// What the 2014 classes and their subclasses gain at levels 11-20 (docs/levels-11-20.md, 2026-12-26), all 13 classes.
// Summaries of the book text (PHB, Xanathar's, Tasha's: public/wiki-text-2014.json). Merged into the classes by
// `complete()` in classes.ts, like features610.ts. Earlier features that change with the level: grow.ts.
import type { LevelFeature } from "../data/sorcerer";

const F = (cls: string, level: number, name: string, text: string, uses?: string): LevelFeature => ({ level, name, source: `${cls} ${level}`, text, ...(uses ? { uses } : {}) });
const PB = "PB / Long Rest";
const LONG = "1 / Long Rest";
const SHORT = "1 / Short Rest";

/** Class features, levels 11-20 (ASIs, slots and table numbers come from tables.ts). */
export const CLASS_1120: Record<string, LevelFeature[]> = {
  barbarian: [
    F("Barbarian", 11, "Relentless Rage", "When you drop to 0 HP while raging and don't die outright, make a DC 10 CON save: on a success you drop to 1 HP instead. The DC goes up by 5 each time after the first, and back to 10 after a short or long rest."),
    F("Barbarian", 15, "Persistent Rage", "Your rage ends early only if you fall unconscious or choose to end it."),
    F("Barbarian", 18, "Indomitable Might", "If your total for a STR check is less than your Strength score, use the score instead."),
    F("Barbarian", 20, "Primal Champion", "Your Strength and Constitution scores go up by 4, and their maximum is now 24."),
  ],
  bard: [
    F("Bard", 14, "Magical Secrets (14th)", "Learn two more spells from any class's list, of a level you can cast or cantrips. They count as bard spells and as two of your Spells Known."),
    F("Bard", 18, "Magical Secrets (18th)", "Learn two more spells from any class's list, of a level you can cast or cantrips. They count as bard spells and as two of your Spells Known."),
    F("Bard", 20, "Superior Inspiration", "When you roll initiative with no uses of Bardic Inspiration left, you regain one."),
  ],
  cleric: [],
  druid: [
    F("Druid", 18, "Timeless Body", "You age only 1 year for every 10 years that pass."),
    F("Druid", 18, "Beast Spells", "You can cast many of your druid spells in a Wild Shape form: you can do the somatic and verbal components, but can't provide material ones."),
    F("Druid", 20, "Archdruid", "You can use Wild Shape an unlimited number of times. You can also ignore the verbal and somatic components of your druid spells, and any material components that have no cost and aren't used up, in your own form or a beast's."),
  ],
  fighter: [],
  monk: [
    F("Monk", 13, "Tongue of the Sun and Moon", "You understand all spoken languages, and any creature that understands a language understands what you say."),
    F("Monk", 14, "Diamond Soul", "You're proficient in all saving throws. When you fail a save, you can spend 1 ki to reroll it and take the second result."),
    F("Monk", 15, "Timeless Body", "You suffer none of the frailty of old age and can't be aged magically (you can still die of old age). You need no food or water."),
    F("Monk", 18, "Empty Body", "Action, 4 ki: invisible for 1 minute, with resistance to all damage but force. Or spend 8 ki to cast Astral Projection without material components, for yourself only."),
    F("Monk", 20, "Perfect Self", "When you roll initiative with no ki points left, you regain 4."),
  ],
  paladin: [
    F("Paladin", 11, "Improved Divine Smite", "Whenever you hit a creature with a melee weapon, it takes an extra 1d8 radiant damage (added to your Divine Smite if you use one)."),
    F("Paladin", 14, "Cleansing Touch", "Action: end one spell on yourself or on a willing creature you touch.", "CHA mod / Long Rest (min 1)"),
  ],
  ranger: [
    F("Ranger", 14, "Favored Enemy (14th)", "Choose a third favored enemy, and a language it speaks."),
    F("Ranger", 14, "Vanish", "You can Hide as a Bonus Action, and you can't be tracked by nonmagical means unless you choose to leave a trail."),
    F("Ranger", 18, "Feral Senses", "Not seeing a creature doesn't give you Disadvantage on attacks against it. You know where any invisible creature within 30 ft is, if it isn't hidden from you and you aren't blinded or deafened."),
    F("Ranger", 20, "Foe Slayer", "Once on each of your turns, add your WIS modifier to the attack roll or the damage roll of an attack against one of your favored enemies, before or after the roll but before its effects."),
  ],
  rogue: [
    F("Rogue", 11, "Reliable Talent", "Whenever you make an ability check that uses your Proficiency Bonus, treat a d20 roll of 9 or lower as a 10."),
    F("Rogue", 14, "Blindsense", "If you can hear, you know where any hidden or invisible creature within 10 ft of you is."),
    F("Rogue", 15, "Slippery Mind", "You gain proficiency in WIS saving throws."),
    F("Rogue", 18, "Elusive", "No attack roll has Advantage against you while you aren't incapacitated."),
    F("Rogue", 20, "Stroke of Luck", "Turn a missed attack against a target within range into a hit, or treat the d20 of a failed ability check as a 20.", SHORT),
  ],
  sorcerer: [F("Sorcerer", 20, "Sorcerous Restoration", "You regain 4 spent sorcery points whenever you finish a short rest.")],
  warlock: [
    F("Warlock", 11, "Mystic Arcanum", "Your patron gives you one 6th-level warlock spell you can cast once per long rest without a slot. You get a 7th-level one at 13th level, an 8th-level one at 15th and a 9th-level one at 17th, each with its own use."),
    F("Warlock", 20, "Eldritch Master", "Spend 1 minute entreating your patron to regain all your spent Pact Magic slots.", LONG),
  ],
  wizard: [
    F("Wizard", 18, "Spell Mastery", "Choose a 1st-level and a 2nd-level wizard spell from your spellbook: while you have them prepared, you cast them at their lowest level without a slot. Spend 8 hours in study to exchange one or both."),
    F("Wizard", 20, "Signature Spells", "Choose two 3rd-level wizard spells from your spellbook: they're always prepared, don't count against the spells you prepare, and you can cast each once at 3rd level without a slot, again after a short or long rest."),
  ],
  artificer: [
    F("Artificer", 11, "Spell-Storing Item", "After a long rest, store a 1st- or 2nd-level artificer spell with a 1-action casting time in a simple or martial weapon or a spellcasting focus (it needn't be prepared). A creature holding it can take an action to produce the spell, with your spellcasting modifier.", "2 × INT mod / Long Rest (min 2)"),
    F("Artificer", 14, "Magic Item Savant", "You can attune to up to five magic items at once, and you ignore all class, race, spell and level requirements on attuning to or using a magic item."),
    F("Artificer", 18, "Magic Item Master", "You can attune to up to six magic items at once."),
    F("Artificer", 20, "Soul of Artifice", "+1 to all saving throws for each magic item you're attuned to. Reaction when you drop to 0 HP but aren't killed outright: end one of your infusions to drop to 1 HP instead."),
  ],
};

/** Subclass features, levels 11-20, by class and subclass id. */
export const SUB_1120: Record<string, Record<string, LevelFeature[]>> = {
  barbarian: {
    berserker: [F("Berserker", 14, "Retaliation", "Reaction when a creature within 5 ft damages you: make a melee weapon attack against it.")],
    totemWarrior: [F("Totem Warrior", 14, "Totemic Attunement", "A magical gift from a totem animal while you rage (choose one; it can be an animal you already picked or another).")],
    ancestralGuardian: [F("Ancestral Guardian", 14, "Vengeful Ancestors", "When your Spirit Shield reduces an attack's damage, the attacker takes that much force damage.")],
    stormHerald: [F("Storm Herald", 14, "Raging Storm", "Desert: Reaction when a creature in your aura hits you: it makes a DEX save or takes fire damage equal to half your barbarian level. Sea: Reaction when you hit a creature in your aura: it makes a STR save or falls prone. Tundra: each time your aura activates, one creature in it makes a STR save or its speed is 0 until the start of your next turn.")],
    zealot: [F("Zealot", 14, "Rage beyond Death", "While you rage, 0 HP doesn't knock you unconscious. You still make death saves and take damage as usual, but if you would die from failed ones, you die only when the rage ends, and only if you still have 0 HP.")],
    beast: [F("Beast", 14, "Call the Hunt", "When you enter your rage, choose up to CON mod (min 1) willing creatures within 30 ft: you gain 5 temporary HP for each that accepts, and until the rage ends each can add a d6 to the damage of one attack on each of its turns.", PB)],
    wildMagic: [F("Wild Magic", 14, "Controlled Surge", "When you roll on the Wild Magic table, roll twice and choose which effect happens. If both dice show the same number, choose any effect on the table.")],
  },
  bard: {
    lore: [F("Lore", 14, "Peerless Skill", "When you make an ability check, spend a Bardic Inspiration to add its die, after seeing the roll but before knowing if it succeeds.")],
    valor: [F("Valor", 14, "Battle Magic", "When you use your action to cast a bard spell, you can make one weapon attack as a Bonus Action.")],
    glamour: [F("Glamour", 14, "Unbreakable Majesty", "Bonus Action, 1 minute: the first time each turn a creature attacks you, it makes a CHA save. On a failure it can't attack you this turn and must pick another target or lose the attack; on a success it attacks, but has Disadvantage on saves against your spells on your next turn.", SHORT)],
    swords: [F("Swords", 14, "Master's Flourish", "Whenever you use a Blade Flourish, you can roll a d6 instead of spending a Bardic Inspiration die.")],
    whispers: [F("Whispers", 14, "Shadow Lore", "Action: whisper to a creature within 30 ft that shares a language with you. It makes a WIS save or is charmed for 8 hours (or until you or your allies harm it), sure that you know its darkest secret: it obeys and does you favors, but won't risk its life.", LONG)],
    creation: [F("Creation", 14, "Creative Crescendo", "Performance of Creation can make CHA mod items (min 2) at once: one of the largest size you can make, the rest Small or Tiny. Their gp value is no longer limited.")],
    eloquence: [F("Eloquence", 14, "Infectious Inspiration", "Reaction when a creature within 60 ft succeeds on a roll with your Bardic Inspiration die: give another creature within 60 ft (not you) a die without spending a use.", "CHA mod / Long Rest (min 1)")],
  },
  cleric: {
    knowledge: [F("Knowledge Domain", 17, "Visions of the Past", "Meditate for at least 1 minute (concentration, up to your Wisdom score in minutes) to see the history of an object you hold (its owners, and the most recent big event with it) or of the place around you (events of the last days, up to your Wisdom score).", SHORT)],
    life: [F("Life Domain", 17, "Supreme Healing", "When a spell of yours would roll dice to restore HP, use the highest number possible for each die instead.")],
    light: [F("Light Domain", 17, "Corona of Light", "Action: an aura of sunlight for 1 minute, bright for 60 ft and dim for 30 ft more. Enemies in the bright light have Disadvantage on saves against spells that deal fire or radiant damage.")],
    nature: [F("Nature Domain", 17, "Master of Nature", "While creatures are charmed by your Charm Animals and Plants, Bonus Action: command what each of them does on its next turn.")],
    tempest: [F("Tempest Domain", 17, "Stormborn", "You have a flying speed equal to your walking speed whenever you aren't underground or indoors.")],
    trickery: [F("Trickery Domain", 17, "Improved Duplicity", "Invoke Duplicity makes up to four duplicates instead of one. Bonus Action: move any number of them up to 30 ft, to at most 120 ft away.")],
    war: [F("War Domain", 17, "Avatar of Battle", "Resistance to bludgeoning, piercing and slashing damage from nonmagical weapons.")],
    forge: [F("Forge Domain", 17, "Saint of Forge and Fire", "Immunity to fire damage; in heavy armor, resistance to bludgeoning, piercing and slashing damage from nonmagical attacks.")],
    grave: [F("Grave Domain", 17, "Keeper of Souls", "When an enemy you can see dies within 60 ft, you or a creature within 60 ft regains HP equal to its number of Hit Dice (once until the start of your next turn, not while incapacitated).")],
    order: [F("Order Domain", 17, "Order's Wrath", "When your Divine Strike damages a creature, you can curse it until the start of your next turn (once per turn): the next ally who hits it deals an extra 2d8 psychic damage, and the curse ends.")],
    peace: [F("Peace Domain", 17, "Expansive Bond", "Emboldening Bond and Protective Bond work within 60 ft, and a creature that takes damage for another through Protective Bond has resistance to it.")],
    twilight: [F("Twilight Domain", 17, "Twilight Shroud", "You and your allies have half cover inside the sphere of your Twilight Sanctuary.")],
  },
  druid: {
    land: [F("Circle of the Land", 14, "Nature's Sanctuary", "A beast or plant creature that attacks you makes a WIS save. On a failure it must choose another target or it misses; on a success it's immune to this for 24 hours.")],
    moon: [F("Circle of the Moon", 14, "Thousand Forms", "You can cast Alter Self at will.")],
    dreams: [F("Circle of Dreams", 14, "Walker in Dreams", "When you finish a short rest, cast Dream (you as the messenger), Scrying or Teleportation Circle without a slot or material components. The circle leads to the last place you took a long rest on this plane.", LONG)],
    shepherd: [F("Circle of the Shepherd", 14, "Faithful Summons", "When you drop to 0 HP or are incapacitated against your will, four beasts of CR 2 or lower appear within 20 ft, as Conjure Animals with a 9th-level slot, to protect you for 1 hour without concentration.", LONG)],
    spores: [F("Circle of Spores", 14, "Fungal Body", "You can't be blinded, deafened, frightened or poisoned, and critical hits against you count as normal hits unless you're incapacitated.")],
    stars: [F("Circle of Stars", 14, "Full of Stars", "In your Starry Form, you have resistance to bludgeoning, piercing and slashing damage.")],
    wildfire: [F("Circle of Wildfire", 14, "Blazing Revival", "When you drop to 0 HP and fall unconscious with your wildfire spirit within 120 ft, it can drop to 0 HP: you then regain half your HP and stand up at once.", LONG)],
  },
  fighter: {
    champion: [
      F("Champion", 15, "Superior Critical", "Your weapon attacks score a critical hit on an 18, 19 or 20."),
      F("Champion", 18, "Survivor", "At the start of each of your turns, regain 5 + CON modifier HP if you have half your HP or less, but at least 1."),
    ],
    battleMaster: [
      F("Battle Master", 15, "Relentless", "When you roll initiative with no superiority dice left, you regain one."),
      F("Battle Master", 18, "Improved Combat Superiority (18th)", "Your superiority dice become d12s."),
    ],
    eldritchKnight: [
      F("Eldritch Knight", 15, "Arcane Charge", "When you use Action Surge, teleport up to 30 ft to a space you can see, before or after the additional action."),
      F("Eldritch Knight", 18, "Improved War Magic", "When you use your action to cast a spell, you can make one weapon attack as a Bonus Action."),
    ],
    arcaneArcher: [
      F("Arcane Archer", 15, "Ever-Ready Shot", "When you roll initiative with no uses of Arcane Shot left, you regain one."),
      F("Arcane Archer", 18, "Stronger Arcane Shots", "Your options deal more extra damage: Beguiling, Bursting, Enfeebling, Grasping and Shadow Arrow 4d6, Piercing and Seeking Arrow 2d6, and Banishing Arrow now deals 2d6 force."),
    ],
    cavalier: [
      F("Cavalier", 15, "Ferocious Charger", "Once on each of your turns, if you move at least 10 ft in a straight line and then hit a creature, it makes a STR save (DC 8 + PB + STR) or falls prone."),
      F("Cavalier", 18, "Vigilant Defender", "You get a special reaction on every other creature's turn, only for an opportunity attack (not on a turn when you take your normal reaction)."),
    ],
    samurai: [
      F("Samurai", 15, "Rapid Strike", "Once per turn when you take the Attack action with Advantage against a target, give up the Advantage on that roll to make one more weapon attack against it."),
      F("Samurai", 18, "Strength before Death", "Reaction when damage drops you to 0 HP without killing you outright: take an extra turn at once, before falling unconscious. Damage during it causes death save failures as usual.", LONG),
    ],
    psiWarrior: [
      F("Psi Warrior", 15, "Bulwark of Force", "Bonus Action: up to INT mod creatures (min 1) within 30 ft have half cover for 1 minute or until you're incapacitated. Again after a long rest, or by spending a Psionic Energy die.", LONG),
      F("Psi Warrior", 18, "Telekinetic Master", "Cast Telekinesis without components (INT). On each turn you concentrate on it, make one weapon attack as a Bonus Action. Again after a long rest, or by spending a Psionic Energy die.", LONG),
    ],
    runeKnight: [
      F("Rune Knight", 15, "Master of Runes", "You can invoke each of your runes twice, regained on a short or long rest."),
      F("Rune Knight", 18, "Runic Juggernaut", "Giant's Might's extra damage becomes 1d10, and you can grow to Huge: while you're that size, your reach is 5 ft longer."),
    ],
  },
  monk: {
    openHand: [
      F("Way of the Open Hand", 11, "Tranquility", "At the end of a long rest you gain a Sanctuary effect (save DC 8 + WIS + PB) until the start of your next long rest; it can end early as normal."),
      F("Way of the Open Hand", 17, "Quivering Palm", "When you hit with an unarmed strike, spend 3 ki to set vibrations in the target for your monk level in days. Action, on the same plane: it makes a CON save, dropping to 0 HP on a failure or taking 10d10 necrotic on a success. One creature at a time."),
    ],
    shadow: [
      F("Way of Shadow", 11, "Cloak of Shadows", "Action in dim light or darkness: invisible until you attack, cast a spell or are in bright light."),
      F("Way of Shadow", 17, "Opportunist", "Reaction when a creature within 5 ft is hit by someone else's attack: make a melee attack against it."),
    ],
    fourElements: [
      F("Way of the Four Elements", 11, "Extra Discipline (11th)", "Learn one more elemental discipline, and you may swap one you know; disciplines needing 11th level open now."),
      F("Way of the Four Elements", 17, "Extra Discipline (17th)", "Learn one more elemental discipline, and you may swap one you know; disciplines needing 17th level open now."),
    ],
    drunkenMaster: [
      F("Way of the Drunken Master", 11, "Drunkard's Luck", "When you have Disadvantage on an ability check, attack roll or saving throw, spend 2 ki to cancel it for that roll."),
      F("Way of the Drunken Master", 17, "Intoxicated Frenzy", "Flurry of Blows can make up to three more attacks (five in all), if each one targets a different creature this turn."),
    ],
    kensei: [
      F("Way of the Kensei", 11, "Sharpen the Blade", "Bonus Action: spend up to 3 ki to give a kensei weapon you touch that much bonus to attack and damage rolls for 1 minute (no effect on a magic weapon that already has such a bonus). You also choose a fourth kensei weapon."),
      F("Way of the Kensei", 17, "Unerring Accuracy", "Once on each of your turns, reroll a missed attack with a monk weapon. You also choose a fifth kensei weapon."),
    ],
    sunSoul: [
      F("Way of the Sun Soul", 11, "Searing Sunburst", "Action: hurl an orb up to 150 ft; each creature within 20 ft of the point makes a CON save or takes 2d6 radiant damage. Spend up to 3 ki for +2d6 each. A creature behind total, opaque cover needs no save."),
      F("Way of the Sun Soul", 17, "Sun Shield", "You shed bright light for 30 ft and dim light for 30 ft more (Bonus Action to put it out or light it). Reaction when a creature hits you in melee while it shines: it takes 5 + WIS modifier radiant damage."),
    ],
    mercy: [
      F("Way of Mercy", 11, "Flurry of Healing and Harm", "In a Flurry of Blows, each strike can be replaced with Hand of Healing for no ki, and a strike can use Hand of Harm for no ki (still once per turn)."),
      F("Way of Mercy", 17, "Hand of Ultimate Mercy", "Action, 5 ki: touch a creature that died within the past 24 hours. It returns to life with 4d10 + WIS modifier HP, no longer blinded, deafened, paralyzed, poisoned or stunned.", LONG),
    ],
    astralSelf: [
      F("Way of the Astral Self", 11, "Body of the Astral Self", "With both astral arms and visage summoned, your astral body can appear too. Reaction when you take acid, cold, fire, force, lightning or thunder damage: reduce it by 1d10 + WIS modifier. Once on each of your turns, a hit with the arms deals extra damage equal to your Martial Arts die."),
      F("Way of the Astral Self", 17, "Awakened Astral Self", "Bonus Action, 5 ki: summon arms, visage and body for 10 minutes. Meanwhile you have +2 AC, and Extra Attack makes three attacks if all of them use your astral arms."),
    ],
  },
  paladin: {
    devotion: [
      F("Oath of Devotion", 15, "Purity of Spirit", "You're always under the effects of Protection from Evil and Good."),
      F("Oath of Devotion", 20, "Holy Nimbus", "Action, 1 minute: you shed bright light for 30 ft and dim light for 30 ft more. Enemies that start their turn in the bright light take 10 radiant damage, and you have Advantage on saves against spells cast by fiends or undead.", LONG),
    ],
    ancients: [
      F("Oath of the Ancients", 15, "Undying Sentinel", "When you drop to 0 HP and aren't killed outright, drop to 1 HP instead. You also have none of the drawbacks of old age and can't be aged magically.", LONG),
      F("Oath of the Ancients", 20, "Elder Champion", "Action, 1 minute as a force of nature: regain 10 HP at the start of each of your turns, cast paladin spells with a 1-action casting time as a Bonus Action, and enemies within 10 ft have Disadvantage on saves against your paladin spells and Channel Divinity.", LONG),
    ],
    vengeance: [
      F("Oath of Vengeance", 15, "Soul of Vengeance", "Reaction when a creature under your Vow of Enmity attacks: make a melee weapon attack against it if it's in range."),
      F("Oath of Vengeance", 20, "Avenging Angel", "Action, 1 hour: wings give you a flying speed of 60 ft, and an enemy that first enters or starts its turn within 30 ft makes a WIS save or is frightened of you for 1 minute or until it takes damage. Attacks against it have Advantage.", LONG),
    ],
    conquest: [
      F("Oath of Conquest", 15, "Scornful Rebuke", "A creature that hits you with an attack takes psychic damage equal to your CHA modifier (min 1), unless you're incapacitated."),
      F("Oath of Conquest", 20, "Invincible Conqueror", "Action, 1 minute: resistance to all damage, one more attack when you take the Attack action, and melee weapon critical hits on a 19 or 20.", LONG),
    ],
    redemption: [
      F("Oath of Redemption", 15, "Protective Spirit", "If you end your turn in combat with less than half your HP and aren't incapacitated, regain 1d6 + half your paladin level HP."),
      F("Oath of Redemption", 20, "Emissary of Redemption", "Resistance to all damage from other creatures, and a creature that hits you takes radiant damage equal to half the damage you take. If you attack a creature, cast a spell on it or damage it another way, neither works against it until you finish a long rest."),
    ],
    glory: [
      F("Oath of Glory", 15, "Glorious Defense", "Reaction when you or a creature within 10 ft is hit: add your CHA modifier (min +1) to its AC against that attack. If it now misses, make one weapon attack against the attacker if it's in range.", "CHA mod / Long Rest (min 1)"),
      F("Oath of Glory", 20, "Living Legend", "Bonus Action, 1 minute: Advantage on CHA checks; once on each of your turns a missed weapon attack hits instead; Reaction to reroll a failed save. Again after a long rest, or by spending a 5th-level slot.", LONG),
    ],
    watchers: [
      F("Oath of the Watchers", 15, "Vigilant Rebuke", "Reaction when you or a creature within 30 ft succeeds on an INT, WIS or CHA save: the creature that forced it takes 2d8 + CHA modifier force damage."),
      F("Oath of the Watchers", 20, "Mortal Bulwark", "Bonus Action, 1 minute: truesight 120 ft; Advantage on attacks against aberrations, celestials, elementals, fey and fiends; and a creature you hit makes a CHA save or is banished to its native plane. Again after a long rest, or by spending a 5th-level slot.", LONG),
    ],
  },
  ranger: {
    hunter: [
      F("Hunter", 11, "Multiattack", "Choose one: Volley (Action: a ranged attack against any number of creatures within 10 ft of a point in range) or Whirlwind Attack (Action: a melee attack against any number of creatures within 5 ft of you)."),
      F("Hunter", 15, "Superior Hunter's Defense", "Choose one: Evasion, Stand Against the Tide or Uncanny Dodge."),
    ],
    beastMaster: [
      F("Beast Master", 11, "Bestial Fury", "When you command your companion to use the Attack action, it can make two attacks."),
      F("Beast Master", 15, "Share Spells", "A spell you cast on yourself can also affect your companion if it's within 30 ft."),
    ],
    gloomStalker: [
      F("Gloom Stalker", 11, "Stalker's Flurry", "Once on each of your turns when you miss with a weapon attack, make another weapon attack as part of the same action."),
      F("Gloom Stalker", 15, "Shadowy Dodge", "Reaction when a creature attacks you without Advantage: give the roll Disadvantage, before knowing the outcome."),
    ],
    horizonWalker: [
      F("Horizon Walker", 11, "Distant Strike", "When you take the Attack action, teleport up to 10 ft before each attack. If you attack at least two different creatures, make one more attack against a third."),
      F("Horizon Walker", 15, "Spectral Defense", "Reaction when an attack damages you: resistance to all of that attack's damage this turn."),
    ],
    monsterSlayer: [
      F("Monster Slayer", 11, "Magic-User's Nemesis", "Reaction when a creature within 60 ft casts a spell or teleports: it makes a WIS save or its spell or teleport fails and is wasted.", SHORT),
      F("Monster Slayer", 15, "Slayer's Counter", "Reaction when the target of your Slayer's Prey forces you to make a save: make one weapon attack against it first. If it hits, your save succeeds."),
    ],
    feyWanderer: [
      F("Fey Wanderer", 11, "Fey Reinforcements", "You know Summon Fey (it doesn't count against your spells known) and need no material component for it. You can cast it without concentration; it then lasts 1 minute."),
      F("Fey Wanderer", 15, "Misty Wanderer", "Cast Misty Step without a slot. Whenever you cast it, you can bring along a willing creature within 5 ft.", "WIS mod / Long Rest (min 1)"),
    ],
    swarmkeeper: [
      F("Swarmkeeper", 11, "Mighty Swarm", "Gathered Swarm deals 1d8; a creature it moves can also be knocked prone; and when it moves you, you have half cover until the start of your next turn."),
      F("Swarmkeeper", 15, "Swarming Dispersal", "Reaction when you take damage: resistance to it, and you teleport up to 30 ft to a space you can see.", PB),
    ],
  },
  rogue: {
    thief: [
      F("Thief", 13, "Use Magic Device", "You ignore all class, race and level requirements on using magic items."),
      F("Thief", 17, "Thief's Reflexes", "Take two turns in the first round of any combat: at your initiative, and at your initiative minus 10. Not when you're surprised."),
    ],
    assassin: [
      F("Assassin", 13, "Impostor", "After 3 hours studying a person's speech, handwriting and behavior, you can mimic them unerringly. You have Advantage on CHA (Deception) checks to avoid detection."),
      F("Assassin", 17, "Death Strike", "When you hit a surprised creature, it makes a CON save (DC 8 + DEX + PB) or takes double damage from the attack."),
    ],
    arcaneTrickster: [
      F("Arcane Trickster", 13, "Versatile Trickster", "Bonus Action: choose a creature within 5 ft of your Mage Hand. You have Advantage on attacks against it until the end of the turn."),
      F("Arcane Trickster", 17, "Spell Thief", "Reaction right after a creature casts a spell that targets or includes you: it makes a save with its spellcasting ability. On a failure the spell has no effect on you, and for 8 hours you know it (if it's of a level you can cast) and the creature can't cast it.", LONG),
    ],
    inquisitive: [
      F("Inquisitive", 13, "Unerring Eye", "Action: sense illusions, shapechangers out of their true form and other deceptive magic within 30 ft, but not what is hidden.", "WIS mod / Long Rest (min 1)"),
      F("Inquisitive", 17, "Eye for Weakness", "While Insightful Fighting applies to a creature, your Sneak Attack against it deals 3d6 more damage."),
    ],
    mastermind: [
      F("Mastermind", 13, "Misdirection", "Reaction when you're attacked while a creature within 5 ft gives you cover against it: the attack targets that creature instead."),
      F("Mastermind", 17, "Soul of Deceit", "Your thoughts can't be read unless you allow it, and you can present false ones (Deception against the reader's Insight). Magic says you're truthful if you choose, and can't force you to tell the truth."),
    ],
    scout: [
      F("Scout", 13, "Ambush Master", "Advantage on initiative rolls. Attacks against the first creature you hit in the first round have Advantage until the start of your next turn."),
      F("Scout", 17, "Sudden Strike", "When you take the Attack action, make one more attack as a Bonus Action. It can use Sneak Attack even if you already did this turn, but not against the same target."),
    ],
    swashbuckler: [
      F("Swashbuckler", 13, "Elegant Maneuver", "Bonus Action: Advantage on your next DEX (Acrobatics) or STR (Athletics) check this turn."),
      F("Swashbuckler", 17, "Master Duelist", "When you miss with an attack roll, roll it again with Advantage.", SHORT),
    ],
    phantom: [
      F("Phantom", 13, "Ghost Walk", "Bonus Action, 10 minutes as a specter: a flying speed of 10 ft with hover, attacks against you have Disadvantage, and you move through creatures and objects as difficult terrain (1d10 force if you end your turn inside one). Again after a long rest, or by destroying a soul trinket.", LONG),
      F("Phantom", 17, "Death's Friend", "Wails from the Grave can hurt both the first and the second creature. At the end of a long rest, a soul trinket appears in your hand if you have none."),
    ],
    soulknife: [
      F("Soulknife", 13, "Psychic Veil", "Action: you and what you carry become invisible for 1 hour, or until you deal damage or force a save. Again after a long rest, or by spending a Psionic Energy die.", LONG),
      F("Soulknife", 17, "Rend Mind", "When your Psychic Blades deal Sneak Attack damage, the target makes a WIS save (DC 8 + PB + DEX) or is stunned for 1 minute, with a new save at the end of each of its turns. Again after a long rest, or by spending three Psionic Energy dice.", LONG),
    ],
  },
  sorcerer: {
    draconic: [
      F("Draconic Bloodline", 14, "Dragon Wings", "Bonus Action: sprout wings that give you a flying speed equal to your current speed, until you dismiss them (Bonus Action). Not in armor that isn't made for them."),
      F("Draconic Bloodline", 18, "Draconic Presence", "Action, 5 sorcery points: a 60-ft aura of awe or fear for 1 minute (concentration). Hostile creatures that start their turn in it make a WIS save or are charmed (awe) or frightened (fear) until it ends; one that succeeds is immune for 24 hours."),
    ],
    wild: [
      F("Wild Magic", 14, "Controlled Chaos", "When you roll on the Wild Magic Surge table, roll twice and use either number."),
      F("Wild Magic", 18, "Spell Bombardment", "Once per turn when you roll the highest number on any of a spell's damage dice, roll one of those dice again and add it."),
    ],
    divineSoul: [
      F("Divine Soul", 14, "Otherworldly Wings", "Bonus Action: spectral wings give you a flying speed of 30 ft until you're incapacitated or dismiss them (Bonus Action)."),
      F("Divine Soul", 18, "Unearthly Recovery", "Bonus Action when you have fewer than half your HP: regain HP equal to half your maximum.", LONG),
    ],
    shadow: [
      F("Shadow Magic", 14, "Shadow Walk", "Bonus Action in dim light or darkness: teleport up to 120 ft to another dim or dark space you can see."),
      F("Shadow Magic", 18, "Umbral Form", "Bonus Action, 6 sorcery points: a shadowy form for 1 minute, with resistance to all damage except force and radiant; you move through creatures and objects as difficult terrain (5 force damage if you end your turn inside an object)."),
    ],
    storm: [
      F("Storm Sorcery", 14, "Storm's Fury", "Reaction when a melee attack hits you: the attacker takes lightning damage equal to your sorcerer level and makes a STR save or is pushed up to 20 ft away."),
      F("Storm Sorcery", 18, "Wind Soul", "Immunity to lightning and thunder damage, and a flying speed of 60 ft. Action (once per short rest): lower it to 30 ft for 1 hour to give 3 + CHA mod creatures within 30 ft a flying speed of 30 ft for that hour."),
    ],
    aberrant: [
      F("Aberrant Mind", 14, "Revelation in Flesh", "Bonus Action: spend sorcery points for one benefit each, for 10 minutes: see invisible creatures within 60 ft; fly at your walking speed with hover; swim at twice your walking speed and breathe underwater; or a pliable body that moves through 1-inch gaps and escapes nonmagical restraints or a grapple for 5 ft of movement."),
      F("Aberrant Mind", 18, "Warping Implosion", "Action: teleport up to 120 ft to a space you can see. Creatures within 30 ft of the space you left make a STR save: 3d10 force damage and pulled toward it, or half damage and not pulled. Again after a long rest, or for 5 sorcery points.", LONG),
    ],
    clockwork: [
      F("Clockwork Soul", 14, "Trance of Order", "Bonus Action, 1 minute: attacks against you can't have Advantage, and you treat a d20 roll of 9 or lower on attacks, checks and saves as a 10. Again after a long rest, or for 5 sorcery points.", LONG),
      F("Clockwork Soul", 18, "Clockwork Cavalcade", "Action: spirits of order in a 30-ft cube restore up to 100 HP divided among creatures you choose, repair damaged objects, and end every spell of 6th level or lower on creatures and objects you choose. Again after a long rest, or for 7 sorcery points.", LONG),
    ],
  },
  warlock: {
    archfey: [F("The Archfey", 14, "Dark Delirium", "Action: a creature within 60 ft makes a WIS save or is charmed or frightened by you (your choice), lost in an illusory realm where it sees and hears only itself, you and the illusion. Lasts 1 minute (concentration) or until it takes damage.", SHORT)],
    fiend: [F("The Fiend", 14, "Hurl through Hell", "When you hit a creature, send it through the lower planes until the end of your next turn. When it returns, it takes 10d10 psychic damage if it isn't a fiend.", LONG)],
    greatOldOne: [F("The Great Old One", 14, "Create Thrall", "Action: touch an incapacitated humanoid to charm it until Remove Curse is cast on it, the charm is removed, or you use this again. You can speak telepathically with it on the same plane.")],
    celestial: [F("The Celestial", 14, "Searing Vengeance", "When you would make a death save at the start of your turn, regain half your maximum HP instead and stand up if you choose. Creatures you choose within 30 ft take 2d8 + CHA modifier radiant damage and are blinded until the end of the turn.", LONG)],
    hexblade: [F("The Hexblade", 14, "Master of Hexes", "When the creature under your Hexblade's Curse dies, you can move the curse to another creature you can see within 30 ft, if you aren't incapacitated. You don't regain HP from that death.")],
    fathomless: [F("The Fathomless", 14, "Fathomless Plunge", "Action: teleport yourself and up to five willing creatures within 30 ft up to 1 mile, into or within 30 ft of a body of water you've seen (pond size or larger).", SHORT)],
    genie: [F("The Genie", 14, "Limited Wish", "Action: ask your vessel for the effect of any class's spell of 6th level or lower with a 1-action casting time. It simply happens, with no requirements or components. Again after 1d4 long rests.", LONG)],
  },
  wizard: {
    abjuration: [F("School of Abjuration", 14, "Spell Resistance", "Advantage on saves against spells, and resistance to the damage of spells.")],
    conjuration: [F("School of Conjuration", 14, "Durable Summons", "Creatures you summon or create with a conjuration spell have 30 temporary HP.")],
    divination: [F("School of Divination", 14, "Greater Portent", "You roll three d20s for Portent instead of two.")],
    enchantment: [F("School of Enchantment", 14, "Alter Memories", "When you charm creatures with an enchantment spell, one of them can stay unaware of it. Once before the spell ends, Action: it makes an INT save or forgets up to 1 + CHA mod hours (min 1) of the time it spent charmed.")],
    evocation: [F("School of Evocation", 14, "Overchannel", "A damaging wizard spell of 5th level or lower can deal its maximum damage. The first time each long rest is free; the next time you take 2d12 necrotic damage per spell level, and 1d12 more per level each further time. Resistance and immunity don't help.")],
    illusion: [F("School of Illusion", 14, "Illusory Reality", "Bonus Action while an illusion spell of 1st level or higher is ongoing: one inanimate, nonmagical object in it becomes real for 1 minute. It can't deal damage or harm anyone directly.")],
    necromancy: [F("School of Necromancy", 14, "Command Undead", "Action: an undead within 60 ft makes a CHA save or obeys you until you use this again (on a success, you can't use this on it again). INT 8 or higher gives it Advantage; INT 12 or higher, a new save every hour.")],
    transmutation: [F("School of Transmutation", 14, "Master Transmuter", "Action: use up your transmuter's stone (remade after a long rest) for one effect: transmute an object up to a 5-ft cube; heal a creature fully and remove its curses, diseases and poisons; cast Raise Dead without a slot; or make a creature look 3d10 years younger.")],
    warMagic: [F("War Magic", 14, "Deflecting Shroud", "When you use Arcane Deflection, up to three creatures of your choice within 60 ft each take force damage equal to half your wizard level.")],
    bladesinging: [F("Bladesinging", 14, "Song of Victory", "While your Bladesong is active, add your INT modifier (min +1) to the damage of your melee weapon attacks.")],
    scribes: [F("Order of Scribes", 14, "One with the Word", "Advantage on INT (Arcana) checks while your book is on you. Reaction when you take damage while its mind is manifested: dismiss it to prevent all of it, then the book loses spells with 3d6 combined levels for 1d6 long rests (if it hasn't enough, you drop to 0 HP).", LONG)],
  },
  artificer: {
    alchemist: [F("Alchemist", 15, "Chemical Mastery", "Resistance to acid and poison damage, and immunity to being poisoned. Cast Greater Restoration and Heal without a slot, preparing them or material components, using alchemist's supplies (each once per long rest).")],
    armorer: [F("Armorer", 15, "Perfected Armor", "Guardian: Reaction when a Huge or smaller creature ends its turn within 30 ft (PB times per long rest): STR save or it's pulled up to 30 ft toward you, and you can hit it if it lands within 5 ft. Infiltrator: a creature your Lightning Launcher damages has Disadvantage attacking you until your next turn, and the next attack against it has Advantage and deals 1d6 more lightning damage.")],
    artillerist: [F("Artillerist", 15, "Fortified Position", "You and your allies have half cover within 10 ft of your cannons, and you can have two at once: create both with the same action (each takes its own slot) and activate both with one Bonus Action.")],
    battleSmith: [F("Battle Smith", 15, "Improved Defender", "Arcane Jolt's damage and healing become 4d6. Your steel defender gains +2 AC, and its Deflect Attack deals 1d4 + INT modifier force damage to the attacker.")],
  },
};
