export type CardType = 'Buster' | 'Arts' | 'Quick';

export type ServantSlotId = 1 | 2 | 3;
export type SkillSlot = 1 | 2 | 3;
export type MasterSkillSlot = 1 | 2 | 3;
export type BacklineSlot = 4 | 5 | 6;

export type CardAffinity = 'Weak' | 'Normal' | 'Resist';

export type CardPriorityToken =
  | 'WB'
  | 'WA'
  | 'WQ'
  | 'B'
  | 'A'
  | 'Q'
  | 'RB'
  | 'RA'
  | 'RQ';

export type BraveChainMode = 'None' | 'WithNP' | 'Avoid' | 'Always';

export type BattleAction =
  | {
      id: string;
      kind: 'servant_skill';
      servant: ServantSlotId;
      skill: SkillSlot;
      target?: ServantSlotId;
    }
  | {
      id: string;
      kind: 'master_skill';
      skill: MasterSkillSlot;
      target?: ServantSlotId;
      swapWith?: BacklineSlot;
    }
  | {
      id: string;
      kind: 'np';
      servant: ServantSlotId;
    };

export type NewBattleAction =
  | {
      kind: 'servant_skill';
      servant: ServantSlotId;
      skill: SkillSlot;
      target?: ServantSlotId;
    }
  | {
      kind: 'master_skill';
      skill: MasterSkillSlot;
      target?: ServantSlotId;
      swapWith?: BacklineSlot;
    }
  | {
      kind: 'np';
      servant: ServantSlotId;
    };

export interface WavePlan {
  wave: 1 | 2 | 3;
  targetEnemy?: 1 | 2 | 3;
  actions: BattleAction[];
  cardPriority: CardPriorityToken[];
  braveChain: BraveChainMode;
  rearrangeCards: boolean;
}

export interface ServantSlotInfo {
  slot: ServantSlotId;
  name: string;
  role: string;
  cardType: CardType;
  image: string;
  skills: [string, string, string];
  needsTarget: [boolean, boolean, boolean];
  spamNp: boolean;
  spamSkills: boolean;
}

export type SupportSelectionMode = 'All' | 'FriendsOnly' | 'FriendsFirst';

export interface SupportConfig {
  preferredServant: string;
  preferredServantsList: string[];
  preferredClass: string;
  ceName: string;
  ceList: string[];
  mlbRequired: boolean;
  maxSkillLevels: [boolean, boolean, boolean];
  selectionMode: SupportSelectionMode;
  autoSendFriendRequest: boolean;
  maxRefreshes: number;
  fallbackMode: 'Any' | 'Manual';
}

export type AppleType = 'Gold' | 'Silver' | 'Bronze' | 'Blue' | 'None';

export interface RefillConfig {
  appleType: AppleType;
  maxRuns: number;
  apPerRun: number;
  stopOnBondUp: boolean;
  stopOnInventoryFull: boolean;
  autoSkipStory: boolean;
  targetDangerBoss: boolean;
}

export type GameRegion = 'NA' | 'JP' | 'TW' | 'KR' | 'CN';

export interface EngineSettings {
  region: GameRegion;
  clickDelayMs: number;
  waitMultiplier: number;
  skipDeathAnimation: boolean;
  ignoreNotch: boolean;
  debugOverlay: boolean;
  lotteryBoxes: number;
  lotteryStopOnFull: boolean;
  fpRolls: number;
  fpAutoBurnLowRarity: boolean;
  presentFilterTicketsAndApples: boolean;
  presentMinEmberRarity: 4 | 5;
}

export interface FarmProfile {
  id: string;
  name: string;
  questName: string;
  systemType: CardType;
  mysticCode: string;
  servants: [ServantSlotInfo, ServantSlotInfo, ServantSlotInfo];
  backlineLabel: string;
  waves: [WavePlan, WavePlan, WavePlan];
  support: SupportConfig;
  refill: RefillConfig;
}
