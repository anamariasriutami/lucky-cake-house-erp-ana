// ============================================================================
// Layout.tsx: sidebar kiri + header atas + area halaman
//   Seluruh tampilan otomatis diperkecil (zoom) sampai muat satu layar,
//   jadi halaman tidak perlu di-scroll.
// ============================================================================
import React, { useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { CARAMEL, Icon } from './ui'
import { resetPrototype } from '../lib/prototypeDb'
import { DATA_MODE } from '../lib/api'

/** Menu sidebar. `to` = alamat halaman daftar. */
const MENU: { section: string; items: { label: string; to: string; icon: string; end?: boolean }[] }[] = [
  {
    section: 'Manufacturing',
    items: [
      { label: 'Products', to: '/products', icon: 'products' },
      { label: 'Materials', to: '/materials', icon: 'materials' },
      { label: 'Bills of Materials', to: '/boms', icon: 'bom' },
      { label: 'Manufacturing Orders', to: '/manufacturing-orders', icon: 'manufacturing' },
    ],
  },
  {
    section: 'Purchase',
    items: [
      { label: 'Vendors', to: '/vendors', icon: 'suppliers' },
      { label: 'Requests for Quotation', to: '/rfq', icon: 'purchases' },
      { label: 'Purchase Orders', to: '/purchase-orders', icon: 'inventory' },
      { label: 'Vendor Bills', to: '/bills', icon: 'reports' },
    ],
  },
  {
    section: 'Sales',
    items: [
      { label: 'Customers', to: '/customers', icon: 'user' },
      { label: 'Quotations', to: '/quotations', icon: 'purchases' },
      { label: 'Sales Orders', to: '/sales-orders', icon: 'sales' },
      // Customer Invoices pindah ke menu Invoicing (Tugas 12), sama seperti Odoo.
      // Deliveries tetap bisa dibuka dari tombol Delivery di form Sales Order.
    ],
  },
  {
    // Tugas 12: rekap Vendor Bill dan Customer Invoice
    section: 'Invoicing',
    items: [
      // end: aktif hanya di /invoicing persis, bukan di /invoicing/customer-invoices
      { label: 'Overview', to: '/invoicing', icon: 'inventory', end: true },
      { label: 'Customer Invoices', to: '/invoicing/customer-invoices', icon: 'reports' },
      { label: 'Vendor Bills', to: '/invoicing/vendor-bills', icon: 'reports' },
    ],
  },
]

/** Judul header sesuai alamat halaman. */
const TITLES: [string, string][] = [
  ['/products', 'Product Management'],
  ['/materials', 'Raw Material Management'],
  ['/boms', 'Bill of Materials'],
  ['/manufacturing-orders', 'Manufacturing Orders'],
  ['/vendors', 'Vendor Management'],
  ['/rfq', 'Purchase'],
  ['/purchase-orders', 'Purchase'],
  ['/bills', 'Purchase'],
  ['/customers', 'Sales'],
  ['/invoices', 'Sales'],
  ['/quotations', 'Sales'],
  ['/sales-orders', 'Sales'],
  ['/deliveries', 'Inventory'],
  ['/invoicing', 'Invoicing'],
]

function Sidebar() {
  return (
    <aside className="w-64 flex-shrink-0 flex flex-col" style={{ backgroundColor: '#2C1A10' }}>
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: CARAMEL }}>
            <span className="text-white text-sm font-bold">🎂</span>
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight">Lucky Cake House</p>
            <p className="text-white/40 text-xs">ERP System</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 py-4 px-3 overflow-y-auto">
        {MENU.map((group, g) => (
          <div key={group.section}>
            <p className={`text-white/30 text-[10px] font-semibold uppercase tracking-widest px-2 mb-2 ${g > 0 ? 'mt-4' : ''}`}>{group.section}</p>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all mb-0.5 ${
                    isActive ? 'text-white bg-[#C8892A]/20 border border-[#C8892A]/30' : 'text-white/60 hover:text-white hover:bg-white/5 border border-transparent'
                  }`
                }
              >
                <Icon name={item.icon} size={16} />
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#C8892A]/30 flex items-center justify-center">
            <Icon name="user" size={14} className="text-[#C8892A]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-semibold truncate">Admin User</p>
            <p className="text-white/40 text-[10px] truncate">Administrator</p>
          </div>
          {DATA_MODE === 'prototype' ? (
          <button
            onClick={() => window.confirm('Kembalikan semua data prototype ke data awal?') && resetPrototype()}
            className="text-[10px] text-white/40 hover:text-white border border-white/15 rounded px-2 py-1"
            title="Kembalikan data prototype ke data awal"
          >
            Reset Data
          </button>
          ) : (
            <span className="text-[10px] text-emerald-300 border border-emerald-300/30 rounded px-2 py-1" title="Data dari backend Laravel">
              API
            </span>
          )}
        </div>
      </div>
    </aside>
  )
}

function Header({ title }: { title: string }) {
  return (
    <header className="h-14 flex-shrink-0 bg-white border-b border-[#E5D5C0] flex items-center justify-between px-6">
      <h1 className="text-base font-bold text-[#2C1A10]">{title}</h1>
      <div className="flex items-center gap-4">
        <span className="text-xs text-gray-400">PT Lucky Cake House</span>
        <div className="w-8 h-8 rounded-full bg-[#C8892A] flex items-center justify-center">
          <Icon name="user" size={14} className="text-white" />
        </div>
      </div>
    </header>
  )
}

// ── Ukuran tampilan ─────────────────────────────────────────────────────────
//  Desain dibuat untuk layar laptop 1440 x 900 (sama seperti di dalam bingkai laptop).
//  1. base = lebar jendela / 1440. Jadi di layar mana pun, lebar tampilan selalu
//     "terasa" 1440 px: ukuran tulisan, tombol, dan jarak sama persis dengan di bingkai.
//     (Di dalam bingkai laptop lebarnya memang 1440, jadi base = 1.)
//  2. Kalau isi halaman lebih tinggi dari layar, diperkecil lagi sedikit supaya muat
//     satu layar (minimal MIN_ZOOM).
//  3. Kalau isi berubah (baris ditambah) atau jendela diubah ukurannya, dihitung ulang.
const DESIGN_W = 1440
const HEADER_H = 56
const MIN_ZOOM = 0.55 // batas terkecil supaya tulisan masih terbaca

function useFitToScreen(ref: React.RefObject<HTMLDivElement | null>) {
  const [zoom, setZoom] = useState(() => window.innerWidth / DESIGN_W)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      const base = window.innerWidth / DESIGN_W
      const screenH = window.innerHeight / base // tinggi layar dalam ukuran desain
      const fitZ = Math.max(MIN_ZOOM, Math.min(1, screenH / (HEADER_H + el.offsetHeight)))
      const z = Math.floor(base * fitZ * 1000) / 1000
      // kalau perlu lebih kecil langsung diperkecil; kalau lebih besar, abaikan perubahan sangat kecil
      setZoom((old) => (z < old || z - old >= 0.01 ? z : old))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    window.addEventListener('resize', fit)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', fit)
    }
  }, [ref])
  return zoom
}

export default function Layout() {
  const { pathname } = useLocation()
  const contentRef = useRef<HTMLDivElement>(null)
  const zoom = useFitToScreen(contentRef)
  const title = TITLES.find(([p]) => pathname.startsWith(p))?.[1] ?? 'ERP'

  return (
    <div
      className="flex overflow-hidden"
      style={{ backgroundColor: '#FDF8F0', zoom, width: `${100 / zoom}vw`, height: `${100 / zoom}vh` }}
    >
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 h-full">
        <Header title={title} />
        <main className="flex-1 overflow-y-auto min-h-0">
          <div ref={contentRef}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
