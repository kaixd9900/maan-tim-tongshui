import type { Client } from '@libsql/client';
import { hashPassword } from './crypto';

interface SeedCategory {
  slug: string;
  name_zh: string;
  name_en: string;
  description: string;
  sort_order: number;
}

interface SeedProduct {
  category_slug: string;
  slug: string;
  name_zh: string;
  name_en: string;
  description: string;
  price_hkd: number;
  image_url: string;
  allowed_temps: ('hot' | 'cold')[];
  default_temp: 'hot' | 'cold';
  badge: string | null;
  sort_order: number;
}

interface SeedTopping {
  name_zh: string;
  name_en: string;
  price_hkd: number;
  sort_order: number;
}

const CATEGORIES: SeedCategory[] = [
  {
    slug: 'classic-paste',
    name_zh: '古法生磨糊類',
    name_en: 'Stone-Ground Pastes',
    description: '嚴選上等黑芝麻、合桃、南北杏及腰果，每日低溫慢炒再以石磨幼細研磨，入口綿滑濃香。',
    sort_order: 1,
  },
  {
    slug: 'traditional-soup',
    name_zh: '傳統中式糖水',
    name_en: 'Classic Sweet Soups',
    description: '遵循港式老火慢熬手藝，配十年新會陳皮、老薑及廣東傳統糖水配料，暖胃清潤。',
    sort_order: 2,
  },
  {
    slug: 'fresh-fruit',
    name_zh: '鮮果楊枝撈品',
    name_en: 'Fresh Fruit & Mango',
    description: '每日新鮮手切呂宋芒、泰國金柚肉及 D24 榴槤肉，配椰漿西米及黑糯米，果香十足。',
    sort_order: 3,
  },
  {
    slug: 'double-boiled',
    name_zh: '養生燉品滋補',
    name_en: 'Double-Boiled Delicacies',
    description: '以北海道 3.6 牛乳及礦泉水隔水慢燉，嚴選雲南桃膠、雪燕、海底椰及老薑汁撞奶。',
    sort_order: 4,
  },
  {
    slug: 'taro-tofu',
    name_zh: '芋圓仙草豆腐花',
    name_en: 'Taro Balls & Tofu Pudding',
    description: '每日鮮搓煙韌雙色芋圓、滑溜秘製仙草凍，以及街坊最愛嘅石磨山水豆腐花。',
    sort_order: 5,
  },
  {
    slug: 'pancake-snacks',
    name_zh: '港式班戟及小食',
    name_en: 'HK Pancakes & Sweet Bites',
    description: '經典港式芒果及榴槤班戟、自家搓製流心湯圓，加上即焗抹茶心太軟，宵夜至正。',
    sort_order: 6,
  },
];

