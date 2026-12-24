uniform float night,frost,pass;
uniform sampler2D rnd;
varying vec3 W,N,C;
varying float kId,occ;
float noise(vec2 p){return texture2D(rnd,p/256.).r;}
float spow(float x,float y){return pow(max(x,0.),y);}
void main(){
    if(pass>1.5){gl_FragColor=vec4(0.,0.,0.,1.);return;}
    float kind=floor(kId+.5);
    vec3 n=normalize(N),eye=normalize(cameraPosition-W);
    vec3 sun=normalize(vec3(-.83,1.,-.52));
    vec3 front=normalize(vec3(.38,.65,.65));
    float ndot=clamp(dot(n,eye),0.,1.);
    float rim=spow(1.-ndot,2.8);
    vec3 c=C;
    float ambient=occ;
    float shine=0.;
    float key=dot(n,sun);
    if(kind==6.){
        vec2 coord=(W.xz+W.y*vec2(-.2,.62));
        c+=.058*(noise(coord*148.)-.5);
        float dust=smoothstep(.913,1.,noise(coord*92.));
        c+=.14*dust;
        ambient*=1.-.095*smoothstep(-.27,-.039,W.y)*(1.-smoothstep(-.09,.25,W.y));
        // Cool blue occlusion on the shadow side of wind-packed powder.
        c*=mix(vec3(.707,.777,.954),vec3(.979,.994,1.),smoothstep(-.54,.91,key));
        c*=vec3(.961,.975,.97);
        c+=.024*(noise(coord*33.)-.5);
    }
    if(kind==7.){gl_FragColor=vec4(c,1.);return;}
    if(kind==8.){gl_FragColor=vec4(c*(.841+.19*max(0.,n.z)),1.);return;}
    if(kind==4.)shine=.19*spow(dot(normalize(eye+sun),n),16.);
    float fill=clamp(n.y*.47+.56,0.,1.);
    float direct=smoothstep(-.2,1.,key);
    float sky=max(dot(n,front),0.);
    vec3 base=mix(vec3(.61,.681,.846),vec3(.886,.948,1.034),fill);
    base+=sky*vec3(.092,.066,.045);
    base+=direct*vec3(.239,.195,.128);
    vec3 illumination=mix(base,base*vec3(.78,.83,1.)+direct*vec3(.05,.12,.14),night);
    illumination=mix(illumination,illumination*vec3(.953,.961,1.015),frost);
    vec3 lit=c*illumination;
    lit+=vec3(.84,.926,1.)*(shine+.087*pow(max(0.,key),4.));
    lit+=rim*mix(vec3(.319,.465,.697),vec3(.83,.972,1.),direct)*(.22+.32*max(key,0.));
    lit=mix(lit,vec3(.908)+.10*(1.-exp(-10.*max(vec3(0.),lit-.908))),step(vec3(.908),lit));
    lit*=ambient;
    float ground=smoothstep(-.265,-.052,W.y)*(1.-smoothstep(.005,.198,W.y));
    lit*=mix(vec3(1.),vec3(.867,.904,.96),ground);
    if(kind==6.)lit+=vec3(.045,.091,.16)*(1.-smoothstep(-.38,-.051,W.y));
    float fog=smoothstep(8.,49.,length(W-cameraPosition)-length(cameraPosition));
    gl_FragColor=vec4(mix(lit,mix(vec3(.744,.879,1.),vec3(.27,.31,.67),night),fog),1.);
}
