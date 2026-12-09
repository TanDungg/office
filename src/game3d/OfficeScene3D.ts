import * as THREE from 'three';
import { PlayerAvatarConfig } from '../engine/types';
import type { LifeState, SceneEnvironment } from '../lifeSim/types';
import { getOutfitModeForLife } from '../lifeSim/lifeEngine';
import {
  animateCharacterRig,
  applyOutfitMode,
  CharacterActionAnim,
  CharacterMeshRig,
  createNpc3DMesh,
  createPlayer3DMesh,
  OutfitMode,
} from './characterMesh';
import {
  STATION_LIST,
  STATIONS,
  WORLD_HALF_D,
  WORLD_HALF_W,
} from './officeLayout';
import {
  createAsphaltTexture,
  createOfficeTileTexture,
  createSidewalkTexture,
  createSignboardTexture,
  createWoodFloorTexture,
} from './proceduralTextures';
import { OfficeSimState, ProjectedMarker, StationId, Vec2 } from './types';

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity?: number;
}

function mapLifeActionToAnim(actionId: string): CharacterActionAnim {
  switch (actionId) {
    case 'wake_up':
      return 'wake_stretch';
    case 'snooze_15m':
    case 'sleep_next_day':
      return 'sleep';
    case 'brush_wash':
      return 'brush_teeth';
    case 'shower_dress':
    case 'evening_shower':
      return 'shower';
    case 'cook_noodles':
    case 'dinner_cook':
    case 'prep_lunchbox':
      return 'cook';
    case 'buy_banh_mi':
      return 'eat_banh_mi';
    case 'buy_pho':
    case 'dinner_out':
    case 'eat_lunchbox':
    case 'eat_com_tam':
    case 'eat_team_hotpot':
      return 'eat';
    case 'buy_street_coffee':
    case 'buy_specialty_coffee':
    case 'boba_chat':
      return 'drink';
    case 'self_study':
    case 'work_thru_lunch':
      return 'type_study';
    case 'evening_relax':
      return 'relax_game';
    case 'power_nap':
      return 'nap_sit';
    case 'commute_motorbike':
      return 'ride_scooter';
    case 'commute_bus':
    case 'commute_grab':
      return 'hail_ride';
    case 'leave_home':
      return 'open_door';
    default:
      return 'work';
  }
}

export type CameraMode =
  | 'orbit_menu'
  | 'desk_view'
  | 'follow_player'
  | 'overview_roam'
  | 'home_view'
  | 'street_view';

