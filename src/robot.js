import * as THREE from 'three';

export class RobotArm {
  constructor(scene) {
    this.scene = scene;
    this.joints = {
      baseYaw: 0,
      shoulderPitch: -30,
      elbowPitch: 60,
      wristPitch: -30,
      wristYaw: 0
    };

    this.dim = {
      baseHeight: 0.3,
      link1: 1.0,
      link2: 0.8,
      link3: 0.4,
      wristToGripper: 0.2
    };

    this._initMaterials();
    this._build();
    this.applyJointTransforms();
  }

  _initMaterials() {
    this.mats = {
      base: new THREE.MeshStandardMaterial({ color: 0x909090, metalness: 0.6, roughness: 0.4 }),
      joint: new THREE.MeshStandardMaterial({ color: 0xffb86b, metalness: 0.8, roughness: 0.3 }),
      link: new THREE.MeshStandardMaterial({ color: 0x8aa7ff, metalness: 0.4, roughness: 0.5 }),
      gripper: new THREE.MeshStandardMaterial({ color: 0x6be3a1, metalness: 0.4, roughness: 0.3 }),
      camera: new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.5, roughness: 0.7 })
    };
  }

  _build() {
    const d = this.dim;
    const m = this.mats;

    // Base
    this.baseGroup = new THREE.Group();
    this.scene.add(this.baseGroup);

    const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, d.baseHeight, 32), m.base);
    baseMesh.position.y = d.baseHeight / 2;
    this.baseGroup.add(baseMesh);

    // Base yaw
    this.joint1 = new THREE.Group();
    this.joint1.position.y = d.baseHeight;
    this.baseGroup.add(this.joint1);

    // Shoulder
    this.shoulder = new THREE.Group();
    this.joint1.add(this.shoulder);
    this.shoulder.add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 24), m.joint));

    const link1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, d.link1, 18), m.link);
    link1.position.y = d.link1 / 2;
    this.shoulder.add(link1);

    // Elbow
    this.elbow = new THREE.Group();
    this.elbow.position.y = d.link1;
    this.shoulder.add(this.elbow);
    this.elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 20), m.joint));

    const link2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, d.link2, 18), m.link);
    link2.position.y = d.link2 / 2;
    this.elbow.add(link2);

    // Wrist pitch
    this.wristPitch = new THREE.Group();
    this.wristPitch.position.y = d.link2;
    this.elbow.add(this.wristPitch);
    this.wristPitch.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), m.joint));

    const link3 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, d.link3, 12), m.link);
    link3.position.y = d.link3 / 2;
    this.wristPitch.add(link3);

    // Wrist yaw
    this.wristYaw = new THREE.Group();
    this.wristYaw.position.y = d.link3;
    this.wristPitch.add(this.wristYaw);

    // Flat gripper (tool mount plate)
    this.gripper = new THREE.Group();
    this.gripper.position.y = d.wristToGripper;
    this.wristYaw.add(this.gripper);

    const gripperPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.05, 0.3),
      m.gripper
    );
    gripperPlate.position.y = -0.175;
    this.gripper.add(gripperPlate);

    // === CAMERA MODULE (mounted at gripper center) ===
    this.cameraModule = new THREE.Group();
    this.cameraModule.position.set(0, 0.07, 0); // small offset above the gripper plate
    this.cameraModule.position.y = -0.12; // slight forward offset
    this.gripper.add(this.cameraModule);

    // Camera body
    const cameraBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.06, 0.08),
      m.camera
    );
    this.cameraModule.add(cameraBody);

    // Lens in front (facing -Y)
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.02, 16),
      new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9, roughness: 0.3 })
    );
    lens.rotation.y = Math.PI / 2;
    lens.position.y = 0.04; // move below camera body
    this.cameraModule.add(lens);

    // Robot camera (real camera)
    this.robotCamera = new THREE.PerspectiveCamera(60, 1, 0.01, 100);
    this.robotCamera.position.set(0, 0.055, 0); // just below the body, in front of lens
    this.robotCamera.rotation.x = Math.PI / 2;  // face downward along -Y
    this.robotCamera.rotation.z = Math.PI;      // correct orientation
    this.cameraModule.add(this.robotCamera);
  }

  applyJointTransforms() {
    const j = this.joints;
    this.joint1.rotation.y = THREE.MathUtils.degToRad(j.baseYaw);
    this.shoulder.rotation.x = THREE.MathUtils.degToRad(j.shoulderPitch);
    this.elbow.rotation.x = THREE.MathUtils.degToRad(j.elbowPitch);
    this.wristPitch.rotation.x = THREE.MathUtils.degToRad(j.wristPitch);
    this.wristYaw.rotation.y = THREE.MathUtils.degToRad(j.wristYaw);
  }

  setJointAngles(newAngles) {
    Object.assign(this.joints, newAngles);
    this.applyJointTransforms();
  }

  getEndEffectorPos() {
    const pos = new THREE.Vector3();
    this.gripper.getWorldPosition(pos);
    return pos;
  }

  getCameraWorldPos() {
    const pos = new THREE.Vector3();
    this.robotCamera.getWorldPosition(pos);
    return pos;
  }
}
