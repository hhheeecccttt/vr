import * as RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { gsap } from "gsap";
import { init } from "./init.js";

let world;
let planeBody;
let planeMesh;

async function setupScene({ scene, camera, renderer, player, controllers }) {
	await RAPIER.init();
	world = new RAPIER.World({ x: 0, y: -10, z: 0 });

	const gltfLoader = new GLTFLoader();

	gltfLoader.load("assets/plane.glb", (gltf) => {
		const plane = gltf.scene;
		scene.add(plane);
		plane.position.set(0, 10, 0);
		planeMesh = plane;

		const planeBodyDesc = RAPIER.RigidBodyDesc.dynamic()
			.setTranslation(0, 10, 0)
			.setLinearDamping(0.5)
			.setAngularDamping(0.5);

		planeBody = world.createRigidBody(planeBodyDesc);

		const box = new THREE.Box3().setFromObject(plane);
		const size = new THREE.Vector3();
		box.getSize(size);

		const colliderDesc = RAPIER.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2);
		world.createCollider(colliderDesc, planeBody);
	});

	gltfLoader.load("assets/propellor.glb", (gltf) => {
		const propellor = gltf.scene;
		scene.add(propellor);

		if (planeMesh) {
			planeMesh.add(propellor);
			propellor.position.set(0, 0, 0);
		}
	});

	gltfLoader.load("assets/terrain.glb", (gltf) => {
		const terrain = gltf.scene;
		scene.add(terrain);

		terrain.traverse((child) => {
			if (child.isMesh) {
				const geometry = child.geometry.clone();
				child.updateWorldMatrix(true, false);
				geometry.applyMatrix4(child.matrixWorld);

				const vertices = geometry.attributes.position.array;
				const indices = geometry.index ? geometry.index.array : undefined;

				const groundBodyDesc = RAPIER.RigidBodyDesc.fixed();
				const groundBody = world.createRigidBody(groundBodyDesc);

				const colliderDesc = indices
					? RAPIER.ColliderDesc.trimesh(vertices, indices)
					: RAPIER.ColliderDesc.trimesh(vertices);

				world.createCollider(colliderDesc, groundBody);

				const helper = new THREE.Mesh(
					geometry,
					new THREE.MeshBasicMaterial({ wireframe: true, color: 0xff0000 })
				);
				scene.add(helper);
			}
		});
	});
}

function onFrame(delta, time, { scene, camera, renderer, player, controllers }) {
	if (world) {
		world.step();

		if (planeBody && planeMesh) {
			const pos = planeBody.translation();
			const rot = planeBody.rotation();

			planeMesh.position.set(pos.x, pos.y, pos.z);
			planeMesh.quaternion.set(rot.x, rot.y, rot.z, rot.w);
		}
	}

	gsap.ticker.tick(delta);
}

init(setupScene, onFrame);