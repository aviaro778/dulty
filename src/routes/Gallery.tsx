import { useState } from 'react'
import { BackButton, Loading, Screen } from '@/components/layout/Screen'
import { Button, LoadFailed } from '@/components/ui'
import { api } from '@/lib/api'
import { useBack, useLoad } from '@/lib/hooks'
import { ImageViewer } from './ImageViewer'

export function Gallery() {
  const back = useBack('/account')
  const { data, failed, reload } = useLoad(api.getGallery)
  const [open, setOpen] = useState<{ url: string; alt: string } | null>(null)
  return (
    <Screen title="הגלריה שלי" tabs header={<><BackButton onClick={back} /><h1 className="type-h2">הגלריה שלי</h1></>}>
      {failed ? <LoadFailed onRetry={reload} /> : !data && <Loading />}
      {data?.map((g) => (
        <section key={g.id} className="flex flex-col gap-2">
          <h2 className="type-small text-ink-2">{g.description}</h2>
          <div className="grid grid-cols-2 gap-2">
            {g.images.map((url, i) => {
              const alt = `${g.description}, תמונה ${i + 1}`
              return (
                <button key={url} type="button" onClick={() => setOpen({ url, alt })} className="aspect-square overflow-hidden rounded-card border border-line">
                  <img src={url} alt={alt} loading="lazy" className="size-full object-cover" />
                </button>
              )
            })}
          </div>
        </section>
      ))}
      {data?.length === 0 && (
        <div className="flex flex-col gap-4 py-8 text-center">
          <p className="text-ink-2">כאן יחכו התמונות שניצור יחד.</p>
          <Button to="/studio">לסטודיו</Button>
        </div>
      )}
      {open && <ImageViewer {...open} onClose={() => setOpen(null)} />}
    </Screen>
  )
}
