import { useState } from 'react';

/**
 * Signature rewards that ask the player to choose (+1 to one of two
 * attributes, or one of several items). Shown on the hero sheet and on the
 * continent map: the choice is earned as an adventure ends, so a player who
 * never starts another would not otherwise find it.
 */
export default function PendingStoryRewards({ character, onClaim, className = '' }) {
  const [message, setMessage] = useState('');
  const choices = character?.progression?.pendingRewardChoices || [];
  if (!choices.length && !message) return null;

  const claim = (choice, type, value, done) => {
    const result = onClaim?.(choice.rewardId, type, value);
    setMessage(result?.ok ? `${choice.name}: ${done}` : `Could not claim ${choice.name}.`);
  };

  return (
    <div className={`rounded border border-emerald-700/35 bg-emerald-950/10 p-4 ${className}`}>
      <h3 className="text-2xs uppercase tracking-widest text-emerald-300 font-bold mb-2">Pending Story Rewards</h3>
      {message && (
        <p role="status" className="mb-2 text-4xs text-amber-300 bg-slate-950/70 border border-amber-800/30 rounded px-2 py-1">
          {message}
        </p>
      )}
      <div className="space-y-2">
        {choices.map(choice => (
          <div key={`${choice.adventureId}:${choice.rewardId}`} className="rounded bg-slate-950/60 border border-slate-800 p-2">
            <div className="text-3xs font-bold text-slate-200">{choice.name}</div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {(choice.attributeOptions || []).map(attributeId => {
                // The same limit the claim itself enforces, shown before the click.
                const full = (character.attributes?.[attributeId] || 1) >= (choice.cap || 5);
                return (
                  <button
                    key={attributeId}
                    type="button"
                    disabled={full}
                    onClick={() => claim(choice, 'attribute', attributeId, `${attributeId} increased.`)}
                    className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 text-4xs font-extrabold uppercase"
                  >
                    {full ? `${attributeId} at maximum` : `+1 ${attributeId}`}
                  </button>
                );
              })}
              {(choice.itemOptions || []).map(itemName => (
                <button
                  key={itemName}
                  type="button"
                  onClick={() => claim(choice, 'item', itemName, `${itemName} added.`)}
                  className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 text-slate-950 text-4xs font-extrabold uppercase"
                >
                  Claim {itemName}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
