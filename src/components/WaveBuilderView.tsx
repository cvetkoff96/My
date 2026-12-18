import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Crosshair,
  Flame,
  Pencil,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { CARD_PRIORITY_PRESETS } from '../data/presets';
import type {
  BacklineSlot,
  BattleAction,
  BraveChainMode,
  CardPriorityToken,
  CardType,
  FarmProfile,
  GameRegion,
  MasterSkillSlot,
  NewBattleAction,
  ServantSlotId,
  SkillSlot,
} from '../types/fga';
import {
  CARD_TOKEN_META,
  compileCardPriorityString,
  compileProfileToFga,
  describeActionRu,
  encodeActionToFga,
  encodeWaveToFga,
} from '../utils/fgaCompiler';
import { AtlasPickerModal } from './AtlasPickerModal';
import { ServantAvatar } from './ServantAvatar';

interface WaveBuilderViewProps {
  profile: FarmProfile;
  region: GameRegion;
  onUpdateProfile: (next: FarmProfile) => void;
  onOpenSimulator: () => void;
  onResetProfile: () => void;
}

const CARD_STYLE: Record<CardType, { bg: string; text: string; border: string }> = {
  Buster: {
    bg: 'bg-rose-500/15',
    text: 'text-rose-300',
    border: 'border-rose-500/35',
  },
  Arts: {
    bg: 'bg-sky-500/15',
    text: 'text-sky-300',
    border: 'border-sky-500/35',
  },
  Quick: {
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-300',
    border: 'border-emerald-500/35',
  },
};

const BRAVE_CHAIN_OPTIONS: { id: BraveChainMode; label: string }[] = [
  { id: 'None', label: 'Выкл' },
  { id: 'WithNP', label: 'С NP' },
  { id: 'Avoid', label: 'Избегать' },
  { id: 'Always', label: 'Всегда' },
];

