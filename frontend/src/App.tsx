// ============================================================================
// App.tsx: daftar alamat (route) aplikasi
//
//  Gambaran besar folder src/:
//    lib/         → api.ts + prototypeDb.ts (data tiruan, tanpa backend), types.ts (bentuk data), format.ts, hooks.ts
//    components/  → potongan tampilan yang dipakai ulang (Layout, ListPage, ui, ...)
//    pages/       → satu file per modul: daftar + form
//
//  Setiap modul punya 3 alamat, contoh Products:
//    /products       daftar produk
//    /products/new   form tambah produk
//    /products/5     form produk id 5 (lihat, edit, hapus)
// ============================================================================
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { ProductForm, ProductList } from './pages/Products'
import { MaterialForm, MaterialList } from './pages/Materials'
import { VendorForm, VendorList } from './pages/Vendors'
import { BomForm, BomList } from './pages/Boms'
import { MoForm, MoList } from './pages/ManufacturingOrders'
import { PoList, RfqForm, RfqList } from './pages/Purchase'
import { BillForm, BillList } from './pages/Bills'
import { CustomerForm, CustomerList } from './pages/Customers'
import { QuotationList, SalesOrderForm, SalesOrderList } from './pages/Sales'
import { DeliveryForm, DeliveryList } from './pages/Deliveries'
import { InvoiceForm, InvoiceList } from './pages/Invoices'
import { InvoicingBills, InvoicingInvoices, InvoicingOverview } from './pages/Invoicing'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/products" replace />} />

        {/* Manufacturing */}
        <Route path="products" element={<ProductList />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="materials" element={<MaterialList />} />
        <Route path="materials/new" element={<MaterialForm />} />
        <Route path="materials/:id" element={<MaterialForm />} />
        <Route path="boms" element={<BomList />} />
        <Route path="boms/new" element={<BomForm />} />
        <Route path="boms/:id" element={<BomForm />} />
        <Route path="manufacturing-orders" element={<MoList />} />
        <Route path="manufacturing-orders/new" element={<MoForm />} />
        <Route path="manufacturing-orders/:id" element={<MoForm />} />

        {/* Purchase */}
        <Route path="vendors" element={<VendorList />} />
        <Route path="vendors/new" element={<VendorForm />} />
        <Route path="vendors/:id" element={<VendorForm />} />
        <Route path="rfq" element={<RfqList />} />
        <Route path="rfq/new" element={<RfqForm />} />
        <Route path="rfq/:id" element={<RfqForm />} />
        <Route path="purchase-orders" element={<PoList />} />
        <Route path="bills" element={<BillList />} />
        <Route path="bills/new" element={<BillForm />} />
        <Route path="bills/:id" element={<BillForm />} />

        {/* Sales: Customers (Tugas 9), Quotation, Sales Order, Delivery (Tugas 10) */}
        <Route path="customers" element={<CustomerList />} />
        <Route path="customers/new" element={<CustomerForm />} />
        <Route path="customers/:id" element={<CustomerForm />} />

        {/* Sales (Tugas 10) */}
        <Route path="quotations" element={<QuotationList />} />
        <Route path="quotations/new" element={<SalesOrderForm />} />
        <Route path="quotations/:id" element={<SalesOrderForm />} />
        <Route path="sales-orders" element={<SalesOrderList />} />
        <Route path="sales-orders/:id" element={<SalesOrderForm />} />
        <Route path="invoices" element={<InvoiceList />} />
        <Route path="invoices/:id" element={<InvoiceForm />} />
        <Route path="deliveries" element={<DeliveryList />} />
        <Route path="deliveries/:id" element={<DeliveryForm />} />

        {/* Invoicing (Tugas 12): rekap Customer Invoice dan Vendor Bill */}
        <Route path="invoicing" element={<InvoicingOverview />} />
        <Route path="invoicing/customer-invoices" element={<InvoicingInvoices />} />
        <Route path="invoicing/customer-invoices/:id" element={<InvoiceForm />} />
        <Route path="invoicing/vendor-bills" element={<InvoicingBills />} />
        <Route path="invoicing/vendor-bills/:id" element={<BillForm />} />

        <Route path="*" element={<Navigate to="/products" replace />} />
      </Route>
    </Routes>
  )
}
