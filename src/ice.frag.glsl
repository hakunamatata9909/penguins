uniform float clock,night,frost;
uniform float region;
uniform vec4 domain;
uniform vec2 resolution;
uniform sampler2D rnd,etch,mirror,occluders,shadow;
uniform mat4 sunProj;
uniform float shadowOn,reflectionOn;
varying vec2 st;
varying vec3 W;
vec4 nv(vec2 p){return texture2D(rnd,p/256.);}
float noise(vec2 p){
 vec2 x=floor(p),f=fract(p);
 return nv(x+.5+f*f*(3.-2.*f)).r;
}
float box(vec2 p){
    vec2 d=abs(p)-domain.xy+domain.z;
    return min(max(d.x,d.y),0.)+length(max(d,vec2(0.)))-domain.z;
}
float shade(vec2 xy){
    vec2 d=vec2(.00192,.00063);
    return (.24*texture2D(shadow,xy).r
      +.12*(texture2D(shadow,xy+d).r+texture2D(shadow,xy-d).r+
      texture2D(shadow,xy+vec2(-d.y,d.x)).r+texture2D(shadow,xy+vec2(d.y,-d.x)).r)
      +.07*(texture2D(shadow,xy+1.8*d).r+texture2D(shadow,xy-1.8*d).r+
      texture2D(shadow,xy+vec2(-d.y,d.x)*1.86).r+texture2D(shadow,xy+vec2(d.y,-d.x)*1.86).r));
}
void main(){
    vec2 p=W.xz;
    float t=clock;
    vec3 eye=normalize(cameraPosition-W);
    float e=-box(p);
    float edge=1.-smoothstep(-.24,2.55,e);
    float v=noise(p*.739);
    vec2 micro=nv(p*67.).rg-.5;
    vec2 ripple=(nv(p*7.96).ag-.5)*.18+micro*.052+(nv(p*2.2).rg-.5)*.45;
    vec3 base=mix(vec3(.144,.592,.83),vec3(.596,.831,.994),.36+.26*v-.27*edge-.039*W.z-.019*W.x);
    base=mix(base,vec3(.139,.316,.648)+vec3(.071,.267,.22)*v+.036*sin(p.x*1.6+p.y*.08),night);
    base=mix(base,vec3(.597,.679,.872)+v*.11,frost*.58);
    if(region>3.5 && region<4.5){
        // A shallow turquoise shelf with milky veins visible below the ice.
        float reef=noise(p*.4+noise(p*.75))*.64+.36*v;
        vec3 lagoon=mix(vec3(.055,.468,.617),vec3(.453,.911,.86),reef);
        base=mix(base,lagoon,.82);
        base+=vec3(.072,.083,.103)*(1.-smoothstep(.0,.048,abs(reef-.425)))*edge;
    }else if(region>4.5){
        // Blue-hour ice, with violet reflections running along the edges.
        float wash=.5+.5*sin(p.y*.63+p.x*.91+v*1.76);
        vec3 dream=mix(vec3(.19,.272,.648),vec3(.489,.505,.898),.26*v+.575*wash);
        dream+=edge*vec3(.061,.077,.183);
        base=mix(base,dream,.74);
    }
    base+=vec3(.072,.166,.131)*(1.-smoothstep(0.,1.02,e))*(.8+noise(p*5.4));
    base+=vec3(.038,.043,.038)*(noise(p*14.)-.42)+micro.x*.042;
    vec2 uv=p/18.+.5;
    vec3 scratch=texture2D(etch,uv).rgb;
    vec3 n=normalize(vec3(ripple.x*.025,1.,ripple.y*.05));
    float fr=pow(1.-max(0.,dot(n,eye)),2.);
    vec3 refl=reflect(-eye,n);
    float cloud=noise(refl.xz*14.);
    base+=vec3(.24,.219,.18)*fr*(.86+.4*cloud);
    float band=smoothstep(.42,.8,noise(refl.zx*vec2(3.,10.)+t*.045));
    base+=night*band*vec3(.02,.12,.078);
    float glint=pow(max(0.,dot(refl,normalize(vec3(-.45,.42,-1.)))),57.);
    vec3 sum=base+vec3(.62,.64,.72)*glint*(.54+scratch.r+micro.y*.74);
    sum+=scratch.g*vec3(.43,.496,.54)*.64+scratch.r*vec3(.439,.51,.56)*.52-scratch.b*.14;
    // One soft shadow map for the group, plus short-range contact occlusion.
    vec4 lightCoord=sunProj*vec4(W,1.);
    vec2 suv=lightCoord.xy/lightCoord.w*.5+.5;
    float sunVisibility=1.;
    if(shadowOn>.5 && min(suv.x,suv.y)>0.&&max(suv.x,suv.y)<1.)sunVisibility=shade(suv);
    sum*=mix(vec3(.582,.705,.862),vec3(1.),sunVisibility);
    if(reflectionOn>.5){
        vec2 vuv=gl_FragCoord.xy/resolution;
        vuv.y=1.-vuv.y;
        vec2 xy=vuv+ripple*.006;
        vec4 r=texture2D(mirror,xy);
        float fac=clamp(.263+fr*.37-.07*edge,.12,.57);
        sum=sum*(1.-r.a*fac)+r.rgb*fac*vec3(.72,.846,.92);
    }
    float frostEdge=(1.-smoothstep(-.05,.25,e+.47*(v-.5)+.18*ripple.y))*.9;
    sum=mix(sum,vec3(.91,.98,1.)-night*vec3(.32,.13,.08),frostEdge);
    gl_FragColor=vec4(sum,1.);
}
