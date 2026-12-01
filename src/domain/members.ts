import raw from '../data/members.json';
import type { Member, MemberOverride, MemberSeed } from '../types';

export const MEMBER_SEEDS = raw as MemberSeed[];

const CORE_IDS = ['ace', 'atlas', 'muse', 'nova', 'zero'];
const ADVISOR_IDS = ['byte', 'hunter', 'morgan'];

export function assertMemberSeeds(members: MemberSeed[]): void {
  if (members.length !== 8) throw new Error('需要剛好 8 位成員');
  const ids = members.map((m) => m.id);
  if (new Set(ids).size !== ids.length) throw new Error('成員 id 重複');
  if (ids.some((id) => id.toLowerCase() === 'leo')) throw new Error('名冊不得包含 Leo');
  const core = members
    .filter((m) => m.group === 'core')
    .map((m) => m.id)
    .sort();
  const advisors = members
    .filter((m) => m.group === 'advisor')
    .map((m) => m.id)
    .sort();
  if (JSON.stringify(core) !== JSON.stringify(CORE_IDS)) throw new Error('核心成員與定案名冊不符');
  if (JSON.stringify(advisors) !== JSON.stringify(ADVISOR_IDS)) throw new Error('支援顧問與定案名冊不符');
  for (const m of members) {
    if (m.floor !== 1 && m.floor !== 2) throw new Error(`${m.id} 樓層不正確`);
    if (!/^#[0-9a-fA-F]{6}$/.test(m.accent)) throw new Error(`${m.id} 色碼不正確`);
    if (m.keywords.length < 3) throw new Error(`${m.id} 關鍵字不足`);
    if (!m.roleInstructions.includes('不可盲從')) throw new Error(`${m.id} 缺少獨立判斷原則`);
    if (!m.name || !m.title || !m.zone) throw new Error(`${m.id} 基本資料不完整`);
  }
}

assertMemberSeeds(MEMBER_SEEDS);

const seedById = new Map(MEMBER_SEEDS.map((m) => [m.id, m]));

export function getSeed(id: string): MemberSeed | undefined {
  return seedById.get(id);
}

export function mergeMember(seed: MemberSeed, override?: MemberOverride): Member {
  if (!override) return seed;
  return {
    ...seed,
    group: override.group ?? seed.group,
    status: override.status ?? seed.status,
    roleInstructions: override.roleInstructions ?? seed.roleInstructions,
  };
}

export function mergeMembers(overrides: Record<string, MemberOverride>): Member[] {
  return MEMBER_SEEDS.map((seed) => mergeMember(seed, overrides[seed.id]));
}
