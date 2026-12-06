import { useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, ExternalLink, Mail, X } from 'lucide-react';
import type { GmailEmailDraft } from '../services/gmailService';

interface GmailConfirmModalProps {
  draft: GmailEmailDraft | null;
  userEmail?: string | null;
  onClose: () => void;
  onSent?: () => void;
}

function buildGmailComposeUrl(draft: GmailEmailDraft): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: draft.to,
    su: draft.subject,
    body: draft.body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function GmailConfirmModal({
  draft,
  userEmail,
  onClose,
}: GmailConfirmModalProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCopied(false);
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [draft]);

  if (!draft) return null;

  const gmailComposeUrl = buildGmailComposeUrl(draft);

  async function handleCopyMessage() {
    if (!draft) return;
    const text = `To: ${draft.to}\nSubject: ${draft.subject}\n\n${draft.body}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', 'true');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gmail-confirm-title"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl overflow-hidden my-8">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Mail className="w-4 h-4 text-slate-700 shrink-0" />
            <div className="min-w-0">
              <h2
                id="gmail-confirm-title"
                className="font-display text-base font-semibold text-slate-900 truncate"
              >
                {draft.contextLabel} Sent to Studio
              </h2>
              <p className="text-xs text-slate-500">
                Delivered privately to {draft.to}
                {userEmail ? ` from ${userEmail}` : ''}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="px-4 py-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Your {draft.contextLabel.toLowerCase()} is saved privately for{' '}
              <strong className="font-mono font-medium">{draft.to}</strong>. No extra sign-in is
              needed—optionally click <strong>Open in Gmail</strong> if you also want to email a
              copy.
            </span>
          </div>

          <div className="bg-[#F8F9FA] border border-slate-200 rounded-lg divide-y divide-slate-200 text-xs">
            <div className="px-4 py-2.5 flex items-baseline gap-3">
              <span className="text-slate-400 w-16 shrink-0">To</span>
              <span className="font-mono text-slate-900 break-all">{draft.to}</span>
            </div>
            <div className="px-4 py-2.5 flex items-baseline gap-3">
              <span className="text-slate-400 w-16 shrink-0">Subject</span>
              <span className="font-medium text-slate-900 break-words">{draft.subject}</span>
            </div>
            <div className="px-4 py-3">
              <p className="text-slate-400 mb-1.5">Message Summary</p>
              <pre className="font-sans text-xs text-slate-700 whitespace-pre-wrap break-words leading-relaxed max-h-52 overflow-y-auto">
                {draft.body}
              </pre>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={gmailComposeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open in Gmail</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopyMessage()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Summary</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
