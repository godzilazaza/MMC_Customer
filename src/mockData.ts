import { Customer, Invoice, SaleRecord } from './types';

const subDays = (date: Date, days: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result.toISOString().split('T')[0];
};

const today = new Date();

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'c1',
    code: 'CUS001',
    name: 'บริษัท ไทยแลนด์ เทรดดิ้ง จำกัด',
    email: 'contact@thaitrading.co.th',
    phone: '02-123-4567',
    address: '123 ถนนสุขุมวิท พระโขนง คลองเตย กรุงเทพฯ 10110',
    region: 'xxxxxxxx',
    branch: 'สำนักงานใหญ่',
    taxId: '0105560000001',
    status: 'active',
    createdAt: subDays(today, 365),
    saleman: 'สมชาย รักดี',
    machinePop: 'PC200-8',
    registerDate: '20/01/2026',
    flagDelete: '20/01/2026',
    creditTerm: 30,
    creditLimit: 1000000,
  },
  {
    id: 'c2',
    code: 'CUS002',
    name: 'หจก. อรุณสวัสดิ์ การไฟฟ้า',
    email: 'admin@arun.com',
    phone: '081-987-6543',
    address: '45/6 ถนนลาดพร้าว จอมพล จตุจักร กรุงเทพฯ 10900',
    region: 'xxxxxxxx',
    branch: 'ลาดพร้าว',
    taxId: '0105560000002',
    status: 'active',
    createdAt: subDays(today, 200),
    saleman: 'พรเทพ ใจซื่อ',
    machinePop: 'PC130-7',
    registerDate: '15/05/2025',
    creditTerm: 60,
    creditLimit: 500000,
  },
  {
    id: 'c3',
    code: 'CUS003',
    name: 'ร้าน สมใจ ซุปเปอร์สโตร์',
    email: 'somjai@store.com',
    phone: '092-222-3333',
    address: '789 ถนนพระราม 2 จอมทอง กรุงเทพฯ 10150',
    region: 'xxxxxxxx',
    branch: 'พระราม 2',
    taxId: '0105560000003',
    status: 'active',
    createdAt: subDays(today, 150),
    saleman: 'นที มีสุข',
    machinePop: 'D31P-20',
    registerDate: '10/10/2025',
    creditTerm: 15,
    creditLimit: 200000,
  },
  {
    id: 'c4',
    code: 'CUS004',
    name: 'บจก. กรีน เทค โซลูชั่น',
    email: 'info@greentech.com',
    phone: '02-555-4444',
    address: '101 ถนนเพชรบุรี ราชเทวี กรุงเทพฯ 10400',
    region: 'xxxxxxxx',
    branch: 'เพชรบุรี',
    taxId: '0105560000004',
    status: 'inactive',
    createdAt: subDays(today, 400),
    saleman: 'กิตติ สันติ',
    machinePop: 'PC45MR-3',
    registerDate: '01/01/2025',
    creditTerm: 45,
    creditLimit: 300000,
  },
  {
    id: 'c5',
    code: 'CUS005',
    name: 'หจก. มานะ มานี การเกษตร',
    email: 'farm@mana.th',
    phone: '089-111-2222',
    address: '99 หมู่ 4 ต.เมือง จ.ลพบุรี 15000',
    region: 'xxxxxxxx',
    branch: 'สำนักงานหลัก',
    taxId: '0105560000005',
    status: 'active',
    createdAt: subDays(today, 50),
    saleman: 'พยอม หอมหวล',
    machinePop: 'PC60-7',
    registerDate: '05/12/2025',
    creditTerm: 90,
    creditLimit: 800000,
  },
];

export const MOCK_INVOICES: Invoice[] = [
  // Overdue
  { id: 'i1', customerId: 'c1', invoiceNumber: 'INV-001', date: subDays(today, 120), dueDate: subDays(today, 90), amount: 50000, paidAmount: 0, status: 'overdue' },
  { id: 'i2', customerId: 'c1', invoiceNumber: 'INV-002', date: subDays(today, 70), dueDate: subDays(today, 40), amount: 25000, paidAmount: 5000, status: 'partially_paid' },
  { id: 'i3', customerId: 'c2', invoiceNumber: 'INV-003', date: subDays(today, 45), dueDate: subDays(today, 15), amount: 12000, paidAmount: 0, status: 'overdue' },
  // Pending
  { id: 'i4', customerId: 'c3', invoiceNumber: 'INV-004', date: subDays(today, 10), dueDate: subDays(today, -20), amount: 45000, paidAmount: 0, status: 'sent' },
  { id: 'i5', customerId: 'c5', invoiceNumber: 'INV-005', date: subDays(today, 5), dueDate: subDays(today, -25), amount: 8000, paidAmount: 0, status: 'sent' },
  // Long overdue
  { id: 'i6', customerId: 'c2', invoiceNumber: 'INV-006', date: subDays(today, 150), dueDate: subDays(today, 120), amount: 35000, paidAmount: 10000, status: 'overdue' },
  // Paid
  { id: 'i7', customerId: 'c3', invoiceNumber: 'INV-007', date: subDays(today, 60), dueDate: subDays(today, 30), amount: 15000, paidAmount: 15000, status: 'paid' },
];

export const MOCK_SALES: SaleRecord[] = [
  {
    id: 's1',
    customerId: 'c1',
    date: subDays(today, 120),
    amount: 50000,
    items: [{ name: 'สินค้า A', quantity: 10, price: 5000 }],
  },
  {
    id: 's2',
    customerId: 'c3',
    date: subDays(today, 10),
    amount: 45000,
    items: [{ name: 'สินค้า B', quantity: 5, price: 9000 }],
  },
  {
    id: 's3',
    customerId: 'c2',
    date: subDays(today, 150),
    amount: 35000,
    items: [{ name: 'สินค้า C', quantity: 35, price: 1000 }],
  },
  {
    id: 's4',
    customerId: 'c5',
    date: subDays(today, 5),
    amount: 8000,
    items: [{ name: 'สินค้า D', quantity: 8, price: 1000 }],
  },
];
