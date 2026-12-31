/**
 * Runs after the two Vite builds: puts the real page content, the link-preview
 * tags and the business details into dist/index.html, so WhatsApp, Google and
 * slow phones all get a complete page before any JavaScript runs.
 */
import { createHash } from 'node:crypto';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';

const { render, SITE, BATCHES, SUNDAY, QA } = await import('../.ssr/entry-server.js');

// On Vercel the address is known by itself. Elsewhere set SITE_URL=https://your-domain
const host = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/$/, '');
const title = 'Brutal Fitness Unisex, Cuddalore';
const pitch = SITE.offer.active
  ? `Walk in alone. Leave with a pack. New Year offer: ₹${SITE.offer.price.toLocaleString('en-IN')} for a full year.`
  : 'Walk in alone. Leave with a pack.';

const hhmm = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
const business = {
  '@context': 'https://schema.org',
  '@type': 'ExerciseGym',
  name: SITE.name,
  image: `${host}/og.jpg`,
  ...(host && { url: host }),
  telephone: SITE.phones[0].tel,
  address: { '@type': 'PostalAddress', streetAddress: SITE.address.street, addressLocality: SITE.address.city, addressRegion: SITE.address.region, postalCode: SITE.address.postcode, addressCountry: 'IN' },
  geo: { '@type': 'GeoCoordinates', latitude: SITE.geo.lat, longitude: SITE.geo.lng },
  hasMap: SITE.mapLink,
  sameAs: [SITE.instagram.gym.url],
  openingHoursSpecification: [
    ...BATCHES.map((b) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: hhmm(b.from), closes: hhmm(b.to) })),
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Sunday', opens: hhmm(SUNDAY.from), closes: hhmm(SUNDAY.to) },
  ],
};
const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: QA.map((x) => ({ '@type': 'Question', name: x.q[0], acceptedAnswer: { '@type': 'Answer', text: x.a[0] } })) };
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const head = [
  SITE.live ? '' : '<meta name="robots" content="noindex, nofollow">',
  host && `<link rel="canonical" href="${host}/">`,
  '<meta property="og:type" content="website">',
  `<meta property="og:title" content="${title}">`,
  `<meta property="og:description" content="${pitch}">`,
  host && `<meta property="og:url" content="${host}/">`,
  `<meta property="og:image" content="${host}/og.jpg">`,
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  `<meta property="og:image:alt" content="${title}: wolf logo">`,
  '<meta name="twitter:card" content="summary_large_image">',
  '<link rel="preload" href="/3d/wolf.webp" as="image" type="image/webp" crossorigin="anonymous">',
  '<link rel="preload" href="/3d/logo.webp" as="image" type="image/webp" crossorigin="anonymous">',
  ld(business),
  ld(faq),
].filter(Boolean).join('\n');

const file = new URL('../dist/index.html', import.meta.url);
const page = (await readFile(file, 'utf8')).replace('<!--head-->', () => head).replace('<!--app-->', render);
await writeFile(file, page);

// The offline copy: a new build id whenever the page or any picture changes, and the list of
// files the tools need, so they work with no signal after a single visit.
const dist = new URL('../dist/', import.meta.url);
const files = (await readdir(dist, { recursive: true })).map((f) => f.replaceAll('\\', '/')).filter((f) => /^(assets|fonts|img|3d)\/.+\.\w+$/.test(f)).sort();
const id = createHash('sha1').update(page);
for (const f of files) id.update(f).update(await readFile(new URL(f, dist)));
const keep = files.filter((f) => /^(assets|fonts|3d)\//.test(f) || /^img\/(wolf-mark|eyes|fleck)\./.test(f)).map((f) => `/${f}`);
const sw = new URL('sw.js', dist);
await writeFile(sw, (await readFile(sw, 'utf8')).replace('__BUILD__', id.digest('hex').slice(0, 10)).replace("['__FILES__']", JSON.stringify(keep)));
await writeFile(new URL('../dist/robots.txt', import.meta.url), `User-agent: *\nAllow: /\n${SITE.live && host ? `Sitemap: ${host}/sitemap.xml\n` : ''}`);
if (SITE.live && host) await writeFile(new URL('../dist/sitemap.xml', import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${host}/</loc></url></urlset>\n`);
await rm(new URL('../.ssr', import.meta.url), { recursive: true, force: true });

console.log(`Prerendered ${(page.length / 1024).toFixed(0)} KB of HTML for ${host || 'an unknown address'}.`);
if (!host) console.log('Note: SITE_URL is not set, so link previews outside Vercel will not find the picture.');
