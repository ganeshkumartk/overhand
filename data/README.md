# The data of the website

Everything a person can change in the admin lives here.

| What | Where |
| --- | --- |
| Products, categories, boxes, settings, briefs, the log | `data/overhand.db`, one SQLite file |
| Uploaded pictures and 3D models | `data/uploads/`, shown at `/uploads/...` |
| The first content | `data/seed/*.json` |

`data/seed` is only the start. When the website runs for the first time it copies the seed into the database. A new item in a seed file is added on the next start. An item that is already in the database is never changed by the seed, and one that was deleted does not come back. To throw the catalogue away and load the seed again, stop the website and run `node scripts/admin-seed.mjs --fresh`. Briefs stay.

Keep `overhand.db`, `overhand.db-*` and `uploads/` out of git. They hold the names and addresses of people who wrote to you.

## Sign in

```bash
node scripts/admin-create.mjs
```

It asks for a username and a password and writes `ADMIN_USER`, `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` to `.env.local`. Restart the website. There is no default password, and nobody can sign in before this is done. With `--print` it only shows the three lines, to copy into the settings of a host.

- The address is `/packing-room`. Set `ADMIN_PATH` to choose another, for example `ADMIN_PATH=blue-door`.
- A session lasts 12 hours. After five wrong passwords from one address it waits 15 minutes.
- A forgotten password: run the command again. It also signs everyone out and replaces a password that was changed under Settings.

## Back up

Stop the website and copy the `data` folder. To copy while it runs, use `sqlite3 data/overhand.db ".backup copy.db"` and copy `data/uploads` as well. After putting a backup back, start the website, open Settings and press "Refresh the public pages".

The export on the Import page holds products and categories only, not boxes, settings, briefs or pictures.

## Run it on Vercel

Vercel has no disk that stays, so two things have to live elsewhere.

1. **Database, Turso.** Make a database at turso.tech and set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. An empty database fills itself from the seed. To take your own data along, use `turso db create overhand --from-file data/overhand.db`.
2. **Files, Vercel Blob.** Add a public Blob store to the project. Vercel sets `BLOB_READ_WRITE_TOKEN` and new uploads go there. Files that are already in `data/uploads` have to be uploaded again in the admin.

Without Turso the site on Vercel still shows the seed, but nobody can sign in and briefs are only forwarded.
If the site runs on several servers at once, a change shows at once on one of them and on the others after their pages are made again.

## Other settings

| Name | What it does |
| --- | --- |
| `OVERHAND_DATA_DIR` | another folder for the database and the uploads |
| `BRIEF_WEBHOOK_URL` | also sends each brief to this address |
| `RESEND_API_KEY`, `BRIEF_TO`, `BRIEF_FROM` | also sends each brief by email |

## Import

Open Import in the admin. It takes CSV (UTF-8, also from Excel, with commas, semicolons or tabs) and JSON, up to 4 MB and 5,000 rows. You see what is new, changed, the same and wrong before anything is saved. Wrong rows are left out and can be downloaded with the reason.

- A row finds its product by `slug`. Without a slug it is made from the name.
- A column that is not in the file leaves the old value alone. An empty cell empties the field, except for `days`, `range` and `active`.
- "Only update prices" reads `slug` and `prices`.
- New products need `name`, `category`, `prices` and `days`.

| Column | How it is written |
| --- | --- |
| slug | `steel-bottle-750` |
| name | `Steel bottle, 750 ml` |
| category | `bottles`, or the name of the category |
| range | `everyday` or `original` |
| blurb, body | plain text. An empty line in `body` starts a new paragraph |
| prices | `50:420 \| 100:395 \| 500:360`, quantity and price for one piece before GST. With one price end with a bar, `100:45 \|`, or Excel makes it a time |
| days | working days for the smallest order |
| images | `ceramic-mug \| https://example.com/a.jpg`, picture keys, upload addresses or https links |
| model | `/uploads/cup-1a2b3c4d.glb` |
| colours | `Black #222222 \| White #f4f4f0` |
| marks | `laser engraving \| uv print` |
| spec | `Size: A5 \| Pages: 160` |
| tags | `travel \| gym` |
| active | `yes` or `no` |
| shelf | `finish`, `use` or `keep`. Originals need one |
| craft, life, life_days | only for originals |

Categories have their own file with `slug, name, line, order, image, drawer, active`.
JSON uses the same names, with lists and numbers. The example on the page shows it. To write a bar inside a value, put a backslash in front of it.

Pictures from https links are downloaded and kept. Only use pictures you own or have permission for.
In an export a cell that starts with `=`, `+`, `-` or `@` gets a single quote in front, so that a spreadsheet does not run it as a formula. The import takes it off again.
