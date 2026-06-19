export type DiscoveryKind = 'species' | 'wreck' | 'anomaly' | 'geology';

export interface DiscoveryInfo {
  id: string;
  name: string;
  kind: DiscoveryKind;
  scientificName?: string;
  depth: number;
  summary: string;
  fact: string;
  color: number;
}

export const DISCOVERIES: DiscoveryInfo[] = [
  {
    id: 'anglerfish',
    name: 'Humpback anglerfish',
    scientificName: 'Melanocetus johnsonii',
    kind: 'species',
    depth: 1640,
    summary: 'A compact ambush predator carrying its own bioluminescent lure.',
    fact: 'Its lure is illuminated by symbiotic bacteria, attracting prey in water where sunlight never reaches.',
    color: 0x78f7d4,
  },
  {
    id: 'jelly',
    name: 'Atolla jellyfish',
    scientificName: 'Atolla wyvillei',
    kind: 'species',
    depth: 1710,
    summary: 'A crown jelly drifting in the midnight zone.',
    fact: 'When threatened, it produces a pinwheel display of light sometimes called a bioluminescent burglar alarm.',
    color: 0xff587b,
  },
  {
    id: 'squid',
    name: 'Glass squid',
    scientificName: 'Cranchiidae',
    kind: 'species',
    depth: 1820,
    summary: 'A nearly transparent squid using light and posture as camouflage.',
    fact: 'Many glass squid point their light-producing organs downward to erase their silhouette from predators below.',
    color: 0xa4dfff,
  },
  {
    id: 'wreck',
    name: 'Uncharted research vessel',
    kind: 'wreck',
    depth: 1764,
    summary: 'A corroded steel hull resting on its port side, partially buried by sediment.',
    fact: 'Shipwrecks become artificial reefs, creating hard surfaces and shelter where little existed before.',
    color: 0xf6b85f,
  },
  {
    id: 'vent',
    name: 'Active hydrothermal vent',
    kind: 'geology',
    depth: 1880,
    summary: 'Superheated, mineral-rich water rising from fractures in the ocean crust.',
    fact: 'Vent ecosystems run on chemosynthesis: microbes turn chemicals into energy without sunlight.',
    color: 0xff9a62,
  },
  {
    id: 'signal',
    name: 'Repeating acoustic anomaly',
    kind: 'anomaly',
    depth: 1812,
    summary: 'A precise low-frequency pulse with no immediate biological or geological match.',
    fact: 'Repeated observation is essential: an anomaly is a question, not yet an explanation.',
    color: 0xc78bff,
  },
];

export function fallbackNarration(item: DiscoveryInfo): string {
  const openings: Record<DiscoveryKind, string> = {
    species: 'Life in the midnight zone has found another way to be extraordinary.',
    wreck: 'The seafloor keeps human history with remarkable patience.',
    geology: 'Here the planet reveals that it is still active beneath the water.',
    anomaly: 'This is where careful exploration matters most: we have found a signal, not an answer.',
  };
  return `${openings[item.kind]} ${item.summary} ${item.fact}`;
}
