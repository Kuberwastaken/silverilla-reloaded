// The same triangles drive physics, the map and the painted terrain.
import * as T from 'three'

export function randomStream(seed) {
  let n = seed >>> 0
  return () => {
    n = (n + 0x6d2b79f5) | 0
    let t = Math.imul(n ^ n >>> 15, n | 1)
    t ^= t + Math.imul(t ^ t >>> 7, t | 61)
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

const { sin, cos, hypot, atan2, floor, abs, min, max, PI } = Math
const clamp = t => max(0, min(1, t))
const smooth = (lo, hi, value) => {
  const t = clamp((value - lo) / (hi - lo))
  return t*t*(3 - 2*t)
}

function grainTexture(rand) {
  const s = 64, pixels = new Uint8Array(s*s*4)
  for (let i=0; i<pixels.length; i+=4) {
    const v = rand() < .09 ? 180 + rand()*58 : 233 + rand()*22
    pixels.set([v,v,v,255], i)
  }
  const tex = new T.DataTexture(pixels, s, s)
  tex.generateMipmaps = true
  tex.minFilter = T.NearestMipmapLinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

const palettes = {
  meadow: [0x92cb43, 0x73b93e, 0xabd74d],
  jungle: [0x57ab46, 0x3e953b, 0x7ebf42],
  swamp: [0x679f59, 0x519055, 0x87ac51],
  desert: [0xffc26d, 0xeb9c55, 0xffdb87],
  beach: [0xffe69b, 0xffd986, 0xffeab1],
  water: [0x69ccac, 0x4eb2a7, 0x64c0ac],
  basalt: [0x5e5067, 0x363447, 0x957074],
  lava: [0xff6816, 0xff2c0e, 0xffdc3a]
}
for (const palette of Object.values(palettes))
  for (const i in palette) palette[i] = new T.Color(palette[i])

export function buildLand(root, seed) {
  const rand = randomStream(seed), phase = () => rand()*2*PI
  const a = phase(), b = phase(), c = phase(), d = phase()
  const volcano = { x: -16 + floor(17*rand()), z: -45 + floor(10*rand()), y: 27+rand()*4 }
  const side=sin(c+b)>0 ? 1 : -1
  const lake = {x: side*(30 + rand()*10), z: -8 + rand()*33}
  const desert = {x: side*(-45 + rand()*14), z: -7 + rand()*37}
  const arms = Array.from({length: 5}, (_,i) => i * 2*PI/5 + rand()*.5 + .12)
  // Always expose one dramatic cascade on the southern flank.
  arms[1]=Math.atan2(47-volcano.z,-volcano.x)+.26*cos(a)
  const channels = [26, 34, 50, 38, 23].map(n => n + rand()*5)

  function surface(x,z) {
    const angle = atan2(z,x)
    const coast = 82 + 5*sin(3*angle+a) + 4*cos(5*angle+b) + 2*sin(9*angle+c)
      + sin(x*.67+d)*cos(z*.44+a)
    const shore = coast - hypot(x,z)
    if (shore < -3) return [-3,'water']

    const wiggle = sin(.18*x+b) * cos(.21*z+c) + .6*cos(.36*z+a) + .28*sin(.72*x+.39*z+d)
    const dry = hypot(x-desert.x, (z-desert.z)*.87) + 2*wiggle
    const lagoon = hypot((x-lake.x)*.84, z-lake.z) + wiggle
    const ridge = .45*sin(.24*x+c)*cos(.17*z+d) + .55*sin(.086*z+a) + .65*cos(.1*x-.09*z+b)
    const hill = smooth(8,38,shore) * smooth(5,28,abs(x)+.28*abs(z-29))
    let h = 1.55 + hill*(1.5 + ridge + 1.45*sin(.13*x+d)*cos(z*.09+b)
      + 4*smooth(.44,1.4,ridge)) + .18*wiggle
    // Keep a broad sightline across the central plain from the south.
    h = max(.65, h)
    let region = shore < 10 + 2*wiggle ? 'beach'
      : dry < 26 ? 'desert' : lagoon < 25 ? 'swamp'
        : z + 8*wiggle < -5 || abs(x) > 29 ? 'jungle' : 'meadow'
    if (region === 'desert') h += 1.35 * smooth(27,18,dry) * (.9 + sin(.25*x+.21*z))
    const bank = smooth(9,19,lagoon)
    h = h*bank - 1.5*(1-bank)
    h = min(h, shore*.22 + .12*wiggle + .06*sin(x*.73 + z*.92))
    const vx = x-volcano.x, vz = z-volcano.z, dist = hypot(vx,vz), theta = atan2(vz,vx)
    const flank = dist + clamp((dist-4)/14) * (1.4*cos(6*theta+a)+1.3*sin(9*theta+b)+wiggle)
    let melt = dist < 4.9
    for (let i=0; i<arms.length && !melt; i++) {
      const delta = theta - arms[i] + .11*sin(dist*.43+i) + .06*cos(dist*.73)
      if (dist<channels[i] && cos(delta) > 0 && abs(sin(delta)*dist) < 1.22+.32*sin(dist*.7)) melt = true
    }
    if (dist < 38) {
      const summit = volcano.y + .92*sin(4*theta+a) + .66*cos(7*theta+d)
      const cone = summit * (1-smooth(1,30,flank)) + .32*wiggle
      h = max(h, cone)
      if (dist < 4.9) h = min(h, volcano.y - 4.2 + max(0,dist-3.4)*1.55)
      if (flank < 26+wiggle || h>10) region = 'basalt'
    }
    if (melt) {
      region = 'lava'
      h -= .19
    }
    if (h<0) region = 'water'
    return [h,region]
  }

  const R=98, S=2*R+1
  const heights = new Float32Array(S*S), regions = []
  for (let z=-R; z<=R; z++) for (let x=-R; x<=R; x++) {
    const [y,type] = surface(x,z)
    heights[regions.length] = y
    regions.push(type)
  }
  function height(x,z) {
    if (abs(x)>=R || abs(z)>=R) return -3
    const u = floor(x), v = floor(z), i = (v+R)*S + u+R
    const tx=x-u, tz=z-v
    if (tx+tz<=1) return heights[i]*(1-tx-tz) + heights[i+1]*tx + heights[i+S]*tz
    return heights[i+S+1]*(tx+tz-1) + heights[i+S]*(1-tx) + heights[i+1]*(1-tz)
  }
  function molten(i,j,k) {
    return (regions[i]==='lava')+(regions[j]==='lava')+(regions[k]==='lava') >= 2
  }
  function biome(x,z) {
    if (height(x,z) < 0) return 'water'
    const type = regions[(Math.round(z)+R)*S + Math.round(x)+R]
    const u=floor(x),v=floor(z),i=(v+R)*S+u+R
    if (molten(i+1,i+S,(x-u)+(z-v)<=1 ? i : i+S+1)) return 'lava'
    return type==='lava' ? 'basalt' : type === 'water' ? 'beach' : type
  }

  const indices=[], lava=[], pos=[], rgb=[], uv=[], color=new T.Color()
  const lavaIndices = new Map()
  for (let i=0; i<heights.length; i++) {
    const x=i%S-R, z=floor(i/S)-R, y=heights[i]
    const type = regions[i]
    const palette = palettes[type === 'lava' ? 'basalt' : type]
    const shade = .55*sin(x*.3+z*.13+a) + .4*cos(z*.37+b)*sin(x*.18+d) + rand()*.8-.4
    color.copy(palette[0]).lerp(palette[shade<0 ? 1 : 2], clamp(abs(shade)))
    if (type==='basalt') {
      color.lerp(palette[1], clamp(y/30))
      if(regions[i-1]==='lava' || regions[i+1]==='lava' || regions[i-S]==='lava' || regions[i+S]==='lava')
        color.lerp(palettes.lava[0], .25)
    }
    if (type==='lava') color.lerp(palettes.lava[1],.38)
    if (abs(y)<.6 && type!=='basalt') color.lerp(palettes.beach[1], .68)
    pos.push(x,y,z)
    rgb.push(color.r,color.g,color.b)
    uv.push(.15*x,.15*z+.09*y)
  }
  function magma(i) {
    if (!lavaIndices.has(i)) {
      const v = pos.length/3
      const hot = palettes.lava
      color.copy(hot[0]).lerp(hot[rand()>.45 ? 1 : 2], rand())
      pos.push(...pos.slice(i*3,i*3+3))
      rgb.push(color.r,color.g,color.b)
      uv.push(...uv.slice(i*2,i*2+2))
      lavaIndices.set(i,v)
    }
    return lavaIndices.get(i)
  }
  function triangle(i,j,k) {
    if (max(heights[i],heights[j],heights[k]) < -1.86) return
    if (molten(i,j,k))
      lava.push(magma(i),magma(j),magma(k))
    else indices.push(i,j,k)
  }
  for (let i=0; i<heights.length-S; i++) if (i%S<S-1) {
    triangle(i,i+S,i+1)
    triangle(i+1,i+S,i+S+1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices.concat(lava))
  geometry.addGroup(0,indices.length,0)
  geometry.addGroup(indices.length,lava.length,1)
  geometry.computeVertexNormals()
  const rock = new T.MeshLambertMaterial({vertexColors:true,map:grainTexture(rand),flatShading:true})
  const hot = new T.MeshBasicMaterial({vertexColors:true,map:grainTexture(rand)})
  const terrain = new T.Mesh(geometry,[rock,hot])
  terrain.receiveShadow = true
  root.add(terrain)
  // A small removable contact shadow grounds props even without shadow maps.
  // Multiplicative colors let overlapping trees be felled in any order.
  function shade(x,z,radius,strength,remove=false) {
    const att=geometry.attributes.color
    for(let a=floor(x-radius);a<=x+radius;a++) for(let b=floor(z-radius);b<=z+radius;b++) {
      const d2=(a-x)**2+(b-z)**2
      if(d2>=radius**2) continue
      const i=(b+R)*S+a+R
      const v=1-strength*(1-d2/(radius**2))**2
      const k=remove?1/v:v
      att.setXYZ(i,att.getX(i)*k,att.getY(i)*k,att.getZ(i)*k)
    }
    att.needsUpdate=true
  }
  return {height,biome,volcano,lake,desert,shade,spawn:{x:0,z:47}, updateMagma(t) {
    hot.map.offset.y=t*.14
    hot.map.offset.x=Math.sin(t)*.18
    hot.color.setScalar(1.35+.28*sin(3*t))
  }}
}
