# RealAIApps.com

Honest AI tool reviews, comparisons and tutorials in English and Roman Urdu.

This is a Next.js website with **no database and no login**. All content lives in files in this repo:
articles are MDX files in `content/`, and the tools data is in `data/tools/`. Every page is built ahead of
time, so the site is fast and Cloudflare's free plan is enough to host it.


---

## 1. Run it on your computer

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Pages reload when you save a file.

Other commands:

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the full site into `out/`, the same way Cloudflare does. Run this before you push. |
| `npm run preview` | Serves the built `out/` folder the way Cloudflare does, at http://localhost:8787 |
| `npm run deploy` | Builds and puts the site live on realaiapps.com (see section 5) |
| `npm run typecheck` | Checks the TypeScript code |
| `npm test` | Runs the unit tests (Tool Finder matching, prompt templates, data checks) |

**If something is wrong in an article or a tool file, the build stops and tells you the file and the
problem.** For example:

```
content/reviews/canva-review.mdx: unknown tool "canvaa". Known tools: chatgpt, claude, gemini, ...
```

Fix the line it names and run the command again.

---

## 2. Add an article

There are five article types. Each has a folder and a template:

| Type | Folder | Address on the site | Template |
| --- | --- | --- | --- |
| Blog post (opinion, guide, news, experiment) | `content/blog/` | `/blog/<slug>` | `content/_templates/blog.mdx` |
| Review of one tool | `content/reviews/` | `/reviews/<slug>` | `content/_templates/review.mdx` |
| Best tools list | `content/lists/` | `/best/<slug>` | `content/_templates/list.mdx` |
| Comparison of two tools | `content/comparisons/` | `/compare/<slug>` | `content/_templates/comparison.mdx` |
| Tutorial (English or Roman Urdu) | `content/tutorials/` | `/tutorials/<slug>` | `content/_templates/tutorial.mdx` |

**The `/blog` page lists every article of every type**, newest first, 12 per page, with tabs for each type
(`/blog/type/reviews`, `/blog/type/best` and so on). Blog posts also need `category` (`guide`, `opinion`,
`update` or `experiment`) and `evergreen` (`true` or `false`). Set `evergreen: false` for news: the post then
says "This post is about news from <date>. Things may have changed." A blog post can't use the slug `page` or
`type`.

`[ADD YOUR EXPERIENCE]` and `[SCREENSHOT]` notes are highlighted with `npm run dev` and removed from the live
site, so a post can go live before every note is filled in.

Steps:

1. Copy the template into the right folder. The file name is the address: `content/reviews/canva-review.mdx`
   becomes `/reviews/canva-review`. Use lowercase letters, numbers and hyphens only.
2. Fill in the frontmatter (the part between the `---` lines). See the fields below.
3. Make a 1200×630 cover image and save it as `public/images/<slug>/cover.png`.
4. Write the article under the frontmatter.
5. Keep `draft: true` while you work: drafts show with `npm run dev` but are never published. Set
   `draft: false` when it's ready.

### Frontmatter fields (all articles)

| Field | What to write |
| --- | --- |
| `title` | The article title (up to 110 characters) |
| `description` | One or two sentences, **up to 155 characters**. Google shows this in search results. |
| `slug` | Must be the same as the file name, without `.mdx` |
| `type` | `blog`, `review`, `list`, `comparison` or `tutorial`. Must match the folder. |
| `language` | `en` or `roman-urdu`. Roman Urdu articles get a badge and appear on `/urdu`. |
| `publishedAt` | The day you first published it, as `YYYY-MM-DD` |
| `updatedAt` | The day you last changed it. **Update this every time you edit an article.** |
| `author` | Your name |
| `coverImage` | `/images/<slug>/cover.png` |
| `coverAlt` | A few words describing the cover image (required, for blind readers) |
| `tags` | A short list, like `[students, writing]`. Used for related articles and search. |
| `tools` | Slugs of the tools the article covers, from `data/tools/` |
| `draft` | `true` or `false` |
| `faq` | Optional list of `question` and `answer`. Show it with `<FAQ />` and Google gets it too. |

### Extra fields for each type

- **review:** `toolSlug`, `verdict` (`rating` from 0 to 10, or `null` for "Rating coming soon", plus `bestFor`,
  `notFor`, `summary`), `pros` and `cons`.
  If the tool in `data/tools/` also has a `rating`, the two numbers must match.
