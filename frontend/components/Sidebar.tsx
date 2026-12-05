import { useState, useRef, useEffect } from 'react';
import { KeyRound, Moon, MoreVertical, Power, Sun, X } from 'lucide-react';
import { Icon, type IconName } from '@ovhcloud/ods-react';
import { getAppVersion } from '../utils/appInfo';
import type { AuthUser } from '../utils/permissions';
import { useTheme } from '../contexts/ThemeContext';
import {
  AppButton,
  AppModal,
  AppModalBody,
  AppModalContent,
  AppModalDescription,
  AppModalHeader,
  AppModalTitle,
} from '../src/ui/components';
import { PanelUpdateModal } from './PanelUpdateModal';
import { apiClient, type PanelUpdateCheck } from '../utils/api';
import { useBodyScrollLock } from '../src/ui/utils/useBodyScrollLock';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout?: () => void;
  onChangePassword?: () => void;
  canManageUsers?: boolean;
  staticLayout?: boolean;
  currentUser?: AuthUser | null;
}

interface UserMenuRowProps {
  currentUserInitial: string;
  currentUserLabel: string;
  isDark: boolean;
  toggleTheme: () => void;
  onChangePassword?: () => void;
  onLogout?: () => void;
}

function UserMenuRow({
  currentUserInitial,
  currentUserLabel,
  isDark,
  toggleTheme,
  onChangePassword,
  onLogout,
}: UserMenuRowProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div className="flex items-center gap-2 px-1 py-0.5">
      <div className="gp-user-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold border-[#324666] bg-[#0f1a2b] text-[var(--color-cyan-400)]">
        {currentUserInitial}
      </div>
      <p
        className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-100"
        title={currentUserLabel}
      >
        {currentUserLabel}
      </p>
      <button
        type="button"
        onClick={toggleTheme}
        className={`cursor-pointer shrink-0 rounded-md p-1 transition-colors ${isDark ? 'text-gray-400 hover:bg-gray-700 hover:text-gray-200' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      </button>
      <div
        ref={ref}
        className="relative shrink-0"
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`cursor-pointer rounded-md p-1 transition-colors ${isDark ? 'text-gray-400 hover:bg-gray-700 hover:text-gray-200' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
          aria-label="User menu"
          aria-haspopup="menu"
          aria-expanded={open}
          title="User menu"
        >
          <MoreVertical className="h-4 w-4" />
        </button>
        {open && (
          <div className={`absolute bottom-full right-0 mb-3 w-44 overflow-hidden rounded-xl border shadow-lg ${isDark ? 'border-white/10 bg-[#0f1a2b]' : 'border-gray-200 bg-white'}`}>
            <button
              type="button"
              onClick={() => { setOpen(false); onChangePassword?.(); }}
              className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-sm font-medium transition-colors ${isDark ? 'text-[#eef4fa] hover:bg-[#1c2e47]' : 'text-gray-800 hover:bg-gray-100'}`}
            >
              <KeyRound className="h-4 w-4 text-[var(--color-cyan-400)]" />
              Change password
            </button>
            <div className={`mx-2 border-t ${isDark ? 'border-white/10' : 'border-gray-200'}`} />
            <button
              type="button"
              onClick={() => { setOpen(false); onLogout?.(); }}
              className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-[#e86180] transition-colors ${isDark ? 'hover:bg-[#291126]' : 'hover:bg-red-50'}`}
            >
              <Power className="h-4 w-4" />
              Log out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function Sidebar({
  activeTab,
  onTabChange,
  onLogout,
  onChangePassword,
  canManageUsers = true,
  staticLayout = false,
  currentUser = null,
}: SidebarProps) {
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [isEasterEggOpen, setIsEasterEggOpen] = useState(false);
  useBodyScrollLock(isAboutModalOpen || isEasterEggOpen);
  const [logoClickCount, setLogoClickCount] = useState(0);
  const [isPanelUpdateOpen, setIsPanelUpdateOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<PanelUpdateCheck | null>(null);
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const layoutClasses = staticLayout ? 'relative h-full' : 'fixed left-0 top-0 h-screen';
  const widthClasses = staticLayout ? 'w-full' : 'w-52';
  const currentUserLabel = currentUser?.username || 'Unknown user';
  const currentUserInitial = currentUserLabel.trim().charAt(0).toUpperCase() || '?';
  const appVersion = getAppVersion();

  useEffect(() => {
    if (!currentUser?.isRoot) return;
    apiClient.checkPanelUpdate()
      .then(setUpdateInfo)
      .catch(() => {});
  }, [currentUser?.isRoot]);

  const menuItems: Array<{ id: string; label: string; iconName: IconName; disabled?: boolean }> = [
    { id: 'game-servers', label: 'Game Servers', iconName: 'game-controller-alt' },
    { id: 'host-status', label: 'Host Status', iconName: 'analysis' },
    { id: 'admin-users', label: 'User Administration', iconName: 'user', disabled: !canManageUsers },
    { id: 'resources', label: 'Resources', iconName: 'book' },
  ];

  return (
    <aside
      className={`${widthClasses} border-r flex flex-col ${layoutClasses} overflow-y-auto ${isDark ? 'border-white/10 bg-[#111827]' : 'border-[#3b2263] bg-[#24133f]'}`}
    >
      <div className={`border-b px-4 py-3 ${isDark ? 'border-white/10' : 'border-white/40'}`}>
        <div className="flex items-center justify-center">
          <img
            src="/zyro-logo.svg"
            alt="Zyro Panel"
            draggable={false}
            className="h-10 w-auto object-contain brightness-0 invert cursor-pointer select-none"
            onClick={() => {
              const next = logoClickCount + 1;
              if (next >= 5) {
                setIsEasterEggOpen(true);
                setLogoClickCount(0);
              } else {
                setLogoClickCount(next);
              }
            }}
          />
        </div>
      </div>

      <nav className="gp-sidebar-nav p-2 flex-1">
        {menuItems.map((item) => {
          const isActive = activeTab === item.id;
          const isDisabled = Boolean(item.disabled);

          return (
            <AppButton
              key={item.id}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                if (isDisabled) return;
                onTabChange(item.id);
              }}
              disabled={isDisabled}
              tone={isActive ? 'secondary' : 'ghost'}
              className={`mb-1 flex w-full items-center justify-start gap-3 rounded-lg px-4 py-3 text-left transition-colors ${
                isDisabled
                  ? isDark ? 'text-gray-600 cursor-not-allowed opacity-60' : 'text-white/30 cursor-not-allowed opacity-60'
                  : isActive
                    ? isDark
                      ? 'border-[var(--gp-primary-300)] bg-[var(--gp-primary-300)] text-[#031126] hover:border-[var(--gp-primary-200)] hover:bg-[var(--gp-primary-200)] hover:text-[#031126]'
                      : 'border-white/20 bg-white/90 text-[#00185e] font-semibold hover:bg-white'
                    : isDark
                      ? 'border-none bg-transparent text-gray-400 hover:bg-gray-800 hover:text-[var(--gp-primary-300)]'
                      : 'border-none bg-transparent text-white/80 hover:bg-white/15 hover:text-white'
              }`}
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                <Icon name={item.iconName} className="text-lg leading-none" />
              </span>
              <span className="text-sm font-medium leading-none">{item.label}</span>
            </AppButton>
          );
        })}
      </nav>

      <div className="gp-sidebar-bottom">
      <div className="border-y bg-transparent px-2 py-2.5 border-white/10">
        <UserMenuRow
          currentUserInitial={currentUserInitial}
          currentUserLabel={currentUserLabel}
          isDark={isDark}
          toggleTheme={toggleTheme}
          onChangePassword={onChangePassword}
          onLogout={onLogout}
        />
      </div>

      <div className="border-t border-white/10 px-3 py-4">
        <a href="mailto:contact_aniket.banerjee@gmail.com" className="flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-gray-300 transition-colors hover:bg-white/5 hover:text-white">
          <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
          Contact Zyro Support
        </a>
      </div>

      <div className="border-t px-3 py-3 border-white/10">
        <div className="mt-2.5 flex flex-nowrap items-center justify-center gap-1.5 whitespace-nowrap text-[10px] text-gray-500">
          {currentUser?.isRoot ? (
            <button
              type="button"
              onClick={() => setIsPanelUpdateOpen(true)}
              className="relative rounded-sm px-1 text-[10px] transition-colors text-gray-500 hover:text-gray-300"
              title={updateInfo?.updateAvailable ? `Update available: v${updateInfo.latestVersion}` : 'Panel update'}
            >
              Zyro Panel v{appVersion}
              {updateInfo?.updateAvailable && (
                <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-orange-400 ring-2 ring-[#000e9c] dark:ring-[#111827]" />
              )}
            </button>
          ) : (
            <span>Zyro Panel v{appVersion}</span>
          )}
          <button
            type="button"
            onClick={() => setIsAboutModalOpen(true)}
            className="rounded-sm px-1 text-[10px] transition-colors text-gray-500 hover:text-gray-300"
          >
            About
          </button>
          <a
            href="mailto:contact_aniket.banerjee@gmail.com"
            className="rounded-sm px-1 text-[10px] transition-colors text-gray-500 hover:text-gray-300"
          >
            Support
          </a>
        </div>
      </div>
      </div>

      <AppModal open={isAboutModalOpen} onOpenChange={setIsAboutModalOpen}>
        <AppModalContent className={`w-full max-w-xl overflow-hidden rounded-2xl border ${isDark ? 'border-white/10 bg-[#0d1524]' : 'border-[#e2e8f0] bg-white'}`}>
          <AppModalHeader className={`border-b p-6 ${isDark ? 'border-white/10 bg-[#101a2d]' : 'border-[#e2e8f0] bg-[#f8fafc]'}`}>
            <AppModalTitle className={`text-2xl font-semibold tracking-tight ${isDark ? 'text-white' : 'text-[#0f172a]'}`}>
              About Zyro Panel
            </AppModalTitle>
            <AppModalDescription className={isDark ? 'text-slate-400' : 'text-[#64748b]'}>
              A game server management platform with a one-time licence.
            </AppModalDescription>
          </AppModalHeader>
          <AppModalBody className="space-y-4 p-6 text-sm leading-6">
            <p className={isDark ? 'text-slate-200' : 'text-slate-700'}>
              Zyro Panel brings game server deployment, administration, and monitoring into one interface.
            </p>
            <p className={isDark ? 'text-slate-300' : 'text-slate-600'}>
              This project is based on OVHcloud Game Panel. Upstream license and attribution notices are retained in the distribution. See the included LICENSE file for licensing details.
            </p>
            <a className="font-medium text-violet-400 hover:text-violet-300" href="mailto:contact_aniket.banerjee@gmail.com">
              Contact Zyro Support
            </a>
          </AppModalBody>
        </AppModalContent>
      </AppModal>

      <PanelUpdateModal
        isOpen={isPanelUpdateOpen}
        onClose={() => setIsPanelUpdateOpen(false)}
        updateInfo={updateInfo}
      />

      <AppModal open={isEasterEggOpen} onOpenChange={setIsEasterEggOpen}>
        <AppModalContent dismissible={false} className="relative z-[61] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-lg p-0">
          <div className="flex justify-end px-3 pt-3 pb-1">
            <button
              type="button"
              onClick={() => setIsEasterEggOpen(false)}
              className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-700 dark:hover:text-white transition-colors"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <AppModalBody className="!overflow-hidden px-6 pb-6 !pt-0">
            <div className="flex flex-col items-center gap-4 text-center">
              <div>
                <AppModalDescription className="text-xl font-bold text-gray-900 dark:text-white">
                  Welcome to Zyro Panel.
                </AppModalDescription>
              </div>
              <img
                src="/zyro-logo.svg"
                alt="Zyro Panel logo"
                draggable={false}
                className="w-full rounded-lg object-contain select-none"
              />
            </div>
          </AppModalBody>
        </AppModalContent>
      </AppModal>
    </aside>
  );
}
