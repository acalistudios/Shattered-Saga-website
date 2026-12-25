// The GM writes the dice in [enemy_attack: ...], but the engine controls power.
// In the 2026-12-24 playtest the same spiders attacked with anything from 2d6
// to 1d10+1d2+2d2. Here the GM's dice are capped at what the foe's own sheet
// (data/adventures.js) can roll. This only ever lowers an attack: a GM who
// writes a weaker blow than the sheet allows keeps it.

import { rollDiceExpression } from './dice';
import { resolveCombatTarget } from './combatTarget';
import { drainsFatigue } from './gmChecks';

/** Foes with no sheet (improvised by the GM, patrols) stay within these. */
export const UNKNOWN_FOE_ATTACK = { dice: '2d10+2d2', max: 24 };
export const UNKNOWN_FOE_DAMAGE = { dice: '1d10', max: 12 };
/** Most attacks one GM reply may queue. */
export const MAX_ATTACKS_PER_REPLY = 3;

const PRIMARY = ['', 'd4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd20+d4', 'd20+d6', 'd20+d8', 'd20+d10', 'd20+d12'];
const SECONDARY = ['', 'd2', 'd2+1', 'd4', 'd4+1', 'd6', 'd10', 'd10+d2', 'd10+d4', 'd10+d6', 'd10+d8', '2d10'];
const step = (table, score) => table[Math.min(11, Math.max(1, Number(score) || 1))];
const cap = (word) => word.charAt(0).toUpperCase() + word.slice(1);

/** The most an expression can roll. */
export const highestRoll = (expr) => rollDiceExpression(expr, () => 0.999999);

/** Just the dice of a damage text: "1d10 edged or piercing" -> "1d10". */
export const damageDice = (text) => String(text || '').match(/\d*d\d+(?:\s*\+\s*\d+)?|\d+/i)?.[0].replace(/\s+/g, '') || '';

/** Attack dice for one authored attack: attribute, attribute, skill ranks. */
export function authoredAttackDice(npc, attack, skills) {
  const skill = skills.find((s) => s.name === attack?.skill || s.id === attack?.skill);
  if (!skill || !npc?.stats?.attributes) return '';
  const key = skill.id.split('_').map(cap).join(''); // heavy_weapons -> HeavyWeapons
  const ranks = Number(npc.stats.skills?.[key]) || 0;
  const { attributes } = npc.stats;
  return [step(PRIMARY, attributes[cap(skill.primary)]), step(SECONDARY, attributes[cap(skill.secondary)]), ranks ? `${ranks}d2` : '']
    .filter(Boolean).join('+');
}

const strongest = (list) => list.filter(Boolean).sort((a, b) => highestRoll(b) - highestRoll(a))[0] || '';

/** The attack as written, or brought down to the foe's own dice. */
export function capEnemyAttack(attack, { npcs = [], skills = [] } = {}) {
  const npc = resolveCombatTarget({ npcs, explicitName: attack.name });
  const authored = npc?.stats?.attacks || [];
  const bestDice = strongest(authored.map((a) => authoredAttackDice(npc, a, skills)));
  // Health and fatigue damage are separate scales.
  const tires = drainsFatigue(attack.damageExpr);
  const bestDamage = strongest(authored.filter((a) => drainsFatigue(a.damage) === tires).map((a) => damageDice(a.damage)));

  const dice = bestDice ? { dice: bestDice, max: highestRoll(bestDice) } : UNKNOWN_FOE_ATTACK;
  const damage = bestDamage ? { dice: bestDamage, max: highestRoll(bestDamage) } : UNKNOWN_FOE_DAMAGE;
  const capped = { ...attack };
  if (highestRoll(attack.diceExpr) > dice.max) capped.diceExpr = dice.dice;
  if (highestRoll(damageDice(attack.damageExpr)) > damage.max) capped.damageExpr = tires ? `${damage.dice} Fatigue` : damage.dice;
  return capped;
}

/** Every attack in one GM reply, capped in power and number. */
export const capEnemyAttacks = (attacks, context) => attacks.slice(0, MAX_ATTACKS_PER_REPLY).map((a) => capEnemyAttack(a, context));
