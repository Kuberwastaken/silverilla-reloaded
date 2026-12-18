import * as T from 'three'
import { paintedTile } from './worldTexture.js'

// Trace heat down the radial slope of the cone. Moving dark crust fragments
// overlay a second, faster current which remains white-hot in the middle.
export function makeLava(volcano) {
  const phase = { value: 0 }
  const material = new T.MeshBasicMaterial({ map: paintedTile('lava') })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = phase
    shader.uniforms.vent = { value: new T.Vector2(volcano.x, volcano.z) }
    shader.vertexShader =
      'varying vec3 surface; varying float bank;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      surface=position;
      bank=uv.x;
    `
      )
    shader.fragmentShader =
      `
      varying vec3 surface;
      varying float bank;
      uniform float time;
      uniform vec2 vent;
    ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 p=floor(surface*8.)*.125;
      vec2 offset=p.xz-vent;
      float radius=length(offset);
      float theta=atan(offset.y,offset.x+.0001)/6.283185;
      float slope=radius-.58*p.y;
      float t=slope-time*2.7;
      float stream=theta*6.+.025*sin(t*1.8);
      float pulse=sin(t*3.7+sin(theta*37.69911)*2.);
      vec3 heat=texture2D(map,vec2(stream,t*.065)).rgb;
      vec3 skin=texture2D(map,vec2(theta*8.+.1,(slope-time*1.23)*.114)).rgb;
      float flow=.56*heat.g+.24*skin.r+.16*pulse+.32*bank+.07*sin(3.2*time);
      float hot=smoothstep(.6,1.13,flow);
      vec3 magma=mix(vec3(1.,.026,.001),vec3(1.,.49,.006),hot);
      magma=mix(magma,vec3(1.,.90,.26),smoothstep(1.15,1.32,flow));
      float crust=1.-smoothstep(.46,.69,skin.g+bank*.41);
      magma=mix(magma,vec3(.23,.018,.013),crust*.85);
      diffuseColor.rgb=magma;
    `
      )
  }
  return {
    material,
    updateMagma(t) {
      phase.value = t
    },
  }
}

// Pixel embers rise above channels as well as inside the crater. Use a single
// animated point cloud instead of per-emitter particle systems or lights.
export function makeVents(root, sources) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(sources, 3))
  const time = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { time },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time;
      varying float alpha;
      void main(){
        float pattern=position.x*2.39+position.z*1.84;
        float t=fract(time*.53+pattern);
        vec3 origin=position;
        origin.y+=t*(1.45+.75*cos(pattern))+.14;
        origin.x+=t*.34*cos(time+pattern);
        origin.z+=t*.35*sin(time-pattern);
        vec4 view=viewMatrix*vec4(origin,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((42.+26.*sin(pattern))/max(1.,-view.z),1.,9.);
        alpha=(1.-t)*(1.-smoothstep(55.,105.,-view.z));
      }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        gl_FragColor=vec4(1.,.27,.036,alpha);
        #include <colorspace_fragment>
      }`,
  })
  const embers = new T.Points(geo, material)
  root.add(embers)
  return (t) => {
    time.value = t
  }
}
