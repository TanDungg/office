import * as THREE from 'three';
import { CharacterId, PlayerAvatarConfig } from '../engine/types';

export type CharacterActionAnim =
  | 'idle'
  | 'walk'
  | 'work'
  | 'wake_stretch'
  | 'sleep'
  | 'nap_sit'
  | 'brush_teeth'
  | 'shower'
  | 'cook'
  | 'eat'
  | 'eat_banh_mi'
  | 'drink'
  | 'type_study'
  | 'relax_game'
  | 'ride_scooter'
  | 'hail_ride'
  | 'open_door';

export interface CharacterPropRig {
  toothbrush: THREE.Group;
  ladle: THREE.Group;
  chopsticks: THREE.Group;
  drinkCup: THREE.Group;
  gamepad: THREE.Group;
  bowl: THREE.Group;
  banhMi: THREE.Group;
}

export type OutfitMode = 'home_pajamas' | 'office_work';

export interface CharacterOutfitRig {
  shirtMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  officeShirtColor: string;
  officePantsColor: string;
  officeBadgeGroup: THREE.Group;
  pajamaDetailGroup: THREE.Group;
  currentMode: OutfitMode;
}

export interface CharacterMeshRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  props?: CharacterPropRig;
  outfitRig?: CharacterOutfitRig;
  visionCone?: THREE.Mesh;
  visionMat?: THREE.MeshBasicMaterial;
  cloakRing?: THREE.Mesh;
}

interface LowPolySpec {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  hairStyle: 'classic' | 'long' | 'bob' | 'spiky' | 'bun' | 'cap';
  glasses?: boolean;
  tie?: boolean;
  headphones?: boolean;
  lanyard?: boolean;
  coffee?: boolean;
  isBoss?: boolean;
  enableDynamicOutfit?: boolean;
  visionRange?: number;
  visionHalfAngle?: number;
}

