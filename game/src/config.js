// Aurora Sheet — sheet geometry and tuning, in one place so physics, AI and
// rendering all agree on where the house, lines and hack are.
export const VIEW = { width: 1280, height: 720 };
export const SHEET = {
  left: 292, right: 988, top: 18, bottom: 702,
  centreX: 640,
  houseY: 196, houseR: 152,          // 12-foot ring
  rings: [152, 102, 52, 20],         // 12 / 8 / 4 foot + button
  teeY: 196, backY: 44, hogY: 468, hackY: 648,
};
export const STONE_R = 23;
export const TEAMS = [
  { id: 'red', name: 'Aurora Red', short: 'RED', handle: '#d92b3a', handleDark: '#8f1420', glow: '#ff5a68' },
  { id: 'yellow', name: 'Solar Yellow', short: 'YEL', handle: '#f2b705', handleDark: '#9a7200', glow: '#ffd94d' },
];
export const MATCH = { ends: 4, stonesPerTeam: 8 };
export const PHYSICS = {
  friction: 58,          // px/s^2 ice deceleration for a running stone
  sweepFriction: 0.52,   // sweeping polishes the path: far less drag
  sweepCurl: 0.30,       // ...and holds the line straighter
  curl: 26,              // peak lateral acceleration from the turn, px/s^2
  restitution: 0.93,     // granite on granite is lively
  stopSpeed: 4.5,
  minThrow: 70, maxThrow: 430,   // 46% ≈ draw to the button, 34% ≈ guard
};
export const POWER = { draw: 46, guard: 31, takeout: 82 }; // reference weights, %
export function powerToSpeed(power) {
  return PHYSICS.minThrow + (PHYSICS.maxThrow - PHYSICS.minThrow) * (power / 100);
}
export function speedToPower(speed) {
  return ((speed - PHYSICS.minThrow) / (PHYSICS.maxThrow - PHYSICS.minThrow)) * 100;
}
