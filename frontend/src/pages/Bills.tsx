// ============================================================================
// Vendor Bills: pembayaran ke vendor (Tugas 8)
// Alamat: /bills (daftar), /bills/new?po=ID (Create Bill dari PO), /bills/:id
//
// Tahapan:
//   1. Purchase Orders → pilih PO yang Waiting Bills
//   2. Create Bill        → form Draft Bill terbuka, baris disalin dari PO
//   3. Save               → status Draft
//   4. Post               → status Posted, nomor BILL/2026/11/0001
//   5. Register Payment   → jendela pembayaran
//   6. Validate           → Paid, Amount Due Rp0
// ============================================================================
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { dateText, qty, rupiah, todayIso, toNum } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { BillRow, PurchaseOrderRow } from '../lib/types'
import { ListPage } from '../components/ListPage'
import { FormBar } from '../components/FormBar'
import { Badge, Breadcrumb, CARAMEL, CLS, Card, FormField, InfoBox, Input, Loading, Select, StatusBar, statusTone } from '../components/ui'

const PAYMENT_TERMS = ['Immediate Payment', '15 Days', '30 Days']
const JOURNALS = ['Cash', 'Bank']

export function BillList() {
  const { data, loading, error } = useLoad(() => api.bills.list(), [])
  return (
    <ListPage<BillRow>
      title="Vendor Bills"
      crumbs={['Purchase', 'Vendor Bills']}
      newTo="/purchase-orders"
      newLabel="Create Bill dari PO"
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference ?? ''} ${r.bill_reference ?? ''} ${r.vendor?.name ?? ''} ${r.purchase_order?.reference ?? ''}`}
      rowTo={(r) => `/bills/${r.id}`}
      empty="Belum ada tagihan. Buka Purchase Orders, pilih PO yang Waiting Bills, lalu klik Create Bill."
      filters={[
        { label: 'Draft', test: (r) => r.state === 'Draft' },
        { label: 'Not Paid', test: (r) => r.state === 'Posted' && r.payment_state === 'Not Paid' },
        { label: 'Paid', test: (r) => r.payment_state === 'Paid' },
      ]}
      columns={[
        { label: 'Number', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.reference ?? 'Draft'}</span> },
        { label: 'Vendor', render: (r) => r.vendor?.name ?? '-' },
        { label: 'Bill Date', render: (r) => dateText(r.bill_date) },
        { label: 'Reference', render: (r) => r.bill_reference ?? '-' },
        { label: 'Source', render: (r) => r.purchase_order?.reference ?? '-' },
        { label: 'Total', align: 'right', render: (r) => rupiah(r.total_amount) },
        { label: 'Amount Due', align: 'right', render: (r) => rupiah(r.amount_due) },
        { label: 'Status', render: (r) => <Badge text={r.state === 'Posted' ? r.payment_state : 'Draft'} tone={statusTone(r.state === 'Posted' ? r.payment_state : 'Draft')} /> },
      ]}
    />
  )
}

type Form = { bill_reference: string; bill_date: string; accounting_date: string; payment_terms: string }

export function BillForm() {
  const { id } = useParams()
  // Dibuka dari menu Invoicing (Tugas 12)? Alamatnya /invoicing/vendor-bills/:id.
  // Isi form sama, hanya breadcrumb, tombol kembali, label tombol bayar, dan kotak Info yang menyesuaikan.
  const inInvoicing = useLocation().pathname.startsWith('/invoicing')
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [bill, setBill] = useState<BillRow | null>(null)
  const [po, setPo] = useState<PurchaseOrderRow | null>(null)
  const [form, setForm] = useState<Form>({ bill_reference: '', bill_date: todayIso(), accounting_date: todayIso(), payment_terms: PAYMENT_TERMS[0] })
  const [paying, setPaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
    if (id) {
      // Bill yang sudah ada: ambil bill + PO asalnya (baris tagihan)
      api.bills
        .get(Number(id))
        .then(async (b) => {
          setBill(b)
          // Ambil PO lengkap (dengan baris bahan baku) untuk ditampilkan sebagai Invoice Lines
          setPo(await api.purchaseOrders.get(b.purchase_order_id))
          setForm({ bill_reference: b.bill_reference ?? '', bill_date: String(b.bill_date ?? '').slice(0, 10), accounting_date: String(b.accounting_date ?? '').slice(0, 10), payment_terms: b.payment_terms ?? PAYMENT_TERMS[0] })
        })
        .catch((e) => setError(e.message))
    } else {
      // Create Bill: ambil PO dari alamat /bills/new?po=ID
      setBill(null)
      const poId = Number(params.get('po'))
      if (!poId) return setError('Pilih dulu Purchase Order yang Waiting Bills.')
      api.purchaseOrders
        .get(poId)
        .then((p) => {
          if (p.billing_status !== 'Waiting Bills') setError(`${p.reference} tidak berstatus Waiting Bills.`)
          setPo(p)
          setForm((f) => ({ ...f, bill_reference: `Bayar-${p.reference}` }))
        })
        .catch((e) => setError(e.message))
    }
  }, [id, params])

  if (error)
    return (
      <div className="p-5">
        <Card>
          <p className="text-sm text-gray-500 mb-4">{error}</p>
          <Link to="/purchase-orders" className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
            Buka Purchase Orders
          </Link>
        </Card>
      </div>
    )
  if (!po) return <Loading />

  const saved = Boolean(bill)
  const posted = bill?.state === 'Posted'
  const paid = bill?.payment_state === 'Paid'
  const lines = po.lines
  const untaxed = toNum(po.untaxed_amount)
  const taxes = toNum(po.tax_amount)
  const total = toNum(po.total_amount)

  /** Tahap 3: Save → tagihan disimpan dengan status Draft. */
  const save = async () => {
    setBusy(true)
    try {
      const b = await api.bills.create({ purchase_order_id: po.id, ...form, bill_reference: form.bill_reference || null })
      navigate(`/bills/${b.id}`, { replace: true })
    } catch (e) {
      showError('Gagal menyimpan bill', e)
    } finally {
      setBusy(false)
    }
  }

  /** Tahap 4: Post → status Posted, nomor BILL dibuat. */
  const post = async () => {
    setBusy(true)
    try {
      const b = await api.bills.post(bill!.id)
      setBill({ ...bill!, ...b })
    } catch (e) {
      showError('Gagal Post bill', e)
    } finally {
      setBusy(false)
    }
  }

  /** Tahap 6: Validate → pembayaran dicatat, tagihan Paid. */
  const pay = async (p: { journal: string; amount: string; payment_date: string; memo: string }) => {
    setBusy(true)
    try {
      const b = await api.bills.pay(bill!.id, { payment_journal: p.journal, payment_date: p.payment_date, payment_memo: p.memo || null, amount: toNum(p.amount) })
      setBill({ ...bill!, ...b })
      setPaying(false)
    } catch (e) {
      showError('Gagal menyimpan pembayaran', e)
    } finally {
      setBusy(false)
    }
  }

  const stage = !saved
    ? { id: 'bill-save', label: 'Save', run: save }
    : !posted
      ? { id: 'bill-post', label: 'Post', run: post }
      : !paid
        ? { id: 'bill-pay', label: inInvoicing ? 'Pay' : 'Register Payment', run: async () => setPaying(true) }
        : null

  const title = posted ? bill!.reference : 'Draft Bill'

  return (
    <div className="p-5">
      <Breadcrumb
        items={
          inInvoicing
            ? [{ label: 'Invoicing', to: '/invoicing' }, { label: 'Vendor Bills', to: '/invoicing/vendor-bills' }, title ?? 'Draft Bill']
            : [{ label: 'Vendor Bills', to: '/bills' }, { label: po.reference, to: `/rfq/${po.id}` }, title ?? 'Draft Bill']
        }
      />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">Form Vendor Bill</h2>

      <div className="flex gap-5">
        <Card className="relative flex-1 min-w-0 overflow-hidden">
          {paid && (
            <div id="bill-paid" className="absolute top-6 -right-12 w-48 rotate-45 bg-green-600 text-center text-xs font-bold tracking-widest text-white py-1.5 shadow">
              PAID
            </div>
          )}
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#F3E9DA]">
            <div className="flex items-center gap-2">
              {stage && (
                <button id={stage.id} onClick={stage.run} disabled={busy} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
                  {stage.label}
                </button>
              )}
            </div>
            <div className={paid ? 'mr-16' : ''}>
              <StatusBar states={['Draft', 'Posted']} current={posted ? 'Posted' : 'Draft'} />
            </div>
          </div>

          <p className="text-xs font-semibold text-gray-400">Vendor Bill</p>
          <p className="text-2xl font-semibold text-[#2C1A10] mb-4">{title}</p>

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <FormField label="Vendor" id="billvendor" required>
              <Input id="billvendor" value={po.vendor?.name ?? ''} readOnly className="bg-[#FDF8F0]" />
            </FormField>
            <FormField label="Bill Date" id="billdate" required>
              <Input id="billdate" type="date" value={form.bill_date} onChange={(e) => setForm({ ...form, bill_date: e.target.value })} readOnly={saved} />
            </FormField>
            <FormField label="Reference" id="billref" hint="Nomor tagihan dari vendor, contoh: Bayar-P00001">
              <Input id="billref" value={form.bill_reference} onChange={(e) => setForm({ ...form, bill_reference: e.target.value })} readOnly={saved} />
            </FormField>
            <FormField label="Accounting Date" id="billacc" required>
              <Input id="billacc" type="date" value={form.accounting_date} onChange={(e) => setForm({ ...form, accounting_date: e.target.value })} readOnly={saved} />
            </FormField>
            <FormField label="Source Document" id="billsrc">
              <Input id="billsrc" value={po.reference} readOnly className="bg-[#FDF8F0]" />
            </FormField>
            <FormField label="Payment Terms" id="billterms">
              <Select id="billterms" value={form.payment_terms} options={PAYMENT_TERMS} onChange={(e) => setForm({ ...form, payment_terms: e.target.value })} disabled={saved} />
            </FormField>
          </div>

          <div className="mt-6 flex border-b border-[#E5D5C0]">
            <span className="px-4 py-2 text-sm font-semibold -mb-px border-b-2 border-[#C8892A] text-[#C8892A]">Invoice Lines</span>
          </div>
          <div className="mt-4 border border-[#E5D5C0] rounded-xl overflow-hidden">
            <table className="w-full text-sm table-fixed">
              <thead>
                <tr className="border-b border-[#F3E9DA]" style={{ backgroundColor: '#FDF8F0' }}>
                  <th className="w-[26%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Product</th>
                  <th className="w-[28%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Label</th>
                  <th className="w-[12%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Quantity</th>
                  <th className="w-[12%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Price</th>
                  <th className="w-[7%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Taxes</th>
                  <th className="w-[15%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => {
                  const name = `[${l.material.reference}] ${l.material.name}`
                  return (
                    <tr key={l.id} className="border-b border-[#F3E9DA] last:border-0">
                      <td className="px-2 py-2 text-[#2C1A10] truncate">{name}</td>
                      <td className="px-2 py-2 text-xs text-gray-500 truncate">
                        {po.reference}: {name}
                      </td>
                      <td className="px-2 py-2 text-right">
                        {qty(l.quantity)} {l.material.unit}
                      </td>
                      <td className="px-2 py-2 text-right text-gray-500">{rupiah(l.unit_price)}</td>
                      <td className="px-2 py-2 text-gray-500">{l.tax ? '12%' : '-'}</td>
                      <td className="px-2 py-2 text-right font-semibold text-[#2C1A10] whitespace-nowrap">{rupiah(l.subtotal)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end mt-4">
            <div className="w-80 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Untaxed Amount:</span>
                <span>{rupiah(untaxed)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Taxes:</span>
                <span>{rupiah(taxes)}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-[#E5D5C0] font-bold text-[#2C1A10]">
                <span>Total:</span>
                <span>{rupiah(total)}</span>
              </div>
              {paid && (
                <div className="flex justify-between text-green-700">
                  <span>
                    Paid on {dateText(bill!.payment_date)} ({bill!.payment_journal}):
                  </span>
                  <span>{rupiah(total - toNum(bill!.amount_due))}</span>
                </div>
              )}
              {posted && (
                <div className="flex justify-between pt-1.5 border-t border-[#E5D5C0] font-bold text-[#2C1A10]">
                  <span>Amount Due:</span>
                  <span id="bill-due" className={inInvoicing && toNum(bill!.amount_due) > 0 ? 'text-[#C2570C]' : ''}>{rupiah(bill!.amount_due)}</span>
                </div>
              )}
            </div>
          </div>

          <FormBar backTo={inInvoicing ? '/invoicing/vendor-bills' : '/bills'} />
        </Card>

        <div className="w-64 space-y-4">
          {inInvoicing ? (
            <InfoBox>
              Dibuka dari rekap Vendor Bills.{' '}
              {paid
                ? 'Bill sudah dibayar, jadi Amount Due Rp0.'
                : posted
                  ? `Bill sudah Posted tetapi belum dibayar, jadi Amount Due masih ${rupiah(bill!.amount_due)}. Tombol Pay dipakai untuk mencatat pembayaran ke vendor.`
                  : 'Bill masih Draft. Klik Post supaya menjadi tagihan.'}
            </InfoBox>
          ) : (
          <InfoBox>
            Tahapan: <strong>Create Bill</strong> → <strong>Save</strong> → <strong>Post</strong> → <strong>Register Payment</strong> → <strong>Validate</strong>.
            Baris tagihan disalin otomatis dari Purchase Order.
          </InfoBox>
          )}
        </div>
      </div>

      {paying && bill && (
        <PaymentModal
          amount={String(Math.round(toNum(bill.amount_due)))}
          memo={bill.bill_reference ?? bill.reference ?? ''}
          vendor={po.vendor?.name ?? ''}
          busy={busy}
          onCancel={() => setPaying(false)}
          onValidate={pay}
        />
      )}
    </div>
  )
}

/** Jendela Register Payment: Journal, Amount, Payment Date, Memo → Validate. */
export function PaymentModal({
  amount,
  memo,
  vendor,
  busy,
  onCancel,
  onValidate,
  buttonLabel = 'Validate',
  fromLabel = 'Pembayaran ke',
  title = 'Register Payment',
}: {
  amount: string
  memo: string
  vendor: string
  busy: boolean
  onCancel: () => void
  onValidate: (p: { journal: string; amount: string; payment_date: string; memo: string }) => void
  buttonLabel?: string // label tombol, default: Validate
  fromLabel?: string
  title?: string
}) {
  const [p, setP] = useState({ journal: JOURNALS[0], amount, payment_date: todayIso(), memo })
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center pt-24" style={{ backgroundColor: 'rgba(30,16,8,0.45)' }}>
      <div id="payment-modal" className="w-[560px] bg-white rounded-2xl shadow-xl border border-[#E5D5C0] overflow-hidden">
        <div className="px-5 py-3 border-b border-[#F3E9DA] flex items-center justify-between">
          <p className="font-bold text-[#2C1A10]">{title}</p>
          <button onClick={onCancel} className="text-gray-400 hover:text-[#2C1A10]">
            ✕
          </button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-x-6 gap-y-4">
          <FormField label="Journal" id="payjournal" required>
            <Select id="payjournal" value={p.journal} options={JOURNALS} onChange={(e) => setP({ ...p, journal: e.target.value })} />
          </FormField>
          <FormField label="Amount" id="payamount" required>
            <Input id="payamount" value={p.amount} onChange={(e) => setP({ ...p, amount: e.target.value })} />
          </FormField>
          <FormField label="Payment Date" id="paydate" required>
            <Input id="paydate" type="date" value={p.payment_date} onChange={(e) => setP({ ...p, payment_date: e.target.value })} />
          </FormField>
          <FormField label="Memo" id="paymemo">
            <Input id="paymemo" value={p.memo} onChange={(e) => setP({ ...p, memo: e.target.value })} />
          </FormField>
          <p className="col-span-2 text-xs text-gray-400">
            {fromLabel} {vendor} sebesar {rupiah(toNum(p.amount))}.
          </p>
        </div>
        <div className="px-5 py-3 border-t border-[#F3E9DA] flex gap-3">
          <button id="pay-validate" disabled={busy} onClick={() => onValidate(p)} className={CLS.primaryBtn} style={{ backgroundColor: CARAMEL }}>
            {buttonLabel}
          </button>
          <button onClick={onCancel} className={CLS.secondaryBtn}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
