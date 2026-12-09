// What each feature is on a turn: action, bonus action, reaction, free (no action) or a boost that adds to another action. Made by scripts/actionkinds.py
// from the book text under each feature's heading, with hand fixes (scripts/actionkinds-fixes.json) checked against the pages. Features that are not
// listed are always on (passive). Do not edit by hand: change the fixes file and run `python scripts/actionkinds.py --emit`.
export type ActionKind = "action" | "bonus" | "reaction" | "free" | "boost";
export interface ActionCost {
  /** ki, sorcery (points), superiority (dice), psi (Psionic Energy dice), channel (Channel Divinity uses). */
  pool: string;
  /** How many; "level" = the level of the spell (Twinned Spell). */
  n: number | "level";
}
export interface ActionOption {
  name: string;
  kind: ActionKind;
  cost?: ActionCost;
  note?: string;
}
export interface ActionInfo {
  /** Missing when the feature itself is always on and only its options are rows (Ki). */
  kind?: ActionKind;
  note?: string;
  cost?: ActionCost;
  /** Extra rows this feature opens (Ki: Flurry of Blows…). */
  options?: ActionOption[];
}

export const ACTION_KINDS: Record<string, ActionInfo> = {
 "Action Surge": {
  "kind": "free"
 },
 "Ambush (Tasha's)": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Animating Performance": {
  "kind": "action"
 },
 "Arcane Armor": {
  "kind": "action"
 },
 "Arcane Deflection": {
  "kind": "reaction"
 },
 "Arcane Shot": {
  "kind": "boost"
 },
 "Armor Model": {
  "kind": "bonus"
 },
 "Armor of Hexes": {
  "kind": "reaction"
 },
 "Armor of Magical Strength": {
  "kind": "reaction"
 },
 "Arms of the Astral Self": {
  "kind": "bonus"
 },
 "Aura of the Guardian": {
  "kind": "reaction"
 },
 "Bait and Switch (Tasha's)": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Balm of the Summer Court": {
  "kind": "bonus"
 },
 "Banishing Arrow": {
  "kind": "boost"
 },
 "Bardic Inspiration": {
  "kind": "bonus"
 },
 "Bastion of Law": {
  "kind": "action"
 },
 "Beguiling Arrow": {
  "kind": "boost"
 },
 "Beguiling Defenses": {
  "kind": "reaction"
 },
 "Beguiling Twist": {
  "kind": "reaction"
 },
 "Bend Luck": {
  "kind": "reaction"
 },
 "Benign Transposition": {
  "kind": "action"
 },
 "Blade Flourish": {
  "kind": "boost"
 },
 "Bladesong": {
  "kind": "bonus"
 },
 "Blessed Strikes": {
  "kind": "boost"
 },
 "Blessing of the Trickster": {
  "kind": "action"
 },
 "Bolstering Magic": {
  "kind": "action"
 },
 "Boots of the Winding Path": {
  "kind": "bonus"
 },
 "Bountiful Luck": {
  "kind": "reaction"
 },
 "Brace (Tasha's)": {
  "kind": "reaction",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Breath Weapon": {
  "kind": "action"
 },
 "Bursting Arrow": {
  "kind": "boost"
 },
 "Careful Spell": {
  "kind": "boost",
  "cost": {
   "pool": "sorcery",
   "n": 1
  }
 },
 "Cauterizing Flames": {
  "kind": "reaction"
 },
 "Channel Divinity": {
  "kind": "action",
  "note": "Turn Undead, or your domain's option"
 },
 "Channel Divinity: Abjure Enemy": {
  "kind": "action"
 },
 "Channel Divinity: Abjure the Extraplanar": {
  "kind": "action"
 },
 "Channel Divinity: Balm of Peace": {
  "kind": "action"
 },
 "Channel Divinity: Cloak of Shadows": {
  "kind": "action"
 },
 "Channel Divinity: Conquering Presence": {
  "kind": "action"
 },
 "Channel Divinity: Emissary of Peace": {
  "kind": "bonus"
 },
 "Channel Divinity: Guided Strike": {
  "kind": "action"
 },
 "Channel Divinity: Inspiring Smite": {
  "kind": "bonus"
 },
 "Channel Divinity: Invoke Duplicity": {
  "kind": "action"
 },
 "Channel Divinity: Nature's Wrath": {
  "kind": "action"
 },
 "Channel Divinity: Order's Demand": {
  "kind": "action"
 },
 "Channel Divinity: Path to the Grave": {
  "kind": "action"
 },
 "Channel Divinity: Peerless Athlete": {
  "kind": "bonus"
 },
 "Channel Divinity: Preserve Life": {
  "kind": "action"
 },
 "Channel Divinity: Radiance of the Dawn": {
  "kind": "action"
 },
 "Channel Divinity: Read Thoughts": {
  "kind": "action"
 },
 "Channel Divinity: Rebuke the Violent": {
  "kind": "reaction"
 },
 "Channel Divinity: Sacred Weapon": {
  "kind": "action"
 },
 "Channel Divinity: Turn the Faithless": {
  "kind": "action"
 },
 "Channel Divinity: Turn the Unholy": {
  "kind": "action"
 },
 "Channel Divinity: Twilight Sanctuary": {
  "kind": "action"
 },
 "Channel Divinity: Vow of Enmity": {
  "kind": "action"
 },
 "Channel Divinity: War God's Blessing": {
  "kind": "reaction"
 },
 "Channel Divinity: Watcher's Will": {
  "kind": "action"
 },
 "Charger": {
  "kind": "bonus"
 },
 "Circle of Mortality": {
  "kind": "bonus"
 },
 "Clench of the North Wind": {
  "kind": "action",
  "cost": {
   "pool": "ki",
   "n": 3
  }
 },
 "Cloak of Flies": {
  "kind": "bonus"
 },
 "Cloud Rune": {
  "kind": "reaction"
 },
 "Colossus Slayer": {
  "kind": "boost"
 },
 "Combat Inspiration": {
  "kind": "boost"
 },
 "Combat Wild Shape": {
  "kind": "bonus"
 },
 "Commander's Strike": {
  "kind": "bonus",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Commanding Presence (Tasha's)": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Cosmic Omen": {
  "kind": "reaction"
 },
 "Countercharm": {
  "kind": "action"
 },
 "Crossbow Expert": {
  "kind": "bonus"
 },
 "Crusher": {
  "kind": "boost"
 },
 "Cunning Action": {
  "kind": "bonus"
 },
 "Curving Shot": {
  "kind": "bonus"
 },
 "Cutting Words": {
  "kind": "reaction"
 },
 "Dampen Elements": {
  "kind": "reaction"
 },
 "Defensive Duelist": {
  "kind": "reaction"
 },
 "Deflect Missiles": {
  "kind": "reaction"
 },
 "Detect Portal": {
  "kind": "action"
 },
 "Disarming Attack": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Distant Spell": {
  "kind": "boost",
  "cost": {
   "pool": "sorcery",
   "n": 1
  }
 },
 "Distracting Strike": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Divine Intervention": {
  "kind": "action"
 },
 "Divine Sense": {
  "kind": "action"
 },
 "Divine Smite": {
  "kind": "boost"
 },
 "Divine Strike": {
  "kind": "boost"
 },
 "Dragon Fear": {
  "kind": "action"
 },
 "Dreadful Strikes": {
  "kind": "boost"
 },
 "Dwarven Fortitude": {
  "kind": "boost"
 },
 "Eagle": {
  "kind": "bonus"
 },
 "Eldritch Cannon": {
  "kind": "action"
 },
 "Eldritch Smite": {
  "kind": "boost"
 },
 "Eldritch Strike": {
  "kind": "boost"
 },
 "Elemental Gift": {
  "kind": "bonus"
 },
 "Embodiment of the Law": {
  "kind": "bonus"
 },
 "Emboldening Bond": {
  "kind": "action"
 },
 "Empowered Healing": {
  "kind": "boost"
 },
 "Empowered Spell": {
  "kind": "boost",
  "cost": {
   "pool": "sorcery",
   "n": 1
  }
 },
 "Enfeebling Arrow": {
  "kind": "boost"
 },
 "Entropic Ward": {
  "kind": "reaction"
 },
 "Ethereal Step": {
  "kind": "bonus"
 },
 "Evasive Footwork": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Exceptional Training": {
  "kind": "bonus"
 },
 "Experimental Elixir": {
  "kind": "action"
 },
 "Explosive Cannon": {
  "kind": "action"
 },
 "Extended Spell": {
  "kind": "boost",
  "cost": {
   "pool": "sorcery",
   "n": 1
  }
 },
 "Eye for Detail": {
  "kind": "bonus"
 },
 "Eyes of Night": {
  "kind": "action"
 },
 "Eyes of the Grave": {
  "kind": "action"
 },
 "Fade Away": {
  "kind": "reaction"
 },
 "Fangs of the Fire Snake": {
  "kind": "boost",
  "cost": {
   "pool": "ki",
   "n": 1
  }
 },
 "Fast Hands": {
  "kind": "bonus"
 },
 "Favored Foe": {
  "kind": "boost"
 },
 "Feinting Attack": {
  "kind": "bonus",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Fey Presence": {
  "kind": "action"
 },
 "Fighting Spirit": {
  "kind": "bonus"
 },
 "Fighting Spirit (temporary HP)": {
  "kind": "bonus"
 },
 "Fist of Four Thunders": {
  "kind": "action",
  "cost": {
   "pool": "ki",
   "n": 2
  }
 },
 "Fist of Unbroken Air": {
  "kind": "action",
  "cost": {
   "pool": "ki",
   "n": 2
  }
 },
 "Flames of Phlegethos": {
  "kind": "boost"
 },
 "Flash of Genius": {
  "kind": "reaction"
 },
 "Font of Magic": {
  "kind": "bonus",
  "note": "Turn sorcery points into a spell slot, or a slot into points"
 },
 "Form of the Beast": {
  "kind": "boost"
 },
 "Frenzy": {
  "kind": "bonus"
 },
 "Frost Rune": {
  "kind": "bonus"
 },
 "Fungal Infestation": {
  "kind": "reaction"
 },
 "Gathered Swarm": {
  "kind": "boost"
 },
 "Gaze of Two Minds": {
  "kind": "action"
 },
 "Genie's Vessel": {
  "kind": "action"
 },
 "Ghostly Gaze": {
  "kind": "action"
 },
 "Giant Killer": {
  "kind": "reaction"
 },
 "Giant's Might": {
  "kind": "bonus"
 },
 "Goading Attack": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Gong of the Summit": {
  "kind": "action",
  "cost": {
   "pool": "ki",
   "n": 3
  }
 },
 "Grappler": {
  "kind": "action",
  "note": "Pin a creature you are grappling"
 },
 "Grappling Strike (Tasha's)": {
  "kind": "bonus",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Grasp of Hadar": {
  "kind": "boost"
 },
 "Grasping Arrow": {
  "kind": "boost"
 },
 "Great Weapon Master": {
  "kind": "bonus",
  "note": "Bonus attack after a critical hit or a kill; or -5 to hit for +10 damage"
 },
 "Grim Harvest": {
  "kind": "boost"
 },
 "Guardian Coil": {
  "kind": "reaction"
 },
 "Halo of Spores": {
  "kind": "reaction"
 },
 "Hand of Harm": {
  "kind": "boost"
 },
 "Hand of Healing": {
  "kind": "action"
 },
 "Harness Divine Power": {
  "kind": "bonus"
 },
 "Healer": {
  "kind": "action",
  "note": "Healer's kit: restore hit points to a creature"
 },
 "Healing Light": {
  "kind": "bonus"
 },
 "Heightened Spell": {
  "kind": "boost",
  "cost": {
   "pool": "sorcery",
   "n": 3
  }
 },
 "Hexblade's Curse": {
  "kind": "bonus"
 },
 "Hidden Paths": {
  "kind": "bonus"
 },
 "Hill Rune": {
  "kind": "bonus"
 },
 "Horde Breaker": {
  "kind": "boost"
 },
 "Hound of Ill Omen": {
  "kind": "bonus"
 },
 "Hunter's Prey": {
  "kind": "boost"
 },
 "Hunter's Sense": {
  "kind": "action"
 },
 "Hypnotic Gaze": {
  "kind": "action"
 },
 "Illusory Self": {
  "kind": "reaction"
 },
 "Indomitable": {
  "kind": "free",
  "note": "Reroll a failed saving throw"
 },
 "Infectious Fury": {
  "kind": "boost"
 },
 "Insightful Fighting": {
  "kind": "bonus"
 },
 "Instinctive Charm": {
  "kind": "reaction"
 },
 "Instinctive Pounce": {
  "kind": "boost"
 },
 "Intimidating Presence": {
  "kind": "action"
 },
 "Investment of the Chain Master": {
  "kind": "bonus"
 },
 "Ki": {
  "options": [
   {
    "name": "Flurry of Blows",
    "kind": "bonus",
    "cost": {
     "pool": "ki",
     "n": 1
    },
    "note": "Two unarmed strikes after you take the Attack action"
   },
   {
    "name": "Patient Defense",
    "kind": "bonus",
    "cost": {
     "pool": "ki",
     "n": 1
    },
    "note": "Take the Dodge action"
   },
   {
    "name": "Step of the Wind",
    "kind": "bonus",
    "cost": {
     "pool": "ki",
     "n": 1
    },
    "note": "Take the Disengage or Dash action; your jump distance doubles"
   }
  ]
 },
 "Ki-Fueled Attack": {
  "kind": "bonus"
 },
 "Lance of Lethargy": {
  "kind": "boost"
 },
 "Lay on Hands": {
  "kind": "action"
 },
 "Lucky": {
  "kind": "free",
  "note": "Spend a luck point to roll another d20"
 },
 "Lunging Attack": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Maddening Hex": {
  "kind": "bonus"
 },
 "Mage Slayer": {
  "kind": "reaction",
  "note": "Attack a spellcaster who casts a spell within 5 ft of you"
 },
 "Magic Awareness": {
  "kind": "action"
 },
 "Magical Tinkering": {
  "kind": "action"
 },
 "Malleable Illusions": {
  "kind": "action"
 },
 "Maneuvering Attack": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Manifest Mind": {
  "kind": "bonus"
 },
 "Mantle of Inspiration": {
  "kind": "bonus"
 },
 "Mantle of Majesty": {
  "kind": "bonus"
 },
 "Mantle of Whispers": {
  "kind": "reaction"
 },
 "Martial Adept": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Martial Arts": {
  "kind": "bonus",
  "note": "One unarmed strike after the Attack action with an unarmed strike or a monk weapon"
 },
 "Master of Tactics": {
  "kind": "bonus"
 },
 "Menacing Attack": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Metamagic Adept": {
  "kind": "boost",
  "cost": {
   "pool": "sorcery",
   "n": 1
  }
 },
 "Mind Sharpener": {
  "kind": "reaction"
 },
 "Minor Conjuration": {
  "kind": "action"
 },
 "Misty Escape": {
  "kind": "reaction"
 },
 "Nature's Veil": {
  "kind": "bonus"
 },
 "One with Shadows": {
  "kind": "action"
 },
 "One with the Blade": {
  "kind": "boost"
 },
 "Orcish Fury": {
  "kind": "boost"
 },
 "Pact of the Blade": {
  "kind": "action"
 },
 "Panache": {
  "kind": "action"
 },
 "Parry": {
  "kind": "reaction",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Path of the Kensei": {
  "kind": "bonus"
 },
 "Performance of Creation": {
  "kind": "action"
 },
 "Piercer": {
  "kind": "boost"
 },
 "Piercing Arrow": {
  "kind": "boost"
 },
 "Planar Warrior": {
  "kind": "bonus"
 },
 "Poisoner": {
  "kind": "bonus"
 },
 "Polearm Master": {
  "kind": "bonus"
 },
 "Portent": {
  "kind": "boost"
 },
 "Power Surge": {
  "kind": "boost"
 },
 "Precision Attack": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Primal Awareness": {
  "kind": "action"
 },
 "Projected Ward": {
  "kind": "reaction"
 },
 "Protective Bond": {
  "kind": "reaction"
 },
 "Psionic Power": {
  "kind": "bonus"
 },
 "Psychic Blades": {
  "kind": "boost"
 },
 "Psychic Blades|Soulknife": {
  "kind": "bonus"
 },
 "Pushing Attack": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Quick Toss (Tasha's)": {
  "kind": "bonus",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Quickened Healing": {
  "kind": "action",
  "cost": {
   "pool": "ki",
   "n": 2
  }
 },
 "Quickened Spell": {
  "kind": "bonus",
  "cost": {
   "pool": "sorcery",
   "n": 2
  },
  "note": "Cast a 1-action spell as a bonus action"
 },
 "Radiant Sun Bolt": {
  "kind": "action"
 },
 "Radiant Weapon": {
  "kind": "bonus"
 },
 "Rage": {
  "kind": "bonus"
 },
 "Rally": {
  "kind": "bonus",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Ranger's Companion": {
  "kind": "action"
 },
 "Rebuke of the Talisman": {
  "kind": "reaction"
 },
 "Reckless Attack": {
  "kind": "boost",
  "note": "On your first attack of the turn"
 },
 "Relentless Avenger": {
  "kind": "boost"
 },
 "Relentless Endurance": {
  "kind": "free",
  "note": "When you drop to 0 HP"
 },
 "Relentless Hex": {
  "kind": "bonus"
 },
 "Repelling Blast": {
  "kind": "boost"
 },
 "Repulsion Shield": {
  "kind": "reaction"
 },
 "Restore Balance": {
  "kind": "reaction"
 },
 "Riposte": {
  "kind": "reaction",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Runic Shield": {
  "kind": "reaction"
 },
 "Rush of the Gale Spirits": {
  "kind": "action",
  "cost": {
   "pool": "ki",
   "n": 2
  }
 },
 "Sanctuary Vessel": {
  "kind": "bonus"
 },
 "Savage Attacker": {
  "kind": "boost"
 },
 "Searing Arc Strike": {
  "kind": "bonus"
 },
 "Second Chance": {
  "kind": "reaction"
 },
 "Second Wind": {
  "kind": "bonus"
 },
 "Seeking Arrow": {
  "kind": "boost"
 },
 "Seeking Spell": {
  "kind": "boost",
  "cost": {
   "pool": "sorcery",
   "n": 2
  }
 },
 "Sentinel": {
  "kind": "reaction",
  "note": "Opportunity attacks; attack when a creature near you attacks someone else"
 },
 "Sentinel at Death's Door": {
  "kind": "reaction"
 },
 "Shadow Arrow": {
  "kind": "boost"
 },
 "Shadow Arts": {
  "kind": "action"
 },
 "Shadow Step": {
  "kind": "bonus"
 },
 "Shape the Flowing River": {
  "kind": "action",
  "cost": {
   "pool": "ki",
   "n": 1
  }
 },
 "Sharpshooter": {
  "kind": "boost",
  "note": "-5 to hit for +10 damage on a ranged weapon attack"
 },
 "Shield Master": {
  "kind": "bonus"
 },
 "Skirmisher": {
  "kind": "reaction"
 },
 "Slasher": {
  "kind": "boost"
 },
 "Slayer's Prey": {
  "kind": "bonus"
 },
 "Slow Fall": {
  "kind": "reaction"
 },
 "Sneak Attack": {
  "kind": "boost"
 },
 "Song of Defense": {
  "kind": "reaction"
 },
 "Soul Blades": {
  "kind": "bonus"
 },
 "Spell-Refueling Ring": {
  "kind": "action"
 },
 "Spirit Shield": {
  "kind": "reaction"
 },
 "Spirit Totem": {
  "kind": "bonus"
 },
 "Spreading Spores": {
  "kind": "bonus"
 },
 "Starry Form": {
  "kind": "bonus"
 },
 "Steady Aim": {
  "kind": "bonus"
 },
 "Steel Defender": {
  "kind": "bonus",
  "note": "Command the defender"
 },
 "Steps of Night": {
  "kind": "bonus"
 },
 "Stillness of Mind": {
  "kind": "action"
 },
 "Stone Rune": {
  "kind": "reaction"
 },
 "Storm Aura": {
  "kind": "bonus"
 },
 "Storm Guide": {
  "kind": "action"
 },
 "Storm Rune": {
  "kind": "bonus"
 },
 "Stunning Strike": {
  "kind": "boost"
 },
 "Subtle Spell": {
  "kind": "boost",
  "cost": {
   "pool": "sorcery",
   "n": 1
  }
 },
 "Summon Wildfire Spirit": {
  "kind": "action"
 },
 "Sweeping Attack": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Sweeping Cinder Strike": {
  "kind": "action",
  "cost": {
   "pool": "ki",
   "n": 2
  }
 },
 "Symbiotic Entity": {
  "kind": "action"
 },
 "Tactical Assessment (Tasha's)": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Tavern Brawler": {
  "kind": "bonus"
 },
 "Telekinetic": {
  "kind": "bonus"
 },
 "Telekinetic Adept": {
  "kind": "bonus"
 },
 "Telepathic Speech": {
  "kind": "bonus"
 },
 "Tempestuous Magic": {
  "kind": "bonus"
 },
 "Tentacle of the Deeps": {
  "kind": "bonus"
 },
 "Tentacle of the Deeps (damage)": {
  "kind": "bonus"
 },
 "The Third Eye": {
  "kind": "action"
 },
 "Thunderbolt Strike": {
  "kind": "boost"
 },
 "Tipsy Sway": {
  "kind": "reaction"
 },
 "Tokens of the Departed": {
  "kind": "reaction"
 },
 "Tomb of Levistus": {
  "kind": "reaction"
 },
 "Transmuted Spell": {
  "kind": "boost",
  "cost": {
   "pool": "sorcery",
   "n": 1
  }
 },
 "Trip Attack": {
  "kind": "boost",
  "cost": {
   "pool": "superiority",
   "n": 1
  }
 },
 "Twinned Spell": {
  "kind": "boost",
  "cost": {
   "pool": "sorcery",
   "n": "level"
  }
 },
 "Uncanny Dodge": {
  "kind": "reaction"
 },
 "Universal Speech": {
  "kind": "action"
 },
 "Unsettling Words": {
  "kind": "bonus"
 },
 "Unstable Backlash": {
  "kind": "reaction"
 },
 "Unwavering Mark": {
  "kind": "boost"
 },
 "Vigilant Blessing": {
  "kind": "action"
 },
 "Visage of the Astral Self": {
  "kind": "bonus"
 },
 "War Caster": {
  "kind": "reaction",
  "note": "Cast a spell instead of an opportunity attack"
 },
 "War Magic": {
  "kind": "bonus",
  "note": "One weapon attack after you use your action to cast a cantrip"
 },
 "War Priest": {
  "kind": "bonus",
  "note": "One weapon attack after you use the Attack action"
 },
 "Warding Flare": {
  "kind": "reaction"
 },
 "Warding Maneuver": {
  "kind": "reaction"
 },
 "Water Whip": {
  "kind": "action",
  "cost": {
   "pool": "ki",
   "n": 2
  }
 },
 "Wholeness of Body": {
  "kind": "action"
 },
 "Wild Companion": {
  "kind": "action"
 },
 "Wild Shape": {
  "kind": "action"
 },
 "Wizardly Quill": {
  "kind": "bonus"
 },
 "Wrath of the Storm": {
  "kind": "reaction"
 },
 "Writhing Tide": {
  "kind": "bonus"
 },
 "Zealous Presence": {
  "kind": "bonus"
 }
};
