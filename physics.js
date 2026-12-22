// World units increase upward. pinmon's y is the bottom of his feet.
const palette = ['#c9c9c9','#22c7c7','#3347d6','#2dbd4f','#d8c21a','#c53fc5','#d23a3a']
const lifetime = [8,6,5,4,3,2,1]
const height = 132, gravity = 1320, dt = 1/120
const launch = multiple => Math.sqrt(2 * gravity * height * multiple)
const wrap = x => (x + 400) % 400
const distance = (x,y) => Math.abs(wrap(x-y+200)-200)
function createGame(){
  const s = {x:200,y:0,v:launch(1),top:0,bag:[0,0,0],flight:0,dash:0,speed:0,
    islands:[{x:200,y:0,w:148,color:1,life:6,item:-1}],row:0,pickup:0}
  generate(s)
  return s
}
function generate(s){
  while(s.islands.at(-1).y < s.top + 650){
    const prev=s.islands.at(-1), n=++s.row
    const difficulty=Math.min(n/60,1)
    const w=n%8===0 ? 32 : 4*Math.round(27-Math.random()*11-7*difficulty)
    const y=prev.y+78+Math.floor(Math.random()*(20+18*difficulty))
    const offset=(n===1 ? 100 : 68+Math.random()*60)*(Math.random()<.5?-1:1)
    // Keep each ledge intact at the edges and within one jump of its predecessor.
    let x=prev.x+offset
    if(x<w/2 || x>400-w/2) x=prev.x-offset
    const item=n%3===1 ? [0,3,1,4,2,5][s.pickup++%6] : -1
    s.islands.push({x,y,w,color:(n*3+1)%7,item,life:null})
  }
}
function use(s,i){
  if(!s.bag[i] || s.dash || s.flight || s.dead) return false
  s.bag[i]--
  if(i===0) s.v=launch(2)
  if(i===1) s.flight=360
  if(i===2) s.dash=36
  return true
}
function land(s,p){
  s.y=p.y
  s.v=launch(p.item===5?5:1)
  p.life ??= lifetime[p.color]
  if(p.item===3) p.life=Infinity
  if(p.item===4) s.speed=720
  if(p.item>=0 && p.item<3) s.bag[p.item]++
  s.hit=p.item
  p.item=-1
}
function tick(s,dir){
  s.hit=null
  s.x=wrap(s.x+dir*(s.speed?360:245)*dt)
  if(s.speed) s.speed--
  for(const p of s.islands) if(p.life!=null) p.life-=dt
  s.islands=s.islands.filter(p=>(p.life===null || p.life>0) && p.y>s.top-450)
  const before=s.y
  if(s.flight || s.dash){
    s.y+=(s.flight?260:1320)*dt
    if(s.flight) s.flight--
    else s.dash--
    s.v=0
  }else{
    s.y+=s.v*dt-gravity*dt*dt/2
    s.v-=gravity*dt
    if(s.v<0){
      for(let i=s.islands.length-1;i>=0;i--){
        const p=s.islands[i]
        if(before>=p.y && s.y<=p.y && distance(s.x,p.x)<p.w/2+10){
          land(s,p)
          break
        }
      }
    }
  }
  s.top=Math.max(s.top,s.y)
  generate(s)
  s.dead=s.y<s.top-395
}
if(typeof module!=='undefined') module.exports={createGame,tick,use,land,dt,height,lifetime}
