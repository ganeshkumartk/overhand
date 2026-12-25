// Fixed words of the brand: the three shelves, the crafts and the people a gift can be for. Products, categories, boxes and settings live in the store.
import type { Shelf, Who } from './store/types.ts';

export interface ShelfInfo { name: string; line: string; why: string }
export interface Craft { name: string; place: string; gi?: boolean; img: string; text: string; look: string }
export interface WhoInfo { id: Who; say: string; occ: string; budget: number }

export const SHELVES: Record<Shelf, ShelfInfo> = {
  finish: { name: 'To finish', line: 'Eaten, burned or brewed within weeks.', why: 'It gives people a reason to open the box today. Something to share at the desk also starts a conversation.' },
  use: { name: 'To use', line: 'In the hand most days.', why: 'This piece does the remembering for you. It has to be better than the one they already own or it goes in a drawer.' },
  keep: { name: 'To keep', line: 'Still there in ten years.', why: 'This is the piece that moves house with them. It carries most of the money and it earns it slowly.' },
};

export const CRAFTS: Record<string, Craft> = {
  channapatna: { name: 'Channapatna lac turning', place: 'Channapatna, Karnataka', gi: true, img: 'wooden-turned-toys-or-lacquer-wood', text: 'Soft wood is turned on a lathe and a stick of coloured lac is pressed against it while it spins. Heat from the friction melts the lac into the grain. There is no brush and no paint, which is why it is safe for a child and why the colour does not flake.', look: 'Look for fine rings where the lac stopped and started.' },
  bidri: { name: 'Bidriware', place: 'Bidar, Karnataka', gi: true, img: 'bidri-or-dark-metal-vessel', text: 'A zinc and copper casting is engraved by hand, silver is hammered into the lines and the surface is treated with a paste made from local soil. The base turns black and the silver does not.', look: 'Run a finger over it. The silver should be level with the black.' },
  silk: { name: 'Karnataka mulberry silk', place: 'Mysuru and Ramanagara, Karnataka', gi: true, img: 'silk-fabric', text: 'Ramanagara is known for its cocoon market and Mysuru for its weaving. Mysore silk is a registered geographical indication. We use that name only for cloth that comes from there and we call everything else mulberry silk.', look: 'Turn it over. A woven border reads the same on the back.' },
  coorg: { name: 'Coorg arabica', place: 'Kodagu, Karnataka', gi: true, img: 'coffee-beans-bag', text: 'Coffee grown under forest shade beside pepper vines and orange trees. It ripens slowly and tastes softer than coffee grown in open sun.', look: 'Check the roast date. Ours is on the tin.' },
  mysuru: { name: 'Mysuru incense and sandal', place: 'Mysuru, Karnataka', gi: true, img: 'incense', text: 'Paste is rolled by hand on to bamboo and dried in the shade. Mysore agarbathi and Mysore sandal soap both have a geographical indication.', look: 'A hand-rolled stick is very slightly uneven.' },
  brass: { name: 'Brass and bell metal', place: 'Karnataka, Tamil Nadu and Moradabad', img: 'hands-metalwork-hammering', text: 'Bowls are beaten from a flat disc. Lamps are cast and then turned. Both are finished by hand with tamarind, which cleans brass better than most things sold for the job.', look: 'Tap a beaten bowl. It should ring.' },
  copper: { name: 'Beaten copper', place: 'Karnataka and Maharashtra', img: 'copper-bottle-or-vessel', text: 'Every hammer mark makes the metal harder. That is why old copper vessels are covered in them. A smooth copper bottle of the same thickness dents more easily.', look: 'The marks should overlap and never line up perfectly.' },
  clay: { name: 'Wheel-thrown stoneware', place: 'Bengaluru and Khurja', img: 'hands-pottery-wheel', text: 'Thrown on a wheel, dried for a week and fired twice. The second firing sets the glaze and decides the final colour, so a shelf of one glaze is never exactly one colour.', look: 'Turn it upside down. The foot tells you how it was made.' },
  loom: { name: 'Handloom cotton', place: 'North Karnataka and Kerala', img: 'hands-weaving-loom', text: 'Two feet and two hands make each line of cloth. A weaver finishes a few metres in a day, so large orders are planned by the loom and not by the week.', look: 'Tiny gaps at the edge are the pins that held the cloth.' },
  leather: { name: 'Saddle-stitched leather', place: 'Bengaluru and Chennai', img: 'hands-leather-stitching', text: 'One thread and two needles pass through every hole from both sides. If one stitch breaks the others hold. A machine cannot do this.', look: 'Stitches should lean the same way on both sides.' },
  wood: { name: 'Mango wood and joinery', place: 'Bengaluru and Saharanpur', img: 'hands-woodturning-or-carving', text: 'We use mango wood because the trees are felled when they stop giving fruit. We do not use rosewood. It is protected, it needs papers to move and it should be left alone.', look: 'Joints at the corner with no nail and no filler.' },
  paper: { name: 'Cotton-rag paper', place: 'Bengaluru and Puducherry', img: 'handmade-paper', text: 'Offcuts from garment factories are beaten to pulp and lifted out of water one sheet at a time. No tree is involved. The box itself is covered in it.', look: 'Hold it to the light and you can see the fibres.' },
  cacao: { name: 'South Indian cacao', place: 'Kerala, Karnataka and Tamil Nadu', img: 'dark-chocolate', text: 'Cacao grows between coconut and areca palms in the south. Small makers buy the pods direct and do the fermenting themselves.', look: 'A clean snap when it breaks.' },
  ghats: { name: 'Forest honey', place: 'Western Ghats', img: 'honey-jar', text: 'Collected from wild and semi-wild hives, strained and never heated. It crystallises in winter. That is normal and warm water fixes it.', look: 'The colour changes from batch to batch.' },
  nilgiri: { name: 'Nilgiri tea', place: 'The Nilgiris, Tamil Nadu', img: 'tea-leaves-tin', text: 'Leaf picked in the coldest weeks grows slowly and tastes lighter.', look: 'Whole, twisted leaves and very little dust.' },
  malabar: { name: 'Malabar spices', place: 'Kerala', img: 'spices', text: 'Bought whole and packed whole.', look: 'Break one. The smell should be immediate.' },
  kitchen: { name: 'Small-batch kitchen', place: 'Bengaluru', img: 'dry-fruits-nuts', text: 'Roasted in trays the week the box is packed.', look: 'No oil on your fingers.' },
};
export const MARKS: Record<string, string> = {
  'screen print': 'Flat ink in one to four colours. The usual choice for cloth, paper and plastic.',
  'uv print': 'Full colour, cured with light. Good for photographs and hard surfaces.',
  'laser engraving': 'Cut into metal, wood or glaze. No colour. It lasts as long as the piece.',
  embroidery: 'Stitched in thread. Best for caps, shirts and bags.',
  deboss: 'Pressed into leather or paper without ink. You find it with a finger.',
  foil: 'A thin layer of metal pressed on leather or paper. Good for names.',
  sublimation: 'Colour that goes into the surface. For white mugs and polyester.',
  'woven label': 'A small label sewn into the seam.',
  'paper band': 'Printed on the paper band. It comes off with the wrapping.',
  'pressed in clay': 'Stamped into the foot before firing.',
};
export const WHO: WhoInfo[] = [
  { id: 'joiners', say: 'new joiners', occ: 'employee-welcome-kits', budget: 2500 },
  { id: 'team', say: 'our whole team', occ: 'work-anniversary-gifts', budget: 3000 },
  { id: 'clients', say: 'clients', occ: 'client-gifts', budget: 4500 },
  { id: 'board', say: 'our board and founders', occ: 'leadership-and-board-gifts', budget: 9000 },
  { id: 'diwali', say: 'everyone at Diwali', occ: 'diwali-corporate-gifts', budget: 4500 },
  { id: 'leaving', say: 'someone who is leaving', occ: 'farewell-and-retirement-gifts', budget: 6500 },
  { id: 'event', say: 'guests at an event', occ: 'event-and-conference-gifts', budget: 2000 },
];

