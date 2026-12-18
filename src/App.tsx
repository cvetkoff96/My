import { useEffect, useState } from 'react';
import { Layers, PackageOpen, Play, Settings2, SlidersHorizontal } from 'lucide-react';
import { ExportModal } from './components/ExportModal';
import { OverlaySimulatorView } from './components/OverlaySimulatorView';
import { ProfilesView } from './components/ProfilesView';
import { SupportRefillView } from './components/SupportRefillView';
import { UtilitiesView } from './components/UtilitiesView';
import { WaveBuilderView } from './components/WaveBuilderView';
import {
  DEFAULT_ENGINE_SETTINGS,
  INITIAL_PROFILES,
  PORTRAIT_IMAGES,
} from './data/presets';
import type { EngineSettings, FarmProfile } from './types/fga';
import { DEFAULT_CARD_PRIORITY } from './utils/fgaCompiler';

type ActiveTab = 'profiles' | 'builder' | 'support' | 'utilities' | 'simulator';

const STORAGE_KEY = 'chaldea-automata-profiles-v2';
const LEGACY_STORAGE_KEY = 'chaldea-automata-profiles-v1';
const ENGINE_STORAGE_KEY = 'chaldea-automata-engine-v1';

const NAV_ITEMS: { id: ActiveTab; label: string; mobileLabel: string; icon: typeof Layers }[] = [
  { id: 'profiles', label: 'Профили', mobileLabel: 'Профили', icon: Layers },
  { id: 'builder', label: 'Конструктор', mobileLabel: 'Волны', icon: SlidersHorizontal },
  { id: 'support', label: 'Саппорт и лут', mobileLabel: 'Саппорт', icon: Settings2 },
  { id: 'utilities', label: 'Утилиты', mobileLabel: 'Утилиты', icon: PackageOpen },
  { id: 'simulator', label: 'Симулятор', mobileLabel: 'Тест', icon: Play },
];

function normalizeProfile(raw: Partial<FarmProfile>): FarmProfile {
  const fallback = INITIAL_PROFILES[0];
  const rawWaves = raw.waves ?? fallback.waves;
  const normalizedWaves = [0, 1, 2].map((idx) => {
    const w = rawWaves[idx] ?? fallback.waves[idx];
    const cp = Array.isArray(w.cardPriority) && w.cardPriority.length === 9
      ? w.cardPriority
      : DEFAULT_CARD_PRIORITY;
    return {
      wave: (idx + 1) as 1 | 2 | 3,
      targetEnemy: w.targetEnemy,
      actions: w.actions ?? [],
      cardPriority: cp,
      braveChain: w.braveChain ?? 'WithNP',
      rearrangeCards: w.rearrangeCards ?? true,
    };
  }) as FarmProfile['waves'];

  const rawServants = raw.servants ?? fallback.servants;
  const normalizedServants = [0, 1, 2].map((idx) => {
    const s = rawServants[idx] ?? fallback.servants[idx];
    return {
      ...s,
      spamNp: s.spamNp ?? idx === 0,
      spamSkills: s.spamSkills ?? false,
    };
  }) as FarmProfile['servants'];

  const rawSupport = raw.support ?? fallback.support;
  const rawRefill = raw.refill ?? fallback.refill;

  return {
    id: raw.id ?? fallback.id,
    name: raw.name ?? fallback.name,
    questName: raw.questName ?? fallback.questName,
    systemType: raw.systemType ?? fallback.systemType,
    mysticCode: raw.mysticCode ?? fallback.mysticCode,
    backlineLabel: raw.backlineLabel ?? fallback.backlineLabel,
    servants: normalizedServants,
    waves: normalizedWaves,
    support: {
      ...fallback.support,
      ...rawSupport,
      preferredServantsList:
        rawSupport.preferredServantsList && rawSupport.preferredServantsList.length > 0
          ? rawSupport.preferredServantsList
          : [rawSupport.preferredServant ?? fallback.support.preferredServant],
      ceList:
        rawSupport.ceList && rawSupport.ceList.length > 0
          ? rawSupport.ceList
          : [rawSupport.ceName ?? fallback.support.ceName],
      maxSkillLevels: rawSupport.maxSkillLevels ?? [true, false, true],
      selectionMode: rawSupport.selectionMode ?? 'FriendsFirst',
      autoSendFriendRequest: rawSupport.autoSendFriendRequest ?? false,
    },
    refill: {
      ...fallback.refill,
      ...rawRefill,
      targetDangerBoss: rawRefill.targetDangerBoss ?? true,
    },
  };
}

