<script setup lang="ts">
import { Dialog, DialogPanel, TransitionChild, TransitionRoot } from '@headlessui/vue';

const model = defineModel<boolean>({ default: false });
const props = defineProps<{
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
}>();
const emit = defineEmits<{ (e: 'confirm'): void }>();

function onConfirm() {
  emit('confirm');
  model.value = false;
}
</script>

<template>
  <TransitionRoot :show="model" as="template">
    <Dialog @close="model = false" class="relative z-50">
      <TransitionChild
        as="template"
        enter="ease-out duration-150"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="ease-in duration-100"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-black/40" />
      </TransitionChild>

      <div class="fixed inset-0 grid place-items-center p-4">
        <TransitionChild
          as="template"
          enter="ease-out duration-150"
          enter-from="opacity-0 scale-95"
          enter-to="opacity-100 scale-100"
          leave="ease-in duration-100"
          leave-from="opacity-100 scale-100"
          leave-to="opacity-0 scale-95"
        >
          <DialogPanel class="w-full max-w-sm rounded-xl bg-white p-4 shadow-lg">
            <h2 class="text-lg font-semibold mb-2">{{ props.title ?? 'Подтверждение' }}</h2>
            <p class="text-sm text-gray-600 mb-4">{{ props.message ?? 'Вы уверены?' }}</p>
            <div class="flex justify-end gap-2">
              <button class="px-3 py-1.5 rounded border" @click="model = false">
                {{ props.cancelText ?? 'Отмена' }}
              </button>
              <button class="px-3 py-1.5 rounded bg-black text-white" @click="onConfirm">
                {{ props.confirmText ?? 'Ок' }}
              </button>
            </div>
          </DialogPanel>
        </TransitionChild>
      </div>
    </Dialog>
  </TransitionRoot>
</template>
