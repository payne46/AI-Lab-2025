/**
 * Układanka z mapy – Starter (Leaflet + HTML5 DnD)
 *
 * Ten plik zawiera zainicjalizowane: mapa, pobieranie zgód, przyciski,
 * szkielety funkcji do: zrzutu mapy, cięcia obrazu, tasowania, DnD i walidacji.
 * Wypełnij TODO, aby dokończyć logikę gry.
 */

const state = {
  map: null,
  pieces: [], // { id, imgSrc, correctRow, correctCol }
  placed: 0,
  tileW: 0,
  tileH: 0,
  fullSize: 640, // sugerowany rozmiar boku (musi się dzielić na 4)
  usingLeafletImage: true,
};

// DOM refs
const el = {
  coords: null,
  status: null,
  placed: null,
  map: null,
  desk: null,
  board: null,
  btnPermGeo: null,
  btnPermNoti: null,
  btnLoc: null,
  btnCapture: null,
  btnRestart: null,
};

// Init once DOM ready
window.addEventListener('DOMContentLoaded', () => {
  bindDom();
  initMap();
  buildBoardSlots();
  wireControls();
  setStatus('Czekam na działania użytkownika…');
});

function bindDom() {
  el.coords = document.getElementById('coords');
  el.status = document.getElementById('status');
  el.placed = document.getElementById('placed');
  el.map = document.getElementById('map');
  el.desk = document.getElementById('desk');
  el.board = document.getElementById('board');
  el.btnPermGeo = document.getElementById('btnPermGeo');
  el.btnPermNoti = document.getElementById('btnPermNoti');
  el.btnLoc = document.getElementById('btnLoc');
  el.btnCapture = document.getElementById('btnCapture');
  el.btnRestart = document.getElementById('btnRestart');
}

function wireControls() {
  el.btnPermGeo.addEventListener('click', requestGeolocationPermission);
  el.btnPermNoti.addEventListener('click', requestNotificationPermission);
  el.btnLoc.addEventListener('click', onMyLocation);
  el.btnCapture.addEventListener('click', onCaptureMap);
  el.btnRestart.addEventListener('click', resetGame);
}

function initMap() {
  state.map = L.map('map', { zoomControl: true });
  const center = [52.0, 19.0];
  state.map.setView(center, 6);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OSM contributors'
  }).addTo(state.map);
}

function buildBoardSlots() {
  el.board.innerHTML = '';
  for (let i = 0; i < 16; i++) {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.dataset.slot = String(i);
    // DnD target handlers
    slot.addEventListener('dragover', ev => ev.preventDefault());
    slot.addEventListener('drop', onDropOnSlot);
    el.board.appendChild(slot);
  }
}

function requestGeolocationPermission() {
  if (!('geolocation' in navigator)) {
    alert('Twoja przeglądarka nie wspiera Geolocation API.');
    return;
  }
  if (navigator.permissions) {
    navigator.permissions.query({ name: 'geolocation' }).then(() => {
      // Właściwa prośba o pozycję (wywoła prompt)
      navigator.geolocation.getCurrentPosition(() => {
        setStatus('Uprawnienie do geolokalizacji nadane.');
      }, () => {
        setStatus('Brak zgody na geolokalizację lub błąd.');
      });
    });
  } else {
    // Fallback: od razu poproś
    navigator.geolocation.getCurrentPosition(() => setStatus('Uprawnienie do geolokalizacji nadane.'));
  }
}

function requestNotificationPermission() {
  if (!('Notification' in window)) {
    alert('Twoja przeglądarka nie wspiera powiadomień.');
    return;
  }
  if (Notification.permission === 'default') {
    Notification.requestPermission().then(res => {
      setStatus('Status powiadomień: ' + res);
    });
  } else {
    setStatus('Status powiadomień: ' + Notification.permission);
  }
}

function onMyLocation() {
  if (!('geolocation' in navigator)) return alert('Brak wsparcia geolokalizacji.');
  setStatus('Pobieram pozycję…');
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    const latlng = [coords.latitude, coords.longitude];
    el.coords.textContent = `${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`;
    L.marker(latlng).addTo(state.map);
    state.map.setView(latlng, 14);
    setStatus('Pozycja znaleziona.');
  }, err => {
    console.error(err);
    setStatus('Nie udało się pobrać pozycji.');
  }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
}

async function onCaptureMap() {
  setStatus('Renderuję mapę do obrazu…');
  try {
    const canvas = await renderMapToCanvas();
    if (!canvas) throw new Error('Brak canvasu po renderze.');
    await preparePiecesFromCanvas(canvas);
    renderPiecesOnDesk();
    setStatus('Mapa pocięta. Przeciągaj elementy na siatkę.');
  } catch (e) {
    console.error(e);
    setStatus('Błąd podczas zrzutu mapy. Sprawdź CORS/źródło kafelków.');
  }
}

