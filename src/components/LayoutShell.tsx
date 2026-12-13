import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Compass,
  FileText,
  FolderPlus,
  GitCompare,
  History,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  User,
  X,
} from 'lucide-react';

export type NavSectionId =
  | 'dashboard'
  | 'new-research'
  | 'discover'
  | 'profiles'
  | 'comparison'
  | 'analysis'
  | 'reports'
  | 'history'
  | 'methodology'
  | 'settings';

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
}

interface LayoutShellProps {
  activeSection: NavSectionId;
  onNavigate: (section: NavSectionId) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  userEmail: string | null;
  userName: string | null;
  isDemoMode: boolean;
  notifications: NotificationItem[];
  onClearNotifications: () => void;
  onToggleAssistant: () => void;
  assistantOpen: boolean;
  activeProjectTitle: string | null;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavSectionId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'new-research', label: 'New Research', icon: FolderPlus },
  { id: 'discover', label: 'Discover Companies', icon: Compass },
  { id: 'profiles', label: 'Company Profiles', icon: Building2 },
  { id: 'comparison', label: 'Company Comparison', icon: GitCompare },
  { id: 'analysis', label: 'Investment Analysis', icon: SlidersHorizontal },
  { id: 'reports', label: 'Research Reports', icon: FileText },
  { id: 'history', label: 'Research History', icon: History },
  { id: 'methodology', label: 'Methodology', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeSection,
  onNavigate,
  searchQuery,
  onSearchChange,
  theme,
  onToggleTheme,
  userEmail,
  userName,
  isDemoMode,
  notifications,
  onClearNotifications,
  onToggleAssistant,
  assistantOpen,
  activeProjectTitle,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleSelectNav = (id: NavSectionId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
          <img
            src="/src/assets/images/investiq_brand_emblem_1797178069309.jpg"
            alt="InvestIQ AI emblem"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <span className="font-display font-bold text-base tracking-tight whitespace-nowrap shrink-0">
            InvestIQ AI
          </span>
        </div>

        <nav aria-label="Main navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
          <div className="font-medium text-slate-700 dark:text-slate-200 truncate">
            {activeProjectTitle || 'No active research dossier'}
          </div>
          <div>
            {isDemoMode
              ? 'Demonstration Mode · Sample Data'
              : 'Live Research · Decision Support'}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[80vw] bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <img
                  src="/src/assets/images/investiq_brand_emblem_1797178069309.jpg"
                  alt="InvestIQ AI emblem"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg object-cover"
                />
                <span className="font-display font-bold text-base">InvestIQ AI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 px-4 lg:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative max-w-md w-full hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="global-company-search" className="sr-only">
                Search discovered companies or industries
              </label>
              <input
                id="global-company-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activeSection !== 'discover' && e.target.value.trim().length > 0) {
                    onNavigate('discover');
                  }
                }}
                placeholder="Search discovered companies, sectors, or countries..."
                className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={onToggleAssistant}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                assistantOpen
                  ? 'bg-cyan-600 border-cyan-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">AI Assistant</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Toggle session notifications"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors relative"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="sr-only">{notifications.length} unread notifications</span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Session notifications"
                  className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-40 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold font-display">Session Activity</h2>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearNotifications}
                        className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                      No recent alerts. Start a discovery run or load Demonstration Mode to inspect activity.
                    </p>
                  ) : (
                    <ul className="space-y-2.5 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <li
                          key={n.id}
                          className="text-xs border-b border-slate-100 dark:border-slate-800 pb-2 last:border-0"
                        >
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {n.title}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                            {n.detail}
                          </div>
                          <div className="text-slate-400 dark:text-slate-500 font-mono mt-1">
                            {n.time}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleSelectNav('settings')}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:border-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              {userEmail ? (
                <img
                  src="/src/assets/images/analyst_avatar_default_1797178068918.jpg"
                  alt="Analyst profile"
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              )}
              <span className="text-xs font-medium hidden md:inline max-w-[140px] truncate">
                {userName || userEmail || 'Sign In'}
              </span>
            </button>
          </div>
        </header>

        {/* Active Viewport */}
        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">
          {isDemoMode && (
            <div className="mb-6 px-4 py-3 rounded-xl border border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-medium">
                <BarChart3 className="w-4 h-4 shrink-0 text-amber-500" />
                <span>
                  Demonstration Mode Active — Displaying pre-loaded sample private companies for evaluation. Not live search output.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleSelectNav('new-research')}
                className="text-amber-700 dark:text-amber-300 font-semibold hover:underline whitespace-nowrap"
              >
                Run Live Research
              </button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};
