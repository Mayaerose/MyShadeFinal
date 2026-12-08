# Full-Look Makeup Matcher 💄

A makeup recommendation app for people of color, with particular care for deeper complexions. Pick one of 10 skin tone swatches, **or upload a photo and let AI find your shade**, and get makeup matched to that tone: foundation, concealer, blush, bronzer and lip.

VIEW APP HERE: https://myshadefinal.onrender.com

## Screenshot

<!-- To add a screenshot: save the image in a folder named "screenshots", then replace this line with
![Full-Look Makeup Matcher](screenshots/your-file-name.jpg) -->
[MyShade](assets/screengrab.jpg)

## Features

- **Choose your tone:** pick one of 10 numbered swatches, then see matching products.
- **Upload a photo:** an AI model looks at your photo and picks the closest of the 10 shades. You land on a page with your shade and one random product for each category (foundation, concealer, blush, bronzer, lip).
- **Your looks:** all the matches for your tone, with category buttons. Each card shows the brand, product, shade, how confident the match is, and a link to the product.
- **Sign up and log in:** accounts with hashed passwords and saved logins (sessions).
- **Save products:** save products you like, see them on the Saved page, and remove them.

## How the photo feature works

1. You upload a photo. The browser shrinks it, then sends it to the server (`POST /api/analyze-photo`).
2. The server sends it to the AI through [OpenRouter](https://openrouter.ai), along with the 10 shades, and asks which one is closest.
3. The AI answers with a number from 1 to 10. The server checks it.
4. You are sent to `look.html`, which asks the server (`GET /api/look`) for one random approved product in each category.

OpenRouter is a service that lets one app use many different AI models with one account and one key. The AI only picks the shade. The products come from this project's own database.

**Privacy:** the photo is sent to OpenRouter to find your shade. The server does not save it. The shade is an estimate, because lighting changes how color looks.

## Tech Used

- HTML, CSS, JavaScript (`fetch().then().catch()`)
- Node.js and Express
- MongoDB with Mongoose
- passport (passport-local), express-session, connect-mongo and bcryptjs for logins
- OpenRouter (AI that reads the photo)
- dotenv, csv-parse

### Values in `.env`

| Name | What it is |
|---|---|
| `MONGODB_URI` | The connection to your MongoDB database. |
| `SESSION_SECRET` | A long random phrase that keeps people logged in. |
| `ADMIN_API_KEY` | A secret phrase needed to add, change or delete products. |
| `OPENROUTER_API_KEY` | Your OpenRouter key, for the photo feature. |
| `OPENROUTER_MODEL` | Optional. Which AI model reads the photo. It must accept images. |

Without `MONGODB_URI` the pages still open, but recommendations say "setup needed". Without `OPENROUTER_API_KEY` the photo upload shows an error and the swatches still work.

**Never put these values in your code or push them to GitHub.**

### About the AI model

The default is a **free** OpenRouter model, which can be slow or busy at times. For a smoother demo, add a few dollars of credit at openrouter.ai and set `OPENROUTER_MODEL` to a cheap paid model that accepts images.

## The Shade Data

The makeup shades are in `data/shade-matcher-10-tone-recommendations.csv`. Each row says which skin tone a product shade matches, how confident the match is, and why.

```bash
npm run seed:dry   # shows what would be saved, without touching the database
npm run seed       # saves the shades to MongoDB
```

New shades are saved as `needs-review`. The app only shows shades marked `approved`. Running the seed twice is safe, because shades already in the database are skipped.

## API Routes

| Method | Route | What it does |
|---|---|---|
| GET | `/api/skin-tones` | The 10 swatches |
| GET | `/api/categories` | The makeup categories |
| GET | `/api/recommendations?skinTone=6&category=foundation` | Matches for a tone and category |
| GET | `/api/look?skinTone=6` | One random match for each category |
| POST | `/api/analyze-photo` | Sends a photo to the AI and returns the closest shade |
| POST | `/api/signup` | Creates an account |
| POST | `/api/login` | Logs in |
| POST | `/api/logout` | Logs out |
| GET | `/api/me` | Who is logged in |
| GET | `/api/saved` | Your saved products |
| POST | `/api/saved/:id` | Saves a product |
| DELETE | `/api/saved/:id` | Removes a saved product |
| GET | `/api/products`, `/api/products/:id` | Lists the catalog, or gets one product |
| POST, PATCH, DELETE | `/api/products`, `/api/products/:id` | Adds, updates or deletes a product (needs the `x-api-key` header) |
| GET | `/api/health` | Is the server up and connected? |

## Project Layout

```
server.js            starts the server, connects to MongoDB, sets up logins
app/
  models/            the database models (user, productShade)
  routes/
    api.js           skin tones, categories, recommendations, look
    photo.js         sends the photo to OpenRouter
    account.js       sign up, log in, saved products
    products.js      add, change and delete products
    helpers.js       small functions the routes share
config/              the swatches, categories and login setup
data/                the shade CSV files
scripts/seed.js      loads the CSV into MongoDB
public/              everything the browser loads
  index.html         choose your tone, or upload a photo
  look.html          your shade and one product per category
  recommendations.html   all matches for a tone
  saved.html, login.html, signup.html
  css/, js/, assets/
```

## Author

Maya Rose 🌹
