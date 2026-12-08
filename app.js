const STORAGE_KEYS = {
  unit: "skyreport:unit",
  recent: "skyreport:recent",
};

const MAX_RECENT = 5;

const WMO_CODES = {
  0: { label: "Clear sky", day: "☀️", night: "🌙" },
  1: { label: "Mainly clear", day: "🌤️", night: "🌙" },
  2: { label: "Partly cloudy", day: "⛅", night: "☁️" },
  3: { label: "Overcast", day: "☁️", night: "☁️" },
  45: { label: "Foggy", day: "🌫️", night: "🌫️" },
  48: { label: "Rime fog", day: "🌫️", night: "🌫️" },
  51: { label: "Light drizzle", day: "🌦️", night: "🌧️" },
  53: { label: "Drizzle", day: "🌦️", night: "🌧️" },
  55: { label: "Dense drizzle", day: "🌧️", night: "🌧️" },
  56: { label: "Freezing drizzle", day: "🌧️", night: "🌧️" },
  57: { label: "Freezing drizzle", day: "🌧️", night: "🌧️" },
  61: { label: "Light rain", day: "🌦️", night: "🌧️" },
  63: { label: "Moderate rain", day: "🌧️", night: "🌧️" },
  65: { label: "Heavy rain", day: "🌧️", night: "🌧️" },
  66: { label: "Freezing rain", day: "🌧️", night: "🌧️" },
  67: { label: "Heavy freezing rain", day: "🌧️", night: "🌧️" },
  71: { label: "Light snow", day: "🌨️", night: "🌨️" },
  73: { label: "Snowfall", day: "❄️", night: "❄️" },
  75: { label: "Heavy snow", day: "❄️", night: "❄️" },
  77: { label: "Snow grains", day: "❄️", night: "❄️" },
  80: { label: "Rain showers", day: "🌦️", night: "🌧️" },
  81: { label: "Heavy showers", day: "🌧️", night: "🌧️" },
  82: { label: "Violent showers", day: "⛈️", night: "⛈️" },
  85: { label: "Snow showers", day: "🌨️", night: "🌨️" },
  86: { label: "Heavy snow showers", day: "❄️", night: "❄️" },
  95: { label: "Thunderstorm", day: "⛈️", night: "⛈️" },
  96: { label: "Thunderstorm w/ hail", day: "⛈️", night: "⛈️" },
  99: { label: "Severe thunderstorm", day: "⛈️", night: "⛈️" },
};

const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const geoBtn = document.getElementById("geoBtn");
const unitCelsiusBtn = document.getElementById("unitCelsiusBtn");
const unitFahrenheitBtn = document.getElementById("unitFahrenheitBtn");
const recentRow = document.getElementById("recentRow");
const matchesRow = document.getElementById("matchesRow");
const statusBanner = document.getElementById("statusBanner");
const emptyHint = document.getElementById("emptyHint");
const weatherPanel = document.getElementById("weatherPanel");

const locationNameEl = document.getElementById("locationName");
const locationMetaEl = document.getElementById("locationMeta");
const conditionIconEl = document.getElementById("conditionIcon");
const conditionTextEl = document.getElementById("conditionText");
const currentTempEl = document.getElementById("currentTemp");
const feelsLikeEl = document.getElementById("feelsLike");
const humidityEl = document.getElementById("humidity");
const windSpeedEl = document.getElementById("windSpeed");
const forecastGridEl = document.getElementById("forecastGrid");

let state = {
  unit: loadUnit(),
  recent: loadRecent(),
  matches: [],
  selectedLocation: null,
  weatherData: null,
};

let activeController = null;

function loadUnit() {
  try {
    return localStorage.getItem(STORAGE_KEYS.unit) === "F" ? "F" : "C";
  } catch {
    return "C";
  }
}

function saveUnit(unit) {
  try {
    localStorage.setItem(STORAGE_KEYS.unit, unit);
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

function loadRecent() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.recent);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecent(list) {
  try {
    localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(list));
  } catch {
    // Ignore storage failures
  }
}

function addRecentLocation(loc) {
  const label = formatLocationShort(loc);
  const filtered = state.recent.filter(
    (item) => !(item.name === loc.name && item.country === loc.country)
  );
  state.recent = [{ ...loc, label }, ...filtered].slice(0, MAX_RECENT);
  saveRecent(state.recent);
  renderRecent();
}

