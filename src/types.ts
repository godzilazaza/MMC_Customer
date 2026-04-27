/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Customer {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  region: string;
  branch: string;
  taxId: string;
  status: 'active' | 'inactive';
  createdAt: string;
  // Profile fields
  saleman?: string;
  machinePop?: string;
  registerDate?: string;
  flagDelete?: string;
  creditTerm?: number;
  creditLimit?: number;
}

export interface Invoice {
  id: string;
  customerId: string;
  invoiceNumber: string;
  date: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: 'draft' | 'sent' | 'partially_paid' | 'paid' | 'overdue' | 'void';
}

export interface SaleRecord {
  id: string;
  customerId: string;
  date: string;
  amount: number;
  items: {
    name: string;
    quantity: number;
    price: number;
  }[];
}

export interface AgingBucket {
  label: string;
  minDays: number;
  maxDays: number | null;
  amount: number;
  count: number;
}
