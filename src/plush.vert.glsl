attribute vec2 kindBone;
attribute vec3 tint;
attribute float occlusion;
uniform float clock;
varying vec3 W,N,C;
varying float kId,occ;
void main(){
    vec3 p=position;
    kId=kindBone.x;
    C=tint;
    occ=occlusion;
    if(kindBone.y==15.){
        // Wind on the little house flag.
        p.z+=.094*uv.x*sin(uv.x*4.-clock*5.);
        p.y+=.035*uv.x*cos(uv.x*5.-clock*5.);
    }
    vec4 wp=modelMatrix*vec4(p,1.);
    W=wp.xyz;N=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*wp;
}
