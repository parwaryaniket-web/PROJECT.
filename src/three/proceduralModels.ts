import * as THREE from 'three';

export function createHeartGeometry(scale = 1): THREE.ExtrudeGeometry {
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.28);
  heartShape.bezierCurveTo(0.02, 0.52, 0.36, 0.62, 0.5, 0.38);
  heartShape.bezierCurveTo(0.64, 0.14, 0.42, -0.18, 0, -0.48);
  heartShape.bezierCurveTo(-0.42, -0.18, -0.64, 0.14, -0.5, 0.38);
  heartShape.bezierCurveTo(-0.36, 0.62, -0.02, 0.52, 0, 0.28);

  const geometry = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.09,
    bevelThickness: 0.09,
    curveSegments: 20,
  });

  geometry.center();
  geometry.scale(scale, scale, scale);
  geometry.computeVertexNormals();
  return geometry;
}

export function createFlowerGroup(petalColorHex: number, centerColorHex = 0xfbbf24): THREE.Group {
  const flower = new THREE.Group();

  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(0.14, 0.14, 0.18, 0.38, 0, 0.52);
  petalShape.bezierCurveTo(-0.18, 0.38, -0.14, 0.14, 0, 0);

  const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    curveSegments: 12,
  });
  petalGeo.computeVertexNormals();

  const petalMat = new THREE.MeshPhysicalMaterial({
    color: petalColorHex,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xfff1f2),
  });

  const petalCount = 5;
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2;
    const petalPivot = new THREE.Group();
    petalPivot.rotation.z = angle;

    const petalMesh = new THREE.Mesh(petalGeo, petalMat);
    petalMesh.position.y = 0.07;
    petalMesh.rotation.x = -0.32;
    petalMesh.castShadow = true;
    petalPivot.add(petalMesh);
    flower.add(petalPivot);
  }

  const centerGeo = new THREE.SphereGeometry(0.11, 16, 12);
  centerGeo.scale(1, 1, 0.65);
  const centerMat = new THREE.MeshStandardMaterial({
    color: centerColorHex,
    roughness: 0.3,
    metalness: 0.15,
    emissive: new THREE.Color(centerColorHex),
    emissiveIntensity: 0.18,
  });
  const centerMesh = new THREE.Mesh(centerGeo, centerMat);
  centerMesh.position.z = 0.04;
  flower.add(centerMesh);

  return flower;
}

