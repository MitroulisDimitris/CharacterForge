// What anyone can do on a turn, in the book's words (Player's Handbook, pages 189-195; the Rules pages of the Wiki). Made by scripts/actionkinds.py --emit-standard.
import type { ActionKind } from "./actionKinds";
export interface StandardAction {
  id: string;
  name: string;
  kind: ActionKind;
  /** Printed page in the Player's Handbook. */
  page: number;
  text: string[];
}
export const STANDARD_ACTIONS: StandardAction[] = [
 {
  "id": "dash",
  "name": "Dash",
  "kind": "action",
  "page": 192,
  "text": [
   "When you take the Dash action, you gain extra movement for the current turn. The increase equals your speed, after applying any modifiers. With a speed of 30 feet, for example, you can move up to 60 feet on your turn if you dash."
  ]
 },
 {
  "id": "disengage",
  "name": "Disengage",
  "kind": "action",
  "page": 192,
  "text": [
   "If you take the Disengage action, your movement doesn't provoke opportunity attacks for the rest of the turn."
  ]
 },
 {
  "id": "dodge",
  "name": "Dodge",
  "kind": "action",
  "page": 192,
  "text": [
   "When you take the Dodge action, you focus entirely on avoiding attacks. Until the start of your next turn, any attack roll made against you has disadvantage if you can see the attacker, and you make Dexterity saving throws with advantage. You lose this benefit if you are incapacitated (as explained in appendix A) or if your speed drops to 0."
  ]
 },
 {
  "id": "help",
  "name": "Help",
  "kind": "action",
  "page": 192,
  "text": [
   "You can lend your aid to another creature in the completion of a task. When you take the Help action, the creature you aid gains advantage on the next ability check it makes to perform the task you are helping with, provided that it makes the check before the start of your next turn.",
   "Alternatively, you can aid a friendly creature in attacking a creature within 5 feet of you. You feint, distract the target, or in some other way team up to make your ally's attack more effective. If your ally attacks the target before your next turn, the first attack roll is made with advantage."
  ]
 },
 {
  "id": "hide",
  "name": "Hide",
  "kind": "action",
  "page": 192,
  "text": [
   "When you take the Hide action, you make a Dexterity (Stealth) check in an attempt to hide, following the rules in chapter 7 for hiding. If you succeed, you gain certain benefits, as described in the \"Unseen Attackers and Targets\" section later in this chapter."
  ]
 },
 {
  "id": "ready",
  "name": "Ready",
  "kind": "action",
  "page": 192,
  "text": [
   "Sometimes you want to get the jump on a foe or wait for a particular circumstance before you act. To do so, you can take the Ready action on your turn so that you can act later in the round using your reaction.",
   "First, you decide what perceivable circumstance will trigger your reaction. Then, you choose the action you will take in response to that trigger, or you choose to move up to your speed in response to it. Examples include \"If the cultist steps on the trapdoor, I'll pull the lever that opens it,\" and \"If the goblin steps next to me, I move away.\"",
   "When the trigger occurs, you can either take your reaction right after the trigger finishes or ignore the trigger. Remember that you can take only one reaction per round."
  ]
 },
 {
  "id": "search",
  "name": "Search",
  "kind": "action",
  "page": 192,
  "text": [
   "When you take the Search action, you devote your attention to finding something. Depending on the nature of your search, the DM might have you make a Wisdom (Perception) check or an Intelligence (Investigation) check."
  ]
 },
 {
  "id": "use-object",
  "name": "Use an Object",
  "kind": "action",
  "page": 192,
  "text": [
   "You normally interact with an object while doing something else, such as when you draw a sword as part of an attack. When an object requires your action for its use, you take the Use an Object action. This action is also useful when you want to interact with more than one object on your turn."
  ]
 },
 {
  "id": "grapple",
  "name": "Grapple",
  "kind": "action",
  "page": 195,
  "text": [
   "When you want to grab a creature or wrestle with it, you can use the Attack action to make a special melee attack, a grapple. If you're able to make multiple attacks with the Attack action, this attack replaces one of them.",
   "The target of your grapple must be no more than one size larger than you, and it must be within your reach.",
   "Using at least one free hand, you try to seize the target by making a grapple check, a Strength (Athletics)",
   "check contested by the target's Strength (Athletics) or Dexterity (Acrobatics) check (the target chooses the ability to use). If you succeed, you subject the target to the grappled condition (see appendix A). The condition specifies the things that end it, and you can release the target whenever you like (no action required)."
  ]
 },
 {
  "id": "shove",
  "name": "Shove",
  "kind": "action",
  "page": 195,
  "text": [
   "Using the Attack action, you can make a special melee attack to shove a creature, either to knock it prone or push it away from you. If you're able to make multiple attacks with the Attack action, this attack replaces one of them.",
   "The target of your shove must be no more than one size larger than you, and it must be within your reach.",
   "You make a Strength (Athletics) check contested by the target's Strength (Athletics) or Dexterity (Acrobatics)"
  ]
 },
 {
  "id": "improvise",
  "name": "Improvise an action",
  "kind": "action",
  "page": 192,
  "text": [
   "Your character can do things not covered by the actions in this chapter, such as breaking down doors, intimidating enemies, sensing weaknesses in magical defenses, or calling for a parley with a foe. The only limits to the actions you can attempt are your imagination and your character's ability scores. See the descriptions of the ability scores in chapter 7 for inspiration as you improvise.",
   "When you describe an action not detailed elsewhere in the rules, the DM tells you whether that action is possible and what kind of roll you need to make, if any, to determine success or failure."
  ]
 },
 {
  "id": "two-weapon",
  "name": "Two-weapon fighting",
  "kind": "bonus",
  "page": 195,
  "text": [
   "When you take the Attack action and attack with a light melee weapon that you're holding in one hand, you can use a bonus action to attack with a different light melee weapon that you're holding in the other hand. You don't add your ability modifier to the damage of the bonus attack, unless that modifier is negative.",
   "If either weapon has the thrown property, you can throw the weapon, instead of making a melee attack with it."
  ]
 },
 {
  "id": "opportunity",
  "name": "Opportunity attack",
  "kind": "reaction",
  "page": 195,
  "text": [
   "You can make an opportunity attack when a hostile creature that you can see moves out of your reach. To make the opportunity attack, you use your reaction to make one melee attack against the provoking creature. The attack interrupts the provoking creature's movement, occurring right before the creature leaves your reach."
  ]
 },
 {
  "id": "bonus-spell",
  "name": "Casting a spell as a bonus action",
  "kind": "bonus",
  "page": 202,
  "text": [
   "A spell cast with a bonus action is especially swift. You must use a bonus action on your turn to cast the spell, provided that you haven't already taken a bonus action this turn. You can't cast another spell during the same turn, except for a cantrip with a casting time of 1 action."
  ]
 },
 {
  "id": "interact",
  "name": "Interact with an object",
  "kind": "free",
  "page": 189,
  "text": [
   "You can also interact with one object or feature of the environment for free, during either your move or your action. For example, you could open a door during your move as you stride toward a foe, or you could draw your weapon as part of the same action you use to attack."
  ]
 },
 {
  "id": "move",
  "name": "Move",
  "kind": "free",
  "page": 189,
  "text": [
   "On your turn, you can move a distance up to your speed and take one action. You decide whether to move first or take your action first."
  ]
 }
];
