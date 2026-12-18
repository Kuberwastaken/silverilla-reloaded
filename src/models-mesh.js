// Each articulated part is a single flat-shaded, vertex-painted buffer.
// Coordinates are metres, +Y is up, characters face +Z.
import * as T from 'three'

export const { sin, cos, PI, min, max } = Math
export const mix = (a,b,t) => a + (b-a)*t
export function ease(t,a,b) {
  const x = Math.max(0,Math.min(1,(t-a)/(b-a)))
  return x*x*(3-2*x)
}
export function group(parent,x=0,y=0,z=0) {
  const g = new T.Group()
  g.position.set(x,y,z)
  parent?.add(g)
  return g
}
export function tint(color,k) {
  return new T.Color(color).multiplyScalar(k)
}

const paint = new T.MeshStandardMaterial({vertexColors:true,roughness:0.88})
export function mesh(parent,geometry) {
  const m = new T.Mesh(geometry,paint)
  m.castShadow = true
  m.receiveShadow = true
  parent?.add(m)
  return m
}

// Paint boxes or clipped-corner solids, with optional tapered caps.
// Tint lower and inward-facing planes slightly darker for readability at distance.
export class Blocks {
  positions = []
  colors = []
  indices = []
  box(c,x,y,z,w,h,d,cut=0,rx=0,ry=0,rz=0) {
    const col = new T.Color(c)
    const e = new T.Euler(rx,ry,rz)
    const center = new T.Vector3(x,y,z)
    const a = w/2, b = h/2, l = d/2
    const p = Math.min(a,l)*cut
    const rim = cut
      ? [[-a+p,l],[a-p,l],[a,l-p],[a,-l+p],[a-p,-l],[-a+p,-l],[-a,-l+p],[-a,l-p]]
      : [[-a,l],[a,l],[a,-l],[-a,-l]]
    const ring = (height,k) => rim.map(([u,v]) => new T.Vector3(u*k,height,v*k).applyEuler(e).add(center))
    const face = (verts,light) => {
      const i = this.positions.length/3
      for(const v of verts) {
        this.positions.push(v.x,v.y,v.z)
        this.colors.push(col.r*light,col.g*light,col.b*light)
      }
      for(let j=1;j<verts.length-1;j++) this.indices.push(i,i+j,i+j+1)
    }
    const join = (lower,upper,brightness) => {
      for(let i=0; i<rim.length; i++) {
        const j = (i+1)%rim.length
        face([lower[i],lower[j],upper[j],upper[i]],brightness)
      }
    }
    const edge = Math.min(p*.52,b*.48)
    const bottom = ring(-b,1-cut*.32), top = ring(b,1-cut*.30)
    face([...bottom].reverse(),.68)
    face(top,1.14)
    const lo = ring(-b+edge,1), hi = ring(b-edge,1)
    if(cut) {
      join(bottom,lo,.82)
      join(hi,top,1.06)
    }
    join(lo,hi,1)
    return this
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
  build(parent) {
    return mesh(parent,this.geometry())
  }
}
