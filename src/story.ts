export type Point = [number, number, number]
export const phases = ['Approach', 'First contact', 'Turning point', 'Breakthrough']
export const stories = [
  {
    name: 'Omaha Beach',
    location: 'Normandy, France',
    date: 'June 6, 1944 · 06:30',
    lines: [
      'The first assault waves head for the Normandy bluffs.',
      'Landing ramps fall under fire from the bluffs.',
      'Small groups move inland through the beach obstacles.',
      'Infantry find narrow routes up the bluffs.',
    ],
    units: [
      [
        'Higgins boat',
        'Landing craft · LCVP',
        '11 m long / 36 troops',
        'A shallow draft and hinged bow let infantry disembark directly into the surf.',
      ],
      [
        'Assault section',
        'Infantry',
        'M1 rifle / .30 caliber',
        'Scattered landings mixed units along the waterline. Engineers worked to clear lanes between obstacles.',
      ],
      [
        'Sherman DD',
        'Amphibious tank',
        '75 mm gun / crew of 5',
        'Many amphibious Shermans foundered offshore. Survivors gave the infantry direct fire support.',
      ],
      [
        'Coastal casemate',
        'Fortification',
        'Reinforced concrete / gun embrasure',
        'Interlocking fields of fire covered the beach exits.',
      ],
      [
        'Czech hedgehog',
        'Landing obstacle',
        'Three crossed steel beams',
        'At high tide these obstacles could tear open the hull of a landing craft.',
      ],
    ],
  },
  {
    name: 'Bastogne',
    location: 'Ardennes, Belgium',
    date: 'December 22, 1944 · Twilight',
    lines: [
      'American defenders hold the roads into Bastogne.',
      'Armored columns close on the frozen perimeter.',
      'Clearing skies allow supply drops from December 23.',
      'A relief column reaches the town on December 26.',
    ],
    units: [
      [
        'M4A3E8 Sherman',
        'Medium tank',
        '76 mm gun / crew of 5',
        'Wide tracks and horizontal volute springs helped the Easy Eight over rough ground.',
      ],
      [
        'Panther Ausf. G',
        'Medium tank',
        'Long 75 mm gun / crew of 5',
        'Sloped frontal armor protected the crew, but narrow wooded roads constrained maneuver.',
      ],
      [
        'M3 half-track',
        'Troop carrier',
        '6.2 m long / .50 caliber mount',
        'Front wheels guided this tracked transport alongside armored formations.',
      ],
      [
        'Rifle section',
        'Perimeter defense',
        'M1 rifles / entrenching tools',
        'Foxholes in the frozen tree line offered some protection from shell fragments.',
      ],
      [
        'Supply canopy',
        'Air resupply',
        'Parachute / cargo bundle',
        'Transport crews dropped ammunition, rations and medical supplies inside the perimeter.',
      ],
    ],
  },
  {
    name: 'Midway',
    location: 'North Pacific Ocean',
    date: 'June 4, 1942 · 10:22',
    lines: [
      'American dive-bombers locate the Japanese carriers.',
      'Anti-aircraft fire follows the dive from altitude.',
      'Direct hits ignite fires across the flight decks.',
      'Three Japanese carriers are crippled within minutes.',
    ],
    units: [
      [
        'Fleet carrier',
        'Mobile airfield',
        'Flight deck over 200 m / arresting gear',
        'This composite carrier represents the Japanese force caught during morning flight operations.',
      ],
      [
        'SBD Dauntless',
        'Dive-bomber',
        '12.7 m span / crew of 2',
        'Perforated dive brakes helped pilots maintain a steep, controlled attack.',
      ],
      [
        'Destroyer',
        'Carrier screen',
        'Torpedoes / dual-purpose guns',
        'Escorts guarded the carriers and maneuvered to bring anti-aircraft guns to bear.',
      ],
      [
        'Island',
        'Flight operations',
        'Bridge / signal mast',
        'The compact island gave deck crews room to move aircraft between lifts and takeoff positions.',
      ],
      [
        'AA battery',
        'Air defense',
        'Twin automatic cannon',
        'Gunners tracked aircraft through abrupt changes of direction and altitude.',
      ],
    ],
  },
]
export function clamp(n: number, a = 0, b = 1) {
  return Math.max(a, Math.min(n, b))
}
export const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const phase = (t: number) => Math.min(3, Math.floor(clamp(t, 0, 90) / 22.5))
export function advance(t: number, delta: number, speed: number) {
  return (t + delta * speed) % 90
}
export function switchStory(index: number) {
  if (!Number.isInteger(index) || !stories[index]) throw Error('Unknown theater')
  return { index, time: 0, selected: -1, director: true }
}
// Eye, aim, end eye, end aim. A quick eased travel joins adjacent rails.
type Rail = [Point, Point, Point, Point]
const rails: Rail[][] = [
  [
    [
      [4.98, 5.75, 28.28],
      [-3.7, 2.12, 6],
      [2.4, 3.6, 20],
      [-3, 1.91, 4],
    ],
    [
      [2.78, 2.83, -2.6],
      [-3, 1.26, 4.5],
      [1.2, 3.65, -13],
      [-3, 2.16, -5],
    ],
    [
      [14.3, 6.51, -17.25],
      [5.04, 2.38, -10.4],
      [13.38, 7.77, -23.8],
      [5.04, 3.51, -16.55],
    ],
    [
      [-9.3, 10.9, -11],
      [-10, 7, -23],
      [-12.7, 14.39, -27],
      [-10.83, 10.46, -39],
    ],
  ],
  [
    [
      [-10, 4.2, 16],
      [0, 2.6, 1],
      [-7.9, 2.5, 10],
      [-1, 1.72, 1],
    ],
    [
      [9, 3, -7],
      [2, 1, -13],
      [9, 2, -9],
      [3, 1, -14],
    ],
    [
      [2.5, 7, 12],
      [0, 16.5, -12],
      [-4, 5, 10],
      [0, 4, -9],
    ],
    [
      [-9, 7, 8],
      [0, 2, 30],
      [-10, 4, -2],
      [0, 1.5, 7],
    ],
  ],
  [
    [
      [62, 29, 69],
      [0, 9, 6],
      [43, 24, 58],
      [0, 9, 2],
    ],
    [
      [-32, 17, -38],
      [0, 5, -9],
      [-30, 12, -28],
      [0, 5, -6],
    ],
    [
      [30, 22, 46],
      [0, 8, 3],
      [38, 17, 26],
      [0, 8, 1],
    ],
    [
      [35, 55, 60],
      [-10, 5, -46],
      [-15, 68, 61],
      [-11, 4, -53],
    ],
  ],
]
function lerpPoint(a: Point, b: Point, k: number): Point {
  return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
}
export function shot(index: number, t: number, portrait = false) {
  const p = phase(t),
    u = clamp(t / 22.5 - p),
    r = rails[index][p],
    last = rails[index][Math.max(0, p - 1)]
  const blend = p ? ease(u * 14) : 1
  const target = lerpPoint(last[3], lerpPoint(r[1], r[3], ease(u)), blend)
  const eye = lerpPoint(last[2], lerpPoint(r[0], r[2], ease(u)), blend)
  eye[1] += Math.sin(Math.PI * blend) * (index === 2 ? 36 : 9)
  if (!portrait && index === 2 && p === 0) {
    const lead = 1 - ease((t - 10) / 12.5)
    target[1] += 3.75 * lead
    eye[1] += (10 + 3 * ease(t / 10)) * lead
    eye[0] += 3 * lead
    eye[2] += 3 * lead
  }
  // In portrait the foxhole and Sherman need a shallower viewing angle as
  // well as extra distance. Blend out to the shared second shot.
  if (portrait && index === 1 && p < 2) {
    const k = p === 0 ? 1 : 1 - blend
    const u0 = p === 0 ? ease(u) : 1
    target[0] = mix(target[0], -2.85, k)
    eye[0] = mix(eye[0], -6.5 - 1.5 * u0, k)
    eye[2] = mix(eye[2], 19.8 - 0.4 * u0, k)
  }
  if (!portrait) return { target, eye }
  // Let the portrait correction travel with its rail at the joins.
  const weight = (segment: number) => (p === segment ? blend : p === segment + 1 ? 1 - blend : 0)
  let pullback = 1.24
  if (index === 0) {
    target[0] -= 1.64 * weight(0)
    target[2] = mix(target[2], 8, weight(0))
    target[1] = mix(target[1], 1.94, weight(0))
    eye[0] -= 2.64 * weight(1)
    eye[1] += 1.17 * weight(1) + 2.28 * weight(2)
    eye[2] += 2.11 * weight(2)
    target[0] += 0.4 * weight(2)
    target[2] -= 1.17 * weight(2)
    pullback += 0.54 * weight(2)
  } else if (index === 1) {
    target[0] = mix(target[0], 3.08, weight(1))
    target[2] = mix(target[2], -15.31, weight(1))
    target[1] = mix(target[1], 1.475, weight(1))
    pullback = 1.38 + 0.16 * weight(3)
  } else {
    pullback = 1.42 - 0.4 * weight(3)
    if (p === 3) {
      // The last phone shot follows the fleet diagonally so all three fires
      // fall within the narrow field of view. Keep a reachable orbit pivot.
      const high = lerpPoint([112, 149, 133], [78, 157, 150], ease(u))
      const aim = lerpPoint([17, 3, -42], [6, 3, -42], ease(u))
      return {
        eye: lerpPoint(lerpPoint(target, eye, pullback), high, blend),
        target: lerpPoint(target, lerpPoint(high, aim, 0.54), blend),
      }
    }
  }
  return { target, eye: lerpPoint(target, eye, pullback) }
}
