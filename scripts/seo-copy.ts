/**
 * Search copy for the 3D-printing range (20 Oct 2026), drafted in docs/seo/copy-draft.md.
 * Phrases follow Oct 2026 trends (desk robots and desk gadgets, tech gifts for employees, Diwali gifting);
 * search volumes are unchecked because no keyword tool was connected. See the draft before changing them.
 * Titles leave out the brand: the site template adds " · PUFO" (keep each under 53 characters).
 */

export const HOME_DESCRIPTION =
  'Cute electronic desk robots, 3D-printed desk gadgets and corporate tech gifts, designed and printed in India. Joy, given shape.';

type CategoryCopy = { metaTitle: string; metaDescription: string; intro: string };

export const CATEGORY_COPY: Record<string, CategoryCopy> = {
  robots: {
    metaTitle: 'Cute Desk Robots & Desk Gadgets, Made in India',
    metaDescription: 'Pocket-sized electronic desk robots in 3D-printed shells, each with a name and a mood. Designed, printed and assembled in India.',
    intro: `Every PUFO robot starts as a sketch, becomes a 3D model and is printed layer by layer in small batches in India. Then we fit the electronics, check it over and give it a name before it leaves us.

They are made for the desk: beside a laptop, on a shelf over the work-from-home setup, or on a bedside table. Small enough to carry, cheerful enough to keep looking at.

The fine lines you can see on the shell are the print's fingerprint, so no two robots are exactly alike.`
  },
  '3d-prints': {
    metaTitle: '3D-Printed Desk Organisers & Gifts in India',
    metaDescription: 'Cheerful 3D-printed pen pots, cable organisers, planters and keychains, printed in small batches in India. Useful desk things with a face.',
    intro: `Our 3D prints are small, useful things with a bit of character: a pen pot that grins, cable organisers that hold on, a planter that smiles.

They are printed in PLA in small batches in India. It is sturdy for everyday desk life but softens in heat, so keep your prints out of hot cars and direct afternoon sun.`
  },
  'corporate-gifting': {
    metaTitle: 'Tech Gifts for Employees & Corporate Gift Boxes',
    metaDescription: 'Desk robots and ready-to-give gift boxes for teams, clients and new hires, packed by hand in India. Planning Diwali gifts for a team? Write to us.',
    intro: `Looking for a tech gift your team will actually keep on the desk? PUFO desk robots are small, cheerful and different from another power bank. Ordering for a whole team? Write to hello@pufo.in and we'll help you plan it.

Our gift boxes are ready to give: pick a box, add a note at checkout and we'll pack it by hand in lime tissue in our gift mailer. They hold our original handmade range (bath salts, candles, crochet, cards and desk buddies) and are available while stocks last.`
  }
};

type ProductCopy = { metaTitle: string; metaDescription: string };

/** Keyed by SKU. */
export const PRODUCT_COPY: Record<string, ProductCopy> = {
  'PUFO-R01': { metaTitle: 'Bolt: Cute Electronic Desk Robot, 8 cm', metaDescription: 'A tiny electronic desk robot with a big wave, in a 3D-printed shell. Designed, printed and assembled by hand in India.' },
  'PUFO-R02': { metaTitle: 'Pip: Pocket-Sized Electronic Robot, 6 cm', metaDescription: 'A pocket-sized electronic robot with a curious antenna, in a 3D-printed shell. A cute desk gadget made in India.' },
  'PUFO-R03': { metaTitle: 'Nova: Electronic Desk Robot, 11 cm', metaDescription: 'The tallest PUFO desk robot, with a chest dial set to cheerful. A 3D-printed shell with electronics inside, made in India.' },
  'PUFO-R04': { metaTitle: 'Bitsy & Byte: Desk Robot Pair', metaDescription: 'Two little electronic desk robots that come as a pair: one for you, one for someone you miss. Made in India.' },
  'PUFO-P01': { metaTitle: 'Sprout: 3D-Printed Face Planter', metaDescription: 'A small smiling 3D-printed planter with a drainage hole, sized for a succulent. Printed in PLA in India.' },
  'PUFO-P02': { metaTitle: 'Chomp: 3D-Printed Pen Pot', metaDescription: 'A grinning 3D-printed pen pot for pens, brushes and the scissors you keep losing. Printed in small batches in India.' },
  'PUFO-P03': { metaTitle: 'Cable Critter: 3D-Printed Cable Organiser, 2', metaDescription: 'Two little 3D-printed cable organisers that keep your charging cables on the desk edge. Printed in India.' },
  'PUFO-P04': { metaTitle: 'Mini Robot Keychain, 3D-Printed', metaDescription: 'A palm-sized 3D-printed robot on a split ring for your keys, bag or pencil case. Printed in India.' },
  'PUFO-G01': { metaTitle: 'Team Unwind Box: Bath Salt Gift Set', metaDescription: 'Lavender bath salts, a handmade shea butter soap and a card, boxed by hand. A corporate gift for a team that earned a slow evening.' },
  'PUFO-G02': { metaTitle: 'Desk Glow Box: Candle & Notes Gift Set', metaDescription: 'A hand-poured soy candle, a citrus bath bomb and eight note cards, packed by hand. A warm corporate thank-you gift.' },
  'PUFO-G03': { metaTitle: 'Keepsake Box: Crochet Gift Set', metaDescription: 'A crochet flower, heart keychain and coasters, handmade by single mothers and rural women in India, helping them become independent.' },
  'PUFO-G04': { metaTitle: 'Onboarding Kit: New Hire Welcome Gift', metaDescription: 'A cotton tee, a desk buddy and bath salts to welcome someone on their first day. Packed by hand in India.' },
  'PUFO-G05': { metaTitle: 'Thank-You Trio: Bath Salt Gift Box', metaDescription: 'Three 250 g Epsom and Himalayan salt soaks in three moods, boxed to give. A thank-you gift for clients and teams.' },
  'PUFO-G06': { metaTitle: 'Bouquet Box: Crochet Flowers Gift Set', metaDescription: 'Five crochet flowers, a crochet bunny and a desk buddy. The crochet is made by single mothers and rural women in India, helping them become independent.' }
};
