export const PALETTES = [
  { id: 'oliva', name: 'Oliva', background: '#FAF8EE', ink: '#253426', accent: '#536641', ornament: '#A5B38C' },
  { id: 'terracota', name: 'Terracota', background: '#FFF5EA', ink: '#492A23', accent: '#A44730', ornament: '#E4AA84' },
  { id: 'champagne', name: 'Champagne', background: '#FFFBF2', ink: '#392F21', accent: '#806025', ornament: '#DAC18D' },
  { id: 'borgona', name: 'Borgoña', background: '#FCF1F3', ink: '#381825', accent: '#812A45', ornament: '#DFA7B6' },
  { id: 'oceano', name: 'Océano', background: '#F1FAFF', ink: '#102B46', accent: '#155A83', ornament: '#83C4D8' },
  { id: 'lavanda', name: 'Lavanda', background: '#F9F6FF', ink: '#312347', accent: '#694593', ornament: '#C7B2DE' },
  { id: 'sakura', name: 'Sakura', background: '#FFF4F7', ink: '#4C2031', accent: '#AC375A', ornament: '#F0ADC3' },
  { id: 'esmeralda', name: 'Esmeralda', background: '#0D342E', ink: '#F9F6E9', accent: '#E4C785', ornament: '#67AE97' },
  { id: 'midnight', name: 'Midnight', background: '#141520', ink: '#F7F7FC', accent: '#C8CBE0', ornament: '#767D9D' },
  { id: 'sunset', name: 'Sunset', background: '#FFF4DF', ink: '#472123', accent: '#AA392E', ornament: '#F9A34B' },
  { id: 'chocolate', name: 'Chocolate', background: '#FAF1E8', ink: '#321F18', accent: '#78442A', ornament: '#C69F82' },
  { id: 'pastel', name: 'Pastel', background: '#FFFCF5', ink: '#34304E', accent: '#66528F', ornament: '#A9DAD9' },
] as const;

export type PaletteId = (typeof PALETTES)[number]['id'];
export type Palette = (typeof PALETTES)[number];

export function getPalette(id: string): Palette | null {
  return PALETTES.find((palette) => palette.id === id) ?? null;
}

export function isPaletteId(id: string): id is PaletteId {
  return getPalette(id) !== null;
}