function createRoundedBoxGeometry(width: number, height: number, depth: number, radius: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = width / 2 - radius;
  const hd = depth / 2 - radius;

  shape.moveTo(-hw, -depth / 2);
  shape.lineTo(hw, -depth / 2);
  shape.quadraticCurveTo(width / 2, -depth / 2, width / 2, -hd);
  shape.lineTo(width / 2, hd);
  shape.quadraticCurveTo(width / 2, depth / 2, hw, depth / 2);
  shape.lineTo(-hw, depth / 2);
  shape.quadraticCurveTo(-width / 2, depth / 2, -width / 2, hd);
  shape.lineTo(-width / 2, -hd);
  shape.quadraticCurveTo(-width / 2, -depth / 2, -hw, -depth / 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height - radius * 2,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: radius,
    bevelThickness: radius,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export interface GiftBoxRig {
  root: THREE.Group;
  lidPivot: THREE.Group;
  innerGlow: THREE.PointLight;
  hitTarget: THREE.Mesh;
}

export function createGiftBoxGroup(): GiftBoxRig {
  const root = new THREE.Group();

  const boxMat = new THREE.MeshPhysicalMaterial({
    color: 0xffa66b,
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.2,
    clearcoatRoughness: 0.45,
  });

  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xd94848,
    roughness: 0.65,
    metalness: 0.05,
    emissive: new THREE.Color(0xff5e5e),
    emissiveIntensity: 0.35,
  });

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xf43f5e,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
    sheen: 0.8,
    sheenColor: new THREE.Color(0xffb4c0),
  });

  // 1. Box Base Body
  const baseGeo = createRoundedBoxGeometry(1.75, 1.25, 1.75, 0.14);
  const baseMesh = new THREE.Mesh(baseGeo, boxMat);
  baseMesh.position.y = 0.625;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  root.add(baseMesh);

  // 2. Interior warm cavity recess on top of base
  const cavityGeo = createRoundedBoxGeometry(1.42, 0.08, 1.42, 0.06);
  const cavityMesh = new THREE.Mesh(cavityGeo, innerMat);
  cavityMesh.position.y = 1.24;
  root.add(cavityMesh);

  // 3. Base Ribbon Wraps (two orthogonal satin bands)
  const ribbonBand1Geo = new THREE.BoxGeometry(0.32, 1.27, 1.78);
  const ribbonBand1 = new THREE.Mesh(ribbonBand1Geo, ribbonMat);
  ribbonBand1.position.y = 0.625;
  ribbonBand1.castShadow = true;
  root.add(ribbonBand1);

  const ribbonBand2Geo = new THREE.BoxGeometry(1.78, 1.27, 0.32);
  const ribbonBand2 = new THREE.Mesh(ribbonBand2Geo, ribbonMat);
  ribbonBand2.position.y = 0.625;
  ribbonBand2.castShadow = true;
  root.add(ribbonBand2);

  // 4. Inner warm light inside the open box
  const innerGlow = new THREE.PointLight(0xff7b6b, 2.2, 6, 1.6);
  innerGlow.position.set(0, 1.45, 0);
  root.add(innerGlow);

  // 5. Lid Pivot Group (hinged/floating lid + bow)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 1.32, 0);

  const lidGeo = createRoundedBoxGeometry(1.92, 0.34, 1.92, 0.1);
  const lidMesh = new THREE.Mesh(lidGeo, boxMat);
  lidMesh.position.y = 0.17;
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidPivot.add(lidMesh);

  const lidRibbon1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.37, 1.95), ribbonMat);
  lidRibbon1.position.y = 0.17;
  lidPivot.add(lidRibbon1);

  const lidRibbon2 = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.37, 0.34), ribbonMat);
  lidRibbon2.position.y = 0.17;
  lidPivot.add(lidRibbon2);

  // 6. Sculpted Bow Loops & Knot
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.38, 0);

  const knotMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), ribbonMat);
  knotMesh.scale.set(1.1, 0.85, 1.1);
  bowGroup.add(knotMesh);

  const loopCurvePoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.28, 0.32, 0.14),
    new THREE.Vector3(0.56, 0.24, 0),
    new THREE.Vector3(0.42, 0.02, -0.1),
    new THREE.Vector3(0, 0, 0),
  ];
  const loopCurve = new THREE.CatmullRomCurve3(loopCurvePoints, true);
  const loopGeo = new THREE.TubeGeometry(loopCurve, 28, 0.075, 12, true);
  loopGeo.scale(1, 0.9, 1.25);

  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    loop.castShadow = true;
    bowGroup.add(loop);
  }

  // Two flowing ribbon tails
  const tailCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.32, -0.04, 0.35),
    new THREE.Vector3(0.55, -0.14, 0.62),
  ]);
  const tail1 = new THREE.Mesh(new THREE.TubeGeometry(tailCurve1, 16, 0.055, 8, false), ribbonMat);
  bowGroup.add(tail1);

  const tailCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.34, -0.04, 0.34),
    new THREE.Vector3(-0.56, -0.15, 0.58),
  ]);
  const tail2 = new THREE.Mesh(new THREE.TubeGeometry(tailCurve2, 16, 0.055, 8, false), ribbonMat);
  bowGroup.add(tail2);

  lidPivot.add(bowGroup);
  root.add(lidPivot);

  // Invisible simplified proxy collider for fast raycasting
  const hitTarget = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.3, 2.2),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.y = 1.1;
  hitTarget.userData = { interactiveType: 'giftbox' };
  root.add(hitTarget);

  return { root, lidPivot, innerGlow, hitTarget };
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 232, 214, 0.85)');
    grad.addColorStop(0.7, 'rgba(255, 182, 193, 0.25)');
    grad.addColorStop(1, 'rgba(255, 182, 193, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
