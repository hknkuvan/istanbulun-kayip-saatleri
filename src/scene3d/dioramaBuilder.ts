import * as THREE from 'three';
import type {
  ChapterID,
  GameState,
  InteractableID,
} from '../engine/models';
import { getActiveEra, hasFlag } from '../engine/models';
import { evaluateInteractableStatus } from '../engine/gameEngine';

export interface BuiltDiorama {
  chapter: ChapterID;
  root: THREE.Group;
  interactablePositions: Map<InteractableID, THREE.Vector3>;
  beaconRings: Map<InteractableID, THREE.Mesh>;
  update: (time: number, dt: number, state: GameState) => void;
  dispose: () => void;
}

// Color interpolation helpers
const C_PRESENT_SKY = new THREE.Color(0x07151f);
const C_PAST_SKY = new THREE.Color(0x281b14);
const C_DAWN_SKY = new THREE.Color(0x3a2a38);

const C_PRESENT_AMBIENT = new THREE.Color(0x3a6f86);
const C_PAST_AMBIENT = new THREE.Color(0xd99c5b);

const C_PRESENT_KEY = new THREE.Color(0x88cde0);
const C_PAST_KEY = new THREE.Color(0xffca7a);

const C_PRESENT_WATER = new THREE.Color(0x0a2b38);
const C_PAST_WATER = new THREE.Color(0x1e3c42);
const C_DAWN_WATER = new THREE.Color(0x2a4554);

const C_BEACON_AVAILABLE = new THREE.Color(0xf4cf7b);
const C_BEACON_SWITCH = new THREE.Color(0x7ec8dc);
const C_BEACON_NEEDS = new THREE.Color(0x8d8575);

export interface SceneRig {
  scene: THREE.Scene;
  hemiLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  fog: THREE.FogExp2;
  backgroundColor: THREE.Color;
  updateAtmosphere: (blend: number, isDawnEnding: boolean) => void;
}

export function createSceneRig(): SceneRig {
  const scene = new THREE.Scene();
  const backgroundColor = C_PRESENT_SKY.clone();
  scene.background = backgroundColor;

  const fog = new THREE.FogExp2(0x07151f, 0.026);
  scene.fog = fog;

  const hemiLight = new THREE.HemisphereLight(0x4e8da6, 0x0b1822, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0x88cde0, 1.35);
  keyLight.position.set(9, 13, 8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xe4b05e, 0.72);
  rimLight.position.set(-10, 7, -9);
  scene.add(rimLight);

  const updateAtmosphere = (blend: number, isDawnEnding: boolean) => {
    if (isDawnEnding) {
      backgroundColor.copy(C_DAWN_SKY);
      fog.color.copy(C_DAWN_SKY);
      fog.density = 0.018;
      hemiLight.color.setHex(0xf3b896);
      hemiLight.groundColor.setHex(0x22384a);
      hemiLight.intensity = 1.25;
      keyLight.color.setHex(0xffd7a3);
      keyLight.intensity = 1.65;
      rimLight.color.setHex(0xf49b7e);
      rimLight.intensity = 0.95;
      return;
    }

    backgroundColor.copy(C_PRESENT_SKY).lerp(C_PAST_SKY, blend);
    fog.color.copy(backgroundColor);
    fog.density = THREE.MathUtils.lerp(0.026, 0.017, blend);

    hemiLight.color.copy(C_PRESENT_AMBIENT).lerp(C_PAST_AMBIENT, blend);
    hemiLight.groundColor
      .setHex(0x0b1822)
      .lerp(new THREE.Color(0x24170f), blend);
    hemiLight.intensity = THREE.MathUtils.lerp(0.95, 1.22, blend);

    keyLight.color.copy(C_PRESENT_KEY).lerp(C_PAST_KEY, blend);
    keyLight.intensity = THREE.MathUtils.lerp(1.3, 1.58, blend);

    rimLight.intensity = THREE.MathUtils.lerp(0.68, 0.95, blend);
  };

  return {
    scene,
    hemiLight,
    keyLight,
    rimLight,
    fog,
    backgroundColor,
    updateAtmosphere,
  };
}

// Helper to tag an entire group & children with an interactable ID for raycasting
function tagInteractable(
  group: THREE.Object3D,
  id: InteractableID,
  hitRadius = 0.95,
  hitOffsetY = 0.65
) {
  group.userData.interactableId = id;
  group.traverse((child) => {
    child.userData.interactableId = id;
  });

  // Generous invisible touch proxy sphere for effortless iPhone tapping
  const hitGeo = new THREE.SphereGeometry(hitRadius, 10, 8);
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.y = hitOffsetY;
  hitMesh.userData.interactableId = id;
  group.add(hitMesh);
}

function createBeaconRing(x: number, y: number, z: number): THREE.Mesh {
  const geo = new THREE.RingGeometry(0.42, 0.56, 28);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xf4cf7b,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, y, z);
  return ring;
}

