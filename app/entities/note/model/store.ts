import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import { customAlphabet } from 'nanoid';

export type Todo = { id: string; text: string; done: boolean };
export type Note = { id: string; title: string; todos: Todo[]; updatedAt: number };

const genId = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 10);

// === персист в пределах файла ===
const LS_KEY = 'app:notes:v1';
const isClient = typeof window !== 'undefined';

function debounce<T extends (...a: any[]) => void>(fn: T, wait = 400) {
  let t: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

export const useNotesStore = defineStore('notes', () => {
  // state
  const notes = ref<Note[]>([]);

  // getters
  const byId = (id: string) => computed(() => notes.value.find((n) => n.id === id) ?? null);
  const touch = (n: Note) => {
    n.updatedAt = Date.now();
  };

  // === персист: load/save ===
  function loadFromStorage(): Note[] {
    if (!isClient) return [];
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw) as Note[];
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }
  const saveNow = () => {
    if (!isClient) return;
    localStorage.setItem(LS_KEY, JSON.stringify(notes.value));
  };
  const saveDebounced = debounce(saveNow, 400);

  // публичный экшен для старта
  function hydrate() {
    notes.value = loadFromStorage();
  }

  // авто-сохранение при любых изменениях (с дебаунсом)
  if (isClient) {
    watch(
      notes,
      () => {
        // лёгкая валидация, чтобы не записать мусор
        for (const n of notes.value) {
          if (!n.id || !n.title || !Array.isArray(n.todos)) return;
        }
        saveDebounced();
      },
      { deep: true }
    );
  }

  // actions: Note
  function createNote(title: string): Note {
    const t = title.trim();
    if (!t) throw new Error('Title is empty');
    const note: Note = { id: genId(), title: t, todos: [], updatedAt: Date.now() };
    notes.value.push(note);
    saveDebounced();
    return note;
  }

  function updateNoteTitle(id: string, title: string) {
    const n = notes.value.find((n) => n.id === id);
    if (!n) return;
    n.title = title.trim();
    touch(n);
    saveDebounced();
  }

  function removeNote(id: string) {
    const i = notes.value.findIndex((n) => n.id === id);
    if (i === -1) return;
    notes.value.splice(i, 1);
    saveNow(); // критическое действие — сохраняем сразу
  }

  function setNoteContent(id: string, payload: { title: string; todos: Todo[] }) {
    const n = notes.value.find((n) => n.id === id);
    if (!n) return;
    n.title = payload.title.trim();
    n.todos = payload.todos.map((t) => ({ ...t, text: t.text.trim() }));
    touch(n);
    saveDebounced();
  }

  // actions: Todo
  function addTodo(noteId: string, text: string): Todo | null {
    const n = notes.value.find((n) => n.id === noteId);
    if (!n) return null;
    const todo: Todo = { id: genId(), text: text.trim(), done: false };
    n.todos.push(todo);
    touch(n);
    saveDebounced();
    return todo;
  }

  function updateTodoText(noteId: string, todoId: string, text: string) {
    const n = notes.value.find((n) => n.id === noteId);
    const t = n?.todos.find((t) => t.id === todoId);
    if (!t) return;
    t.text = text.trim();
    touch(n!);
    saveDebounced();
  }

  function toggleTodo(noteId: string, todoId: string) {
    const n = notes.value.find((n) => n.id === noteId);
    const t = n?.todos.find((t) => t.id === todoId);
    if (!t) return;
    t.done = !t.done;
    touch(n!);
    saveDebounced();
  }

  function removeTodo(noteId: string, todoId: string) {
    const n = notes.value.find((n) => n.id === noteId);
    if (!n) return;
    const i = n.todos.findIndex((t) => t.id === todoId);
    if (i === -1) return;
    n.todos.splice(i, 1);
    touch(n);
    saveDebounced();
  }

  return {
    // state/getters
    notes,
    byId,
    // lifecycle
    hydrate,
    // note actions
    createNote,
    updateNoteTitle,
    removeNote,
    setNoteContent,
    // todo actions
    addTodo,
    updateTodoText,
    toggleTodo,
    removeTodo,
  };
});
