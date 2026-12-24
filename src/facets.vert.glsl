attribute vec3 tint,anchor;
attribute vec3 kindBone;
uniform vec4 pose; // seconds, slide, wing lift, step
uniform vec4 gaze; // head yaw, pitch, blink, mood
uniform float chick,seed,wave,charge;
uniform vec3 scarf,coat;
varying vec3 W,N,C,thread;
varying float shade;
mat2 rot(float a){
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c);
}
void spinX(inout vec3 p,inout vec3 n,vec3 around,float a){
    p.yz=around.yz+rot(a)*(p.yz-around.yz);
    n.yz=rot(a)*n.yz;
}
void spinY(inout vec3 p,inout vec3 n,vec3 around,float a){
    p.zx=around.zx+rot(a)*(p.zx-around.zx);
    n.zx=rot(a)*n.zx;
}
void spinZ(inout vec3 p,inout vec3 n,vec3 around,float a){
    p.xy=around.xy+rot(a)*(p.xy-around.xy);
    n.xy=rot(a)*n.xy;
}
void main(){
    vec3 p=position,n=normal;
    float mat=kindBone.x,b=kindBone.y;
    float t=pose.x,f=pose.y,lift=pose.z,walk=pose.w;
    float motion=1.144*f;
    C=tint;shade=1.;
    thread=b==8.?position:vec3(0.);
    if(mat>=4.&&mat<8.)C*=coat;
    if(mat>=12.&&mat<15.)C=(mat==13.)?scarf*.737:(mat==14.)?mix(scarf,vec3(1.),.241):scarf;
    vec3 hinge=vec3(0.,.363-.048*chick,0.);
    vec3 adjust=vec3(0.,-(.092-.069*chick)*f,-.083*f);
    float breath=.0055*sin(t*3.64);
    if(b>=1.&&b<=3.){
        float eyeY=mix(.832316,.791116,chick);
        if(b==2.){
            float x0=mix(.12716,.15428,chick);
            float x=(abs(p.x)-x0)/mix(.018011,.02346,chick);
            float closed=1.-gaze.z;
            p.y=eyeY+(p.y-eyeY)*gaze.z+(.0047-.0074*x*x)*closed;
            p.z+=.0040*closed;
        }
        vec3 neck=anchor;
        neck.y+=.061;
        vec3 center=neck;
        center.yz=hinge.yz+rot(motion)*(center.yz-hinge.yz);
        spinZ(p,n,neck,.026*sin(t*1.44)+.127*gaze.x);
        spinY(p,n,neck,gaze.x);
        spinX(p,n,neck,-gaze.y+.013*cos(t*2.675));
        p+=center-neck+adjust;
        p.y+=breath+.004*gaze.w+.009*lift-.016*f;
        p.z+=.143*f;
        if(b==1.)shade*=.836+.164*smoothstep(-.061,.084,position.y-anchor.y);
    }else if(b==9.||b==10.){
        float d=max(0.,anchor.z-p.z);
        vec3 root=anchor;
        root.yz=hinge.yz+rot(motion)*(root.yz-hinge.yz);
        p+=root-anchor+adjust;
        p.x+=d*(.091*sin(t*3.8-d*9.)+.448*f);
        p.y+=d*(.138*sin(t*4.1-d*12.+b)+.173*f);
        // The knot stays fixed while the free ends lift under tension.
        p.x+=d*charge*.115*sin(t*11.-d*9.+b);
        p.y+=d*charge*(.18+.083*sin(t*14.-d*8.+b));
        p.z-=d*(.948*f+.26*charge);
        p.y+=breath*.4;
    }else{
        // One continuous mesh across the shoulders. The same Blender weight
        // that bends a flipper at the root also turns its lighting normal.
        float flex=kindBone.z;
        if(flex>0.){
            float side=sign(anchor.x);
            float asym=.5+.5*sin(seed+side*1.64+t*1.81);
            float arm=-.105+.099*sin(t*3.43+side*1.31)+lift*(.51+.792*asym);
            if(side>0.)arm+=wave*(.837+.201*cos(t*11.5));
            // Fold toward the belly without ever rotating through it.
            arm=min(1.53,.026+.5*(arm+sqrt(arm*arm+.024)));
            arm=mix(arm,.878+.104*sin(t*12.+side),f);
            arm=mix(arm,.42,charge);
            spinZ(p,n,anchor,side*arm*flex);
            spinY(p,n,anchor,side*(.127+.38*f+.59*charge)*flex);
        }
        if(b==6.||b==7.){
            float kick=sin(t*10.+b*3.14159);
            p.y+=max(0.,kick)*walk*.042;
            p.z-=f*(.276+.087*kick);
        }
        if(b==0.){
            shade*=1.-.113*smoothstep(.492-.082*chick,.649-.078*chick,position.y)*(1.-flex);
            p.y+=breath*p.y;
        }
        if(b==8.)p.y+=breath*.41;
        spinX(p,n,hinge,motion);
        p+=adjust;
    }
    float height=mix(1.586,1.302,chick);
    vec4 world=modelMatrix*vec4(p*height,1.);
    W=world.xyz;N=normalize(mat3(modelMatrix)*n);
    gl_Position=projectionMatrix*viewMatrix*world;
}

