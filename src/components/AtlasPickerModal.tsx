import { useEffect, useMemo, useState } from 'react';
import { Loader2, RefreshCw, Search, X } from 'lucide-react';
import {
  type AtlasBasicEquip,
  type AtlasBasicServant,
  type AtlasServantDetail,
  fetchAtlasEquips,
  fetchAtlasServantDetail,
  fetchAtlasServants,
} from '../services/atlasApi';
import type { GameRegion } from '../types/fga';
import { ServantAvatar } from './ServantAvatar';

interface AtlasPickerModalProps {
  isOpen: boolean;
  mode: 'servant' | 'equip';
  region: GameRegion;
  title: string;
  onClose: () => void;
  onSelectServant?: (detail: AtlasServantDetail) => void;
  onSelectEquip?: (equip: AtlasBasicEquip) => void;
}

const CLASS_FILTERS = [
  { id: 'all', label: 'Все' },
  { id: 'saber', label: 'Saber' },
  { id: 'archer', label: 'Archer' },
  { id: 'lancer', label: 'Lancer' },
  { id: 'rider', label: 'Rider' },
  { id: 'caster', label: 'Caster' },
  { id: 'assassin', label: 'Assassin' },
  { id: 'berserker', label: 'Berserker' },
  { id: 'extra', label: 'Extra' },
];

const STANDARD_CLASSES = new Set([
  'saber',
  'archer',
  'lancer',
  'rider',
  'caster',
  'assassin',
  'berserker',
]);

