import type { Pair } from '../i18n/lang';

export type FoodGroup = 'tiffin' | 'meals' | 'nonveg' | 'protein' | 'snacks';
export interface Food { id: string; name: Pair; unit: Pair; group: FoodGroup; kcal: number; p: number; c: number; f: number }

const f = (id: string, group: FoodGroup, name: Pair, unit: Pair, kcal: number, p: number, c: number, fat: number): Food =>
  ({ id, group, name, unit, kcal, p, c, f: fat });

export const GROUPS: { id: FoodGroup; name: Pair }[] = [
  { id: 'tiffin', name: ['Tiffin', 'டிபன்'] },
  { id: 'meals', name: ['Meals', 'சாப்பாடு'] },
  { id: 'nonveg', name: ['Non-veg', 'அசைவம்'] },
  { id: 'protein', name: ['Protein', 'Protein'] },
  { id: 'snacks', name: ['Snacks', 'Snacks'] },
];

/** Typical home and hotel portions. Real plates vary, so treat these as good estimates. */
export const FOODS: Food[] = [
  f('idli', 'tiffin', ['Idli', 'இட்லி'], ['1 piece', '1'], 58, 2, 12, 0.2),
  f('dosa', 'tiffin', ['Plain dosa', 'தோசை'], ['1 medium', '1 நடுத்தரம்'], 168, 4, 29, 3.7),
  f('masaladosa', 'tiffin', ['Masala dosa', 'மசாலா தோசை'], ['1 hotel size', '1 ஹோட்டல் சைஸ்'], 320, 6, 48, 12),
  f('pongal', 'tiffin', ['Ven pongal', 'வெண் பொங்கல்'], ['1 cup', '1 கப்'], 300, 8, 42, 11),
  f('upma', 'tiffin', ['Upma', 'உப்புமா'], ['1 cup', '1 கப்'], 250, 6, 38, 8),
  f('chapati', 'tiffin', ['Chapati', 'சப்பாத்தி'], ['1 with oil', '1 எண்ணெயுடன்'], 120, 3.5, 19, 3.7),
  f('parotta', 'tiffin', ['Parotta', 'பரோட்டா'], ['1 piece', '1'], 300, 6, 40, 13),
  f('vada', 'tiffin', ['Medu vada', 'மெது வடை'], ['1 piece', '1'], 135, 4, 14, 7),
  f('ragi', 'tiffin', ['Ragi kanji', 'கேழ்வரகு கஞ்சி'], ['1 glass', '1 டம்ளர்'], 120, 3, 25, 0.7),
  f('oats', 'tiffin', ['Oats', 'ஓட்ஸ்'], ['40 g dry', '40 g'], 150, 5.3, 27, 2.7),

  f('rice', 'meals', ['White rice', 'சாதம்'], ['1 cup cooked', '1 கப்'], 195, 4, 43, 0.4),
  f('sambar', 'meals', ['Sambar', 'சாம்பார்'], ['1 cup', '1 கப்'], 130, 6, 18, 4),
  f('rasam', 'meals', ['Rasam', 'ரசம்'], ['1 cup', '1 கப்'], 40, 1.5, 6, 1),
  f('dal', 'meals', ['Dal', 'பருப்பு'], ['1 cup', '1 கப்'], 200, 12, 30, 4),
  f('curdrice', 'meals', ['Curd rice', 'தயிர் சாதம்'], ['1 cup', '1 கப்'], 205, 6, 32, 6),
  f('curd', 'meals', ['Curd', 'தயிர்'], ['100 g', '100 g'], 65, 3.5, 4.5, 3.5),
  f('sweetpotato', 'meals', ['Sweet potato', 'சர்க்கரைவள்ளி கிழங்கு'], ['100 g boiled', '100 g வேகவைத்தது'], 85, 1.6, 19, 0.1),

  f('biryani', 'nonveg', ['Chicken biryani', 'சிக்கன் பிரியாணி'], ['1 plate', '1 பிளேட்'], 650, 30, 75, 25),
  f('chickencurry', 'nonveg', ['Chicken curry', 'சிக்கன் குழம்பு'], ['1 cup', '1 கப்'], 290, 26, 8, 17),
  f('fishcurry', 'nonveg', ['Fish curry', 'மீன் குழம்பு'], ['1 cup', '1 கப்'], 210, 22, 6, 11),
  f('fishfry', 'nonveg', ['Fish fry', 'மீன் வறுவல்'], ['100 g', '100 g'], 215, 22, 5, 12),
  f('sardine', 'nonveg', ['Sardine (mathi)', 'மத்தி மீன்'], ['100 g', '100 g'], 208, 25, 0, 11.5),
  f('prawns', 'nonveg', ['Prawns', 'இறால்'], ['100 g', '100 g'], 99, 24, 0.2, 0.3),
  f('mutton', 'nonveg', ['Mutton curry', 'மட்டன் குழம்பு'], ['1 cup', '1 கப்'], 300, 26, 8, 18),

  f('egg', 'protein', ['Boiled egg', 'அவித்த முட்டை'], ['1 whole', '1 முழுசு'], 78, 6.3, 0.6, 5.3),
  f('eggwhite', 'protein', ['Egg white', 'முட்டை வெள்ளை'], ['1', '1'], 17, 3.6, 0.2, 0),
  f('omelette', 'protein', ['Omelette', 'ஆம்லெட்'], ['2 eggs', '2 முட்டை'], 200, 13, 1, 16),
  f('chicken', 'protein', ['Chicken breast', 'சிக்கன் breast'], ['100 g cooked', '100 g வேகவைத்தது'], 165, 31, 0, 3.6),
  f('paneer', 'protein', ['Paneer', 'பனீர்'], ['100 g', '100 g'], 296, 19, 4, 23),
  f('soya', 'protein', ['Soya chunks', 'மீல் மேக்கர்'], ['50 g dry', '50 g'], 172, 26, 16.5, 0.3),
  f('whey', 'protein', ['Whey protein', 'Whey protein'], ['1 scoop', '1 scoop'], 120, 24, 3, 1.5),
  f('sundal', 'protein', ['Sundal', 'சுண்டல்'], ['1 cup', '1 கப்'], 260, 13, 40, 6),
  f('sprouts', 'protein', ['Sprouts', 'முளைகட்டிய பயறு'], ['100 g', '100 g'], 105, 7, 19, 0.4),

  f('banana', 'snacks', ['Banana', 'வாழைப்பழம்'], ['1 medium', '1'], 105, 1.3, 27, 0.4),
  f('peanuts', 'snacks', ['Peanuts', 'வேர்க்கடலை'], ['30 g', '30 g'], 170, 7.7, 4.8, 14.8),
  f('milk', 'snacks', ['Milk', 'பால்'], ['250 ml', '250 ml'], 150, 8, 12, 8),
  f('tea', 'snacks', ['Tea or coffee', 'டீ / காபி'], ['1 with sugar', '1 சர்க்கரையுடன்'], 90, 2, 13, 3),
  f('coconut', 'snacks', ['Tender coconut', 'இளநீர்'], ['1', '1'], 46, 1.7, 9, 0.5),
];

export const foodById = new Map(FOODS.map((x) => [x.id, x]));
