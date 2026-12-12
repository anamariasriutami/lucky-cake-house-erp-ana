// ============================================================================
// Invoicing (Tugas 12): rekap Customer Invoice dan Vendor Bill
// Alamat:
//   /invoicing                     Overview: kartu ringkasan + Rekap per Bulan
//   /invoicing/customer-invoices   daftar Customer Invoice (filter Paid / Not Paid, baris TOTAL)
//   /invoicing/vendor-bills        daftar Vendor Bill (filter Paid / Not Paid, baris TOTAL)
//
// Halaman ini hanya MEMBACA data. Tidak ada endpoint baru di backend:
// datanya diambil dari GET /api/invoices dan GET /api/bills, lalu dihitung di sini.
//
// Yang dihitung hanya dokumen berstatus Posted (sama seperti Odoo).
// Draft belum menjadi tagihan, jadi tidak masuk rekap.
// ============================================================================
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { dateText, rupiah, toNum } from '../lib/format'
import { useLoad } from '../lib/hooks'
import type { BillRow, InvoiceRow } from '../lib/types'
import { ListPage } from '../components/ListPage'
import { Badge, Breadcrumb, Loading } from '../components/ui'

// ── Bentuk data yang sama untuk invoice dan bill ───────────────────────────
// Invoice dan bill punya kolom yang mirip tapi namanya beda (invoice_date vs bill_date,
// customer vs vendor). Supaya rumus rekap cukup ditulis sekali, keduanya diubah
// ke bentuk Doc ini dulu.
type Doc = {
  id: number
  number: string
  partner: string // nama customer atau vendor
  date: string // tanggal invoice / tanggal bill (YYYY-MM-DD)
  due: string // jatuh tempo
  source: string // S00004 atau P00001
  total: number
  amountDue: number
  paid: boolean
}

/**
 * Jatuh tempo = tanggal dokumen + lama Payment Terms.
 *   "Immediate Payment" → hari yang sama
 *   "15 Days" → +15 hari
 */
