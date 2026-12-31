import { useState } from 'react';
import { List, CheckCheck, ChevronRight, X } from 'lucide-react';
import { InteractiveMenu } from '../types/interactiveMenu';

interface Props {
  menu: InteractiveMenu;
}

export function WhatsAppMenuPreview({ menu }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="bg-slate-900 rounded-[2.2rem] p-3 shadow-xl border-4 border-slate-800 max-w-[330px] mx-auto">
      {/* Phone Notch / Header */}
      <div className="bg-[#075E54] text-white rounded-t-2xl px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-emerald-500/30 flex items-center justify-center text-xs font-bold">
            TB
          </div>
          <div>
            <div className="text-xs font-bold leading-tight">ThrobTech Clinic</div>
            <div className="text-[10px] text-emerald-100">WhatsApp Business</div>
          </div>
        </div>
      </div>

      {/* Chat Body */}
      <div className="bg-[#ECE5DD] min-h-[380px] max-h-[440px] overflow-y-auto p-3 space-y-2.5 relative rounded-b-2xl">
        {menu.welcome_message && (
          <div className="bg-white rounded-xl rounded-tl-none p-2.5 shadow-xs max-w-[90%] text-[11px] text-slate-800">
            <p className="whitespace-pre-wrap">{menu.welcome_message}</p>
            <div className="flex justify-end items-center gap-1 mt-1 text-[9px] text-slate-400">
              <span>10:00</span>
              <CheckCheck size={11} className="text-sky-500" />
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl rounded-tl-none shadow-xs max-w-[92%] overflow-hidden">
          <div className="p-2.5 space-y-1.5">
            {menu.header_text && (
              <div className="text-[11px] font-bold text-slate-900">{menu.header_text}</div>
            )}
            <p className="text-[11px] text-slate-800 whitespace-pre-wrap leading-relaxed">
              {menu.body_text || 'Menu message body will appear here...'}
            </p>
            {menu.footer_text && (
              <div className="text-[10px] text-slate-400 pt-0.5">{menu.footer_text}</div>
            )}
            <div className="flex justify-end items-center gap-1 text-[9px] text-slate-400">
              <span>10:01</span>
              <CheckCheck size={11} className="text-sky-500" />
            </div>
          </div>

          {menu.menu_type === 'list' && (
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="w-full border-t border-slate-100 py-2.5 px-3 text-xs font-semibold text-[#00A884] flex items-center justify-center gap-1.5 hover:bg-emerald-50/40 cursor-pointer"
            >
              <List size={14} />
              <span>{menu.button_label || 'Select Option'}</span>
            </button>
          )}
        </div>

        {menu.menu_type === 'buttons' && (
          <div className="space-y-1.5 max-w-[92%]">
            {(menu.buttons || []).slice(0, 3).map((b, i) => (
              <div
                key={b.option_id || i}
                className="bg-white rounded-xl py-2 px-3 text-center text-xs font-semibold text-[#00A884] shadow-xs"
              >
                {b.title || `Button ${i + 1}`}
              </div>
            ))}
          </div>
        )}

        {/* Interactive List Bottom Sheet */}
        {sheetOpen && menu.menu_type === 'list' && (
          <div className="absolute inset-x-0 bottom-0 top-12 bg-white rounded-t-2xl shadow-2xl border-t border-slate-200 flex flex-col z-10">
            <div className="px-3 py-2.5 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">{menu.button_label || 'Select Option'}</span>
              <button type="button" onClick={() => setSheetOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={15} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {menu.sections.map((sec, sIdx) => (
                <div key={sIdx} className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    {sec.title || `Section ${sIdx + 1}`}
                  </div>
                  <div className="divide-y divide-slate-100">
                    {sec.options.map((opt, oIdx) => (
                      <div key={opt.option_id || oIdx} className="py-1.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-800 truncate">{opt.title || 'Option'}</div>
                          {opt.description && (
                            <div className="text-[10px] text-slate-500 truncate">{opt.description}</div>
                          )}
                        </div>
                        <ChevronRight size={13} className="text-slate-300 shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
