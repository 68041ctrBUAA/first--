const STORAGE_KEY = "first-step.todos";

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const filters = [...document.querySelectorAll("[data-filter]")];
const remaining = document.querySelector("#remaining");
const totalCount = document.querySelector("#total-count");
const emptyState = document.querySelector("#empty-state");
const emptyTitle = document.querySelector("#empty-title");
const emptyText = document.querySelector("#empty-text");

const FILTERS = new Set(["all", "active", "completed"]);

const EMPTY_COPY = {
  all: {
    title: "还没有待办",
    text: "在上方写下第一件要做的事吧。",
  },
  active: {
    title: "没有未完成的待办",
    text: "所有待办都完成了，休息一下。",
  },
  completed: {
    title: "还没有已完成的待办",
    text: "完成一件待办后，它就会出现在这里。",
  },
};

let todos = loadTodos();
let activeFilter = "all";

function makeId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((todo) => {
        return todo && typeof todo.text === "string" && todo.text.trim();
      })
      .map((todo) => ({
        id:
          typeof todo.id === "string" && todo.id ? todo.id : makeId(),
        text: todo.text.trim(),
        done: Boolean(todo.done),
      }));
  } catch (error) {
    console.warn("读取待办失败，已使用空列表。", error);
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (error) {
    console.warn("保存待办失败，刷新后数据可能无法保留。", error);
  }
}

function getVisibleTodos() {
  if (activeFilter === "active") {
    return todos.filter((todo) => !todo.done);
  }

  if (activeFilter === "completed") {
    return todos.filter((todo) => todo.done);
  }

  return todos;
}

function updateFilters() {
  filters.forEach((button) => {
    const isActive = button.dataset.filter === activeFilter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function render() {
  const visibleTodos = getVisibleTodos();
  list.replaceChildren();

  const fragment = document.createDocumentFragment();

  visibleTodos.forEach((todo) => {
    const item = document.createElement("li");
    item.className = `todo-item${todo.done ? " is-done" : ""}`;
    item.dataset.id = todo.id;

    const label = document.createElement("label");
    label.className = "todo-check";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = todo.done;
    checkbox.dataset.action = "toggle";
    checkbox.dataset.id = todo.id;

    const checkboxVisual = document.createElement("span");
    checkboxVisual.className = "checkbox";
    checkboxVisual.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    label.append(checkbox, checkboxVisual, text);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = todo.id;
    deleteButton.setAttribute("aria-label", `删除待办：${todo.text}`);
    deleteButton.title = "删除待办";
    deleteButton.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
      </svg>
    `;

    item.append(label, deleteButton);
    fragment.append(item);
  });

  list.append(fragment);

  const remainingCount = todos.filter((todo) => !todo.done).length;
  remaining.textContent = `剩余 ${remainingCount} 项`;
  totalCount.textContent = `共 ${todos.length} 项`;

  const noVisibleTodos = visibleTodos.length === 0;
  emptyState.hidden = !noVisibleTodos;
  list.hidden = noVisibleTodos;

  if (noVisibleTodos) {
    const copy = todos.length === 0 ? EMPTY_COPY.all : EMPTY_COPY[activeFilter];
    emptyTitle.textContent = copy.title;
    emptyText.textContent = copy.text;
  }

  updateFilters();
}

function persistAndRender() {
  saveTodos();
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }

  todos.push({
    id: makeId(),
    text,
    done: false,
  });

  activeFilter = "all";
  input.value = "";
  persistAndRender();
  input.focus();
});

list.addEventListener("change", (event) => {
  const checkbox = event.target.closest('input[data-action="toggle"]');
  if (!checkbox) return;

  const todo = todos.find((item) => item.id === checkbox.dataset.id);
  if (!todo) return;

  todo.done = checkbox.checked;
  persistAndRender();
});

list.addEventListener("click", (event) => {
  const deleteButton = event.target.closest('button[data-action="delete"]');
  if (!deleteButton) return;

  const index = todos.findIndex(
    (item) => item.id === deleteButton.dataset.id
  );

  if (index === -1) return;

  todos.splice(index, 1);
  persistAndRender();
});

filters.forEach((button) => {
  button.addEventListener("click", () => {
    const nextFilter = button.dataset.filter;

    if (!FILTERS.has(nextFilter) || nextFilter === activeFilter) return;

    activeFilter = nextFilter;
    render();
  });
});

render();