const PRODUCTS: SeedProduct[] = [
  // 1. 古法生磨糊類
  {
    category_slug: 'classic-paste',
    slug: 'black-sesame-paste',
    name_zh: '古法石磨黑芝麻糊',
    name_en: 'Stone-Ground Black Sesame Paste',
    description: '原粒黑芝麻慢火焙香後石磨兩小時，質地濃稠如絲，帶淡淡炒芝麻焦香。',
    price_hkd: 34,
    image_url: '/images/sesame_paste.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'hot',
    badge: '招牌必點',
    sort_order: 1,
  },
  {
    category_slug: 'classic-paste',
    slug: 'walnut-paste',
    name_zh: '生磨合桃糊',
    name_en: 'Roasted Walnut Paste',
    description: '去衣核桃仁低溫烘烤後鮮磨成糊，堅果醇香撲鼻，滋補潤燥不膩喉。',
    price_hkd: 38,
    image_url: '/images/sesame_paste.jpg',
    allowed_temps: ['hot'],
    default_temp: 'hot',
    badge: '每日現磨',
    sort_order: 2,
  },
  {
    category_slug: 'classic-paste',
    slug: 'almond-cream',
    name_zh: '蛋白杏仁茶',
    name_en: 'Silky Almond Tea with Egg White',
    description: '黃金比例南北杏生磨熬煮，撞入順滑蛋白花，清香幼滑、潤肺養顏。',
    price_hkd: 38,
    image_url: '/images/sesame_paste.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'hot',
    badge: '養顏之選',
    sort_order: 3,
  },
  {
    category_slug: 'classic-paste',
    slug: 'black-and-white-paste',
    name_zh: '黑白配（芝麻糊拼杏仁茶）',
    name_en: 'Black & White Yin-Yang Paste',
    description: '香濃黑芝麻糊與清甜杏仁茶太極雙拼，一次試齊雙重港式經典滑順滋味。',
    price_hkd: 40,
    image_url: '/images/sesame_paste.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'hot',
    badge: '人氣雙拼',
    sort_order: 4,
  },
  {
    category_slug: 'classic-paste',
    slug: 'cashew-paste',
    name_zh: '生磨腰果露',
    name_en: 'Creamy Cashew Nut Paste',
    description: '原粒越南大腰果微烘後細磨，奶香自然甜潤，口感濃厚綿密。',
    price_hkd: 40,
    image_url: '/images/sesame_paste.jpg',
    allowed_temps: ['hot'],
    default_temp: 'hot',
    badge: null,
    sort_order: 5,
  },

  // 2. 傳統中式糖水
  {
    category_slug: 'traditional-soup',
    slug: 'tangerine-red-bean-soup',
    name_zh: '十年陳皮紅豆沙',
    name_en: 'Red Bean Soup with Aged Tangerine Peel',
    description: '嚴選天津大紅豆慢火起沙，加入十年新會老陳皮同煲，甘香清甜不膩。',
    price_hkd: 32,
    image_url: '/images/red_bean_soup.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'hot',
    badge: '古法慢熬',
    sort_order: 1,
  },
  {
    category_slug: 'traditional-soup',
    slug: 'mung-bean-kelp-soup',
    name_zh: '海帶臭草綠豆沙',
    name_en: 'Mung Bean Soup with Kelp & Rue Herb',
    description: '正宗廣東清熱配方，綠豆煲至起沙開花，配海帶絲與香氣獨特嘅新鮮臭草。',
    price_hkd: 32,
    image_url: '/images/red_bean_soup.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'cold',
    badge: '清熱解暑',
    sort_order: 2,
  },
  {
    category_slug: 'traditional-soup',
    slug: 'mulberry-lotus-egg-tea',
    name_zh: '桑寄生蓮子蛋茶',
    name_en: 'Mulberry Mistletoe & Lotus Seed Tea',
    description: '精選桑寄生、紅棗及湘蓮細火熬足三小時，配溏心嫩雞蛋，甘醇補氣血。',
    price_hkd: 42,
    image_url: '/images/red_bean_soup.jpg',
    allowed_temps: ['hot'],
    default_temp: 'hot',
    badge: '滋補暖身',
    sort_order: 3,
  },
  {
    category_slug: 'traditional-soup',
    slug: 'ginger-sweet-potato-soup',
    name_zh: '老薑番薯糖水',
    name_en: 'Ginger & Sweet Potato Sweet Soup',
    description: '本地拍爛老薑配香甜黃心番薯及片糖熬煮，辣勁溫和順口，驅寒最暖胃。',
    price_hkd: 32,
    image_url: '/images/red_bean_soup.jpg',
    allowed_temps: ['hot'],
    default_temp: 'hot',
    badge: '驅寒暖胃',
    sort_order: 4,
  },
  {
    category_slug: 'traditional-soup',
    slug: 'beancurd-ginkgo-barley',
    name_zh: '腐竹白果薏米糖水',
    name_en: 'Beancurd Sheet, Ginkgo & Barley Soup',
    description: '頭抽腐竹融化成奶白豆香湯底，配清心去芯白果、洋薏米及滑溜蛋花。',
    price_hkd: 34,
    image_url: '/images/red_bean_soup.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'hot',
    badge: null,
    sort_order: 5,
  },

  // 3. 鮮果楊枝撈品
  {
    category_slug: 'fresh-fruit',
    slug: 'mango-pomelo-sago',
    name_zh: '招牌楊枝甘露',
    name_en: 'Signature Mango Pomelo Sago',
    description: '新鮮呂宋芒現打芒果汁底，鋪滿大粒甜芒肉、泰國紅肉金柚及粒粒彈牙西米。',
    price_hkd: 46,
    image_url: '/images/mango_sago.jpg',
    allowed_temps: ['cold'],
    default_temp: 'cold',
    badge: '鎮店銷冠',
    sort_order: 1,
  },
  {
    category_slug: 'fresh-fruit',
    slug: 'mango-black-glutinous-rice',
    name_zh: '芒果白雪黑糯米',
    name_en: 'Mango & Snow Ice with Black Glutinous Rice',
    description: '煙韌椰香紫黑糯米飯配清涼雪奶冰沙及香甜芒果粒，冷熱層次分明。',
    price_hkd: 48,
    image_url: '/images/mango_sago.jpg',
    allowed_temps: ['cold'],
    default_temp: 'cold',
    badge: '人氣推介',
    sort_order: 2,
  },
  {
    category_slug: 'fresh-fruit',
    slug: 'durian-black-glutinous-rice',
    name_zh: '榴槤忘返（D24 榴槤白雪黑糯米）',
    name_en: 'D24 Durian Snow Ice with Black Rice',
    description: '濃郁馬來西亞 D24 榴槤蓉配手煮椰香黑糯米及涼爽奶雪底，榴槤控必食。',
    price_hkd: 58,
    image_url: '/images/mango_sago.jpg',
    allowed_temps: ['cold'],
    default_temp: 'cold',
    badge: '榴槤控必食',
    sort_order: 3,
  },
  {
    category_slug: 'fresh-fruit',
    slug: 'watermelon-mango-sago',
    name_zh: '西瓜芒果汁西米露',
    name_en: 'Chilled Watermelon & Mango Sago',
    description: '鮮甜無核西瓜波波配濃郁芒果汁及椰汁西米，夏日感爆棚、極致解渴。',
    price_hkd: 42,
    image_url: '/images/mango_sago.jpg',
    allowed_temps: ['cold'],
    default_temp: 'cold',
    badge: null,
    sort_order: 4,
  },

  // 4. 養生燉品滋補
  {
    category_slug: 'double-boiled',
    slug: 'peach-gum-snow-swallow-milk',
    name_zh: '桃膠雪燕燉鮮奶',
    name_en: 'Double-Boiled Milk with Peach Gum & Snow Swallow',
    description: '晶瑩琥珀桃膠配拉絲雪燕，以香滑鮮奶隔水慢燉，滿滿植物膠原、清甜潤膚。',
    price_hkd: 52,
    image_url: '/images/peach_gum_milk.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'hot',
    badge: '美肌首選',
    sort_order: 1,
  },
  {
    category_slug: 'double-boiled',
    slug: 'hashima-red-date-longan',
    name_zh: '紅棗桂圓燉雪蛤',
    name_en: 'Double-Boiled Hashima with Red Dates & Longan',
    description: '精選東北雪蛤浸發燉煮，配去核和田紅棗、老薑及清甜龍眼肉，滋陰養顏。',
    price_hkd: 62,
    image_url: '/images/peach_gum_milk.jpg',
    allowed_temps: ['hot'],
    default_temp: 'hot',
    badge: '限量燉品',
    sort_order: 2,
  },
  {
    category_slug: 'double-boiled',
    slug: 'sea-coconut-pear-fritillaria',
    name_zh: '川貝雪梨燉海底椰',
    name_en: 'Double-Boiled Sea Coconut & Snow Pear',
    description: '整隻清甜雪梨配正宗海底椰、南北杏及川貝冰糖燉製，轉季潤肺止咳首選。',
    price_hkd: 46,
    image_url: '/images/peach_gum_milk.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'hot',
    badge: '潤肺止咳',
    sort_order: 3,
  },
  {
    category_slug: 'double-boiled',
    slug: 'ginger-milk-curd',
    name_zh: '薑汁撞奶（即叫即撞）',
    name_en: 'Freshly Steamed Ginger Milk Curd',
    description: '外賣自取即點即撞，鮮磨老薑汁撞入高脂熱鮮奶，凝成滑嫩微辣奶凍。',
    price_hkd: 38,
    image_url: '/images/peach_gum_milk.jpg',
    allowed_temps: ['hot'],
    default_temp: 'hot',
    badge: '即叫即做',
    sort_order: 4,
  },

  // 5. 芋圓仙草豆腐花
  {
    category_slug: 'taro-tofu',
    slug: 'taro-balls-grass-jelly',
    name_zh: '手工芋圓仙草凍',
    name_en: 'Handmade Taro Balls & Herbal Grass Jelly',
    description: '每日新鮮搓製大甲芋頭圓與黃心地瓜圓，配自家熬製仙草凍、蜜紅豆及花奶。',
    price_hkd: 44,
    image_url: '/images/taro_grass_jelly.jpg',
    allowed_temps: ['cold'],
    default_temp: 'cold',
    badge: '煙韌必點',
    sort_order: 1,
  },
  {
    category_slug: 'taro-tofu',
    slug: 'taro-balls-coconut-purple-rice',
    name_zh: '三色芋圓椰汁紫米露',
    name_en: 'Tri-Color Taro Balls with Coconut Purple Rice',
    description: '芋圓、地瓜圓、紫薯圓配香濃椰汁及軟糯紫黑米露，啖啖煙韌滿足。',
    price_hkd: 46,
    image_url: '/images/taro_grass_jelly.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'cold',
    badge: '口感豐富',
    sort_order: 2,
  },
  {
    category_slug: 'taro-tofu',
    slug: 'stone-ground-tofu-pudding',
    name_zh: '石磨山水豆腐花',
    name_en: 'Traditional Stone-Ground Tofu Pudding',
    description: '非基改黃豆每日清晨石磨鮮製，入口如絲般滑溜，隨餐附黃糖及老薑糖漿。',
    price_hkd: 26,
    image_url: '/images/tofu_pudding.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'hot',
    badge: '每日鮮製',
    sort_order: 3,
  },
  {
    category_slug: 'taro-tofu',
    slug: 'sesame-tofu-pudding',
    name_zh: '芝麻糊撞豆腐花',
    name_en: 'Black Sesame Paste over Tofu Pudding',
    description: '街坊經典配搭！香濃石磨黑芝麻糊鋪面，底層是嫩滑山水豆腐花，雙倍滿足。',
    price_hkd: 36,
    image_url: '/images/tofu_pudding.jpg',
    allowed_temps: ['hot', 'cold'],
    default_temp: 'hot',
    badge: '街坊最愛',
    sort_order: 4,
  },

  // 6. 港式班戟及小食
  {
    category_slug: 'pancake-snacks',
    slug: 'mango-pancake',
    name_zh: '鮮果芒果班戟（兩件）',
    name_en: 'Hong Kong Mango Crepe Pillows (2 pcs)',
    description: '透薄軟熟蛋香班戟皮包入輕盈忌廉及大舊香甜呂宋芒肉，冰涼清甜不膩。',
    price_hkd: 42,
    image_url: '/images/mango_pancake.jpg',
    allowed_temps: ['cold'],
    default_temp: 'cold',
    badge: '皮薄餡靚',
    sort_order: 1,
  },
  {
    category_slug: 'pancake-snacks',
    slug: 'durian-pancake',
    name_zh: 'D24 榴槤班戟（兩件）',
    name_en: 'D24 Durian Crepe Pillows (2 pcs)',
    description: '足料 D24 榴槤果蓉配幼滑鮮忌廉，一咬爆餡，雪凍食似榴槤雪糕般香濃。',
    price_hkd: 48,
    image_url: '/images/mango_pancake.jpg',
    allowed_temps: ['cold'],
    default_temp: 'cold',
    badge: '爆餡推介',
    sort_order: 2,
  },
  {
    category_slug: 'pancake-snacks',
    slug: 'lava-sesame-tangyuan',
    name_zh: '流心黑芝麻湯圓（四粒・薑湯底）',
    name_en: 'Lava Black Sesame Tangyuan in Ginger Soup (4 pcs)',
    description: '手工水磨糯米皮包裹香滑黑芝麻流沙餡，配黑糖薑湯，咬開即湧出流心芝麻。',
    price_hkd: 36,
    image_url: '/images/red_bean_soup.jpg',
    allowed_temps: ['hot'],
    default_temp: 'hot',
    badge: '手工搓製',
    sort_order: 3,
  },
  {
    category_slug: 'pancake-snacks',
    slug: 'matcha-lava-cake',
    name_zh: '宇治抹茶心太軟配雪糕',
    name_en: 'Uji Matcha Lava Cake with Ice Cream',
    description: '小山園宇治抹茶即叫即焗，切開流出濃郁甘香抹茶朱古力漿，配獨立杯雲呢拿雪糕。',
    price_hkd: 56,
    image_url: '/images/mango_pancake.jpg',
    allowed_temps: ['hot'],
    default_temp: 'hot',
    badge: '現烤 12 分鐘',
    sort_order: 4,
  },
];

