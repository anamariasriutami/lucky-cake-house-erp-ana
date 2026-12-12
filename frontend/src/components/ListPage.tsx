// ============================================================================
// ListPage.tsx: halaman daftar data (seperti list view di Odoo)
//   - tombol New → halaman form kosong
//   - kotak Search → cari berdasarkan teks di baris
//   - filter (opsional) → contoh "Waiting Bills"
//   - klik baris → buka form data itu (lihat / edit / hapus)
// ============================================================================
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Breadcrumb, CARAMEL, CLS, Icon, Loading } from './ui'

export type Column<T> = {
  label: string
  render: (row: T) => React.ReactNode
  align?: 'left' | 'right' | 'center'
}

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' }

export type Filter<T> = { label: string; test: (row: T) => boolean }

export function ListPage<T extends { id: number }>({
  title,
  crumbs,
  newTo,
  newLabel = 'New',
  rows,
  loading,
  error,
  columns,
  searchText,
  rowTo,
  filters = [],
  empty = 'Belum ada data.',
  footer,
  note,
}: {
  title: string
  crumbs: string[]
  newTo?: string // alamat form kosong, contoh "/products/new"
  newLabel?: string
  rows: T[] | null
  loading: boolean
  error: string
  columns: Column<T>[]
  searchText: (row: T) => string // teks yang dicari oleh kotak Search
  rowTo: (row: T) => string // alamat form saat baris diklik
  filters?: Filter<T>[]
  empty?: string
  // Baris TOTAL di bawah tabel (opsional). Kuncinya = label kolom, contoh { Total: 'Rp3.552.000' }.
  // Dihitung dari baris yang sedang tampil, jadi ikut berubah saat filter atau search dipakai.
  footer?: (shown: T[]) => Record<string, React.ReactNode>
  // Kalimat di bawah tabel (opsional). Kalau tidak diisi, pakai kalimat bawaan.
  note?: (shown: T[]) => string
}) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState(-1) // -1 = Semua

  const shown = (rows ?? [])
    .filter((r) => filter < 0 || filters[filter].test(r))
    .filter((r) => searchText(r).toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <div className="p-5">
      <Breadcrumb items={crumbs} />
      <div className="flex items-center justify-between mb-4 gap-4">
        <div className="flex items-center gap-3">
          {newTo && (
            <Link to={newTo} id="list-new" className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
              {newLabel}
            </Link>
          )}
          <h2 className="text-xl font-bold text-[#2C1A10]">{title}</h2>
        </div>
        <div className="relative w-80">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <Icon name="search" size={14} />
          </span>
          <input
            id="list-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#E5D5C0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#C8892A]/30 focus:border-[#C8892A]"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5D5C0] p-4 shadow-sm">
        {filters.length > 0 && (
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-semibold text-gray-400 mr-1 flex items-center gap-1">
              <Icon name="filter" size={13} /> Filter:
            </span>
            {[{ label: 'Semua' }, ...filters].map((f, i) => (
              <button
                key={f.label}
                id={`filter-${i - 1}`}
                onClick={() => setFilter(i - 1)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  filter === i - 1 ? 'bg-[#2C1A10] text-white border-[#2C1A10]' : 'bg-white text-gray-500 border-[#E5D5C0] hover:bg-[#F3E9DA]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {loading && !rows ? (
          <Loading />
        ) : error ? (
          <p className="p-4 text-sm text-red-600">Tidak bisa mengambil data: {error}.</p>
        ) : (
          <div className="border border-[#E5D5C0] rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#F3E9DA]" style={{ backgroundColor: '#FDF8F0' }}>
                  {columns.map((c) => (
                    <th key={c.label} className={`px-3 py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wide ${ALIGN[c.align ?? 'left']}`}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.length === 0 && (
                  <tr>
                    <td colSpan={columns.length} className="px-3 py-4 text-xs text-gray-400">
                      {search || filter >= 0 ? 'Tidak ada data yang cocok.' : empty}
                    </td>
                  </tr>
                )}
                {shown.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => navigate(rowTo(row))}
                    className="list-row border-b border-[#F3E9DA] last:border-0 cursor-pointer hover:bg-[#FDF8F0]"
                  >
                    {columns.map((c) => (
                      <td key={c.label} className={`px-3 py-2.5 ${ALIGN[c.align ?? 'left']} text-[#374151]`}>
                        {c.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {footer && shown.length > 0 && (
                <tfoot>
                  <tr className="border-t border-[#E5D5C0] font-bold text-[#2C1A10]" style={{ backgroundColor: '#FDF8F0' }}>
                    {columns.map((c, i) => (
                      <td key={c.label} className={`px-3 py-2.5 ${ALIGN[c.align ?? 'left']}`}>
                        {i === 0 ? 'TOTAL' : footer(shown)[c.label] ?? ''}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-gray-400">
          {note ? note(shown) : `${shown.length} data. Klik baris untuk melihat, mengubah, atau menghapus.`}
        </p>
      </div>
    </div>
  )
}
