import { useEffect, useState } from 'react';
import { Gift, PackageOpen, Play, RotateCcw, Sliders, Sparkles, Square } from 'lucide-react';
import type { EngineSettings, GameRegion } from '../types/fga';

interface UtilitiesViewProps {
  settings: EngineSettings;
  onUpdateSettings: (next: EngineSettings) => void;
  onResetSettings: () => void;
}

const REGIONS: { id: GameRegion; label: string }[] = [
  { id: 'NA', label: 'NA (Global)' },
  { id: 'JP', label: 'JP (Япония)' },
  { id: 'TW', label: 'TW' },
  { id: 'KR', label: 'KR' },
  { id: 'CN', label: 'CN' },
];

const TIMING_PRESETS: {
  id: string;
  label: string;
  clickDelayMs: number;
  waitMultiplier: number;
}[] = [
  { id: 'fast', label: 'Быстрый смартфон', clickDelayMs: 80, waitMultiplier: 0.85 },
  { id: 'standard', label: 'Стандарт (баланс)', clickDelayMs: 120, waitMultiplier: 1.0 },
  { id: 'emulator', label: 'Эмулятор / старый ПК', clickDelayMs: 220, waitMultiplier: 1.35 },
];

export function UtilitiesView({
  settings,
  onUpdateSettings,
  onResetSettings,
}: UtilitiesViewProps) {
  const [lotteryTestActive, setLotteryTestActive] = useState(false);
  const [openedBoxes, setOpenedBoxes] = useState(0);
  const [fpTestActive, setFpTestActive] = useState(false);
  const [rolledFpCount, setRolledFpCount] = useState(0);

  const update = (patch: Partial<EngineSettings>) => {
    onUpdateSettings({ ...settings, ...patch });
  };

  useEffect(() => {
    if (!lotteryTestActive) return;
    if (openedBoxes >= settings.lotteryBoxes) {
      setLotteryTestActive(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setOpenedBoxes((prev) => prev + 1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [lotteryTestActive, openedBoxes, settings.lotteryBoxes]);

  useEffect(() => {
    if (!fpTestActive) return;
    if (rolledFpCount >= settings.fpRolls) {
      setFpTestActive(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setRolledFpCount((prev) => prev + 1);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fpTestActive, rolledFpCount, settings.fpRolls]);

  const ticketsNeeded = settings.lotteryBoxes * 600;
  const fpNeeded = settings.fpRolls * 2000;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800/80 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
            Утилиты вне боя и параметры движка
          </h1>
          <p className="text-sm text-slate-400">
            Автооткрытие лотереи, крутка Friend Point гачи, фильтр почты и скорость кликов Android
          </p>
        </div>

        <button
          type="button"
          onClick={onResetSettings}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#162038] text-slate-300 hover:text-white hover:bg-[#1E2B4B] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Сбросить настройки</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Non-battle Automation Utilities */}
        <div className="lg:col-span-7 space-y-5">
          {/* Lottery Box Opener */}
          <section className="rounded-2xl bg-[#131B2E] border border-slate-800 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#1D2A4A] text-[#E5B84B] flex items-center justify-center shrink-0">
                  <PackageOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-100">
                    Авто-лотерея (Lottery Box)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Автоматическое открытие коробок и сброс при выпадении главного приза
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (lotteryTestActive) {
                    setLotteryTestActive(false);
                  } else {
                    setOpenedBoxes(0);
                    setLotteryTestActive(true);
                  }
                }}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                  lotteryTestActive
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : 'bg-[#E5B84B] text-[#0B101B] hover:bg-[#eec562]'
                }`}
              >
                {lotteryTestActive ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Стоп</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Пробный прогон</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="text-slate-400">Количество коробок</span>
                <span className="font-mono font-semibold text-slate-100">
                  {settings.lotteryBoxes} коробок · {ticketsNeeded.toLocaleString('ru-RU')} билетов
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={150}
                value={settings.lotteryBoxes}
                onChange={(e) => update({ lotteryBoxes: Number(e.target.value) })}
                aria-label="Количество коробок лотереи"
                className="w-full accent-[#E5B84B] cursor-pointer"
              />
            </div>

            {(lotteryTestActive || openedBoxes > 0) && (
              <div className="rounded-xl bg-[#0D1322] border border-slate-800 p-3 flex items-center justify-between gap-3 text-xs tabular-nums">
                <span className="text-slate-300">
                  {lotteryTestActive ? 'Идёт автооткрытие коробок...' : 'Тест завершён'}
                </span>
                <span className="font-mono font-semibold text-[#E5B84B]">
                  {openedBoxes} / {settings.lotteryBoxes}
                </span>
              </div>
            )}

            <button
              type="button"
              role="switch"
              aria-checked={settings.lotteryStopOnFull}
              onClick={() => update({ lotteryStopOnFull: !settings.lotteryStopOnFull })}
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#0D1322] border border-slate-800 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <span className="text-xs sm:text-sm text-slate-200">
                Останавливать, если заполнен инвентарь карт / почта
              </span>
              <span
                className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  settings.lotteryStopOnFull ? 'bg-[#E5B84B]' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-[#0B101B] transition-transform ${
                    settings.lotteryStopOnFull ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </section>

          {/* Friend Point Gacha */}
          <section className="rounded-2xl bg-[#131B2E] border border-slate-800 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#1D2A4A] text-sky-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-100">
                    Friend Point Гача (FP Summon)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Серийная прокрутка мульти-призывов x10 для фарма CE-бомб и 1–3★ слуг
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (fpTestActive) {
                    setFpTestActive(false);
                  } else {
                    setRolledFpCount(0);
                    setFpTestActive(true);
                  }
                }}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                  fpTestActive
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : 'bg-[#1D2842] text-slate-100 hover:bg-[#273659]'
                }`}
              >
                {fpTestActive ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Стоп</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Тест круток</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="text-slate-400">Количество мульти-круток (x10)</span>
                <span className="font-mono font-semibold text-slate-100">
                  {settings.fpRolls} раз · {fpNeeded.toLocaleString('ru-RU')} FP
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={250}
                step={5}
                value={settings.fpRolls}
                onChange={(e) => update({ fpRolls: Number(e.target.value) })}
                aria-label="Количество FP круток"
                className="w-full accent-[#E5B84B] cursor-pointer"
              />
            </div>

            {(fpTestActive || rolledFpCount > 0) && (
              <div className="rounded-xl bg-[#0D1322] border border-slate-800 p-3 flex items-center justify-between gap-3 text-xs tabular-nums">
                <span className="text-slate-300">
                  {fpTestActive ? 'Выполняется призыв FP...' : 'Крутки завершены'}
                </span>
                <span className="font-mono font-semibold text-sky-300">
                  {rolledFpCount} / {settings.fpRolls}
                </span>
              </div>
            )}

            <button
              type="button"
              role="switch"
              aria-checked={settings.fpAutoBurnLowRarity}
              onClick={() => update({ fpAutoBurnLowRarity: !settings.fpAutoBurnLowRarity })}
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#0D1322] border border-slate-800 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <span className="text-xs sm:text-sm text-slate-200">
                Пропускать анимацию призыва и останавливаться на лимите склада
              </span>
              <span
                className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  settings.fpAutoBurnLowRarity ? 'bg-[#E5B84B]' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-[#0B101B] transition-transform ${
                    settings.fpAutoBurnLowRarity ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </section>

          {/* Present Box Filter */}
          <section className="rounded-2xl bg-[#131B2E] border border-slate-800 p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1D2A4A] text-emerald-300 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  Фильтр почты (Present Box)
                </h2>
                <p className="text-xs text-slate-400">
                  Выборочный забор карт опыта (Ember), яблок и билетов без захламления инвентаря
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={settings.presentFilterTicketsAndApples}
                onClick={() =>
                  update({
                    presentFilterTicketsAndApples: !settings.presentFilterTicketsAndApples,
                  })
                }
                className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#0D1322] border border-slate-800 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <span className="text-xs text-slate-200">Забирать билеты и яблоки</span>
                <span
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                    settings.presentFilterTicketsAndApples ? 'bg-[#E5B84B]' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-[#0B101B] transition-transform ${
                      settings.presentFilterTicketsAndApples ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>

              <div className="rounded-xl bg-[#0D1322] border border-slate-800 px-3.5 py-2 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">Мин. редкость Ember</span>
                <div className="flex items-center gap-1">
                  {([4, 5] as const).map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => update({ presentMinEmberRarity: star })}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                        settings.presentMinEmberRarity === star
                          ? 'bg-[#E5B84B] text-[#0B101B]'
                          : 'bg-[#162038] text-slate-300'
                      }`}
                    >
                      {star}★+
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Game Region, Timing & Android Engine Settings */}
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-2xl bg-[#131B2E] border border-slate-800 p-5 space-y-5">
            <div className="flex items-center gap-2.5">
              <Sliders className="w-5 h-5 text-[#E5B84B]" />
              <h2 className="text-base font-semibold text-slate-100">
                Сервер игры и тайминги кликера
              </h2>
            </div>

            <div className="space-y-2">
              <span className="text-xs text-slate-400 block">Регион клиента FGO</span>
              <div className="grid grid-cols-5 gap-1.5">
                {REGIONS.map((reg) => (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => update({ region: reg.id })}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                      settings.region === reg.id
                        ? 'bg-[#E5B84B] text-[#0B101B]'
                        : 'bg-[#0D1322] border border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {reg.id}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <span className="text-xs text-slate-400 block">Быстрый пресет задержек</span>
              <div className="grid grid-cols-1 gap-2">
                {TIMING_PRESETS.map((preset) => {
                  const active =
                    settings.clickDelayMs === preset.clickDelayMs &&
                    settings.waitMultiplier === preset.waitMultiplier;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        update({
                          clickDelayMs: preset.clickDelayMs,
                          waitMultiplier: preset.waitMultiplier,
                        })
                      }
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? 'bg-[#1A2642] border-[#E5B84B] text-slate-100'
                          : 'bg-[#0D1322] border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xs font-medium">{preset.label}</span>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {preset.clickDelayMs} мс · {preset.waitMultiplier}x
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800/80">
              <div className="space-y-1">
                <div className="flex justify-between text-xs tabular-nums">
                  <span className="text-slate-400">Пауза между нажатиями</span>
                  <span className="font-mono text-slate-100">{settings.clickDelayMs} мс</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={400}
                  step={10}
                  value={settings.clickDelayMs}
                  onChange={(e) => update({ clickDelayMs: Number(e.target.value) })}
                  aria-label="Пауза между нажатиями"
                  className="w-full accent-[#E5B84B] cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs tabular-nums">
                  <span className="text-slate-400">Множитель ожидания загрузок</span>
                  <span className="font-mono text-slate-100">
                    {settings.waitMultiplier.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={2.0}
                  step={0.05}
                  value={settings.waitMultiplier}
                  onChange={(e) => update({ waitMultiplier: Number(e.target.value) })}
                  aria-label="Множитель ожидания загрузок"
                  className="w-full accent-[#E5B84B] cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
              {[
                {
                  key: 'skipDeathAnimation' as const,
                  label: 'Быстрый пропуск анимации смерти врагов',
                  value: settings.skipDeathAnimation,
                },
                {
                  key: 'ignoreNotch' as const,
                  label: 'Игнорировать вырез камеры (Notch offset)',
                  value: settings.ignoreNotch,
                },
                {
                  key: 'debugOverlay' as const,
                  label: 'Подсвечивать области распознавания OpenCV',
                  value: settings.debugOverlay,
                },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="switch"
                  aria-checked={item.value}
                  onClick={() => update({ [item.key]: !item.value })}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#0D1322] border border-slate-800 flex items-center justify-between gap-3 text-left hover:border-slate-700 transition-colors cursor-pointer"
                >
                  <span className="text-xs sm:text-sm text-slate-200">{item.label}</span>
                  <span
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      item.value ? 'bg-[#E5B84B]' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-[#0B101B] transition-transform ${
                        item.value ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
