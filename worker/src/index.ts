import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import propertiesRoute from './routes/properties'
import ownershipsRoute from './routes/ownerships'
import mortgagesRoute from './routes/mortgages'
import leasesRoute from './routes/leases'
import attachmentsRoute from './routes/attachments'
import dashboardRoute from './routes/dashboard'
import pdfRoute from './routes/pdf'

export type Env = {
  DB: D1Database
  ALLOWED_ORIGIN: string
  GEMINI_API_KEY: string
}

const app = new Hono<{ Bindings: Env }>()

app.use('*', logger())
app.use('*', async (c, next) => {
  const origin = c.env.ALLOWED_ORIGIN || '*'
  return cors({ origin, allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] })(c, next)
})

app.get('/', (c) => c.json({ status: 'ok', message: '등기부등본 대시보드 API', version: '1.0.0' }))

app.route('/api/dashboard', dashboardRoute)
app.route('/api/properties', propertiesRoute)
app.route('/api/ownerships', ownershipsRoute)
app.route('/api/mortgages', mortgagesRoute)
app.route('/api/leases', leasesRoute)
app.route('/api/attachments', attachmentsRoute)
app.route('/api/pdf', pdfRoute)

app.notFound((c) => c.json({ error: '요청한 엔드포인트를 찾을 수 없습니다.' }, 404))
app.onError((err, c) => {
  console.error(err)
  return c.json({ error: '서버 오류가 발생했습니다.', detail: err.message }, 500)
})

export default app
