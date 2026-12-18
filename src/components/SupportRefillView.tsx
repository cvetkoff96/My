import { useState } from 'react';
import { Check, Minus, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { CE_CATALOG, SUPPORT_CATALOG } from '../data/presets';
import type {
  AppleType,
  FarmProfile,
  GameRegion,
  SupportSelectionMode,
} from '../types/fga';
import { AtlasPickerModal } from './AtlasPickerModal';
import { ServantAvatar } from './ServantAvatar';

interface SupportRefillViewProps {
  profile: FarmProfile;
  region: GameRegion;
  onUpdateProfile: (next: FarmProfile) => void;
}

const APPLES: { id: AppleType; label: string; ap: string; accent: string }[] = [
  { id: 'Gold', label: 'Золотые', ap: '100% AP', accent: 'text-amber-300' },
  { id: 'Silver', label: 'Серебряные', ap: '50% AP', accent: 'text-slate-200' },
  { id: 'Bronze', label: 'Бронзовые', ap: '+10 AP', accent: 'text-orange-300' },
  { id: 'Blue', label: 'Синие', ap: '+40 AP', accent: 'text-sky-300' },
  { id: 'None', label: 'Не тратить', ap: 'Только реген', accent: 'text-slate-400' },
];

const SELECTION_MODES: { id: SupportSelectionMode; label: string }[] = [
  { id: 'All', label: 'Все' },
  { id: 'FriendsOnly', label: 'Только друзья' },
  { id: 'FriendsFirst', label: 'Сначала друзья' },
];

export function SupportRefillView({
  profile,
  region,
  onUpdateProfile,
}: SupportRefillViewProps) {
  const { support, refill } = profile;
  const [pickerMode, setPickerMode] = useState<'servant' | 'equip' | null>(null);
  const [customIcons, setCustomIcons] = useState<Record<string, string>>({});

  const updateSupport = (patch: Partial<FarmProfile['support']>) => {
    onUpdateProfile({
      ...profile,
      support: { ...support, ...patch },
    });
  };

  const updateRefill = (patch: Partial<FarmProfile['refill']>) => {
    onUpdateProfile({
      ...profile,
      refill: { ...refill, ...patch },
    });
  };

  const toggleSupportServant = (name: string, classLabel: string) => {
    const current = support.preferredServantsList;
    const exists = current.includes(name);
    let nextList: string[];
    if (exists && current.length > 1) {
      nextList = current.filter((n) => n !== name);
    } else if (!exists) {
      nextList = [...current, name];
    } else {
      nextList = current;
    }
    updateSupport({
      preferredServantsList: nextList,
      preferredServant: nextList[0] ?? name,
      preferredClass: classLabel,
    });
  };

  const toggleCeItem = (ceName: string) => {
    const current = support.ceList;
    const exists = current.includes(ceName);
    let nextList: string[];
    if (exists && current.length > 1) {
      nextList = current.filter((c) => c !== ceName);
    } else if (!exists) {
      nextList = [...current, ceName];
    } else {
      nextList = current;
    }
    updateSupport({
      ceList: nextList,
      ceName: nextList[0] ?? ceName,
    });
  };

  const toggleSkillLevel = (idx: 0 | 1 | 2) => {
    const next = [...support.maxSkillLevels] as [boolean, boolean, boolean];
    next[idx] = !next[idx];
    updateSupport({ maxSkillLevels: next });
  };

  const customSelectedServants = support.preferredServantsList.filter(
    (name) => !SUPPORT_CATALOG.some((c) => c.name === name)
  );
  const customSelectedCes = support.ceList.filter(
    (name) => !CE_CATALOG.some((c) => c.name === name)
  );

  const totalApNeeded = refill.maxRuns * refill.apPerRun;
  const estimatedApples =
    refill.appleType === 'None'
      ? 0
      : refill.appleType === 'Gold'
        ? Math.ceil(totalApNeeded / 140)
        : refill.appleType === 'Silver'
          ? Math.ceil(totalApNeeded / 70)
          : refill.appleType === 'Blue'
            ? Math.ceil(totalApNeeded / 40)
            : Math.ceil(totalApNeeded / 10);

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800/80 pb-5 space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
          Саппорт, фильтры навыков и авто-яблоки
        </h1>
        <p className="text-sm text-slate-400">
          Выбор любых слуг и CE из базы Atlas Academy, проверка 10/10/10 и лимиты AP
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Support & CE Selection */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-2xl bg-[#131B2E] border border-slate-800 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  Приоритет саппорта (можно выбрать несколько)
                </h2>
                <p className="text-xs text-slate-400">
                  Основной: {support.preferredServantsList.join(' -> ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerMode('servant')}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#1D2842] hover:bg-[#273659] text-xs font-medium text-[#E5B84B] inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Найти в базе FGO</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SUPPORT_CATALOG.map((item) => {
                const priorityIdx = support.preferredServantsList.indexOf(item.name);
                const selected = priorityIdx !== -1;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => toggleSupportServant(item.name, item.classLabel)}
                    className={`min-h-[68px] p-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#1A2642] border-[#E5B84B]'
                        : 'bg-[#0D1322] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                      <ServantAvatar src={item.image} alt={item.name} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-100 truncate">
                          {item.name}
                        </span>
                        {selected && (
                          <span className="text-xs font-mono font-semibold text-[#E5B84B] shrink-0">
                            #{priorityIdx + 1}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">{item.note}</div>
                    </div>
                  </button>
                );
              })}

              {customSelectedServants.map((name) => {
                const priorityIdx = support.preferredServantsList.indexOf(name);
                return (
                  <div
                    key={name}
                    className="min-h-[68px] p-3 rounded-xl border bg-[#1A2642] border-[#E5B84B] flex items-center gap-3"
                  >
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                      <ServantAvatar src={customIcons[name] ?? ''} alt={name} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-100 truncate">
                          {name}
                        </span>
                        <span className="text-xs font-mono font-semibold text-[#E5B84B] shrink-0">
                          #{priorityIdx + 1}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">Из базы Atlas Academy</div>
                    </div>
                    {support.preferredServantsList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => toggleSupportServant(name, support.preferredClass)}
                        aria-label={`Удалить ${name}`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Skill level 10/10/10 & Friend Mode filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
              <div className="space-y-2">
                <span className="text-xs text-slate-400 block">
                  Требовать 10-й уровень навыков
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {([0, 1, 2] as const).map((idx) => {
                    const required = support.maxSkillLevels[idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleSkillLevel(idx)}
                        className={`min-h-[42px] rounded-xl border text-xs font-mono font-semibold transition-colors cursor-pointer ${
                          required
                            ? 'bg-[#1D2A4A] border-[#E5B84B] text-[#E5B84B]'
                            : 'bg-[#0D1322] border-slate-800 text-slate-400'
                        }`}
                      >
                        С{idx + 1}: {required ? '10' : 'Любой'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-slate-400 block">Фильтр друзей</span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0D1322] border border-slate-800">
                  {SELECTION_MODES.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => updateSupport({ selectionMode: mode.id })}
                      className={`min-h-[38px] px-2 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap truncate ${
                        support.selectionMode === mode.id
                          ? 'bg-[#E5B84B] text-[#0B101B] font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-3 border-t border-slate-800/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Требуемая Craft Essence (CE)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Выбрано: {support.ceList.join(' -> ')}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPickerMode('equip')}
                    className="min-h-[40px] px-3 rounded-lg bg-[#1D2842] hover:bg-[#273659] text-xs font-medium text-[#E5B84B] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Найти CE</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSupport({ mlbRequired: !support.mlbRequired })}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                      support.mlbRequired
                        ? 'bg-[#1D2A4A] border-[#E5B84B] text-[#E5B84B]'
                        : 'bg-[#0D1322] border-slate-800 text-slate-400'
                    }`}
                  >
                    {support.mlbRequired ? 'Только MLB' : 'Любая копия CE'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CE_CATALOG.map((ce) => {
                  const idx = support.ceList.indexOf(ce.name);
                  const selected = idx !== -1;
                  return (
                    <button
                      key={ce.name}
                      type="button"
                      onClick={() => toggleCeItem(ce.name)}
                      className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-[#1A2642] border-[#E5B84B]'
                          : 'bg-[#0D1322] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate">{ce.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5 truncate">{ce.bonus}</div>
                      </div>
                      {selected && <Check className="w-4 h-4 text-[#E5B84B] shrink-0" />}
                    </button>
                  );
                })}

                {customSelectedCes.map((ceName) => (
                  <div
                    key={ceName}
                    className="min-h-[48px] px-3 py-2 rounded-xl border bg-[#1A2642] border-[#E5B84B] flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-md overflow-hidden bg-slate-800 shrink-0">
                        <ServantAvatar src={customIcons[ceName] ?? ''} alt={ceName} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate">{ceName}</div>
                        <div className="text-[11px] text-slate-400">Из базы FGO</div>
                      </div>
                    </div>
                    {support.ceList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => toggleCeItem(ceName)}
                        aria-label={`Удалить ${ceName}`}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400 block">
                  Обновлений списка до резерва
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateSupport({ maxRefreshes: Math.max(1, support.maxRefreshes - 1) })
                    }
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D1322] border border-slate-800 flex items-center justify-center text-slate-200 hover:bg-[#19243E] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="flex-1 text-center font-mono text-sm font-semibold tabular-nums">
                    {support.maxRefreshes} раз
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSupport({ maxRefreshes: Math.min(20, support.maxRefreshes + 1) })
                    }
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D1322] border border-slate-800 flex items-center justify-center text-slate-200 hover:bg-[#19243E] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-400 block">Если саппорт не найден</label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0D1322] border border-slate-800">
                  <button
                    type="button"
                    onClick={() => updateSupport({ fallbackMode: 'Any' })}
                    className={`min-h-[38px] rounded-lg text-xs font-medium cursor-pointer ${
                      support.fallbackMode === 'Any'
                        ? 'bg-[#E5B84B] text-[#0B101B] font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Взять любого
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSupport({ fallbackMode: 'Manual' })}
                    className={`min-h-[38px] rounded-lg text-xs font-medium cursor-pointer ${
                      support.fallbackMode === 'Manual'
                        ? 'bg-[#E5B84B] text-[#0B101B] font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Пауза и выбор
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={support.autoSendFriendRequest}
              onClick={() =>
                updateSupport({ autoSendFriendRequest: !support.autoSendFriendRequest })
              }
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#0D1322] border border-slate-800 flex items-center justify-between gap-3 text-left hover:border-slate-700 transition-colors cursor-pointer"
            >
              <span className="text-xs sm:text-sm text-slate-200">
                Автоматически отправлять заявку в друзья после боя
              </span>
              <span
                className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  support.autoSendFriendRequest ? 'bg-[#E5B84B]' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-[#0B101B] transition-transform ${
                    support.autoSendFriendRequest ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </section>
        </div>

        {/* Right: Auto-Apple & Safety Limits */}
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-2xl bg-[#131B2E] border border-slate-800 p-5 space-y-5">
            <h2 className="text-base font-semibold text-slate-100">Восполнение AP и лимиты</h2>

            <div className="space-y-2">
              <span className="text-xs text-slate-400 block">Какие яблоки использовать</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {APPLES.map((apple) => {
                  const selected = refill.appleType === apple.id;
                  return (
                    <button
                      key={apple.id}
                      type="button"
                      onClick={() => updateRefill({ appleType: apple.id })}
                      className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#1A2642] border-[#E5B84B]'
                          : 'bg-[#0D1322] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className={`text-xs font-semibold ${apple.accent}`}>{apple.label}</div>
                      <div className="text-[11px] text-slate-400">{apple.ap}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Количество заходов</span>
                <span className="font-mono font-semibold text-slate-100 tabular-nums">
                  {refill.maxRuns} заходов
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={60}
                value={refill.maxRuns}
                onChange={(e) => updateRefill({ maxRuns: Number(e.target.value) })}
                aria-label="Количество заходов"
                className="w-full accent-[#E5B84B] cursor-pointer"
              />

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs text-slate-400">Стоимость квеста (AP)</span>
                <div className="flex items-center gap-1.5">
                  {[20, 30, 40].map((ap) => (
                    <button
                      key={ap}
                      type="button"
                      onClick={() => updateRefill({ apPerRun: ap })}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-mono font-semibold cursor-pointer tabular-nums ${
                        refill.apPerRun === ap
                          ? 'bg-[#E5B84B] text-[#0B101B]'
                          : 'bg-[#0D1322] border border-slate-800 text-slate-300'
                      }`}
                    >
                      {ap}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#0D1322] border border-slate-800 p-3.5 grid grid-cols-2 gap-3 tabular-nums">
                <div>
                  <div className="text-[11px] text-slate-400">Всего энергии</div>
                  <div className="text-base font-semibold text-slate-100 font-mono">
                    {totalApNeeded} AP
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Оценка яблок</div>
                  <div className="text-base font-semibold text-[#E5B84B] font-mono">
                    ~{estimatedApples} шт.
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <ShieldCheck className="w-4 h-4 text-[#E5B84B]" />
                <span>Условия боя и безопасной остановки</span>
              </div>

              {[
                {
                  key: 'targetDangerBoss' as const,
                  label: 'Автоматически целиться в Danger / мини-босса',
                  value: refill.targetDangerBoss,
                },
                {
                  key: 'stopOnInventoryFull' as const,
                  label: 'Остановить при заполнении склада',
                  value: refill.stopOnInventoryFull,
                },
                {
                  key: 'stopOnBondUp' as const,
                  label: 'Остановить при повышении уровня Bond',
                  value: refill.stopOnBondUp,
                },
                {
                  key: 'autoSkipStory' as const,
                  label: 'Пропускать экраны наград и Bond',
                  value: refill.autoSkipStory,
                },
              ].map((toggle) => (
                <button
                  key={toggle.key}
                  type="button"
                  role="switch"
                  aria-checked={toggle.value}
                  onClick={() => updateRefill({ [toggle.key]: !toggle.value })}
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#0D1322] border border-slate-800 flex items-center justify-between gap-3 text-left hover:border-slate-700 transition-colors cursor-pointer"
                >
                  <span className="text-xs sm:text-sm text-slate-200">{toggle.label}</span>
                  <span
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      toggle.value ? 'bg-[#E5B84B]' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-[#0B101B] transition-transform ${
                        toggle.value ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      <AtlasPickerModal
        isOpen={pickerMode !== null}
        mode={pickerMode ?? 'servant'}
        region={region}
        title={
          pickerMode === 'equip'
            ? 'Выбор Craft Essence из базы FGO'
            : 'Выбор саппорта из базы FGO'
        }
        onClose={() => setPickerMode(null)}
        onSelectServant={(detail) => {
          setCustomIcons((prev) => ({ ...prev, [detail.name]: detail.face }));
          if (!support.preferredServantsList.includes(detail.name)) {
            updateSupport({
              preferredServantsList: [...support.preferredServantsList, detail.name],
              preferredServant: detail.name,
              preferredClass: detail.className,
            });
          }
        }}
        onSelectEquip={(equip) => {
          setCustomIcons((prev) => ({ ...prev, [equip.name]: equip.face }));
          if (!support.ceList.includes(equip.name)) {
            updateSupport({
              ceList: [...support.ceList, equip.name],
              ceName: equip.name,
            });
          }
        }}
      />
    </div>
  );
}
