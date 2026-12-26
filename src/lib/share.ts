async function toFile(url: string): Promise<File> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`image ${res.status}`)
  const blob = await res.blob()
  const ext = blob.type.includes('svg') ? 'svg' : (blob.type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'png')
  return new File([blob], `dulty.${ext}`, { type: blob.type })
}

export async function downloadImage(url: string) {
  const file = await toFile(url)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

/** Phones share the picture itself. Elsewhere WhatsApp opens with a link to it, which works for a week. */
export async function shareImage(url: string, text: string) {
  try {
    const file = await toFile(url)
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] })
      return
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return // the user closed the share sheet
    console.error(e)
  }
  const message = url.startsWith('http') ? `${text}\n${url}` : text
  window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
}
