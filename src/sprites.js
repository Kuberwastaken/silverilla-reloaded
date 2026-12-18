// Hand-painted palettes. Rows describe the actual pixels, each SVG path
// groups horizontal runs of one colour so the HUD can scale without filtering.
const palette = {
  k: '151326',
  j: '272339',
  i: '393449',
  h: '50475d',
  g: '716780',
  f: '9995ad',
  e: 'c0c4d4',
  d: 'e6eafb',
  w: 'ffffff',
  a: '482132',
  b: '7c3325',
  c: 'ae4b2a',
  m: 'd87534',
  n: 'f49d48',
  o: 'ffcc76',
  p: 'ffe6ae',
  q: 'fff7d9',
  R: '7b1435',
  r: 'b01e3c',
  s: 'ed2a3e',
  t: 'ff6248',
  u: 'ff9e84',
  y: 'ffb518',
  Y: 'ffe03f',
  X: 'fff285',
  v: 'ffeeb4',
  L: '183e3c',
  l: '247246',
  G: '55b540',
  A: 'b1e742',
  B: '224777',
  C: '468dac',
  D: '7ac9e7',
  E: 'c0f9fc',
  T: '00eac7',
  P: '582e92',
  J: '9460ec',
  K: 'eba9ff',
}
const mirror = (source) =>
  source
    .trim()
    .split('\n')
    .map((line) => line + [...line].reverse().join(''))
    .join('\n')
