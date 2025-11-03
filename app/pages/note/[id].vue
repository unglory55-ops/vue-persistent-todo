<script setup lang="ts">
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router';
import { storeToRefs } from 'pinia';
import { onMounted, reactive, computed, watch, onBeforeUnmount, ref } from 'vue';
import { customAlphabet } from 'nanoid';
import type { RouteLocationRaw } from 'vue-router';

import { useNotesStore } from '~/stores/notes';
import type { Todo } from '~/stores/notes';
import ConfirmDialog from '~/components/ConfirmDialog.vue';

const route = useRoute();
const router = useRouter();
const store = useNotesStore();
const { notes } = storeToRefs(store);

const id = String(route.params.id);
const nano = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 10);

// флаг готовности страницы (после hydrate и проверки id)
const ready = ref(false);

const confirmDeleteOpen = ref(false);
const confirmLeaveOpen = ref(false);
const pendingTo = ref<RouteLocationRaw | null>(null);
const confirmedLeave = ref(false);

/* 1) гидратация при прямом заходе + первичная проверка */
onMounted(() => {
  if (!notes.value.length) store.hydrate();

  const n = store.byId(id).value;
  if (!n) {
    alert('Заметка не найдена');
    router.replace('/');
    return;
  }

  resetDraft();
  // сброс истории и базовая точка
  undoStack.length = 0;
  redoStack.length = 0;
  pushSnapshot();

  ready.value = true;
});

/* 2) источник истины из стора */
const sourceNote = computed(() => store.byId(id).value);

/* 3) локальный черновик */
const draft = reactive<{ title: string; todos: Todo[] }>({
  title: '',
  todos: [],
});
function resetDraft() {
  const n = sourceNote.value;
  if (!n) return;
  draft.title = n.title;
  draft.todos = n.todos.map((t) => ({ ...t })); // неглубокий клон
}

/* если на уже открытой странице переключимся на другой id — обновим черновик */
watch(
  () => id,
  () => {
    if (!ready.value) return;
    const n = sourceNote.value;
    if (!n) {
      alert('Заметка не найдена');
      router.replace('/');
      return;
    }
    resetDraft();
    undoStack.length = 0;
    redoStack.length = 0;
    pushSnapshot();
  }
);

/* 4) «грязность» черновика */
const dirty = computed(() => {
  const n = sourceNote.value;
  if (!n) return false;
  const a = JSON.stringify({ title: draft.title.trim(), todos: draft.todos });
  const b = JSON.stringify({ title: n.title, todos: n.todos });
  return a !== b;
});

/* 5) операции с черновиком (без записи в стор) */
function addDraftTodo() {
  const text = prompt('Текст пункта?')?.trim() ?? '';
  if (!text) return;
  pushSnapshot();
  draft.todos.push({ id: nano(), text, done: false });
}
function updateDraftTodoText(todoId: string, e: Event) {
  pushSnapshot();
  const t = draft.todos.find((t) => t.id === todoId);
  if (!t) return;
  t.text = (e.target as HTMLInputElement).value;
}
function toggleDraftTodo(todoId: string) {
  pushSnapshot();
  const t = draft.todos.find((t) => t.id === todoId);
  if (!t) return;
  t.done = !t.done;
}
function removeDraftTodo(todoId: string) {
  if (!confirm('Удалить пункт?')) return;
  pushSnapshot();
  const i = draft.todos.findIndex((t) => t.id === todoId);
  if (i !== -1) draft.todos.splice(i, 1);
}

/* 6) сохранить / отменить */
function saveAll() {
  store.setNoteContent(id, { title: draft.title, todos: draft.todos });
  undoStack.length = 0;
  redoStack.length = 0;
  pushSnapshot();
}
function cancelAll() {
  if (dirty.value && !confirm('Отменить несохранённые изменения?')) return;
  resetDraft();
  undoStack.length = 0;
  redoStack.length = 0;
  pushSnapshot();
}

/* 7) защита при уходе со страницы */
onBeforeRouteLeave((to) => {
  // если нет грязи или уже подтвердили — пропускаем
  if (!dirty.value || confirmedLeave.value) {
    // сбросим флажки для следующего раза
    confirmedLeave.value = false;
    pendingTo.value = null;
    return true;
  }
  // блокируем переход и открываем модалку
  confirmLeaveOpen.value = true;
  pendingTo.value = to;
  return false;
});

/* 8) удаление заметки (с подтверждением) */
function deleteNote() {
  if (!confirm('Удалить заметку? Действие необратимо.')) return;
  store.removeNote(id);
  router.replace('/');
}

/* 9) undo/redo — локальная история */
type DraftState = { title: string; todos: Todo[] };
const undoStack: DraftState[] = [];
const redoStack: DraftState[] = [];
const HISTORY_LIMIT = 30;

function cloneDraft(): DraftState {
  return {
    title: draft.title,
    todos: draft.todos.map((t) => ({ ...t })),
  };
}

function pushSnapshot() {
  const last = undoStack[undoStack.length - 1];
  const cur = cloneDraft();
  if (JSON.stringify(last) === JSON.stringify(cur)) return;
  undoStack.push(cur);
  if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
  redoStack.length = 0;
}

