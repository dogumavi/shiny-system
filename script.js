const STORAGE_KEY = "taskflow_tasks_v1";
let tasks = loadTasks();
let currentFilter = "all";
let statusFilter = "all";
let categoryFilter = null;
let editingId = null;
let sortHighFirst = true;

const $ = (selector) => document.querySelector(selector);
const taskList = $("#taskList");
const modal = $("#modalBackdrop");
const form = $("#taskForm");

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : starterTasks();
  } catch {
    return starterTasks();
  }
}
function starterTasks() {
  const today = new Date();
  const date = today.toISOString().slice(0, 10);
  return [
    {id: crypto.randomUUID(), title:"JavaScript tekrarını tamamla", description:"Diziler, fonksiyonlar ve DOM konularını gözden geçir.", category:"Eğitim", priority:"high", dueDate:date, completed:false, createdAt:Date.now()},
    {id: crypto.randomUUID(), title:"Haftalık çalışma planını hazırla", description:"Bu haftanın hedeflerini ve önceliklerini belirle.", category:"Kişisel", priority:"medium", dueDate:"", completed:false, createdAt:Date.now()-1000},
    {id: crypto.randomUUID(), title:"Portföy projesini GitHub'a yükle", description:"README dosyasını ve ekran görüntülerini ekle.", category:"İş", priority:"low", dueDate:"", completed:true, createdAt:Date.now()-2000}
  ];
}
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  render();
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function formatDate(value) {
  if (!value) return "";
  const date = new Date(value + "T00:00:00");
  return date.toLocaleDateString("tr-TR", {day:"numeric", month:"short"});
}
function priorityLabel(priority) {
  return ({high:"Yüksek öncelik", medium:"Orta öncelik", low:"Düşük öncelik"})[priority] || "Orta öncelik";
}
function getVisibleTasks() {
  const query = $("#searchInput").value.trim().toLocaleLowerCase("tr-TR");
  return tasks.filter(task => {
    const matchesSearch = !query || (task.title + " " + (task.description || "")).toLocaleLowerCase("tr-TR").includes(query);
    const matchesCurrent = currentFilter === "all" ||
      (currentFilter === "today" && task.dueDate === new Date().toISOString().slice(0,10)) ||
      (currentFilter === "pending" && !task.completed) ||
      (currentFilter === "completed" && task.completed);
    const matchesStatus = statusFilter === "all" || (statusFilter === "pending" && !task.completed) || (statusFilter === "completed" && task.completed);
    return matchesSearch && matchesCurrent && matchesStatus && (!categoryFilter || task.category === categoryFilter);
  }).sort((a,b) => {
    const order = {high:3, medium:2, low:1};
    return sortHighFirst ? order[b.priority]-order[a.priority] : order[a.priority]-order[b.priority];
  });
}
function render() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;
  const percent = total ? Math.round(completed / total * 100) : 0;
  $("#totalCount").textContent = total;
  $("#pendingCount").textContent = pending;
  $("#completedCount").textContent = completed;
  $("#progressPercent").textContent = percent + "%";
  $("#progressBar").style.width = percent + "%";
  $("#progressText").textContent = total ? `${completed} / ${total} görev tamamlandı` : "Başlamak için hazır";
  $("#navAll").textContent = total;

  const titles = {all:"Tüm görevler", today:"Bugünkü görevler", pending:"Bekleyen görevler", completed:"Tamamlanan görevler"};
  $("#listTitle").childNodes[0].textContent = (categoryFilter || titles[currentFilter] || "Tüm görevler") + " ";
  const visible = getVisibleTasks();
  $("#visibleCount").textContent = visible.length;

  if (!visible.length) {
    taskList.innerHTML = `<div class="empty-state"><div class="empty-icon">✳</div><h3>Burada henüz görev yok</h3><p>Aramana veya seçtiğin filtreye uygun görev bulunamadı.</p></div>`;
    return;
  }
  taskList.innerHTML = visible.map(task => `
    <article class="task-row ${task.completed ? "is-completed" : ""}">
      <input class="task-check" type="checkbox" data-action="toggle" data-id="${task.id}" ${task.completed ? "checked" : ""} aria-label="${escapeHTML(task.title)} görevini tamamla">
      <div class="task-info">
        <p class="task-title">${escapeHTML(task.title)}</p>
        ${task.description ? `<p class="task-description">${escapeHTML(task.description)}</p>` : ""}
        <div class="task-meta" style="margin-top:8px">
          <span class="tag">${escapeHTML(task.category)}</span>
          <span class="priority ${task.priority}">● ${priorityLabel(task.priority)}</span>
          ${task.dueDate ? `<span class="due-date">◷ ${formatDate(task.dueDate)}</span>` : ""}
        </div>
      </div>
      <div class="task-actions">
        <button class="task-action" data-action="edit" data-id="${task.id}" aria-label="Görevi düzenle" title="Düzenle">✎</button>
        <button class="task-action" data-action="delete" data-id="${task.id}" aria-label="Görevi sil" title="Sil">⌫</button>
      </div>
    </article>`).join("");
}
function openModal(task = null) {
  editingId = task ? task.id : null;
  $("#modalTitle").textContent = task ? "Görevi düzenle" : "Yeni görev oluştur";
  $("#saveTask").textContent = task ? "Değişiklikleri kaydet" : "Görevi kaydet";
  $("#taskTitle").value = task?.title || "";
  $("#taskDescription").value = task?.description || "";
  $("#taskCategory").value = task?.category || "İş";
  $("#taskPriority").value = task?.priority || "medium";
  $("#taskDate").value = task?.dueDate || "";
  modal.hidden = false;
  $("#taskTitle").focus();
}
function closeModal() { modal.hidden = true; form.reset(); editingId = null; }
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

