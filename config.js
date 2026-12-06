/**
 * NOCTIS — Global Configuration
 * Tune section heights, scroll chapter ranges, frame counts, asset paths,
 * dismantle callout coordinates, and lineup data here.
 */

window.NOCTIS_CONFIG = {
  // Viewport width below which the lighter -mobile frame sets are used
  mobileBreakpoint: 768,

  // Animation & rendering tuning
  scrollLerp: 0.15,       // Canvas frame smoothing per requestAnimationFrame tick
  cursorLerp: 0.18,       // Custom headlight cursor follow factor
  maxDpr: 2,              // Cap canvas devicePixelRatio for 60fps performance
  grainFps: 8,            // Film-grain tile shift rate (frames per second)
  lineupHoverDelayMs: 80, // Debounce hover across lineup slides

  // Preloader behaviour
  preloader: {
    heroInitialBatch: 40, // Reveal page once Hero frames 0001..0040 are decoded
  },

  // Image sequence definitions (1-indexed: frame_0001.webp .. frame_NNNN.webp)
  sequences: {
    hero: {
      count: 448,
      padLength: 4,
      startIndex: 1,
      desktopPath: 'assets/frames/hero/frame_{index}.webp',
      mobilePath: 'assets/frames/hero-mobile/frame_{index}.webp',
      reducedMotionFractions: [0, 0.35, 0.65, 1.0],
    },
    dismantle: {
      count: 150,
      padLength: 4,
      startIndex: 1,
      desktopPath: 'assets/frames/dismantle/frame_{index}.webp',
      mobilePath: 'assets/frames/dismantle-mobile/frame_{index}.webp',
      reducedMotionFractions: [0, 1.0],
    },
  },

  // Section heights in viewport height units (vh)
  sections: {
    hero: {
      heightVh: 600,
      fadeOutStart: 0.95, // Canvas fades to solid --asphalt over final 5%
      fadeOutEnd: 1.0,
      hud: {
        speedMin: 0,
        speedMax: 118,
        speedUnit: 'KM/H',
        distanceMin: 0.0,
        distanceMax: 4.2,
        distanceUnit: 'KM',
      },
      // Scroll progress ranges [start, end] for each Hero chapter
      chapters: [
        {
          id: 'ch-1',
          index: '01',
          start: 0.0,
          end: 0.12,
          // Keep chapter 1 visible immediately at load (progress = 0)
          immediateEntry: true,
        },
        {
          id: 'ch-2',
          index: '02',
          start: 0.22,
          end: 0.40,
        },
        {
          id: 'ch-3',
          index: '03',
          start: 0.50,
          end: 0.68,
        },
        {
          id: 'ch-4',
          index: '04',
          start: 0.80,
          end: 1.0,
          stayAtEnd: true,
        },
      ],
    },
    statement: {
      heightVh: 100,
    },
    dismantle: {
      heightVh: 350,
      calloutsStart: 0.70, // Callouts begin revealing sequentially after 70%
      // Coordinates are percentages of the rendered canvas/stage frame
      // Adjust dotX/dotY (point on component) and labelX/labelY (text anchor)
      callouts: [
        {
          id: 'callout-body',
          label: 'BODY',
          detail: 'Carbon composite monocoque',
          revealAt: 0.70,
          dotX: 56,
          dotY: 22,
          labelX: 74,
          labelY: 16,
          align: 'left',
        },
        {
          id: 'callout-light',
          label: 'LIGHT',
          detail: 'Single-line LED signature',
          revealAt: 0.76,
          dotX: 14,
          dotY: 51,
          labelX: 5,
          labelY: 22,
          align: 'left',
        },
        {
          id: 'callout-drive',
          label: 'DRIVE',
          detail: 'Dual axial-flux motors, 680 kW',
          revealAt: 0.82,
          dotX: 31,
          dotY: 61,
          labelX: 5,
          labelY: 82,
          align: 'left',
        },
        {
          id: 'callout-battery',
          label: 'BATTERY',
          detail: '110 kWh structural pack',
          revealAt: 0.88,
          dotX: 53,
          dotY: 72,
          labelX: 74,
          labelY: 84,
          align: 'left',
        },
      ],
    },
    lineup: {
      heightVh: 100,
    },
    reserve: {
      heightVh: 100,
    },
  },

  // Lineup models (01 GT-E open by default)
  lineup: [
    {
      id: 'gt-e',
      number: '01',
      name: 'GT-E',
      tagline: 'The grand tourer.',
      image: 'assets/cars/gt-e.webp',
      fallbackImage: 'assets/frames/dismantle/frame_0001.webp',
      alt: 'NOCTIS GT-E matte graphite grand tourer coupe in side profile with illuminated light bars',
      specs: [
        { label: 'RANGE', value: '640 km' },
        { label: '0–100 KM/H', value: '3.1 s' },
        { label: 'POWER', value: '680 kW' },
      ],
      swatches: [
        { name: 'Matte Graphite', hex: '#2B2E33' },
        { name: 'Obsidian', hex: '#111317' },
        { name: 'Satin Bone', hex: '#D8D4CC' },
        { name: 'Midnight Blue', hex: '#141D2B' },
      ],
    },
    {
      id: 's',
      number: '02',
      name: 'S',
      tagline: 'Four doors, no compromise.',
      image: 'assets/cars/s.webp',
      fallbackImage: 'assets/frames/dismantle/frame_0001.webp',
      alt: 'NOCTIS S four-door satin bone white sport sedan in side profile with illuminated light bars',
      specs: [
        { label: 'RANGE', value: '600 km' },
        { label: '0–100 KM/H', value: '3.6 s' },
        { label: 'POWER', value: '520 kW' },
      ],
      swatches: [
        { name: 'Satin Bone', hex: '#DDD9D0' },
        { name: 'Matte Graphite', hex: '#2B2E33' },
        { name: 'Titanium', hex: '#636870' },
        { name: 'Obsidian', hex: '#111317' },
      ],
    },
    {
      id: 'x',
      number: '03',
      name: 'X',
      tagline: 'Higher, never heavier.',
      image: 'assets/cars/x.webp',
      fallbackImage: 'assets/frames/dismantle/frame_0001.webp',
      alt: 'NOCTIS X midnight blue coupe SUV in side profile with illuminated light bars',
      specs: [
        { label: 'RANGE', value: '560 km' },
        { label: '0–100 KM/H', value: '4.2 s' },
        { label: 'POWER', value: '480 kW' },
      ],
      swatches: [
        { name: 'Midnight Blue', hex: '#141D2B' },
        { name: 'Matte Graphite', hex: '#2B2E33' },
        { name: 'Deep Slate', hex: '#3A414A' },
        { name: 'Satin Bone', hex: '#DDD9D0' },
      ],
    },
    {
      id: 'r',
      number: '04',
      name: 'R',
      tagline: 'Built for the track.',
      image: 'assets/cars/r.webp',
      fallbackImage: 'assets/frames/dismantle/frame_0001.webp',
      alt: 'NOCTIS R satin black two-seat track coupe with fixed rear wing and red accents in side profile',
      specs: [
        { label: 'RANGE', value: '420 km' },
        { label: '0–100 KM/H', value: '2.4 s' },
        { label: 'POWER', value: '900 kW' },
      ],
      swatches: [
        { name: 'Satin Black / Signal Red', hex: '#121316' },
        { name: 'Taillight Red', hex: '#E1251B' },
        { name: 'Raw Carbon', hex: '#24262A' },
        { name: 'Tungsten', hex: '#52565E' },
      ],
    },
    {
      id: 'one',
      number: '05',
      name: 'ONE',
      tagline: 'The future, early.',
      image: 'assets/cars/one.webp',
      fallbackImage: 'assets/frames/dismantle/frame_0001.webp',
      alt: 'NOCTIS ONE liquid silver concept electric hypercar in ultra-low side profile',
      specs: [
        { label: 'STATUS', value: 'Concept' },
        { label: 'ARCHITECTURE', value: '900V' },
        { label: 'PRODUCTION', value: 'Limited' },
      ],
      swatches: [
        { name: 'Liquid Silver', hex: '#AEB4BD' },
        { name: 'Raw Aluminum', hex: '#8A8F98' },
        { name: 'Obsidian', hex: '#111317' },
        { name: 'Xenon Ice', hex: '#CFE3FF' },
      ],
    },
  ],
};
