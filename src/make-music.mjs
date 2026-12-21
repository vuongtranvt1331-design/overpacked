// node make-music.mjs writes two PCM loops from the same renderer as the game.
import {writeFileSync} from 'node:fs';
import {rate,renderMusic} from './score.mjs';
import assert from 'node:assert/strict';
for(const mode of ['menu','play']){
 const [left,right]=renderMusic(mode),frames=left.length,bytes=frames*4;
 const wav=Buffer.alloc(bytes+44);
 wav.write('RIFF');wav.writeUInt32LE(36+bytes,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);
 wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);wav.writeUInt16LE(4,32);
 wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(bytes,40);
 let peak=0,energy=0,stereo=0;
 for(let i=0;i<frames;i++){
  const l=left[i],r=right[i];
  peak=Math.max(peak,Math.abs(l),Math.abs(r));energy+=l*l+r*r;stereo+=Math.abs(l-r);
  wav.writeInt16LE(Math.round(l*32767),44+i*4);wav.writeInt16LE(Math.round(r*32767),46+i*4)
 }
 assert.ok(peak>.1&&peak<1&&stereo>0);
 const edge=Math.max(...[left,right].map(c=>Math.abs(c[0]-c.at(-1))));
 assert.ok(edge<.02,'Discontinuity across loop boundary');
 writeFileSync(new URL('../bgm-'+mode+'.wav',import.meta.url),wav);
 console.log(mode,(frames/rate).toFixed(1)+' s','peak',peak.toFixed(3),'RMS',(10*Math.log10(energy/(frames*2))).toFixed(1)+' dBFS','loop step',edge.toFixed(6))
}
