<template>
  <!-- Transisi antar halaman: halaman lama memudar cepat, halaman baru naik pelan. -->
  <RouterView v-slot="{ Component, route }">
    <Transition name="halaman" mode="out-in">
      <component :is="Component" :key="route.path" />
    </Transition>
  </RouterView>
</template>
