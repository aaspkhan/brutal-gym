/**
 * Every fact on the website lives in this file.
 * Change a price, a phone number or a timing here and the whole site follows.
 */
export const SITE = {
  name: 'Brutal Fitness Unisex',
  brand: 'Brutal Fitness',
  team: 'Team Brutal',

  /**
   * false = preview: search engines are told to stay away and the footer says
   * this is a preview. Set to true once the gym has approved the site.
   */
  live: false,

  /** WhatsApp number with country code, digits only. */
  whatsapp: '919384379577',
  phones: [
    { tel: '+919384379577', text: '93843 79577' },
    { tel: '+919384786322', text: '93847 86322' },
  ],

  address: {
    en: ['14, Babu Rao Street, Muthaiya Nagar', 'Thirupapuliyur, Cuddalore 607002'],
    ta: ['14, பாபு ராவ் தெரு, முத்தையா நகர்', 'திருப்பாதிரிப்புலியூர், கடலூர் 607002'],
    street: '14, Babu Rao Street, Muthaiya Nagar, Thirupapuliyur',
    city: 'Cuddalore',
    region: 'Tamil Nadu',
    postcode: '607002',
  },
  geo: { lat: 11.7490284, lng: 79.7476564 },
  mapLink: 'https://maps.app.goo.gl/eY8WVjMUaLroLxJZ9',

  instagram: {
    gym: { handle: '__brutal__fitness__cuddalore', url: 'https://www.instagram.com/__brutal__fitness__cuddalore/' },
    coach: { handle: '_jagan_varadharaj', url: 'https://www.instagram.com/_jagan_varadharaj/' },
  },

  /** The New Year poster: annual membership, limited period. */
  offer: { price: 9999, days: 365, year: 2027, active: true },

  /** Google rating as read from the Maps listing in December 2026. */
  google: { rating: 5.0, reviews: 4 },

  /** Fill these in to show "Website by …" in the footer. */
  credit: { name: '', url: '' },
} as const;

/** Batches in 24-hour decimals, Monday to Saturday, from the gym's banner. */
export const BATCHES = [
  { id: 'gm', who: 'gents', from: 4, to: 10 },
  { id: 'l', who: 'ladies', from: 10, to: 12 },
  { id: 'ge', who: 'gents', from: 16, to: 22 },
] as const;

/** Sunday hours, from the Google listing. */
export const SUNDAY = { from: 5.5, to: 11 } as const;

export type Batch = (typeof BATCHES)[number];

/** A WhatsApp link to the gym with the message already typed. */
export const wa = (text: string) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

/** 16 -> "4 PM", 5.5 -> "5:30 AM" */
export const clock12 = (h: number) => {
  const hh = Math.floor(h) % 24, mm = Math.round((h % 1) * 60);
  return `${hh % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${hh < 12 ? 'AM' : 'PM'}`;
};
