// What the 2014 classes and their subclasses gain at levels 6-10 (tasks 7-17 of docs/levels-6-10.md, 2026-12-03),
// for Cleric, Druid, Fighter, Monk, Paladin, Ranger, Rogue, Sorcerer, Warlock, Wizard and Artificer (Barbarian and Bard
// are in levels.ts / subclasses.ts). Summaries of the book text (PHB, Xanathar's, Tasha's; pages in the doc). Merged
// into the classes by `complete()` in classes.ts. Numbers that grow with level use `dyn` (shown first).
import type { LevelFeature, Subclass } from "../data/sorcerer";
import { TABLES } from "./tables";

const F = (cls: string, level: number, name: string, text: string, o: Partial<LevelFeature> = {}): LevelFeature => ({ level, name, source: `${cls} ${level}`, text, ...o });
/** A Tasha's optional feature (shown only when Tasha's is allowed). */
const T = (cls: string, level: number, name: string, text: string, o: Partial<LevelFeature> = {}): LevelFeature => F(cls, level, name, text, { book: "TCE", source: `${cls} ${level} (Tasha's optional)`, ...o });
const PB = "PB / Long Rest";
const EXTRA_ATTACK = "You attack twice, instead of once, when you take the Attack action on your turn.";
const EVASION = "When an effect lets you make a DEX save to take half damage, you take no damage on a success and half on a failure.";

/** Class features, levels 6-10 (ASIs, slots and table numbers come from tables.ts). */
export const CLASS_610: Record<string, LevelFeature[]> = {
  cleric: [
    F("Cleric", 10, "Divine Intervention", "Action: describe the help you need and roll d100; on a roll equal to or lower than your cleric level, your god intervenes (the DM chooses how). If it does, you can't use this again for 7 days; otherwise, after a long rest.", { uses: "1 / Long Rest" }),
    T("Cleric", 8, "Blessed Strikes", "Instead of your domain's Divine Strike or Potent Spellcasting (your DM's call): when a creature takes damage from your cantrip or weapon attack, it takes an extra 1d8 radiant, once per turn."),
  ],
  druid: [],
  fighter: [F("Fighter", 9, "Indomitable", "Reroll a saving throw you fail; you must use the new roll.", { uses: "1 / Long Rest" })],
  monk: [
    F("Monk", 6, "Ki-Empowered Strikes", "Your unarmed strikes count as magical against resistance and immunity to nonmagical attacks."),
    F("Monk", 7, "Evasion", EVASION),
    F("Monk", 7, "Stillness of Mind", "Action: end one effect on yourself that makes you charmed or frightened."),
    F("Monk", 9, "Unarmored Movement Improvement", "On your turn you can move along vertical surfaces and across liquids without falling during the move."),
    F("Monk", 10, "Purity of Body", "You're immune to disease and poison."),
  ],
  paladin: [
    F("Paladin", 6, "Aura of Protection", "You and friendly creatures within 10 ft add your CHA modifier (minimum +1) to saving throws while you're conscious."),
    F("Paladin", 10, "Aura of Courage", "You and friendly creatures within 10 ft can't be frightened while you're conscious."),
  ],
  ranger: [
    F("Ranger", 8, "Land's Stride", "Nonmagical difficult terrain costs no extra movement; nonmagical plants don't slow or hurt you; Advantage on saves against magically grown plants that impede movement (like Entangle)."),
    F("Ranger", 10, "Hide in Plain Sight", "Spend 1 minute making camouflage from mud, plants and the like; pressed against a surface at least your size, you have +10 to DEX (Stealth) until you move or act."),
    T("Ranger", 6, "Deft Explorer: Roving", "+5 ft walking speed, and a climbing and a swimming speed equal to your walking speed.", { replaces: "Favored Enemy and Natural Explorer" }),
    T("Ranger", 10, "Deft Explorer: Tireless", "Action: gain 1d8 + WIS temporary HP (PB times per Long Rest); a short rest also lowers your exhaustion by 1.", { uses: PB, replaces: "Natural Explorer (10th)" }),
    F("Ranger", 6, "Favored Enemy and Natural Explorer", "Choose one more favored enemy (and a language it speaks) and one more favored terrain."),
    F("Ranger", 10, "Natural Explorer (10th)", "Choose a third favored terrain."),
    T("Ranger", 10, "Nature's Veil", "Bonus Action: you become invisible, with what you wear and carry, until the start of your next turn.", { uses: PB, replaces: "Hide in Plain Sight" }),
  ],
  rogue: [F("Rogue", 6, "Expertise (6th)", "Choose two more of your skill proficiencies (or one and thieves' tools) for Expertise."), F("Rogue", 7, "Evasion", EVASION)],
  sorcerer: [],
  warlock: [],
  wizard: [],
  artificer: [
    F("Artificer", 6, "Tool Expertise", "Your Proficiency Bonus is doubled for ability checks with tools you're proficient with."),
    F("Artificer", 7, "Flash of Genius", "Reaction when you or a creature within 30 ft makes an ability check or a saving throw: add your INT modifier to the roll.", { uses: "INT mod / Long Rest (min 1)" }),
    F("Artificer", 10, "Magic Item Adept", "You can attune to up to four magic items at once; crafting a common or uncommon magic item takes a quarter of the time and half the gold."),
  ],
};

