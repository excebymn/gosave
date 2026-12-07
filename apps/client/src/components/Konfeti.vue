<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

// Hujan konfeti singkat untuk momen senang (transaksi tersimpan, lencana didapat).
// Pakai lewat ref: <Konfeti ref="konfeti" /> lalu konfeti.value?.tembak()
// Tidak melakukan apa-apa bila perangkat meminta gerak dikurangi.
const kanvas = ref<HTMLCanvasElement | null>(null)
let bingkai = 0

interface Butir {
  x: number
  y: number
  vx: number
  vy: number
  ukuran: number
  putar: number
  kecepatanPutar: number
  warna: string
  bulat: boolean
}

function warnaPalet(): string[] {
  const gaya = getComputedStyle(document.documentElement)
  const ambil = (nama: string, cadangan: string) => gaya.getPropertyValue(nama).trim() || cadangan
  return [
    ambil('--peran-400', '#5C8CFF'),
    ambil('--peran-600', '#1F52E0'),
    ambil('--color-koin-400', '#FFC83D'),
    ambil('--color-setor-500', '#12A150'),
    ambil('--peran-200', '#BCD2FF'),
  ]
}

function tembak(opsi: { x?: number; y?: number; jumlah?: number } = {}) {
  const c = kanvas.value
  if (!c) return
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  c.width = window.innerWidth * dpr
  c.height = window.innerHeight * dpr
  const ctx = c.getContext('2d')
  if (!ctx) return
  ctx.scale(dpr, dpr)

  const asalX = opsi.x ?? window.innerWidth / 2
  const asalY = opsi.y ?? window.innerHeight * 0.4
  const warna = warnaPalet()
  const butir: Butir[] = Array.from({ length: opsi.jumlah ?? 80 }, () => {
    const sudut = Math.random() * Math.PI * 2
    const laju = 4 + Math.random() * 9
    return {
      x: asalX,
      y: asalY,
      vx: Math.cos(sudut) * laju,
      vy: Math.sin(sudut) * laju - 5,
      ukuran: 5 + Math.random() * 6,
      putar: Math.random() * Math.PI,
      kecepatanPutar: (Math.random() - 0.5) * 0.4,
      warna: warna[Math.floor(Math.random() * warna.length)]!,
      bulat: Math.random() < 0.35,
    }
  })

  cancelAnimationFrame(bingkai)
  const mulai = performance.now()
  const DURASI = 1800
  const langkah = (sekarang: number) => {
    const umur = sekarang - mulai
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    const pudar = Math.max(0, 1 - Math.max(0, umur - DURASI * 0.6) / (DURASI * 0.4))
    for (const b of butir) {
      b.vy += 0.32 // gravitasi
      b.vx *= 0.99
      b.x += b.vx
      b.y += b.vy
      b.putar += b.kecepatanPutar
      ctx.save()
      ctx.globalAlpha = pudar
      ctx.translate(b.x, b.y)
      ctx.rotate(b.putar)
      ctx.fillStyle = b.warna
      if (b.bulat) {
        ctx.beginPath()
        ctx.arc(0, 0, b.ukuran / 2, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.fillRect(-b.ukuran / 2, -b.ukuran / 4, b.ukuran, b.ukuran / 2)
      }
      ctx.restore()
    }
    if (umur < DURASI) bingkai = requestAnimationFrame(langkah)
    else ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
  }
  bingkai = requestAnimationFrame(langkah)
}

onBeforeUnmount(() => cancelAnimationFrame(bingkai))
defineExpose({ tembak })
</script>

<template>
  <canvas ref="kanvas" aria-hidden="true" class="pointer-events-none fixed inset-0 z-[60] h-dvh w-screen"></canvas>
</template>
