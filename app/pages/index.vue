<script setup lang="ts">
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import { z } from 'zod';
import { useNotesStore } from '~/stores/notes';
import { storeToRefs } from 'pinia';
import ConfirmDialog from '~/components/ConfirmDialog.vue';
import { timeAgo } from '~/shared/lib/time';

const store = useNotesStore();
const { notes } = storeToRefs(store);

// создание заметки
const schema = toTypedSchema(
  z.object({
    title: z.string().trim().min(1, 'Введите заголовок'),
  })
);

const confirmDeleteOpen = ref(false);
const noteIdToDelete = ref<string | null>(null);

const { handleSubmit, errors, defineField, resetForm, meta, isSubmitting } = useForm({
  validationSchema: schema,
});
const [title, titleProps] = defineField('title');

const onSubmit = handleSubmit(({ title }) => {
  store.createNote(title);
  resetForm();
});

// превью todo
const PREVIEW_LIMIT = 3;
function previewTodos(note: { todos: { id: string; text: string; done: boolean }[] }) {
  const items = note.todos.slice(0, PREVIEW_LIMIT);
  const remaining = Math.max(0, note.todos.length - items.length);
  return { items, remaining };
}

// удаление (подтверждение)
function onRemoveNote(id: string) {
  if (confirm('Удалить заметку? Действие необратимо.')) {
    store.removeNote(id);
  }
}

function askRemoveNote(id: string) {
  noteIdToDelete.value = id;
  confirmDeleteOpen.value = true;
}
function confirmRemoveNote() {
  if (noteIdToDelete.value) {
    store.removeNote(noteIdToDelete.value);
    noteIdToDelete.value = null;
  }
}
</script>
<template>
  <main class="space-y-6 sm:space-y-8">
    <!-- Создание -->
    <section>
      <form @submit.prevent="onSubmit" class="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-2">
        <input
          v-model="title"
          v-bind="titleProps"
          type="text"
          placeholder="Новая заметка"
          class="w-full sm:flex-1 border rounded px-3 py-2"
        />
        <button
          class="w-full sm:w-auto px-4 py-2 rounded bg-black text-white disabled:opacity-50"
          :disabled="!meta.valid || isSubmitting"
        >
          Добавить
        </button>
      </form>
      <p class="text-red-600 text-sm" v-if="errors.title">{{ errors.title }}</p>
    </section>

    <!-- Список заметок (превью todo) -->
    <section v-if="notes.length">
      <ul class="grid gap-3 sm:gap-4 md:gap-6 grid-cols-1">
        <li v-for="n in notes" :key="n.id" class="border rounded p-4 flex flex-col">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
            <div class="mb-4" style="max-width: calc(100% - 240px)">
              <h2 class="mb-1 font-semibold text-base sm:text-lg">{{ n.title }}</h2>
              <p class="text-xs text-gray-500">Обновлено: {{ timeAgo(n.updatedAt) }}</p>
            </div>

            <div class="flex flex-nowrap gap-2">
              <NuxtLink
                :to="`/note/${n.id}`"
                class="px-3 py-2 rounded border hover:bg-gray-50 text-sm sm:text-base"
                title="Редактировать"
              >
                Редактировать
              </NuxtLink>
              <button
                class="px-3 py-2 rounded border hover:bg-gray-50 text-sm sm:text-base"
                @click="askRemoveNote(n.id)"
              >
                Удалить
              </button>
            </div>
          </div>

          <!-- Превью: первые N пунктов, только чтение -->
          <ul class="space-y-1">
            <li
              v-for="t in previewTodos(n).items"
              :key="t.id"
              class="flex items-start gap-2 text-sm"
            >
              <span
                class="mt-1 inline-block h-3 w-3 rounded-full flex-none"
                :class="t.done ? 'bg-green-600' : 'bg-gray-300'"
              />
              <span :class="t.done ? 'line-through text-gray-500' : ''">{{ t.text }}</span>
            </li>
          </ul>

          <!-- Индикатор «ещё X» -->
          <p v-if="previewTodos(n).remaining > 0" class="text-xs text-gray-500 mt-2">
            Ещё {{ previewTodos(n).remaining }}…
          </p>
        </li>
      </ul>
    </section>

    <p v-else class="text-gray-500">Пока нет заметок. Создай первую сверху.</p>

    <ConfirmDialog
      v-model="confirmDeleteOpen"
      title="Удалить заметку?"
      message="Действие необратимо."
      confirm-text="Удалить"
      cancel-text="Отмена"
      @confirm="confirmRemoveNote"
    />
  </main>
</template>
