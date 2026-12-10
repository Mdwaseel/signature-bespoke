// Scroll-driven state for the suit assembly. GSAP tweens these numbers,
// the three.js scene reads them every frame.
export const assembly = {
  shirt: 0,
  tie: 0,
  jacket: 0,
  lapels: 0,
  sleeves: 0,
  pockets: 0,
  buttons: 0,
  square: 0,
  stitch: 0, // 0..1, the needle bastes the back seam
  spin: 0, // 0..1, one full turn
  camZ: 7.4,
  camY: 0.2,
  camX: 0,
  lookY: 0,
  lookX: 0,
  sway: 1, // idle sway amount
}

export type Group = Exclude<keyof typeof assembly, 'stitch' | 'spin' | 'camZ' | 'camY' | 'camX' | 'lookY' | 'lookX' | 'sway'>

export const groupOf = (name: string): Group | 'base' | null => {
  if (name.startsWith('Shirt_')) return 'shirt'
  if (name.startsWith('Tie_')) return 'tie'
  if (name === 'Jacket_Body' || name === 'Jacket_FrontEdge_Overlap' || name === 'Back_Centre_Seam') return 'jacket'
  if (name === 'Jacket_Collar' || name.startsWith('Lapel_')) return 'lapels'
  if (name.startsWith('Sleeve_')) return 'sleeves'
  if (name.startsWith('Pocket_Flap') || name.startsWith('Pocket_Jet') || name === 'Breast_Welt' || name.startsWith('Back_Vent')) return 'pockets'
  if (name.startsWith('Button_')) return 'buttons'
  if (name === 'Pocket_Square_Linen') return 'square'
  if (name === 'Mannequin_ROOT') return 'base'
  return null
}

export const stages = [
  {
    key: 'cloth',
    title: 'The cloth',
    body: 'A commission begins as a length of cloth. The pattern is chalked onto it from the client\u2019s own measures while the form is dressed to receive it.',
  },
  {
    key: 'cut',
    title: 'The cut',
    body: 'The shears follow the chalk. Fronts, back, sleeves and lapels are cut by hand from the one length, so the cloth runs true through the whole garment.',
  },
  {
    key: 'jacket',
    title: 'The canvas',
    body: 'The fronts go onto a full horsehair canvas, shaped by hand, so the chest rolls and the jacket sits with life rather than lying flat.',
  },
  {
    key: 'lapels',
    title: 'The lapel',
    body: 'A peak lapel, double breasted. The line of the lapel sets the line of the silhouette, which is where a House is recognised.',
  },
  {
    key: 'sleeves',
    title: 'The sleeve',
    body: 'Sleeves set to the shoulder with the pitch of the arm as it hangs. The lining is Bemberg, in burgundy.',
  },
  {
    key: 'stitch',
    title: 'The seam',
    body: 'Basted by hand in white thread. The fronts are held to the canvas and the back seam is set, stitch by stitch, before anything is sewn for good.',
  },
  {
    key: 'pockets',
    title: 'The details',
    body: 'Jetted pockets with flaps, a breast welt, side vents. Cut last, noticed first.',
  },
  {
    key: 'buttons',
    title: 'The finishing',
    body: 'Horn buttons, six on two. A linen square. Several fittings refine the whole before the commission is collected.',
  },
] as const

export const annotations: { mesh: string; label: string; group: Group; offset: [number, number, number] }[] = [
  // offset: [leader length factor, vertical nudge]
  { mesh: 'Shirt_Collar_Point_L', label: 'White poplin, cut to the collar', group: 'shirt', offset: [1.6, 0.4, 0] },
  { mesh: 'Tie_Knot', label: 'Silk repp tie', group: 'tie', offset: [1.0, -0.6, 0] },
  { mesh: 'Lapel_Left_Peak', label: 'Peak lapel, double breasted', group: 'lapels', offset: [1.2, -1.3, 0] },
  { mesh: 'Sleeve_Left', label: 'Sleeve, Bemberg lined', group: 'sleeves', offset: [0.8, -0.8, 0] },
  { mesh: 'Pocket_Flap_Left', label: 'Jetted pocket, flapped', group: 'pockets', offset: [0.9, 0, 0] },
  { mesh: 'Button_Jacket_2L', label: 'Horn buttons, six on two', group: 'buttons', offset: [2.2, 0.8, 0] },
  { mesh: 'Pocket_Square_Linen', label: 'Linen square', group: 'square', offset: [1.4, 1.1, 0] },
]