const TOPPINGS: SeedTopping[] = [
  { name_zh: '手工黑芝麻湯圓（2粒）', name_en: 'Black Sesame Tangyuan (2 pcs)', price_hkd: 10, sort_order: 1 },
  { name_zh: '手工花生湯圓（2粒）', name_en: 'Peanut Tangyuan (2 pcs)', price_hkd: 10, sort_order: 2 },
  { name_zh: '煙韌三色小丸子', name_en: 'Mini Tri-Color Mochi Balls', price_hkd: 8, sort_order: 3 },
  { name_zh: '雙色手作芋圓', name_en: 'Handmade Taro & Sweet Potato Balls', price_hkd: 9, sort_order: 4 },
  { name_zh: '秘製涼粉／仙草凍', name_en: 'Herbal Grass Jelly', price_hkd: 7, sort_order: 5 },
  { name_zh: '椰汁西米', name_en: 'Coconut Sago Pearls', price_hkd: 6, sort_order: 6 },
  { name_zh: '脆口水晶珠', name_en: 'Crystal Agar Pearls', price_hkd: 6, sort_order: 7 },
  { name_zh: '雲呢拿雪糕球（另杯）', name_en: 'Vanilla Ice Cream Scoop (Side Cup)', price_hkd: 12, sort_order: 8 },
  { name_zh: '養顏桃膠', name_en: 'Braised Peach Gum', price_hkd: 10, sort_order: 9 },
  { name_zh: '濃香花奶（另上）', name_en: 'Evaporated Milk (Side)', price_hkd: 4, sort_order: 10 },
];

