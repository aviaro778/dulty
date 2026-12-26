import { BackButton, Loading, Screen } from '@/components/layout/Screen'
import { Button, CompactToolCard, LoadFailed } from '@/components/ui'
import { api } from '@/lib/api'
import { useBack, useLoad } from '@/lib/hooks'

export function MyTools() {
  const back = useBack('/account')
  const { data, failed, reload } = useLoad(async () => {
    const [tools, saved] = await Promise.all([api.getTools(), api.getSaved()])
    return saved.flatMap((slug) => tools.find((x) => x.slug === slug) ?? [])
  })
  return (
    <Screen title="הכלים שלי" tabs header={<><BackButton onClick={back} /><h1 className="type-h2">הכלים שלי</h1></>}>
      {failed ? <LoadFailed onRetry={reload} /> : !data && <Loading />}
      {data?.map((tool) => <CompactToolCard key={tool.slug} tool={tool} />)}
      {data?.length === 0 && (
        <div className="flex flex-col gap-4 py-8 text-center">
          <p className="text-ink-2">עוד אין כאן כלים. כשמשהו מתאים לך, לוחצים על סימן השמירה והוא מחכה כאן.</p>
          <Button to="/news">לראות מה חדש השבוע</Button>
        </div>
      )}
    </Screen>
  )
}
