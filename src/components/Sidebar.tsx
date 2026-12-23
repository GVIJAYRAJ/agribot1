import React from 'react';
import {
  LayoutDashboard,
  Gamepad2,
  Sprout,
  Droplets,
  FlaskConical,
  MapPin,
  BarChart3,
  Mail,
  Wifi,
  WifiOff,
  LogOut,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { ConnectionStatus, PageId } from '../types/agribot';

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  esp32Status: ConnectionStatus;
  onOpenEsp32: () => void;
  user: User | null;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'controls', label: 'Robot Controls', icon: Gamepad2 },
  { id: 'sowing', label: 'Seed Sowing', icon: Sprout },
  { id: 'spraying', label: 'Crop Spraying', icon: Droplets },
  { id: 'soil', label: 'Soil Monitoring', icon: FlaskConical },
  { id: 'gps', label: 'GPS Tracking', icon: MapPin },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'gmail', label: 'Gmail Alerts', icon: Mail },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  esp32Status,
  onOpenEsp32,
  user,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const statusLabel =
    esp32Status === 'connected'
      ? 'ESP32 Connected'
      : esp32Status === 'connecting'
      ? 'Connecting...'
      : esp32Status === 'error'
      ? 'Connection Error'
      : 'Connect ESP32';

  const navContent = (
    <div className="flex h-full flex-col text-white">
      <div className="flex items-center justify-between px-5 py-5">
        <button
          type="button"
          onClick={() => {
            onSelectPage('overview');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#228B45] to-[#55B76A] text-white shadow-md">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-white">
            AgriBot
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-[#DDF3DF] hover:bg-white/10 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Main navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectPage(id);
                onCloseMobile();
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-gradient-to-r from-[#228B45] to-[#55B76A] text-white shadow-[0_6px_16px_rgba(34,139,69,0.34)]'
                  : 'text-[#DDF3DF]/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-white/12 p-4">
        <button
          type="button"
          onClick={() => {
            onOpenEsp32();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#DDF3DF]/20 bg-white/10 px-3.5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/15"
        >
          <span className="flex items-center gap-2 truncate">
            {esp32Status === 'connected' ? (
              <Wifi className="h-4 w-4 shrink-0 text-[#55B76A]" />
            ) : (
              <WifiOff className="h-4 w-4 shrink-0 text-[#DDF3DF]/80" />
            )}
            <span className="truncate">{statusLabel}</span>
          </span>
          <span className="text-[11px] text-[#DDF3DF]/75 shrink-0">Setup</span>
        </button>

        {user && (
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">
                {user.displayName || 'Operator'}
              </p>
              <p className="truncate text-[11px] text-[#DDF3DF]/75">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#DDF3DF]/85 transition-colors hover:bg-white/12 hover:text-white"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="glass-sidebar hidden w-64 shrink-0 lg:block lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B2E1B]/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="glass-sidebar relative z-10 h-full w-72 max-w-[82vw] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