function buildLowPolyCharacter(spec: LowPolySpec): CharacterMeshRig {
  const root = new THREE.Group();

  // Ground shadow disc
  const shadowGeo = new THREE.CircleGeometry(0.42, 20);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x020617,
    transparent: true,
    opacity: 0.35,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Vision cone for Boss Minh
  let visionCone: THREE.Mesh | undefined;
  let visionMat: THREE.MeshBasicMaterial | undefined;
  if (spec.isBoss && spec.visionRange && spec.visionHalfAngle) {
    const angleLen = spec.visionHalfAngle * 2;
    const coneGeo = new THREE.CircleGeometry(
      spec.visionRange,
      28,
      Math.PI / 2 - spec.visionHalfAngle,
      angleLen
    );
    visionMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    visionCone = new THREE.Mesh(coneGeo, visionMat);
    visionCone.rotation.x = -Math.PI / 2;
    visionCone.rotation.z = Math.PI / 2; // Align sector center with +Z forward
    visionCone.position.y = 0.04;
    root.add(visionCone);
  }

  // Stealth cloak ring (for Player Fake Excel skill)
  const cloakGeo = new THREE.RingGeometry(0.48, 0.62, 24);
  const cloakMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
  });
  const cloakRing = new THREE.Mesh(cloakGeo, cloakMat);
  cloakRing.rotation.x = -Math.PI / 2;
  cloakRing.position.y = 0.05;
  cloakRing.visible = false;
  root.add(cloakRing);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skin, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: spec.hair, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: spec.shirt, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: spec.pants, roughness: 0.75 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });

  // Legs
  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.56, 0);
    const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.2), pantsMat);
    legMesh.position.y = -0.23;
    legMesh.castShadow = true;
    legPivot.add(legMesh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.28), shoeMat);
    shoe.position.set(0, -0.5, 0.03);
    shoe.castShadow = true;
    legPivot.add(shoe);
    return legPivot;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.3), shirtMat);
  torso.position.y = 0.88;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Collar / Tie / Lanyard / Dynamic Outfit Details
  let outfitRig: CharacterOutfitRig | undefined;
  if (spec.enableDynamicOutfit) {
    const officeBadgeGroup = new THREE.Group();
    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.08, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    collar.position.set(0, 1.13, 0.15);
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.24, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 })
    );
    strap.position.set(0, 0.99, 0.155);
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.17, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
    );
    badge.position.set(0, 0.82, 0.165);
    officeBadgeGroup.add(collar, strap, badge);
    bodyGroup.add(officeBadgeGroup);

    const pajamaDetailGroup = new THREE.Group();
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.85 });
    const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.045, 0.31), stripeMat);
    stripe1.position.set(0, 0.96, 0);
    const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.045, 0.31), stripeMat);
    stripe2.position.set(0, 0.76, 0);
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.13, 0.025),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.8 })
    );
    pocket.position.set(0.13, 0.94, 0.155);
    pajamaDetailGroup.add(stripe1, stripe2, pocket);
    pajamaDetailGroup.visible = false;
    bodyGroup.add(pajamaDetailGroup);

    outfitRig = {
      shirtMat,
      pantsMat,
      shoeMat,
      officeShirtColor: spec.shirt,
      officePantsColor: spec.pants,
      officeBadgeGroup,
      pajamaDetailGroup,
      currentMode: 'office_work',
    };
  } else if (spec.tie) {
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.34, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 })
    );
    tie.position.set(0, 0.88, 0.16);
    bodyGroup.add(tie);
  } else if (spec.lanyard) {
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.16, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    badge.position.set(0.08, 0.84, 0.16);
    bodyGroup.add(badge);
  }

  // Arms
  const makeArm = (xOffset: number, holdCoffee = false) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.1, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.18), shirtMat);
    sleeve.position.y = -0.2;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), skinMat);
    hand.position.y = -0.46;
    hand.castShadow = true;
    armPivot.add(hand);

    if (holdCoffee) {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.055, 0.16, 10),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
      );
      cup.position.set(0, -0.47, 0.11);
      armPivot.add(cup);
    }

    return armPivot;
  };

  const leftArm = makeArm(-0.36, false);
  const rightArm = makeArm(0.36, spec.coffee);
  bodyGroup.add(leftArm, rightArm);

  // Action Hand Props (default hidden, toggled per active daily life action)
  const toothbrush = new THREE.Group();
  toothbrush.position.set(0, -0.46, 0.12);
  const tbHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.03, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
  );
  const tbBristles = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.045, 0.055),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.4 })
  );
  tbBristles.position.set(0, 0.025, 0.09);
  toothbrush.add(tbHandle, tbBristles);
  toothbrush.visible = false;
  rightArm.add(toothbrush);

  const ladle = new THREE.Group();
  ladle.position.set(0, -0.46, 0.14);
  const ladleHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.03, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 })
  );
  const ladleCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.05, 0.05, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3 })
  );
  ladleCup.position.set(0, -0.02, 0.14);
  ladle.add(ladleHandle, ladleCup);
  ladle.visible = false;
  rightArm.add(ladle);

  const chopsticks = new THREE.Group();
  chopsticks.position.set(0, -0.46, 0.14);
  const stickMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
  const stick1 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.26), stickMat);
  stick1.position.set(-0.02, 0.01, 0.04);
  stick1.rotation.y = 0.08;
  const stick2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.26), stickMat);
  stick2.position.set(0.02, -0.01, 0.04);
  stick2.rotation.y = -0.08;
  chopsticks.add(stick1, stick2);
  chopsticks.visible = false;
  rightArm.add(chopsticks);

  const drinkCup = new THREE.Group();
  drinkCup.position.set(0, -0.46, 0.12);
  const cupBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.052, 0.17, 12),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.35 })
  );
  const cupLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.03, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
  );
  cupLid.position.y = 0.09;
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 0.12, 8),
    new THREE.MeshStandardMaterial({ color: 0x10b981 })
  );
  straw.position.set(0.015, 0.14, 0.01);
  straw.rotation.z = 0.15;
  drinkCup.add(cupBody, cupLid, straw);
  drinkCup.visible = false;
  rightArm.add(drinkCup);

  const gamepad = new THREE.Group();
  gamepad.position.set(-0.18, -0.46, 0.12);
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.03, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
  );
  const phoneScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.034, 0.075),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  gamepad.add(phoneBody, phoneScreen);
  gamepad.visible = false;
  rightArm.add(gamepad);

  const banhMi = new THREE.Group();
  banhMi.position.set(0, -0.46, 0.12);
  const bread = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.07, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.7 })
  );
  const herbs = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.02, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 })
  );
  herbs.position.y = 0.015;
  banhMi.add(bread, herbs);
  banhMi.visible = false;
  rightArm.add(banhMi);

  const bowl = new THREE.Group();
  bowl.position.set(0.14, -0.46, 0.14);
  const bowlShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.07, 0.11, 14),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  const bowlFood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.02, 14),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 })
  );
  bowlFood.position.y = 0.045;
  bowl.add(bowlShell, bowlFood);
  bowl.visible = false;
  leftArm.add(bowl);

  const props: CharacterPropRig = {
    toothbrush,
    ladle,
    chopsticks,
    drinkCup,
    gamepad,
    bowl,
    banhMi,
  };

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0);
  bodyGroup.add(headGroup);

  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.46), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Eyes (+Z is forward!)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.03), eyeMat);
  leftEye.position.set(-0.1, 0.02, 0.235);
  const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.03), eyeMat);
  rightEye.position.set(0.1, 0.02, 0.235);
  headGroup.add(leftEye, rightEye);

  // Glasses
  if (spec.glasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.3 });
    const lFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.04), frameMat);
    lFrame.position.set(-0.1, 0.03, 0.245);
    const rFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.04), frameMat);
    rFrame.position.set(0.1, 0.03, 0.245);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.03), frameMat);
    bridge.position.set(0, 0.04, 0.245);
    headGroup.add(lFrame, rFrame, bridge);
  }

  // Hair styles
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.5), hairMat);
  hairTop.position.set(0, 0.24, -0.01);
  hairTop.castShadow = true;
  headGroup.add(hairTop);

  if (spec.hairStyle === 'cap') {
    const capDome = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.18, 0.52),
      new THREE.MeshStandardMaterial({ color: spec.shirt, roughness: 0.6 })
    );
    capDome.position.set(0, 0.25, 0);
    const brim = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.05, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
    );
    brim.position.set(0, 0.18, -0.3); // backwards cap
    headGroup.add(capDome, brim);
  } else if (spec.hairStyle === 'spiky') {
    for (let i = -1; i <= 1; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), hairMat);
      spike.position.set(i * 0.14, 0.36, 0.04);
      headGroup.add(spike);
    }
  } else if (spec.hairStyle === 'long') {
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.18), hairMat);
    backHair.position.set(0, 0.0, -0.2);
    headGroup.add(backHair);
  } else if (spec.hairStyle === 'bob') {
    const bobBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.3, 0.2), hairMat);
    bobBack.position.set(0, 0.06, -0.18);
    headGroup.add(bobBack);
  } else if (spec.hairStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), hairMat);
    bun.position.set(0, 0.34, -0.18);
    headGroup.add(bun);
  }

  // Headphones
  if (spec.headphones) {
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.12), bandMat);
    band.position.set(0, 0.34, 0);
    const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), bandMat);
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.27, 0.02, 0);
    const earR = earL.clone();
    earR.position.set(0.27, 0.02, 0);
    headGroup.add(band, earL, earR);
  }

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    props,
    outfitRig,
    visionCone,
    visionMat,
    cloakRing,
  };
}

