import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Send,
  Smile,
  Sparkles,
  X,
} from 'lucide-react';
import {
  InboxConversation,
  InboxMessage,
  unifiedInboxApi,
} from '../../services/unifiedInboxApi';
import { channelLabel, inboxControlClass, tr } from './InboxPrimitives';

const QUICK_EMOJIS = ['👋', '😊', '🙏', '👍', '✅', '🎉', '❤️', '🔥', '📦', '⏰', '📞', '💬'];

interface MessageComposerProps {
  conversation: InboxConversation;
  lastInboundBody?: string;
  replyTo: InboxMessage | null;
  onClearReplyTo: () => void;
  onSend: (message: string) => Promise<void>;
  onSendMedia: (
    file: File,
    caption?: string,
    onProgress?: (percent: number) => void,
  ) => Promise<void>;
  onNote: (message: string) => Promise<void>;
  onTemplateSent?: () => Promise<void> | void;
}

export function MessageComposer({
  conversation,
  lastInboundBody,
  replyTo,
  onClearReplyTo,
  onSend,
  onSendMedia,
  onNote,
  onTemplateSent,
}: MessageComposerProps) {
  const [mode, setMode] = useState<'reply' | 'note'>('reply');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [snippets, setSnippets] = useState<any[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [templateParams, setTemplateParams] = useState<string[]>([]);
  const [templateSending, setTemplateSending] = useState(false);
  const [templateError, setTemplateError] = useState('');

  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    unifiedInboxApi
      .snippets()
      .then((result) => setSnippets(result.data || []))
      .catch(() => setSnippets([]));
  }, [conversation.source_id]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) {
        setEmojiOpen(false);
      }
    };
    if (emojiOpen) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [emojiOpen]);

  const safeDraft = typeof draft === 'string' ? draft : String(draft ?? '');
  const trimmedDraft = safeDraft.trim();
  const replyDisabled = mode === 'reply' && conversation.can_send_freeform === false;
  const canSubmit =
    !sending &&
    !replyDisabled &&
    (mode === 'note' ? Boolean(trimmedDraft) : Boolean(trimmedDraft || pendingFile));

  const submit = async () => {
    if (!canSubmit) return;
    setSending(true);
    setError('');
    try {
      const prefix =
        replyTo && mode === 'reply' && replyTo.body
          ? `> ${replyTo.body.slice(0, 80)}${replyTo.body.length > 80 ? '…' : ''}\n\n`
          : '';
      const text = `${prefix}${trimmedDraft}`.trim();

      if (mode === 'note') {
        await onNote(trimmedDraft);
      } else if (pendingFile) {
        setUploadProgress(0);
        await onSendMedia(pendingFile, text || undefined, (pct) => setUploadProgress(pct));
        setPendingFile(null);
      } else {
        await onSend(text);
      }

      setDraft('');
      setWarnings([]);
      onClearReplyTo();
    } catch (exception: any) {
      setError(
        exception?.response?.data?.message ||
          exception?.message ||
          tr('Message could not be sent.', 'تعذّر إرسال الرسالة.'),
      );
    } finally {
      setSending(false);
      setUploadProgress(null);
    }
  };

  const chooseSnippet = async (id: string) => {
    if (!id) return;
    try {
      const rendered = await unifiedInboxApi.renderSnippet(
        conversation.channel,
        conversation.source_id,
        Number(id),
      );
      const nextBody = rendered?.body ?? rendered?.data?.body ?? '';
      setDraft(typeof nextBody === 'string' ? nextBody : String(nextBody));
      setWarnings(Array.isArray(rendered?.warnings) ? rendered.warnings : []);
    } catch (exception: any) {
      setError(
        exception?.response?.data?.message ||
          tr('Snippet could not be inserted.', 'تعذّر إدراج الرد السريع.'),
      );
    }
  };

  const handleAiSuggest = async () => {
    if (aiLoading) return;
    const sourceText = lastInboundBody?.trim() || conversation.last_message?.trim() || '';
    if (!sourceText) {
      setError(tr('No customer message found to generate a reply.', 'لا توجد رسالة عميل لاقتراح رد.'));
      return;
    }
    setAiLoading(true);
    setError('');
    try {
      const res = await unifiedInboxApi.suggestReply(sourceText, '', 'friendly');
      const suggestion =
        res?.data?.reply ||
        res?.data?.suggestion ||
        res?.data?.suggestions?.[0] ||
        (typeof res?.data === 'string' ? res.data : '');
      if (typeof suggestion === 'string' && suggestion.trim()) {
        setDraft(suggestion);
      } else if (suggestion && typeof suggestion === 'object' && typeof suggestion.text === 'string') {
        setDraft(suggestion.text);
      } else {
        setError(tr('AI did not return a suggestion.', 'لم يُرجع الذكاء الاصطناعي اقتراحًا.'));
      }
    } catch (exception: any) {
      setError(
        exception?.response?.data?.message ||
          tr('AI reply assistant is unavailable right now.', 'مساعد الرد بالذكاء الاصطناعي غير متاح حاليًا.'),
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <footer className="border-t border-[#E5EAF0] bg-white px-4 py-3 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-[10px] border border-[#E5EAF0] bg-[#F8FAFC] p-0.5">
            <button
              type="button"
              onClick={() => setMode('reply')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                mode === 'reply'
                  ? 'bg-white text-[#172033] shadow-2xs'
                  : 'text-[#64748B] hover:text-[#172033]'
              }`}
            >
              {tr('Reply', 'رد')}
            </button>
            <button
              type="button"
              onClick={() => setMode('note')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                mode === 'note'
                  ? 'bg-amber-100 text-[#D97706] shadow-2xs'
                  : 'text-[#64748B] hover:text-[#172033]'
              }`}
            >
              {tr('Internal Note', 'ملاحظة داخلية')}
            </button>
          </div>

          {mode === 'reply' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleAiSuggest()}
                disabled={aiLoading || replyDisabled}
                title={tr('Suggest reply with AI', 'اقتراح رد بالذكاء الاصطناعي')}
                className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-[#E5EAF0] bg-white px-2.5 text-xs font-medium text-[#172033] transition hover:bg-[#F8FAFC] disabled:opacity-45"
              >
                {aiLoading ? (
                  <Loader2 size={13} className="animate-spin text-[#059669]" />
                ) : (
                  <Sparkles size={13} className="text-[#059669]" />
                )}
                <span className="hidden sm:inline">{tr('AI Reply', 'رد ذكي')}</span>
              </button>

              <div className="relative min-w-0 max-w-52">
                <select
                  aria-label={tr('Insert saved reply', 'إدراج رد محفوظ')}
                  defaultValue=""
                  onChange={(event) => {
                    void chooseSnippet(event.target.value);
                    event.currentTarget.value = '';
                  }}
                  className={`${inboxControlClass} h-8 w-full appearance-none pr-7 text-xs`}
                >
                  <option value="">{tr('Saved replies…', 'الردود المحفوظة…')}</option>
                  {snippets.map((snippet) => (
                    <option key={snippet.id} value={snippet.id}>
                      {snippet.category ? `${snippet.category} / ` : ''}
                      {snippet.title}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2 top-2 text-[#64748B]"
                  size={13}
                />
              </div>
            </div>
          )}
        </div>

        {replyDisabled && (
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-[#D97706]">
            <div className="flex items-start gap-2">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{conversation.send_restriction}</span>
            </div>
            {conversation.channel === 'whatsapp' && (
              <button
                type="button"
                onClick={async () => {
                  setTemplateOpen(true);
                  setTemplateError('');
                  if (templates.length === 0) {
                    setTemplatesLoading(true);
                    try {
                      const res = await unifiedInboxApi.whatsappTemplates();
                      const list = Array.isArray(res?.templates)
                        ? res.templates
                        : Array.isArray(res?.data?.data)
                          ? res.data.data
                          : Array.isArray(res?.data)
                            ? res.data
                            : Array.isArray(res)
                              ? res
                              : [];
                      const approved = list.filter(
                        (t: any) => !t.status || String(t.status).toUpperCase() === 'APPROVED',
                      );
                      const usable = approved.length > 0 ? approved : list;
                      setTemplates(usable);
                      if (usable.length > 0) {
                        const first = usable[0];
                        setSelectedTemplateId(Number(first.id));
                        const comps = Array.isArray(first?.components)
                          ? first.components
                          : typeof first?.components === 'string'
                            ? (() => { try { return JSON.parse(first.components); } catch { return []; } })()
                            : [];
                        const bodyComp = Array.isArray(comps)
                          ? comps.find((c: any) => String(c.type).toUpperCase() === 'BODY')
                          : null;
                        const bodyText = String(bodyComp?.text || first?.body?.text || '');
                        const matches = bodyText.match(/\{\{\d+\}\}/g) || [];
                        setTemplateParams(matches.map(() => ''));
                      }
                    } catch {
                      setTemplateError(
                        tr('Could not load WhatsApp templates.', 'تعذر تحميل قوالب واتساب.'),
                      );
                    } finally {
                      setTemplatesLoading(false);
                    }
                  }
                }}
                className="shrink-0 rounded-lg bg-[#059669] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
              >
                {tr('Send WhatsApp template', 'إرسال قالب واتساب')}
              </button>
            )}
          </div>
        )}

        {replyTo && mode === 'reply' && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-[10px] border border-[#E5EAF0] bg-[#F8FAFC] px-3 py-1.5 text-xs">
            <div className="min-w-0 flex-1 truncate text-[#64748B]">
              <span className="font-semibold text-[#172033]">
                {tr('Replying to:', 'ردًا على:')}{' '}
              </span>
              {replyTo.body || tr('Attachment', 'مرفق')}
            </div>
            <button
              type="button"
              onClick={onClearReplyTo}
              className="rounded p-0.5 text-[#64748B] hover:text-[#172033]"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {pendingFile && mode === 'reply' && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-[10px] border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <FileText size={14} className="shrink-0 text-[#059669]" />
              <span className="truncate font-medium text-[#172033]">{pendingFile.name}</span>
              <span className="shrink-0 text-[11px] text-[#64748B]">
                ({Math.max(1, Math.round(pendingFile.size / 1024))} KB)
              </span>
            </div>
            {uploadProgress !== null ? (
              <span className="text-[11px] font-semibold text-[#059669]">{uploadProgress}%</span>
            ) : (
              <button
                type="button"
                onClick={() => setPendingFile(null)}
                className="rounded p-0.5 text-[#64748B] hover:text-[#172033]"
              >
                <X size={13} />
              </button>
            )}
          </div>
        )}

        {warnings.length > 0 && (
          <div className="mb-2 rounded-[10px] bg-amber-50 px-3 py-2 text-[11px] font-medium text-[#D97706]">
            {warnings.join(' · ')}
          </div>
        )}

        {error && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="shrink-0">
              <X size={13} />
            </button>
          </div>
        )}

        <div
          className={`rounded-xl border p-2 transition focus-within:ring-2 ${
            mode === 'note'
              ? 'border-amber-200 bg-amber-50/40 focus-within:ring-amber-200/50'
              : 'border-[#E5EAF0] bg-white focus-within:border-[#059669] focus-within:ring-emerald-500/15'
          }`}
        >
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
            disabled={replyDisabled}
            rows={2}
            placeholder={
              mode === 'reply'
                ? tr(
                    `Write a ${channelLabel(conversation.channel)} reply…`,
                    `اكتب ردًا عبر ${channelLabel(conversation.channel)}…`,
                  )
                : tr('Write an internal note for your team (never sent to customer)…', 'اكتب ملاحظة داخلية لفريقك (لا تُرسل للعميل)…')
            }
            className="max-h-32 min-h-11 w-full resize-none bg-transparent px-1.5 py-1 text-[13.5px] text-[#172033] outline-none placeholder:text-[#64748B] disabled:cursor-not-allowed disabled:opacity-50"
          />

          <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[#E5EAF0]/60 pt-1.5">
            <div className="flex items-center gap-1">
              {mode === 'reply' && (
                <>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setPendingFile(file);
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setPendingFile(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={replyDisabled}
                    onClick={() => imageInputRef.current?.click()}
                    title={tr('Attach image', 'إرفاق صورة')}
                    className="grid h-8 w-8 place-items-center rounded-lg text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#172033] disabled:opacity-40"
                  >
                    <ImageIcon size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={replyDisabled}
                    onClick={() => fileInputRef.current?.click()}
                    title={tr('Attach file', 'إرفاق ملف')}
                    className="grid h-8 w-8 place-items-center rounded-lg text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#172033] disabled:opacity-40"
                  >
                    <Paperclip size={15} />
                  </button>
                </>
              )}

              <div className="relative" ref={emojiRef}>
                <button
                  type="button"
                  disabled={replyDisabled}
                  onClick={() => setEmojiOpen((v) => !v)}
                  title={tr('Insert emoji', 'إدراج رمز تعبيري')}
                  className="grid h-8 w-8 place-items-center rounded-lg text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#172033] disabled:opacity-40"
                >
                  <Smile size={15} />
                </button>
                {emojiOpen && (
                  <div className="absolute bottom-9 left-0 z-30 grid w-48 grid-cols-6 gap-1 rounded-xl border border-[#E5EAF0] bg-white p-2 shadow-lg">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          setDraft((d) => `${d}${emoji}`);
                          setEmojiOpen(false);
                        }}
                        className="grid h-7 w-7 place-items-center rounded-md text-base hover:bg-[#F8FAFC]"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <span className="ml-2 hidden text-[11px] text-[#64748B] sm:inline">
                {tr('Enter to send · Shift + Enter for new line', 'Enter للإرسال · Shift + Enter لسطر جديد')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void submit()}
              disabled={!canSubmit}
              aria-label={mode === 'reply' ? tr('Send reply', 'إرسال الرد') : tr('Save note', 'حفظ الملاحظة')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${
                mode === 'note'
                  ? 'bg-[#D97706] hover:bg-amber-700'
                  : 'bg-[#059669] hover:bg-emerald-700'
              }`}
            >
              {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={13} />}
              <span>{mode === 'note' ? tr('Add Note', 'إضافة ملاحظة') : tr('Send', 'إرسال')}</span>
            </button>
          </div>
        </div>
      </div>

      {templateOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-[#E5EAF0] pb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#172033]">
                  {tr('Send WhatsApp Template', 'إرسال قالب واتساب')}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {tr(
                    `To: ${conversation.external_id || conversation.display_name}`,
                    `إلى: ${conversation.external_id || conversation.display_name}`,
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTemplateOpen(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {templatesLoading ? (
                <div className="flex items-center gap-2 py-6 text-xs text-[#64748B]">
                  <Loader2 size={15} className="animate-spin text-[#059669]" />
                  <span>{tr('Loading approved templates…', 'جاري تحميل القوالب المعتمدة…')}</span>
                </div>
              ) : templates.length === 0 ? (
                <p className="py-4 text-xs text-[#64748B]">
                  {tr('No approved WhatsApp templates found.', 'لا توجد قوالب واتساب معتمدة.')}
                </p>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#172033]">
                      {tr('Select Template', 'اختر القالب')}
                    </label>
                    <select
                      value={selectedTemplateId ?? ''}
                      onChange={(e) => {
                        const nextId = Number(e.target.value);
                        setSelectedTemplateId(nextId);
                        const tpl = templates.find((t) => Number(t.id) === nextId);
                        const comps = Array.isArray(tpl?.components)
                          ? tpl.components
                          : typeof tpl?.components === 'string'
                            ? (() => { try { return JSON.parse(tpl.components); } catch { return []; } })()
                            : [];
                        const bodyComp = Array.isArray(comps)
                          ? comps.find((c: any) => String(c.type).toUpperCase() === 'BODY')
                          : null;
                        const bodyText = String(bodyComp?.text || tpl?.body?.text || '');
                        const matches = bodyText.match(/\{\{\d+\}\}/g) || [];
                        setTemplateParams(matches.map(() => ''));
                      }}
                      className="h-9 w-full rounded-[10px] border border-[#E5EAF0] bg-white px-3 text-xs text-[#172033] outline-none focus:border-[#059669]"
                    >
                      {templates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.name} ({tpl.language || 'en_US'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {(() => {
                    const tpl = templates.find((t) => Number(t.id) === selectedTemplateId);
                    const comps = Array.isArray(tpl?.components)
                      ? tpl.components
                      : typeof tpl?.components === 'string'
                        ? (() => { try { return JSON.parse(tpl.components); } catch { return []; } })()
                        : [];
                    const bodyComp = Array.isArray(comps)
                      ? comps.find((c: any) => String(c.type).toUpperCase() === 'BODY')
                      : null;
                    const bodyText = String(bodyComp?.text || tpl?.body?.text || '');
                    const placeholders = bodyText.match(/\{\{\d+\}\}/g) || [];
                    return (
                      <>
                        {bodyText && (
                          <div className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-3 text-xs whitespace-pre-wrap text-[#172033]">
                            {bodyText}
                          </div>
                        )}
                        {placeholders.map((ph, idx) => (
                          <div key={ph + idx}>
                            <label className="mb-1 block text-xs font-medium text-[#172033]">
                              {tr(`Variable ${ph}`, `المتغير ${ph}`)}
                            </label>
                            <input
                              value={templateParams[idx] ?? ''}
                              onChange={(e) => {
                                const next = [...templateParams];
                                next[idx] = e.target.value;
                                setTemplateParams(next);
                              }}
                              placeholder={tr(`Enter value for ${ph}`, `أدخل قيمة ${ph}`)}
                              className="h-9 w-full rounded-[10px] border border-[#E5EAF0] bg-white px-3 text-xs text-[#172033] outline-none focus:border-[#059669]"
                            />
                          </div>
                        ))}
                      </>
                    );
                  })()}
                </>
              )}

              {templateError && (
                <div className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {templateError}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-[#E5EAF0] pt-3">
              <button
                type="button"
                onClick={() => setTemplateOpen(false)}
                className="rounded-lg border border-[#E5EAF0] bg-white px-3.5 py-2 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
              >
                {tr('Cancel', 'إلغاء')}
              </button>
              <button
                type="button"
                disabled={templateSending || !selectedTemplateId || templates.length === 0}
                onClick={async () => {
                  if (!selectedTemplateId) return;
                  setTemplateSending(true);
                  setTemplateError('');
                  try {
                    await unifiedInboxApi.sendWhatsAppTemplate({
                      template_id: selectedTemplateId,
                      phone:
                        conversation.external_id ||
                        conversation.contact?.phone ||
                        conversation.display_name,
                      conversation_id: conversation.source_id,
                      without_contact: !conversation.contact_id,
                      parameters: templateParams,
                    });
                    setTemplateOpen(false);
                    await onTemplateSent?.();
                  } catch (err: any) {
                    setTemplateError(
                      err?.response?.data?.message ||
                        tr('Failed to send WhatsApp template.', 'فشل إرسال قالب واتساب.'),
                    );
                  } finally {
                    setTemplateSending(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
              >
                {templateSending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                <span>{tr('Send Template', 'إرسال القالب')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
