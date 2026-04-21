window.currentLocation = null;
window.selectedPhotos = [];
const FARM_API_URL = "http://localhost:5200/api/farm";
const FARM_API_TIMEOUT_MS = 2500;

function getLocation() {
  const locationText = document.getElementById("locationText");
  const latitudeInput = document.getElementById("latitude");
  const longitudeInput = document.getElementById("longitude");

  if (!window.isSecureContext) {
    const msg = "Location works on localhost/127.0.0.1 or HTTPS. Enter coordinates manually if needed.";
    if (locationText) locationText.innerText = msg;
    alert(msg);
    return;
  }

  if (!navigator.geolocation) {
    const msg = "Geolocation is not supported by this browser.";
    if (locationText) locationText.innerText = msg;
    alert(msg);
    return;
  }

  if (locationText) {
    locationText.innerText = "Capturing location...";
  }

  navigator.geolocation.getCurrentPosition(
    function (position) {
      window.currentLocation = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      if (locationText) {
        locationText.innerText =
          "Location captured: " +
          window.currentLocation.lat.toFixed(6) +
          ", " +
          window.currentLocation.lng.toFixed(6);
      }

      if (latitudeInput) latitudeInput.value = window.currentLocation.lat.toFixed(6);
      if (longitudeInput) longitudeInput.value = window.currentLocation.lng.toFixed(6);

      console.log("Location captured:", window.currentLocation);
    },
    function (error) {
      let message = "Unable to capture location.";

      switch (error.code) {
        case error.PERMISSION_DENIED:
          message = "Location permission denied. Please allow location access in the browser.";
          break;
        case error.POSITION_UNAVAILABLE:
          message = "Location information is unavailable.";
          break;
        case error.TIMEOUT:
          message = "Location request timed out. Try again.";
          break;
      }

      if (locationText) {
        locationText.innerText = message;
      }

      console.error("Geolocation error:", error);
      alert(message);
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    }
  );
}

function readFileAsDataUrl(file) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onload = function () {
      resolve(reader.result);
    };
    reader.onerror = function () {
      reject(reader.error);
    };
    reader.readAsDataURL(file);
  });
}

async function getSelectedPhotoDataUrls() {
  const photosInput = document.getElementById("photos");
  if (!photosInput || !photosInput.files || photosInput.files.length === 0) {
    return window.selectedPhotos || [];
  }

  const files = Array.from(photosInput.files).slice(0, 6);
  return Promise.all(files.map(readFileAsDataUrl));
}

async function previewPhotos() {
  const preview = document.getElementById("photoPreview");
  if (!preview) return;

  try {
    window.selectedPhotos = await getSelectedPhotoDataUrls();
    preview.innerHTML = "";

    window.selectedPhotos.forEach(function (photoDataUrl) {
      const image = document.createElement("img");
      image.src = photoDataUrl;
      image.alt = "Farm photo preview";
      preview.appendChild(image);
    });
  } catch (error) {
    console.error("Photo preview failed:", error);
    alert("Unable to load one or more photos. Try selecting smaller images.");
  }
}

async function saveAssessment() {
  const addressInput = document.getElementById("address");
  const conditionInput = document.getElementById("condition");
  const chickensInput = document.getElementById("chickens");
  const latitudeInput = document.getElementById("latitude");
  const longitudeInput = document.getElementById("longitude");
  const saveButton = document.getElementById("saveAssessmentBtn");

  if (!addressInput || !conditionInput || !chickensInput) {
    alert("Form fields not found.");
    return;
  }

  const address = addressInput.value.trim();
  const condition = conditionInput.value;
  const chickens = parseInt(chickensInput.value, 10);
  const latitude = latitudeInput && latitudeInput.value ? parseFloat(latitudeInput.value) : null;
  const longitude = longitudeInput && longitudeInput.value ? parseFloat(longitudeInput.value) : null;

  if (address === "") {
    alert("Please enter the farm address.");
    addressInput.focus();
    return;
  }

  if (isNaN(chickens) || chickens < 0) {
    alert("Please enter a valid chicken count.");
    chickensInput.focus();
    return;
  }

  if (latitude !== null && (isNaN(latitude) || latitude < -90 || latitude > 90)) {
    alert("Please enter a valid latitude between -90 and 90.");
    latitudeInput.focus();
    return;
  }

  if (longitude !== null && (isNaN(longitude) || longitude < -180 || longitude > 180)) {
    alert("Please enter a valid longitude between -180 and 180.");
    longitudeInput.focus();
    return;
  }

  if (saveButton) {
    saveButton.disabled = true;
    saveButton.innerText = "Saving...";
  }

  let photos = [];
  try {
    photos = await getSelectedPhotoDataUrls();
  } catch (error) {
    console.error("Photo save failed:", error);
    alert("Unable to save selected photos. Try selecting smaller images.");
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.innerText = "Save Assessment Offline";
    }
    return;
  }

  const farm = {
    id: Date.now(),
    address: address,
    condition: condition,
    chickens: chickens,
    lat: latitude,
    lng: longitude,
    photos: photos,
    isSynced: false,
    createdAt: new Date().toISOString()
  };

  saveFarm(farm);

  console.log("Saved farm:", farm);
  alert("Assessment saved offline.");
  window.location.href = "index.html";
}