export function AtlasPickerModal({
  isOpen,
  mode,
  region,
  title,
  onClose,
  onSelectServant,
  onSelectEquip,
}: AtlasPickerModalProps) {
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [rarityFilter, setRarityFilter] = useState<number | 'all'>('all');
  const [servants, setServants] = useState<AtlasBasicServant[]>([]);
  const [equips, setEquips] = useState<AtlasBasicEquip[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (mode === 'servant') {
        const list = await fetchAtlasServants(region);
        setServants(list);
      } else {
        const list = await fetchAtlasEquips(region);
        setEquips(list);
      }
    } catch {
      setError('Не удалось загрузить базу Atlas Academy. Проверьте интернет.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setClassFilter('all');
    setRarityFilter('all');
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, region]);

  const filteredServants = useMemo(() => {
    const q = query.trim().toLowerCase();
    return servants
      .filter((s) => {
        if (rarityFilter !== 'all' && s.rarity !== rarityFilter) return false;
        if (classFilter !== 'all') {
          const cls = s.className.toLowerCase();
          if (classFilter === 'extra') {
            if (STANDARD_CLASSES.has(cls)) return false;
          } else if (cls !== classFilter) {
            return false;
          }
        }
        if (q && !s.name.toLowerCase().includes(q) && !String(s.collectionNo).includes(q)) {
          return false;
        }
        return true;
      })
      .slice(0, 60);
  }, [servants, query, classFilter, rarityFilter]);

  const filteredEquips = useMemo(() => {
    const q = query.trim().toLowerCase();
    return equips
      .filter((e) => {
        if (rarityFilter !== 'all' && e.rarity !== rarityFilter) return false;
        if (q && !e.name.toLowerCase().includes(q) && !String(e.collectionNo).includes(q)) {
          return false;
        }
        return true;
      })
      .slice(0, 60);
  }, [equips, query, rarityFilter]);

  if (!isOpen) return null;

  const handlePickServant = async (servant: AtlasBasicServant) => {
    if (!onSelectServant) return;
    setLoadingDetailId(servant.id);
    try {
      const detail = await fetchAtlasServantDetail(servant.id, region, servant.face);
      onSelectServant(detail);
      onClose();
    } catch {
      onSelectServant({
        id: servant.id,
        name: servant.name,
        className: servant.className,
        face: servant.face,
        cardType: 'Buster',
        skills: ['Навык 1', 'Навык 2', 'Навык 3'],
        needsTarget: [false, false, false],
      });
      onClose();
    } finally {
      setLoadingDetailId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="atlas-picker-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl bg-[#131B2E] border border-slate-800 p-5 space-y-4 max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 id="atlas-picker-title" className="text-lg font-semibold text-slate-100">
              {title}
            </h2>
            <p className="text-xs text-slate-400">
              База Atlas Academy · Сервер {region}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть поиск"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0D1322] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                mode === 'servant'
                  ? 'Поиск слуги (например: Castoria, Morgan, Oberon, Melusine)...'
                  : 'Поиск Craft Essence (например: Black Grail, Kaleidoscope, Cranking)...'
              }
              autoFocus
              className="w-full min-h-[44px] rounded-xl bg-[#0B101B] border border-slate-800 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#E5B84B]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {([
              { id: 'all', label: 'Все ★' },
              { id: 5, label: '5★' },
              { id: 4, label: '4★' },
              { id: 3, label: '3★' },
            ] as const).map((r) => (
              <button
                key={String(r.id)}
                type="button"
                onClick={() => setRarityFilter(r.id)}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  rarityFilter === r.id
                    ? 'bg-[#E5B84B] text-[#0B101B] font-semibold'
                    : 'bg-[#0D1322] border border-slate-800 text-slate-300'
                }`}
              >
                {r.label}
              </button>
            ))}

            {mode === 'servant' &&
              CLASS_FILTERS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setClassFilter(c.id)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    classFilter === c.id
                      ? 'bg-[#1D2A4A] border border-[#E5B84B] text-[#E5B84B]'
                      : 'bg-[#0D1322] border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto min-h-[260px] pr-1">
          {loading ? (
            <div className="h-56 flex flex-col items-center justify-center gap-2 text-slate-400 text-sm">
              <Loader2 className="w-6 h-6 animate-spin text-[#E5B84B]" />
              <span>Загрузка иконок из Atlas Academy...</span>
            </div>
          ) : error ? (
            <div className="h-56 flex flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-rose-400">{error}</p>
              <button
                type="button"
                onClick={() => void loadData()}
                className="min-h-[40px] px-4 rounded-xl bg-[#1D2842] text-xs font-medium text-slate-100 inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Повторить</span>
              </button>
            </div>
          ) : mode === 'servant' ? (
            filteredServants.length === 0 ? (
              <p className="text-center text-sm text-slate-400 py-12">
                Слуги по запросу не найдены.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredServants.map((servant) => {
                  const isBusy = loadingDetailId === servant.id;
                  return (
                    <button
                      key={servant.id}
                      type="button"
                      disabled={loadingDetailId !== null}
                      onClick={() => void handlePickServant(servant)}
                      className="min-h-[60px] p-2.5 rounded-xl bg-[#0D1322] hover:bg-[#19243E] border border-slate-800 hover:border-[#E5B84B]/60 flex items-center gap-3 text-left transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                        <ServantAvatar src={servant.face} alt={servant.name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          {servant.name}
                        </div>
                        <div className="text-[11px] text-slate-400 capitalize tabular-nums">
                          {servant.rarity}★ · {servant.className} · #{servant.collectionNo}
                        </div>
                      </div>
                      {isBusy && <Loader2 className="w-4 h-4 animate-spin text-[#E5B84B] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )
          ) : filteredEquips.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-12">
              Craft Essence не найдены.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredEquips.map((equip) => (
                <button
                  key={equip.id}
                  type="button"
                  onClick={() => {
                    onSelectEquip?.(equip);
                    onClose();
                  }}
                  className="min-h-[60px] p-2.5 rounded-xl bg-[#0D1322] hover:bg-[#19243E] border border-slate-800 hover:border-[#E5B84B]/60 flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                    <ServantAvatar src={equip.face} alt={equip.name} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {equip.name}
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {equip.rarity}★ CE · #{equip.collectionNo}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