const art = {
  pack: mirror(`
.....oo
....nkk
..pnnnn
.pommcc
.nncbbb
.nnnnnn
.nckkkk
.ckmnon
.cmnnnn
.cmcbYY
.cmmbym
.cmmccc
.bccbbb
..baaaa`),
  leap: mirror(`
......w
.....ww
....wwq
...wwqq
..wwqqq
.wwqqqq
weeewqq
dddDwqq
....wqq
....wee
....EDD
....DCB
..qq...
.oo..YE
.....DD`),
  rush: `
...EE.....ww
....EE.....ww
.....EE.....ww
..D...EE.....wE
.......ED.....EE
.TTT....DD.....ED
.......DE.....EE
..E...DE.....wE
.....DE.....ww
....CE.....ww
...CD.....EE`,
  take: `
.......qq
....pq.qp.qp
....qp.po.po
....po.po.po.n
..q.pn.no.on.n
..pnononoonnnm
...pnononnnnnm
...onnoonnnnmc
....onnnnnnmmc
.....mmnnmmmc
.....cmmmmmcb
.....kaaaaak
.....ooYYnom
.....ccyybcb`,
  strike: `
ww...............ww
wEE.............EEw
.EEC...........DEE.
..EEC.........DEE..
...EEC.......DEE...
....EEC.....DEE....
.....EEC...DEE.....
......EEC.DEE......
.......EEDEE.......
........DEE........
.....Y.DEEEC.Y.....
....oyDEE.EECyo....
.....oYE...EYo.....
....maoy...yoam....
...mc..m...m..cm...
..Yo...........oY..
..mn...........nm..`,

  heart: mirror(`
..tttt..
.ttuuts.
ttqqtuss
tqqttsss
tqtsssss
tsssssss
.sssrsss
.srsssss
..rsssss
...rrsss
....rrrs
.....Rrr
......Rr
.......R`),
  gorilla: mirror(`
........ihhj
......hhhgih
.....ghgiihh
....ghiiiiij
...ghijjijik
..ghijhgghii
.hhiikihgghj
.iijjkkkihii
jhijjytkkkkh
ijjjksyrrkgg
ijhhiikkkhii
jjihghiihikk
.jjiihhhjkkj
.jjikhggghhh
..ijkkohhhii
..iikkppqppo
...jkqpkRkkk
...ikkokRrkk
....jkpkRrss
.....ikippop
......kjhggg
........ijjj`),
  man: `
.......bbba
......bcmbaa
.....abbcbaa
......aabaa
....bccbbbaaa
..acmbbcbbaaba
.abcbbbbaaaaaaa
abbbbaaaaaaaaaaa
bbaattttttssrsra
aattsssssrrrsrrrr..t
rsrrssssrrrrrRRRrsst
bbmnoonnnnnmmmcb.rr
abmnkkknnnnkkkcb..rs
mcmnwpkkmmkkpwmnc..r
ncmnopkkmnkkpnmoc
.cmttmnmmmmmttmc
..bsmnmcccmnmsb
..abmnbaaaamnba
...abbbpppbbba
...aabcbbcbbaa
....abbcbbbaa
.....aabbbaa
.......aaa`,
  rock: `
.......dddddd
.....ddwweeeefd
....dwwefeeeeffd
...eeeefgfeffggge
..eefgggeeeefgggfg
..dfgeeefffffghhgg
.dfeeffffgggffihggg
effffgghgggggfhhgggh
efgggfeffgggggihhhhh
fggffgggghggghhiiihh
ggggghhhggghhhijjiih
hggghhhhgghhhiiiiji
.hhhhhiiiiihhiiiij
..hhiiihhhhhiiijj
....hiiiiiijjjjj
.......jjjjjj`,
  wood: `
................pq
...............poqm
..............pnmcb
.............nnmcb
...........Gnnccb
........AAGmnccb
.......GGGnnccb
........Lnmccb
........pnmcb
.......pnncb
......onmcb
.....onncb
....onmcb
...onmcb
..onmcb
.onmcb
ppncb
qocb
.bb`,
  berry: `
..........bb...GGGGA
..AGGG...bb..GGAAGG
..GAAGG..bb.AGAGGGl
...GGGGl.bb.GGGGll
....llGGllblllll
..ttttssllbssstt
.tuuutttssssttsrs
tuqqttssssssssssr
tqwttssssssssssrr
tqttssssssssssrrr
tssssssssssssrrr..l
tssssrrsssssrrr..lGG
.sssssssrrrsr..llGGA
.sssrssssrrr.JJPlGG
..rssssrrrr.JKKJP.l
..rrssrrrrr.JwJPP.JJ
...rrssrrRr.JJPP.JKJP
....RrrrRR...PP..JJPB
...........JJJJP.PPB
..........JKJJPP
..........JJJPPB
...........PPPB`,
  sword: `
.................www
................wwdE
...............wwdDC
..............wwdDCB
.............wwdDCBD
............wwdDCBD
...........wwdDCBD
..........wwdDCBD
.........wwdDCBD
..ppy...wwdDCBD
..pYym.wwdDCBD
...yYymwdDCBD
....yYoDDCBD
.....mooyBD..y
.....akTEy..YY
....nckBTyYYYy
...nmba.YYyym
..cmbb...ymm
.ppbb
pYym
.Ym`,
  spear: `
...................www
.................wweed
...............wweedDe
..............weeeDCCf
.............wedeDCBC
.............eddDCBCg
............eddDCBCe
...........nddDCBCEe
..........nondCBCee
.........oonmncBee
.........tmnonm
........ontrmon
.......nmcrtsm
......nmcbsrssssst
.....nmcb..rssssr
....nmcb....rrR
...nmcb......R
..nmcb
.oncb
onmb
mcb
bb`,
  axe: `
......eewwwd
....ewwdeeeff..on
...dwdeeeffhh.nomc
..dwdeffggghhomncb
.dweffgghhiinmccb
dwefgghhhiibppon
wefggghhiiiipnmde
defghhiijjiionnffe
.eghhijjjikbmcggge
..ghijjkkonpbchhgf
...ijjk.ponmccihhg
....jk.nmcbonb.iih
......omccbonb..i
.....onmcb.baa
....onmcb
...onmcb
..mbccb
.nccbb
omcbb
mcb
cb`,
  torch: `
..........t
.........ts
.........tss
.....t..tyst..s
.....sttyyyt..st
....tsyyXyystyst
...tsyXXYXyyysst
..tssyXXXYXXysst
..tsyXXqXXYyyys
..tsyXqqqXyyysr
...syXXqXyyysr
...rsyyYyyysr
....rbbbcbbb
....poonnmmm
....mcbbbcca
.....mmooon
.....oncmcb
......ncmc
......nmbb
......nccb
......mcba
......bba`,
  boat: `
.........no
.........notttss
.........nmtssssts
.........nmrssrr
........wnmrr
.......qwnm.d
......qqwnm.ed
.....qpqwnm.eed
....qpqqwnm.eedd
...qqpqqwnm.eeddd
..qqpppqwnm.eeddde
..oooooonnm.fffffe
........bcb
onppppppppppppppppppno
.nmcmccnmmmcmnccmmcmn
.mbbbccmcccbcmbbcbccm
..cbbbbcbbbbbcbbbbbc
...ccbbbaaaaaaaabbb
.EEDDDDDDDDCEEDDDDDCE.
..CCCBBCCCCCBBBBCCBC`,
}
function paint(source) {
  const pixels = new Map(),
    rows = source.trim().split('\n')
  const size = Math.max(rows.length, ...rows.map((r) => r.length)) + 2
  const left = Math.floor((size - Math.max(...rows.map((r) => r.length))) / 2)
  const top = Math.floor((size - rows.length) / 2)
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '.') return
      const i = (y + top) * size + x + left
      pixels.set(i, c)
      for (const j of [i - 1, i + 1, i - size, i + size]) if (!pixels.has(j)) pixels.set(j, 'k')
    })
  )
  const paths = {}
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size;) {
      const i = y * size + x,
        c = pixels.get(i)
      if (!c) {
        x++
        continue
      }
      let n = 1
      while (x + n < size && pixels.get(i + n) === c) n++
      paths[c] = (paths[c] || '') + 'M' + x + ' ' + y + 'h' + n + 'v1h-' + n + 'Z'
      x += n
    }
  }
  return (
    '<svg aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 ' +
    size +
    ' ' +
    size +
    '">' +
    Object.entries(paths)
      .map(([c, d]) => '<path fill="#' + palette[c] + '" d="' + d + '"/>')
      .join('') +
    '</svg>'
  )
}
const atlas = Object.fromEntries(Object.entries(art).map(([key, value]) => [key, paint(value)]))
export const sprite = (kind) => atlas[kind] || ''
Object.assign(atlas, {
  iron: paint(`
.....ooooooo
....oqwwppppn
...opqqqqppomn
..nmnoooppomcn
.nmmmmmmmmmcbm
occccccccccbbb
.bbbbbbbbbbb`),
  bow: paint(`
......oc
.....nooccc
.....kb..bnmc
.....k.....nnm
.....k......onb
.....k.......nnc
.....k.......bbo
.....k.......qma
.....k.......bma
.....k.......qma
.....k.......bbo
.....k......onb
.....k.....nnb
.....k...cmmb
.....kbnnnb
.....nmc
......oc`),
  pickaxe: paint(`
....fedd
.......edf
........edg
........gewgc
.........fdmmg
........mcbgewg
.......mcb..hfdg
......mcb....hff
.....mcb......hf
....mcb........h
...mcb
..mcb
.mcb
.cb`),
  hand: paint(`
...nnoonnnoon
..onnmnnnncnmc
.onmnnmnmmcmcc
.onmmmcmcccbcc
.nnnooonbbbbb
.nnnnnnmmmmmc
.mmnmmcccccc
..mcccccbbb
..bmmcccbb
..ommmnnmm
..baaaaabb`),
  stone: paint(`
....deeeefeeeee
...defeeedddefe
..ddffffeefegfg
.deeefffgfgffgg
eeffeeefffeehhg
ffefggffggeghih
fggffggghhfhgih
ffgggghhgffhihj
eegghhgfghghiii
fgggfghhgfgiijj
gghhffhhgghiij
ggfghhhihgii
hhgghghihhi`),
})
function recolor(key, map) {
  return paint(art[key].replace(/[a-zA-Z]/g, (k) => map[k] || k))
}
atlas.woodSword = recolor('sword', {
  d: 'm',
  e: 'n',
  f: 'm',
  g: 'c',
  w: 'o',
  h: 'b',
  i: 'a',
  D: 'c',
  C: 'b',
  B: 'a',
  E: 'p',
  Y: 'c',
  y: 'm',
})
atlas.stoneSword = recolor('sword', {
  d: 'f',
  e: 'g',
  f: 'h',
  w: 'd',
  o: 'g',
  Y: 'e',
  y: 'g',
  D: 'g',
  C: 'h',
  B: 'i',
  E: 'e',
})
atlas.ironSword = atlas.sword
for (const kind of ['Bow', 'Sword', 'Axe']) {
  const src = atlas[kind.toLowerCase()]
  atlas['enchanted' + kind] = src.replace(/fill="#(\w{6})"/g, (_, hex) => {
    const rgb = parseInt(hex, 16)
    return (
      'fill="#' +
      (hex === '151326'
        ? '301345'
        : rgb >> 16 > 200
          ? '90fff8'
          : rgb >> 16 > 127
            ? 'c56bff'
            : rgb >> 16 > 75
              ? '803be7'
              : '472197') +
      '"'
    )
  })
}
atlas.berries = atlas.berry
atlas.book = paint(
  `
.ooppp.....pppoo.
.oppppo...oppppo.
mppqqqpobo pqqqppm
mpqmnnppbppnnmqpm
mpqqqqppbppqqqqpm
mpqmnnppbppnnmqpm
mpqqqqppbppqqqqpm
mpqmnnppbppnnmqpm
mopppppobopppppom
mnnnnppnbnppnnnnm
.bbbbmmmmmmmmbbb.
....bbbmbmbbb....`.replace(' ', '')
)
atlas.cup = paint(`
...XXXXXXXXXXX...
...YvvvvvvvYYy...
.yyYvYYYYYYYynyy.
yY.YvYYYYYYYyn.Yy
yY.YvYYYvYYYyn.Yy
.yyYvYYvvvYYynyy.
..nyvYYYvYYYynn..
...nnYYYYYYynn...
....nnnYYyynn....
......nYYyn......
.......Yyy.......
......oYYyn......
....occcccccn....
....cnYYYyync....
...cbbbbbbbbbc...`)
atlas.play = paint(`
kk
kggk
kffgjk
kfgggijk
kfgiihijkk
kfgiiiiiijk
kgiiiiijjjjkk
kgiiiijjjjjjkk
kgiiijjjjjkk
kiijjjjjkk
kijjjjkk
kjjjkk
kjkk
kk`)
atlas.planks = paint(`
...ppppppppppppp
..ponmnnooonnnob
.onnmmccmmnnnncb
ommbbbbbbbbbbbba
ccbaaaaaaaaaaaa
..oopnnnnnmnppm
.pnnccmmnmmmnnc
onmmbbbbbbbbba
ccaaaaaaaaaaaa
..ppppppppppppp
.pnmnmmnnccmnnm
onnmmcccccccccb
ccbbbbbbbbbbba
baaaaaaaaaaaa`)
