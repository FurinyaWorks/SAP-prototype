import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { buildGoldenSpec, PaceConfig } from '../spec/goldenSpec';

interface SpecExportModalProps {
  open: boolean;
  config: PaceConfig;
  onClose: () => void;
}

export const SpecExportModal: React.FC<SpecExportModalProps> = ({ open, config, onClose }) => {
  const [copied, setCopied] = useState(false);

  const jsonText = useMemo(() => JSON.stringify(buildGoldenSpec(config), null, 2), [config]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback textarea copy if clipboard API is restricted inside iframe
      const ta = document.createElement('textarea');
      ta.value = jsonText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sap-golden-spec.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="导出 Golden Spec JSON"
    >
      <div className="flex max-h-[86vh] w-full max-w-[740px] flex-col rounded-2xl border border-slate-600 bg-[#18202b] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-white">Golden Spec JSON 规格导出</h2>
            <p className="text-xs text-slate-400">
              包含色板、四页归一化布局比例、字号/徽章缩放及 PACES 毫秒与缓动参数，可直接迁移回 turtle_layout.mjs 与 juice.lua
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭导出弹窗"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <pre
          className="flex-1 overflow-auto bg-[#0f151d] p-4 text-xs leading-relaxed text-emerald-300 select-text"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {jsonText}
        </pre>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-700 px-5 py-3">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg border border-slate-500 bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-slate-700 whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            {copied ? '已复制到剪贴板' : '一键复制 JSON'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1.5 rounded-lg bg-[#FF7913] px-4 py-2 text-xs font-bold text-white hover:bg-[#ff8a2e] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            下载 sap-golden-spec.json
          </button>
        </div>
      </div>
    </div>
  );
};
