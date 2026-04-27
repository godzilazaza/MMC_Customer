/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LoginPage } from './components/LoginPage';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart, 
  Pie
} from 'recharts';
import { 
  Users, 
  Wallet, 
  AlertCircle, 
  CheckCircle2, 
  ArrowUpRight,
  Filter,
  Download,
  Calendar,
  MoreVertical,
  Search,
  ChevronLeft
} from 'lucide-react';
import { Sidebar, Header, NavItem } from './components/Sidebar';
import { MOCK_CUSTOMERS, MOCK_INVOICES, MOCK_SALES } from './mockData';
import { cn } from './lib/utils';
import { Invoice, Customer, AgingBucket } from './types';
import { exportToExcel, exportToPDF } from './lib/exportUtils';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  
  const [activeTab, setActiveTab] = useState<NavItem>('customers');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const handleExportExcel = () => {
    let dataToExport: any[] = [];
    let fileName = `export-${activeTab}`;

    if (selectedCustomerId) {
      const customer = MOCK_CUSTOMERS.find(c => c.id === selectedCustomerId);
      if (customer) {
        const invs = MOCK_INVOICES.filter(i => i.customerId === customer.id && i.status !== 'paid' && i.status !== 'void');
        const balance = invs.reduce((s, i) => s + (i.amount - i.paidAmount), 0);
        
        dataToExport = [
          { Field: "Code", Value: customer.code },
          { Field: "Name", Value: customer.name },
          { Field: "Region", Value: customer.region },
          { Field: "Branch", Value: customer.branch },
          { Field: "Tax ID", Value: customer.taxId },
          { Field: "Phone", Value: customer.phone },
          { Field: "Address", Value: customer.address },
          { Field: "Outstanding Balance", Value: balance }
        ];
        fileName = `customer-${customer.code}`;
      }
    } else {
      switch (activeTab) {
        case 'customers':
          dataToExport = MOCK_CUSTOMERS;
          break;
        case 'invoices':
          dataToExport = MOCK_INVOICES;
          break;
        case 'history':
          dataToExport = MOCK_SALES;
          break;
        case 'balance':
          dataToExport = MOCK_CUSTOMERS.map(c => {
             const invs = MOCK_INVOICES.filter(i => i.customerId === c.id && i.status !== 'paid');
             const balance = invs.reduce((s, i) => s + (i.amount - i.paidAmount), 0);
             return { Code: c.code, Name: c.name, Region: c.region, Balance: balance };
          });
          break;
        default:
          dataToExport = [{ message: "Export not supported for this view yet" }];
      }
    }

    exportToExcel(dataToExport, fileName);
  };

  const handleExportPDF = () => {
    let title = "Report";
    let headers: string[][] = [];
    let body: any[][] = [];
    let fileName = `report-${activeTab}`;

    if (selectedCustomerId) {
      const customer = MOCK_CUSTOMERS.find(c => c.id === selectedCustomerId);
      if (customer) {
        const invs = MOCK_INVOICES.filter(i => i.customerId === customer.id && i.status !== 'paid' && i.status !== 'void');
        const balance = invs.reduce((s, i) => s + (i.amount - i.paidAmount), 0);

        title = `Customer Profile: ${customer.name}`;
        headers = [["Field", "Details"]];
        body = [
          ["Customer Code", customer.code],
          ["Full Name", customer.name],
          ["Region", customer.region],
          ["Branch", customer.branch],
          ["Tax ID", customer.taxId],
          ["Contact Phone", customer.phone],
          ["Mailing Address", customer.address],
          ["Total Balance", `${(balance || 0).toLocaleString()} THB`]
        ];
        fileName = `profile-${customer.code}`;
      }
    } else {
      switch (activeTab) {
        case 'customers':
          title = "Customer Directory";
          headers = [["ID", "Code", "Name", "Region", "Branch", "Status"]];
          body = MOCK_CUSTOMERS.map(c => [c.id, c.code, c.name, c.region, c.branch, c.status]);
          break;
        case 'invoices':
          title = "Invoice Ledger";
          headers = [["Inv No", "Date", "Customer", "Amount", "Status"]];
          body = MOCK_INVOICES.map(inv => {
            const c = MOCK_CUSTOMERS.find(x => x.id === inv.customerId);
            return [inv.invoiceNumber, inv.date, c?.name || 'N/A', inv.amount.toLocaleString(), inv.status];
          });
          break;
        case 'balance':
          title = "Customer Balance Report";
          headers = [["Code", "Customer Name", "Region", "Balance"]];
          body = MOCK_CUSTOMERS.map(c => {
            const invs = MOCK_INVOICES.filter(i => i.customerId === c.id && i.status !== 'paid');
            const balance = invs.reduce((s, i) => s + (i.amount - i.paidAmount), 0);
            return [c.code, c.name, c.region, balance.toLocaleString()];
          });
          break;
        default:
          // Fallback for demo
          title = `Export - ${activeTab}`;
          headers = [["Key", "Value"]];
          body = [["Info", "Export for this tab is in Beta"]];
      }
    }

    exportToPDF(title, headers, body, fileName);
  };

  // Calculation for Aging
  const agingData = useMemo(() => {
    const buckets: AgingBucket[] = [
      { label: '0-30 DAYS', minDays: 0, maxDays: 30, amount: 0, count: 0 },
      { label: '31-60 DAYS', minDays: 31, maxDays: 60, amount: 0, count: 0 },
      { label: '61-90 DAYS', minDays: 61, maxDays: 90, amount: 0, count: 0 },
      { label: 'OVER 90 DAYS', minDays: 91, maxDays: null, amount: 0, count: 0 },
    ];

    const today = new Date();
    MOCK_INVOICES.forEach(inv => {
      if (inv.status === 'paid' || inv.status === 'void') return;
      
      const dueDate = new Date(inv.dueDate);
      const diffTime = today.getTime() - dueDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      const outstanding = inv.amount - inv.paidAmount;

      if (diffDays <= 0) return; // Not overdue yet

      const bucket = buckets.find(b => 
        diffDays >= b.minDays && (b.maxDays === null || diffDays <= b.maxDays)
      );

      if (bucket) {
        bucket.amount += outstanding;
        bucket.count += 1;
      }
    });

    return buckets;
  }, []);

  const totalOutstanding = useMemo(() => 
    MOCK_INVOICES.reduce((sum, inv) => 
      (inv.status !== 'paid' && inv.status !== 'void') ? sum + (inv.amount - inv.paidAmount) : sum, 0
    ), []);

  const totalPaid = useMemo(() => 
    MOCK_INVOICES.reduce((sum, inv) => sum + inv.paidAmount, 0), []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Loading System...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={setUser} />;
  }

  return (
    <div className="flex min-h-screen bg-[#E8E2DB] font-sans text-[#2D3436]">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setSelectedCustomerId(null);
        }} 
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />
      
      <div className="flex-1 flex flex-col min-w-0">
        <Header 
          activeTab={activeTab} 
          isMobileMenuOpen={isMobileMenuOpen}
          setIsMobileMenuOpen={setIsMobileMenuOpen}
          onSignOut={() => setUser(null)}
          onExportPDF={handleExportPDF}
          onExportExcel={handleExportExcel}
        />

        <main className="p-6 flex-1 overflow-y-auto min-h-0">
          <div className="max-w-[1400px] mx-auto w-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedCustomerId ? `detail-${selectedCustomerId}` : activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {selectedCustomerId ? (
                  <CustomerDetailView 
                    customerId={selectedCustomerId} 
                    onBack={() => setSelectedCustomerId(null)} 
                  />
                ) : (
                  <>
                    {activeTab === 'dashboard' && <DashboardView agingData={agingData} totalOutstanding={totalOutstanding} totalPaid={totalPaid} />}
                    {activeTab === 'customers' && <CustomersView onViewDetail={setSelectedCustomerId} />}
                    {activeTab === 'balance' && <BalanceView />}
                    {activeTab === 'aging' && <AgingReportView agingData={agingData} />}
                    {activeTab === 'invoices' && <InvoicesView />}
                    {activeTab === 'history' && <HistoryView />}
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}

