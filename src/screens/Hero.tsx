import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Panel, Button, Bar, Sheet } from '@/components/ui';
import { HeroSprite } from '@/components/HeroSprite';
import { TaskIcon } from '@/components/TaskIcon';
import { PixelIcon } from '@/pixel/PixelIcon';
import { useGame } from '@/store/gameStore';
import { useDerived, useLevel } from '@/store/useDerived';
import { unlockedAbilities } from '@/game/stats';
import { CATEGORIES, COLOR_HEX, classTitle } from '@/config/categories';
import { ITEMS, SLOT_LABEL, RARITY_COLOR } from '@/config/items';
import { formatItemStats } from '@/lib/itemText';
import { itemIconKey, abilityIconKey } from '@/lib/iconKeys';
import type { GameState, ItemSlot } from '@/types';
import { cn } from '@/lib/cn';

const SLOTS: ItemSlot[] = ['weapon', 'armor', 'trinket'];

function ownedGearForSlot(state: GameState, slot: ItemSlot) {
  const ids = new Set<string>();
  for (const inv of state.inventory) if (ITEMS[inv.itemId]?.kind === 'gear') ids.add(inv.itemId);
  for (const eq of Object.values(state.equipment)) if (eq) ids.add(eq);
  return [...ids].map((id) => ITEMS[id]).filter((i) => i?.slot === slot);
}

