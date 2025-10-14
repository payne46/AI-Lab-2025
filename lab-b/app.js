(() => {
  const STORAGE_KEY = "lab-b-todo-list";

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  function highlight(text, term) {
    if (!term || term.length < 2) return escapeHtml(text);
    const safeTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(${safeTerm})`, "gi");
    return escapeHtml(text).replace(re, "<mark>$1</mark>");
  }

  function isFutureOrEmpty(value) {
    if (!value) return true;
    const inputDate = new Date(value);
    if (isNaN(inputDate.getTime())) return false;
    const now = new Date();
    return inputDate > now;
  }

  function formatDue(value) {
    if (!value) return "";
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    // yyyy-mm-dd hh:mm
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  class Todo {
    constructor(root) {
      this.root = root;
      this.listEl = root.querySelector("#tasks");
      this.emptyEl = root.querySelector("#empty");
      this.addForm = root.querySelector("#add-form");
      this.newText = root.querySelector("#new-text");
      this.newDue = root.querySelector("#new-due");
      this.addError = root.querySelector("#add-error");
      this.searchInput = root.querySelector("#search");

      this.tasks = [];
      this.term = "";

      this._bindEvents();
      this._load();
      this.draw();
    }

    _bindEvents() {
      this.addForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = this.newText.value.trim();
        const due = this.newDue.value;

        const error = this._validate(text, due);
        if (error) {
          this._showError(error);
          return;
        }
        this._clearError();
        this.addTask(text, due || null);
      });

      this.searchInput.addEventListener("input", () => {
        const q = this.searchInput.value;
        this.term = q;
        this.draw();
      });

      this.listEl.addEventListener("click", (e) => {
        const delBtn = e.target.closest("button.delete");
        if (delBtn) {
          e.stopPropagation();
          const id = delBtn.closest(".task").dataset.id;
          this.deleteTask(id);
          return;
        }
        const row = e.target.closest(".task");
        if (!row) return;
        const id = row.dataset.id;
        this.startEditTask(id);
      });

      document.addEventListener("click", (e) => {
        const editing = this.listEl.querySelector(".task.editing");
        if (!editing) return;
        if (!editing.contains(e.target)) {
          this._finishEditFromRow(editing);
        }
      });
    }

    _validate(text, due) {
      if (text.length < 3) return "Treść zadania musi mieć co najmniej 3 znaki.";
      if (text.length > 255) return "Treść zadania nie może przekraczać 255 znaków.";
      if (!isFutureOrEmpty(due)) return "Termin musi być pusty albo w przyszłości.";
      return null;
    }

    _showError(msg) {
      this.addError.textContent = msg;
      this.addError.hidden = false;
    }

    _clearError() {
      this.addError.hidden = true;
      this.addError.textContent = "";
    }

    _save() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tasks));
    }

    _load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.tasks = parsed.filter(t => t && typeof t.id === "string" && typeof t.text === "string");
        }
      } catch {
        // Ignore
      }
    }

    addTask(text, due = null) {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2,9)}`;
      this.tasks.push({ id, text, due });
      this.newText.value = "";
      this.newDue.value = "";
      this._save();
      this.draw();
      this.newText.focus();
    }

    deleteTask(id) {
      this.tasks = this.tasks.filter(t => t.id !== id);
      this._save();
      this.draw();
    }

    startEditTask(id) {
      const row = this.listEl.querySelector(`.task[data-id="${CSS.escape(id)}"]`);
      if (!row || row.classList.contains("editing")) return;
      row.classList.add("editing");

      const task = this.tasks.find(t => t.id === id);
      if (!task) return;

      row.innerHTML = `
        <div class="edit-row">
          <input class="edit-text" type="text" value="${escapeHtml(task.text)}" maxlength="255" />
          <input class="edit-due" type="datetime-local" value="${task.due ? escapeHtml(task.due) : ""}" />
          <button type="button" class="delete" title="Usuń" aria-label="Usuń">🗑️</button>
        </div>
      `;

      const inputText = row.querySelector(".edit-text");
      const inputDue = row.querySelector(".edit-due");

      inputText.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          this._finishEditFromRow(row);
        } else if (e.key === "Escape") {
          this.draw();
        }
      });

      inputDue.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          this._finishEditFromRow(row);
        } else if (e.key === "Escape") {
          this.draw();
        }
      });

      inputText.addEventListener("blur", () => {
        setTimeout(() => {
          const stillEditing = this.listEl.querySelector(`.task[data-id="${CSS.escape(id)}"].editing`);
          if (!stillEditing) return;
        }, 0);
      });

      inputText.focus();
      const v = inputText.value; inputText.value = ""; inputText.value = v;
    }

    _finishEditFromRow(row) {
      const id = row.dataset.id;
      const task = this.tasks.find(t => t.id === id);
      if (!task) return;

      const newText = row.querySelector(".edit-text")?.value.trim() ?? "";
      const newDue = row.querySelector(".edit-due")?.value ?? "";

      const error = this._validate(newText, newDue);
      if (error) {
        const err = document.createElement("div");
        err.className = "error";
        err.textContent = error;
        row.appendChild(err);
        return;
      }

      task.text = newText;
      task.due = newDue || null;
      this._save();
      this.draw();
    }

    get filteredTasks() {
      const q = (this.term || "").trim();
      if (q.length < 2) return this.tasks;
      const lower = q.toLowerCase();
      return this.tasks.filter(t => t.text.toLowerCase().includes(lower));
    }

    draw() {
      const tasks = this.filteredTasks;
      this.listEl.innerHTML = "";

      if (!tasks.length) {
        this.emptyEl.hidden = false;
        return;
      }
      this.emptyEl.hidden = true;

      const frag = document.createDocumentFragment();
      for (const t of tasks) {
        const li = document.createElement("li");
        li.className = "task";
        li.dataset.id = t.id;

        const textHtml = highlight(t.text, this.term);
        const dueLabel = t.due ? `<span class="task-due" title="Termin">${escapeHtml(formatDue(t.due))}</span>` : "";

        li.innerHTML = `
          <div class="task-text">${textHtml}</div>
          ${dueLabel}
          <button type="button" class="delete" title="Usuń" aria-label="Usuń">🗑️</button>
        `;
        frag.appendChild(li);
      }
      this.listEl.appendChild(frag);
    }
  }

  // Init
  document.addEventListener("DOMContentLoaded", () => {
    new Todo(document.querySelector(".app"));
  });
})();
