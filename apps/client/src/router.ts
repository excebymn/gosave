import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { useSesi } from './stores/sesi'

// Android dan desktop memuat berkas lokal, jadi memakai hash (#/dashboard).
// Web di Vercel memakai alamat biasa (rewrite SPA ada di vercel.json).
const native = import.meta.env.MODE === 'native'

export const router = createRouter({
  history: native ? createWebHashHistory() : createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'pilih-mode', component: () => import('./views/PilihModeView.vue') },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('./views/DashboardView.vue'),
      meta: { perluPeran: true, judul: 'Dashboard' },
    },
    {
      path: '/nasabah',
      name: 'nasabah',
      component: () => import('./views/NasabahView.vue'),
      meta: { perluPeran: true, judul: 'Nasabah' },
    },
    {
      path: '/nasabah/:id',
      name: 'nasabah-detail',
      component: () => import('./views/NasabahDetailView.vue'),
      props: true,
      meta: { perluPeran: true, judul: 'Detail nasabah' },
    },
    {
      path: '/transaksi',
      name: 'transaksi',
      component: () => import('./views/TransaksiView.vue'),
      meta: { perluPeran: true, judul: 'Transaksi' },
    },
    {
      path: '/pengaturan',
      name: 'pengaturan',
      component: () => import('./views/PengaturanView.vue'),
      meta: { perluPeran: true, judul: 'Pengaturan' },
    },
    { path: '/login', name: 'login', component: () => import('./views/LoginView.vue') },
    { path: '/tidak-terhubung', name: 'tidak-terhubung', component: () => import('./views/TidakTerhubungView.vue') },
    // Halaman unduh terbuka untuk siapa pun, tanpa memilih peran
    { path: '/unduh', name: 'unduh', component: () => import('./views/UnduhView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  const sesi = useSesi()
  await sesi.pastikanSiap() // memulihkan mode dan sesi login yang tersimpan

  if (to.meta.perluPeran && !sesi.peran) return { name: 'pilih-mode' }
  // Sudah punya peran: halaman awal tidak perlu ditampilkan lagi, kecuali sengaja memilih mode (?mode=demo)
  if (to.name === 'pilih-mode' && sesi.peran && !to.query.mode) return { name: 'dashboard' }
})
