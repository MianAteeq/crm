import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Facebook,
  Instagram,
  Loader2,
  Plus,
} from 'lucide-react';
import { SocialAccount } from '../../types/socialPlanner';
import { useI18n } from '../../i18n';

export interface TikTokPostingAccountItem {
  id: number;
  name: string;
  connection_state: string;
  direct_post: string;
  draft_upload: string;
  capabilities?: Record<string, string>;
}

export interface TikTokBusinessAccountItem {
  id: number;
  name: string;
  username?: string | null;
  avatar_url?: string | null;
  capabilities?: Record<string, string>;
}

interface TargetAccountsCardProps {
  loading: boolean;
  disabled: boolean;
  channelTab: 'all' | 'facebook' | 'instagram' | 'tiktok';
  setChannelTab: (tab: 'all' | 'facebook' | 'instagram' | 'tiktok') => void;
  accounts: SocialAccount[];
  selectedAccountIds: number[];
  onChangeAccountIds: (ids: number[]) => void;
  tiktokPostingAccounts: TikTokPostingAccountItem[];
  selectedTikTokPostingIds: number[];
  onChangeTikTokPostingIds: (ids: number[]) => void;
  tiktokBusinessAccounts: TikTokBusinessAccountItem[];
  selectedTikTokBusinessIds: number[];
  onChangeTikTokBusinessIds: (ids: number[]) => void;
  tiktokSandbox: boolean;
}