// --- Views ---

function CustomerDetailView({ customerId, onBack }: { customerId: string, onBack: () => void }) {
  const customer = MOCK_CUSTOMERS.find(c => c.id === customerId);
  const [innerTab, setInnerTab] = useState<'balance' | 'aging' | 'invoices' | 'sales'>('balance');

  if (!customer) return null;

  const categories = [
    "Parts-Cl", "Service", "Machine", "P&E Prime Product", "P&E Product Support", "RI-Comment Product Support"
  ];

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden flex flex-col min-h-[600px]">
      {/* Header */}
      <div className="bg-[#1A3263] text-white p-4 flex items-center gap-4">
        <button 
          onClick={onBack}
          className="p-1.5 hover:bg-white/10 rounded-full transition-all"
        >
          <ChevronLeft size={24} />
        </button>
        <h2 className="text-xl font-bold tracking-tight">Customer Profile</h2>
      </div>

      <div className="p-6 space-y-6">
        {/* Profile Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <DetailField label="Code" value={customer.code} />
          <DetailField label="Name" value={customer.name} className="md:col-span-2" />
          <DetailField label="Region" value={customer.region} />
          
          <DetailField label="Address" value={customer.address} className="md:col-span-3" />
          <DetailField label="Branch" value={customer.branch} />

          <DetailField label="Saleman" value={customer.saleman || 'XXXXXXXXXX XXXXXXXXXXXXXXXXXXXX'} className="md:col-span-2" />
          <DetailField label="Status" value={customer.status === 'active' ? 'ACTIVE' : 'STOPPED'} />
          <DetailField label="Machine Pop" value={customer.machinePop || 'XXXXXXXX'} />

          <DetailField label="Register Date" value={customer.registerDate || '00/00/0000'} />
          <DetailField label="Flag Delete" value={customer.flagDelete || '00/00/0000'} />
        </div>

        {/* Credit Section */}
        <div className="flex flex-wrap items-center gap-8 py-4 border-y border-gray-100">
           <div className="flex items-center gap-4">
             <div className="bg-gray-100 px-6 py-2 rounded-lg border border-gray-200 text-[#1A3263] font-bold shadow-sm">Credit Term</div>
             <span className="text-lg font-black text-gray-400">xxx,xxx,xxx</span>
           </div>
           <div className="flex items-center gap-4">
             <div className="bg-gray-100 px-6 py-2 rounded-lg border border-gray-200 text-[#1A3263] font-bold shadow-sm">Credit Limit</div>
             <span className="text-lg font-black text-gray-400">xxx,xxx,xxx</span>
           </div>
        </div>

        {/* Inner Tabs Navigation */}
        <div className="flex border-b-4 border-[#1A3263] overflow-x-auto">
          <InnerTab 
            label="Customer Balance" 
            active={innerTab === 'balance'} 
            onClick={() => setInnerTab('balance')} 
            activeColor="bg-[#1A3263]"
          />
          <InnerTab 
            label="Aging Report" 
            active={innerTab === 'aging'} 
            onClick={() => setInnerTab('aging')} 
            activeColor="bg-[#1A3263]/80"
          />
          <InnerTab 
            label="Invoice List" 
            active={innerTab === 'invoices'} 
            onClick={() => setInnerTab('invoices')} 
            activeColor="bg-[#1A3263]/70"
          />
          <InnerTab 
            label="Sales History" 
            active={innerTab === 'sales'} 
            onClick={() => setInnerTab('sales')} 
            activeColor="bg-[#1A3263]/60"
          />
        </div>

        {/* Inner Content - Dynamic based on Tab */}
        <div className="pt-4 overflow-x-auto">
           {innerTab === 'balance' && (
             <table className="w-full text-left border-collapse min-w-[600px]">
               <thead>
                 <tr className="bg-gray-50">
                    <th className="px-4 py-2"></th>
                    <th className="px-4 py-2 text-[10px] font-black text-[#1A3263] uppercase text-center border-x border-gray-100">Current</th>
                    <th className="px-4 py-2 text-[10px] font-black text-[#1A3263] uppercase text-center border-r border-gray-100">Overdue</th>
                    <th className="px-4 py-2 text-[10px] font-black text-[#1A3263] uppercase text-center">Total</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-100 border-b">
                 {categories.map((cat) => (
                   <tr key={cat} className="hover:bg-gray-50 transition-colors">
                     <td className="px-6 py-3 text-[11px] font-bold text-gray-700">{cat}</td>
                     <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400">xxx,xxx</td>
                     <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400">xxx,xxx</td>
                     <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400">xxx,xxx</td>
                   </tr>
                 ))}
                 <tr className="bg-gray-50 font-black">
                   <td className="px-6 py-4 text-[12px] text-[#1A3263] text-center uppercase tracking-widest italic">Total</td>
                   <td className="px-4 py-3 text-sm text-center font-mono">xxx,xxx</td>
                   <td className="px-4 py-3 text-sm text-center font-mono">xxx,xxx</td>
                   <td className="px-4 py-3 text-sm text-center font-mono">xxx,xxx</td>
                 </tr>
               </tbody>
             </table>
           )}

           {innerTab === 'aging' && (
             <table className="w-full text-left border-collapse min-w-[1000px]">
               <thead>
                 <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 whitespace-nowrap"></th>
                    {[
                      "Current", "Ov 1-30", "Ov 31-60", "Ov 61-90", "Ov 91-120", 
                      "Ov 121-150", "Ov 151-180", "Ov > 181", "Total"
                    ].map((col, i) => (
                      <th key={col} className={cn(
                        "px-2 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center border-gray-100",
                        i < 8 ? "border-r" : ""
                      )}>
                        {col}
                      </th>
                    ))}
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-100 border-b">
                 {categories.map((cat) => (
                   <tr key={cat} className="hover:bg-gray-50 transition-colors">
                     <td className="px-6 py-3 text-[11px] font-bold text-gray-700 whitespace-nowrap">{cat}</td>
                     {Array.from({ length: 9 }).map((_, i) => (
                       <td key={i} className="px-2 py-3 text-[11px] text-center font-mono text-gray-400 border-r last:border-r-0 border-gray-50">
                         xxx,xxx
                       </td>
                     ))}
                   </tr>
                 ))}
                 <tr className="bg-gray-50 font-black">
                   <td className="px-6 py-4 text-[12px] text-[#1A3263] text-center uppercase tracking-widest italic whitespace-nowrap">Total</td>
                   {Array.from({ length: 9 }).map((_, i) => (
                     <td key={i} className="px-2 py-3 text-[11px] text-center font-mono text-[#1A3263] border-r last:border-r-0 border-gray-100">
                       xxx,xxx
                     </td>
                   ))}
                 </tr>
               </tbody>
             </table>
           )}

           {innerTab === 'invoices' && (
             <div className="flex flex-col gap-8 pb-8">
               {/* Parts-Cl Table */}
               <table className="w-full text-left border-collapse min-w-[800px]">
                 <thead>
                   <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-6 py-3 text-[10px] font-black text-[#1A3263] uppercase">Type of Product</th>
                      <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center border-x border-gray-100">Duedate</th>
                      <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center border-r border-gray-100">DocNo</th>
                      <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center border-r border-gray-100">Docdate</th>
                      <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center">Amount</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-gray-100 border-b">
                   {[
                     { label: "Current" },
                     { label: "Ov 1-30" },
                     { label: "Ov 31-60" },
                     { label: "Ov 61-90" },
                     { label: "Ov > 180" }
                   ].map((row, i) => (
                     <tr key={i} className="hover:bg-gray-50 transition-colors">
                       <td className="px-6 py-3 text-[11px] font-bold text-gray-700">Parts-Cl</td>
                       <td className="px-4 py-3 text-[11px] text-center font-bold text-[#1A3263] border-x border-gray-50 bg-gray-50/30">{row.label}</td>
                       <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400 border-r border-gray-50">xxxxxx</td>
                       <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400 border-r border-gray-50">xx/xx/xxxx</td>
                       <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400">xxx,xxx</td>
                     </tr>
                   ))}
                   <tr className="bg-gray-50 font-black">
                     <td className="px-6 py-4 text-[12px] text-[#1A3263] text-center uppercase tracking-widest italic" colSpan={1}>Total</td>
                     <td className="bg-white"></td>
                     <td className="bg-white"></td>
                     <td className="bg-white"></td>
                     <td className="px-4 py-3 text-[11px] text-center font-mono text-[#1A3263]">xxx,xxx</td>
                   </tr>
                 </tbody>
               </table>

               {/* Service Table */}
               <table className="w-full text-left border-collapse min-w-[800px]">
                 <thead>
                   <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-6 py-3 text-[10px] font-black text-[#1A3263] uppercase">Type of Product</th>
                      <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center border-x border-gray-100">Duedate</th>
                      <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center border-r border-gray-100">DocNo</th>
                      <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center border-r border-gray-100">Docdate</th>
                      <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center">Amount</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-gray-100 border-b">
                   {[
                     { label: "Current" },
                     { label: "Ov 1-30" },
                     { label: "Ov 31-60" },
                     { label: "Ov 61-90" },
                     { label: "Ov > 180" }
                   ].map((row, i) => (
                     <tr key={i} className="hover:bg-gray-50 transition-colors">
                       <td className="px-6 py-3 text-[11px] font-bold text-gray-700">Service</td>
                       <td className="px-4 py-3 text-[11px] text-center font-bold text-[#1A3263] border-x border-gray-50 bg-gray-50/30">{row.label}</td>
                       <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400 border-r border-gray-50">xxxxxx</td>
                       <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400 border-r border-gray-50">xx/xx/xxxx</td>
                       <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400">xxx,xxx</td>
                     </tr>
                   ))}
                   <tr className="bg-gray-50 font-black">
                     <td className="px-6 py-4 text-[12px] text-[#1A3263] text-center uppercase tracking-widest italic" colSpan={1}>Total</td>
                     <td className="bg-white"></td>
                     <td className="bg-white"></td>
                     <td className="bg-white"></td>
                     <td className="px-4 py-3 text-[11px] text-center font-mono text-[#1A3263]">xxx,xxx</td>
                   </tr>
                 </tbody>
               </table>
             </div>
           )}

           {innerTab === 'sales' && (
             <table className="w-full text-left border-collapse min-w-[700px]">
               <thead>
                 <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-6 py-3"></th>
                    <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center border-x border-gray-100">Total Sale 2025</th>
                    <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center border-r border-gray-100">Total Sale 2024</th>
                    <th className="px-4 py-3 text-[10px] font-black text-[#1A3263] uppercase text-center">Total 2023</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-100 border-b">
                 {[
                   "Parts-Cl", "Service", "Machine", "E&T", "P&E Prime Product", "P&E Product Support"
                 ].map((cat) => (
                   <tr key={cat} className="hover:bg-gray-50 transition-colors">
                     <td className="px-6 py-3 text-[11px] font-bold text-gray-700">{cat}</td>
                     <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400 border-x border-gray-50">xxx,xxx</td>
                     <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400 border-r border-gray-50">xxx,xxx</td>
                     <td className="px-4 py-3 text-[11px] text-center font-mono text-gray-400">xxx,xxx</td>
                   </tr>
                 ))}
                 <tr className="bg-gray-50 font-black">
                   <td className="px-6 py-4 text-[12px] text-[#1A3263] text-center uppercase tracking-widest italic">Total</td>
                   <td className="px-4 py-3 text-[11px] text-center font-mono text-[#1A3263] border-x border-gray-100">xxx,xxx</td>
                   <td className="px-4 py-3 text-[11px] text-center font-mono text-[#1A3263] border-r border-gray-100">xxx,xxx</td>
                   <td className="px-4 py-3 text-[11px] text-center font-mono text-[#1A3263]">xxxxxxx</td>
                 </tr>
               </tbody>
             </table>
           )}

           {innerTab !== 'balance' && innerTab !== 'aging' && innerTab !== 'invoices' && innerTab !== 'sales' && (
             <div className="h-40 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-lg bg-gray-50 text-gray-300 font-bold uppercase tracking-widest text-sm">
               {innerTab} Data Segment
             </div>
           )}
        </div>
      </div>
    </div>
  );
}

function DetailField({ label, value, className }: { label: string, value: string, className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 block">{label}</label>
      <div className="px-3 py-2 bg-white border border-gray-300 rounded text-[11px] font-medium text-gray-900 shadow-sm min-h-[34px] flex items-center">
        {value}
      </div>
    </div>
  );
}

function InnerTab({ label, active, onClick, activeColor }: { label: string, active: boolean, onClick: () => void, activeColor: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-8 py-3 text-xs font-bold transition-all border-r border-[#ffffff1a] whitespace-nowrap rounded-t-xl",
        active ? `${activeColor} text-white` : "bg-gray-200 text-[#1A3263] hover:bg-gray-300"
      )}
    >
      {label}
    </button>
  );
}