export default function App() {
  const [profiles, setProfiles] = useState<FarmProfile[]>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item) => normalizeProfile(item));
        }
      }
    } catch {
      // Fallback to initial presets
    }
    return INITIAL_PROFILES;
  });

  const [engineSettings, setEngineSettings] = useState<EngineSettings>(() => {
    try {
      const saved = localStorage.getItem(ENGINE_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_ENGINE_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // Fallback to defaults
    }
    return DEFAULT_ENGINE_SETTINGS;
  });

  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    return profiles[0]?.id ?? INITIAL_PROFILES[0].id;
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('builder');
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    } catch {
      // Ignore storage quota errors
    }
  }, [profiles]);

  useEffect(() => {
    try {
      localStorage.setItem(ENGINE_STORAGE_KEY, JSON.stringify(engineSettings));
    } catch {
      // Ignore storage quota errors
    }
  }, [engineSettings]);

  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? INITIAL_PROFILES[0];

  const handleUpdateProfile = (next: FarmProfile) => {
    setProfiles((prev) => prev.map((p) => (p.id === next.id ? next : p)));
  };

  const handleDuplicateProfile = (id: string) => {
    const source = profiles.find((p) => p.id === id);
    if (!source) return;
    const copyId = `${source.id}-${Date.now().toString(36)}`;
    const duplicated: FarmProfile = {
      ...JSON.parse(JSON.stringify(source)),
      id: copyId,
      name: `${source.name} (копия)`,
    };
    setProfiles((prev) => [...prev, duplicated]);
    setActiveProfileId(copyId);
  };

  const handleDeleteProfile = (id: string) => {
    if (profiles.length <= 1) return;
    const remaining = profiles.filter((p) => p.id !== id);
    setProfiles(remaining);
    if (activeProfileId === id && remaining[0]) {
      setActiveProfileId(remaining[0].id);
    }
  };

  const handleCreateBlankProfile = () => {
    const newId = `custom-${Date.now().toString(36)}`;
    const blank: FarmProfile = {
      id: newId,
      name: 'Новый профиль фарма',
      questName: 'Свободный квест (3 волны)',
      systemType: 'Arts',
      mysticCode: 'Chaldea Combat Uniform',
      backlineLabel: 'Резерв (Слоты 4–6)',
      servants: [
        {
          slot: 1,
          name: 'Основной DPS',
          role: 'AoE урон',
          cardType: 'Arts',
          image: PORTRAIT_IMAGES.knight,
          skills: ['Навык 1', 'Навык 2', 'Навык 3'],
          needsTarget: [false, false, false],
          spamNp: true,
          spamSkills: false,
        },
        {
          slot: 2,
          name: 'Саппорт 1',
          role: 'Бафф и заряд NP',
          cardType: 'Arts',
          image: PORTRAIT_IMAGES.caster,
          skills: ['Навык 1', 'Навык 2', 'Навык 3'],
          needsTarget: [true, true, true],
          spamNp: false,
          spamSkills: false,
        },
        {
          slot: 3,
          name: 'Саппорт 2 (Друг)',
          role: 'Бафф и заряд NP',
          cardType: 'Arts',
          image: PORTRAIT_IMAGES.caster,
          skills: ['Навык 1', 'Навык 2', 'Навык 3'],
          needsTarget: [true, true, true],
          spamNp: false,
          spamSkills: false,
        },
      ],
      waves: [
        {
          wave: 1,
          actions: [],
          cardPriority: [...DEFAULT_CARD_PRIORITY],
          braveChain: 'WithNP',
          rearrangeCards: true,
        },
        {
          wave: 2,
          actions: [],
          cardPriority: [...DEFAULT_CARD_PRIORITY],
          braveChain: 'WithNP',
          rearrangeCards: true,
        },
        {
          wave: 3,
          actions: [],
          cardPriority: [...DEFAULT_CARD_PRIORITY],
          braveChain: 'Always',
          rearrangeCards: true,
        },
      ],
      support: {
        preferredServant: 'Altria Caster',
        preferredServantsList: ['Altria Caster'],
        preferredClass: 'Caster',
        ceName: 'Chaldea Lunchtime',
        ceList: ['Chaldea Lunchtime'],
        mlbRequired: true,
        maxSkillLevels: [true, true, true],
        selectionMode: 'FriendsFirst',
        autoSendFriendRequest: false,
        maxRefreshes: 5,
        fallbackMode: 'Any',
      },
      refill: {
        appleType: 'Gold',
        maxRuns: 10,
        apPerRun: 40,
        stopOnBondUp: false,
        stopOnInventoryFull: true,
        autoSkipStory: true,
        targetDangerBoss: true,
      },
    };
    setProfiles((prev) => [blank, ...prev]);
    setActiveProfileId(newId);
    setActiveTab('builder');
  };

  const handleResetActiveProfile = () => {
    const presetMatch = INITIAL_PROFILES.find((p) => p.id === activeProfile.id);
    if (presetMatch) {
      handleUpdateProfile(JSON.parse(JSON.stringify(presetMatch)));
    } else {
      handleUpdateProfile({
        ...activeProfile,
        waves: [
          { ...activeProfile.waves[0], actions: [], targetEnemy: undefined },
          { ...activeProfile.waves[1], actions: [], targetEnemy: undefined },
          { ...activeProfile.waves[2], actions: [], targetEnemy: undefined },
        ],
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#0B101B] text-[#F1F5F9] flex flex-col">
      {/* Desktop & Mobile Top Bar (strictly 3 zones on desktop, compact 52px on mobile) */}
      <header className="sticky top-0 z-30 h-[52px] lg:h-16 bg-[#0B101B]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('profiles')}
            className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#E5B84B] transition-colors"
          >
            Chaldea Automata
          </button>

          <nav
            aria-label="Основная навигация"
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#E5B84B] text-slate-50'
                      : 'border-transparent text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              className="min-h-[38px] lg:min-h-[40px] px-4 py-1.5 rounded-xl bg-[#E5B84B] text-[#0B101B] text-xs font-semibold hover:bg-[#eec562] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Экспорт в FGA
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 lg:pb-12">
        {activeTab === 'profiles' && (
          <ProfilesView
            profiles={profiles}
            activeProfileId={activeProfile.id}
            onSelectProfile={(id) => setActiveProfileId(id)}
            onOpenBuilder={(id) => {
              setActiveProfileId(id);
              setActiveTab('builder');
            }}
            onDuplicateProfile={handleDuplicateProfile}
            onDeleteProfile={handleDeleteProfile}
            onCreateBlankProfile={handleCreateBlankProfile}
          />
        )}

        {activeTab === 'builder' && (
          <WaveBuilderView
            profile={activeProfile}
            region={engineSettings.region}
            onUpdateProfile={handleUpdateProfile}
            onOpenSimulator={() => setActiveTab('simulator')}
            onResetProfile={handleResetActiveProfile}
          />
        )}

        {activeTab === 'support' && (
          <SupportRefillView
            profile={activeProfile}
            region={engineSettings.region}
            onUpdateProfile={handleUpdateProfile}
          />
        )}

        {activeTab === 'utilities' && (
          <UtilitiesView
            settings={engineSettings}
            onUpdateSettings={setEngineSettings}
            onResetSettings={() => setEngineSettings(DEFAULT_ENGINE_SETTINGS)}
          />
        )}

        {activeTab === 'simulator' && <OverlaySimulatorView profile={activeProfile} />}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation (< lg only, compact 60px) */}
      <nav
        aria-label="Мобильная навигация"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-[#0E1525]/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-5 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active ? 'text-[#E5B84B]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      <ExportModal
        isOpen={isExportOpen}
        profile={activeProfile}
        engineSettings={engineSettings}
        onClose={() => setIsExportOpen(false)}
        onImportWaves={(waves) => handleUpdateProfile({ ...activeProfile, waves })}
      />
    </div>
  );
}
