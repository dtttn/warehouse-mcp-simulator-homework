const COLORS = ["red", "yellow", "blue"];
const COLOR_NAMES = { red: "빨강", yellow: "노랑", blue: "파랑" };
const COLS = ["A", "B", "C", "D", "E"];
const ROWS = [1, 2, 3, 4, 5];

let inventory = [];
let shipmentHistory = [];
let eventLog = [];

const $ = (id) => document.getElementById(id);
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pad = (n) => String(n).padStart(3, "0");
const locationName = (index) => `${COLS[index % 5]}${Math.floor(index / 5) + 1}`;

function createInitialInventory() {
  inventory = [];
  shipmentHistory = [];
  const positions = Array.from({ length: 25 }, (_, i) => i);
  // 위치는 우선순위와 독립적으로 무작위 배정합니다.
  for (let i = positions.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  for (let i = 1; i <= 20; i++) {
    inventory.push({
      id: `ITEM-${pad(i)}`,
      color: COLORS[randomInt(0, COLORS.length - 1)],
      weight: randomInt(1, 5),
      priority: randomInt(1, 10),
      location: locationName(positions[i - 1]),
      status: "보관 중",
      createdAt: new Date().toISOString()
    });
  }
  eventLog = [];
  addLog("시뮬레이터 시작: 상품 20개를 생성했습니다.");
  addLog("상품 위치와 출고 우선순위를 각각 독립적으로 무작위 배정했습니다.");
  render();
}

function addLog(message) {
  eventLog.unshift({ message, time: new Date() });
  eventLog = eventLog.slice(0, 40);
}

function renderMap() {
  $("columnLabels").innerHTML = COLS.map(c => `<span>${c}</span>`).join("");
  $("rowLabels").innerHTML = ROWS.map(r => `<span>${r}</span>`).join("");
  const byLocation = new Map(inventory.map(item => [item.location, item]));
  $("warehouseGrid").innerHTML = ROWS.flatMap(r => COLS.map(c => {
    const loc = `${c}${r}`;
    const item = byLocation.get(loc);
    if (!item) return `<button class="cell" type="button" title="${loc} · 빈 공간"><span class="cell-id">${loc}</span><span class="cell-id">EMPTY</span></button>`;
    return `<button class="cell occupied" type="button" title="${escapeHtml(item.id)} · ${loc} · 우선순위 ${item.priority}" data-item="${item.id}">
      <span class="cell-id">${loc}</span>
      <i class="product-square ${item.color}"></i>
      <span class="priority-pill ${item.priority <= 3 ? "urgent" : ""}">P${item.priority}</span>
    </button>`;
  })).join("");
  $("warehouseGrid").querySelectorAll("[data-item]").forEach(btn => {
    btn.addEventListener("click", () => {
      const item = inventory.find(x => x.id === btn.dataset.item);
      if (item) $("requestResult").textContent = `${item.id}\n색상: ${COLOR_NAMES[item.color]}\n위치: ${item.location}\n무게: ${item.weight}kg\n출고 우선순위: ${item.priority}`;
    });
  });
}

function renderInventory() {
  const color = $("colorFilter").value;
  const sort = $("sortOrder").value;
  let list = inventory.filter(item => color === "all" || item.color === color);
  if (sort === "priority") list.sort((a,b) => a.priority - b.priority || a.id.localeCompare(b.id));
  if (sort === "weight") list.sort((a,b) => b.weight - a.weight || a.id.localeCompare(b.id));
  if (sort === "location") list.sort((a,b) => a.location.localeCompare(b.location));
  $("inventoryTable").innerHTML = list.map(item => `<tr>
    <td><strong>${escapeHtml(item.id)}</strong></td>
    <td><span class="color-label"><i class="mini-dot ${item.color}"></i>${COLOR_NAMES[item.color]}</span></td>
    <td>${item.location}</td><td>${item.weight}kg</td>
    <td><span class="priority-number ${item.priority <= 3 ? "urgent" : ""}">${item.priority}</span></td>
    <td><button class="button ship" data-ship="${item.id}">출고 완료</button></td>
  </tr>`).join("");
  $("inventoryTable").querySelectorAll("[data-ship]").forEach(btn => btn.addEventListener("click", () => shipItem(btn.dataset.ship)));
  $("emptyInventory").classList.toggle("hidden", list.length !== 0);
}

function renderStats() {
  $("inventoryCount").textContent = inventory.length;
  $("shippedCount").textContent = shipmentHistory.length;
  $("emptyCount").textContent = 25 - inventory.length;
}

function renderLog() {
  $("eventLog").innerHTML = eventLog.map(entry => `<li><time>${entry.time.toLocaleTimeString("ko-KR", {hour:"2-digit",minute:"2-digit",second:"2-digit"})}</time>${escapeHtml(entry.message)}</li>`).join("");
}

function renderHistory() {
  if (!shipmentHistory.length) {
    $("shipmentHistory").innerHTML = '<p class="help">아직 출고된 상품이 없습니다.</p>';
    return;
  }
  $("shipmentHistory").innerHTML = shipmentHistory.map(item => `<div class="history-row"><div><strong>${escapeHtml(item.id)}</strong><small>${COLOR_NAMES[item.color]} · ${item.location} · ${item.weight}kg</small></div><div><strong>P${item.priority}</strong><small>${new Date(item.shippedAt).toLocaleTimeString("ko-KR")}</small></div></div>`).join("");
}

function render() {
  renderStats(); renderMap(); renderInventory(); renderLog(); renderHistory();
}

function shipItem(id) {
  const index = inventory.findIndex(item => item.id === id);
  if (index < 0) return;
  const [item] = inventory.splice(index, 1);
  shipmentHistory.unshift({ ...item, status: "출고 완료", shippedAt: new Date().toISOString() });
  addLog(`Tools 시뮬레이션: ${item.id} 출고 완료. 재고에서 제거하고 출고 기록에 저장했습니다.`);
  render();
}

function runRequest() {
  const type = $("requestSelect").value;
  let result = "";
  if (type === "top3") {
    const selected = [...inventory].sort((a,b) => a.priority - b.priority || a.id.localeCompare(b.id)).slice(0,3);
    result = selected.length ? "우선순위 상위 상품\n" + selected.map((x,i) => `${i+1}. ${x.id} · ${x.location} · P${x.priority} · ${x.weight}kg`).join("\n") : "현재 재고가 없습니다.";
    addLog("Resources 시뮬레이션: 재고 데이터를 읽고 Tools 시뮬레이션: 우선순위 상위 3개를 조회했습니다.");
  } else if (type === "red") {
    const selected = inventory.filter(x => x.color === "red").sort((a,b) => a.priority-b.priority);
    result = selected.length ? "빨간색 상품\n" + selected.map(x => `${x.id} · ${x.location} · P${x.priority}`).join("\n") : "빨간색 상품이 없습니다.";
    addLog("Resources 시뮬레이션: 빨간색 상품 재고를 조회했습니다.");
  } else if (type === "urgent") {
    const selected = inventory.filter(x => x.priority <= 3).sort((a,b) => a.priority-b.priority);
    result = selected.length ? "우선순위 3 이하 상품\n" + selected.map(x => `${x.id} · ${x.location} · P${x.priority}`).join("\n") : "우선순위 3 이하인 상품이 없습니다.";
    addLog("Resources 시뮬레이션: 재고를 조회하고 우선순위 조건으로 필터링했습니다.");
  } else {
    const counts = Object.fromEntries(COLS.map(c => [c, 0]));
    inventory.forEach(x => counts[x.location[0]]++);
    result = "구역(열)별 현재 재고\n" + Object.entries(counts).map(([c,n]) => `${c}열: ${n}개`).join("\n");
    addLog("Resources 시뮬레이션: 재고 위치를 읽고 열별 재고 수량을 집계했습니다.");
  }
  $("requestResult").textContent = result;
  renderLog();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
}

$("resetBtn").addEventListener("click", createInitialInventory);
$("colorFilter").addEventListener("change", renderInventory);
$("sortOrder").addEventListener("change", renderInventory);
$("runRequestBtn").addEventListener("click", runRequest);
$("clearLogBtn").addEventListener("click", () => { eventLog = []; renderLog(); });

createInitialInventory();