const D = (dom: string, level: number, name: string, text: string, o: Partial<LevelFeature> = {}) => F(dom, level, name, text, o);
const strike = (dom: string, type: string) => D(dom, 8, "Divine Strike", `Once on each of your turns when you hit with a weapon attack, deal an extra 1d8 ${type} damage.`);
const potent = (dom: string) => D(dom, 8, "Potent Spellcasting", "Add your WIS modifier to the damage of your cleric cantrips.");

/** Subclass features, levels 6-10, by class and subclass id. */
export const SUB_610: Record<string, Record<string, LevelFeature[]>> = {
  cleric: {
    knowledge: [D("Knowledge Domain", 6, "Channel Divinity: Read Thoughts", "Action: a creature within 60 ft makes a WIS save; on a failure you read its surface thoughts for 1 minute and can end it to cast Suggestion on it without a slot (it fails the save). On a success you can't try again until a long rest."), potent("Knowledge Domain")],
    life: [D("Life Domain", 6, "Blessed Healer", "When a spell of 1st level or higher you cast heals another creature, you regain 2 + the spell's level HP."), strike("Life Domain", "radiant")],
    light: [D("Light Domain", 6, "Improved Flare", "You can also use Warding Flare when a creature within 30 ft attacks someone other than you."), potent("Light Domain")],
    nature: [D("Nature Domain", 6, "Dampen Elements", "Reaction when you or a creature within 30 ft takes acid, cold, fire, lightning or thunder damage: give it resistance to that damage."), strike("Nature Domain", "cold, fire or lightning (your choice)")],
    tempest: [D("Tempest Domain", 6, "Thunderbolt Strike", "When you deal lightning damage to a Large or smaller creature, you can also push it up to 10 ft away."), strike("Tempest Domain", "thunder")],
    trickery: [D("Trickery Domain", 6, "Channel Divinity: Cloak of Shadows", "Action: you become invisible until the end of your next turn, or until you attack or cast a spell."), strike("Trickery Domain", "poison")],
    war: [D("War Domain", 6, "Channel Divinity: War God's Blessing", "Reaction when a creature within 30 ft makes an attack roll: give it +10, after seeing the roll but before knowing if it hits."), strike("War Domain", "(the weapon's type)")],
    forge: [D("Forge Domain", 6, "Soul of the Forge", "Resistance to fire damage, and +1 AC while you wear heavy armor."), strike("Forge Domain", "fire")],
    grave: [D("Grave Domain", 6, "Sentinel at Death's Door", "Reaction when you or a creature within 30 ft takes a critical hit: it becomes a normal hit (effects triggered by the crit are canceled).", { uses: "WIS mod / Long Rest (min 1)" }), potent("Grave Domain")],
    order: [D("Order Domain", 6, "Embodiment of the Law", "When you cast an enchantment spell of 1st level or higher with a 1-action casting time, you can cast it as a Bonus Action.", { uses: "WIS mod / Long Rest (min 1)" }), strike("Order Domain", "psychic")],
    peace: [D("Peace Domain", 6, "Protective Bond", "When a creature in your Emboldening Bond is about to take damage, another bonded creature within 30 ft can use its reaction to teleport next to it and take all the damage instead."), potent("Peace Domain")],
    twilight: [D("Twilight Domain", 6, "Steps of Night", "Bonus Action in dim light or darkness: a flying speed equal to your walking speed for 1 minute.", { uses: PB }), strike("Twilight Domain", "radiant")],
  },
  druid: {
    land: [D("Circle of the Land", 6, "Land's Stride", "Nonmagical difficult terrain costs no extra movement; nonmagical plants don't slow or hurt you; Advantage on saves against magically grown plants that impede movement."), D("Circle of the Land", 10, "Nature's Ward", "Elementals and fey can't charm or frighten you, and you're immune to poison and disease.")],
    moon: [
      D("Circle of the Moon", 6, "Primal Strike", "Your attacks in beast form count as magical against resistance and immunity to nonmagical attacks."),
      { ...D("Circle of the Moon", 6, "Circle Forms (6th)", "(your druid level ÷ 3, rounded down; other Beast Shapes limits still apply)."), dyn: (l: number) => `Wild Shape into beasts up to CR ${Math.floor(l / 3)} ` },
      D("Circle of the Moon", 10, "Elemental Wild Shape", "Spend two uses of Wild Shape at once to become an air, earth, fire or water elemental."),
    ],
    dreams: [D("Circle of Dreams", 6, "Hearth of Moonlight and Shadow", "At the start of a short or long rest, a 30-ft invisible sphere guards it: you and allies inside have +5 to DEX (Stealth) and WIS (Perception), and firelight inside can't be seen from outside."), D("Circle of Dreams", 10, "Hidden Paths", "Bonus Action: teleport up to 60 ft to a space you can see; or Action: teleport a willing creature you touch up to 30 ft.", { uses: "WIS mod / Long Rest (min 1)" })],
    shepherd: [D("Circle of the Shepherd", 6, "Mighty Summoner", "Beasts and fey you summon or create with a spell get 2 extra HP per Hit Die, and their natural weapons count as magical."), D("Circle of the Shepherd", 10, "Guardian Spirit", "A beast or fey you summoned with a spell that ends its turn in your Spirit Totem aura regains HP equal to half your druid level.")],
    spores: [
      D("Circle of Spores", 6, "Fungal Infestation", "Reaction when a Small or Medium beast or humanoid dies within 10 ft: it rises as a zombie with 1 HP for 1 hour; it acts after you and can only take the Attack action (one melee attack).", { uses: "WIS mod / Long Rest (min 1)" }),
      D("Circle of Spores", 10, "Spreading Spores", "Bonus Action while Symbiotic Entity is active: a 10-ft cube of spores up to 30 ft away for 1 minute; creatures entering or starting their turn there take your Halo of Spores damage (CON save). You can't use Halo of Spores meanwhile."),
    ],
    stars: [D("Circle of Stars", 6, "Cosmic Omen", "After each long rest roll a die: even (weal) or odd (woe). Reaction when a creature within 30 ft is about to make an attack, save or check: add (weal) or subtract (woe) a d6.", { uses: PB }), D("Circle of Stars", 10, "Twinkling Constellations", "The Archer's and the Chalice's 1d8 become 2d8; the Dragon gives a 20-ft flying speed with hover; you can change constellation at the start of each of your turns.")],
    wildfire: [D("Circle of Wildfire", 6, "Enhanced Bond", "While your wildfire spirit is summoned, add a d8 to one damage or healing roll of your fire or healing spells, and your spells can start from the spirit."), D("Circle of Wildfire", 10, "Cauterizing Flames", "When a Small or larger creature dies within 30 ft of you or your spirit, a spectral flame stays for 1 minute; Reaction when a creature enters it: heal it or burn it for 2d10 + WIS.", { uses: PB })],
  },
  fighter: {
    champion: [D("Champion", 7, "Remarkable Athlete", "Add half your PB (round up) to STR, DEX and CON checks that don't already use it; your running long jump goes STR modifier feet farther."), D("Champion", 10, "Additional Fighting Style", "Choose a second Fighting Style.")],
    battleMaster: [
      D("Battle Master", 7, "Know Your Enemy", "After 1 minute observing a creature outside combat, the DM tells you how it compares to you in two of: STR, DEX, CON, AC, current HP, total class levels, fighter levels."),
      { ...D("Battle Master", 3, "Superiority Dice", "regained on a short or long rest."), dyn: (l: number) => `${TABLES.fighter.battleMaster.dice[l]} superiority dice (d${TABLES.fighter.battleMaster.die[l]}), ` },
      D("Battle Master", 10, "Improved Combat Superiority", "Your superiority dice become d10s."),
    ],
    eldritchKnight: [D("Eldritch Knight", 7, "War Magic", "When you use your action to cast a cantrip, you can make one weapon attack as a Bonus Action."), D("Eldritch Knight", 10, "Eldritch Strike", "When you hit a creature with a weapon attack, it has Disadvantage on its next save against a spell you cast before the end of your next turn.")],
    arcaneArcher: [D("Arcane Archer", 7, "Magic Arrow", "Nonmagical arrows you fire from a shortbow or longbow become magical for overcoming resistance and immunity."), D("Arcane Archer", 7, "Curving Shot", "When you miss with a magic arrow, Bonus Action: reroll the attack against another target within 60 ft of the first.")],
    cavalier: [D("Cavalier", 7, "Warding Maneuver", "Reaction when you or a creature within 5 ft is hit, while you wield a melee weapon or shield: add 1d8 to its AC against that attack; if it still hits, the target has resistance to its damage.", { uses: "CON mod / Long Rest (min 1)" }), D("Cavalier", 10, "Hold the Line", "Creatures provoke your opportunity attacks when they move 5 ft or more within your reach; a hit drops their speed to 0 for the turn.")],
    samurai: [
      { ...D("Samurai", 3, "Fighting Spirit (temporary HP)", "temporary HP each time you use Fighting Spirit."), dyn: (l: number) => `${l >= 15 ? 15 : l >= 10 ? 10 : 5} ` },
      D("Samurai", 7, "Elegant Courtier", "Add your WIS modifier to CHA (Persuasion) checks. You gain proficiency in WIS saving throws."),
      D("Samurai", 10, "Tireless Spirit", "When you roll initiative with no uses of Fighting Spirit left, you regain one."),
    ],
    psiWarrior: [D("Psi Warrior", 7, "Telekinetic Adept", "Psi-Powered Leap: Bonus Action, a flying speed of twice your walking speed this turn (1 / short rest, or spend a Psionic Energy die). Telekinetic Thrust: a target of your Psionic Strike makes a STR save (DC 8 + PB + INT) or is knocked prone or moved 10 ft."), D("Psi Warrior", 10, "Guarded Mind", "Resistance to psychic damage; if you start your turn charmed or frightened, spend a Psionic Energy die to end those effects.")],
    runeKnight: [D("Rune Knight", 7, "Runic Shield", "Reaction when a creature within 60 ft is hit by an attack roll: the attacker rerolls the d20 and uses the new roll.", { uses: PB }), D("Rune Knight", 10, "Great Stature", "You grow 3d4 inches, and Giant's Might's extra damage becomes 1d8.")],
  },
  monk: {
    openHand: [D("Way of the Open Hand", 6, "Wholeness of Body", "Action: regain hit points equal to three times your monk level.", { uses: "1 / Long Rest" })],
    shadow: [D("Way of Shadow", 6, "Shadow Step", "In dim light or darkness, Bonus Action: teleport up to 60 ft to another dim or dark space you can see; you then have Advantage on your first melee attack this turn.")],
    fourElements: [D("Way of the Four Elements", 6, "Extra Discipline", "Learn one more elemental discipline, and you may swap one you know; disciplines needing 6th level (Clench of the North Wind, Gong of the Summit) open now.")],
    drunkenMaster: [D("Way of the Drunken Master", 6, "Tipsy Sway", "Standing up from prone costs only 5 ft of movement. Reaction when a creature misses you with a melee attack: spend 1 ki to make that attack hit another creature within 5 ft of you.")],
    kensei: [D("Way of the Kensei", 6, "One with the Blade", "Your kensei weapons count as magical. Deft Strike: once per turn when you hit with a kensei weapon, spend 1 ki for extra damage equal to your Martial Arts die. You also choose a third kensei weapon.")],
    sunSoul: [D("Way of the Sun Soul", 6, "Searing Arc Strike", "Right after you take the Attack action, spend 2 ki to cast Burning Hands as a Bonus Action; each extra ki raises its level by 1 (at most half your monk level in ki).")],
    mercy: [D("Way of Mercy", 6, "Physician's Touch", "Hand of Healing can also end a disease or blinded, deafened, paralyzed, poisoned or stunned; Hand of Harm can also poison the target until the end of your next turn.")],
    astralSelf: [D("Way of the Astral Self", 6, "Visage of the Astral Self", "Bonus Action (or with your astral arms), 1 ki: a spectral visage for 10 minutes: see in normal and magical darkness to 120 ft, Advantage on Insight and Intimidation, and speak to one creature only or to everyone within 600 ft.")],
  },
  paladin: {
    devotion: [D("Oath of Devotion", 7, "Aura of Devotion", "You and friendly creatures within 10 ft can't be charmed while you're conscious.")],
    ancients: [D("Oath of the Ancients", 7, "Aura of Warding", "You and friendly creatures within 10 ft have resistance to damage from spells.")],
    vengeance: [D("Oath of Vengeance", 7, "Relentless Avenger", "When you hit with an opportunity attack, you can move up to half your speed right away as part of the same reaction, without provoking.")],
    conquest: [{ ...D("Oath of Conquest", 7, "Aura of Conquest", "psychic damage to frightened creatures that start their turn within 10 ft of you; their speed there is 0."), dyn: (l: number) => `${Math.floor(l / 2)} ` }],
    redemption: [D("Oath of Redemption", 7, "Aura of the Guardian", "Reaction when a creature within 10 ft takes damage: take that damage instead (it can't be reduced, and other effects stay with the creature).")],
    glory: [D("Oath of Glory", 7, "Aura of Alacrity", "+10 ft walking speed; an ally who starts its turn within 5 ft of you also gets +10 ft until the end of that turn.")],
    watchers: [D("Oath of the Watchers", 7, "Aura of the Sentinel", "You and creatures of your choice within 10 ft add your PB to initiative rolls.")],
  },
  ranger: {
    hunter: [D("Hunter", 7, "Defensive Tactics", "Choose one: Escape the Horde (opportunity attacks against you have Disadvantage), Multiattack Defense (+4 AC against a creature's later attacks this turn after it hits you), or Steel Will (Advantage on saves against being frightened).")],
    beastMaster: [D("Beast Master", 7, "Exceptional Training", "On your turn, if your companion doesn't attack, Bonus Action: command it to Dash, Disengage, Dodge or Help.")],
    gloomStalker: [D("Gloom Stalker", 7, "Iron Mind", "You gain proficiency in WIS saving throws.")],
    horizonWalker: [D("Horizon Walker", 7, "Ethereal Step", "Bonus Action: cast Etherealness without a slot; it ends at the end of this turn.", { uses: "1 / Short Rest" })],
    monsterSlayer: [D("Monster Slayer", 7, "Supernatural Defense", "Add 1d6 to saves your Slayer's Prey target forces on you, and to checks to escape its grapple.")],
    feyWanderer: [D("Fey Wanderer", 7, "Beguiling Twist", "Advantage on saves against being charmed or frightened. Reaction when you or a creature within 120 ft succeeds on such a save: another creature within 120 ft makes a WIS save or is charmed or frightened by you for 1 minute.")],
    swarmkeeper: [D("Swarmkeeper", 7, "Writhing Tide", "Bonus Action: a flying speed of 10 ft with hover for 1 minute.", { uses: PB })],
  },
  rogue: {
    thief: [D("Thief", 9, "Supreme Sneak", "Advantage on DEX (Stealth) checks if you move no more than half your speed that turn.")],
    assassin: [D("Assassin", 9, "Infiltration Expertise", "Spend 7 days and 25 gp to build a false identity; disguised as it, others believe you are that person until given an obvious reason not to.")],
    arcaneTrickster: [D("Arcane Trickster", 9, "Magical Ambush", "If you're hidden from a creature when you cast a spell on it, it has Disadvantage on its saves against the spell this turn.")],
    inquisitive: [D("Inquisitive", 9, "Steady Eye", "Advantage on WIS (Perception) and INT (Investigation) checks if you move no more than half your speed that turn.")],
    mastermind: [D("Mastermind", 9, "Insightful Manipulator", "After 1 minute observing or talking with a creature outside combat, the DM tells you how it compares to you in two of: INT, WIS, CHA, class levels.")],
    scout: [D("Scout", 9, "Superior Mobility", "+10 ft walking speed (and climbing or swimming speed, if you have one).")],
    swashbuckler: [D("Swashbuckler", 9, "Panache", "Action: CHA (Persuasion) against a creature's WIS (Insight). A hostile one has Disadvantage attacking anyone else and can't make opportunity attacks against others for 1 minute; a non-hostile one is charmed by you for 1 minute.")],
    phantom: [D("Phantom", 9, "Tokens of the Departed", "Reaction when a creature you can see dies within 30 ft: gain a soul trinket (up to PB). While you carry one: Advantage on death saves and CON saves. Destroy one to use Wails from the Grave free, or (Action) to ask its spirit one question.")],
    soulknife: [D("Soulknife", 9, "Soul Blades", "Homing Strikes: when a Psychic Blade attack misses, roll a Psionic Energy die and add it (it's spent only if that makes the hit). Psychic Teleportation: Bonus Action, spend and roll a die, throw a blade and teleport up to 10 × the roll in feet.")],
  },
  sorcerer: {
    draconic: [D("Draconic Bloodline", 6, "Elemental Affinity", "When you cast a spell that deals your dragon ancestry's damage type, add your CHA modifier to that damage; at the same time you can spend 1 sorcery point for resistance to that type for 1 hour.")],
    wild: [D("Wild Magic", 6, "Bend Luck", "Reaction when a creature you can see makes an attack roll, ability check or saving throw: spend 2 sorcery points to add or subtract 1d4.")],
    divineSoul: [D("Divine Soul", 6, "Empowered Healing", "When you or an ally within 5 ft rolls dice for a spell's healing, spend 1 sorcery point to reroll any of them once (once per turn).")],
    shadow: [{ ...D("Shadow Magic", 6, "Hound of Ill Omen", "Bonus Action, 3 sorcery points: a hound (dire wolf statistics, Medium monstrosity) appears within 30 ft of a creature you can see within 120 ft and hunts it; it moves through creatures and objects, it attacks only its target (opportunity attacks too), and while it is within 5 ft of the target, the target has Disadvantage on saves against your spells. It lasts 5 minutes or until it or its target drops to 0 HP."), dyn: (l: number) => `It has ${Math.floor(l / 2)} temporary HP. ` }],
    storm: [{ ...D("Storm Sorcery", 6, "Heart of the Storm", "lightning or thunder damage to creatures of your choice within 10 ft when you start casting a spell of 1st level or higher that deals lightning or thunder damage. Resistance to lightning and thunder."), dyn: (l: number) => `${Math.floor(l / 2)} ` }, D("Storm Sorcery", 6, "Storm Guide", "Action: stop rain in a 20-ft sphere around you; or each round as a Bonus Action, choose the wind's direction within 100 ft until the end of your next turn.")],
    aberrant: [D("Aberrant Mind", 6, "Psionic Sorcery", "Cast your Psionic Spells with sorcery points equal to the spell's level instead of a slot; cast this way they need no verbal, somatic or (unconsumed) material components."), D("Aberrant Mind", 6, "Psychic Defenses", "Resistance to psychic damage, and Advantage on saves against being charmed or frightened.")],
    clockwork: [D("Clockwork Soul", 6, "Bastion of Law", "Action: spend 1-5 sorcery points to ward yourself or a creature within 30 ft with that many d8s; when it takes damage it can spend dice to reduce it by the roll. Lasts until a long rest or until you use this again.")],
  },
  warlock: {
    archfey: [D("The Archfey", 6, "Misty Escape", "Reaction when you take damage: turn invisible and teleport up to 60 ft; invisible until the start of your next turn or until you attack or cast a spell.", { uses: "1 / Short Rest" }), D("The Archfey", 10, "Beguiling Defenses", "You're immune to being charmed. Reaction when a creature tries to charm you: it makes a WIS save or is charmed by you for 1 minute (or until it takes damage).")],
    fiend: [D("The Fiend", 6, "Dark One's Own Luck", "Add a d10 to an ability check or saving throw, after seeing the roll.", { uses: "1 / Short Rest" }), D("The Fiend", 10, "Fiendish Resilience", "After a short or long rest, choose a damage type: resistance to it until you choose again (magical and silvered weapons ignore it).")],
    greatOldOne: [D("The Great Old One", 6, "Entropic Ward", "Reaction when a creature attacks you: impose Disadvantage; if it misses, you have Advantage on your next attack against it before the end of your next turn.", { uses: "1 / Short Rest" }), D("The Great Old One", 10, "Thought Shield", "Your thoughts can't be read unless you allow it; resistance to psychic damage, and a creature that deals psychic damage to you takes the same amount.")],
    celestial: [D("The Celestial", 6, "Radiant Soul", "Resistance to radiant damage; add your CHA modifier to one radiant or fire damage roll of your spells against one target."), { ...D("The Celestial", 10, "Celestial Resilience", "After a short or long rest (and up to five creatures you choose get half your warlock level + CHA)."), dyn: (l: number) => `${l} + CHA temporary HP for you. ` }],
    hexblade: [D("The Hexblade", 6, "Accursed Specter", "When you slay a humanoid, its spirit rises as a specter under your command until your next long rest, with temporary HP equal to half your warlock level and your CHA modifier added to its attack rolls.", { uses: "1 / Long Rest" }), D("The Hexblade", 10, "Armor of Hexes", "Reaction when the target of your Hexblade's Curse hits you: roll a d6; on 4 or higher the attack misses.")],
    fathomless: [
      { ...D("The Fathomless", 1, "Tentacle of the Deeps (damage)", "cold damage on a hit."), dyn: (l: number) => `${l >= 10 ? 2 : 1}d8 ` },
      D("The Fathomless", 6, "Oceanic Soul", "Resistance to cold damage; fully submerged, you and other submerged creatures understand each other."),
      { ...D("The Fathomless", 6, "Guardian Coil", "damage (Reaction) to you or a creature you can see within 10 ft of your tentacle."), dyn: (l: number) => `Reduce by ${l >= 10 ? 2 : 1}d8 the ` },
      D("The Fathomless", 10, "Grasping Tentacles", "You know Evard's Black Tentacles (not counted in your spells known) and can cast it once without a slot per long rest; casting it gives you temporary HP equal to your warlock level, and damage can't break your concentration on it.", { uses: "1 / Long Rest" }),
    ],
    genie: [D("The Genie", 6, "Elemental Gift", "Resistance to your genie's damage type (bludgeoning, thunder, fire or cold). Bonus Action: a 30-ft flying speed with hover for 10 minutes.", { uses: PB }), D("The Genie", 10, "Sanctuary Vessel", "Up to five willing creatures within 30 ft can enter your vessel with you; 10 minutes inside counts as a short rest, and anyone spending Hit Dice there adds your PB to the healing.")],
  },
  wizard: {
    abjuration: [D("School of Abjuration", 6, "Projected Ward", "Reaction when a creature within 30 ft takes damage: your Arcane Ward absorbs it instead."), D("School of Abjuration", 10, "Improved Abjuration", "Add your PB to ability checks made as part of an abjuration spell (like Counterspell and Dispel Magic).")],
    conjuration: [D("School of Conjuration", 6, "Benign Transposition", "Action: teleport up to 30 ft, or swap places with a willing Small or Medium creature; again after a long rest or after you cast a conjuration spell of 1st level or higher.", { uses: "1 / Long Rest" }), D("School of Conjuration", 10, "Focused Conjuration", "Taking damage can't break your concentration on a conjuration spell.")],
    divination: [D("School of Divination", 6, "Expert Divination", "When you cast a divination spell of 2nd level or higher with a slot, regain a spent slot of a lower level (5th at most)."), D("School of Divination", 10, "The Third Eye", "Action: darkvision 60 ft, see the Ethereal Plane within 60 ft, read any language, or see invisible creatures within 10 ft, until you're incapacitated or rest.", { uses: "1 / Short Rest" })],
    enchantment: [D("School of Enchantment", 6, "Instinctive Charm", "Reaction when a creature within 30 ft attacks you: it makes a WIS save or must attack the creature closest to it (not you); on a success you can't use this on it until a long rest."), D("School of Enchantment", 10, "Split Enchantment", "An enchantment spell of 1st level or higher that targets one creature can target a second one.")],
    evocation: [D("School of Evocation", 6, "Potent Cantrip", "Creatures that succeed on a save against your damaging cantrips still take half its damage (but no other effect)."), D("School of Evocation", 10, "Empowered Evocation", "Add your INT modifier to the damage roll of any wizard evocation spell you cast.")],
    illusion: [D("School of Illusion", 6, "Malleable Illusions", "Action: change an illusion of yours that lasts 1 minute or longer, within the spell's limits, while you can see it."), D("School of Illusion", 10, "Illusory Self", "Reaction when a creature attacks you: an illusory double makes the attack miss.", { uses: "1 / Short Rest" })],
    necromancy: [D("School of Necromancy", 6, "Undead Thralls", "Animate Dead goes in your spellbook; it raises one more corpse, and undead you create with necromancy get + your wizard level HP and add your PB to weapon damage."), D("School of Necromancy", 10, "Inured to Undeath", "Resistance to necrotic damage, and your HP maximum can't be reduced.")],
    transmutation: [D("School of Transmutation", 6, "Transmuter's Stone", "Spend 8 hours making a stone that gives its holder one benefit: darkvision 60 ft, +10 ft speed, CON save proficiency, or resistance to acid, cold, fire, lightning or thunder. Change it when you cast a transmutation spell of 1st level or higher."), D("School of Transmutation", 10, "Shapechanger", "Polymorph goes in your spellbook; you can cast it on yourself without a slot into a beast of CR 1 or lower.", { uses: "1 / Short Rest" })],
    warMagic: [{ ...D("War Magic", 6, "Power Surge", "extra force damage once per turn when you damage a target with a wizard spell, by spending a power surge. You hold up to INT mod surges: one after each long rest, one when you end a spell with Dispel Magic or Counterspell, and one after a short rest if you have none."), dyn: (l: number) => `${Math.floor(l / 2)} ` }, D("War Magic", 10, "Durable Magic", "While you concentrate on a spell, +2 to AC and all saving throws.")],
    bladesinging: [D("Bladesinging", 6, "Extra Attack", `${EXTRA_ATTACK} One of the attacks can be a cantrip instead.`), D("Bladesinging", 10, "Song of Defense", "Reaction when you take damage while your Bladesong is active: spend a spell slot to reduce the damage by five times its level.")],
    scribes: [D("Order of Scribes", 6, "Manifest Mind", "Bonus Action: your spellbook's mind appears within 60 ft (sees, hears, darkvision 60 ft) and you can cast wizard spells as if from its space; Bonus Action to move it 30 ft.", { uses: PB }), D("Order of Scribes", 10, "Master Scrivener", "After a long rest, make one scroll of a 1st- or 2nd-level spell (1-action casting time) from your book; it casts one level higher and fades after your next long rest. Spell scrolls cost you half the gold and time.")],
  },
  artificer: {
    alchemist: [D("Alchemist", 9, "Restorative Reagents", "Your elixirs also give 2d6 + INT temporary HP; and you can cast Lesser Restoration without a slot or preparing it, using alchemist's supplies.", { uses: "INT mod / Long Rest (min 1)" })],
    armorer: [D("Armorer", 9, "Armor Modifications", "Your Arcane Armor counts as four items for infusions (chest piece, boots, helmet, special weapon), and you can infuse two more items, only parts of the armor.")],
    artillerist: [D("Artillerist", 9, "Explosive Cannon", "Your cannons deal 1d8 more damage; Action within 60 ft: detonate a cannon for 3d8 force in 20 ft (DEX save for half).")],
    battleSmith: [D("Battle Smith", 9, "Arcane Jolt", "Once per turn when you hit with a magic weapon or your steel defender hits: an extra 2d6 force damage, or 2d6 healing to a creature within 30 ft of the target.", { uses: "INT mod / Long Rest (min 1)" })],
  },
};

/** Saving throw proficiencies from a subclass level (fighters and rangers have no WIS save to begin with). */
export const SAVES_610: Record<string, Record<string, Subclass["saveAt"]>> = {
  fighter: { samurai: { level: 7, ability: "WIS" } },
  ranger: { gloomStalker: { level: 7, ability: "WIS" } },
};
