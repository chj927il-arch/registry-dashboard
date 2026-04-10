import { Hono } from 'hono'
import type { Env } from '../index'

const app = new Hono<{ Bindings: Env }>()

app.get('/', async (c) => {
  const { property_id, status, attach_type } = c.req.query()
  const db = c.env.DB
  let query = 'SELECT a.*, p.address FROM attachments a JOIN properties p ON p.id=a.property_id WHERE 1=1'
  const params: string[] = []
  if (property_id)  { query += ' AND a.property_id=?'; params.push(property_id) }
  if (status)       { query += ' AND a.status=?'; params.push(status) }
  if (attach_type)  { query += ' AND a.attach_type=?'; params.push(attach_type) }
  query += ' ORDER BY a.reg_date DESC'
  const rows = await db.prepare(query).bind(...params).all()
  return c.json(rows.results)
})

app.post('/', async (c) => {
  const db = c.env.DB
  const { property_id, attach_type, creditor, claim_amt, court, case_number, reg_date, cancel_date, status, memo } = await c.req.json()
  if (!property_id || !attach_type || !creditor) return c.json({ error: '필수 항목이 누락되었습니다.' }, 400)
  const result = await db.prepare(`
    INSERT INTO attachments (property_id, attach_type, creditor, claim_amt, court, case_number, reg_date, cancel_date, status, memo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(property_id, attach_type, creditor, claim_amt ?? null, court ?? null, case_number ?? null, reg_date ?? null, cancel_date ?? null, status ?? '유효', memo ?? null).run()
  return c.json({ id: result.meta.last_row_id }, 201)
})

app.put('/:id', async (c) => {
  const db = c.env.DB
  const id = c.req.param('id')
  const { attach_type, creditor, claim_amt, court, case_number, reg_date, cancel_date, status, memo } = await c.req.json()
  await db.prepare(`UPDATE attachments SET attach_type=?,creditor=?,claim_amt=?,court=?,case_number=?,reg_date=?,cancel_date=?,status=?,memo=? WHERE id=?`)
    .bind(attach_type, creditor, claim_amt ?? null, court ?? null, case_number ?? null, reg_date ?? null, cancel_date ?? null, status, memo ?? null, id).run()
  return c.json({ message: '수정되었습니다.' })
})

app.delete('/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM attachments WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ message: '삭제되었습니다.' })
})

export default app
