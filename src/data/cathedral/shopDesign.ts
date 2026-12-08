// The cathedral shop's own items, designed like the vestments. Each option has a quality (beauty) and a
// multiplier on what the item costs to stock (cost). The finer the item, the more it earns from each visitor.

export type DesignItem = 'rosaries' | 'cards' | 'medals' | 'guide';

export interface ShopOption {
  id: string;
  label: string;
  /** Multiplier on the stock cost. */
  cost: number;
  /** Quality, 0-10. */
  beauty: number;
}

export interface ShopSlot {
  key: string;
  label: string;
  options: ShopOption[];
}

const o = (id: string, label: string, cost: number, beauty: number): ShopOption => ({ id, label, cost, beauty });

export const SHOP_DESIGN: Record<DesignItem, { label: string; slots: ShopSlot[] }> = {
  rosaries: {
    label: 'Rosary',
    slots: [
      { key: 'beads', label: 'Beads', options: [o('wood', 'Olive wood', 1, 5), o('glass', 'Colored glass', 1.3, 6), o('crystal', 'Cut crystal', 1.8, 8), o('lapis', 'Lapis lazuli', 2.4, 9), o('silver', 'Sterling silver', 3.5, 9)] },
      { key: 'color', label: 'Color of the beads', options: [o('blue', 'Marian blue', 1, 7), o('red', 'Garnet red', 1, 7), o('clear', 'Clear', 1, 6), o('black', 'Black', 1, 6), o('white', 'White, for First Communion', 1, 7)] },
      { key: 'linking', label: 'Linked with', options: [o('cord', 'Knotted cord', 0.8, 5), o('chain', 'Chain', 1, 7), o('wire', 'Hand-wired links', 1.3, 8)] },
      { key: 'crucifix', label: 'Crucifix', options: [o('cross', 'A plain cross', 0.9, 4), o('crucifix', 'A crucifix', 1, 7), o('benedict', 'A Saint Benedict crucifix', 1.1, 8), o('silver', 'A sterling crucifix', 1.6, 9)] },
      { key: 'center', label: 'Centerpiece', options: [o('miraculous', 'The Miraculous Medal', 1, 7), o('cathedral', 'The cathedral', 1.1, 8), o('title', 'The cathedral’s title', 1.1, 8), o('clare', 'Saint Clare, patroness', 1.1, 8)] },
    ],
  },
  cards: {
    label: 'Holy card',
    slots: [
      { key: 'image', label: 'Image', options: [o('facade', 'The cathedral', 1, 7), o('rose', 'The rose window', 1, 8), o('title', 'The cathedral’s title', 1, 8), o('clare', 'Saint Clare', 1, 7), o('arms', 'Your coat of arms', 1, 6)] },
      { key: 'border', label: 'Border', options: [o('plain', 'Plain', 0.8, 5), o('gilt', 'Gilt edges', 1.2, 7), o('lace', 'Punched lace, as in the nineteenth century', 2, 9)] },
      { key: 'prayer', label: 'On the back', options: [o('title', 'A prayer to the cathedral’s title', 1, 7), o('vocations', 'A prayer for vocations', 1, 8), o('anima', 'The Anima Christi', 1, 8), o('history', 'The cathedral’s history', 1, 6)] },
    ],
  },
  medals: {
    label: 'Medal of the cathedral',
    slots: [
      { key: 'metal', label: 'Metal', options: [o('aluminum', 'Aluminum', 0.6, 4), o('bronze', 'Bronze', 1, 7), o('silver', 'Sterling silver', 2.5, 9), o('gilt', 'Gilt silver', 3.2, 10)] },
      { key: 'shape', label: 'Shape', options: [o('oval', 'Oval', 1, 7), o('round', 'Round', 1, 6), o('shield', 'Shield', 1.1, 7)] },
      { key: 'front', label: 'Front', options: [o('facade', 'The cathedral', 1, 8), o('title', 'The cathedral’s title', 1, 8), o('rose', 'The rose window', 1, 7)] },
      { key: 'back', label: 'Back', options: [o('arms', 'Your coat of arms', 1, 7), o('inscription', 'The cathedral’s name and year', 1, 6), o('bell', 'The great bell', 1, 7)] },
    ],
  },
  guide: {
    label: 'Guidebook',
    slots: [
      { key: 'art', label: 'Cover', options: [o('photo', 'A photograph of the facade', 1, 6), o('watercolor', 'A watercolor', 1.2, 8), o('engraving', 'An engraving, after the old guidebooks', 1.3, 8)] },
      { key: 'binding', label: 'Binding', options: [o('paper', 'Paperback', 0.8, 5), o('hard', 'Hardcover', 1.4, 7), o('leather', 'Leather, gilt-stamped', 2.6, 9)] },
    ],
  },
};

export type ShopDesigns = Partial<Record<DesignItem, Record<string, string>>>;

/** The default design of an item: the first option of every slot. */
export function defaultDesign(item: DesignItem): Record<string, string> {
  return Object.fromEntries(SHOP_DESIGN[item].slots.map((s) => [s.key, s.options[0].id]));
}

export function designOf(designs: ShopDesigns | undefined, item: DesignItem): Record<string, string> {
  return { ...defaultDesign(item), ...designs?.[item] };
}

/** How an item's design changes what it costs to stock and what it earns per visitor. */
export function designEffect(designs: ShopDesigns | undefined, item: DesignItem): { cost: number; earn: number; quality: number } {
  const d = designOf(designs, item);
  const chosen = SHOP_DESIGN[item].slots.map((s) => s.options.find((x) => x.id === d[s.key]) ?? s.options[0]);
  const quality = chosen.reduce((sum, x) => sum + x.beauty, 0) / chosen.length;
  const cost = chosen.reduce((m, x) => m * x.cost, 1);
  // Finer items sell for more: earnings grow with quality and, more slowly, with the cost of making them.
  const earn = (0.5 + quality / 10) * Math.sqrt(cost);
  return { cost, earn, quality: Math.round(quality * 10) / 10 };
}
