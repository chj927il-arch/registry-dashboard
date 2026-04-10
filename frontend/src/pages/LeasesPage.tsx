import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { getLeases, getProperties, createLease, deleteLease } from '../api/client'

const fmt = (n: number) => n >= 100000000 ? `${(n/100000000).toFixed(1)}억` : n >= 10000 ? `${(n/10000).toFixed(0)}만` : String(n)
const STATUS: Record<string, string> = { '유효': 'bg-sky-light text-sky-dark', '만료': 'bg-amber-light text-amber-dark', '말소': 'bg-surface-3 text-text-muted' }
const LEASE_TYPES = ['전세권', '임차권', '지상권']

function Modal({ onClose, onSaved, properties }: any) {
  const [form, setForm] = useState({ property_id: properties[0]?.id ?? '', lease_type: '전세권', lessee: '', deposit_amt: '', start_date: '', end_date: '', status: '유효', floor_info: '', memo: '' })
  const [saving, setSaving] = useState(false)
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  const submit = async () => {
    if (!form.property_id || !form.lessee) return alert('필수 항목을 입력해주세요.')
    setSaving(true)
    try { await createLease({ ...form, deposit_amt: form.deposit_amt ? parseInt(form.deposit_amt) : null }); onSaved(); onClose() }
    finally { setSaving(false) }
  }
  const inputCls = "w-full border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-card-hover w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-white">
          <h2 className="text-text-primary font-bold">임차권/전세권 등록</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-3">
          <div><label className="text-text-secondary text-xs font-semibold mb-1 block">부동산 *</label>
            <select className={inputCls} value={form.property_id} onChange={e => set('property_id', e.target.value)}>
              {properties.map((p: any) => <option key={p.id} value={p.id}>{p.address}{p.group_name ? ` [${p.group_name}]` : ''}</option>)}
            </select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">유형 *</label>
              <select className={inputCls} value={form.lease_type} onChange={e => set('lease_type', e.target.value)}>{LEASE_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">임차인 *</label><input className={inputCls} value={form.lessee} onChange={e => set('lessee', e.target.value)} placeholder="홍길동" /></div>
          </div>
          <div><label className="text-text-secondary text-xs font-semibold mb-1 block">보증금 (원)</label><input type="number" className={inputCls} value={form.deposit_amt} onChange={e => set('deposit_amt', e.target.value)} placeholder="300000000" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">시작일</label><input type="date" className={inputCls} value={form.start_date} onChange={e => set('start_date', e.target.value)} /></div>
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">종료일</label><input type="date" className={inputCls} value={form.end_date} onChange={e => set('end_date', e.target.value)} /></div>
          </div>
          <div><label className="text-text-secondary text-xs font-semibold mb-1 block">상태</label>
            <select className={inputCls} value={form.status} onChange={e => set('status', e.target.value)}>{['유효','만료','말소'].map(s => <option key={s}>{s}</option>)}</select></div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-border">
          <button onClick={onClose} className="px-4 py-2 text-sm text-text-secondary hover:text-text-primary">취소</button>
          <button onClick={submit} disabled={saving} className="px-4 py-2 text-sm bg-brand hover:bg-brand-dark text-white font-semibold rounded-lg disabled:opacity-50 shadow-sm">{saving ? '저장 중...' : '저장'}</button>
        </div>
      </div>
    </div>
  )
}

export default function LeasesPage() {
  const [items, setItems] = useState<any[]>([])
  const [properties, setProperties] = useState<any[]>([])
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const params: Record<string, string> = {}
    if (statusFilter) params.status = statusFilter
    if (typeFilter) params.lease_type = typeFilter
    const [data, props] = await Promise.all([getLeases(params), getProperties()])
    setItems(data); setProperties(props); setLoading(false)
  }
  useEffect(() => { load() }, [statusFilter, typeFilter])
  const del = async (id: number) => { if (!confirm('삭제하시겠습니까?')) return; await deleteLease(id); load() }
  const totalDeposit = items.filter(i => i.status === '유효').reduce((s, i) => s + (i.deposit_amt ?? 0), 0)

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="bg-white rounded-xl shadow-card border border-border px-5 py-4 flex flex-wrap gap-6">
        <div><p className="text-text-muted text-xs font-medium mb-0.5">전체</p><p className="text-text-primary font-bold text-xl font-mono">{items.length}건</p></div>
        <div><p className="text-text-muted text-xs font-medium mb-0.5">유효</p><p className="text-sky font-bold text-xl font-mono">{items.filter(i=>i.status==='유효').length}건</p></div>
        <div><p className="text-text-muted text-xs font-medium mb-0.5">유효 보증금 합계</p><p className="text-jade font-bold text-xl font-mono">{fmt(totalDeposit)}원</p></div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <select className="bg-white border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand shadow-sm" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">전체 유형</option>{LEASE_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
        <select className="bg-white border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand shadow-sm" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">전체 상태</option>{['유효','만료','말소'].map(s => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-brand hover:bg-brand-dark text-white font-semibold text-sm rounded-lg ml-auto shadow-sm"><Plus size={14} />등록</button>
      </div>
      <div className="bg-white rounded-xl shadow-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border bg-surface-2">
            {['부동산','구분','유형','임차인','보증금','기간','상태',''].map(h => <th key={h} className="text-left text-text-secondary font-semibold px-4 py-3 text-xs">{h}</th>)}
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={8} className="text-center text-text-muted py-12">불러오는 중...</td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={8} className="text-center text-text-muted py-12">데이터가 없습니다.</td></tr>}
            {items.map(item => (
              <tr key={item.id} className="border-b border-border last:border-0 hover:bg-surface-2 transition-colors">
                <td className="px-4 py-3 text-text-primary font-medium max-w-xs truncate">{item.address}</td>
                <td className="px-4 py-3">{item.group_name && <span className="text-xs px-2 py-0.5 rounded-full bg-violet-light text-violet font-medium">{item.group_name}</span>}</td>
                <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-surface-3 text-text-secondary font-medium">{item.lease_type}</span></td>
                <td className="px-4 py-3 text-text-primary">{item.lessee}</td>
                <td className="px-4 py-3 text-right font-mono text-jade font-semibold">{item.deposit_amt ? `${fmt(item.deposit_amt)}원` : '-'}</td>
                <td className="px-4 py-3 text-text-muted text-xs font-mono hidden lg:table-cell">{item.start_date ?? '-'} ~ {item.end_date ?? '-'}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS[item.status] ?? 'bg-surface-3 text-text-muted'}`}>{item.status}</span></td>
                <td className="px-4 py-3"><button onClick={() => del(item.id)} className="text-text-muted hover:text-rose transition-colors p-1"><X size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showModal && <Modal onClose={() => setShowModal(false)} onSaved={load} properties={properties} />}
    </div>
  )
}
