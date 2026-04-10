import { useEffect, useState } from 'react'
import { Plus, X, AlertTriangle } from 'lucide-react'
import { getAttachments, getProperties, createAttachment, deleteAttachment } from '../api/client'

const fmt = (n: number) => n >= 100000000 ? `${(n/100000000).toFixed(1)}억` : n >= 10000 ? `${(n/10000).toFixed(0)}만` : String(n)
const STATUS: Record<string, string> = { '유효': 'bg-rose-light text-rose-dark', '취소': 'bg-surface-3 text-text-muted', '말소': 'bg-surface-3 text-text-muted' }
const TYPE_COLORS: Record<string, string> = { '가압류': 'bg-rose-light text-rose-dark', '압류': 'bg-rose-light text-rose-dark', '가처분': 'bg-amber-light text-amber-dark', '예고등기': 'bg-amber-light text-amber-dark', '경매개시결정': 'bg-rose-light text-rose-dark' }
const ATTACH_TYPES = ['가압류', '압류', '가처분', '예고등기', '경매개시결정']

function Modal({ onClose, onSaved, properties }: any) {
  const [form, setForm] = useState({ property_id: properties[0]?.id ?? '', attach_type: '가압류', creditor: '', claim_amt: '', court: '', case_number: '', reg_date: '', cancel_date: '', status: '유효', memo: '' })
  const [saving, setSaving] = useState(false)
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  const submit = async () => {
    if (!form.property_id || !form.creditor) return alert('필수 항목을 입력해주세요.')
    setSaving(true)
    try { await createAttachment({ ...form, claim_amt: form.claim_amt ? parseInt(form.claim_amt) : null }); onSaved(); onClose() }
    finally { setSaving(false) }
  }
  const inputCls = "w-full border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-card-hover w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-white">
          <h2 className="text-text-primary font-bold">가압류/압류 등록</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-3">
          <div><label className="text-text-secondary text-xs font-semibold mb-1 block">부동산 *</label>
            <select className={inputCls} value={form.property_id} onChange={e => set('property_id', e.target.value)}>
              {properties.map((p: any) => <option key={p.id} value={p.id}>{p.address}{p.group_name ? ` [${p.group_name}]` : ''}</option>)}
            </select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">유형 *</label>
              <select className={inputCls} value={form.attach_type} onChange={e => set('attach_type', e.target.value)}>{ATTACH_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">채권자 *</label><input className={inputCls} value={form.creditor} onChange={e => set('creditor', e.target.value)} placeholder="중소기업은행" /></div>
          </div>
          <div><label className="text-text-secondary text-xs font-semibold mb-1 block">청구금액 (원)</label><input type="number" className={inputCls} value={form.claim_amt} onChange={e => set('claim_amt', e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">법원</label><input className={inputCls} value={form.court} onChange={e => set('court', e.target.value)} placeholder="서울중앙지방법원" /></div>
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">사건번호</label><input className={inputCls} value={form.case_number} onChange={e => set('case_number', e.target.value)} placeholder="2024카합1234" /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">등기일</label><input type="date" className={inputCls} value={form.reg_date} onChange={e => set('reg_date', e.target.value)} /></div>
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">취소일</label><input type="date" className={inputCls} value={form.cancel_date} onChange={e => set('cancel_date', e.target.value)} /></div>
            <div><label className="text-text-secondary text-xs font-semibold mb-1 block">상태</label>
              <select className={inputCls} value={form.status} onChange={e => set('status', e.target.value)}>{['유효','취소','말소'].map(s => <option key={s}>{s}</option>)}</select></div>
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-border">
          <button onClick={onClose} className="px-4 py-2 text-sm text-text-secondary hover:text-text-primary">취소</button>
          <button onClick={submit} disabled={saving} className="px-4 py-2 text-sm bg-brand hover:bg-brand-dark text-white font-semibold rounded-lg disabled:opacity-50 shadow-sm">{saving ? '저장 중...' : '저장'}</button>
        </div>
      </div>
    </div>
  )
}

export default function AttachmentsPage() {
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
    if (typeFilter) params.attach_type = typeFilter
    const [data, props] = await Promise.all([getAttachments(params), getProperties()])
    setItems(data); setProperties(props); setLoading(false)
  }
  useEffect(() => { load() }, [statusFilter, typeFilter])
  const del = async (id: number) => { if (!confirm('삭제하시겠습니까?')) return; await deleteAttachment(id); load() }
  const activeItems = items.filter(i => i.status === '유효')
  const totalClaim = activeItems.reduce((s, i) => s + (i.claim_amt ?? 0), 0)

  return (
    <div className="space-y-4 max-w-5xl">
      {activeItems.length > 0 && (
        <div className="bg-rose-light border border-rose/30 rounded-xl px-5 py-3 flex items-center gap-3">
          <AlertTriangle size={16} className="text-rose shrink-0" />
          <p className="text-rose-dark text-sm font-medium">유효한 가압류/압류 <span className="font-bold">{activeItems.length}건</span> · 청구금액 합계 <span className="font-bold font-mono">{fmt(totalClaim)}원</span></p>
        </div>
      )}
      <div className="bg-white rounded-xl shadow-card border border-border px-5 py-4 flex flex-wrap gap-6">
        <div><p className="text-text-muted text-xs font-medium mb-0.5">전체</p><p className="text-text-primary font-bold text-xl font-mono">{items.length}건</p></div>
        <div><p className="text-text-muted text-xs font-medium mb-0.5">유효</p><p className="text-rose font-bold text-xl font-mono">{activeItems.length}건</p></div>
        <div><p className="text-text-muted text-xs font-medium mb-0.5">유효 청구금액</p><p className="text-amber font-bold text-xl font-mono">{fmt(totalClaim)}원</p></div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <select className="bg-white border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand shadow-sm" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">전체 유형</option>{ATTACH_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
        <select className="bg-white border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand shadow-sm" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">전체 상태</option>{['유효','취소','말소'].map(s => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-brand hover:bg-brand-dark text-white font-semibold text-sm rounded-lg ml-auto shadow-sm"><Plus size={14} />등록</button>
      </div>
      <div className="bg-white rounded-xl shadow-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border bg-surface-2">
            {['부동산','구분','유형','채권자','청구금액','사건번호','등기일','상태',''].map(h => <th key={h} className="text-left text-text-secondary font-semibold px-4 py-3 text-xs">{h}</th>)}
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={9} className="text-center text-text-muted py-12">불러오는 중...</td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={9} className="text-center text-text-muted py-12">데이터가 없습니다.</td></tr>}
            {items.map(item => (
              <tr key={item.id} className="border-b border-border last:border-0 hover:bg-surface-2 transition-colors">
                <td className="px-4 py-3 text-text-primary font-medium max-w-xs truncate">{item.address}</td>
                <td className="px-4 py-3">{item.group_name && <span className="text-xs px-2 py-0.5 rounded-full bg-violet-light text-violet font-medium">{item.group_name}</span>}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${TYPE_COLORS[item.attach_type] ?? 'bg-surface-3 text-text-muted'}`}>{item.attach_type}</span></td>
                <td className="px-4 py-3 text-text-primary">{item.creditor}</td>
                <td className="px-4 py-3 text-right font-mono text-rose font-semibold hidden md:table-cell">{item.claim_amt ? `${fmt(item.claim_amt)}원` : '-'}</td>
                <td className="px-4 py-3 text-text-muted text-xs font-mono hidden lg:table-cell">{item.case_number ?? '-'}</td>
                <td className="px-4 py-3 text-text-muted text-xs font-mono hidden lg:table-cell">{item.reg_date ?? '-'}</td>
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
