uniform sampler2D dayTex, nightTex, rnd;
uniform float clock,night,frost;
uniform float region, polar;
uniform vec3 viewX,viewY,viewZ;
uniform vec4 domain; // half-width, half-depth, radius, water height
uniform vec4 cove;
varying vec2 st;
float box(vec2 p){
   vec2 d=abs(p)-domain.xy+domain.z;
   return min(max(d.x,d.y),0.)+length(max(d,vec2(0.)))-domain.z;
}
vec4 nv(vec2 p){return texture2D(rnd,p/256.);}
float softnoise(vec2 v){
    vec2 p=floor(v),f=fract(v);return nv(p+.5+f*f*(3.-2.*f)).r;
}
// A moving, folded band of light above the ridge. Reuse the same angular
// coordinates for its reflection in the waves. Menus only, never while aiming.
vec3 aurora(vec2 uv){
    float mask=smoothstep(.184,.33,uv.y-.48*abs(uv.x-.485));
    if(mask<=0.)return vec3(0.);
    float u=uv.x-.5;
    float bend=.31+.073*sin(13.*u+.19*polar-.67)+.018*sin(49.*u+.31*polar);
    float height=uv.y-bend;
    float wave=softnoise(vec2(175.*u+1.6*polar-1.28*height,polar*.19));
    float rim=exp(-abs(height)*83.);
    float tail=smoothstep(-.027,.016,height)*exp(-max(height,0.)*9.);
    float lit=(.42*rim+tail)*(.285+.715*wave);
    vec3 color=mix(vec3(.032,.163,.147),vec3(.074,.088,.177),.5+.5*sin(23.*u-.25*polar))*lit;
    // Only a short glint on the far side of the inlet, every few seconds.
    float k=mod(polar+.035,9.2)-.88;
    if(k>0. && k<.84){
        vec2 d=(uv-vec2(.664-.15*k,.454-.211*k))*vec2(2.5,1.);
        float a=dot(d,vec2(.871,.49)),b=abs(dot(d,vec2(.49,-.871)));
        float line=exp(-abs(a)*19.-b*830.)*smoothstep(-.002,.002,a);
        float spot=exp(-length(d)*273.);
        color+=vec3(.871,.978,1.)*(.83*line+spot)*smoothstep(0.,.19,k)*(1.-smoothstep(.47,.84,k));
    }
    return mask*color;
}
vec3 aerial(vec3 dir){
    float aspect=length(viewX)/length(viewY);
    vec2 right=normalize(viewX.xz);
    float u=.5+atan(dot(dir.xz,right),dot(dir.xz,vec2(right.y,-right.x)))*mix(.669,.353,smoothstep(.45,1.86,aspect));
    float y=.067+max(-.014,dir.y+.045)*1.68;
    vec2 uv=vec2(clamp(u,.001,.999),clamp(y,.059,.999));
    vec3 day=texture2D(dayTex,uv).rgb;
    vec3 n=texture2D(nightTex,uv).rgb;
    day=mix(day,mix(day.bgr,vec3(.56,.672,.985),.34),.42*frost);
    vec3 sky=mix(day,n,night);
    if(region>4.5) sky=mix(sky,n*vec3(1.108,.884,1.),.799);
    else if(region>3.5) sky=mix(sky,mix(day,n,.313)*vec3(.968,1.098,1.006),.7);
    if(polar>=0. && night>.5 && uv.y>.19)sky+=aurora(uv);
    return sky;
}
void main(){
    vec3 dir=normalize(viewZ+viewX*(st.x*2.-1.)+viewY*(st.y*2.-1.));
    float t=clock;
    vec3 sky=aerial(dir);
    float waterPlane=domain.w;
    float d=(waterPlane-cameraPosition.y)/min(dir.y,-.0001);
    vec2 p=cameraPosition.xz + d*dir.xz;
    float drift=softnoise(p*.72+vec2(t*.12,0.))-.5;
    vec2 q=p*vec2(.76,1.23);
    q+=drift*.69+vec2(.21,.13)*sin(t*.56+p.y*1.74+p.x*.6);
    vec2 wave=(nv(q*1.31+vec2(t*.17,-t*.27)).rg-.5)
      +.49*(nv(q*3.88+vec2(-t*.19,t*.48)).ga-.5)
      +.18*(nv(q*10.4+vec2(t*.27,-t*.28)).rg-.5);
    float detail=softnoise(q*17.+vec2(.42,-.79)*t+wave*1.6);
    float edge=box(p);
    float near=1.-smoothstep(.1,4.5,edge);
    vec3 water=mix(vec3(.021,.125,.27),vec3(.012,.404,.595),near*.84+drift*.52+.26);
    water=mix(water,vec3(.064,.24,.54),frost*.39);
    water=mix(water,vec3(.041,.10,.254)+vec3(.023,.286,.36)*near,night*.8);
    vec3 n=normalize(vec3(wave.x*.58,1.,wave.y*.49));
    vec3 r=reflect(dir,n);
    vec3 refl=aerial(r);
    float fresnel=pow(1.-max(0.,dot(-dir,n)),3.);
    water=mix(water,refl,clamp( .101+.242*wave.x+.104*wave.y+.48*fresnel,.02,.92));
    float scatter=smoothstep(.21,.99,detail*clamp(wave.x+wave.y+.32,0.,1.));
    water+=scatter*vec3(.213,.296,.351);
    float glint=pow(max(0.,dot(reflect(dir,n),normalize(vec3(-.315,.364,-.799)))),180.);
    water+=glint*vec3(.65,.926,1.)*.72*detail;
    water+=vec3(.218,.397,.446)*smoothstep(.648,.92,wave.x*1.03+detail*.29);
    if(night>.5){
        // A wind-bent curtain mirrored in the dark water.
        float side=softnoise(p*.14+vec2(0.,.06*t));
        float arc=sin(p.x*.361+p.y*.156+.19*t+.94*side);
        float glow=exp(-abs(arc-.29+drift*.13+wave.y*.18)*5.);
        float strand=softnoise(vec2(p.x*1.793+wave.x*2.+t*.12,p.y*.24));
        water+=mix(vec3(.17,.103,.315),vec3(.009,.389,.32),side)*glow*(.155+.69*strand)*smoothstep(.13,2.62,edge);
    }
    if(region>4.5){
        float wisp=sin(p.y*.76+.26*t+p.x*.22+.42*drift+.19*wave.x);
        float flame=exp(-abs(wisp)*4.)*(.39+.61*detail);
        water=water*vec3(1.13,.736,.92)+vec3(.058,.0,.107);
        water+=vec3(.237,.122,.251)*flame*smoothstep(.152,2.6,edge);
    }else if(region>3.5){
        water*=vec3(.77,1.15,.96);
        water+=vec3(.011,.093,.077)*near;
    }
    float e=edge+.111*drift+.43*wave.x+.14*sin(p.x*3.+p.y*4.+t*1.23);
    float foam=1.-smoothstep(.0,.66,abs(e+.022+sin(t*1.59+p.y)*.093));
    float ripples=cos(e*12.-t*2.4+5.*drift+wave.y*6.6);
    foam=foam*(.18+.82*smoothstep(.11,.69,detail+.28*wave.y+.21*ripples));
    foam+=.65*(1.-smoothstep(.007,.14,abs(e-.09)));
    foam+=smoothstep(.67,1.,ripples)*near*.19*detail;
    water=mix(water,vec3(.7,.967,1.)-night*vec3(.45,.39,.23),clamp(foam,.0,.86));
    water+=vec3(.011,.094,.131)*near*(.5+drift);
    if(cove.z>.04){
        float coast=length(p-cove.xy)-cove.z;
        float wake=coast+.059*sin(3.*p.x+1.63*t)+wave.x*.154;
        water*=1.-.23*(1.-smoothstep(.0,.67,coast));
        float surf=(1.-smoothstep(.0,.251,abs(wake)))*(.1+.719*detail);
        water=mix(water,vec3(.61,.92,1.),surf);
    }
    water=mix(water,mix(vec3(.51,.793,.969),vec3(.203,.366,.647),night),smoothstep(27.,165.,d)*.6);
    float horizon=smoothstep(-.073,-.04,dir.y);
    gl_FragColor=vec4(mix(water,sky,horizon),1.);
}
