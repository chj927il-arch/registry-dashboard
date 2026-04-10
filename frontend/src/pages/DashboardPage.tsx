import { useEffect, useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { Building2, Banknote, Home, AlertTriangle, TrendingUp, FileUp, RefreshCw } from 'lucide-react'
import { getSummary, getTimeline } from '../api/client'
import PdfUploadModal from '../components/PdfUploadModal'

const fmt = (n: number) =>
  n >= 100000000 ? `${(n / 100000000).toFixed(1)}억` : n >= 10000 ? `${(n / 10000).toFixed(0)}만` : String(n ?? 0)

const KIND_LABEL: Record<string, string> = { mortgage: '근저당', lease: '임차권', attachment: '가압류' }
const KIND_COLOR: Record<string, string> = { mortgage: '#10b981', lease: '#0ea5e9', attachment: '#f43f5e' }
const STATUS_COLOR: Record<string, string> = {
  '설정': '#10b981', '유효': '#0ea5e9', '말소': '#94a3b8', '취소': '#94a3b8', '만료': '#f59e0b', '이전': '#7c3aed',
}
const PIE_COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#7c3aed', '#fb923c']

function StatCard({ icon: Icon, label, value, sub, color, bg }: any) {
  return (
    <div className="bg-white rounded-xl shadow-card p-5 flex items-start gap-4 border border-border">
      <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: bg }}>
        <Icon size={20} style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="text-text-secondary text-xs font-medium mb-0.5">{label}</p>
        <p className="text-text-primary text-2xl font-bold font-mono">{value}</p>
        {sub && <p className="text-text-muted text-xs mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<any>(null)
  const [timeline, setTimeline] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showPdf, setShowPdf] = useState(false)
  const [activeGroup, setActiveGroup] = useState<string>('전체')

  const load = async (group?: string) => {
    setLoading(true)
    const params = group && group !== '전체' ? { group_name: group } : {}
    const groupParam = group && group !== '전체' ? `?group_name=${encodeURIComponent(group)}` : ''
    try {
      const [s, t] = await Promise.all([
        fetch(`/api/dashboard/summary${groupParam}`).then(r => r.json()),
        fetch(`/api/dashboard/timeline${groupParam}`).then(r => r.json()),
      ])
      setSummary(s); setTimeline(t)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const groups: string[] = ['전체', ...((summary?.groups ?? []).map((g: any) => g.group_name))]

  const handleGroupChange = (g: string) => {
    setActiveGroup(g)
    load(g === '전체' ? undefined : g)
  }

  const pieData = summary?.properties?.byType?.map((r: any) => ({ name: r.prop_type, value: r.cnt })) ?? []

  return (
    <div className="space-y-5 max-w-6xl">
      {/* 상단 PDF 업로드 + 새로고침 */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-text-primary font-bold text-lg">등기 현황 대시보드</h2>
          <p className="text-text-muted text-sm">PDF를 업로드하면 자동으로 분석하여 저장합니다</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => load(activeGroup === '전체' ? undefined : activeGroup)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg text-text-secondary hover:bg-surface-2 transition-colors">
            <RefreshCw size={14} />새로고침
          </button>
          <button onClick={() => setShowPdf(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg transition-colors shadow-sm">
            <FileUp size={15} />PDF 업로드
          </button>
        </div>
      </div>

      {/* 그룹 탭 */}
      {groups.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {groups.map(g => (
            <button key={g} onClick={() => handleGroupChange(g)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all border ${
                activeGroup === g
                  ? 'bg-brand text-white border-brand shadow-sm'
                  : 'bg-white text-text-secondary border-border hover:border-brand hover:text-brand'
              }`}>
              {g}
            </button>
          ))}
        </div>
      )}

      {/* 통계 카드 */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Building2} label="등록 물건 수" value={`${summary?.properties?.total ?? 0}건`} sub="개 부동산" color="#0ea5e9" bg="#e0f2fe" />
            <StatCard icon={Banknote} label="설정 근저당" value={`${summary?.mortgages?.active ?? 0}건`} sub={`총 ${fmt(summary?.mortgages?.total_amt ?? 0)}원`} color="#10b981" bg="#d1fae5" />
            <StatCard icon={Home} label="유효 임차권" value={`${summary?.leases?.active ?? 0}건`} sub={`보증금 ${fmt(summary?.leases?.total_deposit ?? 0)}원`} color="#f59e0b" bg="#fef3c7" />
            <StatCard icon={AlertTriangle} label="가압류 물건" value={`${summary?.risk?.propertiesWithAttachment ?? 0}건`} sub="요주의 물건" color="#f43f5e" bg="#ffe4e6" />
          </div>

          {/* 차트 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl shadow-card border border-border p-5">
              <p className="text-text-primary font-bold mb-4">물건 유형 분포</p>
              {pieData.length > 0 ? (
                <div className="flex items-center gap-4">
                  <ResponsiveContainer width={150} height={150}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={42} outerRadius={65} dataKey="value" paddingAngle={3}>
                        {pieData.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: any) => [`${v}건`]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2 flex-1">
                    {pieData.map((d: any, i: number) => (
                      <div key={d.name} className="flex items-center gap-2 text-sm">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        <span className="text-text-secondary flex-1">{d.name}</span>
                        <span className="text-text-primary font-mono font-semibold">{d.value}건</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : <p className="text-text-muted text-sm py-8 text-center">데이터 없음</p>}
            </div>

            <div className="bg-white rounded-xl shadow-card border border-border p-5">
              <p className="text-text-primary font-bold mb-4">근저당 현황 요약</p>
              <div className="space-y-4">
                {[
                  { label: '설정 중', value: summary?.mortgages?.active ?? 0, total: summary?.mortgages?.total ?? 1, color: '#10b981', bg: '#d1fae5' },
                  { label: '말소/이전', value: (summary?.mortgages?.total ?? 0) - (summary?.mortgages?.active ?? 0), total: summary?.mortgages?.total ?? 1, color: '#94a3b8', bg: '#f1f5f9' },
                ].map(item => (
                  <div key={item.label}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-text-secondary font-medium">{item.label}</span>
                      <span className="text-text-primary font-mono font-semibold">{item.value}건</span>
                    </div>
                    <div className="h-2 bg-surface-3 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${item.total > 0 ? (item.value / item.total) * 100 : 0}%`, backgroundColor: item.color }} />
                    </div>
                  </div>
                ))}
                <div className="pt-3 border-t border-border flex justify-between">
                  <span className="text-text-secondary text-sm font-medium">설정 총액</span>
                  <span className="text-jade font-mono font-bold text-lg">{fmt(summary?.mortgages?.total_amt ?? 0)}원</span>
                </div>
              </div>
            </div>
          </div>

          {/* 타임라인 */}
          <div className="bg-white rounded-xl shadow-card border border-border p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={16} className="text-brand" />
              <p className="text-text-primary font-bold">최근 등기 변동</p>
            </div>
            <div className="space-y-1 max-h-72 overflow-y-auto">
              {timeline.length === 0 && <p className="text-text-muted text-sm text-center py-8">데이터 없음</p>}
              {timeline.map((row, i) => (
                <div key={i} className="flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-surface-2 transition-colors">
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold shrink-0"
                    style={{ backgroundColor: KIND_COLOR[row.kind] + '18', color: KIND_COLOR[row.kind] }}>
                    {KIND_LABEL[row.kind]}
                  </span>
                  {row.group_name && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-violet-light text-violet font-medium shrink-0">{row.group_name}</span>
                  )}
                  <span className="text-text-primary text-sm flex-1 truncate">{row.address}</span>
                  <span className="text-text-muted text-xs shrink-0">{row.party}</span>
                  <span className="text-xs px-1.5 py-0.5 rounded font-medium shrink-0"
                    style={{ backgroundColor: (STATUS_COLOR[row.status] ?? '#94a3b8') + '18', color: STATUS_COLOR[row.status] ?? '#94a3b8' }}>
                    {row.status}
                  </span>
                  {row.amount && <span className="text-text-secondary text-xs font-mono shrink-0">{fmt(row.amount)}원</span>}
                  <span className="text-text-muted text-xs shrink-0">{row.date?.slice(0, 10)}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {showPdf && <PdfUploadModal onClose={() => setShowPdf(false)} onSaved={() => load(activeGroup === '전체' ? undefined : activeGroup)} />}
    </div>
  )
}
