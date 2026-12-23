#version 300 es
precision highp float;
uniform vec2 viewport;
uniform vec2 cursor;
uniform float tick;
uniform float chapter;
out vec4 pixel;

mat2 turn(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,-s,s,c);
}

float hash(vec2 x) {
  vec3 p=fract(x.xyx*vec3(.1031,.1030,.0973));
  p += dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}

float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}

float fog(vec2 p) {
  float f=0.;
  float weight=.52;
  for(int i=0;i<5;i++){
    f+=noise(p)*weight;
    p=mat2(1.61,1.22,-1.22,1.61)*p + vec2(4.2,1.9);
    weight*=.51;
  }
  return f;
}

vec3 stars(vec2 p,float spacing,float density) {
  vec2 id=floor(p*spacing);
  float n=hash(id+3.);
  if(n<1.-density)return vec3(0.);
  vec2 d=fract(p*spacing)-.1-.8*vec2(hash(id),hash(id+1.));
  float intensity=(n-1.+density)/density;
  float r=length(d)*viewport.y/spacing;
  float size=mix(.48,1.5,intensity*intensity)*max(1.,viewport.y/930.);
  float light=exp(-r*r/(size*size))+.04*exp(-r/(size*3.));
  vec3 hue=mix(vec3(.38,.66,1.),vec3(1.,.72,.52),hash(id+9.));
  return hue*light*(.28+intensity*.8);
}

float dust(vec2 polar, float speed) {
  vec2 q=polar*vec2(3.,32.);
  q.y+=.53*noise(q*vec2(.63,.13));
  q.x+=speed*(1.+.22*sin(polar.y*7.)) + polar.y*5.;
  return mix(.16,1.9,pow(fog(q)*.74+.26*noise(q*vec2(3.,11.)),1.75));
}

vec3 eclipse(vec2 p) {
  float r=max(length(p),.001);
  float a=atan(p.y,p.x);
  float lens=p.y*(1.-1.16/(r*r));
  float y=abs(lens);
  float side=clamp(.5-p.x*.28,0.,1.);
  float disk=length(vec2(p.x,y/(p.y>0.?.137:.071)));
  float arc=dust(vec2(a,disk),tick*.55);
  float band=exp(-max(disk-1.,0.)*.79)*smoothstep(1.,1.42,disk)*arc;
  float crown=exp(-abs(r-1.067)*99.)*1.6 + exp(-abs(r-1.072)*11.)*.25;
  float halo=exp(-abs(r-1.2)*3.8)*.21;
  float outer=(band*3.7+crown+halo)*smoothstep(.97,1.07,r)*(.48+side);
  float h=p.y+.11+.012*p.x+.094/(.8+r*r);
  float d=length(vec2(p.x*.68,h*7.5));
  float filaments=dust(vec2(p.x*.32,d),tick*.87);
  float core=exp(-abs(h)*23.)*(.32+.74*filaments);
  float drift=exp(-abs(h)*6.7)*filaments*(.4+.42*side);
  float front=(core*2.45+drift)*exp(-pow(abs(p.x)*.45,2.))*(.52+side);
  float total=outer+front;
  vec3 amber=vec3(1.,.344,.102);
  vec3 matter=mix(amber,vec3(1.12,.79,.51),smoothstep(.12,1.5,total));
  return (matter*total+vec3(.10,.054,.048)*exp(-abs(r-1.42)*1.65)*smoothstep(.9,1.25,r));
}

vec3 planet(vec2 p, float index) {
  float r=length(p);
  float rotation=tick*.09;
  vec3 base=index<1.5 ? vec3(1.,.18,.45) : index<2.5 ? vec3(.075,.57,1.) : vec3(.91,.54,.18);
  vec3 color=base*.42*exp(-abs(r-1.)*8.);
  if(r<1.){
    vec3 n=vec3(p,sqrt(1.-r*r));
    vec2 uv=vec2(atan(n.x,n.z)+rotation,asin(n.y));
    float light=max(0.,dot(n,normalize(vec3(-.68,.5,.22))));
    float swirl=fog(uv*3.+fog(uv*5.));
    float bands=fog(uv*vec2(2.2,24.)+swirl*6.);
    float v=index<1.5 ? swirl : index<2.5? bands : fog(uv*7.+bands*.3);
    color=vec3(.005,.007,.016)+mix(base*.18,base*2.2,smoothstep(.29,.8,v))*light;
    color+=pow(1.-n.z,4.)*(base+.1)*(.52+light);
  }
  vec2 ring=vec2(p.x,p.y*4.7);
  float orbit=length(ring);
  if(r>1.||p.y<0.){
    float rays=noise(vec2(orbit*96.,2.));
    float rings=smoothstep(1.17,1.2,orbit)*(1.-smoothstep(1.7,1.9,orbit));
    if(index<1.5) {
      color+=base*exp(-abs(orbit-1.46)*140.);
      vec2 moon=p-vec2(cos(rotation*5.)*1.46,sin(rotation*5.)*1.46/4.7);
      color+=vec3(1.,.49,.49)*(.08/(.012+length(moon)*length(moon)*90.));
    } else if(index<2.5) color+=rings*(.07+.75*rays)*mix(base,vec3(1.),.17);
  }
  return color;
}

void main(){
  vec2 uv=gl_FragCoord.xy/viewport;
  float aspect=viewport.x/viewport.y;
  float c=max(0.,chapter);
  float index=floor(c+.5);
  float d=c-index;
  float travel=smoothstep(.08,.5,abs(d));
  float direction=mod(index,2.)*2.-1.;
  bool phone=aspect<1.06;
  vec2 center=phone? vec2(.5,.691):vec2(.5-.191*direction,.53);
  center.x+=.16*direction*travel;
  center+=cursor*.011;
  float size=phone?min(.237*aspect,.145):min(.166*aspect,.251);
  vec2 v=(uv-center)*vec2(aspect,1.);
  vec2 p=turn(.31+.34*sin(index*4.)+.21*d+cursor.x*.032)*v/(size*(1.+travel*2.6));
  float r=length(p);
  vec2 st=(uv-.5)*vec2(aspect,1.);
  vec2 field=st+cursor*.017+vec2(.15*c,.09*c);
  if(index==0.)field-=v*.8/max(r*r,.8);
  float band=abs(st.y-.32*st.x+.15);
  float milky=fog(field*vec2(4.,7.))*exp(-band*3.);
  vec3 sky=vec3(.008,.012,.028)+vec3(.16,.23,.39)*milky*milky;
  sky+=stars(field,88.,.15)*.67 + stars(field,27.,.13);
  if(index==0.) sky*=smoothstep(1.02,1.17,r);
  else if(index<4.)sky*=smoothstep(.99,1.,r);
  vec3 col=sky;
  if(index==0.)col+=eclipse(p);
  else if(index<4.)col+=planet(p,index);
  else if(index==4.)col+=eclipse(turn(-.85)*p)*vec3(.32,.78,1.35);
  col=1.-exp(-col*1.34);
  if(!phone){
    float edge=direction>0.?1.-uv.x:uv.x;
    col*=.078+.922*smoothstep(.356,.582,edge);
  }
  col+=.041*(hash(gl_FragCoord.xy)-.5);
  col*=1.-.58*smoothstep(.24,.8,length(uv-.5));
  col*=1.-.9*smoothstep(.38,.5,abs(d));
  pixel=vec4(col,1.);
}