- **list:** `audience` (who the list is for).
- **comparison:** `toolA`, `toolB`, `winner` (`toolA`'s slug, `toolB`'s slug or `depends`) and `useCase`.
- **tutorial:** `difficulty` (`beginner` or `intermediate`) and `timeNeeded` (like `"20 minutes"`).
  Optional:
  - `videoId`: the 11-character ID from a YouTube link. The video shows at the top instead of the cover.
    Add `videoUploadDate` too: the day the video went live.
  - `translationOf`: the slug of the same tutorial in the other language. Both versions link to each other.

### Components you can use in articles

| Component | What it shows |
| --- | --- |
| `<VerdictBox />` | The verdict from the frontmatter (reviews only) |
| `<ProsCons />` | The pros and cons from the frontmatter (reviews only) |
| `<PricingTable tool="gamma" />` | Free plan, paid plans and the date the price was checked |
| `<ToolCard tool="gamma" />` | A card with the tool's description, free plan badge, price and a button |
| `<ComparisonTable tools={["chatgpt", "claude"]} />` | Tools side by side |
| `<AffiliateButton tool="gamma">Try Gamma</AffiliateButton>` | A button to the tool (uses its affiliate link if it has one) |
| `<Step number={1} title="...">...</Step>` | A numbered tutorial step. Steps also go to Google as a how-to. |
| `<PromptBox>...</PromptBox>` | A prompt with a Copy button |
| `<Screenshot src="/images/<slug>/shot.png" alt="..." caption="..." />` | A screenshot (see section 4) |
| `<Callout type="tip">...</Callout>` | A highlighted note. Types: `tip`, `warning`, `local` |
| `<FAQ />` | The questions from the frontmatter |
| `<YouTube id="VIDEO_ID" title="..." />` | A video that only loads when the reader clicks play |
| `<AffiliateDisclosure />` | The affiliate notice (added automatically when an article has affiliate links) |
| `<ToolFinderBox task="youtube-thumbnail" />` | The ranked picks for one Tool Finder task, with a link to the full finder (see section 7) |
| `<PromptTemplateBox slug="fiverr-gig-description" />` | A Prompt Generator form with a Copy button (see section 7) |