function undo() {
  if (!undoStack.length) return;
  const current = cloneDraft();
  const prev = undoStack.pop()!;
  redoStack.push(current);
  draft.title = prev.title;
  draft.todos = prev.todos.map((t) => ({ ...t }));
}

function redo() {
  if (!redoStack.length) return;
  const current = cloneDraft();
  const next = redoStack.pop()!;
  undoStack.push(current);
  draft.title = next.title;
  draft.todos = next.todos.map((t) => ({ ...t }));
}

const canUndo = computed(() => undoStack.length > 0);
const canRedo = computed(() => redoStack.length > 0);

/* хоткеи: Ctrl+Z / Ctrl+Y (Shift+Z = redo) */
function onKey(e: KeyboardEvent) {
  const ctrl = e.ctrlKey || e.metaKey;
  if (!ctrl) return;
  const key = e.key.toLowerCase();
  if (key === 'z') {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
  } else if (key === 'y') {
    e.preventDefault();
    redo();
  }
}

function askDeleteNote() {
  confirmDeleteOpen.value = true;
}

function confirmDeleteNote() {
  store.removeNote(id);
  router.replace('/');
}

function confirmLeave() {
  confirmLeaveOpen.value = false;
  confirmedLeave.value = true;
  // продолжаем переход вручную
  if (pendingTo.value) router.push(pendingTo.value);
  else router.back();
  // сбросим состояние после старта навигации
  pendingTo.value = null;
}

onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <main class="space-y-4 sm:space-y-6">
    <NuxtLink to="/" class="text-sm underline">&larr; Назад к списку</NuxtLink>

    <!-- рендерим только когда готовы -->
    <section v-if="ready && sourceNote" class="border rounded p-4 sm:p-5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h1 class="text-xl sm:text-2xl font-bold">Редактирование заметки</h1>
        <span v-if="dirty" class="text-xs text-amber-600">Есть несохранённые изменения</span>
      </div>

      <!-- Заголовок (черновик) -->
      <input
        v-model="draft.title"
        class="mt-3 w-full border rounded px-3 py-2"
        placeholder="Заголовок"
      />

      <!-- Панель действий -->
      <div class="mt-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <div class="flex flex-col sm:flex-row gap-2 sm:gap-3">
          <button
            class="px-3 py-2 rounded bg-black text-white disabled:opacity-50"
            :disabled="!dirty"
            @click="saveAll"
          >
            Сохранить
          </button>
          <button class="px-3 py-2 rounded border" @click="cancelAll">
            Отменить редактирование
          </button>
          <button class="px-3 py-2 rounded border" @click="askDeleteNote">Удалить</button>
        </div>

        <div class="sm:ml-auto flex gap-2 sm:gap-3">
          <button
            class="px-3 py-2 rounded border disabled:opacity-50"
            :disabled="!canUndo"
            @click="undo"
            title="Ctrl+Z"
          >
            ⟲ Отменить
          </button>
          <button
            class="px-3 py-2 rounded border disabled:opacity-50"
            :disabled="!canRedo"
            @click="redo"
            title="Ctrl+Y / Shift+Ctrl+Z"
          >
            ⟳ Повторить
          </button>
        </div>
      </div>

      <!-- Список todo (черновик) -->
      <div class="mt-4">
        <div class="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-2">
          <button class="px-3 py-2 rounded bg-black text-white" @click="addDraftTodo">
            Добавить пункт
          </button>
        </div>

        <ul class="space-y-2">
          <li
            v-for="t in draft.todos"
            :key="t.id"
            class="flex flex-col sm:flex-row sm:items-center gap-2"
          >
            <div class="flex items-center gap-2">
              <input
                type="checkbox"
                :checked="t.done"
                @change="toggleDraftTodo(t.id)"
                class="h-4 w-4"
                :aria-label="`Готово: ${t.text}`"
              />
              <input
                :value="t.text"
                @input="updateDraftTodoText(t.id, $event)"
                class="flex-1 min-w-0 border rounded px-3 py-1.5"
                :class="t.done ? 'line-through text-gray-500' : ''"
              />
            </div>
            <div class="sm:ml-auto">
              <button
                class="px-2 py-1.5 rounded border hover:bg-gray-50 w-full sm:w-auto"
                @click="removeDraftTodo(t.id)"
                aria-label="Удалить пункт"
                title="Удалить пункт"
              >
                ×
              </button>
            </div>
          </li>
        </ul>
      </div>
    </section>

    <!-- модалки -->
    <ConfirmDialog
      v-model="confirmDeleteOpen"
      title="Удалить заметку?"
      message="Действие необратимо."
      confirm-text="Удалить"
      cancel-text="Отмена"
      @confirm="confirmDeleteNote"
    />
    <ConfirmDialog
      v-model="confirmLeaveOpen"
      title="Выйти без сохранения?"
      message="Есть несохранённые изменения."
      confirm-text="Выйти"
      cancel-text="Отмена"
      @confirm="confirmLeave"
    />
  </main>
</template>