function dueDate(date: string, terms?: string | null): string {
  const days = Number((terms ?? '').match(/(\d+)\s*Days?/i)?.[1] ?? 0)
  const d = new Date(`${date.slice(0, 10)}T00:00:00`)
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const fromInvoice = (r: InvoiceRow): Doc => ({
  id: r.id,
  number: r.reference ?? 'Draft',
  partner: r.customer?.name ?? '-',
  date: r.invoice_date,
  due: dueDate(r.invoice_date, r.payment_terms),
  source: r.sales_order?.reference ?? '-',
  total: toNum(r.total_amount),
  amountDue: toNum(r.amount_due),
  paid: r.payment_state === 'Paid',
})

const fromBill = (r: BillRow): Doc => ({
  id: r.id,
  number: r.reference ?? 'Draft',
  partner: r.vendor?.name ?? '-',
  date: r.bill_date,
  due: dueDate(r.bill_date, r.payment_terms),
  source: r.purchase_order?.reference ?? '-',
  total: toNum(r.total_amount),
  amountDue: toNum(r.amount_due),
  paid: r.payment_state === 'Paid',
})

const sum = (docs: Doc[], pick: (d: Doc) => number) => docs.reduce((a, d) => a + pick(d), 0)

/** Ringkasan satu jenis dokumen: total, yang sudah dibayar, dan yang belum. */
function summary(docs: Doc[]) {
  const paid = docs.filter((d) => d.paid)
  const notPaid = docs.filter((d) => !d.paid)
  return {
    total: sum(docs, (d) => d.total),
    paidCount: paid.length,
    paidAmount: sum(paid, (d) => d.total),
    notPaidCount: notPaid.length,
    notPaidAmount: sum(notPaid, (d) => d.amountDue),
  }
}

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
/** "2026-11" → "November 2026" */
const monthText = (ym: string) => `${BULAN[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`

// Status Paid hijau, Not Paid kuning (sesuai desain Figma Tugas 12)
const StatusBadge = ({ paid }: { paid: boolean }) => <Badge text={paid ? 'Paid' : 'Not Paid'} tone={paid ? 'green' : 'amber'} />

// ── Overview ───────────────────────────────────────────────────────────────
export function InvoicingOverview() {
  const { data, loading, error } = useLoad(() => Promise.all([api.invoices.list(), api.bills.list()]), [])

  if (error) return <p className="p-5 text-sm text-red-600">Tidak bisa mengambil data: {error}.</p>
  if (loading || !data) return <Loading />

  const invoices = data[0].filter((r) => r.state === 'Posted').map(fromInvoice)
  const bills = data[1].filter((r) => r.state === 'Posted').map(fromBill)

  // Semua bulan yang punya invoice atau bill, urut dari yang paling lama
  const months = [...new Set([...invoices, ...bills].map((d) => d.date.slice(0, 7)))].sort()
  const perMonth = months.map((m) => {
    const inv = invoices.filter((d) => d.date.startsWith(m))
    const bill = bills.filter((d) => d.date.startsWith(m))
    return { m, invCount: inv.length, invTotal: sum(inv, (d) => d.total), billCount: bill.length, billTotal: sum(bill, (d) => d.total) }
  })

  // "Periode: November sampai Desember 2026"
  const first = months[0]
  const last = months[months.length - 1]
  const periode = !first
    ? '-'
    : first === last
      ? monthText(first)
      : first.slice(0, 4) === last.slice(0, 4)
        ? `${BULAN[Number(first.slice(5, 7)) - 1]} sampai ${monthText(last)}`
        : `${monthText(first)} sampai ${monthText(last)}`

  return (
    <div className="p-5">
      <Breadcrumb items={['Invoicing', 'Overview']} />
      <div className="flex items-end justify-between mb-4">
        <h2 className="text-xl font-bold text-[#2C1A10]">Rekap Invoicing</h2>
        <p className="text-xs text-gray-500">Periode: {periode}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <SummaryCard
          title="Customer Invoices"
          subtitle="Tagihan ke customer (uang masuk)"
          to="/invoicing/customer-invoices"
          s={summary(invoices)}
        />
        <SummaryCard title="Vendor Bills" subtitle="Tagihan dari vendor (uang keluar)" to="/invoicing/vendor-bills" s={summary(bills)} />
      </div>

      <div className="bg-white rounded-2xl border border-[#E5D5C0] p-4 shadow-sm">
        <h3 className="font-bold text-[#2C1A10] mb-3">Rekap per Bulan</h3>
        <div className="border border-[#E5D5C0] rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#F3E9DA] text-xs font-semibold text-gray-400 uppercase tracking-wide" style={{ backgroundColor: '#FDF8F0' }}>
                <th className="px-3 py-2.5 text-left">Bulan</th>
                <th className="px-3 py-2.5 text-right">Jumlah Invoice</th>
                <th className="px-3 py-2.5 text-right">Total Customer Invoice</th>
                <th className="px-3 py-2.5 text-right">Jumlah Bill</th>
                <th className="px-3 py-2.5 text-right">Total Vendor Bill</th>
              </tr>
            </thead>
            <tbody>
              {perMonth.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-4 text-xs text-gray-400">
                    Belum ada invoice atau bill berstatus Posted.
                  </td>
                </tr>
              )}
              {perMonth.map((r) => (
                <tr key={r.m} className="border-b border-[#F3E9DA] text-[#374151]">
                  <td className="px-3 py-2.5 font-semibold text-[#2C1A10]">{monthText(r.m)}</td>
                  <td className="px-3 py-2.5 text-right">{r.invCount}</td>
                  <td className="px-3 py-2.5 text-right">{rupiah(r.invTotal)}</td>
                  <td className="px-3 py-2.5 text-right">{r.billCount}</td>
                  <td className="px-3 py-2.5 text-right">{rupiah(r.billTotal)}</td>
                </tr>
              ))}
            </tbody>
            {perMonth.length > 0 && (
              <tfoot>
                <tr className="font-bold text-[#2C1A10]" style={{ backgroundColor: '#FDF8F0' }}>
                  <td className="px-3 py-2.5">Total</td>
                  <td className="px-3 py-2.5 text-right">{invoices.length}</td>
                  <td className="px-3 py-2.5 text-right">{rupiah(sum(invoices, (d) => d.total))}</td>
                  <td className="px-3 py-2.5 text-right">{bills.length}</td>
                  <td className="px-3 py-2.5 text-right">{rupiah(sum(bills, (d) => d.total))}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  )
}

/** Kartu ringkasan: Total besar, bar hijau (porsi yang sudah dibayar), kotak Paid dan Not Paid. */
function SummaryCard({ title, subtitle, to, s }: { title: string; subtitle: string; to: string; s: ReturnType<typeof summary> }) {
  const paidPercent = s.total > 0 ? (s.paidAmount / s.total) * 100 : 0
  return (
    <div className="bg-white rounded-2xl border border-[#E5D5C0] p-4 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-bold text-[#2C1A10]">{title}</h3>
          <p className="text-xs text-gray-400">{subtitle}</p>
        </div>
        <Link to={to} className="px-3 py-1.5 rounded-lg border border-[#E5D5C0] text-xs font-semibold text-[#C8892A] hover:bg-[#F3E9DA]">
          Lihat semua
        </Link>
      </div>
      <p className="text-xs text-gray-500 mt-3">Total</p>
      <p className="text-3xl font-bold text-[#2C1A10] mb-3">{rupiah(s.total)}</p>
      <div className="h-2 rounded-full bg-amber-100 overflow-hidden mb-3">
        <div className="h-full bg-green-600 rounded-full" style={{ width: `${paidPercent}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-green-50 px-3 py-2">
          <p className="text-xs font-semibold text-green-700">Paid ({s.paidCount})</p>
          <p className="text-lg font-bold text-[#2C1A10]">{rupiah(s.paidAmount)}</p>
        </div>
        <div className="rounded-lg bg-amber-50 px-3 py-2">
          <p className="text-xs font-semibold text-amber-700">Not Paid ({s.notPaidCount})</p>
          <p className="text-lg font-bold text-[#2C1A10]">{rupiah(s.notPaidAmount)}</p>
        </div>
      </div>
    </div>
  )
}

// ── Daftar Customer Invoice / Vendor Bill ──────────────────────────────────
// Satu komponen untuk dua daftar, karena kolom dan rumusnya sama.
function DocList({
  title,
  partnerLabel,
  dateLabel,
  noun,
  rows,
  loading,
  error,
  rowTo,
}: {
  title: string
  partnerLabel: string
  dateLabel: string
  noun: string // "invoice" atau "bill", untuk kalimat di bawah tabel
  rows: Doc[] | null
  loading: boolean
  error: string
  rowTo: (d: Doc) => string
}) {
  return (
    <ListPage<Doc>
      title={title}
      crumbs={['Invoicing', title]}
      rows={rows}
      loading={loading}
      error={error}
      searchText={(d) => `${d.number} ${d.partner} ${d.source}`}
      rowTo={rowTo}
      empty={`Belum ada ${noun} berstatus Posted.`}
      filters={[
        { label: 'Not Paid', test: (d) => !d.paid },
        { label: 'Paid', test: (d) => d.paid },
      ]}
      columns={[
        { label: 'Number', render: (d) => <span className="font-semibold text-[#2C1A10]">{d.number}</span> },
        { label: partnerLabel, render: (d) => d.partner },
        { label: dateLabel, render: (d) => dateText(d.date) },
        { label: 'Due Date', render: (d) => dateText(d.due) },
        { label: 'Source', render: (d) => d.source },
        { label: 'Total', align: 'right', render: (d) => <span className="font-semibold text-[#2C1A10]">{rupiah(d.total)}</span> },
        {
          label: 'Amount Due',
          align: 'right',
          render: (d) => <span className={d.amountDue > 0 ? 'font-semibold text-[#C2570C]' : 'text-gray-400'}>{rupiah(d.amountDue)}</span>,
        },
        { label: 'Status', render: (d) => <StatusBadge paid={d.paid} /> },
      ]}
      footer={(shown) => ({
        Total: rupiah(sum(shown, (d) => d.total)),
        'Amount Due': <span className="text-[#C2570C]">{rupiah(sum(shown, (d) => d.amountDue))}</span>,
      })}
      note={(shown) => {
        const paid = shown.filter((d) => d.paid).length
        return `${shown.length} ${noun}: ${paid} Paid, ${shown.length - paid} Not Paid.`
      }}
    />
  )
}

export function InvoicingInvoices() {
  const { data, loading, error } = useLoad(() => api.invoices.list(), [])
  return (
    <DocList
      title="Customer Invoices"
      partnerLabel="Customer"
      dateLabel="Invoice Date"
      noun="invoice"
      rows={data ? data.filter((r) => r.state === 'Posted').map(fromInvoice) : null}
      loading={loading}
      error={error}
      rowTo={(d) => `/invoicing/customer-invoices/${d.id}`}
    />
  )
}

export function InvoicingBills() {
  const { data, loading, error } = useLoad(() => api.bills.list(), [])
  return (
    <DocList
      title="Vendor Bills"
      partnerLabel="Vendor"
      dateLabel="Bill Date"
      noun="bill"
      rows={data ? data.filter((r) => r.state === 'Posted').map(fromBill) : null}
      loading={loading}
      error={error}
      rowTo={(d) => `/invoicing/vendor-bills/${d.id}`}
    />
  )
}
