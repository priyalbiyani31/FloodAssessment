const API_URL = "http://localhost:5200/api/farm";

async function isBackendOnline() {
  if (!navigator.onLine) {
    return false;
  }

  try {
    const response = await fetch(API_URL, {
      method: "GET",
      cache: "no-store"
    });

    return response.ok;
  } catch (error) {
    console.warn("Backend connection check failed:", error);
    return false;
  }
}

function setSyncStatus(isOnline) {
  const syncStatus = document.getElementById("syncStatus");
  if (!syncStatus) return;

  syncStatus.innerText = isOnline
    ? "Online - Backend ready to sync"
    : "Offline - Backend unavailable";
  syncStatus.className = isOnline ? "text-success mb-0" : "text-danger mb-0";
}

async function syncFarms() {
  const farms = getFarms();
  const pendingFarms = farms.filter(f => !f.isSynced);

  const syncMessage = document.getElementById("syncMessage");
  const backendOnline = await isBackendOnline();
  setSyncStatus(backendOnline);

  if (!backendOnline) {
    if (syncMessage) syncMessage.innerHTML = `<div class="alert alert-danger">Backend is not reachable. Start the API and try again.</div>`;
    return;
  }

  if (pendingFarms.length === 0) {
    if (syncMessage) syncMessage.innerHTML = `<div class="alert alert-info">No pending records to sync.</div>`;
    return;
  }

  if (syncMessage) syncMessage.innerHTML = `<div class="alert alert-warning">Sync in progress...</div>`;

  try {
    for (const farm of pendingFarms) {
      const payload = {
        address: farm.address,
        condition: farm.condition,
        chickens: farm.chickens,
        lat: farm.lat,
        lng: farm.lng,
        photosJson: JSON.stringify(farm.photos || []),
        isSynced: true
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error("Failed to sync one or more records.");
      }

      farm.isSynced = true;
    }

    updateFarms(farms.filter(farm => !farm.isSynced));

    if (syncMessage) syncMessage.innerHTML = `<div class="alert alert-success">All pending records synced successfully.</div>`;

    loadSyncStats();
  } catch (error) {
    if (syncMessage) syncMessage.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
  }
}

async function loadSyncStats() {
  const farms = getFarms();
  const pendingFarms = farms.filter(f => !f.isSynced);
  const total = document.getElementById("total");
  const pending = document.getElementById("pending");

  if (total) total.innerText = pendingFarms.length;
  if (pending) pending.innerText = pendingFarms.length;

  setSyncStatus(await isBackendOnline());
}
