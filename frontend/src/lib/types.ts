// ============================================================================
// types.ts: bentuk data (nama field = nama kolom tabel di ERD)
// ============================================================================

export type ProductRow = {
  id: number
  reference: string // FG-001
  name: string
  product_type: string // Goods / Service / Combo
  track_inventory: boolean
  category: string | null
  unit: string
  qty_on_hand: string // Quantity On Hand (stok di gudang)
  sales_price: string
  status: string // Active / Inactive
  internal_notes: string | null
  image_url?: string | null // alamat gambar
}

export type MaterialRow = {
  id: number
  reference: string // RM-001
  name: string
  product_type: string
  track_inventory: boolean
  unit: string
  qty_on_hand: string
  cost: string // harga beli per satuan
  vendor_id: number | null // null = Internal Source
  vendor?: VendorRow | null
  status: string
  internal_notes: string | null
  image_url?: string | null
}

export type VendorRow = {
  id: number
  vendor_type: 'Individual' | 'Company'
  name: string
  parent_id: number | null // Company induk (untuk kontak Individual)
  parent?: VendorRow | null
  job_position: string | null
  street: string | null
  street2: string | null
  city: string | null
  state: string | null
  zip: string | null
  country: string
  tax_id: string | null
  is_pkp: boolean
  phone: string | null
  mobile: string | null
  email: string
  website: string | null
  tags: string | null
  status: string
  internal_notes: string | null
  image_url?: string | null
}

export type BomLineRow = { id: number; material_id: number; quantity: string; material: MaterialRow }

export type BomRow = {
  id: number
  reference: string | null // BOM-001
  product_id: number
  quantity: string // resep untuk berapa unit produk
  bom_type: string // Manufacture this product / Kit
  product: ProductRow
  lines: BomLineRow[]
}

export type MoState = 'Draft' | 'Confirmed' | 'In Progress' | 'Done'

export type MoRow = {
  id: number
  reference: string // MO/00001
  product_id: number
  bom_id: number
  quantity_to_produce: string
  planned_date: string | null
  responsible: string | null
  state: MoState
  product?: ProductRow
  bom?: BomRow
}

export type PoState = 'RFQ' | 'RFQ Sent' | 'Purchase Order'
export type BillingStatus = 'Nothing to Bill' | 'Waiting Bills' | 'Fully Billed'
export type ReceiptStatus = 'Not Received' | 'Fully Received'

export type PoLineRow = {
  id: number
  material_id: number
  quantity: string
  unit_price: string
  tax: string | null
  subtotal: string
  material: MaterialRow
}

export type PurchaseOrderRow = {
  id: number
  reference: string // P00001
  vendor_id: number
  vendor_reference: string | null
  order_date: string
  confirmation_date: string | null
  state: PoState
  billing_status: BillingStatus
  receipt_status: ReceiptStatus | null
  receipt_date: string | null
  untaxed_amount: string
  tax_amount: string
  total_amount: string
  vendor?: VendorRow
  lines: PoLineRow[]
}

export type BillRow = {
  id: number
  reference: string | null // BILL/2026/11/0001 (dibuat saat Post)
  purchase_order_id: number
  vendor_id: number
  bill_reference: string | null // contoh: Bayar-P00001
  bill_date: string
  accounting_date: string
  payment_terms: string
  state: 'Draft' | 'Posted'
  payment_state: 'Not Paid' | 'Paid'
  untaxed_amount: string
  tax_amount: string
  total_amount: string
  amount_due: string
  payment_journal: string | null
  payment_date: string | null
  payment_memo: string | null
  vendor?: VendorRow
  purchase_order?: PurchaseOrderRow
}

// ── Sales (Tugas 9) ─────────────────────────────────────────────────────────
export type CustomerRow = {
  id: number
  customer_type: 'Individual' | 'Company'
  name: string
  company_employer: string | null
  job_position: string | null
  street: string | null
  street2: string | null
  city: string | null
  state: string | null
  zip: string | null
  country: string
  tax_id: string | null
  phone: string | null
  email: string | null
  website: string | null
  tags: string | null
  payment_terms: string | null
  status: string
  internal_notes: string | null
  image_url: string | null
}

export type SoState = 'Quotation' | 'Quotation Sent' | 'Sales Order'
export type InvoiceStatus = 'Nothing to Invoice' | 'To Invoice' | 'Fully Invoiced'

export type InvoiceRow = {
  id: number
  reference: string | null // INV/2026/00002 (dibuat saat Confirm)
  sales_order_id: number
  customer_id: number
  invoice_date: string
  payment_terms?: string | null
  state: 'Draft' | 'Posted'
  payment_state: 'Not Paid' | 'Paid'
  untaxed_amount: string
  tax_amount: string
  total_amount: string
  amount_due: string
  payment_journal: string | null
  payment_date: string | null
  payment_memo: string | null
  customer?: CustomerRow
  sales_order?: SalesOrderRow
}

export type SoLineRow = { id: number; product_id: number; quantity: string; unit_price: string; tax: string | null; subtotal: string; product: ProductRow }

export type DeliveryRow = {
  id: number
  reference: string // WH/OUT/00001
  sales_order_id: number
  customer_id: number
  scheduled_date: string
  effective_date: string | null
  state: 'Ready' | 'Done'
  customer?: CustomerRow
  sales_order?: SalesOrderRow
}

export type SalesOrderRow = {
  id: number
  reference: string // S00001
  customer_id: number
  order_date: string
  payment_terms: string
  state: SoState
  invoice_status: InvoiceStatus
  untaxed_amount: string
  tax_amount: string
  total_amount: string
  customer?: CustomerRow
  lines: SoLineRow[]
  invoices?: InvoiceRow[]
  delivery?: DeliveryRow | null
}
