import { Copy, Plus, Trash2, Check } from 'lucide-react';
import type { FarmProfile } from '../types/fga';
import { compileProfileToFga } from '../utils/fgaCompiler';

interface ProfilesViewProps {
  profiles: FarmProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onOpenBuilder: (id: string) => void;
  onDuplicateProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
  onCreateBlankProfile: () => void;
}

const SYSTEM_COLOR: Record<string, string> = {
  Buster: 'text-rose-400',
  Arts: 'text-sky-400',
  Quick: 'text-emerald-400',
};

export function ProfilesView({
  profiles,
  activeProfileId,
  onSelectProfile,
  onOpenBuilder,
  onDuplicateProfile,
  onDeleteProfile,
  onCreateBlankProfile,
}: ProfilesViewProps) {
  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-800/80 pb-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 text-balance">
            Профили автоматизации фарма
          </h1>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Вместо длинных текстовых строк и вложенных меню каждый профиль хранит состав отряда,
            пошаговую ротацию по трём волнам, правила поиска саппорта и лимит яблок.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateBlankProfile}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E5B84B] text-[#0B101B] text-sm font-semibold hover:bg-[#eec562] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Новый профиль</span>
        </button>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {profiles.map((profile) => {
          const isActive = profile.id === activeProfileId;
          const totalActions = profile.waves.reduce((acc, w) => acc + w.actions.length, 0);
          const compiledCode = compileProfileToFga(profile);

          return (
            <article
              key={profile.id}
              className={`flex flex-col justify-between rounded-2xl p-5 transition-colors border ${
                isActive
                  ? 'bg-[#162038] border-[#E5B84B]/60'
                  : 'bg-[#131B2E] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-base font-semibold text-slate-100 truncate">
                      {profile.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
                      <span className={SYSTEM_COLOR[profile.systemType] ?? 'text-slate-300'}>
                        {profile.systemType}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>3 волны</span>
                      <span aria-hidden="true">·</span>
                      <span>{totalActions} шагов</span>
                      <span aria-hidden="true">·</span>
                      <span>{profile.refill.maxRuns} заходов</span>
                    </div>
                  </div>

                  {isActive && (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#E5B84B] shrink-0"
                      title="Выбранный профиль"
                    >
                      <Check className="w-4 h-4" />
                      <span>Активен</span>
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400 truncate">{profile.questName}</p>

                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  {profile.servants.map((servant) => (
                    <div
                      key={servant.slot}
                      className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-2 flex flex-col items-center text-center gap-1.5"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                        <img
                          src={servant.image}
                          alt={servant.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-200 leading-tight line-clamp-1 w-full">
                        {servant.name}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-[#0B101B] border border-slate-800/80 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 shrink-0">Код FGA</span>
                  <code className="text-xs font-mono text-slate-300 truncate">
                    {compiledCode || 'Пусто'}
                  </code>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-5 mt-4 border-t border-slate-800/70">
                <button
                  type="button"
                  onClick={() => {
                    onSelectProfile(profile.id);
                    onOpenBuilder(profile.id);
                  }}
                  className={`flex-1 min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E5B84B] text-[#0B101B] hover:bg-[#eec562]'
                      : 'bg-[#1D2842] text-slate-100 hover:bg-[#253354]'
                  }`}
                >
                  {isActive ? 'Открыть конструктор' : 'Выбрать и настроить'}
                </button>

                <button
                  type="button"
                  onClick={() => onDuplicateProfile(profile.id)}
                  aria-label="Дублировать профиль"
                  title="Дублировать профиль"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#182238] text-slate-300 hover:text-white hover:bg-[#22304E] transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                </button>

                {profiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(profile.id)}
                    aria-label="Удалить профиль"
                    title="Удалить профиль"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#182238] text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
