import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { createDatabase } from '../src/db/client.ts';
import { categories, products, users, inventoryMovements } from '../src/db/schema.ts';
import { rupeesToPaise } from '../src/lib/money.ts';

try { process.loadEnvFile('.env'); } catch { /* .env is optional */ }
const db = createDatabase();

const categorySeed = [
  { slug: 'robots', name: 'Robots', headline: 'Small bots, big personality.', description: 'Pocket-sized electronic desk robots in 3D-printed shells, each with a name, a mood and one job: keeping you company.', sortOrder: 1 },
  { slug: '3d-prints', name: '3D prints', headline: 'Joy, printed layer by layer.', description: 'Desk friends, planters, keychains and little useful things, 3D printed in small batches in India.', sortOrder: 2 },
  { slug: 'corporate-gifting', name: 'Corporate gifting', headline: 'Gifts your team will actually keep.', description: 'Ready-to-give gift boxes for teams, clients and events, packed by hand with a note.', sortOrder: 3 }
] as const;

type Seed = {
  sku: string; slug: string; name: string; category: (typeof categorySeed)[number]['slug']; price: number; stock: number;
  tone: 'lavender' | 'orchid' | 'sun' | 'mint' | 'salmon' | 'sky' | 'blush'; pillar?: 'play' | 'craft' | 'company';
  short: string; description: string; size?: string; materials?: string; badge?: string; featured?: boolean; madeByHer?: boolean;
};

// Placeholder range until the real robots and prints are photographed and priced.
const robotBuild = '3D-printed PLA shell with electronics inside. Printed and assembled in India.';
const pla = '3D-printed PLA, printed in India.';

const productSeed: Seed[] = [
  { sku: 'PUFO-R01', slug: 'bolt-desk-robot', name: 'Bolt', category: 'robots', price: 699, stock: 20, tone: 'sky', pillar: 'company', size: '8 cm tall', materials: robotBuild, badge: 'New', featured: true,
    short: 'A tiny electronic desk robot with a big wave and an even bigger grin.',
    description: 'Bolt is a chunky little robot who waves at you from beside your laptop. A 3D-printed shell with electronics inside, assembled by hand and named before it leaves us.' },
  { sku: 'PUFO-R02', slug: 'pip-pocket-robot', name: 'Pip', category: 'robots', price: 549, stock: 20, tone: 'sun', pillar: 'play', size: '6 cm tall', materials: robotBuild, featured: true,
    short: 'A pocket-sized electronic robot with a round head and a curious antenna.',
    description: 'Pip is small enough for a pencil case and curious enough to look at everything. A 3D-printed shell with electronics inside, assembled by hand and named before it leaves us.' },
  { sku: 'PUFO-R03', slug: 'nova-desk-robot', name: 'Nova', category: 'robots', price: 899, stock: 12, tone: 'orchid', pillar: 'company', size: '11 cm tall', materials: robotBuild, badge: 'Bestseller', featured: true,
    short: 'The tallest of the crew, with a chest dial set to cheerful.',
    description: 'Nova keeps watch over your desk with a calm face and a chest dial that only goes one way: cheerful. A 3D-printed shell with electronics inside, assembled by hand.' },
  { sku: 'PUFO-R04', slug: 'bitsy-and-byte-robot-pair', name: 'Bitsy & Byte', category: 'robots', price: 999, stock: 10, tone: 'mint', pillar: 'company', size: 'Pair · 6 cm tall each', materials: robotBuild,
    short: 'Two little electronic robots who refuse to be apart.',
    description: 'Bitsy and Byte come as a pair: one for you, one for someone you miss, or both on one shelf. 3D-printed shells with electronics inside, assembled by hand.' },
  { sku: 'PUFO-P01', slug: 'sprout-face-planter', name: 'Sprout Planter', category: '3d-prints', price: 649, stock: 15, tone: 'mint', pillar: 'play', size: '9 cm wide', materials: pla, featured: true,
    short: 'A smiling little planter for a succulent or a pen or two.',
    description: 'Sprout is a small planter with a sleepy smile and a drainage hole, sized for a succulent or a cactus. Not for hot, direct sun: PLA softens in heat.' },
  { sku: 'PUFO-P02', slug: 'chomp-pen-pot', name: 'Chomp Pen Pot', category: '3d-prints', price: 599, stock: 15, tone: 'salmon', pillar: 'play', size: '10 cm tall', materials: pla,
    short: 'A pen pot that looks very happy to hold your pens.',
    description: 'Chomp is a pen pot with a wide grin that holds pens, brushes and the scissors you keep losing. Printed layer by layer in India.' },
  { sku: 'PUFO-P03', slug: 'cable-critter', name: 'Cable Critter', category: '3d-prints', price: 299, stock: 30, tone: 'lavender', pillar: 'craft', size: 'Set of 2', materials: pla,
    short: 'Two little critters that hold your charging cables in place.',
    description: 'Cable Critters sit on the edge of your desk and hold your charging cable so it stops sliding to the floor. Comes as a pair, with adhesive pads.' },
  { sku: 'PUFO-P04', slug: 'mini-robot-keychain', name: 'Mini Robot Keychain', category: '3d-prints', price: 349, stock: 30, tone: 'blush', pillar: 'play', size: '4 cm', materials: pla,
    short: 'A tiny robot for your keys, bag or pencil case.',
    description: 'A palm-sized robot on a split ring, so a little company comes with you everywhere. Printed layer by layer in India.' },
  // Corporate gifting: the original handmade range, boxed into bundles while stocks last.
  { sku: 'PUFO-G01', slug: 'team-unwind-box', name: 'Team Unwind Box', category: 'corporate-gifting', price: 1399, stock: 18, tone: 'lavender', badge: 'Gift', featured: true,
    materials: 'Quiet Sunday lavender and chamomile bath salts (250 g), Cloud Bar shea butter soap (100 g), Rest Well card.',
    short: 'Bath salts, a handmade soap and a card, boxed for a team that earned a slow evening.',
    description: 'The Team Unwind Box pairs Quiet Sunday lavender bath salts with a Cloud Bar soap and a Rest Well card, wrapped in lime tissue in our gift mailer. Bath salts are not for use on broken skin.' },
  { sku: 'PUFO-G02', slug: 'desk-glow-box', name: 'Desk Glow Box', category: 'corporate-gifting', price: 1899, stock: 18, tone: 'sun',
    materials: 'Sunshine Vessel neroli and amber soy candle (200 g), Bright Side citrus-mint bath bomb (150 g), Little Notes set of 8 cards.',
    short: 'A candle, a bath bomb and a set of notes for a warm thank-you.',
    description: 'The Desk Glow Box holds a hand-poured Sunshine Vessel candle in a reusable ceramic vessel, a Bright Side bath bomb and eight Little Notes cards with envelopes.' },
  { sku: 'PUFO-G03', slug: 'keepsake-box', name: 'Keepsake Box', category: 'corporate-gifting', price: 1449, stock: 12, tone: 'blush', madeByHer: true,
    materials: 'Pocket Bloom crochet flower, Little Heart crochet keychain, Sunny crochet coaster set of 4.',
    short: 'A hand-crocheted flower, keychain and coasters to keep on the desk.',
    description: 'The Keepsake Box gathers three hand-crocheted pieces: a Pocket Bloom flower that never wilts, a Little Heart keychain and four Sunny coasters for the chai. The crochet is made by single mothers and rural women in India, helping them become independent.' },
  { sku: 'PUFO-G04', slug: 'onboarding-kit', name: 'Onboarding Kit', category: 'corporate-gifting', price: 2599, stock: 12, tone: 'salmon', badge: 'New hire',
    materials: "You've Earned It cotton tee, Dumpling desk buddy, Earned It orange and bergamot bath salts (250 g).",
    short: 'A tee, a desk buddy and bath salts to welcome someone new.',
    description: "The Onboarding Kit is a first-day welcome: a heavyweight You've Earned It tee, a Dumpling desk buddy for the new desk and Earned It bath salts for the end of week one." },
  { sku: 'PUFO-G05', slug: 'thank-you-trio', name: 'Thank-You Trio', category: 'corporate-gifting', price: 2399, stock: 40, tone: 'sky',
    materials: 'Deep Breath eucalyptus and mint, She Showed Up rose and sandalwood, and Rooted vetiver and cedarwood bath salts (250 g each).',
    short: 'Three bath salt jars in three moods, for clients and teams.',
    description: 'The Thank-You Trio boxes three of our Epsom and Himalayan salt soaks: Deep Breath, She Showed Up and Rooted. Bath salts are not for use on broken skin.' },
  { sku: 'PUFO-G06', slug: 'bouquet-box', name: 'Bouquet Box', category: 'corporate-gifting', price: 2799, stock: 8, tone: 'orchid', badge: 'Handmade', madeByHer: true,
    materials: 'Forever Bouquet of 5 crochet stems, Cloud Bunny crochet keepsake, Night Note desk buddy.',
    short: 'Five crochet blooms, a crochet bunny and a desk buddy in one box.',
    description: 'The Bouquet Box is our biggest gift: a Forever Bouquet of five hand-crocheted stems tied with hot-pink ribbon, a Cloud Bunny keepsake and a Night Note desk buddy. The crochet is made by single mothers and rural women in India, helping them become independent.' }
];