$("#todayDate").textContent = new Date().toLocaleDateString("tr-TR", {weekday:"short", day:"numeric", month:"long"});
$("#openAdd").addEventListener("click", () => openModal());
$("#closeModal").addEventListener("click", closeModal);
$("#cancelModal").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

form.addEventListener("submit", e => {
  e.preventDefault();
  const title = $("#taskTitle").value.trim();
  if (!title) return;
  const data = {
    title,
    description: $("#taskDescription").value.trim(),
    category: $("#taskCategory").value,
    priority: $("#taskPriority").value,
    dueDate: $("#taskDate").value
  };
  if (editingId) {
    tasks = tasks.map(task => task.id === editingId ? {...task, ...data} : task);
    showToast("Görev güncellendi.");
  } else {
    tasks.unshift({id: crypto.randomUUID(), ...data, completed:false, createdAt:Date.now()});
    showToast("Yeni görev eklendi.");
  }
  closeModal();
  saveTasks();
});

taskList.addEventListener("click", e => {
  const button = e.target.closest("[data-action]");
  if (!button || button.dataset.action === "toggle") return;
  const task = tasks.find(t => t.id === button.dataset.id);
  if (!task) return;
  if (button.dataset.action === "edit") openModal(task);
  if (button.dataset.action === "delete") {
    if (confirm(`"${task.title}" görevini silmek istediğine emin misin?`)) {
      tasks = tasks.filter(t => t.id !== task.id);
      saveTasks();
      showToast("Görev silindi.");
    }
  }
});
taskList.addEventListener("change", e => {
  if (e.target.matches('[data-action="toggle"]')) {
    const task = tasks.find(t => t.id === e.target.dataset.id);
    if (task) {
      task.completed = e.target.checked;
      saveTasks();
      showToast(task.completed ? "Görev tamamlandı. Tebrikler!" : "Görev yeniden bekleyenlere alındı.");
    }
  }
});
document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => {
  currentFilter = button.dataset.filter;
  categoryFilter = null;
  document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item === button));
  document.querySelectorAll(".category-item").forEach(item => item.classList.remove("active"));
  render();
}));
document.querySelectorAll(".category-item").forEach(button => button.addEventListener("click", () => {
  categoryFilter = button.dataset.category;
  currentFilter = "all";
  document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
  document.querySelectorAll(".category-item").forEach(item => item.classList.toggle("active", item === button));
  render();
}));
document.querySelectorAll(".pill").forEach(button => button.addEventListener("click", () => {
  statusFilter = button.dataset.status;
  document.querySelectorAll(".pill").forEach(item => item.classList.toggle("active", item === button));
  render();
}));
$("#searchInput").addEventListener("input", render);
$("#sortButton").addEventListener("click", () => {
  sortHighFirst = !sortHighFirst;
  $("#sortButton span").textContent = sortHighFirst ? "Önceliğe göre" : "Düşük öncelik önce";
  render();
});
$("#themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const dark = document.body.classList.contains("dark");
  $("#themeToggle").textContent = dark ? "☀" : "☾";
  localStorage.setItem("taskflow_theme", dark ? "dark" : "light");
});
if (localStorage.getItem("taskflow_theme") === "dark") {
  document.body.classList.add("dark");
  $("#themeToggle").textContent = "☀";
}
render();
