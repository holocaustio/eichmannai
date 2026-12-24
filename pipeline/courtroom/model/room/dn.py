import bpy,numpy as np
def oidn(a):
    """Blender's own denoiser on a plain picture"""
    h,w=a.shape[:2]; im=bpy.data.images.new('in',w,h,float_buffer=True); im.pixels.foreach_set(np.dstack([a,np.ones((h,w),'f4')])[::-1].astype('f4').reshape(-1)); im.update()
    [bpy.data.scenes.remove(s_) for s_ in list(bpy.data.scenes) if s_.name.startswith('dn')]; sc=bpy.data.scenes.new('dn'); g=bpy.data.node_groups.new('dn','CompositorNodeTree'); sc.compositing_node_group=g; i=g.nodes.new('CompositorNodeImage'); i.image=im; d=g.nodes.new('CompositorNodeDenoise'); g.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor'); o=g.nodes.new('NodeGroupOutput'); g.links.new(i.outputs[0],d.inputs[0]); g.links.new(d.outputs[0],o.inputs[0])
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.resolution_percentage=100; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='16'; sc.render.filepath='/work/courtroom/real/dn.exr'; sc.camera=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(sc.camera); sc.render.engine='BLENDER_WORKBENCH'; sc.render.use_compositing=True
    bpy.ops.render.render(write_still=True,scene=sc.name); r=bpy.data.images.load(sc.render.filepath); b=np.empty(w*h*4,'f4'); r.pixels.foreach_get(b); return b.reshape(h,w,4)[::-1,:,:3].copy()
if __name__=='__main__':
    a=np.random.default_rng(0).normal(.5,.1,(256,256,3)).astype('f4'); a[:,128:]+=1; b=oidn(a); print(a[:,:120].std(),b[:,:120].std(),b[:,:120].mean(),b[:,140:].mean())
