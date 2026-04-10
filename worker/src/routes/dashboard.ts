import { Hono } from 'hono'
import type { Env } from '../index'

const app = new Hono<{ Bindings: Env }>()

app.get('/summary', async (c) => {
  const db = c.env.DB
  const { group_name } = c.req.query()

  const groupFilter = group_name ? `AND p.group_name = '${group_name.replace(/'/g, "''")}'` : ''
  const propGroupFilter = group_name ? `AND group_name = '${group_name.replace(/'/g, "''")}'` : ''

  const [propCount, mortgageStats, leaseStats, attachStats, groups, riskProps] = await Promise.all([
    db.prepare(`SELECT prop_type, COUNT(*) as cnt FROM properties WHERE 1=1 ${propGroupFilter} GROUP BY prop_type`).all(),
    db.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN m.status='설정' THEN 1 ELSE 0 END) as active, SUM(CASE WHEN m.status='설정' THEN m.max_claim_amt ELSE 0 END) as total_amt FROM mortgages m JOIN properties p ON p.id=m.property_id WHERE 1=1 ${groupFilter}`).first(),
    db.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN l.status='유효' THEN 1 ELSE 0 END) as active, SUM(CASE WHEN l.status='유효' THEN l.deposit_amt ELSE 0 END) as total_deposit FROM leases l JOIN properties p ON p.id=l.property_id WHERE 1=1 ${groupFilter}`).first(),
    db.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN a.status='유효' THEN 1 ELSE 0 END) as active, SUM(CASE WHEN a.status='유효' THEN a.claim_amt ELSE 0 END) as total_claim FROM attachments a JOIN properties p ON p.id=a.property_id WHERE 1=1 ${groupFilter}`).first(),
    db.prepare(`SELECT group_name, COUNT(*) as cnt FROM properties WHERE group_name IS NOT NULL GROUP BY group_name ORDER BY group_name`).all(),
    db.prepare(`SELECT COUNT(DISTINCT a.property_id) as cnt FROM attachments a JOIN properties p ON p.id=a.property_id WHERE a.status='유효' ${groupFilter}`).first(),
  ])

  const totalProps = (propCount.results as any[]).reduce((s, r) => s + r.cnt, 0)
  return c.json({
    properties: { total: totalProps, byType: propCount.results },
    mortgages: mortgageStats,
    leases: leaseStats,
    attachments: attachStats,
    groups: groups.results,
    risk: { propertiesWithAttachment: (riskProps as any)?.cnt ?? 0 },
  })
})

app.get('/timeline', async (c) => {
  const db = c.env.DB
  const { group_name } = c.req.query()
  const groupFilter = group_name ? `AND p.group_name = '${group_name.replace(/'/g, "''")}'` : ''

  const rows = await db.prepare(`
    SELECT 'mortgage' as kind, m.id, p.address, p.group_name, m.creditor as party, m.reg_date as date, m.status, m.max_claim_amt as amount
    FROM mortgages m JOIN properties p ON p.id = m.property_id WHERE 1=1 ${groupFilter}
    UNION ALL
    SELECT 'lease' as kind, l.id, p.address, p.group_name, l.lessee as party, l.start_date as date, l.status, l.deposit_amt as amount
    FROM leases l JOIN properties p ON p.id = l.property_id WHERE 1=1 ${groupFilter}
    UNION ALL
    SELECT 'attachment' as kind, a.id, p.address, p.group_name, a.creditor as party, a.reg_date as date, a.status, a.claim_amt as amount
    FROM attachments a JOIN properties p ON p.id = a.property_id WHERE 1=1 ${groupFilter}
    ORDER BY date DESC LIMIT 20
  `).all()
  return c.json(rows.results)
})

export default app
