// ============================================================================
// Customer Invoices: tagihan ke pelanggan (Tugas 10)
// Alamat: /invoices, /invoices/:id
//
// Tahapan: Create Invoice (dari Sales Order) → Draft → Confirm (Posted, nomor INV)
//          → Pay → Create Payment → PAID
// ============================================================================
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { dateText, qty, rupiah, toNum } from '../lib/format'
import { showError, useLoad } from '../lib/hooks'
import type { InvoiceRow } from '../lib/types'
import { ListPage } from '../components/ListPage'
import { FormBar } from '../components/FormBar'
import { PaymentModal } from './Bills'
import { Badge, Breadcrumb, CARAMEL, CLS, Card, FormField, InfoBox, Input, Loading, StatusBar, statusTone } from '../components/ui'

const label = (r: InvoiceRow) => (r.state === 'Posted' ? r.payment_state : 'Draft')

export function InvoiceList() {
  const { data, loading, error } = useLoad(() => api.invoices.list(), [])
  return (
    <ListPage<InvoiceRow>
      title="Invoices"
      crumbs={['Sales', 'Invoices']}
      rows={data}
      loading={loading}
      error={error}
      searchText={(r) => `${r.reference ?? ''} ${r.customer?.name ?? ''} ${r.sales_order?.reference ?? ''}`}
      rowTo={(r) => `/invoices/${r.id}`}
      empty="Belum ada invoice. Buka Sales Order lalu klik Create Invoice."
      filters={[
        { label: 'Draft', test: (r) => r.state === 'Draft' },
        { label: 'Not Paid', test: (r) => r.state === 'Posted' && r.payment_state === 'Not Paid' },
        { label: 'Paid', test: (r) => r.payment_state === 'Paid' },
      ]}
      columns={[
        { label: 'Number', render: (r) => <span className="font-semibold text-[#2C1A10]">{r.reference ?? 'Draft'}</span> },
        { label: 'Customer', render: (r) => r.customer?.name ?? '-' },
        { label: 'Invoice Date', render: (r) => dateText(r.invoice_date) },
        { label: 'Source', render: (r) => r.sales_order?.reference ?? '-' },
        { label: 'Total', align: 'right', render: (r) => rupiah(r.total_amount) },
        { label: 'Amount Due', align: 'right', render: (r) => rupiah(r.amount_due) },
        { label: 'Status', render: (r) => <Badge text={label(r)} tone={statusTone(label(r))} /> },
      ]}
    />
  )
}

