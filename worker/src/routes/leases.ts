import { Hono } from 'hono'
import type { Env } from '../index'

const app = new Hono<{ Bindings: Env }>()

app.get('/', async (c) => {
  const { property_id, status, lease_type } = c.req.query()
  const db = c.env.DB
  let query = 'SELECT l.*, p.address FROM leases l JOIN properties p ON p.id=l.property_id WHERE 1=1'
  const params: string[] = []
  if (property_id) { query += ' AND l.property_id=?'; params.push(property_id) }
  if (status)      { query += ' AND l.status=?'; params.push(status) }
  if (lease_type)  { query += ' AND l.lease_type=?'; params.push(lease_type) }
  query += ' ORDER BY l.start_date DESC'
  const rows = await db.prepare(query).bind(...params).all()
  return c.json(rows.results)
})

app.post('/', async (c) => {
  const db = c.env.DB
  const { property_id, lease_type, lessee, deposit_amt, start_date, end_date, status, floor_info, memo } = await c.req.json()
  if (!property_id || !lease_type || !lessee) return c.json({ error: '필수 항목이 누락되었습니다.' }, 400)
  const result = await db.prepare(`
    INSERT INTO leases (property_id, lease_type, lessee, deposit_amt, start_date, end_date, status, floor_info, memo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(property_id, lease_type, lessee, deposit_amt ?? null, start_date ?? null, end_date ?? null, status ?? '유효', floor_info ?? null, memo ?? null).run()
  return c.json({ id: result.meta.last_row_id }, 201)
})

app.put('/:id', async (c) => {
  const db = c.env.DB
  const id = c.req.param('id')
  const { lease_type, lessee, deposit_amt, start_date, end_date, status, floor_info, memo } = await c.req.json()
  await db.prepare(`UPDATE leases SET lease_type=?,lessee=?,deposit_amt=?,start_date=?,end_date=?,status=?,floor_info=?,memo=? WHERE id=?`)
    .bind(lease_type, lessee, deposit_amt ?? null, start_date ?? null, end_date ?? null, status, floor_info ?? null, memo ?? null, id).run()
  return c.json({ message: '수정되었습니다.' })
})

app.delete('/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM leases WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ message: '삭제되었습니다.' })
})

export default app
