<template>
  <header class="sticky top-0 z-40 border-b bg-white/80 backdrop-blur">
    <div
      class="mx-auto px-4 sm:px-6 md:px-8 max-w-screen-sm sm:max-w-screen-md md:max-w-screen-lg lg:max-w-screen-xl h-14 flex items-center justify-between gap-4"
    >
      <!-- ЛОГО -->
      <NuxtLink to="/" class="flex items-center gap-2 shrink-0 group" aria-label="На главную">
        <span
          class="font-extrabold text-lg sm:text-xl leading-none text-transparent bg-clip-text logo-gradient transition-transform group-hover:scale-[1.02]"
        >
          Тудушечка<span class="opacity-70">.nuxt</span>
        </span>
      </NuxtLink>
    </div>
  </header>
</template>

<style scoped>
/* анимированный градиент для текста */
.logo-gradient {
  background-image: linear-gradient(
    90deg,
    #06b6d4,
    #3b82f6,
    #a855f7,
    #f43f5e,
    #f59e0b,
    #10b981,
    #06b6d4
  );
  background-size: 300% 100%;
  animation: logo-shine 8s linear infinite;
}

@keyframes logo-shine {
  0% {
    background-position: 0% 50%;
  }
  100% {
    background-position: 100% 50%;
  }
}
</style>
