// Run with node export-yard.mjs to rebuild and test the static dock only.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import validator from 'gltf-validator';
import { Mesh, Scene, Vector3 } from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeCharacter, flatten, material } from './rig.mjs';
import { makeProp } from './props.mjs';
import { scenery } from './yard.mjs';

if (!globalThis.FileReader) globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.({target:this});
  }
};
const scene = new Scene(), actor = makeCharacter('fox');
scene.add(actor.rig);
const prop = id => new Mesh(flatten(makeProp(id)), material());
scene.add(scenery(prop));
try {
  const dock = scene.getObjectByName('Dock_Yard');
  assert.ok(dock?.isMesh && dock.children.length === 0);
  const output = new Scene();
  output.name = 'Dock';
  output.attach(dock);
  dock.material.name = 'Dock_VertexColor';
  const glb = await new GLTFExporter().parseAsync(output, {binary:true});
  const folder = new URL('./dist/scenes/', import.meta.url);
  const path = new URL('dock.glb',folder);
  await mkdir(folder, {recursive:true});
  await writeFile(path,new Uint8Array(glb));
  const bytes = await readFile(path);
  const {issues} = await validator.validateBytes(bytes, {uri:'dock.glb',format:'glb'});
  assert.equal(issues.numErrors + issues.numWarnings,0,JSON.stringify(issues.messages));
  const loaded = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  assert.equal(loaded.animations.length,0);
  assert.equal(loaded.scene.children.length,1);
  const mesh = loaded.scene.children[0];
  assert.ok(mesh.isMesh && !mesh.isSkinnedMesh && mesh.name === 'Dock_Yard' && !mesh.children.length);
  for(const key of ['position','normal','color']){
    const attr=mesh.geometry.attributes[key];
    assert.ok(attr.count && attr.array.every(Number.isFinite));
    assert.equal(attr.count,dock.geometry.attributes[key].count);
  }
  mesh.geometry.computeBoundingBox();
  assert.ok(mesh.geometry.boundingBox.equals(dock.geometry.boundingBox));
  console.log(JSON.stringify({
    bytes:bytes.byteLength, triangles:mesh.geometry.index.count/3,
    dimensions:mesh.geometry.boundingBox.getSize(new Vector3()).toArray(), issues
  }));
} finally {
  scene.clear();
}
