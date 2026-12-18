import { useState } from 'react';
import { Check, Copy, Download, Upload, X } from 'lucide-react';
import type { EngineSettings, FarmProfile } from '../types/fga';
import {
  buildNativeFgaExportPayload,
  compileProfileToFga,
  parseFgaStringToWaves,
} from '../utils/fgaCompiler';

interface ExportModalProps {
  isOpen: boolean;
  profile: FarmProfile;
  engineSettings: EngineSettings;
  onClose: () => void;
  onImportWaves: (waves: FarmProfile['waves']) => void;
}

export function ExportModal({
  isOpen,
  profile,
  engineSettings,
  onClose,
  onImportWaves,
}: ExportModalProps) {
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  if (!isOpen) return null;

  const compiled = compileProfileToFga(profile);
  const fullPayload = buildNativeFgaExportPayload(profile, engineSettings);
  const formattedJson = JSON.stringify(fullPayload, null, 2);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(compiled);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([formattedJson], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${profile.id}.fga-config.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const parsed = parseFgaStringToWaves(importText, profile.waves);
    if (!parsed) {
      setImportError('Введите непустую строку команд FGA, например: ab1c4,#,d1e15,#,f1j14');
      return;
    }
    setImportError(null);
    onImportWaves(parsed);
    setImportText('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl bg-[#131B2E] border border-slate-800 p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="export-modal-title" className="text-lg font-semibold text-slate-100">
              Экспорт и импорт конфига FGA
            </h2>
            <p className="text-xs text-slate-400">
              Строка команд для оригинального FGA и полный JSON-профиль для Android-обёртки
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0D1322] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Команда боя (Battle Skill Command)</span>
            <span>{profile.name}</span>
          </div>
          <div className="rounded-xl bg-[#0B101B] border border-slate-800 p-3.5 font-mono text-xs text-[#E5B84B] break-all">
            {compiled || 'Пусто'}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopyCommand}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#E5B84B] text-[#0B101B] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#eec562] cursor-pointer"
            >
              {copiedCmd ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCmd ? 'Код скопирован' : 'Копировать код FGA'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyJson}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D2842] text-slate-100 text-xs font-medium flex items-center justify-center gap-2 hover:bg-[#273659] cursor-pointer"
            >
              {copiedJson ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copiedJson ? 'JSON скопирован' : 'Копировать JSON'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D2842] text-slate-100 text-xs font-medium flex items-center justify-center gap-2 hover:bg-[#273659] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Файл .json</span>
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs text-slate-400">
            Полная структура настроек (включая карты, 10/10/10 и тайминги {engineSettings.region})
          </div>
          <pre className="rounded-xl bg-[#0B101B] border border-slate-800 p-3 font-mono text-[11px] text-slate-300 max-h-36 overflow-y-auto">
            {formattedJson}
          </pre>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100">
              Расшифровать существующий код FGA
            </h3>
            <button
              type="button"
              onClick={() => setImportText('a1f1i14,#,d1g1c4,#,x24d1f1j14')}
              className="text-xs text-[#E5B84B] hover:underline cursor-pointer"
            >
              Вставить пример
            </button>
          </div>

          <textarea
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              setImportError(null);
            }}
            rows={2}
            placeholder="Вставьте строку вида: ab1c4,#,d1e15,#,f1j14"
            className="w-full rounded-xl bg-[#0B101B] border border-slate-800 p-3 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#E5B84B]"
          />

          {importError && <p className="text-xs text-rose-400">{importError}</p>}

          <button
            type="button"
            onClick={handleImport}
            className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#1D2842] hover:bg-[#273659] text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Преобразовать в визуальные волны</span>
          </button>
        </div>
      </div>
    </div>
  );
}
