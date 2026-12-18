import { useEffect, useMemo, useState } from 'react';
import { FastForward, Pause, Play, RotateCcw } from 'lucide-react';
import { BATTLE_BACKDROP_IMAGE } from '../data/presets';
import type { BattleAction, CardPriorityToken, FarmProfile } from '../types/fga';
import { CARD_TOKEN_META, describeActionRu, encodeActionToFga } from '../utils/fgaCompiler';

interface OverlaySimulatorViewProps {
  profile: FarmProfile;
}

interface SimStep {
  wave: 1 | 2 | 3;
  action: BattleAction;
  token: string;
  label: string;
}

type DockPosition = 'top-left' | 'top-right' | 'bottom-right';

const CARD_BADGE_STYLE: Record<'Buster' | 'Arts' | 'Quick', string> = {
  Buster: 'bg-rose-500/20 border-rose-500/40 text-rose-300',
  Arts: 'bg-sky-500/20 border-sky-500/40 text-sky-300',
  Quick: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300',
};

export function OverlaySimulatorView({ profile }: OverlaySimulatorViewProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);
  const [stepCursor, setStepCursor] = useState<number>(-1);
  const [completedRuns, setCompletedRuns] = useState(0);
  const [dockPos, setDockPos] = useState<DockPosition>('top-left');

  const timeline = useMemo<SimStep[]>(() => {
    const steps: SimStep[] = [];
    for (const wavePlan of profile.waves) {
      for (const action of wavePlan.actions) {
        steps.push({
          wave: wavePlan.wave,
          action,
          token: encodeActionToFga(action),
          label: describeActionRu(action, profile).detail,
        });
      }
    }
    return steps;
  }, [profile]);

  const currentStep =
    stepCursor >= 0 && stepCursor < timeline.length ? timeline[stepCursor] : null;
  const activeWave = currentStep
    ? currentStep.wave
    : stepCursor >= timeline.length && timeline.length > 0
      ? 3
      : 1;
  const activeWavePlan = profile.waves[activeWave - 1] ?? profile.waves[0];

  const simState = useMemo(() => {
    const npGauges: [number, number, number] = [0, 0, 0];
    let enemyHp = 100;

    for (let i = 0; i <= stepCursor && i < timeline.length; i++) {
      const step = timeline[i];
      if (i > 0 && timeline[i - 1].wave !== step.wave) {
        enemyHp = 100;
      }

      if (step.action.kind === 'servant_skill') {
        const targetIdx = (step.action.target ?? step.action.servant) - 1;
        npGauges[targetIdx] = Math.min(100, npGauges[targetIdx] + 35);
      } else if (step.action.kind === 'master_skill') {
        if (step.action.target && step.action.skill !== 3) {
          const targetIdx = step.action.target - 1;
          npGauges[targetIdx] = Math.min(100, npGauges[targetIdx] + 20);
        }
      } else if (step.action.kind === 'np') {
        const idx = step.action.servant - 1;
        npGauges[idx] = Math.max(0, npGauges[idx] - 60);
        enemyHp = 0;
      }
    }

    return { npGauges, enemyHp };
  }, [stepCursor, timeline]);

  // Simulated 5 command cards sorted by current wave's Card Priority
  const simulatedHand = useMemo(() => {
    const sampleHand: CardPriorityToken[] = ['WB', 'A', 'Q', 'WA', 'RB'];
    const order = activeWavePlan.cardPriority;
    return [...sampleHand].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  }, [activeWavePlan.cardPriority]);

  useEffect(() => {
    if (!isRunning || timeline.length === 0) return;

    const delay = speedMultiplier === 2 ? 380 : 750;
    const timer = window.setTimeout(() => {
      if (stepCursor + 1 < timeline.length) {
        setStepCursor((prev) => prev + 1);
      } else {
        setCompletedRuns((prev) => prev + 1);
        setIsRunning(false);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isRunning, speedMultiplier, stepCursor, timeline.length]);

  const handleTogglePlay = () => {
    if (timeline.length === 0) return;
    if (stepCursor >= timeline.length - 1) {
      setStepCursor(0);
      setIsRunning(true);
      return;
    }
    if (stepCursor === -1) {
      setStepCursor(0);
    }
    setIsRunning((prev) => !prev);
  };

  const handleReset = () => {
    setIsRunning(false);
    setStepCursor(-1);
  };

  const dockPositionClass =
    dockPos === 'top-left'
      ? 'top-3 left-3'
      : dockPos === 'top-right'
        ? 'top-3 right-3'
        : 'bottom-3 right-3';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-800/80 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
            Симулятор оверлея поверх игры
          </h1>
          <p className="text-sm text-slate-400">
            Проверка ротации, выбора командных карт по приоритету и компактной плавающей панели
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">Позиция панели:</span>
          {(
            [
              { id: 'top-left', label: 'Слева сверху' },
              { id: 'top-right', label: 'Справа сверху' },
              { id: 'bottom-right', label: 'Справа снизу' },
            ] as const
          ).map((pos) => (
            <button
              key={pos.id}
              type="button"
              onClick={() => setDockPos(pos.id)}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                dockPos === pos.id
                  ? 'bg-[#E5B84B] text-[#0B101B] font-semibold'
                  : 'bg-[#131B2E] border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {pos.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Game Screen Preview */}
        <div className="xl:col-span-8 space-y-4">
          <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0B101B] aspect-video shadow-2xl">
            <img
              src={BATTLE_BACKDROP_IMAGE}
              alt="Игровое поле Chaldea"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-[#070B14]/25 to-[#070B14]/55" />

            {/* Top-center native game wave counter */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-xl bg-black/65 backdrop-blur-md border border-white/10 text-xs font-medium text-slate-100 tabular-nums whitespace-nowrap">
              Волна {activeWave} / 3 · Заход {completedRuns + 1} из {profile.refill.maxRuns}
            </div>

            {/* Redesigned Floating FGA Mini-Dock */}
            <div
              className={`absolute ${dockPositionClass} z-20 flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#0F172A]/90 backdrop-blur-md border border-[#E5B84B]/50 shadow-xl`}
            >
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={timeline.length === 0}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#E5B84B] text-[#0B101B] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#eec562] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                {isRunning ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>
                  {isRunning
                    ? 'Пауза'
                    : stepCursor >= timeline.length - 1 && timeline.length > 0
                      ? 'Повтор'
                      : 'Старт'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSpeedMultiplier((s) => (s === 1 ? 2 : 1))}
                aria-label="Переключить скорость"
                className="min-h-[40px] px-2.5 rounded-xl bg-[#1E293B] text-slate-200 text-xs font-mono font-semibold hover:bg-[#2A3950] cursor-pointer flex items-center gap-1"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>{speedMultiplier}x</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="Сбросить симуляцию"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#1E293B] text-slate-300 hover:text-white hover:bg-[#2A3950] flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Enemy Wave HP Indicators */}
            <div className="absolute top-[28%] right-[8%] sm:right-[12%] flex items-center gap-3 sm:gap-5">
              {[1, 2, 3].map((enemyIdx) => {
                const isPriority = activeWavePlan?.targetEnemy === enemyIdx;
                return (
                  <div
                    key={enemyIdx}
                    className={`w-16 sm:w-24 rounded-xl p-2 bg-black/65 backdrop-blur-sm border transition-all ${
                      isPriority ? 'border-[#E5B84B]' : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-300 mb-1">
                      <span>Враг {enemyIdx}</span>
                      {isPriority && <span className="text-[#E5B84B]">Цель</span>}
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-rose-500 transition-all duration-300"
                        style={{ width: `${simState.enemyHp}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Action Toast inside game frame */}
            {currentStep && (
              <div className="absolute top-14 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-xl bg-[#0F172A]/85 border border-slate-700/80 text-xs text-slate-100 whitespace-nowrap max-w-[90%] truncate">
                {currentStep.label} ({currentStep.token})
              </div>
            )}

            {/* Frontline 3 Servants HUD */}
            <div className="absolute bottom-3 left-3 right-3 grid grid-cols-3 gap-2 sm:gap-3">
              {profile.servants.map((servant, idx) => {
                const isActor =
                  currentStep &&
                  ((currentStep.action.kind === 'servant_skill' &&
                    currentStep.action.servant === servant.slot) ||
                    (currentStep.action.kind === 'np' &&
                      currentStep.action.servant === servant.slot));
                const isTarget =
                  currentStep &&
                  'target' in currentStep.action &&
                  currentStep.action.target === servant.slot;
                const npValue = simState.npGauges[idx];

                return (
                  <div
                    key={servant.slot}
                    className={`rounded-xl p-2 sm:p-2.5 bg-[#0B101B]/85 backdrop-blur-md border transition-colors ${
                      isActor || isTarget ? 'border-[#E5B84B]' : 'border-white/15'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                        <img
                          src={servant.image}
                          alt={servant.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] sm:text-xs font-semibold text-slate-100 truncate">
                          {servant.name}
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-300 tabular-nums mt-0.5">
                          <span>NP</span>
                          <span className={npValue >= 100 ? 'text-[#E5B84B] font-semibold' : ''}>
                            {npValue}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-1">
                          <div
                            className={`h-full transition-all duration-300 ${
                              npValue >= 100 ? 'bg-[#E5B84B]' : 'bg-sky-400'
                            }`}
                            style={{ width: `${npValue}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card Selection Preview Strip below the battle screen */}
          <div className="rounded-2xl bg-[#131B2E] border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-slate-100">
                Выбор карт атаки · Волна {activeWave} (Brave Chain: {activeWavePlan.braveChain})
              </div>
              <div className="text-[11px] text-slate-400">
                Сначала NP из скрипта, затем карты отсортированы по вашему приоритету:
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {simulatedHand.map((token, idx) => {
                const meta = CARD_TOKEN_META[token];
                const isPicked = idx < 2;
                return (
                  <div
                    key={`${token}-${idx}`}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono ${CARD_BADGE_STYLE[meta.card]} ${
                      isPicked ? 'ring-1 ring-[#E5B84B]' : 'opacity-60'
                    }`}
                  >
                    {token}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Step-by-step live execution log */}
        <div className="xl:col-span-4 rounded-2xl bg-[#131B2E] border border-slate-800 p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">Ход выполнения</h2>
              <p className="text-xs text-slate-400 tabular-nums">
                Шаг {Math.max(0, stepCursor + 1)} из {timeline.length}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400 truncate max-w-[140px]">
              {profile.support.preferredServant}
            </span>
          </div>

          {timeline.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Сначала добавьте действия в конструкторе волн.
            </p>
          ) : (
            <ol className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
              {timeline.map((item, idx) => {
                const isDone = idx < stepCursor;
                const isCurrent = idx === stepCursor;
                return (
                  <li
                    key={`${item.wave}-${item.action.id}`}
                    className={`rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2 border ${
                      isCurrent
                        ? 'bg-[#1D2A4A] border-[#E5B84B] text-slate-50'
                        : isDone
                          ? 'bg-[#0D1322] border-slate-800/60 text-slate-400'
                          : 'bg-[#0D1322]/60 border-slate-800/40 text-slate-500'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="text-[11px] font-mono opacity-75 mr-2">В{item.wave}</span>
                      <span className="truncate">{item.label}</span>
                    </div>
                    <code className="font-mono text-[11px] text-[#E5B84B] shrink-0">
                      {item.token}
                    </code>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
