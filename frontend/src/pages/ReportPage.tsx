import { useEffect, useState } from 'react'
import { getProperties, getProperty } from '../api/client'
import { FileText, AlertTriangle, Building2, Banknote, Home, Shield, ChevronDown, Printer, RefreshCw, User } from 'lucide-react'

const fmt = (n: number) => n >= 100000000 ? `${(n/100000000).toFixed(1)}억원` : n >= 10000 ? `${(n/10000).toFixed(0)}만원` : `${n}원`
const fmtDate = (s: string | null) => s ? s.slice(0,10) : '-'

type RiskLevel = 'high' | 'mid' | 'low' | 'safe'

function analyzeRisks(data: any) {
  const { ownerships, mortgages, leases, attachments } = data
  const risks: { level: RiskLevel; title: string; desc: string }[] = []

  const activeAttach = attachments.filter((a: any) => a.status === '유효')
  const activeMort = mortgages.filter((m: any) => m.status === '설정')
  const totalMort = activeMort.reduce((s: number, m: any) => s + (m.max_claim_amt ?? 0), 0)
  const today = new Date().toISOString().slice(0,10)
  const expiredLeases = leases.filter((l: any) => l.end_date && l.end_date < today && l.status === '유효')

  if (activeAttach.filter((a: any) => a.attach_type === '경매개시결정').length > 0)
    risks.push({ level: 'high', title: '경매개시결정 등기', desc: '경매절차가 개시된 물건입니다. 즉각적인 법적 검토가 필요합니다.' })

  if (activeAttach.filter((a: any) => ['가압류','압류'].includes(a.attach_type)).length > 0) {
    const cnt = activeAttach.filter((a: any) => ['가압류','압류'].includes(a.attach_type)).length
    risks.push({ level: 'high', title: `가압류/압류 ${cnt}건`, desc: '소유권 이전 및 담보 설정이 제한될 수 있습니다. 해소 전 거래 주의가 필요합니다.' })
  }

  if (activeMort.length >= 3)
    risks.push({ level: 'high', title: `근저당 ${activeMort.length}건 중복 설정`, desc: `총 ${fmt(totalMort)} 근저당이 설정되어 있습니다. 경매 시 배당 순위 및 잔여액을 반드시 확인하세요.` })
  else if (activeMort.length > 0)
    risks.push({ level: 'mid', title: `근저당 ${activeMort.length}건 설정`, desc: `${activeMort.map((m:any)=>m.creditor).join(', ')} 앞 총 ${fmt(totalMort)} 설정 중입니다.` })

  if (expiredLeases.length > 0)
    risks.push({ level: 'mid', title: `만료 임차권 ${expiredLeases.length}건 미말소`, desc: '임대차 기간이 종료되었으나 말소등기가 되지 않은 임차권이 있습니다.' })

  if (ownerships.length > 1)
    risks.push({ level: 'low', title: `공동소유 (${ownerships.length}명)`, desc: '처분·담보 설정 시 공유자 전원의 동의가 필요합니다.' })

  if (mortgages.filter((m:any) => m.status === '말소').length > 3)
    risks.push({ level: 'low', title: '과거 근저당 다수 말소 이력', desc: '다수의 근저당이 설정·말소된 이력이 있습니다. 자금 조달 이력 확인을 권장합니다.' })

  if (risks.length === 0)
    risks.push({ level: 'safe', title: '특이사항 없음', desc: '현재 등기부상 특이한 위험 요소가 발견되지 않았습니다.' })

  return risks
}

