uniform float night,frost,pass,pattern;
varying vec3 W,N,C,thread;
varying float shade;

// The Blender collar follows a shallow tilted curve. Work in its rest pose
// so every stitch stays put when the character bows, slides or turns.
vec3 wool(vec3 base){
    float theta=atan(thread.x,thread.z-.012);
    float angle=theta*1.9098593; // 12 motifs on a closed loop
    float h=(thread.y-.019*thread.x+.026*cos(theta)-.649)*8.22;
    float stepSize=max(.002,max(fwidth(h),fwidth(angle)));
    float yarn=cos(6.283185*(8.*angle+.084*sin(h*30.)));
    vec2 p=vec2(fract(angle+.5)-.5,h);
    float mark=1.;
    vec3 accent=vec3(.945,.988,1.);
    if(pattern>4.5){
        // A band of four-point stars separated by small beads.
        vec2 q=abs(p);
        mark=min((sqrt(q.x)+sqrt(q.y)-.564)*.687,length(vec2(q.x-.497,h))-.061);
        accent=mix(vec3(.553,.91,1.),vec3(1.),smoothstep(-.24,.02,h));
    }else if(pattern>3.5){
        // A tiny five-petal blossom.
        float r=length(p);
        mark=r-.195-.043*sin(5.*atan(p.y,p.x+1e-6));
        accent=mix(vec3(.962,.558,.731),vec3(1.,.959,.987),smoothstep(.04,.09,r));
    }else if(pattern>2.5){
        mark=abs(h-.272*(.5-2.*abs(p.x)))-.066;
    }else if(pattern>1.5){
        mark=min(length(abs(p)-vec2(.103))-.094,length(vec2(abs(p.x)-.50,h))-.046);
        accent=vec3(.919,.814,1.);
    }else if(pattern>.5){
        mark=abs(abs(h)-.147)-.042;
        accent=vec3(.776,1.,.965);
    }
    float weight=(1.-smoothstep(-.66*stepSize,.66*stepSize,mark))*(1.-smoothstep(.18,.604,stepSize));
    vec3 fabric=mix(base,accent,weight*.92);
    return fabric*(1.+.049*yarn*(1.-smoothstep(.042,.108,stepSize)));
}
void main(){
    if(pass>1.5){gl_FragColor=vec4(0.,0.,0.,1.);return;}
    vec3 n=normalize(N);
    vec3 v=normalize(cameraPosition-W);
    vec3 light=normalize(vec3(-.85,1.,-.49));
    vec3 bounce=normalize(vec3(.361,.3,.85));
    float direct=max(0.,dot(n,light));
    float fill=max(0.,dot(n,bounce));
    float sky=.5+.5*n.y;
    float rim=pow(max(0.,1.-abs(dot(n,v))),4.);
    vec3 lum=mix(vec3(.584,.665,.79),vec3(.974,1.,1.027),sky);
    lum+=vec3(.237,.205,.174)*direct+vec3(.142,.142,.131)*fill;
    lum+=vec3(.063,.104,.163)*max(0.,-n.y);
    lum*=mix(vec3(1.),vec3(.846,.886,1.023),night);
    lum*=mix(vec3(1.),vec3(.978,.984,1.016),frost);
    vec3 fiber=C;
    if(thread.y>.5)fiber=wool(fiber);
    vec3 col=lum*fiber;
    col+=vec3(.072,.144,.231)*rim*(.456+.941*direct);
    col+=vec3(.022,.038,.064)*direct*direct;
    col=mix(col,vec3(.935)+.066*(1.-exp(-12.*max(vec3(0.),col-.935))),step(vec3(.935),col));
    float contact=smoothstep(0.,.13,W.y);
    gl_FragColor=vec4(col*shade*mix(vec3(.75,.818,.887),vec3(1.),contact),1.);
}

