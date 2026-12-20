# Recipe Finder

[Download the pantry planner](https://github.com/shashi02-debug/Recipe-Finder/archive/refs/heads/feature/pantry-planner.zip) · [View automated tests](https://github.com/shashi02-debug/Recipe-Finder/actions/workflows/ci.yml)

Find dinner ideas from the ingredients you have. Save a recipe, scale it for the table, and turn a weekly meal plan into one shopping list.

<p>
  <img src="assets/food/0.webp" alt="Paneer Butter Masala" width="24%">
  <img src="assets/food/1.webp" alt="Tomato Basil Spaghetti" width="24%">
  <img src="assets/food/2.webp" alt="Chicken Biryani" width="24%">
  <img src="assets/food/3.webp" alt="Greek Chickpea Salad" width="24%">
</p>

## Try it in a minute

1. Download the pantry planner ZIP above or choose **Code → Download ZIP** on this branch. Extract it and open **index.html** in the top folder. All 16 built-in recipes, fonts and illustrations work offline.
2. Enter `tomatoes, garlic, pasta, basil, olive oil` and press Enter. **Tomato Basil Spaghetti** rises to the top with all five ingredients on hand.
3. Open the dish, change it to four servings, and choose **Plan meal**. Add **Paneer Butter Masala** to a different meal.
4. Open **Shopping list**. Tomato and garlic are already in the pantry, so both are omitted. Check off items or download the list as a text file.

## What you can do

- **Discover** dishes by ingredient, time, diet and cuisine. Open **More filters** to search by name or show only complete pantry matches.
- **Cook** with adjustable quantities for 1–24 servings and step checkboxes. Tap a heart to save a favourite.
- **Plan** breakfast, lunch and dinner in a Monday–Sunday calendar. Each meal has one slot and its own serving count.
- **Shop** from the plan or add extra recipes. Extras carry over to other weeks until removed. Each item shows its source recipes.
- **Personalize** the default serving count and dark mode. Changes stay in local browser storage. Use the same browser and address to see them again. File, localhost and hosted versions have separate storage.

## How matching and shopping work

The browser and the HTTP API share [the same JavaScript functions](assets/core.js). The engine removes duplicate terms, normalizes case, and understands aliases such as capsicum and bell pepper, curd and yogurt, or rajma and kidney beans. With pantry items present, recipes need at least one match.

Recipes rank by the fraction of listed ingredients on hand. Ties favour more matches, then collection order. For example, a dish with 3 of 4 ingredients ranks above one with 4 of 7. The pantry tracks presence only. Water and salt are assumed. Dietary labels describe the listed ingredients and preparation.

The planner scales each ingredient by `planned servings / base servings` before adding totals. Compatible units such as kg and g are combined. Basil leaves and grams of basil stay separate. Checkmarks belong to a week, ingredient, unit and quantity, so a larger shopping requirement appears unchecked.

## Run the optional Node.js server

Use Node.js 22.13 or newer from the project root. The server uses Node's built-in modules. No package installation or API key is required to run it.

```sh
npm start
```

Open [localhost on port 3000](http://127.0.0.1:3000). The server binds to the loopback address by default. The web app still searches the local collection if the server or provider is unavailable.

### Optional Spoonacular search

1. Copy `.env.example` to `.env`. On Windows PowerShell, run `Copy-Item .env.example .env`.
2. Set `SPOONACULAR_API_KEY` in your local `.env` using a new private key. Keep the file out of Git. Never put the key in browser code.
3. Restart `npm start`. After adding an ingredient, choose **Search online** to send pantry terms to Spoonacular through the server. Local cuisine and time filters apply to the built-in collection.

Online images load from Spoonacular. Opening a result requests its details, and the source link leads to the original recipe. Some results lack full directions or measurements. The server uses an eight-second provider timeout, shares identical in-flight requests, and limits upstream requests to 30 per minute per process. Provider quotas still apply. This is a local demo server. Add access controls and per-user limits before sharing a paid key through a public deployment.

### HTTP API

| GET route | Response |
| --- | --- |
| `/api/status` | Online availability and local recipe count |
| `/api/recipes?ingredients=rice,onion&minutes=30` | Ranked local recipes with matched counts, missing ingredients and coverage |
| `/api/recipes/0` | Local recipe with ingredients, quantities and steps |
| `/api/online?ingredients=rice,onion` | Up to 12 provider matches when configured |
| `/api/online/123` | Provider details and attribution |

Local search also accepts `q` for title, `diet`, `cuisine`, `only=true` for complete matches, and `sort=match`, `time` or `name`. Pantries hold up to 30 entries of 60 characters each. Online routes return 503 when unconfigured. Invalid requests return 400, missing resources 404, rate limits 429 and provider failures 502.

## Test and extend

```sh
npm ci
npm test
npx playwright install chromium
npm run test:browser
```

GitHub Actions runs the Node and Playwright suites. The tests use simulated provider responses and require no API credentials. Browser coverage includes offline launch, mobile layout, saved progress after reload, duplicate meal prevention, grocery download and provider failure recovery.

- [assets/recipes.js](assets/recipes.js) holds recipe data. Add a dish with a unique numeric ID and a matching `assets/food/<id>.webp` image. Keep IDs stable because saved items use them.
- [assets/app.js](assets/app.js) handles the views, dialogs, local storage and optional online requests.
- [server.mjs](server.mjs) serves the app, exposes the search API and keeps provider credentials server-side.
- [tests](tests) contains the unit, API and browser tests.

## Credits

Recipe Finder began as a project by Manas Ram, Bhanu Teja and Shashikiran. The original page paths redirect to the updated app. Local food images are AI-generated illustrations. [NOTICE.txt](NOTICE.txt) includes the licences for DM Sans, Fraunces and Lucide icons.
