import type {
  BattleAction,
  CardPriorityToken,
  EngineSettings,
  FarmProfile,
  MasterSkillSlot,
  ServantSlotId,
  SkillSlot,
  WavePlan,
} from '../types/fga';

const SKILL_CODE_MAP: Record<ServantSlotId, Record<SkillSlot, string>> = {
  1: { 1: 'a', 2: 'b', 3: 'c' },
  2: { 1: 'd', 2: 'e', 3: 'f' },
  3: { 1: 'g', 2: 'h', 3: 'i' },
};

const MASTER_CODE_MAP: Record<MasterSkillSlot, string> = {
  1: 'j',
  2: 'k',
  3: 'l',
};

const NP_CODE_MAP: Record<ServantSlotId, string> = {
  1: '4',
  2: '5',
  3: '6',
};

export const DEFAULT_CARD_PRIORITY: CardPriorityToken[] = [
  'WB',
  'WA',
  'WQ',
  'B',
  'A',
  'Q',
  'RB',
  'RA',
  'RQ',
];

export const CARD_TOKEN_META: Record<
  CardPriorityToken,
  { label: string; affinity: 'Weak' | 'Normal' | 'Resist'; card: 'Buster' | 'Arts' | 'Quick' }
> = {
  WB: { label: 'Weak Buster', affinity: 'Weak', card: 'Buster' },
  WA: { label: 'Weak Arts', affinity: 'Weak', card: 'Arts' },
  WQ: { label: 'Weak Quick', affinity: 'Weak', card: 'Quick' },
  B: { label: 'Buster', affinity: 'Normal', card: 'Buster' },
  A: { label: 'Arts', affinity: 'Normal', card: 'Arts' },
  Q: { label: 'Quick', affinity: 'Normal', card: 'Quick' },
  RB: { label: 'Resist Buster', affinity: 'Resist', card: 'Buster' },
  RA: { label: 'Resist Arts', affinity: 'Resist', card: 'Arts' },
  RQ: { label: 'Resist Quick', affinity: 'Resist', card: 'Quick' },
};

export function encodeActionToFga(action: BattleAction): string {
  if (action.kind === 'servant_skill') {
    const base = SKILL_CODE_MAP[action.servant][action.skill];
    return action.target ? `${base}${action.target}` : base;
  }

  if (action.kind === 'master_skill') {
    if (action.skill === 3 && action.swapWith && action.target) {
      return `x${action.target}${action.swapWith}`;
    }
    const base = MASTER_CODE_MAP[action.skill];
    return action.target ? `${base}${action.target}` : base;
  }

  return NP_CODE_MAP[action.servant];
}

export function encodeWaveToFga(wave: WavePlan): string {
  const parts: string[] = [];
  if (wave.targetEnemy) {
    parts.push(`t${wave.targetEnemy}`);
  }
  for (const action of wave.actions) {
    parts.push(encodeActionToFga(action));
  }
  return parts.join('');
}

export function compileProfileToFga(profile: FarmProfile): string {
  return profile.waves.map((wave) => encodeWaveToFga(wave)).join(',#,');
}

export function compileCardPriorityString(tokens: CardPriorityToken[]): string {
  return tokens.join(', ');
}

export function buildNativeFgaExportPayload(profile: FarmProfile, engine: EngineSettings) {
  return {
    schema: 'fga-battle-config-v2',
    name: profile.name,
    notes: profile.questName,
    gameServer: engine.region,
    skillCommand: compileProfileToFga(profile),
    cardPriority: compileCardPriorityString(profile.waves[0]?.cardPriority ?? DEFAULT_CARD_PRIORITY),
    perWaveCardPriority: profile.waves.map((w) => ({
      wave: w.wave,
      priority: w.cardPriority.join(','),
      braveChain: w.braveChain,
      rearrangeCards: w.rearrangeCards,
    })),
    spam: profile.servants.map((s) => ({
      slot: s.slot,
      npSpam: s.spamNp ? 'Spam' : 'None',
      skillSpam: s.spamSkills ? 'Spam' : 'None',
    })),
    support: {
      servants: profile.support.preferredServantsList,
      craftEssences: profile.support.ceList,
      mlbOnly: profile.support.mlbRequired,
      maxSkillLevels: profile.support.maxSkillLevels,
      friendsMode: profile.support.selectionMode,
      maxRefreshes: profile.support.maxRefreshes,
      fallback: profile.support.fallbackMode,
      autoFriendRequest: profile.support.autoSendFriendRequest,
    },
    refill: {
      resource: profile.refill.appleType,
      repetitions: profile.refill.maxRuns,
      stopOnBondUp: profile.refill.stopOnBondUp,
      stopOnInventoryFull: profile.refill.stopOnInventoryFull,
      targetDangerEnemy: profile.refill.targetDangerBoss,
    },
    timings: {
      clickDelayMs: engine.clickDelayMs,
      waitMultiplier: engine.waitMultiplier,
      skipDeathAnimation: engine.skipDeathAnimation,
      ignoreNotch: engine.ignoreNotch,
    },
  };
}

