# Language Translation Tool (Django MVT + DRF + Microsoft Translator)

Single Django project — frontend (HTML/CSS/JS) and backend (DRF API) served
from the same app, no separate frontend deployment needed.

## Project Structure
```
translator_project/
├── manage.py
├── requirements.txt
├── build.sh                    # Render build script (installs deps, collectstatic, migrate)
├── render.yaml                 # optional: Render Blueprint for one-click setup
├── .env                        # your real secrets (git-ignored)
├── .env.example                # template, safe to commit
├── .gitignore
├── templates/
│   └── index.html              # main page (Django template, {% load static %})
├── static/
│   ├── css/style.css
│   └── js/script.js             # calls /api/translate/ (relative, same-origin)
├── translator_project/         # Django project settings
│   ├── settings.py
│   └── urls.py                  # "/" -> page view, "/api/" -> DRF endpoints
└── translator_api/              # DRF app
    ├── views.py                 # TranslatorPageView (renders template) + TranslateView (API)
    ├── serializers.py
    └── urls.py
```

## How it fits together (MVT + DRF)
- **Model:** none needed — this app is stateless (history is stored client-side in `localStorage`)
- **Template:** `templates/index.html` — the HTML page
- **View:** `TranslatorPageView` (in `translator_api/views.py`) renders that template at `/`
- **DRF View:** `TranslateView` is a separate API endpoint at `/api/translate/`, called via `fetch()` from `static/js/script.js`

Because everything is served from the same Django app now, there's no CORS
configuration needed — the browser sees it as one origin.

## Step 1: Get a Microsoft Translator API Key
1. Go to https://portal.azure.com
2. Create a resource → search "Translator" → create it (free F0 tier available)
3. Once created, go to "Keys and Endpoint" — copy **Key 1** and the **Region** (e.g. `eastus`)

## Step 2: Configure the backend
```bash
cp .env.example .env
```
Then edit `.env`:
```
SECRET_KEY=generate-a-random-string-here
DEBUG=True
MS_TRANSLATOR_KEY=your-key-here
MS_TRANSLATOR_ENDPOINT=https://api.cognitive.microsofttranslator.com
MS_TRANSLATOR_REGION=your-region-here
```
`.env` is already in `.gitignore` — only `.env.example` (placeholders) gets committed.

## Step 3: Install dependencies & run
```bash
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```
Open your browser to: **http://127.0.0.1:8000/**

That's it — no separate frontend server, no `frontend/index.html` to open manually.

## API Reference
**POST** `/api/translate/`
```json
{ "text": "Hello, how are you?", "source_lang": "en", "target_lang": "ur" }
```
Response:
```json
{ "translated_text": "ہیلو، آپ کیسے ہیں؟", "detected_source_lang": "en", "target_lang": "ur" }
```

## Notes
- `source_lang` can be left blank — Microsoft Translator auto-detects it.
- Text-to-speech uses the browser's built-in Web Speech API.
- Translation history (last 10) is stored in the browser's `localStorage`, with a Clear History button. No database/model needed.

## Deploying to GitHub + Render — Step by Step

### Step 1: Push your code to GitHub
```bash
cd translator_project
git init
git add .
git commit -m "Initial commit - Language Translator"
```
Create a new empty repo on GitHub (no README/gitignore, since you already have them), then:
```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git branch -M main
git push -u origin main
```
Double-check `.env` is **not** in the push — run `git status` before committing; it should never appear since it's git-ignored.

### Step 2: Create the Web Service on Render
1. Go to https://dashboard.render.com → **New +** → **Web Service**
2. Connect your GitHub account (if not already) and select your repo
3. Render auto-detects Python. Fill in:
   - **Name:** anything, e.g. `language-translator`
   - **Runtime:** Python 3
   - **Build Command:** `./build.sh`
   - **Start Command:** `gunicorn translator_project.wsgi:application`
   - **Instance Type:** Free

   (If you prefer, this repo also includes a `render.yaml` — instead of the manual dashboard setup above, you can go to **New +** → **Blueprint**, point it at your repo, and Render reads the file automatically.)

### Step 3: Add Environment Variables (in the Render dashboard, not `.env`)
Under your new service → **Environment**, add:
| Key | Value |
|---|---|
| `SECRET_KEY` | any long random string (or use Render's "Generate") |
| `DEBUG` | `False` |
| `MS_TRANSLATOR_KEY` | your real Azure Translator key |
| `MS_TRANSLATOR_ENDPOINT` | `https://api.cognitive.microsofttranslator.com` |
| `MS_TRANSLATOR_REGION` | your Azure region, e.g. `eastus` |

Your local `.env` never gets uploaded (it's git-ignored) — Render reads these from its own dashboard instead, which is the correct, secure way to supply secrets in production.

### Step 4: Deploy
Click **Create Web Service** (or **Apply** if using the Blueprint). Render will:
1. Run `build.sh` — installs dependencies, runs `collectstatic`, runs migrations
2. Start the app with `gunicorn`
3. Give you a live URL like `https://language-translator.onrender.com`

### Step 5: Verify it's live
Open the Render URL, try translating some text. If something's wrong, check **Logs** in the Render dashboard first — most issues are a missing/typo'd environment variable.

### Notes on the free tier
- Free web services spin down after 15 minutes of inactivity — the first request afterward takes 30-60 seconds to wake up. Expected behavior, not a bug.
- You get 750 free instance hours/month; if exceeded, the service pauses until next month.
- Every `git push` to your connected branch triggers an automatic redeploy.

### Updating the app later
Just commit and push as normal:
```bash
git add .
git commit -m "Update"
git push
```
Render redeploys automatically on every push to the connected branch.

## Before pushing to GitHub
- `git status` should never show `.env` — it's git-ignored.
- Only `.env.example` gets committed.
- If a real key is ever committed by mistake, rotate it in Azure Portal immediately — git history retains old commits even after deletion.
