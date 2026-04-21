function getFarms() {
  const farms = localStorage.getItem("farms");
  try {
    return farms ? JSON.parse(farms) : [];
  } catch (error) {
    console.error("Unable to read saved farms:", error);
    return [];
  }
}

function saveFarm(farm) {
  const farms = getFarms();
  farms.push(farm);
  localStorage.setItem("farms", JSON.stringify(farms));
}

function updateFarms(farms) {
  localStorage.setItem("farms", JSON.stringify(farms));
}
