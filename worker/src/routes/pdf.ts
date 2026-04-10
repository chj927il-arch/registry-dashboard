import { Hono } from 'hono'
import type { Env } from '../index'

const app = new Hono<{ Bindings: Env & { GEMINI_API_KEY: string } }>()

app.post('/parse', async (c) => {
  const db = c.env.DB
  const apiKey = c.env.GEMINI_API_KEY
  if (!apiKey) return c.json({ error: 'GEMINI_API_KEY가 설정되지 않았습니다.' }, 500)

  const formData = await c.req.formData()
  const file = formData.get('file') as File | null
  const group_name = formData.get('group_name') as string | null

  if (!file) return c.json({ error: 'PDF 파일이 없습니다.' }, 400)
  if (!file.name.toLowerCase().endsWith('.pdf')) return c.json({ error: 'PDF 파일만 업로드 가능합니다.' }, 400)

  const arrayBuffer = await file.arrayBuffer()
  const bytes = new Uint8Array(arrayBuffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i])
  const base64 = btoa(binary)

  const prompt = `당신은 한국 부동산 등기부등본 전문 분석가입니다. 첨부된 PDF를 분석하여 아래 JSON 형식으로만 응답하세요. JSON 외 다른 텍스트는 절대 출력하지 마세요.

{
  "property": {
    "address": "소재지번 전체 주소 (예: 경기도 안성시 삼죽면 진촌리 578)",
    "detail_addr": "상세주소 또는 건물명 (없으면 null)",
    "prop_type": "토지|건물|아파트|빌라|단독주택|상가|오피스텔|기타 중 정확히 하나",
    "area_m2": 대표면적숫자 (없으면 null),
    "purpose": "주거용|상업용|공업용|교육용|기타 (없으면 null)"
  },
  "ownerships": [
    {
      "owner_name": "현재 소유자 이름 (최신 소유권이전 기준)",
      "owner_type": "개인|법인",
      "share_ratio": "지분비율 (예: 1/1, 1/2)",
      "reg_date": "YYYY-MM-DD (없으면 null)",
      "reg_cause": "등기원인 (매매/상속/증여/경매 등)"
    }
  ],
  "mortgages": [
    {
      "creditor": "채권자 이름 (은행명 등)",
      "max_claim_amt": 채권최고액 숫자(원단위, 말소된 것 제외),
      "debtor": "채무자 이름",
      "reg_date": "YYYY-MM-DD (없으면 null)",
      "cancel_date": "말소일 YYYY-MM-DD (없으면 null)",
      "status": "설정|말소|이전 (말소등기가 있으면 반드시 말소로 표시)",
      "priority": 순위번호
    }
  ],
  "leases": [
    {
      "lease_type": "전세권|임차권|지상권",
      "lessee": "임차인/전세권자 이름",
      "deposit_amt": 보증금숫자(원단위, 없으면 null),
      "start_date": "YYYY-MM-DD (없으면 null)",
      "end_date": "YYYY-MM-DD (없으면 null)",
      "status": "유효|만료|말소"
    }
  ],
  "attachments": [
    {
      "attach_type": "가압류|압류|가처분|예고등기|경매개시결정",
      "creditor": "채권자 이름",
      "claim_amt": 청구금액숫자(원단위, 없으면 null),
      "court": "법원명 (없으면 null)",
      "case_number": "사건번호 (없으면 null)",
      "reg_date": "YYYY-MM-DD (없으면 null)",
      "cancel_date": "취소일 (없으면 null)",
      "status": "유효|취소|말소"
    }
  ],
  "risk_summary": "이 등기부등본의 핵심 리스크와 주의사항을 2~4줄로 요약. 예: 신한은행 외 2개 금융기관에 총 72억원 근저당 설정. 말소된 근저당 다수. 현재 설정 중인 근저당 2건(72억원) 주의 필요."
}

중요 지침:
- 말소사항(빨간줄 그어진 항목)은 반드시 status를 말소로 표시하세요
- 현재 유효한 등기만 설정으로 표시하세요  
- 소유자는 가장 최근 소유권이전 기준으로만 작성하세요
- risk_summary는 반드시 한국어로 작성하세요`

  let parsed: any
  try {
    const aiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ inline_data: { mime_type: 'application/pdf', data: base64 } }, { text: prompt }] }],
          generationConfig: { temperature: 0, maxOutputTokens: 8192 },
        }),
      }
    )
    if (!aiRes.ok) {
      const err = await aiRes.json() as any
      const msg = err?.error?.message ?? JSON.stringify(err)
      throw new Error(msg)
    }
    const aiData: any = await aiRes.json()
    const text = aiData.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const clean = text.replace(/```json\s*/g, '').replace(/```/g, '').trim()
    parsed = JSON.parse(clean)
  } catch (e: any) {
    return c.json({ error: `AI 파싱 실패: ${e.message}` }, 500)
  }

  const { property, ownerships = [], mortgages = [], leases = [], attachments = [], risk_summary = '' } = parsed
  if (!property?.address) return c.json({ error: '주소를 파싱하지 못했습니다.' }, 422)

  const propResult = await db.prepare(`
    INSERT INTO properties (address, detail_addr, prop_type, area_m2, purpose, group_name, memo)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(
    property.address,
    property.detail_addr ?? null,
    property.prop_type ?? '기타',
    property.area_m2 ?? null,
    property.purpose ?? null,
    group_name ?? null,
    risk_summary ?? null,
  ).run()

  const propertyId = propResult.meta.last_row_id

  for (const o of ownerships) {
    await db.prepare(`INSERT INTO ownerships (property_id, owner_name, owner_type, share_ratio, reg_date, reg_cause) VALUES (?, ?, ?, ?, ?, ?)`)
      .bind(propertyId, o.owner_name, o.owner_type ?? '개인', o.share_ratio ?? '1/1', o.reg_date ?? null, o.reg_cause ?? null).run()
  }
  for (const m of mortgages) {
    await db.prepare(`INSERT INTO mortgages (property_id, creditor, max_claim_amt, debtor, reg_date, cancel_date, status, priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(propertyId, m.creditor, m.max_claim_amt ?? 0, m.debtor ?? '미상', m.reg_date ?? null, m.cancel_date ?? null, m.status ?? '설정', m.priority ?? 1).run()
  }
  for (const l of leases) {
    await db.prepare(`INSERT INTO leases (property_id, lease_type, lessee, deposit_amt, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(propertyId, l.lease_type ?? '임차권', l.lessee, l.deposit_amt ?? null, l.start_date ?? null, l.end_date ?? null, l.status ?? '유효').run()
  }
  for (const a of attachments) {
    await db.prepare(`INSERT INTO attachments (property_id, attach_type, creditor, claim_amt, court, case_number, reg_date, cancel_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(propertyId, a.attach_type ?? '가압류', a.creditor, a.claim_amt ?? null, a.court ?? null, a.case_number ?? null, a.reg_date ?? null, a.cancel_date ?? null, a.status ?? '유효').run()
  }

  return c.json({
    message: '저장 완료',
    property_id: propertyId,
    summary: {
      address: property.address,
      group_name: group_name ?? '미분류',
      ownerships: ownerships.length,
      mortgages: mortgages.length,
      leases: leases.length,
      attachments: attachments.length,
      risk_summary,
    },
  }, 201)
})

export default app