export function applyOutfitMode(rig: CharacterMeshRig, mode: OutfitMode): void {
  const o = rig.outfitRig;
  if (!o || o.currentMode === mode) return;
  o.currentMode = mode;

  if (mode === 'home_pajamas') {
    o.shirtMat.color.set('#93c5fd');
    o.pantsMat.color.set('#64748b');
    o.shoeMat.color.set('#f59e0b');
    o.pajamaDetailGroup.visible = true;
    o.officeBadgeGroup.visible = false;
  } else {
    o.shirtMat.color.set(o.officeShirtColor);
    o.pantsMat.color.set(o.officePantsColor);
    o.shoeMat.color.set('#0f172a');
    o.pajamaDetailGroup.visible = false;
    o.officeBadgeGroup.visible = true;
  }
}

export function createPlayer3DMesh(config: PlayerAvatarConfig): CharacterMeshRig {
  return buildLowPolyCharacter({
    skin: config.skinTone,
    hair: config.hairColor,
    shirt: config.outfitColor,
    pants: '#1e293b',
    hairStyle: config.genderStyle,
    glasses: config.glasses,
    headphones: config.accessory === 'headphones',
    lanyard: config.accessory === 'lanyard',
    coffee: config.accessory === 'coffee',
    enableDynamicOutfit: true,
  });
}

