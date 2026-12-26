// "אפשר למחוק הכול בכל רגע": removes the user's files, then the account. Rows go with it (on delete cascade).
import { HttpError, json, must, serveUser } from '../_shared/server.ts'

serveUser(async ({ userId, db, body }) => {
  if (body.confirm !== true) throw new HttpError(400, 'bad_request')
  const bucket = db.storage.from('generations')
  while (true) {
    const rows = must(await db.from('generations').select('id, image_paths').eq('user_id', userId).neq('image_paths', '{}').limit(200)) as {
      id: string
      image_paths: string[]
    }[]
    if (!rows.length) break
    must(await bucket.remove(rows.flatMap((r) => r.image_paths)))
    const { error } = await db.from('generations').update({ image_paths: [] }).in('id', rows.map((r) => r.id))
    if (error) throw error
  }
  const { error } = await db.auth.admin.deleteUser(userId)
  if (error) throw error
  return json({ ok: true })
})