export function InvoiceForm() {
  const { id } = useParams()
  // Dibuka dari menu Invoicing (Tugas 12)? Alamatnya /invoicing/customer-invoices/:id.
  // Isi form sama, hanya breadcrumb, tombol kembali, dan kotak Info yang menyesuaikan.
  const inInvoicing = useLocation().pathname.startsWith('/invoicing')
  const [inv, setInv] = useState<InvoiceRow | null>(null)
  const [paying, setPaying] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.invoices
      .get(Number(id))
      .then(setInv)
      .catch((e) => showError('Gagal mengambil invoice', e))
  }, [id])

  if (!inv) return <Loading />

  const so = inv.sales_order!
  const posted = inv.state === 'Posted'
  const paid = inv.payment_state === 'Paid'
  const total = toNum(inv.total_amount)

  /** Confirm: status Posted, nomor INV/2026/00001. */
  const confirm = async () => {
    setBusy(true)
    try {
      setInv(await api.invoices.confirm(inv.id))
    } catch (e) {
      showError('Gagal Confirm invoice', e)
    } finally {
      setBusy(false)
    }
  }

  /** Create Payment: pembayaran dari customer dicatat, invoice Paid. */
  const pay = async (p: { journal: string; amount: string; payment_date: string; memo: string }) => {
    setBusy(true)
    try {
      setInv(await api.invoices.pay(inv.id, { payment_journal: p.journal, payment_date: p.payment_date, payment_memo: p.memo || null, amount: toNum(p.amount) }))
      setPaying(false)
    } catch (e) {
      showError('Gagal menyimpan pembayaran', e)
    } finally {
      setBusy(false)
    }
  }

  const stage = !posted ? { id: 'inv-confirm', label: 'Confirm', run: confirm } : !paid ? { id: 'inv-pay', label: 'Pay', run: async () => setPaying(true) } : null
  const title = inv.reference ?? 'Draft Invoice'

  return (
    <div className="p-5">
      <Breadcrumb
        items={
          inInvoicing
            ? [{ label: 'Invoicing', to: '/invoicing' }, { label: 'Customer Invoices', to: '/invoicing/customer-invoices' }, title]
            : [{ label: 'Invoices', to: '/invoices' }, { label: so.reference, to: `/sales-orders/${so.id}` }, title]
        }
      />
      <h2 className="text-xl font-bold text-[#2C1A10] mb-4">Form Customer Invoice</h2>

      <div className="flex gap-5">
        <Card className="relative flex-1 min-w-0 overflow-hidden">
          {paid && (
            <div id="inv-paid" className="absolute top-6 -right-12 w-48 rotate-45 bg-green-600 text-center text-xs font-bold tracking-widest text-white py-1.5 shadow">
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
              <Link to={`/sales-orders/${so.id}`} className={CLS.secondaryBtn}>
                Sales Order {so.reference}
              </Link>
            </div>
            <div className={paid ? 'mr-16' : ''}>
              <StatusBar states={['Draft', 'Posted']} current={inv.state} />
            </div>
          </div>

          <p className="text-xs font-semibold text-gray-400">Customer Invoice</p>
          <p className="text-2xl font-semibold text-[#2C1A10] mb-4">{title}</p>

          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <FormField label="Customer" id="invcustomer">
              <Input id="invcustomer" value={inv.customer?.name ?? ''} readOnly className="bg-[#FDF8F0]" />
            </FormField>
            <FormField label="Invoice Date" id="invdate">
              <Input id="invdate" value={dateText(inv.invoice_date)} readOnly className="bg-[#FDF8F0]" />
            </FormField>
            <FormField label="Source Document" id="invsrc">
              <Input id="invsrc" value={so.reference} readOnly className="bg-[#FDF8F0]" />
            </FormField>
            <FormField label="Payment Terms" id="invterms">
              <Input id="invterms" value={inv.payment_terms ?? so.payment_terms ?? ''} readOnly className="bg-[#FDF8F0]" />
            </FormField>
          </div>

          <div className="mt-6 flex border-b border-[#E5D5C0]">
            <span className="px-4 py-2 text-sm font-semibold -mb-px border-b-2 border-[#C8892A] text-[#C8892A]">Invoice Lines</span>
          </div>
          <div className="mt-4 border border-[#E5D5C0] rounded-xl overflow-hidden">
            <table className="w-full text-sm table-fixed">
              <thead>
                <tr className="border-b border-[#F3E9DA]" style={{ backgroundColor: '#FDF8F0' }}>
                  <th className="w-[34%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Product</th>
                  <th className="w-[16%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Quantity</th>
                  <th className="w-[16%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Price</th>
                  <th className="w-[12%] px-2 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase">Taxes</th>
                  <th className="w-[22%] px-2 py-2.5 text-right text-xs font-semibold text-gray-400 uppercase">Amount</th>
                </tr>
              </thead>
              <tbody>
                {so.lines.map((l) => (
                  <tr key={l.id} className="border-b border-[#F3E9DA] last:border-0">
                    <td className="px-2 py-2 text-[#2C1A10]">
                      [{l.product.reference}] {l.product.name}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {qty(l.quantity)} {l.product.unit}
                    </td>
                    <td className="px-2 py-2 text-right text-gray-500">{rupiah(l.unit_price)}</td>
                    <td className="px-2 py-2 text-gray-500">{l.tax ? '12%' : '-'}</td>
                    <td className="px-2 py-2 text-right font-semibold text-[#2C1A10]">{rupiah(l.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end mt-4">
            <div className="w-80 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Untaxed Amount:</span>
                <span>{rupiah(inv.untaxed_amount)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Taxes:</span>
                <span>{rupiah(inv.tax_amount)}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-[#E5D5C0] font-bold text-[#2C1A10]">
                <span>Total:</span>
                <span>{rupiah(total)}</span>
              </div>
              {paid && (
                <div className="flex justify-between text-green-700">
                  <span>
                    Paid on {dateText(inv.payment_date)} ({inv.payment_journal}):
                  </span>
                  <span>{rupiah(total - toNum(inv.amount_due))}</span>
                </div>
              )}
              {posted && (
                <div className="flex justify-between pt-1.5 border-t border-[#E5D5C0] font-bold text-[#2C1A10]">
                  <span>Amount Due:</span>
                  <span id="inv-due" className={inInvoicing && toNum(inv.amount_due) > 0 ? 'text-[#C2570C]' : ''}>{rupiah(inv.amount_due)}</span>
                </div>
              )}
            </div>
          </div>

          <FormBar backTo={inInvoicing ? '/invoicing/customer-invoices' : '/invoices'} />
        </Card>

        <div className="w-64 space-y-4">
          {inInvoicing ? (
            <InfoBox>
              Dibuka dari rekap Customer Invoices.{' '}
              {paid
                ? 'Invoice sudah dibayar, jadi Amount Due Rp0.'
                : posted
                  ? `Invoice sudah Posted tetapi belum dibayar, jadi Amount Due masih ${rupiah(inv.amount_due)}. Tombol Pay dipakai untuk mencatat pembayaran.`
                  : 'Invoice masih Draft. Klik Confirm supaya menjadi tagihan (Posted).'}
            </InfoBox>
          ) : (
          <InfoBox>
            Tahapan: <strong>Create Invoice</strong> → <strong>Confirm</strong> → <strong>Pay</strong> → <strong>Create Payment</strong>. Baris
            tagihan disalin otomatis dari Sales Order.
          </InfoBox>
          )}
        </div>
      </div>

      {paying && (
        <PaymentModal
          amount={String(Math.round(toNum(inv.amount_due)))}
          memo={inv.reference ?? ''}
          vendor={inv.customer?.name ?? ''}
          busy={busy}
          onCancel={() => setPaying(false)}
          onValidate={pay}
          title="Pay"
          buttonLabel="Create Payment"
          fromLabel="Pembayaran dari"
        />
      )}
    </div>
  )
}
