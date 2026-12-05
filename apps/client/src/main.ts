import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@fontsource-variable/nunito'
import './style.css'
import App from './App.vue'
import { router } from './router'
import { daftarkanPwa } from './pwa'

void daftarkanPwa()

createApp(App).use(createPinia()).use(router).mount('#app')