function createPlinthAndWater(root: THREE.Group): {
  waterMat: THREE.MeshStandardMaterial;
  rippleRings: THREE.Mesh[];
  motes: THREE.Points;
} {
  // Deep octagonal brass & stone plinth
  const plinthGeo = new THREE.CylinderGeometry(6.35, 6.75, 0.55, 8);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x0e202b,
    roughness: 0.75,
    metalness: 0.25,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.45;
  root.add(plinth);

  const rimGeo = new THREE.TorusGeometry(6.35, 0.09, 10, 8);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xc99c4c,
    roughness: 0.32,
    metalness: 0.85,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.rotation.z = Math.PI / 8;
  rim.position.y = -0.17;
  root.add(rim);

  // Water disc
  const waterGeo = new THREE.CylinderGeometry(6.05, 6.05, 0.14, 36);
  const waterMat = new THREE.MeshStandardMaterial({
    color: C_PRESENT_WATER.clone(),
    roughness: 0.22,
    metalness: 0.58,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -0.14;
  root.add(water);

  // Subtle concentric ripple rings
  const rippleRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const rGeo = new THREE.RingGeometry(2.1 + i * 1.4, 2.15 + i * 1.4, 48);
    const rMat = new THREE.MeshBasicMaterial({
      color: 0x7ec8dc,
      transparent: true,
      opacity: 0.16 - i * 0.03,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(rGeo, rMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.y = -0.05;
    root.add(rMesh);
    rippleRings.push(rMesh);
  }

  // Atmospheric Bosphorus mist / golden dust motes
  const count = 90;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * 5.6;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = 0.4 + Math.random() * 4.4;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0x99d9e8,
    size: 0.08,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  root.add(motes);

  return { waterMat, rippleRings, motes };
}

function updateBeaconRing(
  ring: THREE.Mesh,
  id: InteractableID,
  state: GameState,
  time: number
) {
  const { status } = evaluateInteractableStatus(id, state);
  const mat = ring.material as THREE.MeshBasicMaterial;
  if (status === 'completed') {
    ring.visible = false;
    return;
  }
  ring.visible = true;
  if (status === 'available') {
    mat.color.copy(C_BEACON_AVAILABLE);
    const pulse = 1 + Math.sin(time * 3.4) * 0.12;
    ring.scale.set(pulse, pulse, 1);
    mat.opacity = 0.55 + Math.sin(time * 3.4) * 0.25;
  } else if (status === 'switchEraSuggested') {
    mat.color.copy(C_BEACON_SWITCH);
    const pulse = 1 + Math.sin(time * 2.2) * 0.08;
    ring.scale.set(pulse, pulse, 1);
    mat.opacity = 0.36 + Math.sin(time * 2.2) * 0.16;
  } else {
    mat.color.copy(C_BEACON_NEEDS);
    ring.scale.set(0.92, 0.92, 1);
    mat.opacity = 0.22;
  }
}

function disposeGroup(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}

// ============================================================================
// CHAPTER 1: KADIKÖY İSKELESİ
// ============================================================================

function buildKadikoyPier(): BuiltDiorama {
  const root = new THREE.Group();
  const interactablePositions = new Map<InteractableID, THREE.Vector3>();
  const beaconRings = new Map<InteractableID, THREE.Mesh>();

  const { waterMat, rippleRings, motes } = createPlinthAndWater(root);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x4b3526,
    roughness: 0.85,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x2d2018,
    roughness: 0.9,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xbcb09c,
    roughness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9ad5b,
    roughness: 0.28,
    metalness: 0.85,
  });
  const copperRoofMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e65,
    roughness: 0.55,
    metalness: 0.35,
  });

  // Main Wooden Pier Deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.28, 4.4), woodMat);
  deck.position.set(-0.7, 0.14, 0.3);
  root.add(deck);

  // Wooden pilings under pier
  for (let x = -4.2; x <= 2.8; x += 1.75) {
    for (const z of [-1.7, 2.3]) {
      const piling = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.12, 0.7, 8),
        darkWoodMat
      );
      piling.position.set(x, -0.18, z);
      root.add(piling);
    }
  }

  // 1. Ticket Booth (c1_ticket_booth)
  const boothGroup = new THREE.Group();
  boothGroup.position.set(-2.9, 0.28, 1.35);
  const boothBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 1.35, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x624430, roughness: 0.78 })
  );
  boothBody.position.y = 0.68;
  boothGroup.add(boothBody);

  const boothRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.05, 0.55, 4),
    copperRoofMat
  );
  boothRoof.rotation.y = Math.PI / 4;
  boothRoof.position.y = 1.62;
  boothGroup.add(boothRoof);

  const boothWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xe89b42,
    emissiveIntensity: 0.75,
  });
  const boothWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.55, 0.08),
    boothWindowMat
  );
  boothWindow.position.set(0, 0.82, 0.56);
  boothGroup.add(boothWindow);

  const counterTicket = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.04, 0.16),
    new THREE.MeshStandardMaterial({
      color: 0xf7e7be,
      emissive: 0xf0c15a,
      emissiveIntensity: 0.9,
    })
  );
  counterTicket.position.set(0, 0.56, 0.66);
  boothGroup.add(counterTicket);

  tagInteractable(boothGroup, 'c1_ticket_booth', 1.05, 0.8);
  root.add(boothGroup);
  interactablePositions.set('c1_ticket_booth', boothGroup.position.clone());
  const boothRing = createBeaconRing(-2.9, 0.3, 1.35);
  root.add(boothRing);
  beaconRings.set('c1_ticket_booth', boothRing);

  // 2. Cinema Board (c1_cinema_board) — Morphs from 00:00 neon to 1987 warm marquee bulbs
  const cinemaGroup = new THREE.Group();
  cinemaGroup.position.set(-2.5, 0.28, -0.85);
  cinemaGroup.rotation.y = 0.28;

  for (const legX of [-0.62, 0.62]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 1.6, 8),
      darkWoodMat
    );
    leg.position.set(legX, 0.8, 0);
    cinemaGroup.add(leg);
  }
  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.12, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x2a1c17, roughness: 0.65 })
  );
  boardFrame.position.y = 1.2;
  cinemaGroup.add(boardFrame);

  const posterMat = new THREE.MeshStandardMaterial({
    color: 0x193545,
    emissive: 0x266f8c,
    emissiveIntensity: 0.45,
  });
  const poster = new THREE.Mesh(
    new THREE.BoxGeometry(1.28, 0.88, 0.04),
    posterMat
  );
  poster.position.set(0, 1.2, 0.08);
  cinemaGroup.add(poster);

  // Neon strip (00:00) vs warm bulbs (1987)
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0x72e2ff,
    emissive: 0x35c9f5,
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 1,
  });
  const neonTop = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 0.06), neonMat);
  neonTop.position.set(0, 1.72, 0.09);
  cinemaGroup.add(neonTop);

  const bulbGroup = new THREE.Group();
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffd57c,
    emissive: 0xffaa33,
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0,
  });
  for (let i = -3; i <= 3; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bulbMat);
    bulb.position.set(i * 0.21, 1.72, 0.11);
    bulbGroup.add(bulb);
  }
  cinemaGroup.add(bulbGroup);

  tagInteractable(cinemaGroup, 'c1_cinema_board', 1.0, 1.1);
  root.add(cinemaGroup);
  interactablePositions.set('c1_cinema_board', cinemaGroup.position.clone());
  const cinemaRing = createBeaconRing(-2.5, 0.3, -0.85);
  root.add(cinemaRing);
  beaconRings.set('c1_cinema_board', cinemaRing);

  // 3. Pier Lantern Post (c1_lantern_post)
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(-0.35, 0.28, 1.65);

  const postPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.09, 2.0, 10),
    new THREE.MeshStandardMaterial({
      color: 0x1e2b33,
      roughness: 0.45,
      metalness: 0.75,
    })
  );
  postPole.position.y = 1.0;
  lanternGroup.add(postPole);

  const keyBoxMat = new THREE.MeshStandardMaterial({
    color: 0x6b5642,
    roughness: 0.5,
    metalness: 0.65,
  });
  const keyBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.26), keyBoxMat);
  keyBox.position.set(0, 0.45, 0.08);
  lanternGroup.add(keyBox);

  const lampGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffe094,
    emissive: 0xe69f38,
    emissiveIntensity: 0.45,
  });
  const lampHead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.13, 0.36, 6),
    lampGlassMat
  );
  lampHead.position.y = 2.12;
  lanternGroup.add(lampHead);

  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 6), brassMat);
  lampCap.position.y = 2.38;
  lanternGroup.add(lampCap);

  tagInteractable(lanternGroup, 'c1_lantern_post', 0.9, 1.1);
  root.add(lanternGroup);
  interactablePositions.set('c1_lantern_post', lanternGroup.position.clone());
  const lanternRing = createBeaconRing(-0.35, 0.3, 1.65);
  root.add(lanternRing);
  beaconRings.set('c1_lantern_post', lanternRing);

  // 4. Kadıköy Clock Tower (c1_clock_tower)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-0.1, 0.28, -1.05);

  const towerBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.9, 1.15),
    stoneMat
  );
  towerBase.position.y = 0.45;
  towerGroup.add(towerBase);

  const towerShaft = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 2.2, 0.88),
    stoneMat
  );
  towerShaft.position.y = 1.9;
  towerGroup.add(towerShaft);

  const towerDome = new THREE.Mesh(
    new THREE.ConeGeometry(0.68, 0.85, 8),
    copperRoofMat
  );
  towerDome.position.y = 3.42;
  towerGroup.add(towerDome);

  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.05, 0.45, 6),
    brassMat
  );
  spire.position.y = 3.98;
  towerGroup.add(spire);

  const dialMat = new THREE.MeshStandardMaterial({
    color: 0xf7f0dc,
    emissive: 0x76b8cf,
    emissiveIntensity: 0.4,
  });
  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.06, 24),
    dialMat
  );
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 2.48, 0.45);
  towerGroup.add(dial);

  // Clock hands pivot
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(0, 2.48, 0.49);
  const hourHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.2, 0.02),
    darkWoodMat
  );
  hourHand.position.y = 0.08;
  hourHandPivot.add(hourHand);
  towerGroup.add(hourHandPivot);

  const minHandPivot = new THREE.Group();
  minHandPivot.position.set(0, 2.48, 0.5);
  const minHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.28, 0.02),
    darkWoodMat
  );
  minHand.position.y = 0.12;
  minHandPivot.add(minHand);
  towerGroup.add(minHandPivot);

  tagInteractable(towerGroup, 'c1_clock_tower', 1.2, 1.8);
  root.add(towerGroup);
  interactablePositions.set('c1_clock_tower', towerGroup.position.clone());
  const towerRing = createBeaconRing(-0.1, 0.3, -1.05);
  root.add(towerRing);
  beaconRings.set('c1_clock_tower', towerRing);

  // 5. Grandfather Shadow & Glowing Brass Lantern (c1_grandfather_shadow)
  const grandGroup = new THREE.Group();
  grandGroup.position.set(2.35, 0.28, 1.55);

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x16242d,
    roughness: 0.8,
  });
  const bodyMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.26, 1.05, 10),
    coatMat
  );
  bodyMesh.position.y = 0.54;
  grandGroup.add(bodyMesh);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), coatMat);
  headMesh.position.y = 1.22;
  grandGroup.add(headMesh);

  const capMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.17, 0.09, 10),
    brassMat
  );
  capMesh.position.y = 1.36;
  grandGroup.add(capMesh);

  const handLantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: 0xffa834,
      emissiveIntensity: 1.8,
    })
  );
  handLantern.position.set(0.32, 0.92, 0.14);
  grandGroup.add(handLantern);

  const grandLight = new THREE.PointLight(0xffb547, 2.2, 5.5);
  grandLight.position.set(0.32, 0.96, 0.2);
  grandGroup.add(grandLight);

  tagInteractable(grandGroup, 'c1_grandfather_shadow', 0.9, 0.8);
  root.add(grandGroup);
  interactablePositions.set('c1_grandfather_shadow', grandGroup.position.clone());
  const grandRing = createBeaconRing(2.35, 0.3, 1.55);
  root.add(grandRing);
  beaconRings.set('c1_grandfather_shadow', grandRing);

  // 6. M/V Kalender Steam Ferry & Gangway (c1_ferry_gangway)
  const ferryGroup = new THREE.Group();
  ferryGroup.position.set(3.45, 0.02, -0.35);

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x1b3340,
    roughness: 0.45,
    metalness: 0.3,
  });
  const whiteCabinMat = new THREE.MeshStandardMaterial({
    color: 0xeae4d3,
    roughness: 0.65,
  });
  const yellowFunnelMat = new THREE.MeshStandardMaterial({
    color: 0xe3a83c,
    roughness: 0.4,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 4.1), hullMat);
  hull.position.y = 0.24;
  ferryGroup.add(hull);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.72, 3.05),
    whiteCabinMat
  );
  cabin.position.y = 0.85;
  ferryGroup.add(cabin);

  const upperDeck = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.46, 1.7),
    whiteCabinMat
  );
  upperDeck.position.set(0, 1.42, -0.2);
  ferryGroup.add(upperDeck);

  // Warm cabin windows
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffd785,
    emissive: 0xe89c3b,
    emissiveIntensity: 0.85,
  });
  for (let wz = -1.1; wz <= 1.1; wz += 0.55) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, 0.3), winMat);
    win.position.set(0, 0.88, wz);
    ferryGroup.add(win);
  }

  // Iconic Şehir Hatları yellow funnel with black top band
  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.95, 12),
    yellowFunnelMat
  );
  funnel.position.set(0, 2.02, 0.15);
  ferryGroup.add(funnel);

  const funnelBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.19, 0.22, 12),
    darkWoodMat
  );
  funnelBand.position.set(0, 2.42, 0.15);
  ferryGroup.add(funnelBand);

  // Gangway plank linking pier to ferry
  const gangway = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.75), woodMat);
  gangway.position.set(-1.1, 0.35, 0.5);
  ferryGroup.add(gangway);

  // Frost barrier crystals on gangway (melts when clock tower is wound!)
  const iceBarrier = new THREE.Group();
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x9de6fa,
    emissive: 0x4ca9c7,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.78,
    roughness: 0.15,
  });
  for (let i = -1; i <= 1; i++) {
    const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 5), iceMat);
    crystal.position.set(-1.15, 0.66, 0.5 + i * 0.22);
    crystal.rotation.z = i * 0.22;
    iceBarrier.add(crystal);
  }
  ferryGroup.add(iceBarrier);

  tagInteractable(ferryGroup, 'c1_ferry_gangway', 1.4, 0.9);
  root.add(ferryGroup);
  interactablePositions.set(
    'c1_ferry_gangway',
    new THREE.Vector3(2.35, 0.4, 0.15)
  );
  const ferryRing = createBeaconRing(2.25, 0.3, 0.15);
  root.add(ferryRing);
  beaconRings.set('c1_ferry_gangway', ferryRing);

  // Living Era-Morphing Details: Seagulls (frozen in 00:00, soaring in 1987!)
  const gullGroups: { group: THREE.Group; base: THREE.Vector3; phase: number }[] =
    [];
  const gullMat = new THREE.MeshStandardMaterial({
    color: 0xf4f1e8,
    roughness: 0.6,
  });
  const gullCoords = [
    new THREE.Vector3(-1.4, 2.9, 1.8),
    new THREE.Vector3(1.2, 3.3, -1.6),
    new THREE.Vector3(2.9, 3.1, 1.4),
  ];
  gullCoords.forEach((pos, idx) => {
    const g = new THREE.Group();
    g.position.copy(pos);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.12), gullMat);
    wingL.position.x = -0.15;
    wingL.rotation.z = 0.25;
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.12), gullMat);
    wingR.position.x = 0.15;
    wingR.rotation.z = -0.25;
    g.add(wingL, wingR);
    g.rotation.y = idx * 1.4;
    root.add(g);
    gullGroups.push({ group: g, base: pos.clone(), phase: idx * 2.1 });
  });

  // 1987 Passengers silhouettes (appear as eraBlend -> 1)
  const passengerGroup = new THREE.Group();
  const passMat = new THREE.MeshStandardMaterial({
    color: 0xdca55c,
    emissive: 0x73461a,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0,
  });
  const passCoords = [
    [-1.4, 0.28, 0.55],
    [-0.95, 0.28, 0.72],
    [1.15, 0.28, -0.4],
    [1.55, 0.28, -0.1],
  ];
  passCoords.forEach(([px, py, pz]) => {
    const p = new THREE.Group();
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 0.72, 8),
      passMat
    );
    torso.position.y = 0.36;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), passMat);
    head.position.y = 0.85;
    p.add(torso, head);
    p.position.set(px, py, pz);
    passengerGroup.add(p);
  });
  root.add(passengerGroup);

  return {
    chapter: 'kadikoy_pier',
    root,
    interactablePositions,
    beaconRings,
    update: (time, _dt, state) => {
      const b = state.eraBlend;
      waterMat.color.copy(C_PRESENT_WATER).lerp(C_PAST_WATER, b);

      // Motes shift from icy blue mist to warm golden dust
      const moteMat = motes.material as THREE.PointsMaterial;
      moteMat.color.setHex(0x99d9e8).lerp(new THREE.Color(0xffcf77), b);
      motes.rotation.y = time * (0.015 + b * 0.04);

      // Ripples frozen at 00:00, gentle motion in 1987
      rippleRings.forEach((r, idx) => {
        const s = 1 + Math.sin(time * (0.4 + b * 1.4) + idx) * (0.015 + b * 0.04);
        r.scale.set(s, s, 1);
      });

      // Ticket visibility on counter
      counterTicket.visible = !hasFlag(state, 'ticket_obtained');

      // Cinema morph: neon (00:00) vs warm bulbs (1987)
      neonMat.opacity = Math.max(0, 1 - b * 1.3);
      bulbMat.opacity = Math.min(1, b * 1.3);
      posterMat.color.setHex(0x193545).lerp(new THREE.Color(0x8c5027), b);
      posterMat.emissive.setHex(0x266f8c).lerp(new THREE.Color(0xd98332), b);

      // Lantern post glow
      lampGlassMat.emissiveIntensity = THREE.MathUtils.lerp(0.3, 1.6, b);

      // Clock tower hands & glow
      const wound = hasFlag(state, 'clock_tower_wound');
      dialMat.emissive
        .setHex(wound ? 0xeab45a : 0x76b8cf)
        .lerp(new THREE.Color(0xf0bd62), b);
      dialMat.emissiveIntensity = wound ? 0.95 : THREE.MathUtils.lerp(0.4, 0.85, b);

      if (b >= 0.5) {
        // 1987: 23:45 ticking
        hourHandPivot.rotation.z = 0.25;
        minHandPivot.rotation.z = Math.PI / 2 - Math.sin(time * 2) * 0.02;
      } else if (wound) {
        // 00:00 wound: gentle pendulum tick
        hourHandPivot.rotation.z = 0;
        minHandPivot.rotation.z = Math.sin(time * 3.5) * 0.08;
      } else {
        // Frozen at 00:00
        hourHandPivot.rotation.z = 0;
        minHandPivot.rotation.z = 0;
      }

      // Ice barrier vanishes when clock is wound or in 1987
      iceBarrier.visible = !wound && b < 0.5;

      // Ferry gentle bob (frozen at 00:00 unless clock wound; alive in 1987)
      const motion = wound ? 0.7 : b;
      ferryGroup.position.y = 0.02 + Math.sin(time * 1.4) * 0.05 * motion;

      // Grandfather lantern pulse
      grandLight.intensity = 1.9 + Math.sin(time * 3.2) * 0.45;
      handLantern.position.y = 0.92 + Math.sin(time * 2.4) * 0.04;

      // Seagulls: frozen in 00:00, orbiting & flapping in 1987
      gullGroups.forEach(({ group, base, phase }) => {
        const orbit = b * 0.85;
        group.position.x = base.x + Math.cos(time * 0.9 + phase) * orbit;
        group.position.z = base.z + Math.sin(time * 0.9 + phase) * orbit;
        group.position.y = base.y + Math.sin(time * 2.2 + phase) * 0.16 * b;
        const flap = Math.sin(time * 7 + phase) * 0.35 * b;
        if (group.children[0]) group.children[0].rotation.z = 0.25 + flap;
        if (group.children[1]) group.children[1].rotation.z = -0.25 - flap;
      });

      // 1987 Passengers fade in
      passMat.opacity = Math.max(0, (b - 0.25) / 0.75) * 0.82;
      passengerGroup.visible = b > 0.22;

      // Update beacon rings
      beaconRings.forEach((ring, id) => updateBeaconRing(ring, id, state, time));
    },
    dispose: () => disposeGroup(root),
  };
}

