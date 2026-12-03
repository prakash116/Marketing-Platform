# Influencer (creator) import — JSON field reference

Write your own creators in `creators.json` (or any file), then run, from the repo root:

```bash
pnpm --filter @aurevia/api db:import:creators                              # prisma/data/creators.json
pnpm --filter @aurevia/api db:import:creators D:/path/to/my-creators.json  # your own file
```

Local/dev only (it refuses to run when `NODE_ENV=production`). Re-running is safe: creators are
matched by `phone` and updated, and their images and lists are replaced, not duplicated.
Each entry is validated with the same rules the app uses, and a bad entry is reported and
skipped without stopping the others.

## File shape

```json
{ "creators": [ { ...one creator... }, { ... } ] }
```

## Creator fields

| Field          | Required | Type     | Rules / example                                                                     |
| -------------- | -------- | -------- | ----------------------------------------------------------------------------------- |
| `phone`        | **yes**  | string   | `+91` + 10 digits starting 6–9. Unique per creator. `"+918100000001"`               |
| `username`     | **yes**  | string   | 3–30 chars, `a-z 0-9 . _`, not starting/ending with `.`/`_`. Unique. `"priya.eats"` |
| `displayName`  | **yes**  | string   | 2–60 chars. `"Priya Sharma"`                                                        |
| `bio`          | no       | string   | Up to 500 chars.                                                                    |
| `city`         | no       | string   | Name or slug of a seeded city (list below). `"Delhi"`                               |
| `languages`    | no       | string[] | Language codes (list below), max 10. `["hi","en"]`                                  |
| `gender`       | no       | string   | `MALE`, `FEMALE`, `NON_BINARY`, `PREFER_NOT_TO_SAY`                                 |
| `dateOfBirth`  | no       | string   | `YYYY-MM-DD`. Never shown publicly.                                                 |
| `avatar`       | no       | image    | URL or file path (see Images). Square crop, 400×400.                                |
| `cover`        | no       | image    | URL or file path. Wide crop, 1600×600.                                              |
| `creatorTypes` | no       | string[] | Names from the list below, max 5. `["Food Blogger"]`                                |
| `categories`   | no       | string[] | Names from the list below, max 5. `["Food & Restaurants"]`                          |
| `platforms`    | no       | object[] | Max 10 — see Platform.                                                              |
| `rates`        | no       | object[] | Max 20 — see Rate. Always shown on the public profile.                              |
| `samples`      | no       | object[] | Max 12 — see Sample (the portfolio).                                                |
| `payout`       | no       | object   | See Payout. Needed before the creator can be paid.                                  |
| `verified`     | no       | boolean  | `true` shows the verified badge. Default `false`.                                   |

### Platform

| Field       | Required | Type    | Rules                                                                                   |
| ----------- | -------- | ------- | --------------------------------------------------------------------------------------- |
| `platform`  | **yes**  | string  | `INSTAGRAM`, `YOUTUBE`, `FACEBOOK`, `MOJ`, `JOSH`, `LINKEDIN`, `X`, `SNAPCHAT`, `OTHER` |
| `handle`    | **yes**  | string  | Letters, digits, `. _ -`; a leading `@` is removed.                                     |
| `url`       | **yes**  | string  | `https://…` and must match the platform's site (e.g. `instagram.com` for INSTAGRAM).    |
| `followers` | **yes**  | number  | Whole number. Shown as 12.4K / 1.2M.                                                    |
| `avgViews`  | no       | number  | Whole number.                                                                           |
| `isPrimary` | no       | boolean | The first one set `true` is primary; if none, the first platform is.                    |

### Rate

| Field         | Required          | Type   | Rules                                                                                                                       |
| ------------- | ----------------- | ------ | --------------------------------------------------------------------------------------------------------------------------- |
| `deliverable` | **yes**           | string | `INSTA_REEL`, `INSTA_STORY`, `INSTA_POST`, `YT_VIDEO`, `YT_SHORT`, `STORE_VISIT`, `EVENT_APPEARANCE`, `UGC_VIDEO`, `CUSTOM` |
| `customLabel` | only for `CUSTOM` | string | 2–60 chars. `"Menu tasting event"`                                                                                          |
| `pricePaise`  | **yes**           | number | **In paise** (₹ × 100). ₹1,500 → `150000`; ₹15,000 → `1500000`. Min `100`.                                                  |
| `note`        | no                | string | Up to 200 chars.                                                                                                            |

Each deliverable may appear once, except `CUSTOM`, which can repeat.

### Sample (portfolio item)

An image:

```json
{ "kind": "IMAGE", "image": "https://… or ./images/shoot.jpg", "title": "Café launch" }
```

Or a link to a post (Instagram, YouTube, Facebook, Moj, Josh, LinkedIn, X or Snapchat):

```json
{ "kind": "LINK", "url": "https://instagram.com/reel/abc123", "title": "Momo trail reel" }
```

`title` is optional (up to 100 chars).

### Payout

| Field       | Required | Type   | Rules                                        |
| ----------- | -------- | ------ | -------------------------------------------- |
| `upiId`     | **yes**  | string | `name@bank`, e.g. `"priya.sharma@okhdfc"`    |
| `pan`       | **yes**  | string | `ABCDE1234F` format. Stored encrypted.       |
| `legalName` | **yes**  | string | 2–100 chars, the name on the PAN.            |
| `gstin`     | no       | string | 15-character GSTIN, e.g. `"27BXVPV5678K1Z3"` |

## Images

Any image field (`avatar`, `cover`, a sample's `image`) takes either:

- an **http(s) URL**, which is downloaded at import time, or
- a **file path relative to the JSON file**, e.g. `"./images/priya.jpg"`.

JPEG, PNG and WebP are accepted. Each image is processed like a real upload (resized, converted
to WebP, location/EXIF data stripped) and stored in local MinIO. If `avatar` or `cover` is
left out — or a URL fails to download — a coloured placeholder with the creator's initials is
used instead, so the import never fails just because of a picture.

## Allowed values

**Cities:** Delhi, New Delhi, Noida, Gurugram, Ghaziabad, Faridabad, Mumbai, Bengaluru, Pune,
Hyderabad, Jaipur, Lucknow, Chandigarh

**Creator types:** Content Creator, Food Blogger, Chef, Traveller/Tourist, Video Editor,
Photographer, Actor/Actress, Model, Anchor, UGC Creator, Other

**Categories:** Food & Restaurants, Beauty & Salon, Fitness & Gym, Fashion, Education & Coaching,
Health & Clinics, Retail, Travel, Tech, Other

**Language codes:** `hi` Hindi, `en` English, `pa` Punjabi, `bn` Bengali, `mr` Marathi,
`gu` Gujarati, `ta` Tamil, `te` Telugu, `kn` Kannada, `ml` Malayalam, `ur` Urdu, `or` Odia,
`as` Assamese, `bho` Bhojpuri

## What the import works out for you

- **Profile status:** `ACTIVE` (public, can apply to jobs) once display name, username, city,
  bio, avatar, at least one platform and at least one rate are present; otherwise `DRAFT`.
- **Completion %**, **total followers** (sum of all platforms) and onboarding are set
  automatically.

## Logging in as an imported creator

Imported creators appear in the app and on their public page (`/c/<username>`) straight away.
To also **log in** as one, add their phone to `OTP_TEST_PHONES` in `apps/api/.env`, restart the
API, and use OTP `123456`.
