// Run: node export-all.mjs. Rebuilds and independently checks all model files.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import validator from 'gltf-validator';
import { AnimationMixer, LoopOnce, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { crew, makeCharacter } from './rig.mjs';
import { moves, pose } from './motion.mjs';
import { catalog } from './props.mjs';
import { exportCharacter, exportProp } from './export.mjs';

// GLTFExporter uses FileReader for its binary buffers, including in Node.
if (!globalThis.FileReader) {
  globalThis.FileReader = class {
    async readAsArrayBuffer(blob) {
      this.result = await blob.arrayBuffer();
      this.onloadend?.({target:this});
    }
  };
}

const loader = new GLTFLoader();
const totals = { files:0, bytes:0, skins:0, clips:0, poses:0, errors:0, warnings:0, infos:0, hints:0 };
const checkFinite = data => data.every(Number.isFinite);

function checkAnimation(id, scene, skin, animations) {
  const model = makeCharacter(id);
  const mixer = new AnimationMixer(scene);
  const bones = skin.skeleton.bones;
  assert.deepEqual(bones.map(b => b.name), model.bones.map(b => b.name), id + ' joint names');
  assert.deepEqual(animations.map(a => a.name), moves.map(m => m.id), id + ' clip names');
  const v = new Vector3();
  for (const [i, clip] of animations.entries()) {
    const motion = moves[i];
    const name = id + '/' + clip.name;
    assert.ok(Math.abs(motion.seconds - clip.duration) < 1e-5, name + ' duration');
    assert.equal(clip.tracks.length, bones.length + 1, name + ' channel count');
    for (const track of clip.tracks) {
      assert.ok(checkFinite(track.times) && checkFinite(track.values), name + ' non-finite key');
    }
    const action = mixer.clipAction(clip);
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    const samples = Math.ceil(motion.seconds * 24);
    for (const fraction of [0, .25, .5, .75, 1]) {
      const u = Math.round(fraction * samples) / samples;
      mixer.setTime(u * clip.duration);
      scene.updateMatrixWorld(true);
      skin.skeleton.update();
      pose(model.B, motion.id, u);
      model.rig.updateMatrixWorld(true);
      bones.forEach((bone, j) => {
        const expected = model.bones[j].matrixWorld.elements;
        assert.ok(bone.matrixWorld.elements.every((n,k) => Math.abs(n-expected[k]) < .00005),
          name + ' joint mismatch ' + bone.name + ' at ' + u);
      });
      const attr = skin.geometry.attributes.position;
      for (let j=0; j<attr.count; j+=Math.max(1,Math.floor(attr.count / 100))) {
        skin.getVertexPosition(j, v);
        assert.ok(Number.isFinite(v.lengthSq()), name + ' non-finite skin deformation');
      }
      totals.poses++;
    }
    action.stop();
  }
  mixer.uncacheRoot(scene);
}

async function build(dir, id, generate) {
  const actor = dir === 'characters';
  const url = new URL('./dist/' + dir + '/' + id + '.glb', import.meta.url);
  const glb = await generate(id);
  assert.ok(glb instanceof ArrayBuffer, id + ' binary result');
  await writeFile(url, new Uint8Array(glb));
  const file = await readFile(url);
  const report = await validator.validateBytes(new Uint8Array(file), {
    uri: id + '.glb', format: 'glb', maxIssues: 100
  });
  const issues = report.issues;
  totals.errors += issues.numErrors;
  totals.warnings += issues.numWarnings;
  totals.infos += issues.numInfos;
  totals.hints += issues.numHints;
  if (issues.messages.length) console.warn(id, issues.messages.slice(0, 3));
  assert.equal(issues.numErrors, 0, id + ' glTF validation failed');
  const {scene, animations} = await loader.parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '');
  const meshes = [];
  scene.traverse(o => { if (o.isMesh) meshes.push(o); });
  assert.equal(meshes.length, 1, id + ' single draw mesh');
  const mesh = meshes[0];
  assert.equal(!!mesh.isSkinnedMesh, actor, id + ' skin');
  assert.equal(animations.length, actor ? moves.length : 0, id + ' clips');
  const geo = mesh.geometry;
  for (const attr of ['position','normal','color']) {
    const data = geo.attributes[attr];
    assert.ok(data?.count && checkFinite(data.array), id + ' invalid ' + attr);
  }
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(new Vector3());
  assert.ok(Math.min(...size.toArray()) > 0, id + ' empty geometry');
  if (actor) checkAnimation(id, scene, mesh, animations);
  totals.files++;
  totals.bytes += file.byteLength;
  totals.skins += Number(actor);
  totals.clips += animations.length;
  console.log(id, file.byteLength, 'bytes,', geo.index.count / 3, 'triangles,',
    mesh.skeleton?.bones.length ?? 0, 'joints,', animations.length, 'clips');
}

for (const [dir, entries, generate] of [
  ['characters', crew, exportCharacter],
  ['props', catalog, exportProp]
]) {
  await mkdir(new URL('./dist/' + dir + '/', import.meta.url), { recursive:true });
  for (const {id} of entries) await build(dir, id, generate);
}
console.log(JSON.stringify(totals));
