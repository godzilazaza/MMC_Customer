import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Wallet, 
  Clock, 
  FileText, 
  History, 
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Bell,
  Search,
  UserCircle,
  LogOut,
  TrendingUp
} from 'lucide-react';
import { cn } from '../lib/utils';

export type NavItem = 'dashboard' | 'customers' | 'balance' | 'aging' | 'invoices' | 'history';

interface SidebarProps {
  activeTab: NavItem;
  setActiveTab: (tab: NavItem) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

const sidebarItems = [
  { id: 'dashboard', label: 'ภาพรวมระบบ', icon: LayoutDashboard },
  { id: 'customers', label: 'ข้อมูลลูกค้า', icon: Users },
  { id: 'balance', label: 'ยอดคงเหลือลูกค้า', icon: Wallet },
  { id: 'aging', label: 'รายงานอายุหนี้', icon: Clock },
  { id: 'invoices', label: 'รายการอินวอยซ์', icon: FileText },
  { id: 'history', label: 'ประวัติการขาย', icon: History },
];

export function Sidebar({ activeTab, setActiveTab, collapsed, setCollapsed }: SidebarProps) {
  return (
    <motion.div
      initial={false}
      animate={{ width: collapsed ? 80 : 250 }}
      className={cn(
        "h-screen bg-[#1A3263] text-white flex flex-col sticky top-0 border-r border-[#ffffff0a] transition-all duration-300 shadow-2xl z-40 shrink-0 overflow-hidden",
        "hidden md:flex"
      )}
    >
      {!collapsed && (
        <div className="w-full pt-0 pb-0 overflow-hidden">
          <img 
            src="/logo.jpg" 
            alt="CAT Logo" 
            className="w-full h-auto display-block" 
          />
        </div>
      )}
      <div className="p-5 border-b border-[#ffffff1a] flex items-center justify-between overflow-hidden">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 bg-[#FFC50C] rounded-xl flex items-center justify-center shadow-lg shadow-[#FFC50C]/20 shrink-0 transform -rotate-3">
            <TrendingUp className="text-[#1A3263]" size={22} />
          </div>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col min-w-0"
            >
              <span className="font-black tracking-tight uppercase text-[13px] whitespace-nowrap leading-none mb-0.5">
                Wallada P.
              </span>
              <span className="text-[10px] text-white/40 font-bold uppercase tracking-tighter whitespace-nowrap">
                Administrator
              </span>
            </motion.div>
          )}
        </div>
        
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="w-10 h-10 flex items-center justify-center hover:bg-white/10 rounded-xl text-white/60 hover:text-white transition-all group shrink-0"
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          <Menu size={20} />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {sidebarItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id as NavItem)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 rounded transition-all duration-200 group relative",
              activeTab === item.id 
                ? "bg-[#FFC50C] text-[#1A3263] shadow-sm" 
                : "text-white/60 hover:bg-white/5 hover:text-white"
            )}
          >
            <item.icon size={18} className={cn(
              "shrink-0",
              activeTab === item.id ? "text-[#1A3263]" : "text-white/40 group-hover:text-white"
            )} />
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm font-medium whitespace-nowrap"
              >
                {item.label}
              </motion.span>
            )}
            {collapsed && (
              <div className="absolute left-[calc(100%+10px)] px-3 py-1.5 bg-[#1E293B] text-white text-[11px] rounded shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 border border-white/10">
                {item.label}
              </div>
            )}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-[#ffffff1a] opacity-0 pointer-events-none h-0 p-0 overflow-hidden">
        {/* Removed button from bottom */}
      </div>
    </motion.div>
  );
}

export function Header({ activeTab, isMobileMenuOpen, setIsMobileMenuOpen, onSignOut, onExportPDF, onExportExcel }: { 
  activeTab: NavItem, 
  isMobileMenuOpen: boolean, 
  setIsMobileMenuOpen: (o: boolean) => void,
  onSignOut?: () => void,
  onExportPDF?: () => void,
  onExportExcel?: () => void
}) {
  const titleMap: Record<NavItem, string> = {
    dashboard: 'แดชบอร์ดภาพรวม',
    customers: 'ข้อมูลลูกค้า',
    balance: 'ยอดคงเหลือรายลูกหนี้',
    aging: 'รายงานวิเคราะห์อายุหนี้',
    invoices: 'ติดตามรายการอินวอยซ์',
    history: 'ประวัติการขายย้อนหลัง'
  };

  const handleSignOut = () => {
    if (onSignOut) onSignOut();
  };

  return (
    <header className="h-20 bg-white border-b border-[#547792]/20 px-8 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="md:hidden p-2 hover:bg-gray-50 rounded"
        >
          {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <div className="flex flex-col">
          <h1 className="text-xl font-black text-[#1A3263] uppercase tracking-tight leading-none mb-1">
            {titleMap[activeTab]}
          </h1>
          <div className="h-1 w-12 bg-[#FFC50C] rounded-full"></div>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex flex-col items-end hidden md:flex">
          <span className="text-[11px] font-black text-[#1A3263] uppercase tracking-tight">Wallada Prasatkul</span>
          <span className="text-[9px] font-bold text-[#FFC50C] uppercase tracking-[0.2em] -mt-1">BETA VERSION</span>
        </div>
        
        <div className="flex bg-gray-100/80 p-1 rounded-lg border border-gray-200 hidden lg:flex">
          <button 
            onClick={onExportPDF}
            className="px-3 py-1 text-[10px] font-black uppercase text-gray-500 hover:text-[#1A3263] transition-all"
          >
            PDF
          </button>
          <button 
            onClick={onExportExcel}
            className="px-3 py-1 text-[10px] font-black uppercase text-gray-500 hover:text-[#1A3263] transition-all"
          >
            Excel
          </button>
        </div>

        <button 
          onClick={handleSignOut}
          className="bg-[#ef4444] hover:bg-red-600 text-white px-5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-widest transition-all shadow-lg shadow-red-500/20"
        >
          ออกจากระบบ
        </button>
      </div>
    </header>
  );
}