const RISK_STYLE: Record<RiskLevel, { bg: string; text: string; border: string; badge: string }> = {
  high: { bg: 'bg-red-50', text: 'text-red-800', border: 'border-red-200', badge: 'bg-red-100 text-red-700' },
  mid:  { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200', badge: 'bg-amber-100 text-amber-700' },
  low:  { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200', badge: 'bg-blue-100 text-blue-700' },
  safe: { bg: 'bg-green-50', text: 'text-green-800', border: 'border-green-200', badge: 'bg-green-100 text-green-700' },
}
const RISK_LABEL: Record<RiskLevel, string> = { high: '⚠ 고위험', mid: '△ 주의', low: 'ℹ 참고', safe: '✓ 양호' }

function PropertyReport({ propertyId }: { propertyId: number }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showCancelled, setShowCancelled] = useState(false)

  useEffect(() => {
    setLoading(true)
    getProperty(propertyId).then(d => { setData(d); setLoading(false) })
  }, [propertyId])

  if (loading) return <div className="flex justify-center py-16"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"/></div>
  if (!data) return null

  const { property, ownerships, mortgages, leases, attachments } = data
  const activeMort = mortgages.filter((m: any) => m.status === '설정')
  const cancelledMort = mortgages.filter((m: any) => m.status !== '설정')
  const activeLeases = leases.filter((l: any) => l.status !== '말소')
  const activeAttach = attachments.filter((a: any) => a.status === '유효')
  const totalMort = activeMort.reduce((s: number, m: any) => s + (m.max_claim_amt ?? 0), 0)
  const risks = analyzeRisks(data)
  const overallRisk = risks.some(r => r.level === 'high') ? 'high' : risks.some(r => r.level === 'mid') ? 'mid' : risks.some(r => r.level === 'low') ? 'low' : 'safe'

  return (
    <div className="space-y-4">
      {/* ── 물건 헤더 ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-xs px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 font-semibold">{property.prop_type}</span>
              {property.group_name && <span className="text-xs px-2.5 py-1 rounded-full bg-violet-100 text-violet-700 font-semibold">{property.group_name}</span>}
              {property.purpose && <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">{property.purpose}</span>}
            </div>
            <h2 className="text-gray-900 font-bold text-xl leading-tight">{property.address}</h2>
            {property.detail_addr && <p className="text-gray-500 text-sm mt-1">{property.detail_addr}</p>}
            {property.area_m2 && <p className="text-gray-400 text-sm mt-1">연면적 {property.area_m2}㎡</p>}
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs text-gray-400 mb-1">종합 위험도</p>
            <span className={`text-sm font-bold px-3 py-1.5 rounded-full ${RISK_STYLE[overallRisk].badge}`}>{RISK_LABEL[overallRisk]}</span>
          </div>
        </div>

        {/* 요약 지표 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-gray-100">
          <div className="bg-violet-50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-violet-600 font-mono">{ownerships.length}</p>
            <p className="text-xs text-violet-500 mt-0.5 font-medium">소유자</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-blue-600 font-mono">{activeMort.length}</p>
            <p className="text-xs text-blue-500 mt-0.5 font-medium">설정 근저당</p>
            {activeMort.length > 0 && <p className="text-xs font-mono text-blue-400 mt-0.5">{fmt(totalMort)}</p>}
          </div>
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-green-600 font-mono">{activeLeases.length}</p>
            <p className="text-xs text-green-500 mt-0.5 font-medium">임차권/전세권</p>
          </div>
          <div className={`rounded-xl p-3 text-center ${activeAttach.length > 0 ? 'bg-red-50' : 'bg-gray-50'}`}>
            <p className={`text-2xl font-bold font-mono ${activeAttach.length > 0 ? 'text-red-600' : 'text-gray-400'}`}>{activeAttach.length}</p>
            <p className={`text-xs mt-0.5 font-medium ${activeAttach.length > 0 ? 'text-red-500' : 'text-gray-400'}`}>가압류/압류</p>
          </div>
        </div>
      </div>

      {/* ── AI 리스크 요약 ── */}
      {property.memo && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <Shield size={16} className="text-blue-500" />
            <h3 className="font-bold text-gray-800">AI 분석 요약</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-600 font-medium">Gemini</span>
          </div>
          <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">{property.memo}</p>
        </div>
      )}

      {/* ── 리스크 항목 ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 bg-red-50">
          <AlertTriangle size={16} className="text-red-500" />
          <h3 className="font-bold text-gray-800 text-sm">리스크 분석 및 주의사항</h3>
        </div>
        <div className="p-5 space-y-3">
          {risks.map((r, i) => (
            <div key={i} className={`flex gap-3 p-3.5 rounded-xl border ${RISK_STYLE[r.level].bg} ${RISK_STYLE[r.level].border}`}>
              <span className={`text-xs font-bold px-2 py-1 rounded-lg shrink-0 h-fit ${RISK_STYLE[r.level].badge}`}>{RISK_LABEL[r.level]}</span>
              <div>
                <p className={`font-bold text-sm ${RISK_STYLE[r.level].text}`}>{r.title}</p>
                <p className="text-gray-600 text-xs mt-0.5 leading-relaxed">{r.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── 소유권 ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 bg-violet-50">
          <User size={16} className="text-violet-500" />
          <h3 className="font-bold text-gray-800 text-sm">소유권 현황 (갑구)</h3>
        </div>
        <div className="p-5">
          {ownerships.length === 0 ? <p className="text-gray-400 text-sm text-center py-4">내역 없음</p> : (
            <div className="space-y-3">
              {ownerships.map((o: any, i: number) => (
                <div key={i} className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl">
                  <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center shrink-0">
                    <Building2 size={18} className="text-violet-500" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-900">{o.owner_name}</p>
                    <p className="text-gray-500 text-xs">{o.owner_type} · 지분 {o.share_ratio}</p>
                  </div>
                  <div className="text-right text-xs text-gray-400">
                    <p>{o.reg_cause ?? '-'}</p>
                    <p className="font-mono">{fmtDate(o.reg_date)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── 근저당 ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 bg-blue-50">
          <Banknote size={16} className="text-blue-500" />
          <h3 className="font-bold text-gray-800 text-sm">근저당/담보 현황 (을구)</h3>
          {activeMort.length > 0 && <span className="ml-auto text-xs font-mono font-bold text-blue-600">합계 {fmt(totalMort)}</span>}
        </div>
        <div className="p-5 space-y-4">
          {mortgages.length === 0 && <p className="text-gray-400 text-sm text-center py-4">내역 없음</p>}

          {activeMort.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-blue-600 mb-2">● 현재 설정 중</p>
              {activeMort.map((m: any, i: number) => (
                <div key={i} className="border border-blue-100 rounded-xl p-4 bg-blue-50/30">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-mono font-bold">{m.priority}순위</span>
                        <span className="font-bold text-gray-900">{m.creditor}</span>
                      </div>
                      <p className="text-gray-500 text-xs">채무자: {m.debtor}</p>
                      {m.reg_date && <p className="text-gray-400 text-xs font-mono">등기일: {fmtDate(m.reg_date)}</p>}
                    </div>
                    <div className="text-right">
                      <p className="text-blue-600 font-bold font-mono text-lg">{fmt(m.max_claim_amt)}</p>
                      <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded font-semibold">설정</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {cancelledMort.length > 0 && (
            <div>
              <button onClick={() => setShowCancelled(!showCancelled)}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors">
                <ChevronDown size={12} className={`transition-transform ${showCancelled ? 'rotate-180' : ''}`} />
                말소된 근저당 {cancelledMort.length}건 {showCancelled ? '숨기기' : '보기'}
              </button>
              {showCancelled && (
                <div className="mt-2 space-y-1.5">
                  {cancelledMort.map((m: any, i: number) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 opacity-60">
                      <div>
                        <p className="text-gray-500 text-sm line-through">{m.creditor}</p>
                        {m.cancel_date && <p className="text-gray-400 text-xs font-mono">말소일: {fmtDate(m.cancel_date)}</p>}
                      </div>
                      <div className="text-right">
                        <p className="text-gray-400 font-mono text-sm line-through">{fmt(m.max_claim_amt)}</p>
                        <span className="text-xs bg-gray-200 text-gray-500 px-2 py-0.5 rounded">말소</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── 임차권 ── */}
      {leases.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 bg-green-50">
            <Home size={16} className="text-green-500" />
            <h3 className="font-bold text-gray-800 text-sm">임차권/전세권 현황</h3>
          </div>
          <div className="p-5 space-y-2">
            {leases.map((l: any, i: number) => (
              <div key={i} className={`border rounded-xl p-4 ${l.status==='말소' ? 'opacity-50 bg-gray-50 border-gray-100' : 'border-green-100 bg-green-50/30'}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded font-semibold">{l.lease_type}</span>
                      <span className="font-bold text-gray-900">{l.lessee}</span>
                    </div>
                    <p className="text-gray-400 text-xs font-mono">{fmtDate(l.start_date)} ~ {fmtDate(l.end_date)}</p>
                  </div>
                  <div className="text-right">
                    {l.deposit_amt && <p className="text-green-600 font-bold font-mono">{fmt(l.deposit_amt)}</p>}
                    <span className={`text-xs px-2 py-0.5 rounded font-semibold ${l.status==='유효'?'bg-green-100 text-green-700':l.status==='만료'?'bg-amber-100 text-amber-700':'bg-gray-100 text-gray-500'}`}>{l.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 가압류 ── */}
      {attachments.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100 bg-red-50">
            <AlertTriangle size={16} className="text-red-500" />
            <h3 className="font-bold text-gray-800 text-sm">가압류/압류 현황</h3>
          </div>
          <div className="p-5 space-y-2">
            {attachments.map((a: any, i: number) => (
              <div key={i} className={`border rounded-xl p-4 ${a.status==='유효' ? 'border-red-200 bg-red-50/40' : 'opacity-50 bg-gray-50 border-gray-100'}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded font-bold ${a.status==='유효'?'bg-red-100 text-red-700':'bg-gray-100 text-gray-500'}`}>{a.attach_type}</span>
                      <span className="font-bold text-gray-900">{a.creditor}</span>
                    </div>
                    {a.case_number && <p className="text-gray-400 text-xs font-mono">{a.court} · {a.case_number}</p>}
                    {a.reg_date && <p className="text-gray-400 text-xs font-mono">등기일: {fmtDate(a.reg_date)}</p>}
                  </div>
                  <div className="text-right">
                    {a.claim_amt && <p className="text-red-600 font-bold font-mono">{fmt(a.claim_amt)}</p>}
                    <span className={`text-xs px-2 py-0.5 rounded font-semibold ${a.status==='유효'?'bg-red-100 text-red-700':'bg-gray-100 text-gray-500'}`}>{a.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 하단 안내 ── */}
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 text-xs text-gray-400 text-center">
        본 보고서는 참고용입니다. 실제 거래 전 반드시 원본 등기부등본을 확인하세요.
      </div>
    </div>
  )
}

export default function ReportPage() {
  const [properties, setProperties] = useState<any[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    getProperties().then(ps => { setProperties(ps); if (ps.length > 0 && !selectedId) setSelectedId(ps[0].id); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-gray-900 font-bold text-xl">등기 현황 보고서</h2>
          <p className="text-gray-400 text-sm">물건별 등기 현황과 리스크를 통합 분석합니다</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-500 hover:bg-gray-50">
            <RefreshCw size={13} />새로고침
          </button>
          <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-500 hover:bg-gray-50">
            <Printer size={13} />인쇄
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"/></div>
      ) : properties.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-16 text-center">
          <FileText size={40} className="text-gray-200 mx-auto mb-3"/>
          <p className="text-gray-500 font-medium">등록된 물건이 없어요</p>
          <p className="text-gray-400 text-sm mt-1">대시보드에서 PDF를 업로드해주세요</p>
        </div>
      ) : (
        <>
          <div className="flex gap-2 flex-wrap">
            {properties.map(p => (
              <button key={p.id} onClick={() => setSelectedId(p.id)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
                  selectedId === p.id ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:text-blue-600'
                }`}>
                {p.group_name ? `[${p.group_name}] ` : ''}{p.prop_type}
                <span className="text-xs opacity-70 ml-1">· {p.address.replace('경기도 ','').slice(0,12)}...</span>
              </button>
            ))}
          </div>
          {selectedId && <PropertyReport key={selectedId} propertyId={selectedId} />}
        </>
      )}
    </div>
  )
}
