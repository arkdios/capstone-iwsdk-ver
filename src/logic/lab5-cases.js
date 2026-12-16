// lab5-cases.js
// Table 1 of the lab slides (Phys124_144_Ex5_VectorForces_v3, slide 16).
// Each load is one pulley: the angle of the pulley and the mass that hangs on it.
// Cases A to C use two pulleys. Case D uses three.

export const LAB5_CASES = [
  { id: 'A', loads: [{ angleDeg: 30, massKg: 0.2 }, { angleDeg: 120, massKg: 0.2 }] },
  { id: 'B', loads: [{ angleDeg: 30, massKg: 0.2 }, { angleDeg: 80, massKg: 0.15 }] },
  { id: 'C', loads: [{ angleDeg: 5, massKg: 0.2 }, { angleDeg: 95, massKg: 0.15 }] },
  {
    id: 'D',
    loads: [
      { angleDeg: 40, massKg: 0.1 },
      { angleDeg: 100, massKg: 0.2 },
      { angleDeg: 235, massKg: 0.3 },
    ],
  },
];