export function TargetAccountsCard({
  loading,
  disabled,
  channelTab,
  setChannelTab,
  accounts,
  selectedAccountIds,
  onChangeAccountIds,
  tiktokPostingAccounts,
  selectedTikTokPostingIds,
  onChangeTikTokPostingIds,
  tiktokBusinessAccounts,
  selectedTikTokBusinessIds,
  onChangeTikTokBusinessIds,
  tiktokSandbox,
}: TargetAccountsCardProps) {
  const fbAccounts = accounts.filter((a) => a.platform === 'facebook');
  const igAccounts = accounts.filter((a) => a.platform === 'instagram');
  const ttTotalCount = tiktokPostingAccounts.length + tiktokBusinessAccounts.length;

  const totalSelected =
    selectedAccountIds.length + selectedTikTokPostingIds.length + selectedTikTokBusinessIds.length;

  const filteredMeta =
    channelTab === 'facebook'
      ? fbAccounts
      : channelTab === 'instagram'
        ? igAccounts
        : channelTab === 'all'
          ? accounts
          : [];

  const handleSelectAll = () => {
    if (disabled) return;
    if (channelTab !== 'tiktok') {
      const validMetaIds = filteredMeta.filter((a) => a.is_active).map((a) => a.id);
      onChangeAccountIds(Array.from(new Set([...selectedAccountIds, ...validMetaIds])));
    }
    if (channelTab === 'all' || channelTab === 'tiktok') {
      const validTtIds = tiktokPostingAccounts
        .filter((t) => t.direct_post === 'available' || t.draft_upload === 'available')
        .map((t) => t.id);
      onChangeTikTokPostingIds(Array.from(new Set([...selectedTikTokPostingIds, ...validTtIds])));
      const validTtBizIds = tiktokBusinessAccounts.map((b) => b.id);
      onChangeTikTokBusinessIds(Array.from(new Set([...selectedTikTokBusinessIds, ...validTtBizIds])));
    }
  };

  const handleClear = () => {
    if (disabled) return;
    onChangeAccountIds([]);
    onChangeTikTokPostingIds([]);
    onChangeTikTokBusinessIds([]);
  };

  const toggleMeta = (acc: SocialAccount) => {
    if (disabled || !acc.is_active) return;
    if (selectedAccountIds.includes(acc.id)) {
      onChangeAccountIds(selectedAccountIds.filter((id) => id !== acc.id));
    } else {
      onChangeAccountIds([...selectedAccountIds, acc.id]);
    }
  };

  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);

  const platforms = [
    { id: 'facebook' as const, label: tr('Facebook', 'فيسبوك'), count: fbAccounts.length },
    { id: 'instagram' as const, label: tr('Instagram', 'إنستغرام'), count: igAccounts.length },
    { id: 'tiktok' as const, label: tr('TikTok', 'تيك توك'), count: ttTotalCount },
  ];

  return (
    <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            {tr('1. Choose accounts', '1. اختيار حسابات النشر')}
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {tr('Select one or more connected accounts to publish this post.', 'اختر حساباً واحداً أو أكثر لنشر هذا المنشور.')}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-md border border-[#E5EAF0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-semibold text-[#172033]">
            {isRtl ? `${totalSelected} محدد` : `${totalSelected} selected`}
          </span>
          {(accounts.length > 0 || ttTotalCount > 0) && (
            <>
              <button
                type="button"
                disabled={disabled}
                onClick={handleSelectAll}
                className="font-semibold text-[#059669] hover:underline disabled:opacity-50"
              >
                {tr('Select all', 'تحديد الكل')}
              </button>
              {totalSelected > 0 && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={handleClear}
                  className="font-medium text-[#64748B] hover:text-[#172033] disabled:opacity-50"
                >
                  {tr('Clear', 'مسح')}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Platform Filter Selector */}
      <div className="grid grid-cols-3 gap-2">
        {platforms.map((p) => {
          const active = channelTab === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setChannelTab(active ? 'all' : p.id)}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-[#059669] bg-emerald-50/70 text-[#172033]'
                  : 'border-[#E5EAF0] bg-white text-[#64748B] hover:border-slate-300 hover:text-[#172033]'
              }`}
            >
              <span className="flex items-center gap-2">
                {p.id === 'facebook' ? (
                  <Facebook size={14} className="text-[#1877F2]" />
                ) : p.id === 'instagram' ? (
                  <Instagram size={14} className="text-[#E4405F]" />
                ) : (
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-[#172033] text-[8px] font-black text-white">
                    TT
                  </span>
                )}
                <span>{p.label}</span>
              </span>
              <span className="rounded-md border border-[#E5EAF0] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-semibold text-[#172033] tabular-nums">
                {p.count}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-xs text-[#64748B]">
          <Loader2 size={15} className="animate-spin text-[#059669]" />
          <span>Loading connected accounts…</span>
        </div>
      ) : accounts.length === 0 && ttTotalCount === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] p-5 text-center">
          <AlertCircle size={20} className="mx-auto text-[#D97706]" />
          <p className="mt-2 text-xs font-semibold text-[#172033]">No social accounts connected</p>
          <p className="mx-auto mt-1 max-w-sm text-[11px] text-[#64748B]">
            Connect your Facebook Pages, Instagram Professional accounts, or TikTok account to start
            publishing.
          </p>
          <Link
            to="/social-planner/accounts"
            className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Plus size={13} />
            <span>Connect Accounts</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMeta.length > 0 && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {filteredMeta.map((acc) => {
                const selected = selectedAccountIds.includes(acc.id);
                const inactive = !acc.is_active;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={disabled || inactive}
                    onClick={() => toggleMeta(acc)}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition ${
                      selected
                        ? 'border-[#059669] bg-emerald-50/40'
                        : 'border-[#E5EAF0] bg-white hover:border-slate-300'
                    } disabled:cursor-not-allowed disabled:opacity-55`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="relative shrink-0">
                        {acc.profile_picture_url ? (
                          <img
                            src={acc.profile_picture_url}
                            alt=""
                            className="h-9 w-9 rounded-full border border-[#E5EAF0] object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5EAF0] bg-[#F8FAFC] text-xs font-semibold text-[#172033]">
                            {acc.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full border border-[#E5EAF0] bg-white">
                          {acc.platform === 'facebook' ? (
                            <Facebook size={9} className="text-[#1877F2]" />
                          ) : (
                            <Instagram size={9} className="text-[#E4405F]" />
                          )}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#172033]">{acc.name}</p>
                        <p className="truncate text-[11px] text-[#64748B]">
                          {acc.username ? `@${acc.username}` : acc.category || acc.account_id}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`grid h-4.5 w-4.5 shrink-0 place-items-center rounded border transition ${
                        selected
                          ? 'border-[#059669] bg-[#059669] text-white'
                          : 'border-[#E5EAF0] bg-white'
                      }`}
                    >
                      {selected && <Check size={11} />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {channelTab !== 'facebook' && channelTab !== 'instagram' && tiktokPostingAccounts.length > 0 && (
            <div className="space-y-2 border-t border-[#E5EAF0] pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#64748B]">
                  TikTok Content Posting
                </span>
                {tiktokSandbox && (
                  <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#D97706]">
                    Sandbox · Private Only
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {tiktokPostingAccounts.map((tt) => {
                  const selected = selectedTikTokPostingIds.includes(tt.id);
                  const canPost =
                    tt.direct_post === 'available' || tt.draft_upload === 'available';
                  return (
                    <button
                      key={tt.id}
                      type="button"
                      disabled={disabled || !canPost}
                      title={
                        canPost ? 'Select TikTok account' : `Unavailable (${tt.connection_state})`
                      }
                      onClick={() =>
                        onChangeTikTokPostingIds(
                          selected
                            ? selectedTikTokPostingIds.filter((id) => id !== tt.id)
                            : [...selectedTikTokPostingIds, tt.id],
                        )
                      }
                      className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#059669] bg-emerald-50/40'
                          : 'border-[#E5EAF0] bg-white hover:border-slate-300'
                      } disabled:cursor-not-allowed disabled:opacity-55`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#172033] text-[10px] font-black text-white">
                          TT
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#172033]">{tt.name}</p>
                          <p className="truncate text-[11px] text-[#64748B]">
                            @{tt.name} · {canPost ? 'Connected' : tt.connection_state}
                          </p>
                        </div>
                      </div>
                      <div
                        className={`grid h-4.5 w-4.5 shrink-0 place-items-center rounded border transition ${
                          selected
                            ? 'border-[#059669] bg-[#059669] text-white'
                            : 'border-[#E5EAF0] bg-white'
                        }`}
                      >
                        {selected && <Check size={11} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {channelTab !== 'facebook' && channelTab !== 'instagram' && tiktokBusinessAccounts.length > 0 && (
            <div className="space-y-2 border-t border-[#E5EAF0] pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#64748B]">
                  TikTok Business Accounts
                </span>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#059669]">
                  Connected
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {tiktokBusinessAccounts.map((ttb) => {
                  const selected = selectedTikTokBusinessIds.includes(ttb.id);
                  return (
                    <button
                      key={`ttb-${ttb.id}`}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        onChangeTikTokBusinessIds(
                          selected
                            ? selectedTikTokBusinessIds.filter((id) => id !== ttb.id)
                            : [...selectedTikTokBusinessIds, ttb.id],
                        )
                      }
                      className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#059669] bg-emerald-50/40'
                          : 'border-[#E5EAF0] bg-white hover:border-slate-300'
                      } disabled:cursor-not-allowed disabled:opacity-55`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="relative shrink-0">
                          {ttb.avatar_url ? (
                            <img
                              src={ttb.avatar_url}
                              alt=""
                              className="h-9 w-9 rounded-full border border-[#E5EAF0] object-cover"
                            />
                          ) : (
                            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#172033] text-xs font-bold text-white">
                              {(ttb.name || 'T').charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span className="absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full border border-[#E5EAF0] bg-[#172033] text-[7px] font-black text-white">
                            TT
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#172033]">{ttb.name}</p>
                          <p className="truncate text-[11px] text-[#64748B]">
                            {ttb.username ? `@${ttb.username}` : 'TikTok Business'} · Business Account
                          </p>
                        </div>
                      </div>
                      <div
                        className={`grid h-4.5 w-4.5 shrink-0 place-items-center rounded border transition ${
                          selected
                            ? 'border-[#059669] bg-[#059669] text-white'
                            : 'border-[#E5EAF0] bg-white'
                        }`}
                      >
                        {selected && <Check size={11} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {channelTab === 'tiktok' && tiktokPostingAccounts.length === 0 && tiktokBusinessAccounts.length === 0 && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] p-4">
              <div>
                <p className="text-xs font-semibold text-[#172033]">No TikTok account connected</p>
                <p className="text-[11px] text-[#64748B]">
                  Connect your TikTok account to publish or send drafts.
                </p>
              </div>
              <Link
                to="/social-planner/accounts"
                className="inline-flex h-8 shrink-0 items-center rounded-lg bg-[#172033] px-3 text-xs font-semibold text-white"
              >
                Connect Account
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
