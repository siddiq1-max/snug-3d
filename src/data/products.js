export const BRAND = {
  name: 'SNUG WRLD',
  shortName: 'SNUG',
  city: 'LAGOS',
  tagline: "IT'S US NEVER THEM",
};

// Rebuilt from processed real garment photos in public/garments/ (manifest.json)
export const PRODUCTS = [
  {
    id: 'ribbed-star-knit-shirt',
    name: 'CREAM RIBBED KNIT SHIRT',
    price: 0,
    description:
      'Heavyweight cream ribbed-knit crewneck pullover accented with silver shoulder clasp hardware and a metallic star emblem at the chest.',
    details: [
      'Real garment photography cutout',
      'Ribbed knit construction with silver shoulder clasps',
      'Relaxed drop-shoulder silhouette',
    ],
    type: 'shirt',
    sizes: ['S', 'M', 'L', 'XL'],
    backAvailable: false,
    hangerOffsetY: 0.055,
    variants: [
      {
        color: 'cream',
        hex: '#EBE4D8',
        front: '/garments/ribbed-star-knit-shirt-cream-front.png',
        webp: '/garments/ribbed-star-knit-shirt-cream-front.webp',
        back: null,
        aspectRatio: 1.0706,
        model: null,
      },
    ],
  },
  {
    id: 'denim-half-zip-jacket',
    name: 'DENIM HALF-ZIP JACKET',
    price: 0,
    description:
      'Washed heavyweight denim half-zip pullover jacket featuring a stand collar, metal quarter-zip hardware, and rolled cuffs.',
    details: [
      'Real garment photography cutout',
      'Enzyme-washed heavyweight denim',
      'Stand collar with silver half-zip closure',
    ],
    type: 'jacket',
    sizes: ['S', 'M', 'L', 'XL'],
    backAvailable: false,
    hangerOffsetY: 0.072,
    variants: [
      {
        color: 'forest',
        hex: '#243536',
        front: '/garments/denim-half-zip-jacket-forest-front.png',
        webp: '/garments/denim-half-zip-jacket-forest-front.webp',
        back: null,
        aspectRatio: 1.0169,
        model: null,
      },
      {
        color: 'indigo',
        hex: '#374357',
        front: '/garments/denim-half-zip-jacket-indigo-front.png',
        webp: '/garments/denim-half-zip-jacket-indigo-front.webp',
        back: null,
        aspectRatio: 1.0214,
        model: null,
      },
    ],
  },
  {
    id: 'sacred-art-layered-polo',
    name: 'LAYERED POLO SHIRT',
    price: 0,
    description:
      'Long-sleeve rugby polo sweatshirt built with layered striped shirting at the collar, cuffs, and hem, finished with chest graphic prints.',
    details: [
      'Real garment photography cutout',
      'Contrast striped collar, cuff, and hem layering',
      'Two-button placket and chest graphic print',
    ],
    type: 'shirt',
    sizes: ['S', 'M', 'L', 'XL'],
    backAvailable: false,
    hangerOffsetY: 0.072,
    variants: [
      {
        color: 'black',
        hex: '#101010',
        front: '/garments/sacred-art-layered-polo-black-front.png',
        webp: '/garments/sacred-art-layered-polo-black-front.webp',
        back: null,
        aspectRatio: 1.0312,
        model: null,
      },
      {
        color: 'grey',
        hex: '#D8D7D6',
        front: '/garments/sacred-art-layered-polo-grey-front.png',
        webp: '/garments/sacred-art-layered-polo-grey-front.webp',
        back: null,
        aspectRatio: 0.9946,
        model: null,
      },
    ],
  },
  {
    id: 'washed-half-zip-hoodie',
    name: 'SAGE HALF-ZIP HOODIE',
    price: 0,
    description:
      'Washed sage-green hooded anorak pullover with drawcord hood, half-zip neckline, horizontal chest seam, and cuffed sleeves.',
    details: [
      'Real garment photography cutout',
      'Garment-dyed sage washed canvas finish',
      'Structured hood with drawcords and half-zip front',
    ],
    type: 'hoodie',
    sizes: ['S', 'M', 'L', 'XL'],
    backAvailable: false,
    // Extra Y offset puts the hanger hook at the inner collar seam below the hood top
    hangerOffsetY: 0.145,
    variants: [
      {
        color: 'sage',
        hex: '#A6A99C',
        front: '/garments/washed-half-zip-hoodie-sage-front.png',
        webp: '/garments/washed-half-zip-hoodie-sage-front.webp',
        back: null,
        aspectRatio: 1.0235,
        model: null,
      },
    ],
  },
];

export function formatPriceINR(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}