function DashboardView({ agingData, totalOutstanding, totalPaid }: { agingData: AgingBucket[], totalOutstanding: number, totalPaid: number }) {
  const COLORS = ['#3b82f6', '#6366f1', '#FFC50C', '#ef4444'];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="ยอดค้างชำระทั้งหมด" 
          value={totalOutstanding.toLocaleString()} 
          unit="" 
          trend="+12.4% เทียบกับเดือนก่อน"
          trendColor="text-emerald-600"
        />
        <StatCard 
          title="ยอดที่ชำระแล้ว" 
          value={totalPaid.toLocaleString()} 
          unit="" 
          trend="คิดเป็น 85% ของเป้าหมาย"
          trendColor="text-gray-400"
        />
        <StatCard 
          title="ยอดค้าง (30-60 วัน)" 
          value={agingData[1].amount.toLocaleString()} 
          unit="" 
          trend="ต้องติดตามเป็นพิเศษ"
          trendColor="text-[#FFC50C]"
          isWarning
        />
        <StatCard 
          title="ยอดวิกฤต (>90 วัน)" 
          value={agingData[3].amount.toLocaleString()} 
          unit="" 
          trend="ความเสี่ยงสูง"
          trendColor="text-red-600"
          isCritical
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Aging Summary Chart */}
        <div className="lg:col-span-2 bg-white p-6 border border-gray-200 rounded-lg shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-sm text-gray-900 uppercase tracking-tight">สรุปข้อมูลอายุหนี้แยกตามช่วงเวลา</h3>
            <button className="text-blue-600 text-xs font-bold hover:underline flex items-center gap-1">
              ดูรายงานละเอียด <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10, fontWeight: 600}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10, fontWeight: 600}} dx={-10} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'}}
                />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]} barSize={40}>
                  {agingData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Invoices */}
        <div className="bg-white p-5 border border-gray-200 rounded-lg shadow-sm">
          <h3 className="font-bold text-sm text-gray-900 uppercase tracking-tight mb-5">รายการล่าสุด</h3>
          <div className="space-y-3">
            {MOCK_INVOICES.slice(0, 7).map((inv) => (
              <div key={inv.id} className="flex items-center justify-between p-2.5 hover:bg-gray-50 rounded transition-all cursor-pointer border border-transparent hover:border-gray-200">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-8 h-8 rounded flex items-center justify-center font-bold text-[10px] shrink-0 border",
                    inv.status === 'overdue' ? "bg-red-50 text-red-600 border-red-100" : "bg-blue-50 text-blue-600 border-blue-100"
                  )}>
                    {inv.invoiceNumber.split('-')[1]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#111827] truncate">{inv.invoiceNumber}</p>
                    <p className="text-[10px] text-gray-400 font-medium">{new Date(inv.date).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11px] font-black text-[#111827] font-mono">{inv.amount.toLocaleString()}</p>
                  <p className={cn(
                    "text-[9px] font-bold uppercase tracking-widest",
                    inv.status === 'overdue' ? "text-red-500" : "text-blue-500"
                  )}>{inv.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CustomersView({ onViewDetail }: { onViewDetail: (id: string) => void }) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'stopped'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  const filteredCustomers = useMemo(() => {
    return MOCK_CUSTOMERS.map(c => {
      // Calculate outstanding balance for each customer
      const customerInvoices = MOCK_INVOICES.filter(inv => inv.customerId === c.id && inv.status !== 'paid' && inv.status !== 'void');
      const outstandingBalance = customerInvoices.reduce((sum, inv) => sum + (inv.amount - inv.paidAmount), 0);
      return { ...c, outstandingBalance };
    }).filter(c => {
      const searchStr = search.toLowerCase();
      const matchesSearch = (
        c.code.toLowerCase().includes(searchStr) ||
        c.name.toLowerCase().includes(searchStr) ||
        c.region.toLowerCase().includes(searchStr) ||
        c.branch.toLowerCase().includes(searchStr) ||
        c.status.toLowerCase().includes(searchStr)
      );
      
      const matchesStatus = filterStatus === 'all' || 
                           (filterStatus === 'active' && c.status === 'active') ||
                           (filterStatus === 'stopped' && c.status === 'inactive');
      
      return matchesSearch && matchesStatus;
    });
  }, [search, filterStatus]);

  const paginatedCustomers = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredCustomers.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredCustomers, currentPage]);

  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);

  // Reset to page 1 on filter
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterStatus]);

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden min-h-[500px] flex flex-col">
      <div className="p-4 border-b border-gray-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white">
        <div>
          <h3 className="font-bold text-sm text-[#111827] uppercase tracking-tight">รายชื่อลูกค้าทั้งหมด</h3>
          <p className="text-[11px] text-gray-500 font-medium">จัดการข้อมูลหลักและข้อมูลติดต่อลูกค้า</p>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1.5 p-1 bg-gray-50 rounded-lg border border-gray-200 shrink-0 w-full md:w-auto">
            <button 
              onClick={() => setFilterStatus('all')}
              className={cn(
                "flex-1 md:flex-none px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all duration-200 cursor-pointer shadow-sm",
                filterStatus === 'all' ? "bg-[#1A3263] text-white" : "bg-[#547792] text-white hover:bg-[#1A3263]"
              )}
            >
              ทั้งหมด
            </button>
            <button 
              onClick={() => setFilterStatus('active')}
              className={cn(
                "flex-1 md:flex-none px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all duration-200 cursor-pointer shadow-sm",
                filterStatus === 'active' ? "bg-[#10b981] text-white" : "bg-[#547792] text-white hover:bg-[#10b981]"
              )}
            >
              ปกติ
            </button>
            <button 
              onClick={() => setFilterStatus('stopped')}
              className={cn(
                "flex-1 md:flex-none px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all duration-200 cursor-pointer shadow-sm",
                filterStatus === 'stopped' ? "bg-[#ef4444] text-white" : "bg-[#547792] text-white hover:bg-[#ef4444]"
              )}
            >
              ระงับชั่วคราว
            </button>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input 
                type="text" 
                placeholder="ค้นหาชื่อ, รหัส..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 border border-gray-300 rounded-lg text-[11px] font-bold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
              />
            </div>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F1F5F9] border-b border-gray-200 sticky top-0 z-10">
              <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase tracking-widest border-r border-gray-200 text-center">รหัส</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase tracking-widest border-r border-gray-200 text-center">ชื่อลูกค้า</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase tracking-widest border-r border-gray-200 text-center">ภูมิภาค</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase tracking-widest border-r border-gray-200 text-center">สาขา</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase tracking-widest border-r border-gray-200 text-center">ยอดคงค้าง</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase tracking-widest border-r border-gray-200 text-center">สถานะ</th>
              <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase tracking-widest text-center">รายละเอียด</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {paginatedCustomers.map((customer) => (
              <tr key={customer.id} className="hover:bg-blue-50/50 transition-colors group">
                <td className="px-4 py-3 border-r border-gray-100 text-[11px] font-mono text-gray-600">
                  {customer.code}
                </td>
                <td className="px-4 py-3 border-r border-gray-100">
                  <span className="text-[11px] font-bold text-[#111827]">{customer.name}</span>
                </td>
                <td className="px-4 py-3 border-r border-gray-100 text-[11px] text-gray-600">
                  {customer.region}
                </td>
                <td className="px-4 py-3 border-r border-gray-100 text-[11px] text-gray-600">
                  {customer.branch}
                </td>
                <td className="px-4 py-3 border-r border-gray-100 text-right">
                  <span className="text-[11px] font-black text-[#111827] font-mono">
                    {customer.outstandingBalance.toLocaleString()}
                  </span>
                </td>
                <td className="px-4 py-3 border-r border-gray-100 text-center">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border",
                    customer.status === 'active' ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-gray-50 text-gray-500 border-gray-200"
                  )}>
                    {customer.status === 'active' ? 'Active' : 'Stopped'}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <button 
                    onClick={() => onViewDetail(customer.id)}
                    className="px-4 py-1 bg-[#FFB913] text-[#1A3263] text-[10px] font-black rounded-full hover:opacity-90 transition-all uppercase tracking-tighter shadow-sm"
                  >
                    เปิดดู
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Pagination Controls */}
      <div className="p-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
          Showing {filteredCustomers.length === 0 ? 0 : ((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredCustomers.length)} of {filteredCustomers.length} results
        </p>
        
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="p-1 border border-gray-300 rounded hover:bg-white disabled:opacity-30 transition-all text-[#1A3263]"
            >
              <ChevronLeft size={16} />
            </button>
            
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i + 1)}
                  className={cn(
                    "w-8 h-8 rounded text-[11px] font-black transition-all",
                    currentPage === i + 1 ? "bg-[#1A3263] text-white shadow-md" : "text-gray-400 hover:bg-white hover:text-[#1A3263]"
                  )}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <button 
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="p-1 border border-gray-300 rounded hover:bg-white disabled:opacity-30 transition-all text-[#1A3263] rotate-180"
            >
              <ChevronLeft size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function BalanceView() {
  const customerBalances = useMemo(() => {
    return MOCK_CUSTOMERS.map(c => {
      const invoices = MOCK_INVOICES.filter(i => i.customerId === c.id && i.status !== 'paid' && i.status !== 'void');
      const totalAmount = invoices.reduce((sum, i) => sum + i.amount - i.paidAmount, 0);
      return { ...c, totalBalance: totalAmount, count: invoices.length };
    }).sort((a, b) => b.totalBalance - a.totalBalance);
  }, []);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {customerBalances.slice(0, 4).map((cb, idx) => (
          <div key={cb.id} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn(
                "w-8 h-8 rounded flex items-center justify-center text-xs font-black shrink-0",
                idx === 0 ? "bg-[#1E293B] text-white" : "bg-gray-100 text-gray-500 border border-gray-200"
              )}>
                {idx + 1}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Rank {idx + 1}</p>
                <h4 className="font-bold text-[11px] text-[#111827] truncate">{cb.name}</h4>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-black text-[#111827] font-mono leading-none">{cb.totalBalance.toLocaleString()}</p>
              <p className="text-[9px] text-gray-400 font-bold uppercase">{cb.count} Bills</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-[#F8F9FA]">
          <h3 className="font-bold text-xs text-[#111827] uppercase tracking-widest italic">สรุปยอดรวมคงเหลือรายลูกค้า</h3>
          <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded font-bold border border-blue-100 uppercase">ข้อมูลสด</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F1F5F9] border-b border-gray-200">
                <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase border-r border-gray-200 italic font-serif">บริษัท / ร้านค้า</th>
                <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase border-r border-gray-200 text-center">จำนวนบิลค้าง</th>
                <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase border-r border-gray-200 text-right">ยอดเงินรวม</th>
                <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase border-r border-gray-200 text-right font-serif">วงเงินเครดิต</th>
                <th className="px-4 py-3 text-[10px] font-bold text-gray-600 uppercase text-center">สัดส่วนวงเงิน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {customerBalances.map(cb => (
                <tr key={cb.id} className="hover:bg-blue-50/50 transition-colors">
                  <td className="px-4 py-3 text-[11px] font-bold text-[#111827] border-r border-gray-100">{cb.name}</td>
                  <td className="px-4 py-3 text-[11px] text-center font-mono border-r border-gray-100">{cb.count}</td>
                  <td className="px-4 py-3 text-[11px] font-black text-[#111827] text-right font-mono border-r border-gray-100">{cb.totalBalance.toLocaleString()}</td>
                  <td className="px-4 py-3 text-[11px] text-gray-400 text-right font-mono border-r border-gray-100 italic">500,000</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                       <div className="w-24 bg-gray-100 h-1 rounded-full overflow-hidden border border-gray-200">
                        <div 
                          className={cn("h-full", cb.totalBalance > 100000 ? "bg-red-500" : "bg-emerald-500")} 
                          style={{width: `${Math.min(cb.totalBalance / 2000, 100)}%`}}
                        ></div>
                      </div>
                      <span className="text-[9px] font-black text-gray-400 uppercase w-6">{(cb.totalBalance / 500000 * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AgingReportView({ agingData }: { agingData: AgingBucket[] }) {
  const COLORS = ['#3b82f6', '#6366f1', '#FFC50C', '#ef4444'];

  return (
    <div className="space-y-4 flex flex-col">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pie Chart Card */}
        <div className="bg-white p-6 border border-gray-200 rounded-lg shadow-sm flex flex-col items-center">
          <h3 className="font-bold text-xs text-gray-400 uppercase tracking-widest mb-6 w-full italic">Exposure Distribution</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={agingData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={2}
                  dataKey="amount"
                  stroke="none"
                >
                  {agingData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-2 mt-4">
            {agingData.map((d, i) => (
              <div key={d.label} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-sm" style={{backgroundColor: COLORS[i]}}></div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-tight">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Detailed Breakdown Card */}
        <div className="bg-white p-6 border border-gray-200 rounded-lg shadow-sm">
          <h3 className="font-bold text-xs text-gray-400 uppercase tracking-widest mb-6 italic">Aging Bucket Totals</h3>
          <div className="space-y-5">
            {agingData.map((bucket, idx) => (
              <div key={bucket.label}>
                <div className="flex justify-between items-baseline mb-1.5">
                   <span className="text-[11px] font-bold text-[#111827]">{bucket.label}</span>
                   <span className="text-sm font-black text-[#111827] font-mono">{bucket.amount.toLocaleString()}</span>
                </div>
                <div className="w-full bg-gray-50 h-1.5 rounded-full overflow-hidden border border-gray-100">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(bucket.amount / agingData.reduce((s, b) => s + b.amount, 0)) * 100}%` }}
                    transition={{ duration: 1 }}
                    className="h-full rounded-full" 
                    style={{backgroundColor: COLORS[idx]}}
                  ></motion.div>
                </div>
                <div className="flex justify-between mt-1 text-[9px] font-bold uppercase tracking-wider text-gray-400">
                   <span>{bucket.count} Invoices</span>
                   <span>{Math.round((bucket.amount / agingData.reduce((s, b) => s + b.amount, 0)) * 100)}% weight</span>
                </div>
              </div>
            ))}
            <div className="pt-6 mt-6 border-t border-gray-200">
              <div className="flex justify-between items-center text-[#111827]">
                <span className="text-[11px] font-black uppercase tracking-widest italic">Total Aging Balance</span>
                <span className="text-2xl font-black font-mono tracking-tighter">
                  {agingData.reduce((s, b) => s + b.amount, 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InvoicesView() {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'overdue' | 'paid'>('all');

  const filteredInvoices = useMemo(() => {
    return MOCK_INVOICES.filter(inv => {
      const customer = MOCK_CUSTOMERS.find(c => c.id === inv.customerId);
      const searchStr = search.toLowerCase();
      
      const matchesSearch = (
        inv.invoiceNumber.toLowerCase().includes(searchStr) ||
        (customer?.name.toLowerCase().includes(searchStr)) ||
        inv.status.toLowerCase().includes(searchStr) ||
        inv.amount.toString().includes(searchStr)
      );

      const matchesStatus = filterStatus === 'all' || inv.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [search, filterStatus]);

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden flex flex-col min-h-[500px]">
      <div className="p-4 border-b border-gray-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white sticky top-0 z-20">
        <h3 className="font-bold text-sm text-[#111827] uppercase tracking-widest shrink-0">ทะเบียนติดตามใบแจ้งหนี้</h3>
        
        <div className="flex flex-col md:flex-row items-center gap-3 w-full xl:w-auto">
          {/* Status Buttons */}
          <div className="flex items-center gap-1.5 p-1 bg-gray-50 rounded-lg border border-gray-200 shrink-0 w-full md:w-auto">
            <button 
              onClick={() => setFilterStatus('all')}
              className={cn(
                "flex-1 md:flex-none px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all duration-200 cursor-pointer shadow-sm",
                filterStatus === 'all' ? "bg-[#1A3263] text-white" : "bg-[#547792] text-white hover:bg-[#1A3263]"
              )}
            >
              ทั้งหมด
            </button>
            <button 
              onClick={() => setFilterStatus('pending')}
              className={cn(
                "flex-1 md:flex-none px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all duration-200 cursor-pointer shadow-sm",
                filterStatus === 'pending' ? "bg-[#FFC50C] text-[#1A3263]" : "bg-[#547792] text-white hover:bg-[#FFC50C] hover:text-[#1A3263]"
              )}
            >
              รอชำระ
            </button>
            <button 
              onClick={() => setFilterStatus('overdue')}
              className={cn(
                "flex-1 md:flex-none px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all duration-200 cursor-pointer shadow-sm",
                filterStatus === 'overdue' ? "bg-[#ef4444] text-white" : "bg-[#547792] text-white hover:bg-[#ef4444]"
              )}
            >
              เกินกำหนด
            </button>
            <button 
              onClick={() => setFilterStatus('paid')}
              className={cn(
                "flex-1 md:flex-none px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all duration-200 cursor-pointer shadow-sm",
                filterStatus === 'paid' ? "bg-[#10b981] text-white" : "bg-[#547792] text-white hover:bg-[#10b981]"
              )}
            >
              ชำระแล้ว
            </button>
          </div>

          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input 
              type="text" 
              placeholder="SEARCH..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-gray-300 rounded-lg text-[11px] font-bold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all" 
            />
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F1F5F9] border-b border-gray-200 sticky top-0 z-10">
              <th className="px-4 py-3 text-[10px] font-extrabold text-gray-500 uppercase border-r border-gray-200">Invoice ID</th>
              <th className="px-4 py-3 text-[10px] font-extrabold text-gray-500 uppercase border-r border-gray-200 italic font-serif">Customer Entity</th>
              <th className="px-4 py-3 text-[10px] font-extrabold text-gray-500 uppercase border-r border-gray-200">Date</th>
              <th className="px-4 py-3 text-[10px] font-extrabold text-gray-500 uppercase border-r border-gray-200">Due</th>
              <th className="px-4 py-3 text-[10px] font-extrabold text-gray-500 uppercase border-r border-gray-200 text-right">Statement Amount</th>
              <th className="px-4 py-3 text-[10px] font-extrabold text-gray-500 uppercase border-r border-gray-200">Status</th>
              <th className="px-4 py-3 text-[10px] font-extrabold text-gray-500 uppercase text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredInvoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-blue-50/50 transition-colors group">
                <td className="px-4 py-2.5 font-black text-[#111827] text-[11px] font-mono border-r border-gray-100">{inv.invoiceNumber}</td>
                <td className="px-4 py-2.5 text-[11px] text-gray-700 font-bold border-r border-gray-100">
                  {MOCK_CUSTOMERS.find(c => c.id === inv.customerId)?.name}
                </td>
                <td className="px-4 py-2.5 text-[11px] text-gray-400 font-mono border-r border-gray-100">{new Date(inv.date).toLocaleDateString()}</td>
                <td className="px-4 py-2.5 text-[11px] text-[#111827] font-black font-mono border-r border-gray-100">{new Date(inv.dueDate).toLocaleDateString()}</td>
                <td className="px-4 py-2.5 border-r border-gray-100 text-right bg-slate-50/50">
                  <p className="text-[11px] font-black text-[#111827] font-mono leading-none">{inv.amount.toLocaleString()}</p>
                  <p className="text-[8px] text-gray-400 font-bold uppercase mt-1">Bal: {(inv.amount - inv.paidAmount).toLocaleString()}</p>
                </td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight",
                    inv.status === 'overdue' ? "bg-red-50 text-red-600 border border-red-100" : 
                    inv.status === 'paid' ? "bg-emerald-50 text-emerald-600 border border-emerald-100" :
                    "bg-blue-50 text-blue-600 border border-blue-100"
                  )}>
                    {inv.status === 'overdue' ? 'เกินกำหนด' : inv.status === 'paid' ? 'ชำระแล้ว' : 'รอชำระ'}
                  </span>
                </td>
                <td className="px-6 py-4">
                   <button className="px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50 rounded-lg">เปิดดู</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function HistoryView() {
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden flex flex-col min-h-[500px]">
      <div className="p-4 border-b border-gray-200 bg-[#F8F9FA]">
        <h3 className="font-bold text-sm text-[#111827] uppercase tracking-widest italic">Archived Sale Ledger</h3>
      </div>
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 flex-1 bg-gray-50/50">
        {MOCK_SALES.map((sale) => (
          <div key={sale.id} className="border border-gray-200 rounded bg-white p-4 shadow-sm hover:border-blue-400 transition-all flex flex-col">
            <div className="flex justify-between items-start mb-3">
              <div className="min-w-0">
                <p className="text-[9px] uppercase font-black text-gray-400 tracking-tighter">REF# {sale.id.toUpperCase()}</p>
                <h4 className="font-bold text-[11px] text-[#111827] leading-tight truncate mt-0.5">
                  {MOCK_CUSTOMERS.find(c => c.id === sale.customerId)?.name}
                </h4>
              </div>
              <span className="text-[10px] bg-[#1E293B] text-white px-2 py-0.5 rounded font-mono shrink-0">
                {new Date(sale.date).toLocaleDateString()}
              </span>
            </div>
            <div className="space-y-1.5 mb-4 flex-1">
              {sale.items.map((item, i) => (
                <div key={i} className="flex justify-between text-[10px] border-b border-gray-50 pb-1">
                  <span className="text-gray-500 font-medium italic">x{item.quantity} {item.name}</span>
                  <span className="font-mono font-bold text-[#111827]">{(item.price * item.quantity).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-gray-100 flex justify-between items-center">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Gross Total</span>
              <span className="text-lg font-black text-[#111827] font-mono leading-none tracking-tighter">
                {sale.amount.toLocaleString()}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Reusable Components ---

function StatCard({ 
  title, 
  value, 
  unit, 
  trend, 
  trendColor,
  isWarning,
  isCritical 
}: { 
  title: string, 
  value: string, 
  unit: string, 
  trend: string,
  trendColor: string,
  isWarning?: boolean,
  isCritical?: boolean
}) {
  return (
    <div className={cn(
      "bg-white p-4 border rounded-lg shadow-sm flex flex-col justify-between min-h-[100px]",
      isCritical ? "border-red-100" : "border-[#547792]/20"
    )}>
      <div>
        <div className={cn(
          "text-[11px] font-bold uppercase tracking-wider mb-1",
          isCritical ? "text-red-500" : "text-[#547792]"
        )}>
          {title}
        </div>
        <div className="flex items-baseline gap-1.5 overflow-hidden">
          <h3 className={cn(
            "text-2xl font-black font-mono leading-none tracking-tight truncate",
            isWarning ? "text-[#FFC50C]" : isCritical ? "text-red-600" : "text-gray-900"
          )}>
            {unit}{value}
          </h3>
        </div>
      </div>
      <div>
        <p className={cn("text-[10px] font-bold mt-2 italic flex items-center gap-1", trendColor)}>
          {trend}
        </p>
      </div>
    </div>
  );
}