export async function seedDatabaseIfEmpty(db: Client): Promise<void> {
  const countRes = await db.execute('SELECT COUNT(*) AS cnt FROM categories');
  const count = Number(countRes.rows[0]?.cnt ?? 0);
  if (count > 0) return;

  const categoryIdBySlug = new Map<string, number>();

  for (const cat of CATEGORIES) {
    const res = await db.execute({
      sql: `INSERT INTO categories (slug, name_zh, name_en, description, sort_order) VALUES (?, ?, ?, ?, ?)`,
      args: [cat.slug, cat.name_zh, cat.name_en, cat.description, cat.sort_order],
    });
    categoryIdBySlug.set(cat.slug, Number(res.lastInsertRowid));
  }

  const productIdBySlug = new Map<string, number>();

  for (const p of PRODUCTS) {
    const categoryId = categoryIdBySlug.get(p.category_slug);
    if (!categoryId) continue;
    const res = await db.execute({
      sql: `
        INSERT INTO products (
          category_id, slug, name_zh, name_en, description,
          price_hkd, image_url, allowed_temps, default_temp, badge, in_stock, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `,
      args: [
        categoryId,
        p.slug,
        p.name_zh,
        p.name_en,
        p.description,
        p.price_hkd,
        p.image_url,
        JSON.stringify(p.allowed_temps),
        p.default_temp,
        p.badge,
        p.sort_order,
      ],
    });
    productIdBySlug.set(p.slug, Number(res.lastInsertRowid));
  }

  for (const t of TOPPINGS) {
    await db.execute({
      sql: `INSERT INTO toppings (name_zh, name_en, price_hkd, sort_order, in_stock) VALUES (?, ?, ?, ?, 1)`,
      args: [t.name_zh, t.name_en, t.price_hkd, t.sort_order],
    });
  }

  // Seed demo member account
  const demoPasswordHash = hashPassword('tongshui123');
  const userRes = await db.execute({
    sql: `
      INSERT INTO users (name, email, phone, password_hash, points, default_sweetness, default_temp)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    args: ['陳小明', 'demo@maantim.hk', '91234567', demoPasswordHash, 120, '少甜', 'hot'],
  });
  const demoUserId = Number(userRes.lastInsertRowid);

  // Seed 2 demo orders for immediate inspection in /member and /staff
  const sesameId = productIdBySlug.get('black-sesame-paste') || 1;
  const mangoId = productIdBySlug.get('mango-pomelo-sago') || 11;
  const redBeanId = productIdBySlug.get('tangerine-red-bean-soup') || 6;

  const order1Res = await db.execute({
    sql: `
      INSERT INTO orders (
        order_code, pickup_number, user_id, customer_name, customer_phone,
        pickup_slot, cutlery_needed, order_note,
        subtotal_hkd, points_redeemed, discount_hkd, total_hkd, points_earned,
        payment_method, payment_status, payment_reference, order_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      'MT-20261216-DEMO1',
      'A088',
      demoUserId,
      '陳小明',
      '91234567',
      '20:30 - 20:45',
      1,
      '芝麻糊另外包匙羹',
      88,
      0,
      0,
      88,
      8,
      'fps',
      'paid',
      'DEMO-FPS-881201',
      'completed',
    ],
  });
  const order1Id = Number(order1Res.lastInsertRowid);

  await db.execute({
    sql: `
      INSERT INTO order_items (
        order_id, product_id, product_name, unit_price_hkd, quantity,
        temperature, sweetness, toppings_json, item_note, line_total_hkd
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      order1Id,
      sesameId,
      '古法石磨黑芝麻糊',
      34,
      1,
      'hot',
      '少甜',
      JSON.stringify([{ id: 1, name_zh: '手工黑芝麻湯圓（2粒）', price_hkd: 10 }]),
      '',
      44,
    ],
  });

  await db.execute({
    sql: `
      INSERT INTO order_items (
        order_id, product_id, product_name, unit_price_hkd, quantity,
        temperature, sweetness, toppings_json, item_note, line_total_hkd
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      order1Id,
      redBeanId,
      '十年陳皮紅豆沙',
      32,
      1,
      'hot',
      '少甜',
      JSON.stringify([{ id: 3, name_zh: '煙韌三色小丸子', price_hkd: 8 }]),
      '',
      40,
    ],
  });

  // Add second order currently in preparation so /staff and /member look lively
  const order2Res = await db.execute({
    sql: `
      INSERT INTO orders (
        order_code, pickup_number, user_id, customer_name, customer_phone,
        pickup_slot, cutlery_needed, order_note,
        subtotal_hkd, points_redeemed, discount_hkd, total_hkd, points_earned,
        payment_method, payment_status, payment_reference, order_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      'MT-20261217-DEMO2',
      'A101',
      demoUserId,
      '陳小明',
      '91234567',
      '盡快取餐（約 15–20 分鐘）',
      0,
      '走餐具，唔該',
      46,
      0,
      0,
      46,
      4,
      'payme',
      'paid',
      'DEMO-PAYME-101994',
      'preparing',
    ],
  });
  const order2Id = Number(order2Res.lastInsertRowid);

  await db.execute({
    sql: `
      INSERT INTO order_items (
        order_id, product_id, product_name, unit_price_hkd, quantity,
        temperature, sweetness, toppings_json, item_note, line_total_hkd
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      order2Id,
      mangoId,
      '招牌楊枝甘露',
      46,
      1,
      'cold',
      '少甜',
      '[]',
      '',
      46,
    ],
  });

  // Seed points ledger entries summing to 120
  const ledgerRows: { orderId: number | null; delta: number; reason: string }[] = [
    { orderId: null, delta: 50, reason: '新會員迎新獎賞' },
    { orderId: null, delta: 58, reason: '試業推廣會員積分回饋' },
    { orderId: order1Id, delta: 8, reason: '自取訂單 #A088 消費積分' },
    { orderId: order2Id, delta: 4, reason: '自取訂單 #A101 消費積分' },
  ];

  for (const row of ledgerRows) {
    await db.execute({
      sql: `INSERT INTO points_ledger (user_id, order_id, delta_points, reason) VALUES (?, ?, ?, ?)`,
      args: [demoUserId, row.orderId, row.delta, row.reason],
    });
  }
}