export class OfficeScene3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private resizeObserver: ResizeObserver;

  private officeGroup = new THREE.Group();
  private homeGroup = new THREE.Group();
  private streetGroup = new THREE.Group();
  private activeEnv: SceneEnvironment = 'office';
  private dayMinutes = 510;

  private floorPlane: THREE.Mesh;
  private raycaster = new THREE.Raycaster();
  private pointerDownPos: { x: number; y: number } | null = null;

  private playerRig: CharacterMeshRig;
  private npcRigs = new Map<string, CharacterMeshRig>();
  private stationRings = new Map<StationId, THREE.Mesh>();
  private stationBeacons = new Map<StationId, THREE.Mesh>();
  private clickMarker: THREE.Mesh;
  private guideArrow: THREE.Mesh;
  private particles: BurstParticle[] = [];
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private myScreenMat: THREE.MeshStandardMaterial | null = null;
  private homeWindowMat: THREE.MeshBasicMaterial | null = null;
  private homeLampLight: THREE.PointLight | null = null;
  private skyTargetColor = new THREE.Color('#d4e8fb');
  private fogRef!: THREE.FogExp2;
  private ownedTextures: THREE.Texture[] = [];
  private actionFxTimer = 0;
  private currentOutfitMode: OutfitMode = 'office_work';

  private cameraMode: CameraMode = 'orbit_menu';
  private cameraTarget = new THREE.Vector3(0, 0.8, 0);
  private orbitAngle = 0.6;
  private zoomFactor = 1.0;
  private panOffset = new THREE.Vector2(0, 0);
  private panVelocity = new THREE.Vector2(0, 0);
  private recenteringPan = false;
  private activePointers = new Map<number, { x: number; y: number }>();
  private dragPointerId: number | null = null;
  private lastDragPos: { x: number; y: number } | null = null;
  private lastDragTime = 0;
  private isDraggingMap = false;
  private lastPinchDist: number | null = null;
  private onFloorTargetCallback?: (pos: Vec2) => void;
  private onPanStateChangeCallback: ((isPanned: boolean) => void) | null = null;
  private lastReportedPanned = false;

  constructor(
    container: HTMLElement,
    playerConfig: PlayerAvatarConfig,
    onFloorTarget?: (pos: Vec2) => void
  ) {
    this.container = container;
    this.onFloorTargetCallback = onFloorTarget;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.style.cursor = 'grab';
    container.appendChild(this.renderer.domElement);

    // Scene & Daylight Sky
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#d4e8fb');
    this.fogRef = new THREE.FogExp2('#d4e8fb', 0.0035);
    this.scene.fog = this.fogRef;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(44, Math.max(0.35, w / Math.max(1, h)), 0.1, 160);
    this.updateCameraProjection(w, h);
    this.camera.position.set(0, 14, 15);

    this.setupLights();

    this.scene.add(this.officeGroup);
    this.scene.add(this.homeGroup);
    this.scene.add(this.streetGroup);
    this.homeGroup.visible = false;
    this.streetGroup.visible = false;

    this.floorPlane = this.buildOfficeEnvironment();
    this.buildHomeEnvironment();
    this.buildStreetEnvironment();

    // Click-to-move floor indicator
    this.clickMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.38, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    this.clickMarker.rotation.x = -Math.PI / 2;
    this.clickMarker.position.y = 0.04;
    this.clickMarker.visible = false;
    this.officeGroup.add(this.clickMarker);

    // 3D Floating Direction Arrow orbiting player feet toward priority target
    const arrowGeo = new THREE.ConeGeometry(0.22, 0.48, 4);
    arrowGeo.rotateX(Math.PI / 2);
    this.guideArrow = new THREE.Mesh(
      arrowGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.92,
      })
    );
    this.guideArrow.position.y = 0.14;
    this.guideArrow.visible = false;
    this.officeGroup.add(this.guideArrow);

    // Player Rig (stays in root scene so it appears in Home, Street, and Office!)
    this.playerRig = createPlayer3DMesh(playerConfig);
    this.scene.add(this.playerRig.root);

    // Resize & Pointer Events
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerCancel);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  private setupLights(): void {
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    this.sunLight.position.set(11, 18, 10);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 45;
    this.sunLight.shadow.camera.left = -15;
    this.sunLight.shadow.camera.right = 15;
    this.sunLight.shadow.camera.top = 12;
    this.sunLight.shadow.camera.bottom = -12;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    const fill = new THREE.DirectionalLight(0x818cf8, 0.45);
    fill.position.set(-10, 8, -8);
    this.scene.add(fill);
  }

  private buildOfficeEnvironment(): THREE.Mesh {
    const floorW = WORLD_HALF_W * 2 + 1.2;
    const floorD = WORLD_HALF_D * 2 + 1.2;
    const officeTileTex = createOfficeTileTexture(6, 5);
    const woodTex = createWoodFloorTexture(2, 1);
    const kpiBoardTex = createSignboardTexture(
      'KPI Q4 • SPRINT',
      'TEAM ON TRACK ▲ 94%',
      '#ffffff',
      '#0284c7',
      '#0f172a'
    );
    this.ownedTextures.push(officeTileTex, woodTex, kpiBoardTex);

    const floorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(floorW, 0.3, floorD),
      new THREE.MeshStandardMaterial({ map: officeTileTex, roughness: 0.72 })
    );
    floorMesh.position.y = -0.15;
    floorMesh.receiveShadow = true;
    this.officeGroup.add(floorMesh);

    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(floorW - 2.4, 0.025, 2.3),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.88 })
    );
    runner.position.set(0, 0.012, 0.2);
    runner.receiveShadow = true;
    this.officeGroup.add(runner);

    const trimStripMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 });
    for (const sx of [-7, 0, 5.4]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, floorD - 0.6), trimStripMat);
      seam.position.set(sx, 0.01, 0);
      this.officeGroup.add(seam);
    }

    const addRug = (x: number, z: number, w: number, d: number, color: number) => {
      const rug = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.03, d),
        new THREE.MeshStandardMaterial({ color, roughness: 0.92 })
      );
      rug.position.set(x, 0.015, z);
      rug.receiveShadow = true;
      this.officeGroup.add(rug);
    };

    addRug(-8.8, -5.6, 5.2, 4.4, 0xd6b89c);
    addRug(-8.8, 5.8, 5.2, 4.4, 0xddd6fe);
    addRug(8.2, -5.2, 5.6, 5.0, 0xdbeafe);
    addRug(8.2, 5.2, 5.6, 5.0, 0xffe4e6);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1ede6, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x9c7a54, roughness: 0.65 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.3,
      roughness: 0.08,
    });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(floorW, 3.2, 0.25), wallMat);
    backWall.position.set(0, 1.6, -WORLD_HALF_D - 0.55);
    backWall.receiveShadow = true;
    this.officeGroup.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.8, floorD), wallMat);
    leftWall.position.set(-WORLD_HALF_W - 0.55, 1.4, 0);
    leftWall.receiveShadow = true;
    this.officeGroup.add(leftWall);

    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.8, 0.3), glassMat);
    windowFrame.position.set(-2, 1.8, -WORLD_HALF_D - 0.52);
    this.officeGroup.add(windowFrame);

    const meetGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 5.0), glassMat);
    meetGlass.position.set(5.4, 1.15, -5.2);
    this.officeGroup.add(meetGlass);

    const bossGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 4.6), glassMat);
    bossGlass.position.set(5.4, 1.15, 5.2);
    this.officeGroup.add(bossGlass);

    const deskMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xf6e6d3, roughness: 0.45 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
    });

    const addWorkstation = (
      x: number,
      z: number,
      accentScreen = 0x38bdf8,
      isPlayerDesk = false
    ) => {
      const group = new THREE.Group();
      group.position.set(x, 0, z);

      const top = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 1.0), deskMat);
      top.position.y = 0.78;
      top.castShadow = true;
      top.receiveShadow = true;
      group.add(top);

      for (const lx of [-1.0, 1.0]) {
        for (const lz of [-0.4, 0.4]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), legMat);
          leg.position.set(lx, 0.38, lz);
          group.add(leg);
        }
      }

      const monMat = screenMat.clone();
      monMat.color.setHex(accentScreen);
      monMat.emissive.setHex(accentScreen);
      monMat.emissiveIntensity = 0.52;
      if (isPlayerDesk) {
        this.myScreenMat = monMat;
      }

      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.12), legMat);
      stand.position.set(0, 0.9, -0.18);
      const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.54, 0.06), legMat);
      monitor.position.set(0, 1.15, -0.15);
      monitor.castShadow = true;
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.87, 0.46, 0.02), monMat);
      screen.position.set(0, 1.15, -0.115);

      const keyboard = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.03, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
      );
      keyboard.position.set(0, 0.84, 0.16);
      const mug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.05, 0.12, 10),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
      );
      mug.position.set(0.7, 0.89, 0.18);
      group.add(stand, monitor, screen, keyboard, mug);

      const chairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.52), chairMat);
      seat.position.set(0, 0.46, 0.76);
      seat.castShadow = true;
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.09), chairMat);
      backrest.position.set(0, 0.76, 1.0);
      backrest.castShadow = true;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8), legMat);
      stem.position.set(0, 0.24, 0.76);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 12), legMat);
      base.position.set(0, 0.03, 0.76);
      group.add(seat, backrest, stem, base);

      this.officeGroup.add(group);
    };

    addWorkstation(-5.5, 2.1, 0x38bdf8, true);
    addWorkstation(-1.3, 2.4, 0x06b6d4);
    addWorkstation(2.5, 2.4, 0x34d399);

    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.92, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    counter.position.set(-8.8, 0.46, -6.7);
    counter.castShadow = true;
    counter.receiveShadow = true;
    this.officeGroup.add(counter);

    const espressoBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.65, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.45, roughness: 0.3 })
    );
    espressoBody.position.set(-8.6, 1.25, -6.7);
    espressoBody.castShadow = true;
    this.officeGroup.add(espressoBody);

    const sofaMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.8 });
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.5, 1.2), sofaMat);
    sofaBase.position.set(-9.1, 0.25, 6.7);
    sofaBase.castShadow = true;
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.75, 0.3), sofaMat);
    sofaBack.position.set(-9.1, 0.65, 7.15);
    sofaBack.castShadow = true;
    this.officeGroup.add(sofaBase, sofaBack);

    const fridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.9, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 })
    );
    fridge.position.set(-10.6, 0.95, 4.4);
    fridge.castShadow = true;
    this.officeGroup.add(fridge);

    const printerBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 1.0, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 })
    );
    printerBase.position.set(0, 0.5, -7.0);
    printerBase.castShadow = true;
    const printerTop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.25, 0.75), trimMat);
    printerTop.position.set(0, 1.12, -7.0);
    this.officeGroup.add(printerBase, printerTop);

    const meetTable = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.3, 0.12, 20),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    meetTable.scale.set(1.25, 1, 0.75);
    meetTable.position.set(7.8, 0.78, -5.6);
    meetTable.castShadow = true;
    const meetLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.75, 12), legMat);
    meetLeg.position.set(7.8, 0.38, -5.6);
    this.officeGroup.add(meetTable, meetLeg);

    const bossDesk = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.84, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.5 })
    );
    bossDesk.position.set(8.3, 0.42, 5.8);
    bossDesk.castShadow = true;
    const bossLaptop = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.05), screenMat);
    bossLaptop.position.set(8.3, 1.05, 5.75);
    this.officeGroup.add(bossDesk, bossLaptop);

    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.3, 0.08),
      new THREE.MeshStandardMaterial({ map: kpiBoardTex, roughness: 0.35 })
    );
    boardFrame.position.set(8.0, 1.85, -WORLD_HALF_D - 0.38);
    this.officeGroup.add(boardFrame);

    const addPlant = (x: number, z: number) => {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.24, 0.45, 10),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 })
      );
      pot.position.set(x, 0.22, z);
      pot.castShadow = true;
      const leavesLow = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.46, 0),
        new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.65 })
      );
      leavesLow.position.set(x, 0.68, z);
      leavesLow.castShadow = true;
      const leavesTop = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.6 })
      );
      leavesTop.position.set(x + 0.06, 1.04, z - 0.04);
      leavesTop.castShadow = true;
      this.officeGroup.add(pot, leavesLow, leavesTop);
    };

    addPlant(-10.6, -1.2);
    addPlant(4.6, -7.4);
    addPlant(4.6, 7.3);
    addPlant(-4.0, -7.4);

    for (const st of STATION_LIST) {
      const colorHex = new THREE.Color(st.color).getHex();
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.08, 28),
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(st.x, 0.035, st.z);
      this.officeGroup.add(ring);
      this.stationRings.set(st.id, ring);

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.7,
          roughness: 0.2,
        })
      );
      beacon.position.set(st.x, 2.45, st.z);
      beacon.visible = false;
      this.officeGroup.add(beacon);
      this.stationBeacons.set(st.id, beacon);
    }

    return floorMesh;
  }

  private buildHomeEnvironment(): void {
    const woodTex = createWoodFloorTexture(4, 3.5);
    this.ownedTextures.push(woodTex);

    // Cozy Sunlit Wood Floor
    const woodFloor = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.25, 9),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 })
    );
    woodFloor.position.y = -0.125;
    woodFloor.receiveShadow = true;
    this.homeGroup.add(woodFloor);

    // Warm Terracotta Woven Rug with Cream Inner Border
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.03, 2.5),
      new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.92 })
    );
    rug.position.set(-0.2, 0.02, 0.4);
    rug.receiveShadow = true;
    const rugInner = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.035, 1.9),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.95 })
    );
    rugInner.position.set(-0.2, 0.022, 0.4);
    rugInner.receiveShadow = true;
    this.homeGroup.add(rug, rugInner);

    // Low Wooden Coffee Table + Book + Mug in center rug
    const tableWoodMat = new THREE.MeshStandardMaterial({ color: 0xa16f46, roughness: 0.6 });
    const coffeeTableTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.7), tableWoodMat);
    coffeeTableTop.position.set(-0.1, 0.36, 0.45);
    coffeeTableTop.castShadow = true;
    this.homeGroup.add(coffeeTableTop);
    for (const [lx, lz] of [
      [-0.58, 0.16],
      [0.38, 0.16],
      [-0.58, 0.74],
      [0.38, 0.74],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), tableWoodMat);
      leg.position.set(lx, 0.17, lz);
      this.homeGroup.add(leg);
    }
    const tableBook = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.05, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 })
    );
    tableBook.position.set(-0.28, 0.425, 0.48);
    tableBook.rotation.y = 0.2;
    const tableMug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.05, 0.11, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    tableMug.position.set(0.18, 0.455, 0.42);
    this.homeGroup.add(tableBook, tableMug);

    // Cream Plaster Walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.88 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(11, 3.4, 0.25), wallMat);
    backWall.position.set(0, 1.7, -4.4);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.4, 9), wallMat);
    leftWall.position.set(-5.4, 1.7, 0);
    this.homeGroup.add(backWall, leftWall);

    // Wall-mounted AC Unit + Round Wall Clock + Framed Wall Art
    const acUnit = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.38, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    acUnit.position.set(2.9, 2.85, -4.15);
    const wallClock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    wallClock.rotation.x = Math.PI / 2;
    wallClock.position.set(-1.7, 2.35, -4.24);
    const artFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.72, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 })
    );
    artFrame.position.set(-3.4, 2.05, -4.24);
    const artCanvas = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.56, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 })
    );
    artCanvas.position.set(-3.4, 2.05, -4.23);
    this.homeGroup.add(acUnit, wallClock, artFrame, artCanvas);

    // Window with dynamic sunrise/night sky glow + Sheer Curtains
    this.homeWindowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    const windowGlow = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.7, 0.3), this.homeWindowMat);
    windowGlow.position.set(0.2, 2.0, -4.35);
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 });
    const curtainL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 0.12), curtainMat);
    curtainL.position.set(-1.35, 1.95, -4.18);
    const curtainR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 0.12), curtainMat);
    curtainR.position.set(1.75, 1.95, -4.18);
    this.homeGroup.add(windowGlow, curtainL, curtainR);

    // Bed + Mattress + Pillow + Sage Blanket (Left)
    const bedFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.4, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x92623a, roughness: 0.65 })
    );
    bedFrame.position.set(-3.4, 0.2, -2.2);
    bedFrame.castShadow = true;
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.25, 3.0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
    );
    mattress.position.set(-3.4, 0.5, -2.2);
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(2.24, 0.28, 1.9),
      new THREE.MeshStandardMaterial({ color: 0x4f8a8b, roughness: 0.85 })
    );
    blanket.position.set(-3.4, 0.52, -1.6);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.18, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 })
    );
    pillow.position.set(-3.4, 0.68, -3.2);
    const headboard = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.95, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    headboard.position.set(-3.4, 0.85, -3.76);
    headboard.castShadow = true;
    this.homeGroup.add(bedFrame, mattress, blanket, pillow, headboard);

    // Potted Indoor Plants (Cozy Room Corners)
    const potMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.7 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
    for (const [px, pz] of [
      [-4.6, -3.6],
      [4.2, 2.6],
    ]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.42, 10), potMat);
      pot.position.set(px, 0.21, pz);
      pot.castShadow = true;
      const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), leafMat);
      leaves.position.set(px, 0.68, pz);
      leaves.castShadow = true;
      this.homeGroup.add(pot, leaves);
    }

    // Nightstand & Glowing Lamp
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.65, 0.75),
      new THREE.MeshStandardMaterial({ color: 0xa16f46, roughness: 0.6 })
    );
    stand.position.set(-1.6, 0.32, -3.5);
    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.85 })
    );
    lampShade.position.set(-1.6, 0.9, -3.5);
    this.homeLampLight = new THREE.PointLight(0xfbbf24, 1.4, 9);
    this.homeLampLight.position.set(-1.6, 1.2, -3.2);
    this.homeGroup.add(stand, lampShade, this.homeLampLight);

    // Study / Personal Laptop Desk (Back-Right)
    const homeDesk = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.76, 1.0),
      new THREE.MeshStandardMaterial({ map: woodTex, color: 0xf5e5d0, roughness: 0.5 })
    );
    homeDesk.position.set(2.8, 0.38, -3.4);
    homeDesk.castShadow = true;
    const laptop = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.4, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65 })
    );
    laptop.position.set(2.8, 0.98, -3.45);
    const studyChair = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.44, 0.54),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 })
    );
    studyChair.position.set(2.8, 0.22, -2.75);
    this.homeGroup.add(homeDesk, laptop, studyChair);

    // Kitchenette & Rice Cooker & Silver Kettle (Right)
    const kitchen = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.95, 3.0),
      new THREE.MeshStandardMaterial({ color: 0xfaf6f0, roughness: 0.4 })
    );
    kitchen.position.set(4.5, 0.48, -0.5);
    kitchen.castShadow = true;
    const cooker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
    );
    cooker.position.set(4.45, 1.1, -0.9);
    const kettle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.15, 0.26, 10),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.25 })
    );
    kettle.position.set(4.45, 1.08, -0.15);
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.4, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.25 })
    );
    mirror.position.set(-5.25, 1.5, 1.2);
    const vanitySink = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.72, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    vanitySink.position.set(-5.0, 0.36, 1.2);
    const faucet = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.18, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.25 })
    );
    faucet.position.set(-5.15, 0.81, 1.2);
    const upperCabinet = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.75, 2.8),
      new THREE.MeshStandardMaterial({ color: 0xe7d8c3, roughness: 0.6 })
    );
    upperCabinet.position.set(4.78, 2.2, -0.5);
    const backsplash = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.9, 2.9),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 })
    );
    backsplash.position.set(5.0, 1.38, -0.5);
    // Front Door & Coir Welcome Mat (Front-Center)
    const doorMat = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.03, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xc49562, roughness: 0.92 })
    );
    doorMat.position.set(0.2, 0.02, 3.6);
    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 2.25, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.6 })
    );
    doorFrame.position.set(0.2, 1.12, 4.3);
    this.homeGroup.add(
      kitchen,
      cooker,
      kettle,
      mirror,
      vanitySink,
      faucet,
      upperCabinet,
      backsplash,
      doorMat,
      doorFrame
    );
  }

  private buildStreetEnvironment(): void {
    const sidewalkTex = createSidewalkTexture(8, 3);
    const asphaltTex = createAsphaltTexture(5, 2);
    const foodSignTex = createSignboardTexture(
      'PHỞ BÒ • BÁNH MÌ',
      'NÓNG HỔI 25K–35K',
      '#7c2d12',
      '#facc15'
    );
    const coffeeSignTex = createSignboardTexture(
      'CÀ PHÊ SỮA ĐÁ',
      'MANG ĐI • 20K',
      '#1e293b',
      '#38bdf8'
    );
    this.ownedTextures.push(sidewalkTex, asphaltTex, foodSignTex, coffeeSignTex);

    // Sidewalk & Textured Asphalt Road
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.26, 6.6),
      new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85 })
    );
    sidewalk.position.set(0, -0.1, -1.6);
    sidewalk.receiveShadow = true;

    const road = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.2, 6.5),
      new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92 })
    );
    road.position.set(0, -0.15, 4.8);
    road.receiveShadow = true;
    this.streetGroup.add(sidewalk, road);

    // Red-White Painted Street Curb Blocks
    for (let cx = -9; cx <= 9; cx += 1.5) {
      const isRed = Math.round(cx * 2) % 2 === 0;
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.22, 0.28),
        new THREE.MeshStandardMaterial({ color: isRed ? 0xdc2626 : 0xf8fafc, roughness: 0.7 })
      );
      curb.position.set(cx, -0.02, 1.65);
      curb.receiveShadow = true;
      this.streetGroup.add(curb);
    }

    // White Zebra Crosswalk Stripes & Center Road Dashes
    for (const dx of [-6.5, -2.5, 1.5, 5.5]) {
      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.02, 0.2),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      dash.position.set(dx, -0.04, 4.8);
      this.streetGroup.add(dash);
    }
    for (const cz of [2.6, 3.4, 4.2, 5.4, 6.2]) {
      const zebra = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.02, 0.42),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      );
      zebra.position.set(4.5, -0.035, cz);
      this.streetGroup.add(zebra);
    }

    // Background Vietnamese Neighborhood Townhouses (Nha Pho)
    const houseConfigs = [
      { x: -6.2, w: 5.2, h: 5.4, color: 0xf5e6cc, awning: 0x059669 },
      { x: 0.0, w: 5.6, h: 6.2, color: 0xfef3c7, awning: 0x2563eb },
      { x: 6.4, w: 5.4, h: 5.0, color: 0xfed7aa, awning: 0xe11d48 },
    ];
    const winMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.2 });
    for (const h of houseConfigs) {
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(h.w, h.h, 2.2),
        new THREE.MeshStandardMaterial({ color: h.color, roughness: 0.85 })
      );
      building.position.set(h.x, h.h / 2 - 0.1, -5.8);
      building.receiveShadow = true;
      const win1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 0.1), winMat);
      win1.position.set(h.x - 1.0, 3.4, -4.68);
      const win2 = win1.clone();
      win2.position.set(h.x + 1.0, 3.4, -4.68);
      const shopAwning = new THREE.Mesh(
        new THREE.BoxGeometry(h.w - 0.4, 0.25, 1.1),
        new THREE.MeshStandardMaterial({ color: h.awning, roughness: 0.7 })
      );
      shopAwning.position.set(h.x, 2.25, -4.25);
      shopAwning.rotation.x = 0.22;
      this.streetGroup.add(building, win1, win2, shopAwning);
    }

    // Street Bánh Mì / Phở Food Cart (Left) + Signboard + Low Plastic Stools
    const cartBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.1, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.35 })
    );
    cartBody.position.set(-3.4, 0.55, -2.5);
    cartBody.castShadow = true;
    const cartGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.55, 0.9),
      new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.45 })
    );
    cartGlass.position.set(-3.4, 1.35, -2.5);
    const cartCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.16, 1.6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 })
    );
    cartCanopy.position.set(-3.4, 2.38, -2.45);
    const foodSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.72, 0.08),
      new THREE.MeshBasicMaterial({ map: foodSignTex })
    );
    foodSign.position.set(-3.4, 2.65, -1.68);
    this.streetGroup.add(cartBody, cartGlass, cartCanopy, foodSign);

    for (const px of [-4.6, -2.2]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
      );
      pole.position.set(px, 1.7, -3.0);
      this.streetGroup.add(pole);
    }

    const redStoolMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    for (const [sx, sz] of [
      [-4.6, -1.1],
      [-3.5, -0.9],
      [-2.3, -1.1],
    ]) {
      const stool = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), redStoolMat);
      stool.position.set(sx, 0.17, sz);
      stool.castShadow = true;
      this.streetGroup.add(stool);
    }

    // Street Coffee Kiosk (Right) + Signboard + Stools
    const coffeeKiosk = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.05, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 })
    );
    coffeeKiosk.position.set(3.2, 0.52, -2.5);
    coffeeKiosk.castShadow = true;
    const coffeeSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.68, 0.08),
      new THREE.MeshBasicMaterial({ map: coffeeSignTex })
    );
    coffeeSign.position.set(3.2, 2.05, -1.88);
    const umbrella = new THREE.Mesh(
      new THREE.ConeGeometry(1.75, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 })
    );
    umbrella.position.set(3.2, 2.75, -2.5);
    const umbPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.3, 8),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })
    );
    umbPole.position.set(3.2, 1.4, -2.5);
    const blueStoolMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 });
    for (const [sx, sz] of [
      [2.5, -1.0],
      [3.9, -1.0],
    ]) {
      const stool = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), blueStoolMat);
      stool.position.set(sx, 0.17, sz);
      this.streetGroup.add(stool);
    }
    this.streetGroup.add(coffeeKiosk, coffeeSign, umbrella, umbPole);

    // Parked Scooter on Street Curb
    const scooterBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.5, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.35, roughness: 0.35 })
    );
    scooterBody.position.set(-0.2, 0.48, 2.25);
    scooterBody.castShadow = true;
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), wheelMat);
    w1.rotation.x = Math.PI / 2;
    w1.position.set(-0.65, 0.24, 2.25);
    const w2 = w1.clone();
    w2.position.set(0.25, 0.24, 2.25);
    this.streetGroup.add(scooterBody, w1, w2);

    // Street Trees (Left & Right) + Street Lamp Post
    for (const tx of [-7.4, 7.2]) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.28, 2.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f })
      );
      trunk.position.set(tx, 1.1, -1.1);
      const foliage = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.3, 0),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 })
      );
      foliage.position.set(tx, 2.75, -1.1);
      foliage.castShadow = true;
      this.streetGroup.add(trunk, foliage);
    }
    const lampPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x475569 })
    );
    lampPole.position.set(-6.0, 2.1, 1.2);
    const lampHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.12, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.5 })
    );
    lampHead.position.set(-6.0, 4.18, 1.4);
    this.streetGroup.add(lampPole, lampHead);
  }

  public setEnvironment(env: SceneEnvironment, dayMinutes: number): void {
    this.dayMinutes = dayMinutes;
    if (this.activeEnv !== env) {
      this.activeEnv = env;
      this.officeGroup.visible = env === 'office';
      this.homeGroup.visible = env === 'home';
      this.streetGroup.visible = env === 'street';
      this.panOffset.set(0, 0);
      this.panVelocity.set(0, 0);
      this.recenteringPan = false;
      this.reportPanState(false);
    }
  }

  public setCameraMode(mode: CameraMode): void {
    if (this.cameraMode !== mode && (mode === 'orbit_menu' || mode === 'desk_view')) {
      this.panOffset.set(0, 0);
      this.panVelocity.set(0, 0);
      this.recenteringPan = false;
      this.reportPanState(false);
    }
    this.cameraMode = mode;
  }

  public setOnPanStateChange(cb: ((isPanned: boolean) => void) | null): void {
    this.onPanStateChangeCallback = cb;
  }

  public resetPan(): void {
    if (this.panOffset.lengthSq() < 0.001 && this.panVelocity.lengthSq() < 0.001) {
      this.panOffset.set(0, 0);
      this.panVelocity.set(0, 0);
      this.recenteringPan = false;
      this.reportPanState(false);
      return;
    }
    this.recenteringPan = true;
    this.panVelocity.set(0, 0);
  }

  private reportPanState(isPanned: boolean): void {
    if (this.lastReportedPanned !== isPanned) {
      this.lastReportedPanned = isPanned;
      this.onPanStateChangeCallback?.(isPanned);
    }
  }

  private canPanCurrentMode(): boolean {
    return this.cameraMode !== 'orbit_menu';
  }

  private clampPanOffset(baseX: number, baseZ: number): void {
    if (this.activeEnv === 'office') {
      const minX = -WORLD_HALF_W + 1.5 - baseX;
      const maxX = WORLD_HALF_W - 1.5 - baseX;
      const minZ = -WORLD_HALF_D + 1.0 - baseZ;
      const maxZ = WORLD_HALF_D - 1.0 - baseZ;
      this.panOffset.x = Math.max(minX, Math.min(maxX, this.panOffset.x));
      this.panOffset.y = Math.max(minZ, Math.min(maxZ, this.panOffset.y));
    } else if (this.activeEnv === 'home') {
      this.panOffset.x = Math.max(-4.5, Math.min(4.5, this.panOffset.x));
      this.panOffset.y = Math.max(-3.5, Math.min(3.5, this.panOffset.y));
    } else {
      this.panOffset.x = Math.max(-5.5, Math.min(5.5, this.panOffset.x));
      this.panOffset.y = Math.max(-2.5, Math.min(3.5, this.panOffset.y));
    }
  }

  public rebuildPlayerMesh(config: PlayerAvatarConfig): void {
    const pos = this.playerRig.root.position.clone();
    const rot = this.playerRig.root.rotation.y;
    this.scene.remove(this.playerRig.root);
    this.playerRig = createPlayer3DMesh(config);
    applyOutfitMode(this.playerRig, this.currentOutfitMode);
    this.playerRig.root.position.copy(pos);
    this.playerRig.root.rotation.y = rot;
    this.scene.add(this.playerRig.root);
  }

  public triggerActionEffect(colorHex: number): void {
    const pos = this.playerRig.root.position;
    this.spawnBurst(pos.x, pos.z, colorHex, 14);
  }

  public spawnBurst(x: number, z: number, colorHex: number, count = 12): void {
    const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 1.2, z);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 1.8 + Math.random() * 2.2;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        2.5 + Math.random() * 2.5,
        Math.sin(angle) * speed
      );
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: 0.65, maxLife: 0.65 });
    }
  }

  private spawnActionLoopParticle(anim: CharacterActionAnim, x: number, z: number): void {
    const emit = (
      px: number,
      py: number,
      pz: number,
      vx: number,
      vy: number,
      vz: number,
      colorHex: number,
      size: number,
      life: number,
      gravity: number
    ) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(size, size, size),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
      mesh.position.set(px, py, pz);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(vx, vy, vz),
        life,
        maxLife: life,
        gravity,
      });
    };

    const rx = (Math.random() - 0.5) * 0.45;
    const rz = (Math.random() - 0.5) * 0.45;

    switch (anim) {
      case 'shower':
        emit(x + rx, 2.35, z + rz, rx * 0.3, -2.1, rz * 0.3, 0x38bdf8, 0.08, 0.55, 6.0);
        emit(x - rx, 2.35, z - rz, -rx * 0.3, -2.2, -rz * 0.3, 0x7dd3fc, 0.08, 0.55, 6.0);
        emit(x + rx * 0.8, 1.65, z + rz * 0.8, rx * 0.4, 0.85, rz * 0.4, 0xffffff, 0.11, 0.65, -0.3);
        break;
      case 'brush_teeth':
        emit(x + rx * 0.4, 1.38, z + rz * 0.4, rx * 0.5, 0.65, rz * 0.5, 0xe0f2fe, 0.08, 0.45, -0.2);
        break;
      case 'cook':
      case 'eat':
      case 'eat_banh_mi':
        emit(x + rx * 0.5, 1.3, z + rz * 0.5, rx * 0.25, 0.95, rz * 0.25, 0xf8fafc, 0.12, 0.7, -0.4);
        break;
      case 'sleep':
      case 'nap_sit':
        emit(x + rx * 0.3, 1.15, z + rz * 0.3, 0.12, 0.78, 0.05, 0xa5b4fc, 0.13, 0.85, -0.2);
        break;
      case 'drink':
        emit(x + rx * 0.4, 1.4, z + rz * 0.4, rx * 0.3, 0.7, rz * 0.3, 0xfbbf24, 0.08, 0.45, -0.2);
        break;
      case 'ride_scooter':
        emit(x - 0.55, 0.25, z + rz * 0.3, -1.6, 0.35, rz * 0.2, 0xcbd5e1, 0.14, 0.5, -0.3);
        break;
      case 'type_study':
      case 'relax_game':
        emit(x + rx * 0.6, 1.45, z + rz * 0.6, rx * 0.25, 0.65, rz * 0.25, 0x34d399, 0.08, 0.45, -0.15);
        break;
      default:
        break;
    }
  }

  private handleWheel = (e: WheelEvent) => {
    if (!this.canPanCurrentMode()) return;
    e.preventDefault();
    this.zoomFactor = Math.max(0.7, Math.min(1.45, this.zoomFactor + e.deltaY * 0.0008));
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 1) {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.dragPointerId = e.pointerId;
      this.lastDragPos = { x: e.clientX, y: e.clientY };
      this.lastDragTime = performance.now();
      this.isDraggingMap = false;
      this.recenteringPan = false;
      this.panVelocity.set(0, 0);
      this.lastPinchDist = null;
    } else if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.isDraggingMap = true;
      this.dragPointerId = null;
      this.lastDragPos = null;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.activePointers.has(e.pointerId)) return;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activePointers.size === 2 && this.canPanCurrentMode()) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (this.lastPinchDist && dist > 10) {
        const ratio = this.lastPinchDist / dist;
        this.zoomFactor = Math.max(0.7, Math.min(1.45, this.zoomFactor * ratio));
      }
      this.lastPinchDist = dist;
      return;
    }

    if (
      e.pointerId !== this.dragPointerId ||
      !this.lastDragPos ||
      !this.pointerDownPos ||
      !this.canPanCurrentMode()
    ) {
      return;
    }

    const totalMove = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (!this.isDraggingMap && totalMove > 8) {
      this.isDraggingMap = true;
      this.renderer.domElement.style.cursor = 'grabbing';
      try {
        this.renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }

    if (this.isDraggingMap) {
      const now = performance.now();
      const dtMs = Math.max(8, now - this.lastDragTime);
      const dxPx = e.clientX - this.lastDragPos.x;
      const dyPx = e.clientY - this.lastDragPos.y;
      const worldPerPx = Math.max(0.014, this.camera.position.y * 0.0021);
      const moveX = -dxPx * worldPerPx;
      const moveZ = -dyPx * worldPerPx;

      this.panOffset.x += moveX;
      this.panOffset.y += moveZ;

      const dtSec = dtMs / 1000;
      const vx = Math.max(-28, Math.min(28, moveX / dtSec));
      const vz = Math.max(-28, Math.min(28, moveZ / dtSec));
      this.panVelocity.lerp(new THREE.Vector2(vx, vz), 0.55);

      this.lastDragPos = { x: e.clientX, y: e.clientY };
      this.lastDragTime = now;
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    const wasDragging = e.pointerId === this.dragPointerId ? this.isDraggingMap : true;
    this.finishPointer(e, true, !wasDragging);
  };

  private handlePointerCancel = (e: PointerEvent) => {
    this.finishPointer(e, false, false);
  };

  private finishPointer(e: PointerEvent, allowTap: boolean, wasCleanTap: boolean): void {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = null;
    }
    if (e.pointerId === this.dragPointerId) {
      this.dragPointerId = null;
      this.lastDragPos = null;
      this.isDraggingMap = false;
      this.renderer.domElement.style.cursor = 'grab';
      try {
        if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
          this.renderer.domElement.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    }

    if (!allowTap || !wasCleanTap || !this.pointerDownPos) {
      if (this.activePointers.size === 0) {
        this.pointerDownPos = null;
      }
      return;
    }

    const downPos = this.pointerDownPos;
    this.pointerDownPos = null;

    if (this.activeEnv !== 'office') return;
    const canClickFloor =
      this.cameraMode === 'follow_player' || this.cameraMode === 'overview_roam';
    if (!canClickFloor || !this.onFloorTargetCallback) return;

    const moveDist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (moveDist > 10) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.floorPlane, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      this.onFloorTargetCallback({ x: pt.x, z: pt.z });
    }
  }

  private updateCameraProjection(w: number, h: number): void {
    const aspect = Math.max(0.35, w / Math.max(1, h));
    this.camera.aspect = aspect;
    const portraitBoost = aspect < 1 ? Math.min(12, (1 - aspect) * 26) : 0;
    this.camera.fov = 44 + portraitBoost;
    this.camera.updateProjectionMatrix();
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.updateCameraProjection(w, h);
    this.renderer.setSize(w, h);
  }

  public syncAndRender(
    sim: OfficeSimState,
    dt: number,
    elapsed: number,
    language: 'vi' | 'en',
    life?: LifeState
  ): ProjectedMarker[] {
    // 1. Update Player Outfit (Pajamas at home vs Work Attire outside), Position & Animation
    const targetOutfit: OutfitMode =
      this.cameraMode === 'orbit_menu' || !life ? 'office_work' : getOutfitModeForLife(life);
    this.currentOutfitMode = targetOutfit;
    applyOutfitMode(this.playerRig, targetOutfit);

    this.playerRig.root.visible = true;
    const activeLifeAction = life?.activeAction;
    if (this.activeEnv === 'home' || this.activeEnv === 'street') {
      const actor = life?.actor;
      if (activeLifeAction && activeLifeAction.stage === 'performing') {
        const anim = mapLifeActionToAnim(activeLifeAction.actionId);
        const progress =
          activeLifeAction.elapsedSec / Math.max(0.1, activeLifeAction.durationSec);

        if (anim === 'sleep') {
          this.playerRig.root.position.set(-3.4, 0.72, -2.55);
          this.playerRig.root.rotation.set(-Math.PI / 2, 0, 0);
        } else if (anim === 'wake_stretch') {
          const sitBlend = Math.min(1, progress * 2.2);
          this.playerRig.root.position.set(
            THREE.MathUtils.lerp(-3.4, actor?.x ?? -1.8, sitBlend),
            THREE.MathUtils.lerp(0.72, 0, sitBlend),
            THREE.MathUtils.lerp(-2.55, actor?.z ?? -1.4, sitBlend)
          );
          this.playerRig.root.rotation.set(-Math.PI / 2 * (1 - sitBlend), 0, 0);
        } else if (anim === 'ride_scooter') {
          this.playerRig.root.position.set(-0.2, 0.28, 2.25);
          this.playerRig.root.rotation.set(0, Math.PI / 2, 0);
        } else {
          this.playerRig.root.position.set(actor?.x ?? 0, 0, actor?.z ?? 0);
          this.playerRig.root.rotation.set(0, actor?.rotY ?? 0, 0);
        }

        animateCharacterRig(this.playerRig, 0, false, true, elapsed, anim, progress);
        this.actionFxTimer += dt;
        if (this.actionFxTimer >= 0.14) {
          this.actionFxTimer = 0;
          this.spawnActionLoopParticle(
            anim,
            this.playerRig.root.position.x,
            this.playerRig.root.position.z
          );
        }
      } else if (actor?.pose === 'sleep') {
        // Visibly lying on the mattress with head resting on the pillow
        this.playerRig.root.position.set(-3.4, 0.72, -2.55);
        this.playerRig.root.rotation.set(-Math.PI / 2, 0, 0);
        animateCharacterRig(this.playerRig, 0, false, false, elapsed, 'sleep');
      } else if (actor) {
        this.playerRig.root.position.set(actor.x, 0, actor.z);
        this.playerRig.root.rotation.set(0, actor.rotY, 0);
        animateCharacterRig(
          this.playerRig,
          actor.walkCycle,
          actor.pose === 'walk',
          actor.pose === 'interact',
          elapsed
        );
      } else {
        this.playerRig.root.position.set(-0.2, 0, 0.2);
        this.playerRig.root.rotation.set(0, 0.2, 0);
        animateCharacterRig(this.playerRig, 0, false, false, elapsed);
      }
    } else if (life?.phase === 'lunch_break') {
      const anim = activeLifeAction ? mapLifeActionToAnim(activeLifeAction.actionId) : undefined;
      const progress = activeLifeAction
        ? activeLifeAction.elapsedSec / Math.max(0.1, activeLifeAction.durationSec)
        : 0;
      const isWalking = activeLifeAction?.stage === 'walking';
      const isPerforming = activeLifeAction?.stage === 'performing';
      this.playerRig.root.position.set(life.actor.x, 0, life.actor.z);
      this.playerRig.root.rotation.set(0, life.actor.rotY, 0);
      animateCharacterRig(
        this.playerRig,
        life.actor.walkCycle,
        isWalking,
        isPerforming,
        elapsed,
        isPerforming ? anim : isWalking ? 'walk' : undefined,
        progress
      );
      if (isPerforming && anim) {
        this.actionFxTimer += dt;
        if (this.actionFxTimer >= 0.14) {
          this.actionFxTimer = 0;
          this.spawnActionLoopParticle(anim, life.actor.x, life.actor.z);
        }
      }
    } else {
      this.playerRig.root.position.set(sim.player.x, 0, sim.player.z);
      this.playerRig.root.rotation.set(0, sim.player.rotY, 0);
      if (this.playerRig.cloakRing) {
        this.playerRig.cloakRing.visible = sim.player.stealthCloakTimer > 0;
        this.playerRig.cloakRing.rotation.z = elapsed * 2.5;
      }
      animateCharacterRig(
        this.playerRig,
        sim.player.walkCycle,
        sim.player.isMoving,
        sim.player.isInteracting,
        elapsed
      );
    }

    if (this.myScreenMat) {
      const screenColor =
        sim.viewMode === 'desk' && sim.activeApp === 'chill'
          ? sim.bossBehindDesk
            ? 0xf43f5e
            : 0xf472b6
          : sim.unreadMailCount + sim.unreadChatCount > 3
            ? 0xfbbf24
            : 0x38bdf8;
      this.myScreenMat.color.setHex(screenColor);
      this.myScreenMat.emissive.setHex(screenColor);
    }

    const isRoaming =
      this.activeEnv === 'office' &&
      (this.cameraMode === 'follow_player' || this.cameraMode === 'overview_roam');

    if (sim.player.targetPos && isRoaming) {
      this.clickMarker.visible = true;
      this.clickMarker.position.set(sim.player.targetPos.x, 0.04, sim.player.targetPos.z);
      const pulse = 1 + Math.sin(elapsed * 8) * 0.15;
      this.clickMarker.scale.set(pulse, pulse, 1);
    } else {
      this.clickMarker.visible = false;
    }

    if (isRoaming && sim.status === 'playing') {
      let targetStation = STATIONS.my_desk;
      let arrowColor = 0x38bdf8;

      if (sim.energy < 28) {
        targetStation = STATIONS.coffee_bar;
        arrowColor = 0xf59e0b;
      } else if (sim.stress > 78) {
        targetStation = STATIONS.snack_fridge;
        arrowColor = 0xa78bfa;
      } else if (sim.activeTasks.length > 0) {
        const sortedTasks = [...sim.activeTasks].sort((a, b) => a.timeLeft - b.timeLeft);
        targetStation = STATIONS[sortedTasks[0].stationId];
        arrowColor = sortedTasks[0].urgent ? 0xf43f5e : 0xfbbf24;
      }

      const adx = targetStation.x - sim.player.x;
      const adz = targetStation.z - sim.player.z;
      const adist = Math.hypot(adx, adz);

      if (adist > targetStation.interactRadius * 0.92) {
        const dirX = adx / adist;
        const dirZ = adz / adist;
        const bob = 1.05 + Math.sin(elapsed * 7) * 0.12;
        this.guideArrow.visible = true;
        this.guideArrow.position.set(
          sim.player.x + dirX * bob,
          0.18,
          sim.player.z + dirZ * bob
        );
        this.guideArrow.rotation.y = Math.atan2(dirX, dirZ);
        (this.guideArrow.material as THREE.MeshBasicMaterial).color.setHex(arrowColor);
      } else {
        this.guideArrow.visible = false;
      }
    } else {
      this.guideArrow.visible = false;
    }

    // 2. Sync NPCs inside officeGroup
    for (const npc of sim.npcs) {
      let rig = this.npcRigs.get(npc.id);
      if (!rig) {
        rig = createNpc3DMesh(npc.id);
        this.npcRigs.set(npc.id, rig);
        this.officeGroup.add(rig.root);
      }
      rig.root.position.set(npc.x, 0, npc.z);
      rig.root.rotation.y = npc.rotY;
      animateCharacterRig(rig, npc.walkCycle, npc.pauseTimer <= 0, false, elapsed);

      if (rig.visionMat) {
        if (npc.alertState === 'spotted') {
          rig.visionMat.color.setHex(0xef4444);
          rig.visionMat.opacity = 0.38 + Math.sin(elapsed * 14) * 0.1;
        } else if (npc.alertState === 'suspicious') {
          rig.visionMat.color.setHex(0xf97316);
          rig.visionMat.opacity = 0.28;
        } else {
          rig.visionMat.color.setHex(0xf59e0b);
          rig.visionMat.opacity = 0.18;
        }
      }
    }

    // 3. Station Rings & Task Beacons
    const taskByStation = new Map(sim.activeTasks.map((t) => [t.stationId, t]));
    for (const st of STATION_LIST) {
      const ring = this.stationRings.get(st.id);
      const beacon = this.stationBeacons.get(st.id);
      const task = taskByStation.get(st.id);
      const isNearby = sim.nearbyStationId === st.id;

      if (ring) {
        const mat = ring.material as THREE.MeshBasicMaterial;
        if (task) {
          mat.color.setHex(task.urgent ? 0xf43f5e : 0xfbbf24);
          mat.opacity = 0.6 + Math.sin(elapsed * 7) * 0.2;
          const s = isNearby ? 1.18 : 1.05;
          ring.scale.set(s, s, 1);
        } else if (isNearby) {
          mat.color.set(st.color);
          mat.opacity = 0.78;
          ring.scale.set(1.15, 1.15, 1);
        } else {
          mat.color.set(st.color);
          mat.opacity = 0.24;
          ring.scale.set(1, 1, 1);
        }
      }

      if (beacon) {
        if (task) {
          beacon.visible = true;
          beacon.position.y = 2.4 + Math.sin(elapsed * 4) * 0.18;
          beacon.rotation.y = elapsed * 2.4;
          const bMat = beacon.material as THREE.MeshStandardMaterial;
          const c = task.urgent ? 0xf43f5e : 0xfbbf24;
          bMat.color.setHex(c);
          bMat.emissive.setHex(c);
        } else {
          beacon.visible = false;
        }
      }
    }

    // 4. Update Burst Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      } else {
        p.vel.y -= (p.gravity ?? 9.5) * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += 6 * dt;
        p.mesh.rotation.y += 6 * dt;
        const s = Math.max(0.01, p.life / p.maxLife);
        p.mesh.scale.set(s, s, s);
      }
    }

    // 4b. Dynamic 24-Hour Sky, Sunlight & Indoor Lamp Glow
    const mins = this.dayMinutes;
    const isNight = mins >= 1110 || mins < 360; // >= 18:30
    const isMorning = mins >= 360 && mins < 570; // 06:00 -> 09:30
    const isSunset = mins >= 990 && mins < 1110; // 16:30 -> 18:30

    if (isNight) {
      this.skyTargetColor.setHex(0x162033);
      this.sunLight.color.setHex(0x93c5fd);
      this.sunLight.intensity = 0.75;
      this.hemiLight.intensity = 0.78;
      if (this.homeWindowMat) this.homeWindowMat.color.setHex(0x0f172a);
      if (this.homeLampLight) this.homeLampLight.intensity = 2.8;
    } else if (isMorning) {
      this.skyTargetColor.setHex(0xf8dcc0);
      this.sunLight.color.setHex(0xfff1d0);
      this.sunLight.intensity = 1.62;
      this.hemiLight.intensity = 1.1;
      if (this.homeWindowMat) this.homeWindowMat.color.setHex(0xfdba74);
      if (this.homeLampLight) this.homeLampLight.intensity = 0.65;
    } else if (isSunset) {
      this.skyTargetColor.setHex(0xf5b997);
      this.sunLight.color.setHex(0xfdba74);
      this.sunLight.intensity = 1.45;
      this.hemiLight.intensity = 1.0;
      if (this.homeWindowMat) this.homeWindowMat.color.setHex(0xfb7185);
      if (this.homeLampLight) this.homeLampLight.intensity = 1.6;
    } else {
      this.skyTargetColor.setHex(0xd4e8fb);
      this.sunLight.color.setHex(0xfffdf5);
      this.sunLight.intensity = 1.75;
      this.hemiLight.intensity = 1.18;
      if (this.homeWindowMat) this.homeWindowMat.color.setHex(0x93c5fd);
      if (this.homeLampLight) this.homeLampLight.intensity = 0.25;
    }
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(this.skyTargetColor, Math.min(1, dt * 3));
      this.fogRef.color.copy(this.scene.background);
    }

    // 5. Camera Pan Inertia / Recenter & Framing Update
    if (this.recenteringPan) {
      this.panOffset.lerp(new THREE.Vector2(0, 0), Math.min(1, dt * 7.5));
      if (this.panOffset.lengthSq() < 0.001) {
        this.panOffset.set(0, 0);
        this.recenteringPan = false;
      }
    } else if (!this.isDraggingMap && this.panVelocity.lengthSq() > 0.0004) {
      this.panOffset.addScaledVector(this.panVelocity, dt);
      this.panVelocity.multiplyScalar(Math.exp(-dt * 6.5));
      if (this.panVelocity.lengthSq() <= 0.0004) {
        this.panVelocity.set(0, 0);
      }
    }

    const isPortrait = this.camera.aspect < 1;
    const portraitScale = isPortrait
      ? Math.min(2.05, 0.96 / Math.max(0.44, this.camera.aspect))
      : 1;
    const actorX = life ? life.actor.x : 0;
    const actorZ = life ? life.actor.z : 0;

    if (this.cameraMode === 'orbit_menu') {
      this.orbitAngle += dt * 0.16;
      const radius = isPortrait ? 22.0 : 17.5;
      this.camera.position.set(
        Math.sin(this.orbitAngle) * radius,
        isPortrait ? 13.8 : 11.2,
        Math.cos(this.orbitAngle) * radius
      );
      this.camera.lookAt(0, 0.7, 0);
    } else if (this.cameraMode === 'home_view') {
      const baseLookX = isPortrait ? actorX * 0.3 : actorX * 0.35;
      const baseLookZ = isPortrait ? actorZ * 0.25 - 0.1 : -0.5 + actorZ * 0.2;
      this.clampPanOffset(baseLookX, baseLookZ);
      const px = this.panOffset.x;
      const pz = this.panOffset.y;
      const homeCam = isPortrait
        ? new THREE.Vector3(
            actorX * 0.25 - 1.2 + px,
            10.6 * (portraitScale / 1.75) * this.zoomFactor,
            actorZ * 0.25 + 12.6 * (portraitScale / 1.75) * this.zoomFactor + pz
          )
        : new THREE.Vector3(
            -3.8 + actorX * 0.25 + px,
            4.8 * this.zoomFactor,
            6.4 + actorZ * 0.2 + pz
          );
      const homeLook = new THREE.Vector3(baseLookX + px, isPortrait ? 0.55 : 0.9, baseLookZ + pz);
      this.camera.position.lerp(homeCam, this.isDraggingMap ? 0.85 : Math.min(1, dt * 6));
      this.cameraTarget.lerp(homeLook, this.isDraggingMap ? 0.85 : Math.min(1, dt * 6));
      this.camera.lookAt(this.cameraTarget);
    } else if (this.cameraMode === 'street_view') {
      const baseLookX = isPortrait ? actorX * 0.4 : 0.2 + actorX * 0.25;
      const baseLookZ = isPortrait ? -0.5 : -0.8;
      this.clampPanOffset(baseLookX, baseLookZ);
      const px = this.panOffset.x;
      const pz = this.panOffset.y;
      const streetCam = isPortrait
        ? new THREE.Vector3(
            actorX * 0.35 - 0.8 + px,
            9.8 * (portraitScale / 1.75) * this.zoomFactor,
            actorZ * 0.25 + 15.2 * (portraitScale / 1.75) * this.zoomFactor + pz
          )
        : new THREE.Vector3(-4.4 + actorX * 0.25 + px, 4.3 * this.zoomFactor, 6.8 + pz);
      const streetLook = new THREE.Vector3(baseLookX + px, isPortrait ? 0.85 : 1.1, baseLookZ + pz);
      this.camera.position.lerp(streetCam, this.isDraggingMap ? 0.85 : Math.min(1, dt * 6));
      this.cameraTarget.lerp(streetLook, this.isDraggingMap ? 0.85 : Math.min(1, dt * 6));
      this.camera.lookAt(this.cameraTarget);
    } else if (this.activeEnv === 'office' && life?.phase === 'lunch_break') {
      const lx = life.actor.x;
      const lz = life.actor.z;
      this.clampPanOffset(lx, lz);
      const px = this.panOffset.x;
      const pz = this.panOffset.y;
      const lunchCam = isPortrait
        ? new THREE.Vector3(lx - 1.6 + px, 10.6 * this.zoomFactor, lz + 12.2 * this.zoomFactor + pz)
        : new THREE.Vector3(lx - 1.4 + px, 5.2 * this.zoomFactor, lz + 6.4 * this.zoomFactor + pz);
      this.camera.position.lerp(lunchCam, this.isDraggingMap ? 0.85 : Math.min(1, dt * 6));
      this.cameraTarget.lerp(
        new THREE.Vector3(lx + px, isPortrait ? 0.85 : 0.9, lz + pz),
        this.isDraggingMap ? 0.85 : Math.min(1, dt * 6)
      );
      this.camera.lookAt(this.cameraTarget);
    } else if (this.cameraMode === 'desk_view') {
      const baseLookX = isPortrait ? -2.0 : 0.4;
      const baseLookZ = isPortrait ? 0.8 : -1.2;
      this.clampPanOffset(baseLookX, baseLookZ);
      const px = this.panOffset.x;
      const pz = this.panOffset.y;
      const desiredCam = isPortrait
        ? new THREE.Vector3(-6.2 + px, 6.2 * this.zoomFactor, 8.8 * this.zoomFactor + pz)
        : new THREE.Vector3(-5.5 + px, 2.75 * this.zoomFactor, 5.1 * this.zoomFactor + pz);
      const lookDest = new THREE.Vector3(baseLookX + px, isPortrait ? 0.85 : 1.15, baseLookZ + pz);
      this.camera.position.lerp(desiredCam, this.isDraggingMap ? 0.85 : Math.min(1, dt * 7));
      this.cameraTarget.lerp(lookDest, this.isDraggingMap ? 0.85 : Math.min(1, dt * 7));
      this.camera.lookAt(this.cameraTarget);
    } else if (this.cameraMode === 'overview_roam') {
      this.clampPanOffset(0, 0);
      const px = this.panOffset.x;
      const pz = this.panOffset.y;
      const overviewPos = isPortrait
        ? new THREE.Vector3(px, 26.5 * this.zoomFactor, 20.5 * this.zoomFactor + pz)
        : new THREE.Vector3(px, 17.5 * this.zoomFactor, 13.8 * this.zoomFactor + pz);
      this.camera.position.lerp(overviewPos, this.isDraggingMap ? 0.85 : Math.min(1, dt * 6));
      this.cameraTarget.lerp(new THREE.Vector3(px, 0.4, pz), this.isDraggingMap ? 0.85 : Math.min(1, dt * 6));
      this.camera.lookAt(this.cameraTarget);
    } else {
      const aheadX = sim.player.isMoving ? Math.sin(sim.player.rotY) * 0.85 : 0;
      const aheadZ = sim.player.isMoving ? Math.cos(sim.player.rotY) * 0.85 : 0;
      const baseTargetX = sim.player.x + aheadX;
      const baseTargetZ = sim.player.z + aheadZ + (isPortrait ? 0.5 : 0);
      this.clampPanOffset(baseTargetX, baseTargetZ);
      const px = this.panOffset.x;
      const pz = this.panOffset.y;
      const desiredTarget = new THREE.Vector3(baseTargetX + px, 0.8, baseTargetZ + pz);
      this.cameraTarget.lerp(desiredTarget, this.isDraggingMap ? 0.85 : Math.min(1, dt * 7.5));
      const shake =
        sim.npcs.some((n) => n.isBoss && n.alertState === 'spotted')
          ? Math.sin(elapsed * 32) * 0.06
          : 0;
      const camY = (isPortrait ? 17.5 : 11.8) * this.zoomFactor;
      const camZOffset = (isPortrait ? 15.2 : 10.6) * this.zoomFactor;
      this.camera.position.set(
        this.cameraTarget.x + shake,
        camY,
        this.cameraTarget.z + camZOffset + shake
      );
      this.camera.lookAt(this.cameraTarget);
    }

    this.reportPanState(this.canPanCurrentMode() && this.panOffset.lengthSq() > 0.35);

    this.renderer.render(this.scene, this.camera);

    // 6. Project World Markers
    const w = this.renderer.domElement.clientWidth || window.innerWidth;
    const h = this.renderer.domElement.clientHeight || window.innerHeight;
    const markers: ProjectedMarker[] = [];

    const projectVec = (wx: number, wy: number, wz: number, clampEdge = false) => {
      const v = new THREE.Vector3(wx, wy, wz);
      v.project(this.camera);
      const visible = v.z < 1 && v.x >= -1.1 && v.x <= 1.1 && v.y >= -1.1 && v.y <= 1.1;
      let px = (v.x * 0.5 + 0.5) * w;
      if (clampEdge && visible && w > 120) {
        px = Math.max(56, Math.min(w - 56, px));
      }
      return {
        x: px,
        y: (-v.y * 0.5 + 0.5) * h,
        visible,
      };
    };

    if (this.activeEnv === 'home' && life && this.cameraMode === 'home_view') {
      if (life.activeAction) {
        const pct =
          life.activeAction.stage === 'walking'
            ? 0
            : Math.min(100, Math.round((life.activeAction.elapsedSec / Math.max(0.1, life.activeAction.durationSec)) * 100));
        const ap = projectVec(life.actor.x, 2.25, life.actor.z, true);
        markers.push({
          id: 'actor_progress',
          label: life.activeAction.label[language],
          sublabel: life.activeAction.stage === 'walking' ? '🚶' : `${pct}%`,
          progress: pct,
          kind: 'actor_progress',
          ...ap,
        });
      } else if (life.phase === 'morning_home') {
        const spots = [
          {
            id: 'spot_bed',
            actionId: life.actor.pose === 'sleep' ? 'wake_up' : 'snooze_15m',
            label:
              life.actor.pose === 'sleep'
                ? language === 'vi'
                  ? '⏰ Thức dậy'
                  : '⏰ Wake Up'
                : language === 'vi'
                  ? '🛏️ Giường'
                  : '🛏️ Bed',
            x: -3.2,
            y: 1.5,
            z: -2.2,
          },
          {
            id: 'spot_mirror',
            actionId: life.morningDone.includes('brush_wash') ? 'shower_dress' : 'brush_wash',
            label: language === 'vi' ? '🪞 Rửa mặt / Tắm' : '🪞 Wash / Shower',
            x: -4.6,
            y: 2.3,
            z: 1.1,
          },
          {
            id: 'spot_kitchen',
            actionId: 'cook_noodles',
            label: language === 'vi' ? '🍜 Bếp (Úp mì)' : '🍜 Kitchen',
            x: 4.1,
            y: 1.8,
            z: -0.7,
          },
          {
            id: 'spot_door',
            actionId: 'leave_home',
            label: language === 'vi' ? '🚪 Ra ngoài' : '🚪 Step Out',
            x: 0.2,
            y: 2.3,
            z: 3.8,
          },
        ];
        for (const s of spots) {
          if (s.actionId === 'snooze_15m' && life.morningDone.includes('snooze_15m')) continue;
          if (s.actionId === 'cook_noodles' && life.ateBreakfast) continue;
          if (s.actionId === 'shower_dress' && life.morningDone.includes('shower_dress')) continue;
          const p = projectVec(s.x, s.y, s.z, true);
          markers.push({ id: s.id, actionId: s.actionId, label: s.label, kind: 'life_spot', ...p });
        }
      } else if (life.phase === 'evening_home') {
        const spots = [
          {
            id: 'spot_eve_kitchen',
            actionId: life.ateDinner ? 'prep_lunchbox' : 'dinner_cook',
            label: life.ateDinner
              ? language === 'vi'
                ? '🍱 Nấu cơm mai'
                : '🍱 Prep Lunch'
              : language === 'vi'
                ? '🍳 Nấu tối'
                : '🍳 Cook Dinner',
            x: 4.1,
            y: 1.8,
            z: -0.7,
          },
          {
            id: 'spot_eve_desk',
            actionId: life.eveningDone.includes('self_study') ? 'evening_relax' : 'self_study',
            label: life.eveningDone.includes('self_study')
              ? language === 'vi'
                ? '🎮 Giải trí'
                : '🎮 Chill'
              : language === 'vi'
                ? '📚 Học (+XP)'
                : '📚 Study',
            x: 2.8,
            y: 1.8,
            z: -3.2,
          },
          {
            id: 'spot_eve_mirror',
            actionId: 'evening_shower',
            label: language === 'vi' ? '🚿 Tắm tối' : '🚿 Shower',
            x: -4.6,
            y: 2.3,
            z: 1.1,
          },
          {
            id: 'spot_eve_bed',
            actionId: 'sleep_next_day',
            label: language === 'vi' ? '🌙 Đi ngủ' : '🌙 Sleep',
            x: -3.2,
            y: 1.5,
            z: -2.2,
          },
        ];
        for (const s of spots) {
          if (s.actionId === 'prep_lunchbox' && life.broughtLunch) continue;
          if (s.actionId === 'evening_shower' && life.eveningDone.includes('evening_shower')) continue;
          if (s.actionId === 'evening_relax' && life.eveningDone.includes('evening_relax')) continue;
          const p = projectVec(s.x, s.y, s.z, true);
          markers.push({ id: s.id, actionId: s.actionId, label: s.label, kind: 'life_spot', ...p });
        }
      }
      return markers;
    }

    if (this.activeEnv === 'street' && life && this.cameraMode === 'street_view') {
      if (life.activeAction) {
        const pct =
          life.activeAction.stage === 'walking'
            ? 0
            : Math.min(100, Math.round((life.activeAction.elapsedSec / Math.max(0.1, life.activeAction.durationSec)) * 100));
        const ap = projectVec(life.actor.x, 2.25, life.actor.z, true);
        markers.push({
          id: 'actor_progress',
          label: life.activeAction.label[language],
          sublabel: life.activeAction.stage === 'walking' ? '🚶' : `${pct}%`,
          progress: pct,
          kind: 'actor_progress',
          ...ap,
        });
      } else {
        const spots = [
          {
            id: 'spot_food_cart',
            actionId: 'buy_banh_mi',
            label: language === 'vi' ? '🥖 Xe Bánh Mì' : '🥖 Bánh Mì',
            x: -3.4,
            y: 2.6,
            z: -2.4,
          },
          {
            id: 'spot_coffee',
            actionId: 'buy_street_coffee',
            label: language === 'vi' ? '☕ Cà Phê Sáng' : '☕ Coffee',
            x: 3.2,
            y: 2.7,
            z: -2.4,
          },
          {
            id: 'spot_scooter',
            actionId: 'commute_motorbike',
            label: language === 'vi' ? '🛵 Đi làm' : '🛵 Ride to Work',
            x: -0.2,
            y: 1.6,
            z: 2.0,
          },
        ];
        for (const s of spots) {
          if (s.actionId === 'buy_banh_mi' && life.ateBreakfast) continue;
          if (s.actionId === 'buy_street_coffee' && life.hasCoffeeBuff) continue;
          const p = projectVec(s.x, s.y, s.z, true);
          markers.push({ id: s.id, actionId: s.actionId, label: s.label, kind: 'life_spot', ...p });
        }
      }
      return markers;
    }

    if (this.activeEnv !== 'office' || (!isRoaming && this.cameraMode !== 'desk_view')) {
      return [];
    }

    if (life?.phase === 'lunch_break') {
      if (life.activeAction) {
        const pct =
          life.activeAction.stage === 'walking'
            ? 0
            : Math.min(
                100,
                Math.round(
                  (life.activeAction.elapsedSec / Math.max(0.1, life.activeAction.durationSec)) *
                    100
                )
              );
        const ap = projectVec(life.actor.x, 2.25, life.actor.z, true);
        markers.push({
          id: 'actor_progress',
          label: life.activeAction.label[language],
          sublabel: life.activeAction.stage === 'walking' ? '🚶' : `${pct}%`,
          progress: pct,
          kind: 'actor_progress',
          ...ap,
        });
      } else {
        const lunchSpots = [
          {
            id: 'spot_lunch_pantry',
            actionId: life.broughtLunch ? 'eat_lunchbox' : 'eat_com_tam',
            label: language === 'vi' ? '🍱 Ăn trưa' : '🍱 Eat Lunch',
            x: -7.8,
            y: 2.3,
            z: -4.4,
            hidden: life.ateLunch,
          },
          {
            id: 'spot_lunch_sofa',
            actionId: 'power_nap',
            label: language === 'vi' ? '😴 Ngủ trưa' : '😴 Power Nap',
            x: -8.0,
            y: 2.2,
            z: 5.2,
            hidden: life.lunchDone.includes('power_nap'),
          },
          {
            id: 'spot_lunch_desk',
            actionId: 'work_thru_lunch',
            label: language === 'vi' ? '💻 Làm trưa' : '💻 Work Lunch',
            x: -5.5,
            y: 2.2,
            z: 3.2,
            hidden: life.lunchDone.includes('work_thru_lunch'),
          },
        ];
        for (const s of lunchSpots) {
          if (s.hidden) continue;
          const p = projectVec(s.x, s.y, s.z, true);
          markers.push({
            id: s.id,
            actionId: s.actionId,
            label: s.label,
            kind: 'life_spot',
            ...p,
          });
        }
      }
      return markers;
    }

    const activeStationIds = new Set<StationId>();
    for (const task of sim.activeTasks) {
      const st = STATIONS[task.stationId];
      activeStationIds.add(st.id);
      const p = projectVec(st.x, 2.95, st.z);
      markers.push({
        id: task.id,
        stationId: st.id,
        label: task.title[language],
        sublabel: `${Math.ceil(task.timeLeft)}s`,
        progress: task.progress,
        urgent: task.urgent,
        kind: 'task',
        ...p,
      });
    }

    for (const st of STATION_LIST) {
      if (activeStationIds.has(st.id)) continue;
      const p = projectVec(st.x, 2.05, st.z);
      markers.push({
        id: `st_${st.id}`,
        stationId: st.id,
        label: st.label[language],
        sublabel: st.actionLabel[language],
        kind: 'station',
        ...p,
      });
    }

    const boss = sim.npcs.find((n) => n.isBoss);
    if (boss && boss.alertState !== 'calm') {
      const p = projectVec(boss.x, 2.35, boss.z);
      markers.push({
        id: 'boss_alert',
        label: boss.alertState === 'spotted' ? '!' : '?',
        kind: 'boss_alert',
        urgent: boss.alertState === 'spotted',
        ...p,
      });
    }

    return markers;
  }

  public dispose(): void {
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerCancel);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    for (const tex of this.ownedTextures) {
      tex.dispose();
    }
    this.ownedTextures = [];
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
