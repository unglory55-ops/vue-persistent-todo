<script setup lang="ts">
import { useNotesStore } from '~/entities/note/model/store';

const store = useNotesStore();

onMounted(() => {
  store.hydrate();
});
</script>

<template>
  <AppHeader />
  <div
    class="mx-auto pt-6 sm:pt-8 md:pt-10 px-4 sm:px-6 md:px-8 max-w-screen-sm sm:max-w-screen-md md:max-w-screen-lg lg:max-w-screen-xl"
  >
    <NuxtPage />
  </div>
</template>

<style src="~/assets/css/tailwind.css"></style>