// ============================================================================
// CHAPTER 2: M/V KALENDER (MAKİNE DAİRESİ & KÖPRÜÜSTÜ)
// ============================================================================

function buildMVKalender(): BuiltDiorama {
  const root = new THREE.Group();
  const interactablePositions = new Map<InteractableID, THREE.Vector3>();
  const beaconRings = new Map<InteractableID, THREE.Mesh>();

  const { waterMat, rippleRings, motes } = createPlinthAndWater(root);

  const deckWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e26,
    roughness: 0.78,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x26353d,
    roughness: 0.48,
    metalness: 0.75,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb86a3a,
    roughness: 0.35,
    metalness: 0.82,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xdca951,
    roughness: 0.28,
    metalness: 0.88,
  });

  // Lower Engine Room Floor & Upper Wheelhouse Bridge Platform
  const lowerDeck = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.3, 4.6),
    ironMat
  );
  lowerDeck.position.set(0, 0.15, 0.3);
  root.add(lowerDeck);

  const upperBridge = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.24, 2.3),
    deckWoodMat
  );
  upperBridge.position.set(0, 1.65, -1.05);
  root.add(upperBridge);

  // Brass support stanchions
  for (const sx of [-2.6, 0, 2.6]) {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 1.4, 8),
      brassMat
    );
    col.position.set(sx, 0.95, -0.05);
    root.add(col);
  }

  // 1. Captain Logbook Table (c2_captain_logbook) — Upper left bridge
  const logbookGroup = new THREE.Group();
  logbookGroup.position.set(-1.95, 1.77, -1.05);

  const table = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.62, 0.75),
    deckWoodMat
  );
  table.position.y = 0.31;
  logbookGroup.add(table);

  const book = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.06, 0.38),
    new THREE.MeshStandardMaterial({
      color: 0xf4ead2,
      emissive: 0x735b32,
      emissiveIntensity: 0.25,
    })
  );
  book.position.set(0, 0.65, 0);
  logbookGroup.add(book);

  const deskLamp = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.2, 8),
    brassMat
  );
  deskLamp.position.set(-0.35, 0.9, -0.15);
  logbookGroup.add(deskLamp);

  tagInteractable(logbookGroup, 'c2_captain_logbook', 0.95, 0.65);
  root.add(logbookGroup);
  interactablePositions.set('c2_captain_logbook', logbookGroup.position.clone());
  const logRing = createBeaconRing(-1.95, 1.79, -1.05);
  root.add(logRing);
  beaconRings.set('c2_captain_logbook', logRing);

  // 2. Machinist Tool Locker (c2_tool_locker) — Lower left engine room
  const lockerGroup = new THREE.Group();
  lockerGroup.position.set(-2.25, 0.3, 1.45);

  const lockerBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.38, 0.68),
    new THREE.MeshStandardMaterial({
      color: 0x334752,
      roughness: 0.55,
      metalness: 0.65,
    })
  );
  lockerBody.position.y = 0.69;
  lockerGroup.add(lockerBody);

  const padlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.2, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x7c462b, roughness: 0.85 })
  );
  padlock.position.set(0.28, 0.72, 0.37);
  lockerGroup.add(padlock);

  const spareWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.04, 8, 16),
    brassMat
  );
  spareWheel.position.set(0, 0.78, 0.38);
  lockerGroup.add(spareWheel);

  tagInteractable(lockerGroup, 'c2_tool_locker', 0.95, 0.75);
  root.add(lockerGroup);
  interactablePositions.set('c2_tool_locker', lockerGroup.position.clone());
  const lockerRing = createBeaconRing(-2.25, 0.32, 1.45);
  root.add(lockerRing);
  beaconRings.set('c2_tool_locker', lockerRing);

  // 3. Steam Boiler & Valve (c2_boiler_valve) — Lower center-right engine room
  const boilerGroup = new THREE.Group();
  boilerGroup.position.set(1.1, 0.3, 1.25);

  const boilerDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 2.35, 18),
    ironMat
  );
  boilerDrum.rotation.z = Math.PI / 2;
  boilerDrum.position.y = 0.92;
  boilerGroup.add(boilerDrum);

  // Copper bands
  for (const bx of [-0.75, 0, 0.75]) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.05, 8, 22),
      copperMat
    );
    band.rotation.y = Math.PI / 2;
    band.position.set(bx, 0.92, 0);
    boilerGroup.add(band);
  }

  // Rising copper steam pipe to upper bridge
  const steamPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 1.9, 10),
    copperMat
  );
  steamPipe.position.set(-0.4, 1.85, -0.55);
  boilerGroup.add(steamPipe);

  // Valve wheel (mounted once opened)
  const mountedValve = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.05, 8, 16),
    brassMat
  );
  mountedValve.position.set(0, 0.95, 0.92);
  boilerGroup.add(mountedValve);

  const boilerGlow = new THREE.PointLight(0xff9e3d, 0.2, 4.5);
  boilerGlow.position.set(0, 1.1, 1.2);
  boilerGroup.add(boilerGlow);

  // Steam puff spheres
  const steamPuffs: THREE.Mesh[] = [];
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xffdf9e,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), steamMat);
    puff.position.set(-0.4, 1.4 + i * 0.35, -0.55);
    boilerGroup.add(puff);
    steamPuffs.push(puff);
  }

  tagInteractable(boilerGroup, 'c2_boiler_valve', 1.35, 0.95);
  root.add(boilerGroup);
  interactablePositions.set('c2_boiler_valve', boilerGroup.position.clone());
  const boilerRing = createBeaconRing(1.1, 0.32, 1.25);
  root.add(boilerRing);
  beaconRings.set('c2_boiler_valve', boilerRing);

  // 4. Brass Compass Binnacle (c2_compass_binnacle) — Upper center bridge
  const compassGroup = new THREE.Group();
  compassGroup.position.set(0, 1.77, -1.0);

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.82, 12),
    brassMat
  );
  pedestal.position.y = 0.41;
  compassGroup.add(pedestal);

  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 14, 10),
    brassMat
  );
  bowl.position.y = 0.92;
  compassGroup.add(bowl);

  const needle = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.03, 0.36),
    new THREE.MeshStandardMaterial({
      color: 0xffd773,
      emissive: 0xffb336,
      emissiveIntensity: 1.2,
    })
  );
  needle.position.y = 1.16;
  compassGroup.add(needle);

  const compassIce = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.38, 0),
    new THREE.MeshStandardMaterial({
      color: 0x99e7ff,
      emissive: 0x4ba5c9,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.72,
      roughness: 0.1,
    })
  );
  compassIce.position.y = 0.98;
  compassGroup.add(compassIce);

  tagInteractable(compassGroup, 'c2_compass_binnacle', 0.95, 0.85);
  root.add(compassGroup);
  interactablePositions.set('c2_compass_binnacle', compassGroup.position.clone());
  const compassRing = createBeaconRing(0, 1.79, -1.0);
  root.add(compassRing);
  beaconRings.set('c2_compass_binnacle', compassRing);

  // 5. Bridge Engine Telegraph (c2_bridge_telegraph) — Upper right bridge
  const telGroup = new THREE.Group();
  telGroup.position.set(1.85, 1.77, -1.0);

  const telPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.16, 0.88, 10),
    brassMat
  );
  telPost.position.y = 0.44;
  telGroup.add(telPost);

  const telHead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.18, 18),
    brassMat
  );
  telHead.rotation.x = Math.PI / 2;
  telHead.position.y = 1.02;
  telGroup.add(telHead);

  const telFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.2, 18),
    new THREE.MeshStandardMaterial({
      color: 0xf7efe0,
      emissive: 0xd9a850,
      emissiveIntensity: 0.55,
    })
  );
  telFace.rotation.x = Math.PI / 2;
  telFace.position.y = 1.02;
  telGroup.add(telFace);

  const telLever = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.42, 0.06),
    copperMat
  );
  telLever.position.set(0.18, 1.18, 0);
  telLever.rotation.z = -0.35;
  telGroup.add(telLever);

  tagInteractable(telGroup, 'c2_bridge_telegraph', 0.95, 0.85);
  root.add(telGroup);
  interactablePositions.set('c2_bridge_telegraph', telGroup.position.clone());
  const telRing = createBeaconRing(1.85, 1.79, -1.0);
  root.add(telRing);
  beaconRings.set('c2_bridge_telegraph', telRing);

  // 6. Haydarpaşa Porthole View (c2_porthole_view) — Back wall upper
  const portGroup = new THREE.Group();
  portGroup.position.set(0, 2.5, -2.18);

  const portRingMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.09, 10, 24),
    brassMat
  );
  portGroup.add(portRingMesh);

  const portGlassMat = new THREE.MeshStandardMaterial({
    color: 0x16394a,
    emissive: 0x265b75,
    emissiveIntensity: 0.65,
  });
  const portGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.49, 24),
    portGlassMat
  );
  portGroup.add(portGlass);

  tagInteractable(portGroup, 'c2_porthole_view', 0.95, 0);
  root.add(portGroup);
  interactablePositions.set('c2_porthole_view', portGroup.position.clone());
  const portRing = createBeaconRing(0, 1.79, -1.9);
  root.add(portRing);
  beaconRings.set('c2_porthole_view', portRing);

  return {
    chapter: 'mv_kalender',
    root,
    interactablePositions,
    beaconRings,
    update: (time, _dt, state) => {
      const b = state.eraBlend;
      const boilerOpened = hasFlag(state, 'boiler_valve_opened_past');
      const valveTaken = hasFlag(state, 'valve_wheel_taken');
      const needleTaken = hasFlag(state, 'compass_needle_taken');

      waterMat.color.copy(C_PRESENT_WATER).lerp(C_PAST_WATER, b);
      motes.rotation.y = time * 0.025;
      rippleRings.forEach((r, idx) => {
        const s = 1 + Math.sin(time * 0.9 + idx) * 0.025;
        r.scale.set(s, s, 1);
      });

      // Locker padlock in 00:00 vs spare wheel visible in 1987
      padlock.visible = b < 0.5;
      spareWheel.visible = b >= 0.5 && !valveTaken;

      // Boiler valve & steam
      mountedValve.visible = boilerOpened;
      if (boilerOpened) {
        mountedValve.rotation.z = time * 1.1;
      }
      boilerGlow.intensity = boilerOpened ? 2.4 : THREE.MathUtils.lerp(0.15, 1.4, b);

      steamMat.opacity = boilerOpened ? 0.42 : 0;
      steamPuffs.forEach((puff, i) => {
        puff.visible = boilerOpened;
        if (boilerOpened) {
          const cycle = (time * 0.8 + i * 0.17) % 1;
          puff.position.y = 1.2 + cycle * 1.9;
          const sc = 0.6 + cycle * 1.1;
          puff.scale.set(sc, sc, sc);
        }
      });

      // Compass ice melts once boiler is opened
      compassIce.visible = !boilerOpened && b < 0.5;
      needle.visible = !needleTaken;
      needle.rotation.y = boilerOpened ? time * 1.6 : 0.2;

      // Porthole view warms up in 1987
      portGlassMat.color.setHex(0x16394a).lerp(new THREE.Color(0x9c6632), b);
      portGlassMat.emissive.setHex(0x265b75).lerp(new THREE.Color(0xde923e), b);

      beaconRings.forEach((ring, id) => updateBeaconRing(ring, id, state, time));
    },
    dispose: () => disposeGroup(root),
  };
}

