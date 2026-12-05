/** Nomor rekening berikutnya: REK-0001, REK-0002, dst. Yang diubah manual diabaikan. */
export function buatNoRekening(yangAda: string[]): string {
  let maks = 0
  for (const no of yangAda) {
    const cocok = /^REK-(\d+)$/.exec(no)
    if (cocok) maks = Math.max(maks, Number(cocok[1]))
  }
  return `REK-${String(maks + 1).padStart(4, '0')}`
}

/** Untuk tamu: tiga digit terakhir saja. Sama dengan view publik di database. */
export function samarkanRekening(no: string): string {
  return '••••' + no.slice(-3)
}