export function describeActionRu(
  action: BattleAction,
  profile: FarmProfile
): { short: string; detail: string } {
  if (action.kind === 'servant_skill') {
    const servantInfo = profile.servants[action.servant - 1];
    const skillName = servantInfo?.skills[action.skill - 1] ?? `Навык ${action.skill}`;
    const targetText = action.target ? ` -> Слот ${action.target}` : '';
    return {
      short: `S${action.servant} · Н${action.skill}${action.target ? ` -> ${action.target}` : ''}`,
      detail: `${servantInfo?.name ?? `Слуга ${action.servant}`}: ${skillName}${targetText}`,
    };
  }

  if (action.kind === 'master_skill') {
    if (action.skill === 3 && action.swapWith) {
      return {
        short: `Смена ${action.target ?? 2} <-> ${action.swapWith}`,
        detail: `${profile.mysticCode}: Смена слота ${action.target ?? 2} на резерв (${action.swapWith})`,
      };
    }
    return {
      short: `Мастер Н${action.skill}${action.target ? ` -> ${action.target}` : ''}`,
      detail: `${profile.mysticCode}: Навык ${action.skill}${action.target ? ` -> Слот ${action.target}` : ''}`,
    };
  }

  const servantInfo = profile.servants[action.servant - 1];
  return {
    short: `NP · Слот ${action.servant}`,
    detail: `Фантазм: ${servantInfo?.name ?? `Слуга ${action.servant}`}`,
  };
}

export function parseFgaStringToWaves(
  raw: string,
  existingWaves: [WavePlan, WavePlan, WavePlan]
): [WavePlan, WavePlan, WavePlan] | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  const waveChunks = cleaned.split(/,#,|#/);
  const nextWaves: [WavePlan, WavePlan, WavePlan] = [
    { ...existingWaves[0], actions: [], targetEnemy: undefined },
    { ...existingWaves[1], actions: [], targetEnemy: undefined },
    { ...existingWaves[2], actions: [], targetEnemy: undefined },
  ];

  const charToServantSkill: Record<string, { servant: ServantSlotId; skill: SkillSlot }> = {
    a: { servant: 1, skill: 1 },
    b: { servant: 1, skill: 2 },
    c: { servant: 1, skill: 3 },
    d: { servant: 2, skill: 1 },
    e: { servant: 2, skill: 2 },
    f: { servant: 2, skill: 3 },
    g: { servant: 3, skill: 1 },
    h: { servant: 3, skill: 2 },
    i: { servant: 3, skill: 3 },
  };

  const charToMasterSkill: Record<string, MasterSkillSlot> = {
    j: 1,
    k: 2,
    l: 3,
  };

  for (let wIdx = 0; wIdx < Math.min(3, waveChunks.length); wIdx++) {
    const chunk = waveChunks[wIdx].replace(/,/g, '').trim();
    const actions: BattleAction[] = [];
    let i = 0;
    let seq = 1;

    while (i < chunk.length) {
      const ch = chunk[i].toLowerCase();

      if (ch === 't' && i + 1 < chunk.length && ['1', '2', '3'].includes(chunk[i + 1])) {
        nextWaves[wIdx].targetEnemy = Number(chunk[i + 1]) as 1 | 2 | 3;
        i += 2;
        continue;
      }

      if (ch === 'x' && i + 2 < chunk.length) {
        const front = Number(chunk[i + 1]) as ServantSlotId;
        const back = Number(chunk[i + 2]) as 4 | 5 | 6;
        if ([1, 2, 3].includes(front) && [4, 5, 6].includes(back)) {
          actions.push({
            id: `imp-${wIdx}-${seq++}`,
            kind: 'master_skill',
            skill: 3,
            target: front,
            swapWith: back,
          });
          i += 3;
          continue;
        }
      }

      if (charToServantSkill[ch]) {
        const info = charToServantSkill[ch];
        let target: ServantSlotId | undefined;
        if (i + 1 < chunk.length && ['1', '2', '3'].includes(chunk[i + 1])) {
          target = Number(chunk[i + 1]) as ServantSlotId;
          i += 2;
        } else {
          i += 1;
        }
        actions.push({
          id: `imp-${wIdx}-${seq++}`,
          kind: 'servant_skill',
          servant: info.servant,
          skill: info.skill,
          target,
        });
        continue;
      }

      if (charToMasterSkill[ch]) {
        const skill = charToMasterSkill[ch];
        let target: ServantSlotId | undefined;
        if (i + 1 < chunk.length && ['1', '2', '3'].includes(chunk[i + 1])) {
          target = Number(chunk[i + 1]) as ServantSlotId;
          i += 2;
        } else {
          i += 1;
        }
        actions.push({
          id: `imp-${wIdx}-${seq++}`,
          kind: 'master_skill',
          skill,
          target,
        });
        continue;
      }

      if (ch === '4' || ch === '5' || ch === '6') {
        const servant = (Number(ch) - 3) as ServantSlotId;
        actions.push({
          id: `imp-${wIdx}-${seq++}`,
          kind: 'np',
          servant,
        });
        i += 1;
        continue;
      }

      i += 1;
    }

    nextWaves[wIdx].actions = actions;
  }

  return nextWaves;
}
