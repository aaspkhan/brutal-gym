# Brutal Fitness Unisex: website

A 3D website for the gym on Babu Rao Street, Cuddalore, in English and Tamil. Vite, React, TypeScript and Three.js. No server and no database: everything a visitor enters stays on their own phone.

## Run it

Needs Node.js 20.19 or newer.

```
npm install
npm run dev       open the address it prints
npm run build     makes the finished site in dist/
npm run preview   shows the finished site
```

## Put it on Vercel

1. Push this folder to a GitHub repository. `node_modules` and `dist` are left out automatically.
2. On vercel.com choose Add New, Project, and pick the repository. Vercel detects Vite. Change nothing and press Deploy.

Or, from this folder, run `npx vercel` for a test link and `npx vercel --prod` for the final one.

The picture shown when the link is shared on WhatsApp uses the address Vercel gives the project. With your own domain, add an environment variable `SITE_URL`, for example `https://brutalfitness.in`, and deploy again.

## Change the facts

Everything is in `src/config/site.ts`:

| What | Where |
| --- | --- |
| WhatsApp and phone numbers | `whatsapp`, `phones` |
| Batch timings | `BATCHES`, `SUNDAY` |
| New Year offer | `offer`. Set `active: false` when it ends and the blue section disappears |
| Google rating | `google` |
| "Website by" line in the footer | `credit` |
| Preview or real site | `live` |

While `live` is `false`, Google is told not to list the site and the footer says it is a preview. Set it to `true` after the gym approves.

If you replace a photo in `public/img`, give the new file a new name, so phones that visited before do not keep the old one.

## Useful links

Add these to the end of the website address:

| Link | What it does |
| --- | --- |
| `#checkin` | Marks today as a gym day on that phone. Print it as a QR code at the door |
| `#tool-timer` | Opens the timer. Also `body`, `food`, `plan`, `muscle`, `bar`, `fat`, `log` |
| `#join` | Opens the joining form |

## Before it goes public

- Get the gym's written permission for the logo, the photos and the two people shown.
- Confirm the opening time: the banner says 4 AM, Google says 5 AM.
- Confirm the machine names in `src/sections/Gallery.tsx` and the coach's details in `src/sections/Coach.tsx`.
- The calculators give estimates for healthy adults. They are not medical advice.
