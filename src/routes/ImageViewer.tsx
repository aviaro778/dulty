import { Download, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { Button, Notice, Sheet } from '@/components/ui'
import { downloadImage, shareImage } from '@/lib/share'

export function useImageActions(shareText: string) {
  const [failed, setFailed] = useState(false)
  async function run(action: () => Promise<void>) {
    setFailed(false)
    try {
      await action()
    } catch (e) {
      console.error(e)
      setFailed(true)
    }
  }
  return {
    failed,
    download: (url: string) => void run(() => downloadImage(url)),
    share: (url: string) => void run(() => shareImage(url, shareText)),
  }
}

/** One picture, large, with what people do next. */
export function ImageViewer({ url, alt, onClose }: { url: string; alt: string; onClose: () => void }) {
  const actions = useImageActions(alt)
  return (
    <Sheet title="התמונה שלך" onClose={onClose}>
      <img src={url} alt={alt} className="max-h-[50dvh] w-full rounded-card object-contain" />
      {actions.failed && <Notice>ההורדה לא הצליחה. אפשר לנסות שוב.</Notice>}
      <div className="flex flex-col gap-2">
        <Button icon={MessageCircle} onClick={() => actions.share(url)}>שליחה בוואטסאפ</Button>
        <Button variant="secondary" icon={Download} onClick={() => actions.download(url)}>הורדה</Button>
        <Button variant="ghost" onClick={onClose}>סגירה</Button>
      </div>
    </Sheet>
  )
}