export function WaveBuilderView({
  profile,
  region,
  onUpdateProfile,
  onOpenSimulator,
  onResetProfile,
}: WaveBuilderViewProps) {
  const [activeWaveIndex, setActiveWaveIndex] = useState<0 | 1 | 2>(0);
  const [pendingTargetSkill, setPendingTargetSkill] = useState<{
    kind: 'servant_skill' | 'master_skill';
    servant?: ServantSlotId;
    skill: SkillSlot | MasterSkillSlot;
    label: string;
  } | null>(null);
  const [swapFrontSlot, setSwapFrontSlot] = useState<ServantSlotId>(2);
  const [swapBackSlot, setSwapBackSlot] = useState<BacklineSlot>(4);
  const [showPlugsuitPicker, setShowPlugsuitPicker] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ServantSlotId | null>(null);
  const [atlasPickerSlot, setAtlasPickerSlot] = useState<ServantSlotId | null>(null);
  const [copied, setCopied] = useState(false);

  const activeWave = profile.waves[activeWaveIndex];
  const fullCompiledString = compileProfileToFga(profile);

  const updateActiveWave = (patch: Partial<typeof activeWave>) => {
    const nextWaves = [...profile.waves] as FarmProfile['waves'];
    nextWaves[activeWaveIndex] = {
      ...activeWave,
      ...patch,
    };
    onUpdateProfile({ ...profile, waves: nextWaves });
  };

  const updateActiveWaveActions = (nextActions: BattleAction[]) => {
    updateActiveWave({ actions: nextActions });
  };

  const addAction = (action: NewBattleAction) => {
    const newAction: BattleAction = {
      ...action,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    updateActiveWaveActions([...activeWave.actions, newAction]);
  };

  const handleSkillPress = (servant: ServantSlotId, skill: SkillSlot) => {
    const servantInfo = profile.servants[servant - 1];
    const needsTarget = servantInfo.needsTarget[skill - 1];
    const skillLabel = `${servantInfo.name}: ${servantInfo.skills[skill - 1]}`;

    if (needsTarget) {
      setPendingTargetSkill({
        kind: 'servant_skill',
        servant,
        skill,
        label: skillLabel,
      });
      setShowPlugsuitPicker(false);
      return;
    }

    addAction({
      kind: 'servant_skill',
      servant,
      skill,
    });
  };

  const handleMasterSkillPress = (skill: MasterSkillSlot) => {
    if (skill === 3) {
      setShowPlugsuitPicker((prev) => !prev);
      setPendingTargetSkill(null);
      return;
    }
    if (skill === 1 || skill === 2) {
      setPendingTargetSkill({
        kind: 'master_skill',
        skill,
        label: `${profile.mysticCode}: Навык ${skill}`,
      });
      setShowPlugsuitPicker(false);
    }
  };

  const confirmTargetedSkill = (target?: ServantSlotId) => {
    if (!pendingTargetSkill) return;
    if (pendingTargetSkill.kind === 'servant_skill' && pendingTargetSkill.servant) {
      addAction({
        kind: 'servant_skill',
        servant: pendingTargetSkill.servant,
        skill: pendingTargetSkill.skill as SkillSlot,
        target,
      });
    } else if (pendingTargetSkill.kind === 'master_skill') {
      addAction({
        kind: 'master_skill',
        skill: pendingTargetSkill.skill as MasterSkillSlot,
        target,
      });
    }
    setPendingTargetSkill(null);
  };

  const moveAction = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= activeWave.actions.length) return;
    const next = [...activeWave.actions];
    const temp = next[index];
    next[index] = next[targetIdx];
    next[targetIdx] = temp;
    updateActiveWaveActions(next);
  };

  const removeAction = (index: number) => {
    updateActiveWaveActions(activeWave.actions.filter((_, idx) => idx !== index));
  };

  const setEnemyTarget = (enemy?: 1 | 2 | 3) => {
    updateActiveWave({
      targetEnemy: activeWave.targetEnemy === enemy ? undefined : enemy,
    });
  };

  const moveCardToken = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= activeWave.cardPriority.length) return;
    const next = [...activeWave.cardPriority];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    updateActiveWave({ cardPriority: next });
  };

  const applyCardPresetToWave = (tokens: CardPriorityToken[]) => {
    updateActiveWave({ cardPriority: [...tokens] });
  };

  const updateServantSlot = (
    slot: ServantSlotId,
    patch: Partial<FarmProfile['servants'][number]>
  ) => {
    const nextServants = [...profile.servants] as FarmProfile['servants'];
    nextServants[slot - 1] = { ...nextServants[slot - 1], ...patch };
    onUpdateProfile({ ...profile, servants: nextServants });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(fullCompiledString);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile header bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-slate-800/80 pb-5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Визуальный редактор боя</span>
            <span aria-hidden="true">·</span>
            <span>{profile.systemType} система</span>
            <span aria-hidden="true">·</span>
            <span>{profile.mysticCode}</span>
          </div>
          <input
            type="text"
            value={profile.name}
            onChange={(e) => onUpdateProfile({ ...profile, name: e.target.value })}
            aria-label="Название профиля"
            className="w-full max-w-xl bg-transparent text-xl sm:text-2xl font-semibold text-slate-50 focus:outline-none focus:ring-2 focus:ring-[#E5B84B]/50 rounded-lg px-1 -ml-1"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onResetProfile}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#162038] text-slate-300 hover:text-white hover:bg-[#1E2B4B] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Сбросить</span>
          </button>

          <button
            type="button"
            onClick={onOpenSimulator}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#E5B84B] text-[#0B101B] hover:bg-[#eec562] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Проверить в симуляторе</span>
          </button>
        </div>
      </div>

      {/* Wave Switcher & Enemy Target */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Выбор волны"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#131B2E] border border-slate-800 w-full sm:w-auto sm:min-w-[340px]"
        >
          {([0, 1, 2] as const).map((idx) => {
            const waveNum = idx + 1;
            const count = profile.waves[idx].actions.length;
            const active = activeWaveIndex === idx;
            return (
              <button
                key={waveNum}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setActiveWaveIndex(idx);
                  setPendingTargetSkill(null);
                  setShowPlugsuitPicker(false);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  active
                    ? 'bg-[#E5B84B] text-[#0B101B]'
                    : 'text-slate-300 hover:text-white hover:bg-[#1A2540]'
                }`}
              >
                Волна {waveNum} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 mr-1">
            <Crosshair className="w-3.5 h-3.5" />
            <span>Приоритет цели:</span>
          </span>
          {([1, 2, 3] as const).map((enemyIdx) => {
            const selected = activeWave.targetEnemy === enemyIdx;
            return (
              <button
                key={enemyIdx}
                type="button"
                onClick={() => setEnemyTarget(enemyIdx)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  selected
                    ? 'bg-[#1D2A4A] border-[#E5B84B] text-[#E5B84B]'
                    : 'bg-[#131B2E] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Враг {enemyIdx}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 12-col split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Visual Servant Pad + Master Skills + Turn 4+ Spam */}
        <div className="lg:col-span-7 space-y-5">
          {pendingTargetSkill && (
            <div className="rounded-2xl bg-[#1A2642] border border-[#E5B84B]/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-100">
                  Выберите цель для: <span className="text-[#E5B84B]">{pendingTargetSkill.label}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setPendingTargetSkill(null)}
                  className="text-xs text-slate-400 hover:text-white px-2 py-1 cursor-pointer"
                >
                  Отмена
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {profile.servants.map((s) => (
                  <button
                    key={s.slot}
                    type="button"
                    onClick={() => confirmTargetedSkill(s.slot)}
                    className="min-h-[48px] px-3 py-2 rounded-xl bg-[#0F172A] hover:bg-[#E5B84B] hover:text-[#0B101B] border border-slate-700 hover:border-[#E5B84B] text-left transition-colors cursor-pointer group"
                  >
                    <div className="text-[11px] opacity-75">Слот {s.slot}</div>
                    <div className="text-xs font-semibold truncate">{s.name}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3 Servants */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-200">
              Нажмите на навык или Фантазм, чтобы добавить шаг в Волну {activeWaveIndex + 1}
            </h2>

            <div className="space-y-3">
              {profile.servants.map((servant) => {
                const cardStyle = CARD_STYLE[servant.cardType];
                const isEditing = editingSlot === servant.slot;

                return (
                  <div
                    key={servant.slot}
                    className="rounded-2xl bg-[#131B2E] border border-slate-800 p-4 space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-800 shrink-0 border border-slate-700/80">
                          <ServantAvatar src={servant.image} alt={servant.name} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-slate-400">
                            <span>Слот {servant.slot}</span>
                            <span aria-hidden="true">·</span>
                            <span className={cardStyle.text}>{servant.cardType}</span>
                          </div>
                          <h3 className="text-sm sm:text-base font-semibold text-slate-100 truncate">
                            {servant.name}
                          </h3>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setAtlasPickerSlot(servant.slot)}
                          aria-label={`Выбрать слугу из базы FGO для слота ${servant.slot}`}
                          title="Выбрать реального слугу из базы Atlas Academy"
                          className="min-h-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-xl border bg-[#0D1322] border-slate-800 text-slate-300 hover:text-[#E5B84B] hover:border-[#E5B84B]/50 transition-colors cursor-pointer text-xs font-medium whitespace-nowrap"
                        >
                          <Search className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">База FGO</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingSlot(isEditing ? null : servant.slot)}
                          aria-label={`Настроить слот ${servant.slot}`}
                          title="Настроить имя, навыки и спам"
                          className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                            isEditing
                              ? 'bg-[#1D2A4A] border-[#E5B84B] text-[#E5B84B]'
                              : 'bg-[#0D1322] border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => addAction({ kind: 'np', servant: servant.slot })}
                          className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-semibold transition-all active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${cardStyle.bg} ${cardStyle.text} ${cardStyle.border} hover:brightness-110`}
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>+ NP {servant.slot}</span>
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="rounded-xl bg-[#0D1322] border border-slate-700/80 p-3 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400 block">Имя слуги</label>
                            <input
                              type="text"
                              value={servant.name}
                              onChange={(e) =>
                                updateServantSlot(servant.slot, { name: e.target.value })
                              }
                              className="w-full min-h-[38px] rounded-lg bg-[#131B2E] border border-slate-700 px-2.5 text-xs text-slate-100 focus:outline-none focus:border-[#E5B84B]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400 block">Тип NP / карт</label>
                            <div className="grid grid-cols-3 gap-1">
                              {(['Buster', 'Arts', 'Quick'] as const).map((ct) => (
                                <button
                                  key={ct}
                                  type="button"
                                  onClick={() => updateServantSlot(servant.slot, { cardType: ct })}
                                  className={`min-h-[38px] rounded-lg text-xs font-medium cursor-pointer ${
                                    servant.cardType === ct
                                      ? 'bg-[#E5B84B] text-[#0B101B] font-semibold'
                                      : 'bg-[#131B2E] text-slate-300 border border-slate-700'
                                  }`}
                                >
                                  {ct}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          {([0, 1, 2] as const).map((sIdx) => (
                            <div key={sIdx} className="space-y-1">
                              <input
                                type="text"
                                value={servant.skills[sIdx]}
                                onChange={(e) => {
                                  const nextSkills = [...servant.skills] as [string, string, string];
                                  nextSkills[sIdx] = e.target.value;
                                  updateServantSlot(servant.slot, { skills: nextSkills });
                                }}
                                aria-label={`Название навыка ${sIdx + 1}`}
                                className="w-full min-h-[34px] rounded-lg bg-[#131B2E] border border-slate-700 px-2 text-[11px] text-slate-100 focus:outline-none focus:border-[#E5B84B]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextTargets = [...servant.needsTarget] as [
                                    boolean,
                                    boolean,
                                    boolean,
                                  ];
                                  nextTargets[sIdx] = !nextTargets[sIdx];
                                  updateServantSlot(servant.slot, { needsTarget: nextTargets });
                                }}
                                className={`w-full py-1 rounded text-[10px] font-medium cursor-pointer ${
                                  servant.needsTarget[sIdx]
                                    ? 'bg-[#1D2A4A] text-[#E5B84B]'
                                    : 'bg-[#131B2E] text-slate-500'
                                }`}
                              >
                                {servant.needsTarget[sIdx] ? 'С целью' : 'Без цели'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                      {([1, 2, 3] as const).map((skillIdx) => {
                        const skillTitle = servant.skills[skillIdx - 1];
                        const isTargeted = servant.needsTarget[skillIdx - 1];
                        return (
                          <button
                            key={skillIdx}
                            type="button"
                            onClick={() => handleSkillPress(servant.slot, skillIdx)}
                            className="min-h-[48px] px-3 py-2 rounded-xl bg-[#0D1322] hover:bg-[#1B2642] border border-slate-800 hover:border-slate-600 text-left transition-colors active:scale-[0.98] cursor-pointer flex flex-col justify-center"
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
                              <span>Навык {skillIdx}</span>
                              {isTargeted && <span className="text-[#E5B84B]">Цель</span>}
                            </div>
                            <div className="text-xs font-medium text-slate-100 truncate mt-0.5">
                              {skillTitle}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Spam / Turn 4+ Fallback toggles */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/70">
                      <span className="text-[11px] text-slate-500 mr-auto">Запасной ход (4+):</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateServantSlot(servant.slot, { spamNp: !servant.spamNp })
                        }
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                          servant.spamNp
                            ? 'bg-[#1D2A4A] border-[#E5B84B]/60 text-[#E5B84B]'
                            : 'bg-[#0D1322] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Спам NP при 100%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateServantSlot(servant.slot, { spamSkills: !servant.spamSkills })
                        }
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                          servant.spamSkills
                            ? 'bg-[#1D2A4A] border-[#E5B84B]/60 text-[#E5B84B]'
                            : 'bg-[#0D1322] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Авто-скиллы по КД
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Master Mystic Code Skills */}
          <div className="rounded-2xl bg-[#131B2E] border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">Навыки Мастера</h3>
                <p className="text-xs text-slate-400">{profile.mysticCode}</p>
              </div>
              <span className="text-xs text-slate-500">{profile.backlineLabel}</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleMasterSkillPress(1)}
                className="min-h-[46px] px-3 py-2 rounded-xl bg-[#0D1322] hover:bg-[#1B2642] border border-slate-800 hover:border-slate-600 text-left transition-colors cursor-pointer"
              >
                <div className="text-[11px] text-slate-400">Мастер 1</div>
                <div className="text-xs font-medium text-slate-100 truncate">Усиление атаки</div>
              </button>

              <button
                type="button"
                onClick={() => handleMasterSkillPress(2)}
                className="min-h-[46px] px-3 py-2 rounded-xl bg-[#0D1322] hover:bg-[#1B2642] border border-slate-800 hover:border-slate-600 text-left transition-colors cursor-pointer"
              >
                <div className="text-[11px] text-slate-400">Мастер 2</div>
                <div className="text-xs font-medium text-slate-100 truncate">Контроль / КД</div>
              </button>

              <button
                type="button"
                onClick={() => handleMasterSkillPress(3)}
                className={`min-h-[46px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                  showPlugsuitPicker
                    ? 'bg-[#1D2A4A] border-[#E5B84B] text-[#E5B84B]'
                    : 'bg-[#0D1322] hover:bg-[#1B2642] border-slate-800 hover:border-slate-600 text-slate-100'
                }`}
              >
                <div className="text-[11px] opacity-75">Мастер 3</div>
                <div className="text-xs font-medium truncate flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>Смена (Swap)</span>
                </div>
              </button>
            </div>

            {showPlugsuitPicker && (
              <div className="rounded-xl bg-[#0D1322] border border-slate-700 p-3 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs text-slate-400 block">Убрать со старта</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([1, 2, 3] as const).map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSwapFrontSlot(slot)}
                          className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
                            swapFrontSlot === slot
                              ? 'bg-[#E5B84B] text-[#0B101B]'
                              : 'bg-[#172138] text-slate-300'
                          }`}
                        >
                          Слот {slot}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-slate-400 block">Выпустить из резерва</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([4, 5, 6] as const).map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSwapBackSlot(slot)}
                          className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
                            swapBackSlot === slot
                              ? 'bg-[#E5B84B] text-[#0B101B]'
                              : 'bg-[#172138] text-slate-300'
                          }`}
                        >
                          Слот {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    addAction({
                      kind: 'master_skill',
                      skill: 3,
                      target: swapFrontSlot,
                      swapWith: swapBackSlot,
                    });
                    setShowPlugsuitPicker(false);
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-[#E5B84B] text-[#0B101B] text-xs font-semibold hover:bg-[#eec562] cursor-pointer"
                >
                  Добавить смену (Слот {swapFrontSlot} ↔ Слот {swapBackSlot})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right column: Wave Timeline + Card Priority Matrix + Live FGA Code */}
        <div className="lg:col-span-5 space-y-5">
          {/* Timeline */}
          <div className="rounded-2xl bg-[#131B2E] border border-slate-800 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  Порядок действий · Волна {activeWaveIndex + 1}
                </h2>
                <p className="text-xs text-slate-400">
                  Шаги выполняются сверху вниз перед выбором карт
                </p>
              </div>

              {activeWave.actions.length > 0 && (
                <button
                  type="button"
                  onClick={() => updateActiveWaveActions([])}
                  className="text-xs text-slate-400 hover:text-rose-400 px-2 py-1.5 cursor-pointer whitespace-nowrap"
                >
                  Очистить волну
                </button>
              )}
            </div>

            {activeWave.actions.length === 0 ? (
              <div className="rounded-xl bg-[#0D1322] border border-dashed border-slate-700 p-6 text-center space-y-2">
                <Sparkles className="w-5 h-5 text-slate-500 mx-auto" />
                <p className="text-sm font-medium text-slate-300">В этой волне пока нет шагов</p>
                <p className="text-xs text-slate-500">
                  Нажмите на любой навык или кнопку NP слева, чтобы собрать ротацию.
                </p>
              </div>
            ) : (
              <ol className="space-y-2">
                {activeWave.actions.map((action, idx) => {
                  const desc = describeActionRu(action, profile);
                  const fgaToken = encodeActionToFga(action);
                  const isNp = action.kind === 'np';

                  return (
                    <li
                      key={action.id}
                      className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 ${
                        isNp
                          ? 'bg-[#1A243E] border-[#E5B84B]/40'
                          : 'bg-[#0D1322] border-slate-800/90'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-mono text-slate-500 tabular-nums w-5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-medium text-slate-100 truncate">
                            {desc.detail}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">
                            Код FGA: <span className="text-[#E5B84B]">{fgaToken}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveAction(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Переместить вверх"
                          className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveAction(idx, 1)}
                          disabled={idx === activeWave.actions.length - 1}
                          aria-label="Переместить вниз"
                          className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeAction(idx)}
                          aria-label="Удалить шаг"
                          className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Card Priority & Brave Chain Matrix */}
          <div className="rounded-2xl bg-[#131B2E] border border-slate-800 p-4 space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-slate-100">
                Приоритет карт атаки · Волна {activeWaveIndex + 1}
              </h3>
              <p className="text-xs text-slate-400">
                Порядок выбора командных карт (W = Weak ×2, R = Resist ×0.5)
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {CARD_PRIORITY_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyCardPresetToWave(preset.tokens)}
                  title={preset.description}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#0D1322] hover:bg-[#1A2540] border border-slate-800 text-left text-[11px] font-medium text-slate-200 truncate cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Interactive horizontal priority strip */}
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {activeWave.cardPriority.map((token, idx) => {
                  const meta = CARD_TOKEN_META[token];
                  const style = CARD_STYLE[meta.card];
                  return (
                    <div
                      key={token}
                      className={`inline-flex items-center rounded-lg border px-1.5 py-1 text-xs font-mono ${style.bg} ${style.border} ${style.text}`}
                    >
                      <button
                        type="button"
                        onClick={() => moveCardToken(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Сдвинуть ${token} левее`}
                        className="p-0.5 hover:text-white disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <span className="px-1 font-semibold">{token}</span>
                      <button
                        type="button"
                        onClick={() => moveCardToken(idx, 1)}
                        disabled={idx === activeWave.cardPriority.length - 1}
                        aria-label={`Сдвинуть ${token} правее`}
                        className="p-0.5 hover:text-white disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                FGA строка карт: {compileCardPriorityString(activeWave.cardPriority)}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">Brave Chain</span>
                <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-[#0D1322] border border-slate-800">
                  {BRAVE_CHAIN_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateActiveWave({ braveChain: opt.id })}
                      className={`px-2 py-1.5 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                        activeWave.braveChain === opt.id
                          ? 'bg-[#E5B84B] text-[#0B101B] font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={activeWave.rearrangeCards}
                onClick={() => updateActiveWave({ rearrangeCards: !activeWave.rearrangeCards })}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0D1322] border border-slate-800 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <span className="text-xs text-slate-200">
                  Переставлять карты (максимизировать урон/NP)
                </span>
                <span
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                    activeWave.rearrangeCards ? 'bg-[#E5B84B]' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-[#0B101B] transition-transform ${
                      activeWave.rearrangeCards ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          {/* Live FGA Code Translator Card */}
          <div className="rounded-2xl bg-[#131B2E] border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Автоматический перевод в код FGA
                </h3>
                <p className="text-xs text-slate-400">
                  Совместимая командная строка для ядра FGA
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg bg-[#1D2842] hover:bg-[#273659] text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'Скопировано' : 'Копировать'}</span>
              </button>
            </div>

            <div className="rounded-xl bg-[#0B101B] border border-slate-800 p-3 font-mono text-xs text-[#E5B84B] break-all">
              {fullCompiledString || 'Добавьте хотя бы один шаг'}
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              {profile.waves.map((w) => (
                <div
                  key={w.wave}
                  className="rounded-lg bg-[#0D1322] border border-slate-800/80 px-2.5 py-2"
                >
                  <div className="text-[11px] text-slate-500">Волна {w.wave}</div>
                  <div className="font-mono text-slate-200 truncate mt-0.5">
                    {encodeWaveToFga(w) || '—'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <AtlasPickerModal
        isOpen={atlasPickerSlot !== null}
        mode="servant"
        region={region}
        title={`Выбор слуги для слота ${atlasPickerSlot ?? 1}`}
        onClose={() => setAtlasPickerSlot(null)}
        onSelectServant={(detail) => {
          if (!atlasPickerSlot) return;
          updateServantSlot(atlasPickerSlot, {
            name: detail.name,
            role: `${detail.className} · ${detail.cardType}`,
            cardType: detail.cardType,
            image: detail.face || profile.servants[atlasPickerSlot - 1].image,
            skills: detail.skills,
            needsTarget: detail.needsTarget,
          });
        }}
      />
    </div>
  );
}