function EquipSheet({ slot, onClose }: { slot: ItemSlot | null; onClose: () => void }) {
  const state = useGame((s) => s.state);
  const equip = useGame((s) => s.equip);
  const unequip = useGame((s) => s.unequip);
  if (!state || !slot) return null;
  const options = ownedGearForSlot(state, slot);
  const equipped = state.equipment[slot];

  return (
    <Sheet open={!!slot} onClose={onClose} title={`Equip ${SLOT_LABEL[slot]}`}>
      <div className="space-y-2">
        {equipped && (
          <Button
            variant="ghost"
            full
            onClick={() => {
              unequip(slot);
              onClose();
            }}
          >
            Unequip
          </Button>
        )}
        {options.length === 0 && (
          <p className="text-center font-body text-base text-parchment/50">
            No {SLOT_LABEL[slot].toLowerCase()} owned. Visit the <Link to="/shop" className="text-gold underline">shop</Link>.
          </p>
        )}
        {options.map((item) => {
          const isOn = equipped === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                if (!isOn) equip(item.id);
                onClose();
              }}
              className={cn(
                'flex w-full items-center gap-3 rounded-md border-2 px-3 py-2 text-left active:scale-[0.99]',
                isOn ? 'border-gold bg-gold/10' : 'border-wood-dark bg-black/20',
              )}
            >
              <PixelIcon name={itemIconKey(item)} size={26} />
              <div className="min-w-0 flex-1">
                <p className="font-body text-lg" style={{ color: RARITY_COLOR[item.rarity] }}>
                  {item.name}
                </p>
                <p className="font-ui text-[9px] uppercase text-parchment/60">{formatItemStats(item)}</p>
              </div>
              {isOn && <span className="font-ui text-[9px] uppercase text-gold">equipped</span>}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

export default function Hero() {
  const state = useGame((s) => s.state);
  const derived = useDerived();
  const level = useLevel();
  const useItem = useGame((s) => s.useItemOutside);
  const [slotPicker, setSlotPicker] = useState<ItemSlot | null>(null);

  if (!state || !derived) return null;
  const { hero } = state;
  const abilities = unlockedAbilities(state);

  const combat = [
    { label: 'Max HP', value: derived.maxHp, color: COLOR_HEX.hp },
    { label: 'Max MP', value: derived.maxMp, color: COLOR_HEX.mana },
    { label: 'Attack', value: derived.attack, color: COLOR_HEX.str },
    { label: 'Defense', value: derived.defense, color: COLOR_HEX.focus },
    { label: 'Crit', value: `${Math.round(derived.crit * 100)}%`, color: COLOR_HEX.fortune },
    { label: 'Energy', value: derived.maxEnergy, color: COLOR_HEX.energy },
    { label: 'Gold Find', value: `+${Math.round((derived.goldFind - 1) * 100)}%`, color: COLOR_HEX.gold },
    { label: 'XP Boost', value: `+${Math.round((derived.xpBoost - 1) * 100)}%`, color: COLOR_HEX.xp },
  ];

  const consumables = state.inventory.filter((i) => ITEMS[i.itemId]?.kind === 'consumable');

  return (
    <div className="space-y-4">
      {/* Portrait */}
      <Panel>
        <div className="flex items-center gap-4">
          <span
            className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-md border-2 border-wood-dark bg-black/30"
            style={{ boxShadow: `inset 0 0 0 3px ${hero.appearance.tint}55` }}
          >
            <HeroSprite size={84} shadow />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm text-parchment-light text-shadow-pixel">{hero.name}</p>
            <p className="font-ui text-[10px] uppercase text-gold">
              Lv {level.level} · {classTitle(derived.stats)}
            </p>
            <div className="mt-2">
              <Bar value={level.into} max={level.need} color={COLOR_HEX.xp} height="h-2.5" />
              <p className="mt-1 font-ui text-[9px] text-parchment/45">
                {level.into}/{level.need} XP to next level
              </p>
            </div>
          </div>
          <Link to="/settings" className="self-start font-ui text-[9px] uppercase text-parchment/50 underline">
            edit
          </Link>
        </div>
      </Panel>

      {/* Core stats */}
      <div>
        <p className="mb-2 px-1 font-display text-[10px] uppercase text-parchment/80">Attributes</p>
        <div className="grid grid-cols-5 gap-1.5">
          {CATEGORIES.map((c) => (
            <Link
              key={c.stat}
              to={`/category/${c.key}`}
              className="flex flex-col items-center gap-0.5 rounded-md border-2 border-wood-dark bg-black/20 py-2 active:scale-95"
            >
              <TaskIcon icon={c.icon} size={18} />
              <span className="font-display text-sm" style={{ color: COLOR_HEX[c.stat] }}>
                {derived.stats[c.stat]}
              </span>
              <span className="font-ui text-[7px] uppercase text-parchment/45">{c.statName.slice(0, 3)}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Combat stats */}
      <div>
        <p className="mb-2 px-1 font-display text-[10px] uppercase text-parchment/80">Combat</p>
        <Panel className="grid grid-cols-2 gap-x-4 gap-y-2">
          {combat.map((s) => (
            <div key={s.label} className="flex items-center justify-between">
              <span className="font-ui text-[9px] uppercase text-parchment/55">{s.label}</span>
              <span className="font-display text-[11px] tabular-nums" style={{ color: s.color }}>
                {s.value}
              </span>
            </div>
          ))}
        </Panel>
      </div>

      {/* Equipment */}
      <div>
        <p className="mb-2 px-1 font-display text-[10px] uppercase text-parchment/80">Equipment</p>
        <div className="space-y-1.5">
          {SLOTS.map((slot) => {
            const id = state.equipment[slot];
            const item = id ? ITEMS[id] : null;
            return (
              <button
                key={slot}
                onClick={() => setSlotPicker(slot)}
                className="flex w-full items-center gap-3 rounded-md border-2 border-wood-dark bg-black/20 px-3 py-2 text-left active:scale-[0.99]"
              >
                {item ? (
                  <PixelIcon name={itemIconKey(item)} size={26} />
                ) : (
                  <span className="flex h-[26px] w-[26px] items-center justify-center font-display text-sm text-parchment/40">+</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-ui text-[8px] uppercase text-parchment/45">{SLOT_LABEL[slot]}</p>
                  <p
                    className="truncate font-body text-lg"
                    style={{ color: item ? RARITY_COLOR[item.rarity] : '#888' }}
                  >
                    {item?.name ?? 'Empty'}
                  </p>
                </div>
                {item && (
                  <span className="font-ui text-[8px] uppercase text-parchment/50">{formatItemStats(item)}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Abilities */}
      <div>
        <p className="mb-2 px-1 font-display text-[10px] uppercase text-parchment/80">Abilities</p>
        <div className="flex flex-wrap gap-1.5">
          {abilities.map((a) => (
            <span
              key={a.id}
              className="flex items-center gap-1 rounded border-2 border-wood-dark bg-black/30 px-2 py-1 font-ui text-[9px]"
              title={a.description}
            >
              <PixelIcon name={abilityIconKey(a)} size={12} />
              {a.name}
              {a.mpCost > 0 && <span className="text-mana">·{a.mpCost}</span>}
            </span>
          ))}
        </div>
      </div>

      {/* Bag */}
      <div>
        <p className="mb-2 px-1 font-display text-[10px] uppercase text-parchment/80">Bag</p>
        <div className="space-y-1.5">
          {consumables.length === 0 && (
            <Panel className="text-center font-body text-base text-parchment/45">Bag is empty.</Panel>
          )}
          {consumables.map((inv) => {
            const item = ITEMS[inv.itemId];
            const usable = item.consumable?.effect === 'heal' || item.consumable?.effect === 'energy';
            return (
              <div key={inv.itemId} className="flex items-center gap-3 rounded-md border-2 border-wood-dark bg-black/20 px-3 py-2">
                <PixelIcon name={itemIconKey(item)} size={22} />
                <div className="min-w-0 flex-1">
                  <p className="font-body text-lg text-parchment-light">
                    {item.name} <span className="text-parchment/40">×{inv.qty}</span>
                  </p>
                  <p className="font-ui text-[9px] uppercase text-parchment/50">{formatItemStats(item)}</p>
                </div>
                {usable ? (
                  <Button onClick={() => useItem(inv.itemId)}>Use</Button>
                ) : (
                  <span className="font-ui text-[8px] uppercase text-parchment/40">battle only</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation */}
      <div className="grid grid-cols-3 gap-2 pt-1">
        <Link to="/stats">
          <Button variant="ghost" full>
            <PixelIcon name="scroll" size={14} /> Chronicle
          </Button>
        </Link>
        <Link to="/rewards">
          <Button variant="ghost" full>
            <PixelIcon name="gift" size={14} /> Rewards
          </Button>
        </Link>
        <Link to="/settings">
          <Button variant="ghost" full>
            <PixelIcon name="gear" size={14} /> Settings
          </Button>
        </Link>
      </div>

      <EquipSheet slot={slotPicker} onClose={() => setSlotPicker(null)} />
    </div>
  );
}
