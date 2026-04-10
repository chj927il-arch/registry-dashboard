import { useState, useRef } from 'react'
import { X, Upload, FileText, CheckCircle, AlertCircle, Loader, Trash2, Clock } from 'lucide-react'
import { parsePdf } from '../api/client'

type FileStatus = 'waiting' | 'processing' | 'done' | 'error'
type FileResult = { file: File; status: FileStatus; summary?: any; error?: string }

export default function PdfUploadModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [files, setFiles] = useState<FileResult[]>([])
  const [groupName, setGroupName] = useState('')
  const [running, setRunning] = useState(false)
  const [allDone, setAllDone] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const addFiles = (fl: FileList | null) => {
    if (!fl) return
    setFiles(prev => [...prev, ...Array.from(fl).filter(f => f.name.toLowerCase().endsWith('.pdf')).map(f => ({ file: f, status: 'waiting' as const }))])
  }
  const onDrop = (e: React.DragEvent) => { e.preventDefault(); addFiles(e.dataTransfer.files) }

  const upload = async () => {
    if (!files.length || !groupName.trim()) return
    setRunning(true)

    // Gemini 무료플랜: 분당 10회 제한 → 파일 사이에 7초 대기
    for (let i = 0; i < files.length; i++) {
      if (i > 0) {
        // 이전 파일 처리 후 잠시 대기
        await new Promise(r => setTimeout(r, 7000))
      }
      setFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'processing' } : f))
      try {
        const fd = new FormData()
        fd.append('file', files[i].file)
        fd.append('group_name', groupName.trim())
        const res = await parsePdf(fd)
        setFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'done', summary: res.summary } : f))
      } catch (e: any) {
        setFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'error', error: e.message } : f))
      }
    }

    setRunning(false); setAllDone(true); onSaved()
  }

  const doneCount = files.filter(f => f.status === 'done' || f.status === 'error').length

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-200 sticky top-0 bg-white">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-blue-500" />
            <h2 className="text-gray-900 font-bold">등기부등본 PDF 자동 입력</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="text-gray-600 text-xs font-semibold mb-1.5 block">물건 구분명 (필수) *</label>
            <input className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              value={groupName} onChange={e => setGroupName(e.target.value)}
              placeholder="예: 남안성비상에듀, 양지비상에듀" disabled={running} />
          </div>

          <div onDrop={onDrop} onDragOver={e => e.preventDefault()}
            onClick={() => !running && inputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-all ${running ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-blue-400 hover:bg-blue-50'} ${files.length ? 'border-blue-300 bg-blue-50/30' : 'border-gray-200'}`}>
            <input ref={inputRef} type="file" accept=".pdf" multiple className="hidden" onChange={e => addFiles(e.target.files)} disabled={running} />
            <Upload size={28} className="text-gray-300 mx-auto mb-2" />
            <p className="text-gray-600 text-sm font-medium">PDF 파일을 선택하거나 끌어다 놓으세요</p>
            <p className="text-gray-400 text-xs mt-1">건물등기·토지등기 모두 가능 · 여러 파일 동시 선택 가능</p>
          </div>

          {files.length > 0 && (
            <div className="space-y-2">
              {files.map((f, i) => (
                <div key={i} className={`flex items-center gap-3 p-3 rounded-lg border ${
                  f.status==='done' ? 'border-green-200 bg-green-50' :
                  f.status==='error' ? 'border-red-200 bg-red-50' :
                  f.status==='processing' ? 'border-blue-200 bg-blue-50' :
                  'border-gray-200 bg-gray-50'
                }`}>
                  {f.status==='processing' ? <Loader size={16} className="text-blue-500 animate-spin shrink-0" /> :
                   f.status==='done' ? <CheckCircle size={16} className="text-green-500 shrink-0" /> :
                   f.status==='error' ? <AlertCircle size={16} className="text-red-500 shrink-0" /> :
                   running && i > doneCount ? <Clock size={16} className="text-gray-400 shrink-0" /> :
                   <FileText size={16} className="text-gray-400 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-gray-900 text-sm font-medium truncate">{f.file.name}</p>
                    {f.status==='done' && f.summary && (
                      <div className="mt-0.5">
                        <p className="text-green-600 text-xs">{f.summary.address}</p>
                        <p className="text-gray-400 text-xs">소유권 {f.summary.ownerships}건 · 근저당 {f.summary.mortgages}건 · 임차권 {f.summary.leases}건 · 가압류 {f.summary.attachments}건</p>
                      </div>
                    )}
                    {f.status==='error' && <p className="text-red-500 text-xs mt-0.5 truncate">{f.error}</p>}
                    {f.status==='processing' && <p className="text-blue-500 text-xs mt-0.5">Gemini AI 분석 중... (10~20초 소요)</p>}
                    {running && f.status==='waiting' && i > doneCount && <p className="text-gray-400 text-xs mt-0.5">이전 파일 처리 후 자동 시작</p>}
                  </div>
                  {!running && f.status==='waiting' && (
                    <button onClick={() => setFiles(p => p.filter((_,idx)=>idx!==i))} className="text-gray-300 hover:text-red-400 shrink-0"><Trash2 size={14}/></button>
                  )}
                </div>
              ))}
            </div>
          )}

          {running && files.length > 1 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
              💡 Gemini 무료 플랜은 분당 요청 제한이 있어 파일 사이에 잠시 대기해요. 여러 파일이면 조금 기다려주세요.
            </div>
          )}

          {allDone && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
              <CheckCircle size={28} className="text-green-500 mx-auto mb-2" />
              <p className="text-green-800 font-bold">저장 완료!</p>
              <p className="text-green-600 text-sm mt-1">왼쪽 메뉴 "등기 보고서"에서 확인해보세요</p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 p-5 border-t border-gray-200">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700">
            {allDone ? '닫기' : '취소'}
          </button>
          {!allDone && (
            <button onClick={upload} disabled={!files.length || !groupName.trim() || running}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg disabled:opacity-40 shadow-sm">
              {running ? <Loader size={14} className="animate-spin" /> : <Upload size={14} />}
              {running ? `분석 중 (${doneCount}/${files.length})` : `AI 분석 시작 (${files.length}개)`}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