function describeWeather(code, isDay = 1) {
  const info = WMO_CODES[code] || { label: "Unknown", day: "🌡️", night: "🌡️" };
  return {
    label: info.label,
    icon: isDay ? info.day : info.night,
  };
}

function formatTemp(tempC) {
  if (state.unit === "F") {
    return `${Math.round((tempC * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

function formatWind(kmh) {
  if (state.unit === "F") {
    return `${Math.round(kmh * 0.621371)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

function formatLocationShort(loc) {
  return [loc.name, loc.country].filter(Boolean).join(", ");
}

function formatLocationFull(loc) {
  return [loc.admin1, loc.country].filter(Boolean).join(", ");
}

function formatDayName(isoDate, index) {
  if (index === 0) return "Today";
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" });
}

function setStatus(message, isError = false) {
  if (!message) {
    statusBanner.hidden = true;
    statusBanner.textContent = "";
    statusBanner.classList.remove("is-error");
    return;
  }
  statusBanner.hidden = false;
  statusBanner.textContent = message;
  statusBanner.classList.toggle("is-error", isError);
}

function setLoading(loading) {
  searchBtn.disabled = loading;
  geoBtn.disabled = loading;
  searchBtn.textContent = loading ? "Loading…" : "Get weather";
}

function renderUnitButtons() {
  unitCelsiusBtn.classList.toggle("is-active", state.unit === "C");
  unitFahrenheitBtn.classList.toggle("is-active", state.unit === "F");
  unitCelsiusBtn.setAttribute("aria-pressed", String(state.unit === "C"));
  unitFahrenheitBtn.setAttribute("aria-pressed", String(state.unit === "F"));
}

function renderRecent() {
  recentRow.innerHTML = "";
  if (state.recent.length === 0) {
    recentRow.hidden = true;
    return;
  }
  recentRow.hidden = false;
  const lbl = document.createElement("span");
  lbl.className = "chips-label";
  lbl.textContent = "Recent:";
  recentRow.appendChild(lbl);

  state.recent.forEach((loc) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = loc.label || formatLocationShort(loc);
    btn.addEventListener("click", () => {
      cityInput.value = loc.name;
      state.matches = [];
      renderMatches();
      loadWeatherForLocation(loc);
    });
    recentRow.appendChild(btn);
  });
}

function renderMatches() {
  matchesRow.innerHTML = "";
  if (state.matches.length <= 1) {
    matchesRow.hidden = true;
    return;
  }
  matchesRow.hidden = false;
  const lbl = document.createElement("span");
  lbl.className = "chips-label";
  lbl.textContent = "Matches:";
  matchesRow.appendChild(lbl);

  state.matches.forEach((loc) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const isSelected =
      state.selectedLocation &&
      state.selectedLocation.latitude === loc.latitude &&
      state.selectedLocation.longitude === loc.longitude;
    btn.className = `chip${isSelected ? " is-selected" : ""}`;
    btn.textContent = [loc.name, loc.admin1, loc.country].filter(Boolean).join(", ");
    btn.addEventListener("click", () => loadWeatherForLocation(loc));
    matchesRow.appendChild(btn);
  });
}

function renderWeather() {
  if (!state.selectedLocation || !state.weatherData) return;

  const loc = state.selectedLocation;
  const { current, daily } = state.weatherData;
  const cond = describeWeather(current.weather_code, current.is_day);

  emptyHint.hidden = true;
  weatherPanel.hidden = false;

  locationNameEl.textContent = loc.name;
  const subParts = [formatLocationFull(loc), state.weatherData.timezone_abbreviation].filter(Boolean);
  locationMetaEl.textContent = subParts.join(" · ");

  conditionIconEl.textContent = cond.icon;
  conditionTextEl.textContent = cond.label;
  currentTempEl.textContent = formatTemp(current.temperature_2m);
  feelsLikeEl.textContent = formatTemp(current.apparent_temperature);
  humidityEl.textContent = `${Math.round(current.relative_humidity_2m)}%`;
  windSpeedEl.textContent = formatWind(current.wind_speed_10m);

  forecastGridEl.innerHTML = "";
  daily.time.forEach((dateStr, idx) => {
    const dayCond = describeWeather(daily.weather_code[idx], 1);
    const card = document.createElement("div");
    card.className = "forecast-day";

    const nameEl = document.createElement("div");
    nameEl.className = "forecast-day-name";
    nameEl.textContent = formatDayName(dateStr, idx);

    const iconEl = document.createElement("div");
    iconEl.className = "forecast-icon";
    iconEl.setAttribute("aria-hidden", "true");
    iconEl.textContent = dayCond.icon;

    const descEl = document.createElement("div");
    descEl.className = "forecast-desc";
    descEl.textContent = dayCond.label;

    const tempsEl = document.createElement("div");
    tempsEl.className = "forecast-temps";
    const hiSpan = document.createElement("span");
    hiSpan.textContent = formatTemp(daily.temperature_2m_max[idx]);
    const loSpan = document.createElement("span");
    loSpan.className = "forecast-low";
    loSpan.textContent = ` / ${formatTemp(daily.temperature_2m_min[idx])}`;
    tempsEl.append(hiSpan, loSpan);

    card.append(nameEl, iconEl, descEl, tempsEl);
    forecastGridEl.appendChild(card);
  });
}

async function fetchJson(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Request failed with status ${res.status}`);
  }
  return res.json();
}

async function loadWeatherForLocation(loc, saveToRecent = true) {
  if (activeController) activeController.abort();
  activeController = new AbortController();

  state.selectedLocation = loc;
  renderMatches();
  setLoading(true);
  setStatus(`Fetching forecast for ${loc.name}…`);

  try {
    const params = new URLSearchParams({
      latitude: String(loc.latitude),
      longitude: String(loc.longitude),
      current:
        "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m",
      daily: "weather_code,temperature_2m_max,temperature_2m_min",
      timezone: "auto",
      forecast_days: "5",
    });

    const data = await fetchJson(
      `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
      activeController.signal
    );

    if (!data.current || !data.daily) {
      throw new Error("Incomplete weather data returned.");
    }

    state.weatherData = data;
    setStatus("");
    if (saveToRecent) {
      addRecentLocation({
        name: loc.name,
        admin1: loc.admin1 || "",
        country: loc.country || "",
        latitude: loc.latitude,
        longitude: loc.longitude,
      });
    }
    renderWeather();
  } catch (err) {
    if (err.name === "AbortError") return;
    setStatus("Could not load weather right now. Please try again.", true);
  } finally {
    setLoading(false);
  }
}