function renderMapToCanvas() {
  const targetSize = state.fullSize;
  el.map.style.width = `${targetSize}px`;
  el.map.style.height = `${targetSize}px`;
  state.map.invalidateSize();

  return new Promise((resolve, reject) => {
    if (state_usingLeafletImage()) {
      if (typeof window.leafletImage !== 'function') {
        console.warn('leaflet-image niedostępny – fallback do html2canvas');
        state.usingLeafletImage = false;
        return resolve(renderWithHtml2Canvas());
      }
      leafletImage(state.map, (err, canvas) => {
        if (err) return reject(err);
        resolve(canvas);
      });
    } else {
      resolve(renderWithHtml2Canvas());
    }
  });
}

function state_usingLeafletImage(){
  return state.usingLeafletImage;
}

function renderWithHtml2Canvas() {
  if (!window.html2canvas) throw new Error('html2canvas niedostępny.');
  return html2canvas(el.map, { useCORS: true, backgroundColor: null });
}

async function preparePiecesFromCanvas(canvas) {
  // Wyznacz rozmiary i siatkę 4×4
  const W = canvas.width;
  const H = canvas.height;
  const rows = 4, cols = 4;
  state.tileW = Math.floor(W / cols);
  state.tileH = Math.floor(H / rows);
  state.pieces = [];

  // TODO: opcjonalnie dorysuj atrybucję w rogu, jeśli wymaga tego źródło kafelków

  // Wytnij 16 fragmentów do dataURL
  for (let i = 0; i < rows * cols; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;

    const tile = document.createElement('canvas');
    tile.width = state.tileW;
    tile.height = state.tileH;
    const tctx = tile.getContext('2d');
    tctx.drawImage(
      canvas,
      c * state.tileW, r * state.tileH, state.tileW, state.tileH,
      0, 0, state.tileW, state.tileH
    );
    const imgSrc = tile.toDataURL('image/png');

    state.pieces.push({ id: i, imgSrc, correctRow: r, correctCol: c });
  }

  // Potasuj elementy – Fisher–Yates
  shuffle(state.pieces);
  state.placed = 0;
  el.placed.textContent = '0';
}

function renderPiecesOnDesk() {
  // Wyczyść stół
  el.desk.innerHTML = '';
  for (const p of state.pieces) {
    const div = document.createElement('div');
    div.className = 'piece';
    div.style.width = state.tileW + 'px';
    div.style.height = state.tileH + 'px';
    div.style.backgroundImage = `url(${p.imgSrc})`;
    div.draggable = true;
    div.dataset.pieceId = String(p.id);

    // DnD source
    div.addEventListener('dragstart', ev => {
      ev.dataTransfer.setData('text/plain', div.dataset.pieceId);
    });

    el.desk.appendChild(div);
  }
}

function onDropOnSlot(ev) {
  ev.preventDefault();
  const slot = ev.currentTarget;
  const pid = ev.dataTransfer.getData('text/plain');
  const pieceEl = document.querySelector(`.piece[data-piece-id="${pid}"]`);
  if (!pieceEl) return;

  // Walidacja miejsca
  const expected = slot.dataset.slot; // 0..15
  if (expected === pid) {
    // Trafienie: przypnij na stałe
    pieceEl.draggable = false;
    pieceEl.classList.add('locked');
    pieceEl.style.margin = '0';
    pieceEl.style.width = '100%';
    pieceEl.style.height = '100%';

    // Usuń poprzednie dzieci slotu, jeśli jakiekolwiek
    slot.innerHTML = '';
    slot.appendChild(pieceEl);

    state.placed += 1;
    el.placed.textContent = String(state.placed);

    if (state.placed === 16) {
      onWin();
    }
  } else {
    // Pudło: opcjonalny feedback
    flash(slot, 'err');
  }
}

function onWin() {
  setStatus('Brawo! Układanka gotowa!');
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification('Brawo! Układanka gotowa!'); } catch {}
    const n = new Notification('Brawo! Układanka gotowa', {
      body: 'Ułożyłeś wszystkie 16 elementów.',
      icon: 'favicon.ico',          // podmień na swoją ścieżkę (PNG/ICO)
      tag: 'map-puzzle-win',        // zapobiega duplikatom
      requireInteraction: false     // ustaw true, by okno czekało na klik
    });
    n.onclick = (e) => {
      e.preventDefault();
      window.focus();
      n.close();
    };
  } else {
    // Fallback: prosty alert
    alert('Brawo! Układanka gotowa!');
  }
}

function resetGame() {
  state.pieces = [];
  state.placed = 0;
  el.placed.textContent = '0';
  el.desk.innerHTML = '';
  buildBoardSlots();
  setStatus('Zresetowano. Zrób nowy zrzut mapy.');
}

// Utils
function setStatus(msg) { el.status.textContent = msg; }

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function flash(node, kind = 'ok') {
  const key = kind === 'ok' ? 'outline' : 'boxShadow';
  const orig = node.style[key];
  node.style[key] = kind === 'ok' ? '3px solid var(--ok)' : '0 0 0 3px var(--err) inset';
  setTimeout(() => { node.style[key] = orig; }, 350);
}