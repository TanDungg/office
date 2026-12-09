import { ObstacleBox, StationDef, StationId, Vec2 } from './types';
import { CharacterId } from '../engine/types';

export const WORLD_HALF_W = 11.5;
export const WORLD_HALF_D = 8.5;
export const PLAYER_RADIUS = 0.42;

export const STATIONS: Record<StationId, StationDef> = {
  my_desk: {
    id: 'my_desk',
    label: { vi: 'Bàn của bạn', en: 'Your Desk' },
    actionLabel: { vi: 'Code KPI', en: 'Work KPI' },
    x: -5.5,
    z: 3.2,
    interactRadius: 1.9,
    color: '#38bdf8',
  },
  coffee_bar: {
    id: 'coffee_bar',
    label: { vi: 'Quầy Cà Phê', en: 'Espresso Bar' },
    actionLabel: { vi: 'Pha Cà Phê', en: 'Brew Coffee' },
    x: -8.5,
    z: -4.8,
    interactRadius: 2.0,
    color: '#f59e0b',
    isSlackingStation: true,
  },
  snack_fridge: {
    id: 'snack_fridge',
    label: { vi: 'Góc Sofa & Trà Sữa', en: 'Lounge & Boba' },
    actionLabel: { vi: 'Thư giãn', en: 'Chill Break' },
    x: -8.5,
    z: 5.5,
    interactRadius: 2.1,
    color: '#a78bfa',
    isSlackingStation: true,
  },
  printer: {
    id: 'printer',
    label: { vi: 'Máy In & Hồ Sơ', en: 'Printer Hub' },
    actionLabel: { vi: 'In Báo Cáo', en: 'Print Docs' },
    x: 0,
    z: -5.8,
    interactRadius: 1.9,
    color: '#2dd4bf',
  },
  intern_desk: {
    id: 'intern_desk',
    label: { vi: 'Bàn Bé Nam Intern', en: 'Intern Desk' },
    actionLabel: { vi: 'Cứu Bug', en: 'Fix Bug' },
    x: 2.5,
    z: 3.5,
    interactRadius: 1.9,
    color: '#34d399',
  },
  meeting_room: {
    id: 'meeting_room',
    label: { vi: 'Phòng Họp Kính', en: 'Meeting Room' },
    actionLabel: { vi: 'Họp Khách', en: 'Client Sync' },
    x: 7.8,
    z: -4.8,
    interactRadius: 2.2,
    color: '#fb923c',
  },
  boss_office: {
    id: 'boss_office',
    label: { vi: 'Phòng Sếp Minh', en: 'Boss Office' },
    actionLabel: { vi: 'Nộp Slide', en: 'Deliver Deck' },
    x: 8.2,
    z: 4.5,
    interactRadius: 2.1,
    color: '#f43f5e',
  },
};

export const STATION_LIST: StationDef[] = Object.values(STATIONS);

// Solid furniture hitboxes that block player walking (kept slightly tighter than visual meshes so navigation feels forgiving)
export const OBSTACLES: ObstacleBox[] = [
  // My desk table
  { minX: -6.7, maxX: -4.3, minZ: 1.6, maxZ: 2.6 },
  // Intern desk table
  { minX: 1.3, maxX: 3.7, minZ: 1.9, maxZ: 2.9 },
  // Tech Lead desk (center-left)
  { minX: -2.4, maxX: -0.2, minZ: 1.9, maxZ: 2.9 },
  // Coffee counter (top-left)
  { minX: -10.5, maxX: -7.1, minZ: -7.5, maxZ: -5.9 },
  // Lounge sofa (bottom-left)
  { minX: -10.7, maxX: -7.6, minZ: 5.9, maxZ: 7.5 },
  // Printer hub
  { minX: -1.1, maxX: 1.1, minZ: -7.5, maxZ: -6.4 },
  // Meeting room oval table
  { minX: 6.4, maxX: 9.2, minZ: -6.4, maxZ: -4.8 },
  // Boss executive desk
  { minX: 7.0, maxX: 9.6, minZ: 5.2, maxZ: 6.4 },
];

export interface NpcBlueprint {
  id: CharacterId;
  isBoss: boolean;
  speed: number;
  visionRange: number;
  visionHalfAngle: number;
  waypoints: Vec2[];
}

export const NPC_BLUEPRINTS: NpcBlueprint[] = [
  {
    id: 'boss_minh',
    isBoss: true,
    speed: 2.55,
    visionRange: 5.4,
    visionHalfAngle: Math.PI / 4.2,
    waypoints: [
      { x: 6.2, z: 3.4 },
      { x: 0.5, z: 0.2 },
      { x: -5.4, z: -0.4 },
      { x: -6.5, z: -3.2 },
      { x: -4.2, z: 0.4 },
      { x: -6.4, z: 4.6 },
      { x: -2.8, z: 0.2 },
      { x: 4.5, z: -2.2 },
      { x: 6.2, z: 3.4 },
    ],
  },
  {
    id: 'intern_nam',
    isBoss: false,
    speed: 1.5,
    visionRange: 0,
    visionHalfAngle: 0,
    waypoints: [
      { x: 3.8, z: 3.8 },
      { x: 3.8, z: 0.4 },
      { x: 1.2, z: -3.6 },
      { x: -6.4, z: -3.6 },
      { x: 0.2, z: -0.2 },
      { x: 3.8, z: 3.8 },
    ],
  },
  {
    id: 'peer_linh',
    isBoss: false,
    speed: 1.7,
    visionRange: 0,
    visionHalfAngle: 0,
    waypoints: [
      { x: -6.2, z: 5.2 },
      { x: -3.4, z: 4.2 },
      { x: -3.4, z: 0.4 },
      { x: -6.6, z: -3.2 },
      { x: -3.4, z: 0.4 },
      { x: -6.2, z: 5.2 },
    ],
  },
  {
    id: 'lead_tuan',
    isBoss: false,
    speed: 1.4,
    visionRange: 0,
    visionHalfAngle: 0,
    waypoints: [
      { x: -1.3, z: 3.8 },
      { x: -1.3, z: 0.5 },
      { x: 0.8, z: -4.2 },
      { x: -1.3, z: 0.5 },
      { x: -1.3, z: 3.8 },
    ],
  },
  {
    id: 'hr_lan',
    isBoss: false,
    speed: 1.65,
    visionRange: 0,
    visionHalfAngle: 0,
    waypoints: [
      { x: 4.8, z: -3.2 },
      { x: 4.8, z: 1.4 },
      { x: -1.0, z: -1.2 },
      { x: 4.8, z: -3.2 },
    ],
  },
];
