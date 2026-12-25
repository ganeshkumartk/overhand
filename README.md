# Overhand

Corporate gifting website with an admin. Next.js 16.5.3 (App Router), React 19.3, Tailwind CSS 4.3, TypeScript, three.js.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
npm run photos                   # makes the web sizes of every picture in photos/ (about a minute)
node scripts/admin-create.mjs   # choose the user name and password for the admin
npm run dev                     # http://localhost:3000
npm test                        # prices, dates, picker, catalogue, import, sign-in
npm run build && npm start
```

The admin is at `/packing-room`. Change that address with `ADMIN_PATH` in `.env.local`. It is not linked from the site. Read `data/README.md` for the import format, uploads and hosting.

## Change things

| What | Where |
| --- | --- |
| Categories, products, prices, pictures, 3D files, boxes, contact details, delivery and setup charges | The admin |
| First content, before anyone has used the admin | `data/seed/` |
| Occasion pages | `lib/occasions.ts` |
| Guides | `lib/guides.ts` and `content/guides.tsx` |
| Questions and policies | `lib/help.ts` |
| Crafts, shelves, kinds of marking | `lib/brand.ts` |
| Tax limits, how delivery days grow, budgets offered | `lib/site.ts` |
| Colours, type, spacing | `app/globals.css` (`@theme`) |

A picture can also be added in code: put a file in `photos/`, run `npm run photos` and use its name.

## The 3D studio

`lib/studio/engine.ts` draws any product that has a GLB file. In a GLB, name the material that may change colour `finish` and the part that takes a logo `brand`. Without those names the first material and the largest part are used.

## Sharing without a server

`npm run preview` makes a static copy in `preview/` that opens from any folder. The admin and the brief form need a server, so they are not in it.

## Before launch

See the last sections of the pricing document. In short: name check, real contact details and domain, supplier quotes, GST rates, a lawyer for `lib/help.ts`, own photographs.