const NPC_SPECS: Record<CharacterId, LowPolySpec> = {
  boss_minh: {
    skin: '#f4c7a1',
    hair: '#1e293b',
    shirt: '#b45309',
    pants: '#0f172a',
    hairStyle: 'classic',
    glasses: true,
    tie: true,
    isBoss: true,
    visionRange: 5.4,
    visionHalfAngle: Math.PI / 4.2,
  },
  hr_lan: {
    skin: '#f9d3b4',
    hair: '#3b0764',
    shirt: '#fb7185',
    pants: '#334155',
    hairStyle: 'bun',
    lanyard: true,
  },
  lead_tuan: {
    skin: '#ecc19c',
    hair: '#0f172a',
    shirt: '#0891b2',
    pants: '#1e293b',
    hairStyle: 'classic',
    glasses: true,
    headphones: true,
  },
  peer_linh: {
    skin: '#fbd8bc',
    hair: '#4a1d96',
    shirt: '#a78bfa',
    pants: '#312e81',
    hairStyle: 'long',
    coffee: true,
  },
  intern_nam: {
    skin: '#f4c7a1',
    hair: '#27272a',
    shirt: '#10b981',
    pants: '#1e293b',
    hairStyle: 'cap',
    lanyard: true,
  },
  client_bao: {
    skin: '#e7b992',
    hair: '#292524',
    shirt: '#ea580c',
    pants: '#0f172a',
    hairStyle: 'classic',
    tie: true,
  },
  finance_mai: {
    skin: '#f6d0b1',
    hair: '#1f2937',
    shirt: '#0d9488',
    pants: '#1e293b',
    hairStyle: 'bun',
    glasses: true,
  },
  guard_hung: {
    skin: '#deb089',
    hair: '#94a3b8',
    shirt: '#0284c7',
    pants: '#0f172a',
    hairStyle: 'cap',
    coffee: true,
  },
};

export function createNpc3DMesh(id: CharacterId): CharacterMeshRig {
  return buildLowPolyCharacter(NPC_SPECS[id]);
}

