/* ==========================================================================
   Mar's Cafe — Menu Catalog, Customization Options & Bundles
   ========================================================================== */

const MARS_MENU = [
  // ---------- COFFEE & ESPRESSO ----------
  {
    id: 'cappuccino',
    name: 'Vanilla Bean Cappuccino',
    category: 'coffee',
    price: 5.25,
    image: 'images/cappuccino.jpg',
    description:
      'Classic harmony of double-shot house espresso, steamed milk, and airy microfoam infused with real Madagascar vanilla bean paste.',
    notes: ['Vanilla Bean', 'Airy Foam', 'Signature'],
    tags: ['popular', 'signature', 'gluten-free'],
    calories: 140,
    prep: '4 min',
    allergens: 'Dairy (oat/almond available)',
    customizable: 'coffee',
    allowsIced: false,
    defaultTemp: 'Hot'
  },
  {
    id: 'cold-brew',
    name: 'Salted Caramel Cold Brew',
    category: 'coffee',
    price: 5.50,
    image: 'images/cold-brew.jpg',
    description:
      'Slow-steeped for 18 hours for ultra-smooth sweetness, served over crystal ice and crowned with thick sea-salted caramel cold foam.',
    notes: ['Caramel', 'Sea Salt', 'Smooth'],
    tags: ['popular', 'iced', 'gluten-free'],
    calories: 190,
    prep: '3 min',
    allergens: 'Dairy cold foam',
    customizable: 'iced-coffee',
    allowsIced: false,
    defaultTemp: 'Iced'
  },
  {
    id: 'matcha-espresso',
    name: 'Uji Matcha Espresso Fusion',
    category: 'coffee',
    price: 6.25,
    image: 'images/matcha-espresso.jpg',
    description:
      'Three luminous layers: creamy chilled oat milk, whisked ceremonial Uji matcha, and a bold single shot of Mar\'s house espresso.',
    notes: ['Ceremonial Matcha', 'Earthy', 'Layered'],
    tags: ['new', 'signature', 'iced', 'gluten-free'],
    calories: 175,
    prep: '5 min',
    allergens: 'None with oat milk',
    customizable: 'iced-coffee',
    allowsIced: false,
    defaultTemp: 'Iced'
  },

  // ---------- FRESH PASTRIES ----------
  {
    id: 'butter-croissant',
    name: 'Flaky Butter Croissant',
    category: 'pastries',
    price: 4.50,
    image: 'images/croissant.jpg',
    description:
      '27-layer laminated French pastry made with cultured Brittany butter and cold-fermented for 72 hours. Baked golden every morning.',
    notes: ['Cultured Butter', 'Honeycomb', 'Warm'],
    tags: ['popular', 'signature'],
    calories: 290,
    prep: '2 min',
    allergens: 'Wheat, Dairy, Egg',
    customizable: 'pastry'
  },
  {
    id: 'pain-au-chocolat',
    name: 'Pain au Chocolat',
    category: 'pastries',
    price: 5.25,
    image: 'images/pain-au-chocolat.jpg',
    description:
      'Shatter-crisp laminated dough folded around two generous batons of 70% dark Valrhona chocolate for a bittersweet molten center.',
    notes: ['70% Dark Chocolate', 'Crisp', 'Rich'],
    tags: ['popular'],
    calories: 340,
    prep: '2 min',
    allergens: 'Wheat, Dairy, Egg, Soy',
    customizable: 'pastry'
  },
  {
    id: 'cinnamon-roll',
    name: 'Cinnamon Brioche Roll',
    category: 'pastries',
    price: 5.50,
    image: 'images/cinnamon-roll.jpg',
    description:
      'Pillow-soft golden brioche spiraled with fragrant Ceylon cinnamon sugar and brown butter, finished with tangy whipped cream cheese glaze.',
    notes: ['Ceylon Cinnamon', 'Brioche', 'Glazed'],
    tags: ['new'],
    calories: 430,
    prep: '2 min',
    allergens: 'Wheat, Dairy, Egg',
    customizable: 'pastry'
  },
  {
    id: 'basque-cheesecake',
    name: 'Burnt Basque Cheesecake',
    category: 'pastries',
    price: 6.75,
    image: 'images/basque-cheesecake.jpg',
    description:
      'Baked high for a deeply caramelized mahogany top and an impossibly lush, custard-like vanilla center. Naturally crustless and gluten-free.',
    notes: ['Caramelized', 'Custard Center', 'Vanilla'],
    tags: ['popular', 'gluten-free'],
    calories: 390,
    prep: '2 min',
    allergens: 'Dairy, Egg',
    customizable: 'chilled-pastry'
  }
];

const MARS_PAIRINGS = [
  {
    id: 'bundle-morning',
    name: 'The Morning Ritual',
    description: 'Vanilla Bean Cappuccino + Flaky Butter Croissant',
    items: ['cappuccino', 'butter-croissant'],
    bundleDiscount: 1.25
  },
  {
    id: 'bundle-chocolate',
    name: 'Caramel & Cocoa Duo',
    description: 'Salted Caramel Cold Brew + Pain au Chocolat',
    items: ['cold-brew', 'pain-au-chocolat'],
    bundleDiscount: 1.50
  },
  {
    id: 'bundle-afternoon',
    name: 'Matcha & Custard Treat',
    description: 'Uji Matcha Espresso Fusion + Burnt Basque Cheesecake',
    items: ['matcha-espresso', 'basque-cheesecake'],
    bundleDiscount: 1.75
  }
];

