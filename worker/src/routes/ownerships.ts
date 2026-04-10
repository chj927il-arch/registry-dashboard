import { Hono } from 'hono'
import type { Env } from '../index'

const app = new Hono<{ Bindings: Env }>()

app.get('/', async (c) => {
  const { property_id } = c.req.query()
  const db = c.env.DB
  let query = 'SELECT o.*, p.address FROM ownerships o JOIN properties p ON p.id=o.property_id WHERE 1=1'
  const params: string[] = []
  if (property_id) { query += ' AND o.property_id=?'; params.push(property_id) }
  query += ' ORDER BY o.created_at DESC'
  const rows = await db.prepare(query).bind(...params).all()
  return c.json(rows.results)
})

app.post('/', async (c) => {
  const db = c.env.DB
  const { property_id, owner_name, owner_type, share_ratio, reg_date, reg_cause, memo } = await c.req.json()
  if (!property_id || !owner_name || !owner_type) return c.json({ error: '필수 항목이 누락되었습니다.' }, 400)
  const result = await db.prepare(`
    INSERT INTO ownerships (property_id, owner_name, owner_type, share_ratio, reg_date, reg_cause, memo)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(property_id, owner_name, owner_type, share_ratio ?? '1/1', reg_date ?? null, reg_cause ?? null, memo ?? null).run()
  return c.json({ id: result.meta.last_row_id }, 201)
})

app.put('/:id', async (c) => {
  const db = c.env.DB
  const id = c.req.param('id')
  const { owner_name, owner_type, share_ratio, reg_date, reg_cause, memo } = await c.req.json()
  await db.prepare(`UPDATE ownerships SET owner_name=?,owner_type=?,share_ratio=?,reg_date=?,reg_cause=?,memo=? WHERE id=?`)
    .bind(owner_name, owner_type, share_ratio, reg_date ?? null, reg_cause ?? null, memo ?? null, id).run()
  return c.json({ message: '수정되었습니다.' })
})

app.delete('/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM ownerships WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ message: '삭제되었습니다.' })
})

export default app
