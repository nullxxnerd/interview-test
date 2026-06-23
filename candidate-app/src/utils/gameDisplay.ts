/**
 * Pure game display mapper.
 *
 * Derives the human-readable category and difficulty values that the UI shows
 * for a game.
 */

import type { Game } from '../api/types';

/** The flattened, display-ready shape consumed by game cards / detail screens. */
export type DisplayGame = {
  id: string;
  title: string;
  thumbnail: string | null;
  category: string;
  difficulty: string;
  playersLabel: string;
  tools: string[];
};

/** Mapping of game slugs to human-readable player count labels in Persian */
const GAME_PLAYERS_LABELS: Record<string, string> = {
  'haft-sang': '۴+ نفر',
  'alak-dolak': '۲+ نفر',
  'gol-ya-pooch': '۲+ نفر',
  'lakko-dori': '۲+ نفر',
  'gorgom-be-hava': '۴+ نفر',
  'yeghol-doghol': '۲-۶ نفر',
  'zoo': '۴+ نفر',
  'tab-bazi': '۲ نفر',
};

/** Mapping of game slugs to required tools in Persian */
const GAME_TOOLS: Record<string, string[]> = {
  'haft-sang': ['۷ عدد سنگ صاف و مسطح', 'یک عدد توپ تنیس یا توپ کوچک نرم'],
  'alak-dolak': ['یک چوب بلند (حدود ۵۰-۶۰ سانتی‌متر)', 'یک چوب کوتاه (حدود ۱۵-۲۰ سانتی‌متر)', 'دو عدد آجر یا سنگ پایه'],
  'gol-ya-pooch': ['یک شیء کوچک و ریز (مانند نخود، دکمه، یا مهره)'],
  'lakko-dori': ['چوب بازی مناسب', 'حلقه مخصوص بازی'],
  'gorgom-be-hava': ['بدون ابزار خاص (فضای باز مناسب برای دویدن)'],
  'yeghol-doghol': ['۵ عدد سنگ‌ریزه کوچک، گرد و صاف'],
  'zoo': ['بدون ابزار خاص (فضای باز مناسب)'],
  'tab-bazi': ['طناب یا بند محکم و ضخیم', 'یک درخت تنومند یا پایه فلزی استاندارد'],
};

/**
 * Extract a human-readable label from a configuration object.
 *
 * Reads the first present, string-valued display field among
 * `name` / `label` / `title`. Returns '' when the config is missing or has no
 * usable display field.
 */
function readConfigLabel(config: Record<string, unknown> | undefined): string {
  if (!config || typeof config !== 'object') {
    return '';
  }

  for (const key of ['name', 'label', 'title'] as const) {
    const value = config[key];
    if (typeof value === 'string' && value.length > 0) {
      return value;
    }
  }

  return '';
}

/**
 * Map a backend `Game` into a display-ready `DisplayGame`.
 *
 * Pure function: no I/O, no mutation of the input.
 */
export function toDisplayGame(game: Game): DisplayGame {
  return {
    id: game.id,
    title: game.title,
    thumbnail: game.thumbnail,
    category: readConfigLabel(game.categoryConfig),
    difficulty: readConfigLabel(game.difficultyConfig),
    playersLabel: GAME_PLAYERS_LABELS[game.slug] || '۲+ نفر',
    tools: GAME_TOOLS[game.slug] || ['بدون ابزار خاص'],
  };
}
