# Sky Report (`weather-site`)

A clean, responsive static weather dashboard powered by the [Open-Meteo](https://open-meteo.com/) Geocoding and Forecast APIs—no API key or build step required.

## Features

- **City Search & Disambiguation:** Press **Enter** or click **Get weather** to search cities worldwide, with quick-pick chips when multiple cities share a name.
- **Current Location Support:** Look up weather using browser geolocation (`My location`).
- **Live Conditions & 5-Day Forecast:** Shows current temperature, feels-like temperature, humidity, wind speed, WMO weather condition labels/icons, and a 5-day high/low outlook.
- **Unit Toggle (`°C` / `°F`):** Switches both temperature and wind speed (`km/h` ↔ `mph`) and saves your preference in `localStorage`.
- **Recent Searches:** Saves your last 5 searched cities locally for one-click reload.

## Project Structure

- `index.html` — Semantic page structure
- `style.css` — Responsive glassmorphism styling and focus-accessible controls
- `app.js` — Open-Meteo API integration, WMO code mapping, state & `localStorage` handling

## Running Locally

Open `index.html` directly in a browser, or serve the folder with any static server:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Deploying on GitHub Pages

1. Go to **Settings → Pages** in the repository.
2. Set **Source** to **Deploy from a branch** (`main` / `(root)`).
3. Save—the site will go live at `https://nishitha07j.github.io/weather-site/`.

## License

MIT — see [LICENSE](LICENSE).
