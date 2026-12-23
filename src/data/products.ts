export interface ProductItem {
  id: string
  name: string
  price: number
  colorLabel: string
  swatchHex: string
  description: string
  image: string
  tag?: string
}

export interface RecipeNote {
  number: string
  title: string
  lines: string[]
  priceLabel: string
  bundleIds: string[]
  rotation: string
}

export const PRODUCTS: ProductItem[] = [
  {
    id: 'gas-stove',
    name: '3-Burner Brass Gas Stove',
    price: 8990,
    colorLabel: 'Obsidian & Brass',
    swatchHex: '#1f242d',
    description: 'Toughened black glass, forged brass burners, crisp electric-blue flame.',
    image: '/images/prod-gas-stove.jpg',
    tag: 'Bestseller',
  },
  {
    id: 'kettle',
    name: 'Retro Electric Kettle',
    price: 2790,
    colorLabel: 'Butter Yellow',
    swatchHex: '#f4cf5d',
    description: 'Fast-boil stainless core, gooseneck pour spout, walnut stay-cool grip.',
    image: '/images/prod-kettle.jpg',
    tag: 'New finish',
  },
  {
    id: 'sandwich-maker',
    name: 'Compact Sandwich Maker',
    price: 2190,
    colorLabel: 'Coral Red',
    swatchHex: '#dc5042',
    description: 'Even crisp-press grill plates, glossy enamel shell, instant ready light.',
    image: '/images/prod-sandwich-maker.jpg',
  },
  {
    id: 'mixer-grinder',
    name: 'Classic Mixer Grinder',
    price: 5490,
    colorLabel: 'Cobalt Blue',
    swatchHex: '#2452a6',
    description: '750W heavy-duty copper motor paired with three mirror-chrome steel jars.',
    image: '/images/prod-mixer-grinder.jpg',
    tag: 'Icon',
  },
  {
    id: 'cutlery',
    name: '24-Pc Cutlery & Crock',
    price: 3290,
    colorLabel: 'Brushed Gold',
    swatchHex: '#c89b47',
    description: 'Brushed-gold stainless utensils and walnut handles in speckled stoneware.',
    image: '/images/prod-cutlery.jpg',
  },
  {
    id: 'pressure-cooker',
    name: '5L Pressure Cooker',
    price: 3890,
    colorLabel: 'Sage & Steel',
    swatchHex: '#73917b',
    description: 'Heavy copper-bottom steel body, precision whistle weight, cool-touch grip.',
    image: '/images/prod-pressure-cooker.jpg',
  },
]

export const RECIPE_NOTES: RecipeNote[] = [
  {
    number: '0461',
    title: 'Masala chai & toast',
    lines: ['1 kettle boil', '2 crisp melts', 'ginger + cardamom'],
    priceLabel: '₹4,980',
    bundleIds: ['kettle', 'sandwich-maker'],
    rotation: '-1.2deg',
  },
  {
    number: '0462',
    title: 'Sunday dosa & chutney',
    lines: ['1 wet grind', '3 brass burners', 'coconut + curry leaf'],
    priceLabel: '₹14,480',
    bundleIds: ['mixer-grinder', 'gas-stove'],
    rotation: '0.9deg',
  },
  {
    number: '0463',
    title: 'Weeknight dal tadka',
    lines: ['3 whistles', '1 brass ladle', 'ghee + jeera pop'],
    priceLabel: '₹7,180',
    bundleIds: ['pressure-cooker', 'cutlery'],
    rotation: '-0.6deg',
  },
]

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}
