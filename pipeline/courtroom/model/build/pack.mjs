// raw glb -> small glb. usage: node pack.mjs in out ratio skin cloth
import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import {dedup,prune,weld,simplify,meshopt,textureCompress,resample} from '@gltf-transform/functions'; import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'; import sharp from 'sharp';
const [,,i,o,ratio,likeS,skinS,clothS]=process.argv; await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=await io.read(i); 
for(const m of d.getRoot().listMaterials()){const t=m.getBaseColorTexture();if(t)t.setName(m.getName());const n=m.getNormalTexture();if(n)n.setName('n_'+m.getName())}
await d.transform(dedup(),prune({keepLeaves:true,keepAttributes:true}),weld());
if(+ratio<1)await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:+ratio,error:.0012}));
for(const t of d.getRoot().listTextures()){const n=t.getName();const s=n.startsWith('skin_@')?+likeS:n.startsWith('skin_')?+skinS:n.startsWith('eyes')?256:n.startsWith('n_')?Math.min(512,+clothS):+clothS;
 const q=n.startsWith('skin_@')?84:n.startsWith('hair')||n.startsWith('brow')?80:76; const b=await sharp(Buffer.from(t.getImage())).resize(s,s,{withoutEnlargement:true}).webp({quality:q,alphaQuality:90}).toBuffer();t.setImage(b).setMimeType('image/webp');console.log(n,s,(b.length/1024|0)+'k')}
const {EXTTextureWebP}=await import('@gltf-transform/extensions');d.createExtension(EXTTextureWebP).setRequired(true);
await d.transform(meshopt({encoder:MeshoptEncoder,level:'high'}));
const b=await io.writeBinary(d);(await import('fs')).writeFileSync(o,b);console.log(o,(b.length/1e6).toFixed(2),'MB')
