import { Hono } from 'hono'
import type { Env } from '../index'

const app = new Hono<{ Bindings: Env }>()

app.get('/', async (c) => {
  const db = c.env.DB
  const { search, type, group_name } = c.req.query()
  let query = 'SELECT * FROM properties WHERE 1=1'
  const params: string[] = []
  if (search)     { query += ' AND (address LIKE ? OR detail_addr LIKE ?)'; params.push(`%${search}%`, `%${search}%`) }
  if (type)       { query += ' AND prop_type = ?'; params.push(type) }
  if (group_name) { query += ' AND group_name = ?'; params.push(group_name) }
  query += ' ORDER BY group_name, created_at DESC'
  const rows = await db.prepare(query).bind(...params).all()
  return c.json(rows.results)
})

// GET /api/properties/groups - 그룹 목록
app.get('/groups', async (c) => {
  const db = c.env.DB
  const rows = await db.prepare(`
    SELECT group_name, COUNT(*) as cnt FROM properties
    WHERE group_name IS NOT NULL
    GROUP BY group_name ORDER BY group_name
  `).all()
  return c.json(rows.results)
})

app.get('/:id', async (c) => {
  const db = c.env.DB
  const id = c.req.param('id')
  const [property, ownerships, mortgages, leases, attachments] = await Promise.all([
    db.prepare('SELECT * FROM properties WHERE id = ?').bind(id).first(),
    db.prepare('SELECT * FROM ownerships WHERE property_id = ? ORDER BY created_at').bind(id).all(),
    db.prepare('SELECT * FROM mortgages WHERE property_id = ? ORDER BY priority, reg_date').bind(id).all(),
    db.prepare('SELECT * FROM leases WHERE property_id = ? ORDER BY start_date').bind(id).all(),
    db.prepare('SELECT * FROM attachments WHERE property_id = ? ORDER BY reg_date').bind(id).all(),
  ])
  if (!property) return c.json({ error: '물건을 찾을 수 없습니다.' }, 404)
  return c.json({ property, ownerships: ownerships.results, mortgages: mortgages.results, leases: leases.results, attachments: attachments.results })
})

app.post('/', async (c) => {
  const db = c.env.DB
  const { address, detail_addr, prop_type, area_m2, purpose, memo, group_name } = await c.req.json()
  if (!address || !prop_type) return c.json({ error: '주소와 물건 종류는 필수입니다.' }, 400)
  const result = await db.prepare(`
    INSERT INTO properties (address, detail_addr, prop_type, area_m2, purpose, memo, group_name)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(address, detail_addr ?? null, prop_type, area_m2 ?? null, purpose ?? null, memo ?? null, group_name ?? null).run()
  return c.json({ id: result.meta.last_row_id, message: '등록되었습니다.' }, 201)
})

app.put('/:id', async (c) => {
  const db = c.env.DB
  const id = c.req.param('id')
  const { address, detail_addr, prop_type, area_m2, purpose, memo, group_name } = await c.req.json()
  await db.prepare(`
    UPDATE properties SET address=?, detail_addr=?, prop_type=?, area_m2=?, purpose=?, memo=?, group_name=?, updated_at=datetime('now','localtime')
    WHERE id=?
  `).bind(address, detail_addr ?? null, prop_type, area_m2 ?? null, purpose ?? null, memo ?? null, group_name ?? null, id).run()
  return c.json({ message: '수정되었습니다.' })
})

app.delete('/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM properties WHERE id = ?').bind(c.req.param('id')).run()
  return c.json({ message: '삭제되었습니다.' })
})

export default app