function getConditionBadgeClass(condition) {
  if (condition === "Good") return "status-good";
  if (condition === "Moderate") return "status-moderate";
  return "status-bad";
}

function normalizeFarm(farm) {
  let photos = farm.photos || [];

  if ((!photos || photos.length === 0) && farm.photosJson) {
    try {
      photos = JSON.parse(farm.photosJson);
    } catch (error) {
      console.warn("Unable to parse farm photos:", error);
      photos = [];
    }
  }

  return {
    id: farm.id,
    address: farm.address || farm.Address || "",
    condition: farm.condition || farm.Condition || "",
    chickens: farm.chickens ?? farm.Chickens ?? 0,
    lat: farm.lat ?? farm.Lat ?? null,
    lng: farm.lng ?? farm.Lng ?? null,
    photos: Array.isArray(photos) ? photos : [],
    isSynced: farm.isSynced ?? farm.IsSynced ?? true,
    createdAt: farm.createdAt || farm.CreatedAt || null
  };
}

async function getBackendFarms() {
  const controller = new AbortController();
  const timeoutId = setTimeout(function () {
    controller.abort();
  }, FARM_API_TIMEOUT_MS);

  try {
    const response = await fetch(FARM_API_URL, {
      cache: "no-store",
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error("Unable to fetch assessments from the backend.");
    }

    const farms = await response.json();
    return Array.isArray(farms) ? farms.map(normalizeFarm) : [];
  } finally {
    clearTimeout(timeoutId);
  }
}

async function getDashboardFarms() {
  const localFarms = getFarms().map(normalizeFarm);
  const pendingLocalFarms = localFarms.filter(farm => !farm.isSynced);

  try {
    const backendFarms = await getBackendFarms();
    return backendFarms.concat(pendingLocalFarms);
  } catch (error) {
    console.warn("Backend fetch failed. Showing pending local assessments only.", error);
    return pendingLocalFarms;
  }
}

function renderFarms(farms) {
  const table = document.getElementById("farmTable");
  if (!table) return;

  table.innerHTML = "";

  if (farms.length === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="5" class="empty-state text-center text-muted">No assessments saved yet.</td>
      </tr>
    `;
    return;
  }

  farms.slice().reverse().forEach(function (farm) {
    const photoCount = farm.photos && farm.photos.length ? ` • ${farm.photos.length} photo(s)` : "";
    const location = farm.lat !== null && farm.lat !== undefined && farm.lng !== null && farm.lng !== undefined
      ? `<div class="small text-muted">${Number(farm.lat).toFixed(5)}, ${Number(farm.lng).toFixed(5)}${photoCount}</div>`
      : `<div class="small text-muted">No coordinates${photoCount}</div>`;

    table.innerHTML += `
      <tr>
        <td data-label="Address">${escapeHtml(farm.address)}${location}</td>
        <td data-label="Condition"><span class="${getConditionBadgeClass(farm.condition)}">${farm.condition}</span></td>
        <td data-label="Chickens">${farm.chickens}</td>
        <td data-label="Status">${farm.isSynced ? "Synced" : "Pending"}</td>
        <td data-label="Saved At">${formatDate(farm.createdAt)}</td>
      </tr>
    `;
  });

  updateDashboardStats(farms);
}

async function loadFarms() {
  const pendingLocalFarms = getFarms()
    .map(normalizeFarm)
    .filter(farm => !farm.isSynced);

  renderFarms(pendingLocalFarms);

  try {
    const backendFarms = await getBackendFarms();
    renderFarms(backendFarms.concat(pendingLocalFarms));
  } catch (error) {
    console.warn("Backend fetch failed. Keeping pending local assessments on screen.", error);
  }
}

function updateDashboardStats(farms) {
  const dashboardFarms = farms || getFarms().map(normalizeFarm).filter(farm => !farm.isSynced);

  const totalCount = document.getElementById("totalCount");
  const syncedCount = document.getElementById("syncedCount");
  const pendingCount = document.getElementById("pendingCount");
  const badCount = document.getElementById("badCount");

  if (totalCount) totalCount.innerText = dashboardFarms.length;
  if (syncedCount) syncedCount.innerText = dashboardFarms.filter(f => f.isSynced).length;
  if (pendingCount) pendingCount.innerText = dashboardFarms.filter(f => !f.isSynced).length;
  if (badCount) badCount.innerText = dashboardFarms.filter(f => f.condition === "Bad").length;
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.innerText = value || "";
  return div.innerHTML;
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  return isNaN(date.getTime()) ? value : date.toLocaleString();
}
