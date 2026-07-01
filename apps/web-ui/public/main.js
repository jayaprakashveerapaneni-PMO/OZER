// Mirrors packages/booking-service seed data (SERVICE_CATALOG / SERVICE_AREAS)
// so the form only offers choices the API will actually accept.
const CATALOG_ITEMS = [
  { id: "house-help", name: "House Help" },
  { id: "dishwashing", name: "Dishwashing" },
  { id: "kitchen-cleaning", name: "Kitchen Cleaning" },
  { id: "fan-cleaning", name: "Fan Cleaning" },
  { id: "window-cleaning", name: "Window Cleaning" },
  { id: "laundry-help", name: "Laundry Help" },
  { id: "bathroom-cleaning", name: "Bathroom Cleaning" },
  { id: "home-cook", name: "Home Cook" },
];

const AREA_PICKUP_POINTS = {
  koramangala: { lat: 12.9352, lng: 77.6146 },
  indiranagar: { lat: 12.9784, lng: 77.6408 },
};

const taskListEl = document.getElementById("task-list");
CATALOG_ITEMS.forEach((item) => {
  const label = document.createElement("label");
  label.className = "chip";
  label.innerHTML = `<input type="checkbox" value="${item.id}" /><span class="chip-label">${item.name}</span>`;
  taskListEl.appendChild(label);
});

const form = document.getElementById("booking-form");
const resultEl = document.getElementById("result");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const apiBaseUrl = document.getElementById("apiBaseUrl").value.trim().replace(/\/$/, "");
  const customerId = document.getElementById("customerId").value.trim();
  const area = document.getElementById("area").value;
  const instant = document.getElementById("instant").checked;
  const durationMinutes = Number(document.getElementById("durationMinutes").value);

  const selectedTasks = Array.from(taskListEl.querySelectorAll("input[type=checkbox]:checked")).map(
    (el) => ({ catalogItemId: el.value })
  );

  resultEl.className = "";
  resultEl.textContent = "";

  if (selectedTasks.length === 0) {
    resultEl.className = "err";
    resultEl.textContent = "Select at least one task.";
    return;
  }

  const payload = {
    customerId,
    pickup: AREA_PICKUP_POINTS[area],
    instant,
    durationMinutes,
    tasks: selectedTasks,
  };

  try {
    const response = await fetch(`${apiBaseUrl}/v1/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();

    resultEl.className = response.ok ? "ok" : "err";
    resultEl.textContent = `HTTP ${response.status}\n${JSON.stringify(body, null, 2)}`;
  } catch (err) {
    resultEl.className = "err";
    resultEl.textContent = `Request failed: ${err.message}\n\nIs booking-service running on ${apiBaseUrl}?`;
  }
});
