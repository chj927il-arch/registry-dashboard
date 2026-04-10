import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { LayoutDashboard, Building2, Banknote, Home, AlertTriangle, Menu, X, FileText } from 'lucide-react'
import { useState } from 'react'
import DashboardPage from './pages/DashboardPage'
import PropertiesPage from './pages/PropertiesPage'
import MortgagesPage from './pages/MortgagesPage'
import LeasesPage from './pages/LeasesPage'
import AttachmentsPage from './pages/AttachmentsPage'
import ReportPage from './pages/ReportPage'

const NAV = [
  { to: '/', label: '대시보드', icon: LayoutDashboard },
  { to: '/report', label: '등기 보고서', icon: FileText },
  { to: '/properties', label: '부동산 현황', icon: Building2 },
  { to: '/mortgages', label: '근저당/담보', icon: Banknote },
  { to: '/leases', label: '임차권/전세권', icon: Home },
  { to: '/attachments', label: '가압류/압류', icon: AlertTriangle },
]

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {open && <div className="fixed inset-0 bg-black/30 z-20 lg:hidden" onClick={onClose} />}
      <aside className={`fixed top-0 left-0 h-full w-56 z-30 flex flex-col bg-white border-r border-gray-200 shadow-sm transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:flex`}>
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-200">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">등</div>
          <div>
            <p className="text-gray-900 font-bold text-sm leading-tight">등기부등본</p>
            <p className="text-gray-400 text-xs">현황 대시보드</p>
          </div>
          <button className="ml-auto lg:hidden text-gray-400" onClick={onClose}><X size={16}/></button>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-0.5">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to==='/'} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${isActive ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'}`}>
              <Icon size={16}/>{label}
            </NavLink>
          ))}
        </nav>
        <div className="px-5 py-3 border-t border-gray-200"><p className="text-gray-400 text-xs">v2.0 · Cloudflare D1</p></div>
      </aside>
    </>
  )
}

function Layout() {
  const [sideOpen, setSideOpen] = useState(false)
  return (
    <div className="flex h-screen bg-gray-50 font-sans overflow-hidden">
      <Sidebar open={sideOpen} onClose={() => setSideOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 flex items-center gap-4 px-6 border-b border-gray-200 bg-white sticky top-0 z-10">
          <button className="lg:hidden text-gray-400" onClick={() => setSideOpen(true)}><Menu size={20}/></button>
          <span className="text-gray-800 font-semibold text-base">등기부등본 현황 관리</span>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/report" element={<ReportPage />} />
            <Route path="/properties" element={<PropertiesPage />} />
            <Route path="/mortgages" element={<MortgagesPage />} />
            <Route path="/leases" element={<LeasesPage />} />
            <Route path="/attachments" element={<AttachmentsPage />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return <BrowserRouter><Layout /></BrowserRouter>
}
