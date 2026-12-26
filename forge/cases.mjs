import {bench} from './bench.mjs'
const made=draw=>{const b=bench();return b.finish(draw(b)??{})}
const drum=(b,radius,height,segs)=>b.lathe([[radius,-height/2],[radius,height/2]],segs)
// Solids beside the script that builds them in Bob, both written by hand
export const twins={
 bored:{script:'cyl(0.5, 0.4, segs=48) | cut(cyl(0.18, 1, segs=32) | move(0.12, 0, 0))',
  recipe:made(b=>{b.part(b.cut(drum(b,500,400,48),b.set(drum(b,180,1000,32),[120,0,0])),0,{crease:0})})},
 plate:{script:'box(0.4, 0.3, 0.2) | bevel(vertical, 0.04, segs=3)',
  recipe:made(b=>{b.part(b.bevel(b.box(400,300,200),'vertical',40,3),1,{crease:0})})},
 cup:{script:'revolve([(0,0),(0.3,0),(0.34,0.2),(0.2,0.45),(0,0.45)], segs=40)',
  recipe:made(b=>{b.part(b.lathe([[0,0],[300,0],[340,200],[200,450],[0,450]],40),2,{crease:0})})},
 needle:{script:'box(0.5, 0.04, 0.04) | move(0.2, 0, 0) | rot(0, 0, 30) | move(0.1, 0.2, 0)',
  recipe:made(b=>{b.part(b.set(b.set(b.box(500,40,40),[200,0,0]),[100,200,0],0,0,300),3,{crease:0})})},
 tray:{script:'box(0.5, 0.5, 0.5) | shell(0.04)',
  recipe:made(b=>{b.part(b.shell(b.box(500,500,500),40,1),4,{crease:0})})},
 joined:{script:'cyl(0.3, 0.2, segs=32) | add(box(0.9, 0.12, 0.1)) | cut(cyl(0.08, 1, segs=16) | move(0.35, 0, 0))',
  recipe:made(b=>{b.part(b.cut(b.fuse(drum(b,300,200,32),b.box(900,120,100)),b.set(drum(b,80,1000,16),[350,0,0])),5,{crease:0})})}
}
// A pressure valve: a wheel that turns off centre, a needle, and a plunger that hangs on the wheel
const valve=turned=>made(b=>{
 const body=b.cut(drum(b,520,360,40),b.set(drum(b,300,300,32),[0,0,120]))
 const stem=b.set(drum(b,60,500,16),[340,-120,300]),rim=b.set(b.ring(190,34,32,8),[340,-120,520])
 const spoke=b.set(b.box(360,44,40),[340,-120,520]),pin=b.set(b.box(40,40,160),[450,-120,600])
 const hand=b.set(b.box(230,26,24),[95,0,20])
 const wheel=b.turn([340,-120,520],2,0,2700),low=b.turn([0,0,20],2,-1200,1200),push=b.slide([450,-120,600],2,0,90,wheel)
 const place=turned?a=>b.set(b.set(a,[-340,120,0]),[340,-120,0],0,0,2700):a=>a
 b.part(body,0);b.part(stem,15)
 b.part(place(b.fuse(rim,spoke)),3,{joint:turned?0:wheel})
 b.part(turned?b.set(place(pin),[0,0,90]):pin,1,{joint:turned?0:push})
 b.part(hand,10,{joint:low})
 return {tilt:320,yaw:-140,sway:160,lift:30}
})
export const witness=valve(false),posed=valve(true)
// One of every step, so that none is left without a run
export const steps={
 box:b=>b.box(600,400,300,30),lathe:b=>b.lathe([[300,-100],[380,0],[300,100]],24),slab:b=>b.slab([[0,0],[500,0],[250,400]],-60,60,15),
 ball:b=>b.ball(400,300,250),ring:b=>b.ring(400,90),tube:b=>b.tube([[-400,0,0],[0,200,100],[400,0,0]],70,{to:40,bends:4}),
 loop:b=>b.tube([[400,0,0],[0,400,0],[-400,0,0],[0,-400,0]],50,{bends:6,closed:1}),gear:b=>b.gear(12,380,480,-60,60,{soft:10}),star:b=>b.star(5,220,500,-60,60,15),
 coil:b=>b.coil(300,40,700,5),loft:b=>b.loft([[0,600,400,200],[300,300,300,900],[500,100,100,1000]]),pipe:b=>b.pipe(400,300,500),text:b=>b.text(500,120,1,8,6),
 cut:b=>b.cut(b.box(500,500,500),b.ball(300)),fuse:b=>b.fuse(b.box(500,300,300),b.ball(260)),meet:b=>b.meet(b.box(500,500,500),b.ball(320)),
 set:b=>b.set(b.box(500,100,100),[50,20,10],300,450,600),flip:b=>b.scale(b.loft([[0,600,400,0],[300,200,300,0]]),-700,900,1200),
 round:b=>b.round(b.set(b.box(200,120,120),[380,0,0]),7),row:b=>b.row(b.box(150,300,300),4,[220,0,0]),touching:b=>b.row(b.ball(200),3,[300,0,0]),
 shell:b=>b.shell(b.box(500,500,400),50,1),bevel:b=>b.bevel(b.box(500,400,300),'top',50,2),group:b=>b.group(b.box(200,200,200),b.set(b.ball(150),[400,0,0]))
}
export const each=Object.fromEntries(Object.entries(steps).map(([name,draw])=>[name,made(b=>{b.part(draw(b),0)})]))
export const all={...Object.fromEntries(Object.entries(twins).map(([name,{recipe}])=>['twin '+name,recipe])),witness,posed,...Object.fromEntries(Object.entries(each).map(([name,recipe])=>['step '+name,recipe]))}
