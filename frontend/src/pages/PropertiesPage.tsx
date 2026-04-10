import { useEffect, useState } from 'react'
import { Plus, Search, Trash2, X } from 'lucide-react'
import { getProperties, createProperty, deleteProperty } from '../api/client'

const PROP_TYPES = ['아파트', '빌라', '단독주택', '상가', '토지', '오피스텔', '기타']

function Modal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ address: '', detail_addr: '', prop_type: '아파트', area_m2: '', purpose: '', memo: '', group_name: '' })
  const [saving, setSaving] = useState(false)
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  const submit = async () => {
    if (!form.address) return alert('주소를 입력해주세요.')
    setSaving(true)
    try { await createProperty({ ...form, area_m2: form.area_m2 ? parseFloat(form.area_m2) : null }); onSaved(); onClose() }
    finally { setSaving(false) }
  }
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-card-hover w-full max-w-lg">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="text-text-primary font-bold">부동산 등록</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-3">
          {[['주소 *', 'address', '서울특별시 강남구...', 'text'], ['상세주소', 'detail_addr', '101동 1501호', 'text'], ['용도', 'purpose', '주거용, 상업용...', 'text'], ['물건 구분명', 'group_name', '예: 남안성비상에듀', 'text']].map(([label, key, placeholder]) => (
            <div key={key}>
              <label className="text-text-secondary text-xs font-semibold mb-1 block">{label}</label>
              <input className="w-full border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
                value={(form as any)[key]} onChange={e => set(key, e.target.value)} placeholder={placeholder} />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-text-secondary text-xs font-semibold mb-1 block">물건 종류 *</label>
              <select className="w-full border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand"
                value={form.prop_type} onChange={e => set('prop_type', e.target.value)}>
                {PROP_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-text-secondary text-xs font-semibold mb-1 block">면적(㎡)</label>
              <input type="number" className="w-full border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand"
                value={form.area_m2} onChange={e => set('area_m2', e.target.value)} placeholder="84.5" />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-border">
          <button onClick={onClose} className="px-4 py-2 text-sm text-text-secondary hover:text-text-primary">취소</button>
          <button onClick={submit} disabled={saving} className="px-4 py-2 text-sm bg-brand hover:bg-brand-dark text-white font-semibold rounded-lg disabled:opacity-50 shadow-sm">
            {saving ? '저장 중...' : '저장'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function PropertiesPage() {
  const [items, setItems] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const params: Record<string, string> = {}
    if (search) params.search = search
    if (typeFilter) params.type = typeFilter
    const data = await getProperties(params).finally(() => setLoading(false))
    setItems(data)
  }

  useEffect(() => { load() }, [search, typeFilter])

  const del = async (id: number) => { if (!confirm('삭제하시겠습니까?')) return; await deleteProperty(id); load() }

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input className="w-full bg-white border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand shadow-sm"
            placeholder="주소 검색..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="bg-white border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-brand shadow-sm"
          value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">전체 유형</option>
          {PROP_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-brand hover:bg-brand-dark text-white font-semibold text-sm rounded-lg shadow-sm">
          <Plus size={14} />등록
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-2">
              {['주소', '구분', '유형', '면적', '등록일', ''].map(h => (
                <th key={h} className="text-left text-text-secondary font-semibold px-4 py-3 text-xs">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="text-center text-text-muted py-12">불러오는 중...</td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={6} className="text-center text-text-muted py-12">데이터가 없습니다.</td></tr>}
            {items.map(item => (
              <tr key={item.id} className="border-b border-border last:border-0 hover:bg-surface-2 transition-colors">
                <td className="px-4 py-3">
                  <p className="text-text-primary font-medium">{item.address}</p>
                  {item.detail_addr && <p className="text-text-muted text-xs">{item.detail_addr}</p>}
                </td>
                <td className="px-4 py-3">
                  {item.group_name && <span className="text-xs px-2 py-0.5 rounded-full bg-violet-light text-violet font-medium">{item.group_name}</span>}
                </td>
                <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-surface-3 text-text-secondary font-medium">{item.prop_type}</span></td>
                <td className="px-4 py-3 text-text-secondary font-mono text-xs">{item.area_m2 ? `${item.area_m2}㎡` : '-'}</td>
                <td className="px-4 py-3 text-text-muted text-xs font-mono">{item.created_at?.slice(0, 10)}</td>
                <td className="px-4 py-3">
                  <button onClick={() => del(item.id)} className="text-text-muted hover:text-rose transition-colors p-1"><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showModal && <Modal onClose={() => setShowModal(false)} onSaved={load} />}
    </div>
  )
}