Normal Markdown works too: `## headings`, lists, **bold**, [links](https://example.com) and tables.
Headings (`##` and `###`) build the table of contents.

**Placeholders:** the sample articles contain `[ADD YOUR EXPERIENCE: ...]` and `[SCREENSHOT: ...]`.
Replace every one with your own testing before you publish. Placeholders are never sent to Google, but
readers can see them.

---

## 3. Add a tool or update a price

Tools are in the `data/tools/` folder, **one file per category**: `chatbot.json`, `agents.json`, `writing.json`,
`coding.json`, `prompting.json`, `image.json`, `design.json`, `video.json` (editing), `video-generation.json`,
`voice.json`, `music.json`, `transcription.json`, `presentation.json`, `research.json`, `automation.json`
and `productivity.json`. The file a tool is in sets its category.

To update a price, change `cheapestPaidPlan` (and `otherPlans` if needed), then **set `priceCheckedOn` to
today's date**. The site shows that date next to every price.

Every tool also gets these pages automatically, built from the tool data (nothing to write by hand):

- `/tools/<slug>/alternatives`: the other tools in its category, compared ("ChatGPT alternatives").
- `/tools/category/<category>`: every tool in a category ("Best AI image generators").
- `/tools/free`: every tool with a free plan.
- FAQ answers for "Is X free?", "How much does X cost?", "Which AI models does X use?" and
  "What are the best alternatives to X?" on the tool page, unless the tool's own `faq` already asks them.
- An entry in `/llms.txt`, the site map for AI search engines.

Page titles carry the year from `priceCheckedOn`, so keep that date current.

To add a tool, copy an existing entry in the right category file and change every field. Every tool needs a
full guide, because the tool page shows it:

| Field | What to write |
| --- | --- |
| `slug` | Short ID, lowercase with hyphens, like `"eleven-labs"` |
| `name` | The tool's name |
| `website` | `https://` link to the tool |
| `affiliateUrl` | Your affiliate link, or `""` if you don't have one |
| `shortDescription` | One sentence (up to 160 characters) |
| `bestFor` | One line: the job it does best (up to 120 characters) |
| `about` | 1 to 4 short paragraphs: what it is and who it is for |
| `useCases` | 2 to 8 things people use it for |
| `features` | 2 to 8 main features |
| `howToUse` | 3 to 8 steps, each `{ "title": "...", "text": "..." }` |
| `tips` | 1 to 6 tips for better results |
| `examplePrompt` | Optional: a prompt readers can copy and try |
| `limitations` | 1 to 5 honest limits |
| `models` | Optional, up to 10: the AI models the tool uses, each `{ "name", "maker", "kind", "description", "howItWorks": [1 to 5 steps], "goodFor": [1 to 5], "specs": [{ "label", "value" }] (optional, up to 6), "limits" (optional), "plans" }`. `kind` is one of `auto`, `text`, `coding`, `image`, `video`, `voice`, `music`, `avatar`. |
| `modelsCheckedOn` | Date the model list was checked (`YYYY-MM-DD`). Required when `models` is filled in, and shown on the page. |
| `agents` | Optional, up to 6: the tool's AI agents, each `{ "name", "description", "howItWorks": [2 to 6 steps], "plans", "example" (optional) }` |
| `howItWorks` | Optional, 1 to 4 paragraphs: how the tool works behind the scenes |
| `platforms` | Optional list: where it runs, like `"Web"`, `"iPhone"`, `"Windows"` |
| `integrations` | Optional list: apps it works with |
| `privacy` | Optional, 1 to 5 points: what happens to your data |
| `faq` | Optional, up to 8 `{ "question": "...", "answer": "..." }`. Shown on the page and given to Google as FAQ data. |
| `freePlan` / `freePlanDetails` | `true` or `false`, and what the free plan includes |
| `cheapestPaidPlan` | Like `"Pro — $20/month"` |
| `otherPlans` | Optional list of other paid plans |
| `pricingNote` | Optional note shown under prices |
| `priceCheckedOn` | The day you checked the price, `YYYY-MM-DD` |
| `urduSupport` | `yes`, `partial`, `no` or `unknown` |
| `needsInternationalCard` | `true`, `false` or `"unknown"` |
| `rating` | Optional, 0 to 10. Only after you have reviewed it. |
| `reviewSlug` | Optional: the slug of its review, to link the tool page to the review |
| `featured` | Optional `true`: shown first with a "Featured" badge |
| `sponsored` / `sponsoredUntil` | For paid listings: `true` and the end date. After that date the listing turns back to normal by itself the next time the site is built. |
| `keywords` | Optional, up to 30: extra words people search with, in English and Roman Urdu, like `["thumbnail", "logo", "design banana"]`. Used by the AI Tool Finder (section 7). |
| `bestForBeginners` | Optional `true`: shows a "Beginner friendly" badge in the AI Tool Finder. Only set it when the tool is clearly easy for someone new to AI. |

Sponsored listings are always labelled "Sponsored" and never change ratings or reviews.

**The "Our pick" for each job** on the Tools page is set in `lib/tool-utils.ts` (`categoryInfo`, field
`topPick`). To add a new category, add it to `categories` and `categoryInfo` there, and create
`data/tools/<category>.json`.

---

## 4. Screenshots and images

Put every image for an article in `public/images/<article-slug>/`, for example
`public/images/gamma-review/editor.png`. Then use it in the article like this:

```mdx
<Screenshot src="/images/gamma-review/editor.png" alt="The Gamma editor with a finished slide" caption="Gamma's editor" />
```

- `alt` is required: describe what the image shows.
- PNG, JPG, WebP and AVIF all work. Images are shown as they are (a static site has no image server),
  so keep them small: about 1200px wide, compressed, ideally WebP.
- Markdown images (`![...](...)`) are blocked on purpose; the build asks you to use `<Screenshot>`.
  This makes sure every image has a size, so the page doesn't jump while loading.

---

## 5. Put it online: Cloudflare and realaiapps.com

The site runs on Cloudflare Workers (free plan), as the Worker **realaiapps**. `npm run build` writes every
page as a plain file into `out/`, and the Worker serves those files on realaiapps.com. Requests to
www.realaiapps.com or plain http are sent to https://realaiapps.com with one permanent redirect
(`worker/index.ts`, rule in `lib/canonical-host.ts`). There is no other server code, no database and
no environment variables. Settings are in `wrangler.jsonc`;
security headers are in `public/_headers`.

### Automatic deploy when you push from this computer (already on)

Every `git push` to `main` from this computer builds the site and puts it live on realaiapps.com before
the push finishes. If the build fails, the push is stopped and the error is shown, so the code on GitHub
always works. This is done by `.githooks/pre-push`.

- Skip it once: `SKIP_DEPLOY=1 git push`
- On a new computer or a fresh clone, turn it on with `git config core.hooksPath .githooks` and run
  `npx wrangler login` once.

### Automatic deploy from GitHub, for pushes from anywhere (optional, set up once)

1. In Cloudflare, open **Workers & Pages → realaiapps → Settings → Build**, and click **Connect** next to
   **Git repository**.
2. Choose GitHub, allow access to the `jamxpert/realaiapps` repo, and pick it.
3. Use these settings:
   - **Branch:** `main`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** leave empty
4. Save. From now on, every push to `main` builds the site and puts it live on realaiapps.com within about
   two minutes. You can follow each build under **Deployments**. If the build fails (for example, a wrong
   field in a tool file), the live site stays as it was and the build log says what is wrong.
5. Then turn off the hook above so the site isn't deployed twice: `git config --unset core.hooksPath`

### Deploy by hand from your computer

```bash
npx wrangler login     # once
npm run deploy         # builds, then uploads to realaiapps.com
```

Email forwarding (Cloudflare Email Routing) is separate from the site, so deploys never affect it.

---

## 6. Turn on the optional features

Everything below is in `data/site.ts`, and is off while its value is empty. After a change, push to
GitHub (or run `npm run build` to test). If a value looks wrong, the build stops and says which one.

### Google Search Console and Bing Webmaster Tools

These tell you which searches show your pages, and let you ask Google and Bing to index new pages.

1. Google: go to search.google.com/search-console, add `https://realaiapps.com` as a **URL prefix**
   property, choose **HTML tag**, and copy only the `content="..."` value into `searchConsole.google`.
2. Bing: go to bing.com/webmasters, add the site, choose **HTML Meta Tag**, and copy the
   `msvalidate.01` value into `searchConsole.bing`. (Bing can also import the site from Google.)
3. Push, then click **Verify** in each tool and submit `https://realaiapps.com/sitemap.xml`.

### Newsletter (Brevo or Mailchimp)

1. Create a signup form in Brevo (**Contacts → Forms**) or Mailchimp (**Audience → Signup forms →
   Embedded form**).
2. In the embed code, find `<form action="https://...">` and copy that address.
3. Paste it in `newsletter.formUrl`. If the email field in the embed code isn't named `EMAIL`, change
   `newsletter.emailFieldName`.

The signup box then appears on the home page and at the end of every article. Emails go straight to
Brevo or Mailchimp; this site never stores them.

### Google Analytics

Create a GA4 property, copy its **Measurement ID** (`G-...`) and paste it in `analytics.googleAnalyticsId`.

### Google AdSense

Paste your publisher ID (`ca-pub-...`) in `adsense.clientId`. This loads the AdSense script and creates
`/ads.txt`, which AdSense checks. AdSense needs a privacy policy; ours already covers it.

### Comments (Giscus)

1. Make the GitHub repo public and turn on **Discussions** in its settings.
2. Install the [giscus app](https://github.com/apps/giscus) on the repo.
3. Go to [giscus.app](https://giscus.app), enter the repo, and copy `data-repo`, `data-repo-id`,
   `data-category` and `data-category-id`.
4. Fill them in under `comments.giscus` and set `enabled: true`.

Comments appear under every article and follow the site's dark/light theme.

### Other settings in `data/site.ts`

- `author`: your name and a short bio (shown on the About page and as the article author for Google).
- `social`: your YouTube and TikTok links. Links that are empty are hidden.
- `email`: the address on the Contact, Advertise and legal pages. **Make sure this address receives
  email** (set it up in Cloudflare Email Routing).

### Legal pages

The Privacy Policy, Terms and Affiliate Disclosure are written in plain English and match what the site
does: the Privacy Policy shows "Currently: on/off" for analytics, ads, newsletter and comments by
itself. They are a good starting point, not legal advice. When you edit one, change its `updated` date
in `lib/static-pages.ts`.

---

## 7. AI Tool Finder and Prompt Generator

Two free tools on the site, in the **Free Tools** menu:

- **AI Tool Finder** (`/tool-finder`): the visitor writes a task, like "thumbnail banana hai", and gets the best
  tools for it, ranked, with a reason for each. Every task also has its own page, like
  `/tool-finder/youtube-thumbnail`, which Google can find.
- **Prompt Generator** (`/prompt-generator`): the visitor picks a template, like "Fiverr Gig Description", fills
  in a few fields and copies a ready prompt. Every template has its own page.

Both run completely in the visitor's browser. There is no database, no AI service and no API key. Nothing the
visitor types is sent anywhere or put in the address bar. The Prompt Generator remembers the last answers in the
browser (localStorage) until the visitor clicks "Clear the form".

The data is in two files: `data/tasks.json` and `data/prompts.json`. Prices and free plans always come from
`data/tools/`, never from these files.

### Add a task to the Tool Finder

Add an entry to `data/tasks.json`:

```json
{
  "slug": "youtube-thumbnail",
  "title": "Make a YouTube thumbnail",
  "titleRomanUrdu": "YouTube thumbnail banana",
  "category": "design",
  "synonyms": ["thumbnail", "yt thumbnail", "thumbnail design", "video cover"],
  "picks": [
    { "tool": "canva", "rank": 1, "reason": "Ready-made thumbnail templates, and it works free on your phone." },
    { "tool": "midjourney", "rank": 2, "reason": "Best for a unique background image, but it has no free plan." }
  ],
  "promptTemplate": "youtube-thumbnail-idea",
  "relatedArticles": ["best-ai-tools-for-content-creators"]
}
```

| Field | What to write |
| --- | --- |
| `slug` | The address: `/tool-finder/<slug>`. Lowercase letters, numbers and hyphens. |
| `title` | The task, starting with a verb: "Make a logo", "Write a cover letter". Page titles become "Best AI Tools to Make a Logo". |
| `titleRomanUrdu` | The same task in Roman Urdu. Not shown on the page; it helps Roman Urdu searches match. |
| `category` | One of `design`, `writing`, `video`, `voice`, `study`, `work`, `business`, `social`, `research`, `presentation` |
| `synonyms` | Other words people type for this task, in English and Roman Urdu. More synonyms = better matching. |
| `picks` | 2 to 4 tools from `data/tools/`, each with a `rank` (1 is best) and a one-line `reason` under 120 characters. If a tool has no free plan, its reason must say "no free plan". |
| `promptTemplate` | Optional: the slug of a matching template in `data/prompts.json` |
| `relatedArticles` | Optional: slugs of articles in `content/` |

How matching works: the search drops filler words ("mujhe", "hai", "banana", "chahiye", "make", "the"...), then
matches each word against the titles and synonyms, forgiving small typos. If no task matches well, it shows the
closest tools instead, matched on tool names, `keywords` and `useCases`. The six "Popular tasks" are set in
`lib/finder-data.ts` (`popularTaskSlugs`).

### Add a prompt template

Add an entry to `data/prompts.json`:

```json
{
  "slug": "fiverr-gig-description",
  "title": "Fiverr Gig Description",
  "titleRomanUrdu": "Fiverr gig ki description",
  "category": "freelancing",
  "description": "A clear, professional gig description that helps buyers find you.",
  "fields": [
    { "id": "service", "label": "What service do you offer?", "type": "text", "placeholder": "e.g. logo design", "required": true },
    { "id": "experience", "label": "Years of experience", "type": "number", "required": false },
    { "id": "tone", "label": "Tone", "type": "select", "options": ["Professional", "Friendly"], "default": "Professional", "required": true }
  ],
  "template": "Act as a top-rated Fiverr seller.\n\nI offer {{service}}.{{#experience}} I have {{experience}} years of experience.{{/experience}}\n\nTone: {{tone}}.",
  "example": { "service": "logo design", "experience": "3", "tone": "Professional" },
  "recommendedTools": ["chatgpt", "claude"],
  "tips": ["Edit the first line so it sounds like you."],
  "relatedArticles": []
}
```

| Field | What to write |
| --- | --- |
| `slug` | The address: `/prompt-generator/<slug>` |
| `title`, `description` | Shown on the page. `description` is up to 160 characters. |
| `titleRomanUrdu` | Roman Urdu version of the title. Not shown on the page; it helps Roman Urdu searches on `/prompt-generator` find the template. |
| `category` | One of `freelancing`, `career`, `youtube`, `social`, `study`, `business`, `writing`, `design` |
| `fields` | 1 to 5 form fields. `type` is `text`, `textarea`, `number` or `select`. A `select` needs `options`, and may have a `default`. `id` uses letters and numbers only, like `jobTitle`. |
| `template` | The prompt. Write `\n` for a new line and `\n\n` for a blank line. |
| `example` | Sample values for every required field. The page shows the finished example prompt, so Google sees real content. |
| `recommendedTools` | 1 to 4 tool slugs for the "Use it in" buttons |
| `tips`, `relatedArticles` | Optional |

The `{{ }}` syntax in `template`:

| Write | What happens |
| --- | --- |
| `{{service}}` | Puts in what the visitor typed in the `service` field |
| `{{#experience}} I have {{experience}} years.{{/experience}}` | The text inside shows **only when** `experience` is filled in |
| `{{^clientName}}a client{{/clientName}}` | The text inside shows **only when** `clientName` is empty |

Sections that are left out disappear completely, with no double spaces or empty lines. Don't add a language
line: the page adds "Write the answer in English / Roman Urdu / Urdu" at the end, from the visitor's choice.

### Give a tool new keywords or use cases

In the tool's file in `data/tools/`, add words to `keywords` (English and Roman Urdu, like `"awaaz"`,
`"background hatana"`). The Tool Finder uses `keywords`, `useCases` and the tool's name when no task matches.
To make a tool show up for a task, add it to that task's `picks` in `data/tasks.json`. The tool's page then
lists the task under "Best for these tasks".

The "Works on mobile" badge comes from `platforms`: it shows when the list has an Android or iPhone app. The
"Beginner friendly" badge comes from `bestForBeginners`.

### What the build checks

`npm run build` stops with a clear message if any of these is wrong. `npm test` checks the same things, plus the
matching and the template engine.

| Message | What it means and how to fix it |
| --- | --- |
| `task "x": there is no tool "y" in data/tools` | A pick or `recommendedTools` has a misspelled tool slug |
| `promptTemplate "x" is not in data/prompts.json` | The task points to a template that doesn't exist |
| `there is no article "x" in /content` | A `relatedArticles` slug is wrong, or the article is still a draft |
| `the template uses {{x}}, but there is no field with id "x"` | A typo in `{{ }}`, or a missing field |
| `field "x" is never used in the template` | Remove the field, or use it in the template |
| `{{#x}} or {{^x}} is never closed` / `closes a section that was never opened` | A `{{#x}}` without its `{{/x}}`, or the other way round |
| `A task needs at least 2 picks` / `can have at most 4 picks` / `rank 1 is used twice` | Fix the `picks` list |
| `"x" has no free plan, so its reason must say "no free plan"` | Add "no free plan" to that pick's reason |
| `the slug "x" is used twice` | Two tasks or two templates share a slug |
| `example needs a value for the required field "x"` | Add a sample value for that field in `example` |
| `<ToolFinderBox>: task="x" is not in data/tasks.json` | An article uses a task slug that doesn't exist |
| `<PromptTemplateBox>: slug="x" is not in data/prompts.json` | An article uses a template slug that doesn't exist |

**Analytics:** when Google Analytics is on (section 6), the site counts `tool_finder_search` (only the kind of
result and the task slug, never the typed text) and `prompt_copied` (the template slug and answer language).

---

## Project map

```
app/                 Pages and routes
components/          Page parts (header, cards, filters, search...)
components/mdx/      Components you can use inside articles
content/             Articles (MDX) and content/_templates/
data/tasks.json      AI Tool Finder tasks and their ranked picks
data/prompts.json    Prompt Generator templates
data/tools/          All tools, one file per category: guides, prices, ratings
data/site.ts         Site name, menus, links and optional features
lib/                 Loading and checking content, search, SEO
public/images/       Cover images and screenshots, one folder per article
public/brand/        The RealAIApps logo (logo-1): light, dark and icon, as SVG and PNG
assets/fonts/        Font for the generated share images
scripts/             A small step that runs after each build
```

Packages used, and why:

| Package | Why |
| --- | --- |
| next, react, react-dom | The website framework |
| tailwindcss, @tailwindcss/postcss, @tailwindcss/typography | Styling, and nice article text |
| next-mdx-remote, gray-matter | Turn MDX articles and their frontmatter into pages |
| remark-gfm | Markdown tables |
| rehype-slug | Heading links for the table of contents |
| image-size | Reads image sizes so pages don't jump while loading |
| zod | Checks articles, tool files and `site.ts` while building |
| wrangler (dev only) | Uploads the built site to Cloudflare |
| fuse.js | Search and the AI Tool Finder: matching that forgives typos, running in the browser |
