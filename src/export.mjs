// Shared by the offline viewer and the Node.js asset builder.
import { Mesh, Scene } from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { crew, makeCharacter, flatten, material } from './rig.mjs';
import { clipsFor } from './motion.mjs';
import { catalog, makeProp } from './props.mjs';

async function writeGLB(scene, animations = []) {
  scene.updateMatrixWorld(true);
  const exporter = new GLTFExporter();
  try {
    return await exporter.parseAsync(scene, { binary: true, animations });
  } finally {
    // Exports always use their own transient objects, never the live scene.
    scene.traverse(obj => {
      if (obj.isMesh) {
        obj.geometry.dispose();
        obj.material.dispose();
        obj.skeleton?.dispose();
      }
    });
  }
}

export async function exportCharacter(id) {
  if (!crew.some(actor => actor.id === id)) throw new RangeError('Unknown actor: ' + id);
  const model = makeCharacter(id);
  const clips = clipsFor(model);
  const scene = new Scene();
  scene.name = model.rig.name;
  // Keep both the armature and skinned mesh directly under the glTF scene.
  // glTF skinning does not apply a skinned node's inherited transform.
  scene.add(...model.rig.children);
  model.skin.material.name = 'Crew_VertexColor';
  return writeGLB(scene, clips);
}

export async function exportProp(id) {
  if (!catalog.some(entry => entry.id === id)) throw new RangeError('Unknown prop: ' + id);
  const scene = new Scene();
  scene.name = 'Prop_' + id;
  const mesh = new Mesh(flatten(makeProp(id)), material());
  mesh.name = id;
  mesh.material.name = 'Prop_VertexColor';
  scene.add(mesh);
  return writeGLB(scene);
}
