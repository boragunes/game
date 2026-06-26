import { PageTitle } from '@/components/PageTitle';
import { Panel, Button } from '@/components/ui';
import { PixelIcon } from '@/pixel/PixelIcon';
import { useGame } from '@/store/gameStore';
import { SHOP_ITEMS, RARITY_COLOR } from '@/config/items';
import { ownsItem } from '@/game/economy';
import { formatItemStats } from '@/lib/itemText';
import { itemIconKey } from '@/lib/iconKeys';
import type { ItemDef } from '@/types';

function ShopRow({ item }: { item: ItemDef }) {
  const buy = useGame((s) => s.buy);
  const gold = useGame((s) => s.state?.hero.gold ?? 0);
  const owned = useGame((s) => (s.state ? item.kind === 'gear' && ownsItem(s.state, item.id) : false));
  const afford = gold >= item.cost;

  return (
    <div className="flex items-center gap-3 rounded-md border-2 border-wood-dark bg-black/20 px-3 py-2">
      <PixelIcon name={itemIconKey(item)} size={28} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-body text-lg" style={{ color: RARITY_COLOR[item.rarity] }}>
          {item.name}
        </p>
        <p className="font-ui text-[9px] uppercase text-parchment/55">{formatItemStats(item)}</p>
      </div>
      {owned ? (
        <span className="font-ui text-[9px] uppercase text-success">Owned</span>
      ) : (
        <Button variant="gold" disabled={!afford} onClick={() => buy(item.id)}>
          {item.cost}
          <PixelIcon name="coin" size={12} />
        </Button>
      )}
    </div>
  );
}

const SECTIONS: { title: string; filter: (i: ItemDef) => boolean }[] = [
  { title: 'Weapons', filter: (i) => i.slot === 'weapon' },
  { title: 'Armor', filter: (i) => i.slot === 'armor' },
  { title: 'Trinkets', filter: (i) => i.slot === 'trinket' },
  { title: 'Consumables', filter: (i) => i.kind === 'consumable' },
];

export default function Shop() {
  return (
    <div className="space-y-4">
      <PageTitle title="Merchant" subtitle="Spend Gold to grow stronger" />
      {SECTIONS.map((sec) => {
        const items = SHOP_ITEMS.filter(sec.filter).sort((a, b) => a.cost - b.cost);
        if (items.length === 0) return null;
        return (
          <section key={sec.title} className="space-y-1.5">
            <p className="px-1 font-display text-[10px] uppercase text-parchment/80">{sec.title}</p>
            {items.map((item) => (
              <ShopRow key={item.id} item={item} />
            ))}
          </section>
        );
      })}
      <Panel className="text-center font-body text-base text-parchment/45">
        Tip: equip gear from your <span className="text-gold">Hero</span> screen after buying.
      </Panel>
    </div>
  );
}
