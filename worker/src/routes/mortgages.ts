import { Hono } from 'hono'
import type { Env } from '../index'

const app = new Hono<{ Bindings: Env }>()

app.get('/', async (c) => {
  const { property_id, status } = c.req.query()
  const db = c.env.DB
  let query = 'SELECT m.*, p.address FROM mortgages m JOIN properties p ON p.id=m.property_id WHERE 1=1'
  const params: string[] = []
  if (property_id) { query += ' AND m.property_id=?'; params.push(property_id) }
  if (status)      { query += ' AND m.status=?'; params.push(status) }
  query += ' ORDER BY m.priority, m.reg_date'
  const rows = await db.prepare(query).bind(...params).all()
  return c.json(rows.results)
})

app.post('/', async (c) => {
  const db = c.env.DB
  const { property_id, creditor, max_claim_amt, debtor, reg_date, cancel_date, status, priority, memo } = await c.req.json()
  if (!property_id || !creditor || !max_claim_amt || !debtor) return c.json({ error: '필수 항목이 누락되었습니다.' }, 400)
  const result = await db.prepare(`
    INSERT INTO mortgages (property_id, creditor, max_claim_amt, debtor, reg_date, cancel_date, status, priority, memo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(property_id, creditor, max_claim_amt, debtor, reg_date ?? null, cancel_date ?? null, status ?? '설정', priority ?? 1, memo ?? null).run()
  return c.json({ id: result.meta.last_row_id }, 201)
})

app.put('/:id', async (c) => {
  const db = c.env.DB
  const id = c.req.param('id')
  const { creditor, max_claim_amt, debtor, reg_date, cancel_date, status, priority, memo } = await c.req.json()
  await db.prepare(`UPDATE mortgages SET creditor=?,max_claim_amt=?,debtor=?,reg_date=?,cancel_date=?,status=?,priority=?,memo=? WHERE id=?`)
    .bind(creditor, max_claim_amt, debtor, reg_date ?? null, cancel_date ?? null, status, priority ?? 1, memo ?? null, id).run()
  return c.json({ message: '수정되었습니다.' })
})

app.delete('/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM mortgages WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ message: '삭제되었습니다.' })
})

export default app