const CUSTOMIZATION_SCHEMAS = {
  coffee: [
    {
      key: 'size',
      label: 'Size',
      required: true,
      wide: false,
      choices: [
        { id: 'small', name: 'Small (8 oz)', price: -0.50 },
        { id: 'regular', name: 'Regular (12 oz)', price: 0, default: true },
        { id: 'large', name: 'Large (16 oz)', price: 0.85 }
      ]
    },
    {
      key: 'temp',
      label: 'Temperature',
      required: true,
      wide: false,
      choices: [
        { id: 'hot', name: 'Hot', price: 0, default: true },
        { id: 'iced', name: 'Over Ice', price: 0.25 }
      ]
    },
    {
      key: 'milk',
      label: 'Milk Choice',
      required: true,
      wide: false,
      choices: [
        { id: 'whole', name: 'Whole Milk', price: 0, default: true },
        { id: 'oat', name: 'Barista Oat', price: 0.75 },
        { id: 'almond', name: 'Almond Milk', price: 0.75 },
        { id: 'skim', name: 'Skim Milk', price: 0 }
      ]
    },
    {
      key: 'espresso',
      label: 'Espresso Shots',
      required: true,
      wide: false,
      choices: [
        { id: 'double', name: 'Double (Std)', price: 0, default: true },
        { id: 'triple', name: 'Triple Shot', price: 1.00 },
        { id: 'decaf', name: 'Decaf Blend', price: 0 }
      ]
    },
    {
      key: 'sweetness',
      label: 'Sweetness',
      required: true,
      wide: false,
      choices: [
        { id: 'none', name: 'Unsweetened', price: 0 },
        { id: 'light', name: 'Half Sweet', price: 0 },
        { id: 'regular', name: 'Regular', price: 0, default: true },
        { id: 'extra', name: 'Extra Sweet', price: 0 }
      ]
    }
  ],
  'iced-coffee': [
    {
      key: 'size',
      label: 'Size',
      required: true,
      wide: false,
      choices: [
        { id: 'regular', name: 'Regular (14 oz)', price: 0, default: true },
        { id: 'large', name: 'Large (20 oz)', price: 0.95 }
      ]
    },
    {
      key: 'ice',
      label: 'Ice Level',
      required: true,
      wide: false,
      choices: [
        { id: 'light', name: 'Light Ice', price: 0 },
        { id: 'regular', name: 'Regular Ice', price: 0, default: true },
        { id: 'extra', name: 'Extra Ice', price: 0 }
      ]
    },
    {
      key: 'milk',
      label: 'Milk / Cream',
      required: true,
      wide: false,
      choices: [
        { id: 'oat', name: 'Barista Oat', price: 0, default: true },
        { id: 'whole', name: 'Whole Milk', price: 0 },
        { id: 'almond', name: 'Almond Milk', price: 0.50 }
      ]
    },
    {
      key: 'sweetness',
      label: 'Sweetness',
      required: true,
      wide: false,
      choices: [
        { id: 'none', name: 'Unsweetened', price: 0 },
        { id: 'light', name: 'Half Sweet', price: 0 },
        { id: 'regular', name: 'Regular', price: 0, default: true }
      ]
    }
  ],
  espresso: [
    {
      key: 'shots',
      label: 'Pull Style',
      required: true,
      wide: false,
      choices: [
        { id: 'double', name: 'Double (Std)', price: 0, default: true },
        { id: 'ristretto', name: 'Ristretto', price: 0 },
        { id: 'lungo', name: 'Lungo', price: 0 },
        { id: 'decaf', name: 'Decaf Double', price: 0 }
      ]
    },
    {
      key: 'extraShot',
      label: 'Extra Shot',
      required: false,
      wide: false,
      choices: [
        { id: 'no', name: 'Standard (2)', price: 0, default: true },
        { id: 'yes', name: 'Make it Triple', price: 1.00 }
      ]
    },
    {
      key: 'side',
      label: 'Accompaniment',
      required: false,
      wide: false,
      choices: [
        { id: 'sparkling', name: 'Sparkling Water', price: 0, default: true },
        { id: 'splash', name: 'Warm Milk Splash', price: 0.35 }
      ]
    }
  ],
  pastry: [
    {
      key: 'serve',
      label: 'Serving Preference',
      required: true,
      wide: true,
      choices: [
        { id: 'warm', name: 'Warm It Up', price: 0, default: true },
        { id: 'room', name: 'Room Temperature', price: 0 }
      ]
    },
    {
      key: 'accompaniment',
      label: 'Add a Side',
      required: false,
      wide: true,
      choices: [
        { id: 'none', name: 'No Side', price: 0, default: true },
        { id: 'butter', name: 'Cultured Butter', price: 0.50 },
        { id: 'jam', name: 'Raspberry Jam', price: 0.75 }
      ]
    }
  ],
  'chilled-pastry': [
    {
      key: 'packing',
      label: 'Presentation',
      required: true,
      wide: true,
      choices: [
        { id: 'plate', name: 'Chilled & Ready', price: 0, default: true },
        { id: 'giftbox', name: 'Ribbon Gift Box', price: 1.00 }
      ]
    },
    {
      key: 'utensil',
      label: 'Utensils',
      required: false,
      wide: true,
      choices: [
        { id: 'yes', name: 'Include Fork & Napkin', price: 0, default: true },
        { id: 'no', name: 'No Utensils', price: 0 }
      ]
    }
  ]
};

const PROMO_CODES = {
  MARS10: { type: 'percent', value: 0.10, label: '10% off your order' },
  WELCOME: { type: 'fixed', value: 2.00, label: '$2.00 welcome discount' },
  MORNING: { type: 'percent', value: 0.15, label: '15% off morning treat' }
};

const TAX_RATE = 0.0825;
const DELIVERY_FEE = 2.99;
