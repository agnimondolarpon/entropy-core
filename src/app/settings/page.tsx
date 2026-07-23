'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useClerk } from '@clerk/nextjs';
import {
  HomeIcon,
  InfoCircleIcon,
  PersonCircleIcon,
  DollarCircleIcon,
  SlidersIcon,
  ConnectorsIcon,
  AndroidRobotIcon,
  AaIcon,
  SoundWaveIcon,
  DeviceIcon,
  ShieldIcon,
  ChainLinkIcon,
  LogOutIcon,
  ChevronRightIcon,
} from '@/components/icons';
import { Toggle } from '@/components/Toggle';
import { AccentPicker } from '@/components/AccentPicker';
import { FontStylePicker } from '@/components/FontStylePicker';
import { LogoutConfirmModal } from '@/components/ChatModals';

interface Settings {
  accentColor: string;
  fontStyle: string;
  hapticsEnabled: boolean;
  voiceEnabled: boolean;
}

interface StorageInfo {
  chatCount: number;
  messageCount: number;
  approxBytes: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function SettingsPage() {
  const router = useRouter();
  const { user } = useUser();
  const { signOut } = useClerk();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then(setSettings)
      .catch(() => {
        /* Falls back to the picker's own defaults if this fails */
      });
    fetch('/api/storage-info')
      .then((r) => r.json())
      .then(setStorageInfo)
      .catch(() => {
        /* Storage card just stays blank on failure — non-critical info */
      });
  }, []);

  useEffect(() => {
    if (user) setDisplayName(user.firstName ?? '');
  }, [user]);

  async function patchSettings(patch: Partial<Settings>) {
    setSettings((prev) => (prev ? { ...prev, ...patch } : prev));
    try {
      await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
    } catch {
      // Optimistic update already applied client-side; a failed save
      // just means it won't survive a refresh, which the user can
      // retry rather than blocking the whole screen on a network blip.
    }
  }

  async function handleSaveName() {
    if (!user || !displayName.trim()) return;
    setSavingName(true);
    try {
      await user.update({ firstName: displayName.trim() });
    } catch {
      // Clerk's own error surface (rate limits, validation) isn't
      // something we need to duplicate here — leaving the field as
      // typed lets the user just try Save again.
    } finally {
      setSavingName(false);
    }
  }

  const email = user?.primaryEmailAddress?.emailAddress ?? '';

  return (
    <main className="min-h-screen pb-10">
      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => router.push('/?newChat=1')}
          aria-label="Go to home (new chat)"
          className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
        >
          <HomeIcon className="h-5 w-5" />
        </button>
        <h1 className="font-serif text-lg font-semibold text-text-primary">
          Settings
        </h1>
        <button
          type="button"
          aria-label="About Entropy Core"
          className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
        >
          <InfoCircleIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-3 px-4">
        {/* Account card */}
        <div className="flex items-center justify-between rounded-2xl bg-base-card px-4 py-3.5">
          <span className="truncate text-[15px] text-text-primary">
            {email}
          </span>
          <span className="rounded-pill bg-text-primary px-3 py-1 text-xs font-medium text-base-bg">
            Free
          </span>
        </div>

        {/* Upgrade promo card */}
        <div className="rounded-2xl bg-base-card px-4 py-4">
          <p className="text-[15px] font-semibold text-text-primary">
            Want more Entropy Core?
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            Upgrade for more usage and capabilities.
          </p>
          <button
            type="button"
            className="mt-3 rounded-pill bg-text-primary px-4 py-2 text-sm font-medium text-base-bg"
          >
            Upgrade
          </button>
        </div>

        {/* Profile + Billing group */}
        <div className="overflow-hidden rounded-2xl bg-base-card">
          <SettingsRow
            Icon={PersonCircleIcon}
            label="Profile"
            onClick={() => setProfileOpen((v) => !v)}
            expanded={profileOpen}
          />
          {profileOpen && (
            <div className="border-t border-base-border px-4 py-3.5">
              <label className="mb-1.5 block text-xs text-text-secondary">
                Display name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="flex-1 rounded-xl bg-base-card-hover px-3.5 py-2 text-[15px] text-text-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveName}
                  disabled={savingName || !displayName.trim()}
                  className="rounded-pill bg-accent px-4 py-2 text-sm font-medium text-accent-fg disabled:opacity-40"
                >
                  Save
                </button>
              </div>
            </div>
          )}
          <div className="border-t border-base-border">
            <SettingsRow
              Icon={DollarCircleIcon}
              label="Billing"
              subtitle="Coming soon"
            />
          </div>
        </div>

        {/* Capabilities + Connectors + Permissions group */}
        <div className="overflow-hidden rounded-2xl bg-base-card">
          <SettingsRow
            Icon={SlidersIcon}
            label="Capabilities"
            subtitle="Coming soon"
          />
          <div className="border-t border-base-border">
            <SettingsRow
              Icon={ConnectorsIcon}
              label="Connectors"
              subtitle="Coming soon"
            />
          </div>
          <div className="border-t border-base-border">
            <SettingsRow
              Icon={AndroidRobotIcon}
              label="Permissions"
              subtitle="Coming soon"
            />
          </div>
        </div>

        {/* Appearance (accent + font style) + Voice group */}
        <div className="overflow-hidden rounded-2xl bg-base-card">
          <SettingsRow
            Icon={AaIcon}
            label="Appearance"
            subtitle={settings ? capitalize(settings.fontStyle) : 'Default'}
            onClick={() => setAppearanceOpen((v) => !v)}
            expanded={appearanceOpen}
          />
          {appearanceOpen && settings && (
            <div className="border-t border-base-border px-4 py-3.5">
              <p className="mb-1 text-xs text-text-secondary">Accent color</p>
              <AccentPicker
                value={settings.accentColor}
                onChange={(hex) => patchSettings({ accentColor: hex })}
              />
              <p className="mb-1 mt-3 text-xs text-text-secondary">
                Font style
              </p>
              <FontStylePicker
                value={settings.fontStyle}
                onChange={(style) => patchSettings({ fontStyle: style })}
              />
            </div>
          )}
          <div className="flex items-center justify-between border-t border-base-border px-4 py-3.5">
            <div className="flex items-center gap-3">
              <SoundWaveIcon className="h-5 w-5 text-text-primary" />
              <span className="text-[15px] text-text-primary">Voice</span>
            </div>
            {settings && (
              <Toggle
                checked={settings.voiceEnabled}
                onChange={(v) => patchSettings({ voiceEnabled: v })}
                label="Voice replies"
              />
            )}
          </div>
        </div>

        {/* Haptic feedback — its own card per spec */}
        <div className="flex items-center justify-between rounded-2xl bg-base-card px-4 py-3.5">
          <div className="flex items-center gap-3">
            <DeviceIcon className="h-5 w-5 text-text-primary" />
            <span className="text-[15px] text-text-primary">
              Haptic feedback
            </span>
          </div>
          {settings && (
            <Toggle
              checked={settings.hapticsEnabled}
              onChange={(v) => patchSettings({ hapticsEnabled: v })}
              label="Haptic feedback"
            />
          )}
        </div>

        {/* Privacy + Shared links group */}
        <div className="overflow-hidden rounded-2xl bg-base-card">
          <SettingsRow
            Icon={ShieldIcon}
            label="Privacy"
            onClick={() => setPrivacyOpen((v) => !v)}
            expanded={privacyOpen}
          />
          {privacyOpen && (
            <div className="border-t border-base-border px-4 py-3.5">
              {storageInfo ? (
                <>
                  <p className="text-sm text-text-secondary">
                    {storageInfo.chatCount} chats ·{' '}
                    {storageInfo.messageCount} messages ·{' '}
                    {formatBytes(storageInfo.approxBytes)} stored
                  </p>
                  <p className="mt-1.5 text-xs text-text-secondary">
                    Entropy Core stores your chats in your account rather
                    than on this device, so there&rsquo;s no fixed storage
                    limit to manage.
                  </p>
                </>
              ) : (
                <p className="text-sm text-text-secondary">Loading…</p>
              )}
            </div>
          )}
          <div className="border-t border-base-border">
            <SettingsRow
              Icon={ChainLinkIcon}
              label="Shared links"
              onClick={() => router.push('/settings/shared-links')}
            />
          </div>
        </div>

        {/* Log out — separated, warning color */}
        <div className="mt-2 overflow-hidden rounded-2xl bg-base-card">
          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-warn"
          >
            <LogOutIcon className="h-5 w-5" />
            <span className="text-[15px] font-medium">Log out</span>
          </button>
        </div>
      </div>

      <LogoutConfirmModal
        open={logoutConfirmOpen}
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={() => signOut({ redirectUrl: '/sign-in' })}
      />
    </main>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

interface SettingsRowProps {
  Icon: (props: React.SVGProps<SVGSVGElement>) => React.JSX.Element;
  label: string;
  subtitle?: string;
  onClick?: () => void;
  expanded?: boolean;
}

function SettingsRow({
  Icon,
  label,
  subtitle,
  onClick,
  expanded,
}: SettingsRowProps) {
  const content = (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <Icon className="h-5 w-5 shrink-0 text-text-primary" />
      <span className="flex-1 text-[15px] text-text-primary">{label}</span>
      {subtitle && (
        <span className="text-xs text-text-secondary">{subtitle}</span>
      )}
      {onClick && (
        <ChevronRightIcon
          className={`h-4 w-4 text-text-secondary transition-transform ${
            expanded ? 'rotate-90' : ''
          }`}
        />
      )}
    </div>
  );

  if (!onClick) return content;

  return (
    <button
      type="button"
      onClick={onClick}
      className="block w-full text-left"
    >
      {content}
    </button>
  );
}