async function searchCity(rawCity) {
  const city = rawCity.trim();
  if (!city) {
    setStatus("Please enter a city name.", true);
    cityInput.focus();
    return;
  }

  if (activeController) activeController.abort();
  activeController = new AbortController();

  setLoading(true);
  setStatus(`Searching for "${city}"…`);

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      city
    )}&count=5&language=en&format=json`;
    const geo = await fetchJson(url, activeController.signal);

    if (!geo.results || geo.results.length === 0) {
      state.matches = [];
      renderMatches();
      setStatus(`No matching city found for "${city}".`, true);
      setLoading(false);
      return;
    }

    state.matches = geo.results;
    await loadWeatherForLocation(geo.results[0], true);
  } catch (err) {
    if (err.name === "AbortError") return;
    setStatus("Something went wrong while searching. Please try again.", true);
    setLoading(false);
  }
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity(cityInput.value);
});

geoBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatus("Geolocation is not supported in this browser.", true);
    return;
  }
  setLoading(true);
  setStatus("Getting your location…");

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      state.matches = [];
      renderMatches();
      await loadWeatherForLocation(
        {
          name: "Current Location",
          admin1: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
          country: "",
          latitude,
          longitude,
        },
        false
      );
    },
    () => {
      setLoading(false);
      setStatus("Location access denied. Search by city name instead.", true);
    },
    { timeout: 10000 }
  );
});

unitCelsiusBtn.addEventListener("click", () => {
  if (state.unit === "C") return;
  state.unit = "C";
  saveUnit("C");
  renderUnitButtons();
  renderWeather();
});

unitFahrenheitBtn.addEventListener("click", () => {
  if (state.unit === "F") return;
  state.unit = "F";
  saveUnit("F");
  renderUnitButtons();
  renderWeather();
});

renderUnitButtons();
renderRecent();