// ============================================================================
// CHAPTER 3: FENER ADASI & KIZ KULESİ
// ============================================================================

function buildKizKulesiIsland(): BuiltDiorama {
  const root = new THREE.Group();
  const interactablePositions = new Map<InteractableID, THREE.Vector3>();
  const beaconRings = new Map<InteractableID, THREE.Mesh>();

  const { waterMat, rippleRings, motes } = createPlinthAndWater(root);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xc2b7a1,
    roughness: 0.82,
  });
  const darkRockMat = new THREE.MeshStandardMaterial({
    color: 0x3b444a,
    roughness: 0.9,
  });
  const roofRedMat = new THREE.MeshStandardMaterial({
    color: 0x8f4632,
    roughness: 0.72,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0x3f6d66,
    roughness: 0.45,
    metalness: 0.4,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe0b254,
    roughness: 0.24,
    metalness: 0.9,
  });

  // Rocky islet & stone quay
  const islandRock = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.35, 0.46, 12),
    darkRockMat
  );
  islandRock.position.y = 0.08;
  root.add(islandRock);

  const quayDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.5, 0.16, 12),
    stoneMat
  );
  quayDeck.position.y = 0.36;
  root.add(quayDeck);

  // 1. Kız Kulesi Lighthouse Tower & Lens (c3_lighthouse_lens)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-1.35, 0.44, -1.15);

  const baseHall = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.9, 1.7),
    stoneMat
  );
  baseHall.position.y = 0.45;
  towerGroup.add(baseHall);

  const hallRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 0.55, 4),
    roofRedMat
  );
  hallRoof.rotation.y = Math.PI / 4;
  hallRoof.position.y = 1.15;
  towerGroup.add(hallRoof);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.62, 2.2, 8),
    stoneMat
  );
  shaft.position.y = 2.05;
  towerGroup.add(shaft);

  const balcony = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.62, 0.16, 12),
    brassMat
  );
  balcony.position.y = 3.16;
  towerGroup.add(balcony);

  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: 0xffa836,
    emissiveIntensity: 0.5,
  });
  const lanternRoom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.58, 12),
    lanternGlassMat
  );
  lanternRoom.position.y = 3.52;
  towerGroup.add(lanternRoom);

  const cupola = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 0.75, 10),
    copperMat
  );
  cupola.position.y = 4.18;
  towerGroup.add(cupola);

  const pinnacle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.04, 0.55, 6),
    brassMat
  );
  pinnacle.position.y = 4.78;
  towerGroup.add(pinnacle);

  // Volumetric golden lighthouse beam pointing straight to the Chronometer Altar!
  const beamGeo = new THREE.ConeGeometry(1.05, 4.4, 20, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffd275,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const lightBeam = new THREE.Mesh(beamGeo, beamMat);
  // Orient from lighthouse lantern room (-1.35, 3.96, -1.15) toward chronometer (1.25, 1.3, 0.35)
  lightBeam.position.set(1.25, 2.25, 0.72);
  lightBeam.rotation.set(0.42, 0, 0.78);
  towerGroup.add(lightBeam);

  const lighthousePoint = new THREE.PointLight(0xffbc49, 0.8, 9);
  lighthousePoint.position.set(0, 3.6, 0);
  towerGroup.add(lighthousePoint);

  tagInteractable(towerGroup, 'c3_lighthouse_lens', 1.35, 2.4);
  root.add(towerGroup);
  interactablePositions.set(
    'c3_lighthouse_lens',
    new THREE.Vector3(-1.35, 2.4, -1.15)
  );
  const towerRing = createBeaconRing(-1.35, 0.46, -1.15);
  root.add(towerRing);
  beaconRings.set('c3_lighthouse_lens', towerRing);

  // 2. Grandfather Captain Rıfat & Lantern (c3_grandfather_lantern)
  const grandGroup = new THREE.Group();
  grandGroup.position.set(-1.55, 0.44, 1.75);

  const grandCoat = new THREE.MeshStandardMaterial({
    color: 0x1a2c38,
    roughness: 0.78,
  });
  const gTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.25, 1.02, 10),
    grandCoat
  );
  gTorso.position.y = 0.52;
  grandGroup.add(gTorso);

  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), grandCoat);
  gHead.position.y = 1.18;
  grandGroup.add(gHead);

  const gCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.17, 0.09, 10),
    brassMat
  );
  gCap.position.y = 1.32;
  grandGroup.add(gCap);

  const gLantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: 0xffa834,
      emissiveIntensity: 1.9,
    })
  );
  gLantern.position.set(0.32, 0.9, 0.14);
  grandGroup.add(gLantern);

  const gLight = new THREE.PointLight(0xffb84d, 2.1, 5.2);
  gLight.position.set(0.32, 0.95, 0.2);
  grandGroup.add(gLight);

  tagInteractable(grandGroup, 'c3_grandfather_lantern', 0.95, 0.8);
  root.add(grandGroup);
  interactablePositions.set('c3_grandfather_lantern', grandGroup.position.clone());
  const grandRing = createBeaconRing(-1.55, 0.46, 1.75);
  root.add(grandRing);
  beaconRings.set('c3_grandfather_lantern', grandRing);

  // 3. Paper Boat on Stone Steps (c3_paper_boat)
  const boatGroup = new THREE.Group();
  boatGroup.position.set(0.35, 0.1, 3.25);

  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xf7f1e3,
    roughness: 0.7,
    transparent: true,
    opacity: 0,
  });
  const boatHull = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.24, 4), paperMat);
  boatHull.rotation.x = Math.PI;
  boatHull.rotation.y = 0.5;
  boatHull.position.y = 0.12;
  boatGroup.add(boatHull);

  const boatSail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 3), paperMat);
  boatSail.position.y = 0.28;
  boatGroup.add(boatSail);

  const pendulumInside = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd573,
      emissive: 0xf5ab35,
      emissiveIntensity: 1.3,
    })
  );
  pendulumInside.position.y = 0.2;
  boatGroup.add(pendulumInside);

  tagInteractable(boatGroup, 'c3_paper_boat', 0.95, 0.3);
  root.add(boatGroup);
  interactablePositions.set('c3_paper_boat', boatGroup.position.clone());
  const boatRing = createBeaconRing(0.35, 0.16, 3.25);
  root.add(boatRing);
  beaconRings.set('c3_paper_boat', boatRing);

  // 4. Istanbul City Chronometer Altar (c3_chronometer_altar)
  const chronoGroup = new THREE.Group();
  chronoGroup.position.set(1.35, 0.44, 0.35);

  const altarBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.32, 12),
    stoneMat
  );
  altarBase.position.y = 0.16;
  chronoGroup.add(altarBase);

  const ringsGroup = new THREE.Group();
  ringsGroup.position.y = 1.25;

  const chronoMat = new THREE.MeshStandardMaterial({
    color: 0xe3b55a,
    emissive: 0x6b4b15,
    emissiveIntensity: 0.4,
    roughness: 0.22,
    metalness: 0.9,
  });

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.06, 10, 32),
    chronoMat
  );
  const middleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.05, 10, 28),
    chronoMat
  );
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.045, 10, 24),
    chronoMat
  );
  const coreHeart = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe9a6,
      emissive: 0xffb336,
      emissiveIntensity: 1.5,
    })
  );

  ringsGroup.add(outerRing, middleRing, innerRing, coreHeart);
  chronoGroup.add(ringsGroup);

  const chronoLight = new THREE.PointLight(0xffc966, 0.6, 6);
  chronoLight.position.set(0, 1.3, 0);
  chronoGroup.add(chronoLight);

  tagInteractable(chronoGroup, 'c3_chronometer_altar', 1.25, 1.2);
  root.add(chronoGroup);
  interactablePositions.set('c3_chronometer_altar', chronoGroup.position.clone());
  const chronoRing = createBeaconRing(1.35, 0.46, 0.35);
  root.add(chronoRing);
  beaconRings.set('c3_chronometer_altar', chronoRing);

  // 5. Old Iron Mooring Bollard (c3_mooring_bollard)
  const bollardGroup = new THREE.Group();
  bollardGroup.position.set(2.45, 0.44, 1.85);

  const bollardPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.22, 0.56, 10),
    new THREE.MeshStandardMaterial({
      color: 0x252e33,
      roughness: 0.65,
      metalness: 0.7,
    })
  );
  bollardPost.position.y = 0.28;
  bollardGroup.add(bollardPost);

  const ropeCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.06, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xb69562, roughness: 0.95 })
  );
  ropeCoil.rotation.x = Math.PI / 2;
  ropeCoil.position.y = 0.14;
  bollardGroup.add(ropeCoil);

  tagInteractable(bollardGroup, 'c3_mooring_bollard', 0.85, 0.35);
  root.add(bollardGroup);
  interactablePositions.set('c3_mooring_bollard', bollardGroup.position.clone());
  const bollardRing = createBeaconRing(2.45, 0.46, 1.85);
  root.add(bollardRing);
  beaconRings.set('c3_mooring_bollard', bollardRing);

  return {
    chapter: 'kiz_kulesi_island',
    root,
    interactablePositions,
    beaconRings,
    update: (time, _dt, state) => {
      const b = state.eraBlend;
      const isDawn = state.activeEnding === 'awaken_to_dawn';
      const prismPlaced = hasFlag(state, 'lighthouse_prism_placed');
      const chronometerUnlocked = hasFlag(state, 'chronometer_unlocked');
      const boatFound = hasFlag(state, 'paper_boat_found');

      if (isDawn) {
        waterMat.color.copy(C_DAWN_WATER);
      } else {
        waterMat.color.copy(C_PRESENT_WATER).lerp(C_PAST_WATER, b);
      }

      motes.rotation.y = time * 0.03;
      rippleRings.forEach((r, idx) => {
        const s = 1 + Math.sin(time * (0.6 + b * 0.9) + idx) * 0.035;
        r.scale.set(s, s, 1);
      });

      // Lighthouse glow & volumetric beam
      lanternGlassMat.emissiveIntensity = prismPlaced
        ? 2.1
        : THREE.MathUtils.lerp(0.25, 1.4, b);
      lighthousePoint.intensity = prismPlaced ? 2.6 : THREE.MathUtils.lerp(0.3, 1.4, b);
      beamMat.opacity = prismPlaced ? 0.22 + Math.sin(time * 2.5) * 0.05 : 0;
      lightBeam.visible = prismPlaced;

      // Paper boat appears in 1987 & gently bobs
      const boatVis = Math.max(0, (b - 0.2) / 0.8);
      paperMat.opacity = boatVis;
      boatGroup.position.y = 0.1 + Math.sin(time * 2.1) * 0.04;
      boatGroup.rotation.y = Math.sin(time * 0.8) * 0.18;
      pendulumInside.visible = b >= 0.5 && !boatFound;

      // Grandfather lantern pulse
      gLight.intensity = 1.9 + Math.sin(time * 3.1) * 0.35;

      // Chronometer rises in 00:00 and rotates dramatically when unlocked
      const chronoPresence = 1 - b * 0.82;
      ringsGroup.scale.setScalar(Math.max(0.15, chronoPresence));
      ringsGroup.visible = b < 0.85;

      const spinSpeed = chronometerUnlocked ? 1.15 : prismPlaced ? 0.38 : 0.06;
      outerRing.rotation.x = time * spinSpeed * 0.7;
      outerRing.rotation.y = time * spinSpeed * 0.5;
      middleRing.rotation.y = -time * spinSpeed * 0.9;
      middleRing.rotation.z = time * spinSpeed * 0.4;
      innerRing.rotation.x = -time * spinSpeed * 1.1;
      coreHeart.visible = chronometerUnlocked;
      coreHeart.rotation.y = time * 1.8;

      chronoMat.emissiveIntensity = chronometerUnlocked
        ? 1.1
        : prismPlaced
          ? 0.65
          : 0.18;
      chronoLight.intensity = chronometerUnlocked
        ? 2.4
        : prismPlaced
          ? 1.2
          : 0.25;

      beaconRings.forEach((ring, id) => updateBeaconRing(ring, id, state, time));
    },
    dispose: () => disposeGroup(root),
  };
}

export function buildDioramaForChapter(chapter: ChapterID): BuiltDiorama {
  switch (chapter) {
    case 'kadikoy_pier':
      return buildKadikoyPier();
    case 'mv_kalender':
      return buildMVKalender();
    case 'kiz_kulesi_island':
      return buildKizKulesiIsland();
  }
}

export function isEraPast(state: GameState): boolean {
  return getActiveEra(state) === 'past';
}