const categoryIds = new Map<string, number>();
for (const category of categorySeed) {
  const [row] = await db.insert(categories).values(category).onConflictDoUpdate({ target: categories.slug, set: { name: category.name } }).returning({ id: categories.id });
  categoryIds.set(category.slug, row.id);
}

let created = 0;
for (const item of productSeed) {
  const [existing] = await db.select({ id: products.id }).from(products).where(eq(products.sku, item.sku));
  if (existing) continue;
  const [row] = await db.insert(products).values({
    sku: item.sku, slug: item.slug, name: item.name, categoryId: categoryIds.get(item.category)!, price: rupeesToPaise(item.price),
    stock: item.stock, tone: item.tone, pillar: item.pillar ?? null, shortDescription: item.short, description: item.description,
    size: item.size ?? '', materials: item.materials ?? '', badge: item.badge ?? null, featured: item.featured ?? false, madeByHer: item.madeByHer ?? false
  }).returning({ id: products.id });
  await db.insert(inventoryMovements).values({ productId: row.id, delta: item.stock, stockAfter: item.stock, reason: 'restock', note: 'Opening stock' });
  created += 1;
}
console.log(`Catalogue ready: ${categorySeed.length} categories, ${created} new products.`);

const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@pufo.local').toLowerCase();
const [admin] = await db.select({ id: users.id }).from(users).where(eq(users.email, adminEmail));
if (!admin) {
  const password = process.env.ADMIN_PASSWORD || randomBytes(12).toString('base64url');
  await db.insert(users).values({ email: adminEmail, name: 'Root Admin', role: 'root', passwordHash: await bcrypt.hash(password, 12) });
  console.log(`Root admin created: ${adminEmail}${process.env.ADMIN_PASSWORD ? ' (password from ADMIN_PASSWORD)' : ` / ${password}  ← save this, it is shown once`}`);
} else {
  console.log(`Root admin already exists: ${adminEmail}`);
}
