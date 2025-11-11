(function () {
  const API_KEY = "c31976965ad19dfa9488be5c6c62e744";

  const els = {
    city: document.getElementById("cityInput"),
    btn: document.getElementById("getWeather"),
    results: document.getElementById("results"),
  };

  els.btn.addEventListener("click", onClick);
  els.city.addEventListener("keydown", (e) => {
    if (e.key === "Enter") onClick();
  });

  function setLoading(isLoading) {
    els.btn.disabled = isLoading;
    els.btn.textContent = isLoading ? "Ładowanie..." : "Szukaj...";
  }

  function onClick() {
    const city = els.city.value.trim();
    if (!city) {
      els.results.innerHTML = '<div class="card">Wpisz nazwę miasta.</div>';
      return;
    }

    els.results.innerHTML = "";
    setLoading(true);

    // 1) Bieżąca pogoda — XMLHttpRequest
    getCurrentWeatherXHR(city, API_KEY)
      .then((current) => {
        console.log("GetCurrentWeatherXHR:");
        console.log(current);
        renderCurrent(current);
      })
      .catch((err) => {
        renderError("Błąd podczas pobierania bieżącej pogody: " + err.message);
      });

    // 2) Prognoza dlugoterminowa
    getForecastFetch(city, API_KEY)
      .then((forecast) => {
        console.log("GetForecastFetch:");
        console.log(forecast);
        // 2.1) Podsumowanie 5 dni
        renderForecast(forecast);
        // 2.2) Szczegolowa pogoda
        renderForecastDetailed(forecast);
      })
      .catch((err) => {
        renderError("Błąd podczas pobierania prognozy: " + err.message);
      })
      .finally(() => setLoading(false));
  }

  function getCurrentWeatherXHR(city, apiKey) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
        city
      )}&units=metric&lang=pl&appid=${apiKey}`;
      xhr.open("GET", url, true);
      xhr.responseType = "json";
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(xhr.response);
        } else {
          const errMsg =
            xhr.response && xhr.response.message
              ? xhr.response.message
              : xhr.statusText || "Błąd sieci";
          reject(new Error(errMsg + " (status " + xhr.status + ")"));
        }
      };
      xhr.onerror = function () {
        reject(new Error("Błąd połączenia (XHR)"));
      };
      xhr.send();
    });
  }

  async function getForecastFetch(city, apiKey) {
    const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(
      city
    )}&units=metric&lang=pl&appid=${apiKey}`;
    const resp = await fetch(url);
    if (!resp.ok) {
      const body = await resp.json().catch(() => null);
      const msg =
        body && body.message ? body.message : resp.statusText || "Błąd sieci";
      throw new Error(msg + " (status " + resp.status + ")");
    }
    return resp.json();
  }

  function renderCurrent(data) {
    if (!data) {
      return;
    }
    const icon =
      data.weather && data.weather[0] && data.weather[0].icon
        ? `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`
        : "";
    const desc =
      data.weather && data.weather[0] && data.weather[0].description
        ? data.weather[0].description
        : "";

    const html = `
      <div class="card">
        <h2>Aktualna pogoda: ${escapeHtml(data.name || "")}</h2>
        <div class="muted">${escapeHtml(new Date().toLocaleString())}</div>
        <p style="font-size:1.3rem;margin:8px 0">
          ${icon ? `<img class=\"icon\" src=\"${icon}\" alt=\"ikonka\">` : ""}
          ${Math.round(data.main.temp)}°C — ${escapeHtml(desc)}
        </p>
        <div class="muted">Temperatura: ${data.main.temp} °C (odczuwalna: ${
      data.main.feels_like
    } °C)</div>
        <div class="muted">Wilgotność: ${data.main.humidity}%</div>
        <div class="muted">Wiatr: ${data.wind.speed} m/s</div>
      </div>
    `;

    els.results.insertAdjacentHTML("afterbegin", html);
  }

  function renderForecast(data) {
    if (!data || !data.list) {
      return;
    }

    const groups = {};
    data.list.forEach((item) => {
      const date = item.dt_txt.split(" ")[0];
      if (!groups[date]) groups[date] = [];
      groups[date].push(item);
    });

    const dates = Object.keys(groups).slice(0, 5); // 5 dni
    let html =
      '<div class="card"><h3>Prognoza na 5 dni</h3><div class="forecast-grid">';

    dates.forEach((date) => {
      const items = groups[date];
      const temps = items.map((i) => i.main.temp);
      const min = Math.min.apply(null, temps);
      const max = Math.max.apply(null, temps);

      const rep = items[Math.floor(items.length / 2)];
      const desc =
        rep && rep.weather && rep.weather[0] && rep.weather[0].description
          ? rep.weather[0].description
          : "";
      const icon =
        rep && rep.weather && rep.weather[0] && rep.weather[0].icon
          ? `https://openweathermap.org/img/wn/${rep.weather[0].icon}@2x.png`
          : "";

      html += `
        <div class="day card">
          <strong>${escapeHtml(date)}</strong>
          <div class="muted">min: ${round(min)}°C — max: ${round(max)}°C</div>
          <p style="margin:8px 0">${
            icon ? `<img class=\"icon\" src=\"${icon}\" alt=\"ikonka\">` : ""
          } ${escapeHtml(desc)}</p>
        </div>
      `;
    });

    html += "</div></div>";

    els.results.insertAdjacentHTML("beforeend", html);
  }

  function renderForecastDetailed(data) {
    if (!data || !data.list) return;

    let html = '<div class="card"><h3>Szczegółowa prognoza</h3><div class="forecast-grid">';

    data.list.forEach((item) => {
      const dateTime = item.dt_txt;
      const temp = item.main?.temp ?? "?";
      const desc = item.weather?.[0]?.description ?? "";
      const icon = item.weather?.[0]?.icon
        ? `https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`
        : "";

      html += `
        <div class="hour card">
          <strong>${escapeHtml(dateTime)}</strong>
          <div>${round(temp)}°C</div>
          <p style="margin:8px 0">
            ${icon ? `<img class="icon" src="${icon}" alt="ikonka">` : ""} 
            ${escapeHtml(desc)}
          </p>
        </div>
      `;
    });

    html += "</div></div>";

    els.results.insertAdjacentHTML("beforeend", html);
  }

  function renderError(msg) {
    const html = `<div class="card" style="border-color:#fca5a5;background:#fff1f2"><strong>Błąd:</strong> ${escapeHtml(
      msg
    )}</div>`;
    els.results.insertAdjacentHTML("beforeend", html);
  }

  function escapeHtml(s) {
    if (!s && s !== 0) return "";
    return String(s).replace(/[&<>"'`]/g, function (ch) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
        "`": "&#96;",
      }[ch];
    });
  }
  function round(n) {
    return Math.round((n + Number.EPSILON) * 10) / 10;
  }
})();
