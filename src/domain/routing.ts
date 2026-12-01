import { EXTERNAL_TAG, RULE_LABEL, SAVER_TAG, type KeywordHit, type MeetingMode, type Member } from '../types';

export interface RouteResult {
  ids: string[];
  note: string;
  modeTag: string | null;
  hits: KeywordHit[];
}

interface Scored {
  id: string;
  score: number;
  groupRank: number;
  order: number;
  keywords: string[];
}

function matches(haystackLower: string, keyword: string): boolean {
  const key = keyword.toLowerCase();
  if (!key) return false;
  const latin = /^[a-z0-9][a-z0-9 +./-]*$/i.test(keyword) && !/[\u3400-\u9fff]/.test(keyword);
  if (latin) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(haystackLower);
  }
  return haystackLower.includes(key);
}

function scoreMembers(question: string, members: Member[]): Scored[] {
  const q = question.toLowerCase();
  return members
    .map((member, order) => {
      const keywords = member.keywords.filter((keyword) => matches(q, keyword)).slice(0, 8);
      const score = keywords.reduce((sum, keyword) => sum + (keyword.length >= 2 ? 2 : 1), 0);
      return {
        id: member.id,
        score,
        groupRank: member.group === 'core' ? 0 : 1,
        order,
        keywords,
      };
    })
    .sort((a, b) => b.score - a.score || a.groupRank - b.groupRank || a.order - b.order);
}

function hitsOf(scored: Scored[]): KeywordHit[] {
  return scored.filter((item) => item.score > 0).map((item) => ({ id: item.id, keywords: item.keywords }));
}

const FALLBACKS = ['atlas', 'ace', 'nova', 'muse', 'hunter', 'morgan', 'byte'];

export function routeParticipants(question: string, members: Member[], mode: MeetingMode): RouteResult {
  const scored = scoreMembers(question, members);
  const hits = hitsOf(scored);
  const nameOf = (id: string) => members.find((member) => member.id === id)?.name ?? id;

  if (mode === 'full') {
    return {
      ids: members.map((member) => member.id),
      note: `${RULE_LABEL}：完整八人會議依規則召集全部 8 位，不是模型挑選。`,
      modeTag: null,
      hits,
    };
  }

  if (mode === 'quick') {
    const top = scored[0];
    if (top && top.score > 0) {
      return {
        ids: [top.id],
        note: `${RULE_LABEL}：快速諮詢選出關鍵字分數最高的 1 位（${nameOf(top.id)}）。`,
        modeTag: null,
        hits,
      };
    }
    return {
      ids: ['atlas'],
      note: `${RULE_LABEL}：未命中關鍵字，快速諮詢預設 Atlas。`,
      modeTag: null,
      hits,
    };
  }

  if (mode === 'brief') {
    const picked: string[] = [];
    for (const item of scored) {
      if (item.id === 'zero' || item.score <= 0) continue;
      picked.push(item.id);
      if (picked.length === 2) break;
    }
    const matched = picked.length;
    for (const id of FALLBACKS) {
      if (picked.length >= 2) break;
      if (!picked.includes(id)) picked.push(id);
    }
    picked.push('zero');
    const extra =
      matched < 2 ? '正方關鍵字不足 2 位，已用預設成員補齊。' : '正方兩位依關鍵字分數選出。';
    return {
      ids: picked,
      note: `${RULE_LABEL}：精簡策略會議固定 3 人，Zero 為反方。${extra}`,
      modeTag: null,
      hits,
    };
  }

  const matched = scored.filter((item) => item.score > 0).map((item) => item.id);
  let ids = matched;
  let detail: string;
  if (ids.length === 0) {
    ids = ['atlas'];
    detail = '未命中關鍵字，省額度會議預設只列 Atlas。';
  } else if (ids.length === 1 && ids[0] !== 'zero') {
    ids = [...ids, 'zero'];
    detail = `命中 ${nameOf(matched[0] ?? 'atlas')}，並加入反方 Zero，避免只有單方意見。`;
  } else {
    detail = `依關鍵字召集 ${ids.map(nameOf).join('、')}，沒有自動全員出席。`;
  }
  return {
    ids,
    note:
      mode === 'external'
        ? `${RULE_LABEL}：${detail}此模式為「${EXTERNAL_TAG}」，只產生可複製的提示詞，不會呼叫模型。`
        : `${RULE_LABEL}：${detail}此模式為「${SAVER_TAG}」：若呼叫後端，多個角色會併入同一次請求。`,
    modeTag: mode === 'external' ? EXTERNAL_TAG : SAVER_TAG,
    hits,
  };
}

export function shouldBlockDuplicate(
  last: { question: string; mode: string; createdAt: string } | null,
  question: string,
  mode: string,
  now: number,
): boolean {
  if (!last) return false;
  if (last.question !== question || last.mode !== mode) return false;
  const then = new Date(last.createdAt).getTime();
  if (Number.isNaN(then)) return false;
  return now - then < 3000;
}
