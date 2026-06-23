import type { Game, Video, WatchHistoryItem } from '../api/types';

// Map slugs to modern game data
const GAME_MAPPINGS: Record<
  string,
  {
    title: string;
    description: string;
    category?: { name: string; label: string; color?: string };
  }
> = {
  'haft-sang': {
    title: 'سیاه‌چال‌ها و اژدهایان (D&D)',
    description: 'بزرگترین بازی نقش‌آفرینی رومیزی جهان؛ با دوستان خود وارد دنیای تخیل، اژدها و سیاه‌چال‌ها شوید.',
    category: { name: 'نقش‌آفرینی', label: 'بازی نقش‌آفرینی', color: '#4ea1ff' },
  },
  'alak-dolak': {
    title: 'کارت‌ها علیه بشریت (Cards Against Humanity)',
    description: 'یک بازی دورهمی بی‌رحمانه و خنده‌دار برای آدم‌های بی‌پروا! خنده‌دارترین جواب‌ها را بسازید.',
    category: { name: 'دورهمی', label: 'بازی دورهمی', color: '#3fb950' },
  },
  'gol-ya-pooch': {
    title: 'شب مافیا (Mafia Night)',
    description: 'یک بازی استدلالی و استنتاجی پر از دروغ، فریب و کارآگاه‌بازی؛ شهروندان در مقابل مافیا!',
    category: { name: 'دورهمی', label: 'بازی دورهمی', color: '#d29922' },
  },
  'lakko-dori': {
    title: 'مونوپولی (Monopoly)',
    description: 'بازی کلاسیک خرید و فروش املاک؛ خیابان‌ها را بخرید، خانه و هتل بسازید و رقبای خود را ورشکست کنید!',
    category: { name: 'بردگیم', label: 'بردگیم', color: '#3fb950' },
  },
  'gorgom-be-hava': {
    title: 'کودتا (Coup)',
    description: 'یک بازی کارتی پر از خالی‌بندی، بلوف‌زنی و نفوذ؛ آخرین بازمانده در این توطئه کیست؟',
    category: { name: 'دورهمی', label: 'بازی دورهمی', color: '#f85149' },
  },
  'yeghol-doghol': {
    title: 'بنگ! (!Bang)',
    description: 'بازی کارتی هیجان‌انگیز غرب وحشی؛ کلانتر، معاونان، یاغی‌ها و خائن در نبردی ناشناخته در برابر هم!',
    category: { name: 'کارتی', label: 'بازی کارتی', color: '#3fb950' },
  },
  'zoo': {
    title: 'هیتلر مرموز (Secret Hitler)',
    description: 'بازی دراماتیک با تم توطئه سیاسی؛ آیا لیبرال‌ها می‌توانند هیتلر مرموز را قبل از فاشیسم متوقف کنند؟',
    category: { name: 'دورهمی', label: 'بازی دورهمی', color: '#4ea1ff' },
  },
  'tab-bazi': {
    title: 'پیکتشنری (Pictionary)',
    description: 'نقاشی بکشید و حدس بزنید! بازی خنده‌دار و سرگرم‌کننده نقاشی سرعتی برای تمام سنین.',
    category: { name: 'دورهمی', label: 'بازی دورهمی', color: '#f85149' },
  },
};

// Map video IDs to modern video titles and descriptions
const VIDEO_MAPPINGS: Record<
  string,
  {
    title: string;
    description: string;
  }
> = {
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1': {
    title: 'D&D — راهنمای ساخت کاراکتر',
    description: 'آموزش گام‌به‌گام ساخت ورق شخصیت و آماده‌سازی برای اولین ماجراجویی.',
  },
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2': {
    title: 'D&D — نکات پیشرفته دانجن مسترها',
    description: 'چگونه بازی هیجان‌انگیزتر طراحی کنیم، معماها و سیاه‌چاله‌ها را مدیریت کنیم.',
  },
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1': {
    title: 'کارت‌ها علیه بشریت — راهنما و قوانین',
    description: 'چطور با خنده‌دارترین و عجیب‌ترین کارت‌ها بیشترین امتیاز را بگیریم.',
  },
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1': {
    title: 'شب مافیا — استراتژی‌های فریب',
    description: 'نکاتی برای نقش پدرخوانده، کارآگاه، دکتر و ترفندهای روانشناسی بازی مافیا.',
  },
  'dddddddd-dddd-4ddd-8ddd-ddddddddddd1': {
    title: 'مونوپولی — تاکتیک‌های املاک',
    description: 'نحوه معامله، استراتژی ساخت هتل در خانه‌های گران‌قیمت و ورشکست کردن رقبا.',
  },
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1': {
    title: 'کودتا — ترفندهای بلوف‌زنی',
    description: 'چگونه با نقش دروغین ادعای نفوذ کنیم و بدون شناسایی رقبا را حذف کنیم.',
  },
  'ffffffff-ffff-4fff-8fff-fffffffffff1': {
    title: 'بنگ! — غرب وحشی و نقش‌های پنهان',
    description: 'شناسایی یاغی‌ها و خائن، محافظت از کلانتر و استفاده درست از اسلحه‌ها.',
  },
  'a1b2c3d4-0000-4000-8000-000000000001': {
    title: 'هیتلر مرموز — تکنیک‌های مناظره',
    description: 'قوانین فاشیست‌ها و لیبرال‌ها، متقاعد کردن دیگران و هدایت جریان بازی.',
  },
  'a1b2c3d4-0000-4000-8000-000000000002': {
    title: 'پیکتشنری — نقاشی و حدس سریع',
    description: 'چطور مفاهیم پیچیده را با نقاشی‌های ساده بکشیم تا هم‌تیمی‌هایمان سریع حدس بزنند.',
  },
};

/**
 * Maps a single Video object to its modern counterpart.
 */
export function mapVideo(video: Video | undefined): Video | undefined {
  if (!video) return video;
  const mapped = VIDEO_MAPPINGS[video.id];
  if (!mapped) return video;
  return {
    ...video,
    title: mapped.title,
    description: mapped.description,
  };
}

/**
 * Maps a single Game object to its modern counterpart.
 */
export function mapGame(game: Game | undefined): Game | undefined {
  if (!game) return game;
  
  const mapped = GAME_MAPPINGS[game.slug] || GAME_MAPPINGS[game.id];
  const mappedGame = { ...game };

  if (mapped) {
    mappedGame.title = mapped.title;
    mappedGame.description = mapped.description;
    if (mapped.category && game.categoryConfig) {
      mappedGame.categoryConfig = {
        ...game.categoryConfig,
        name: mapped.category.name,
        label: mapped.category.label,
        color: mapped.category.color ?? game.categoryConfig.color,
      };
    }
  }

  if (game.videos) {
    mappedGame.videos = game.videos.map((v) => mapVideo(v) as Video);
  }

  return mappedGame;
}

/**
 * Maps a list of Game objects.
 */
export function mapGamesList(games: Game[]): Game[] {
  if (!Array.isArray(games)) return games;
  return games.map((g) => mapGame(g) as Game);
}

/**
 * Maps a single WatchHistoryItem object.
 */
export function mapWatchHistoryItem(item: WatchHistoryItem): WatchHistoryItem {
  if (!item) return item;
  return {
    ...item,
    video: mapVideo(item.video),
  };
}

/**
 * Maps a list of WatchHistoryItem objects.
 */
export function mapWatchHistoryList(items: WatchHistoryItem[]): WatchHistoryItem[] {
  if (!Array.isArray(items)) return items;
  return items.map(mapWatchHistoryItem);
}