export function animateCharacterRig(
  rig: CharacterMeshRig,
  walkCycle: number,
  isMoving: boolean,
  isWorking: boolean,
  elapsed: number,
  actionAnim?: CharacterActionAnim,
  actionProgress = 0
): void {
  const mode: CharacterActionAnim = actionAnim ?? (isMoving ? 'walk' : isWorking ? 'work' : 'idle');

  if (rig.props) {
    rig.props.toothbrush.visible = false;
    rig.props.ladle.visible = false;
    rig.props.chopsticks.visible = false;
    rig.props.drinkCup.visible = false;
    rig.props.gamepad.visible = false;
    rig.props.bowl.visible = false;
    rig.props.banhMi.visible = false;
  }

  rig.bodyGroup.rotation.set(0, 0, 0);
  rig.headGroup.rotation.set(0, 0, 0);
  rig.leftArm.rotation.z = 0;
  rig.rightArm.rotation.z = 0;
  rig.leftLeg.rotation.z = 0;
  rig.rightLeg.rotation.z = 0;

  switch (mode) {
    case 'walk': {
      const swing = Math.sin(walkCycle) * 0.55;
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
      rig.leftArm.rotation.x = -swing * 0.7;
      rig.rightArm.rotation.x = swing * 0.7;
      rig.bodyGroup.position.y = Math.abs(Math.sin(walkCycle)) * 0.06;
      break;
    }
    case 'sleep': {
      rig.leftLeg.rotation.x = 0.04;
      rig.rightLeg.rotation.x = 0.04;
      rig.leftArm.rotation.x = 0.08;
      rig.rightArm.rotation.x = 0.08;
      rig.bodyGroup.position.y = Math.sin(elapsed * 2.2) * 0.015;
      break;
    }
    case 'wake_stretch': {
      const s = Math.sin(Math.min(1, Math.max(0, actionProgress)) * Math.PI);
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = -2.4 * s;
      rig.rightArm.rotation.x = -2.4 * s;
      rig.leftArm.rotation.z = 0.55 * s;
      rig.rightArm.rotation.z = -0.55 * s;
      rig.headGroup.rotation.x = -0.25 * s;
      rig.bodyGroup.position.y = s * 0.04;
      break;
    }
    case 'brush_teeth': {
      if (rig.props) rig.props.toothbrush.visible = true;
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = -0.25;
      rig.rightArm.rotation.x = -2.05;
      rig.rightArm.rotation.z = -0.35 + Math.sin(elapsed * 22) * 0.22;
      rig.headGroup.rotation.z = Math.sin(elapsed * 11) * 0.08;
      rig.bodyGroup.position.y = Math.sin(elapsed * 5) * 0.01;
      break;
    }
    case 'shower': {
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = -2.6 + Math.sin(elapsed * 12) * 0.28;
      rig.leftArm.rotation.z = 0.35 + Math.cos(elapsed * 12) * 0.18;
      rig.rightArm.rotation.x = -2.6 + Math.cos(elapsed * 12) * 0.28;
      rig.rightArm.rotation.z = -0.35 - Math.sin(elapsed * 12) * 0.18;
      rig.headGroup.rotation.x = -0.22;
      rig.bodyGroup.position.y = Math.sin(elapsed * 6) * 0.02;
      break;
    }
    case 'cook': {
      if (rig.props) {
        rig.props.bowl.visible = true;
        rig.props.ladle.visible = true;
      }
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.bodyGroup.rotation.x = 0.14;
      rig.leftArm.rotation.x = -1.05;
      rig.leftArm.rotation.z = 0.18;
      rig.rightArm.rotation.x = -1.15 + Math.sin(elapsed * 10) * 0.22;
      rig.rightArm.rotation.z = -0.22 + Math.cos(elapsed * 10) * 0.24;
      rig.headGroup.rotation.x = 0.28;
      rig.bodyGroup.position.y = Math.sin(elapsed * 5) * 0.01;
      break;
    }
    case 'eat': {
      if (rig.props) {
        rig.props.bowl.visible = true;
        rig.props.chopsticks.visible = true;
      }
      const eatWave = (Math.sin(elapsed * 4.5) + 1) * 0.5;
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = -1.15;
      rig.leftArm.rotation.z = 0.2;
      rig.rightArm.rotation.x = -1.0 - eatWave * 1.05;
      rig.rightArm.rotation.z = -0.25 * eatWave;
      rig.headGroup.rotation.x = 0.12 + eatWave * 0.14;
      rig.bodyGroup.position.y = Math.sin(elapsed * 4) * 0.01;
      break;
    }
    case 'eat_banh_mi': {
      if (rig.props) rig.props.banhMi.visible = true;
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = -0.2;
      rig.rightArm.rotation.x = -1.95 + Math.sin(elapsed * 5) * 0.22;
      rig.rightArm.rotation.z = -0.3;
      rig.headGroup.rotation.x = 0.08 + Math.abs(Math.sin(elapsed * 10)) * 0.08;
      rig.bodyGroup.position.y = 0;
      break;
    }
    case 'drink': {
      if (rig.props) rig.props.drinkCup.visible = true;
      const sip = Math.max(0, Math.sin(elapsed * 3.2));
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = -0.15;
      rig.rightArm.rotation.x = -0.75 - sip * 1.3;
      rig.rightArm.rotation.z = -0.25 * sip;
      rig.headGroup.rotation.x = -0.22 * sip;
      rig.bodyGroup.position.y = 0;
      break;
    }
    case 'type_study': {
      rig.bodyGroup.position.y = -0.14;
      rig.bodyGroup.rotation.x = 0.16;
      rig.leftLeg.rotation.x = -0.65;
      rig.rightLeg.rotation.x = -0.65;
      rig.leftArm.rotation.x = -1.0 + Math.sin(elapsed * 20) * 0.1;
      rig.rightArm.rotation.x = -1.0 + Math.cos(elapsed * 20) * 0.1;
      rig.headGroup.rotation.x = 0.22;
      rig.headGroup.rotation.y = Math.sin(elapsed * 2.5) * 0.18;
      break;
    }
    case 'relax_game': {
      if (rig.props) rig.props.gamepad.visible = true;
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = -1.25;
      rig.leftArm.rotation.z = 0.35;
      rig.rightArm.rotation.x = -1.25;
      rig.rightArm.rotation.z = -0.35;
      rig.bodyGroup.rotation.z = Math.sin(elapsed * 4.2) * 0.07;
      rig.headGroup.rotation.z = Math.sin(elapsed * 4.2) * 0.1;
      rig.bodyGroup.position.y = Math.sin(elapsed * 3.5) * 0.02;
      break;
    }
    case 'nap_sit': {
      rig.bodyGroup.position.y = -0.22;
      rig.bodyGroup.rotation.x = 0.38;
      rig.leftLeg.rotation.x = -0.9;
      rig.rightLeg.rotation.x = -0.9;
      rig.leftArm.rotation.x = -1.1;
      rig.leftArm.rotation.z = 0.35;
      rig.rightArm.rotation.x = -1.1;
      rig.rightArm.rotation.z = -0.35;
      rig.headGroup.rotation.x = 0.45 + Math.sin(elapsed * 2.2) * 0.06;
      break;
    }
    case 'ride_scooter': {
      rig.bodyGroup.position.y = -0.18 + Math.sin(elapsed * 24) * 0.015;
      rig.bodyGroup.rotation.x = 0.18;
      rig.leftLeg.rotation.x = -0.85;
      rig.rightLeg.rotation.x = -0.85;
      rig.leftArm.rotation.x = -1.25;
      rig.rightArm.rotation.x = -1.25;
      break;
    }
    case 'hail_ride': {
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = -0.12;
      rig.rightArm.rotation.x = -2.65;
      rig.rightArm.rotation.z = -0.35 + Math.sin(elapsed * 11) * 0.32;
      rig.headGroup.rotation.y = -0.45;
      rig.bodyGroup.position.y = Math.sin(elapsed * 4) * 0.015;
      break;
    }
    case 'open_door': {
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.bodyGroup.rotation.x = 0.1;
      rig.leftArm.rotation.x = -0.15;
      rig.rightArm.rotation.x = -1.35;
      rig.rightArm.rotation.z = Math.sin(elapsed * 10) * 0.18;
      rig.bodyGroup.position.y = 0;
      break;
    }
    case 'work': {
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = -0.9 + Math.sin(elapsed * 16) * 0.22;
      rig.rightArm.rotation.x = -0.9 + Math.cos(elapsed * 16) * 0.22;
      rig.bodyGroup.position.y = Math.sin(elapsed * 8) * 0.015;
      break;
    }
    case 'idle':
    default: {
      rig.leftLeg.rotation.x *= 0.82;
      rig.rightLeg.rotation.x *= 0.82;
      rig.leftArm.rotation.x *= 0.82;
      rig.rightArm.rotation.x *= 0.82;
      rig.bodyGroup.position.y = Math.sin(elapsed * 2.5) * 0.015;
      break;
    }
  }
}
