uniform sampler2D rnd;
uniform float clock,night,frost;
uniform float region;
uniform vec4 domain;
uniform float pass;
varying vec2 st;
varying vec3 W;
vec4 nv(vec2 p){return texture2D(rnd,p/256.);}
void main(){
 if(W.y<domain.w)discard;
 if(pass>1.5){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 vec3 eye=normalize(cameraPosition-W);
 vec3 n=normalize(cross(dFdx(W),dFdy(W)));
 float depth=st.y;
 vec2 p=vec2(st.x, W.y);
 // Crystalline facets within the translucent ice
 vec2 warp=nv(p*vec2(3.5,1.2)).xy-.5;
 float w=nv(vec2(p.x*4.,.5)).z;
 float cloud=nv(p*vec2(6.15,3.4)+warp*.51).g;
 float factor=n.x*-.5+n.y*.5+n.z*.46;
 vec3 c=mix(vec3(.041,.218,.454),vec3(.13,.714,.895),.309+.531*factor+.31*w+.29*warp.x-.21*cloud);
 c+=vec3(.112,.201,.187)*pow(1.-abs(dot(n,eye)),2.);
 c+=vec3(.27,.23,.18)*pow(max(0.,1.-depth),7.);
 float frostline=pow(1.-smoothstep(.0,.10,depth),3.);
 float caustic=nv(p*vec2(2.8,3.7)+warp*1.54+clock*.12).r;
 float net=pow(1.-abs(caustic-.51),23.);
 c+=net*vec3(.21,.22,.2)*(1.-depth*.51);
 c+=vec3(.038,.155,.125)*smoothstep(.82,1.,depth);
 c=mix(c,vec3(.84,.974,1.),frostline);
 c+=vec3(.45,.67,.93)*pow(clamp(dot(n,normalize(eye+vec3(-.82,.95,-.2))),0.,1.),16.);
 float low=pow(smoothstep(.72,1.,depth),.75);
 c+=vec3(.031,.126,.134)*low;
 float fracture=smoothstep(.71,.878,abs(warp.x*1.4+warp.y*.48));
 c+=fracture*vec3(.14,.19,.22);
 c+=.18*smoothstep(.89,1.,nv(p*58.).a);
 c*=mix(vec3(1.),vec3(.43,.75,.932),night);
 c=mix(c,vec3(.62,.81,.951),.28*frost);
 if(region>4.5)c=c*vec3(1.08,.84,1.02)+vec3(.106,.003,.08);
 else if(region>3.5)c=c*vec3(.84,1.12,.965)+vec3(0.,.061,.04);
 float mist=smoothstep(12.,70.,length(W-cameraPosition)-length(cameraPosition));
 gl_FragColor=vec4(mix(c,mix(vec3(.67,.87,.986),vec3(.28,.443,.668),night),mist),1.);
}
