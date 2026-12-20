import * as T from 'three'
// Integrate density through a volume in local space. Render its back faces
// so the density stays continuous when the observer enters the smoke.
export function smokeVolume() {
  return new T.Mesh(
    new T.IcosahedronGeometry(4.26, 3),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      uniforms: { age: { value: 0 } },
      vertexShader: `varying vec3 point;
 varying vec3 origin;
 void main(){
 point=position;
 origin=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
      fragmentShader: `varying vec3 point;
 varying vec3 origin;
 uniform float age;
 float hash(vec3 p){
 p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z);
 }
 float noise3(vec3 p){
 vec3 cell=floor(p),v=fract(p);
 v=v*v*(3.-2.*v);
 vec3 a=vec3(1.,0.,0.);
 return mix(mix(mix(hash(cell),hash(cell+a),v.x),mix(hash(cell+a.yxy),hash(cell+a.xxy),v.x),v.y),
 mix(mix(hash(cell+a.yyx),hash(cell+a.xyx),v.x),mix(hash(cell+a.yxx),hash(cell+1.),v.x),v.y),v.z);
 }
 void main(){
 vec3 ray=normalize(point-origin);
 float center=dot(ray,-origin);
 float h=length(origin+center*ray);
 float span=sqrt(max(0.,18.1-h*h));
 float start=max(0.,center-span);
 float stepSize=(center+span-start)/13.;
 float total=0.;
 vec3 col=vec3(0.);
 for(int i=0;i<13;i++){
 vec3 p=origin+ray*(start+stepSize*(float(i)+.45));
 vec3 uv=p*1.13-vec3(age*.065,age*.18,0.);
 float n=.65*noise3(uv)+.25*noise3(uv*2.71)+.1*noise3(uv*6.43);
 float density=(1.-smoothstep(2.15,4.24,length(p)+(.5-n)*1.72))*stepSize*2.2;
 float amount=(1.-total)*(1.-exp(-density));
 col+=amount*mix(vec3(.063,.071,.084),vec3(.54,.52,.47),clamp(.03+n*.87+p.y*.106,0.,1.));
 total+=amount;
 if(total>.995)break;
 }
 gl_FragColor=vec4(col/max(.001,total),total);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  )
}
