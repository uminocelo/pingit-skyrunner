const $=sel=>document.querySelector(sel)
const ctx=$('canvas').getContext('2d')
ctx.scale(2,2)
const controls=[...document.querySelectorAll('[data-item]')]
const icon=['⇈','♢','↑','❄','»','★']
const names=['DOUBLE STORED','FLIGHT STORED','DASH STORED','ISLAND FROZEN','SPEED UP','SUPER JUMP']
const keys=new Set(), touches=new Map()
const compact=matchMedia('(max-width:760px),(max-height:600px)')
$('details').open=!compact.matches
$('#life').innerHTML=palette.map((color,i)=>'<span><i style="background:'+color+'"></i>'+lifetime[i]+'s</span>').join('')
let state=createGame(), mode='ready', best=0, clock=0, elapsed=0, previous=0, notice='', until=0
const bestKey=window.pingitProfile?"pingoBest:"+window.pingitProfile.saveKey:"pingoBest"
try{best=Number(localStorage[bestKey])||0}catch{}
const score=()=>Math.floor(state.top/10)
function change(next){
  keys.clear()
  touches.clear()
  mode=next
  if(next==='over'){
    best=Math.max(best,score())
    try{localStorage[bestKey]=best}catch{}
  }
  $('#overlay').hidden=next==='play'
  $('#message').textContent=next==='over'?'Climb ended · '+score()+' m':next==='paused'?'Paused':''
  $('#start').textContent=next==='paused'?'Resume ▸':next==='over'?'Retry ↻':'Start climb ▸'
  $('#pause').disabled=next!=='play'
  if(next==='play' && compact.matches) $('details').open=false
}
function start(){
  if(mode==='over'){state=createGame();until=0}
  change('play')
  $('#start').blur()
}
$('#start').onclick=start
$('#pause').onclick=()=>change('paused')
function activate(i){
  if(mode==='play' && use(state,i)){
    notice=['DOUBLE','FLIGHT','DASH'][i]
    until=clock+.65
  }
}
controls.forEach((b,i)=>b.onclick=()=>activate(i))
for(const b of document.querySelectorAll('[data-dir]')){
  b.onpointerdown=e=>{
    b.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,Number(b.dataset.dir))
  }
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>touches.delete(e.pointerId)
}
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const k=e.code
  if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k)){
    e.preventDefault()
    keys.add(k)
  }
  if(e.repeat)return
  if(k==='Space'){
    e.preventDefault()
    if(mode!=='play')start()
  }
  if(k==='KeyP'||k==='Escape'){
    if(mode==='play')change('paused')
    else if(mode==='paused')start()
  }
  if(/^Digit[123]$/.test(k))activate(Number(k.at(-1))-1)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{if(mode==='play')change('paused')})
function direction(){
  const t=[...touches.values()]
  return Number(keys.has('KeyD')||keys.has('ArrowRight')||t.includes(1))-
    Number(keys.has('KeyA')||keys.has('ArrowLeft')||t.includes(-1))
}
if(location.search.includes('test'))window.__controlsTest={
  get state(){return state},direction,get mode(){return mode}
}
const sky=ctx.createLinearGradient(0,0,0,600)
sky.addColorStop(0,'#06091c')
sky.addColorStop(.58,'#142451')
sky.addColorStop(1,'#3b3667')
const stars=Array.from({length:135},()=>[Math.random()*400,Math.random()*600,Math.random()*3])
const body=new Path2D('M5 4h3v3h3v3h10V7h3V4h3v10h2v6h-3v2h-3v2h-4v-2h-6v2H9v-2H6v-2H3v-6h2z')
function rect(x,y,w,h,color){
  ctx.fillStyle=color
  ctx.fillRect(Math.round(x),Math.round(y),w,h)
}
function label(text,x,y,color='#fff',size=14){
  ctx.fillStyle=color
  ctx.font='bold '+size+'px monospace'
  ctx.textAlign='center'
  ctx.fillText(text,Math.round(x),Math.round(y))
}
function background(camera){
  rect(0,0,400,600,sky)
  for(const [x,y,z] of stars){
    const py=(y+camera*(.04+z*.04))%600
    ctx.globalAlpha=.6+.36*Math.sin(clock*2+x)
    rect(x,py,2,2,'#cdeaff')
    if(z>2.85){rect(x-2,py,6,2,'white');rect(x,py-2,2,6,'white')}
  }
  ctx.globalAlpha=1
  // A striped, slowly orbiting pixel planet.
  const cy=90+40*Math.sin(camera/800)
  for(let i=-10;i<=10;i++){
    const r=4*Math.round(Math.sqrt(105-i*i))
    rect(320-r,cy+4*i,2*r,4,i<0?'#494180':'#35346a')
  }
  for(let i=0;i<18;i++)rect(251+i*8,cy+22-i*3,9,5,'#71669d')
  for(let i=0;i<12;i++){
    const x=(i*137+clock*(4+i%3))%560-100
    const y=(i*97+camera*.24)%680-40
    rect(x,y,96,6,'#809ada20');rect(x+18,y-7,58,7,'#809ada20')
    rect(x+32,y-15,26,8,'#809ada20')
  }
}
function island(p,y){
  const x=p.x-p.w/2,c=palette[p.color]
  const frozen=p.life===Infinity
  ctx.globalAlpha=p.life!==null&&p.life<.55?.65+.3*Math.sin(clock*34):1
  for(let i=0;i<p.w;i+=4){
    const depth=8+4*Math.floor(Math.sin(Math.PI*i/p.w)*4+Math.sin(i+p.y)*1.6)
    rect(x+i,y+5,4,depth,'#0a1125')
    rect(x+i,y+6,4,depth*.58,i%12?'#263351':'#354362')
    rect(x+i,y+6,4,depth*.3,c+'88')
  }
  rect(x,y,p.w,7,c)
  rect(x,y,p.w,2,'#ffffff85')
  if(frozen){
    rect(x,y,p.w,7,'#acfbff')
    label('❄',p.x,y+18)
  }else if(p.life!==null){
    rect(x,y+3,p.w,3,'#07090c')
    rect(x,y+3,p.w*p.life/lifetime[p.color],3,'white')
  }
  ctx.globalAlpha=1
  if(p.item>=0){
    const b=y-25+Math.sin(clock*4+p.y)*3
    const tint=p.item<3?'#6afffa':'#ffdf63'
    rect(p.x-13,b-13,26,26,tint)
    rect(p.x-11,b-11,22,22,'#080d20')
    label(icon[p.item],p.x,b+6,tint,18)
  }
}
function player(x,y){
  if(state.flight||state.dash||state.v>650){
    for(let i=0;i<9;i++)rect(x-9+i%3*7,y+i*6,5,7,palette[i%7])
  }
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  ctx.rotate(direction()*.1)
  ctx.scale(1.2,1.2)
  ctx.translate(-16,-24)
  ctx.fillStyle='#22c7c7'
  ctx.strokeStyle='#04101b'
  ctx.lineWidth=2
  ctx.stroke(body);ctx.fill(body)
  rect(8,13,16,6,'#07090c')
  for(const eye of [11,19])rect(eye+direction(),14,2,3,'white')
  ctx.restore()
}
function draw(){
  const camera=Math.max(0,state.top-160)
  const screen=y=>524+camera-y
  background(camera)
  for(const p of state.islands) island(p,screen(p.y))
  for(const offset of [-400,0,400])player(state.x+offset,screen(state.y))
  if(clock<until)label(notice,200,32,'#ffdf63')
  if(state.speed)label('» '+Math.ceil(state.speed*dt)+'s',34,32)
  if(state.flight)label('♢ '+(state.flight*dt).toFixed(1)+'s',355,32)
  $('#score').textContent=score()+' m'
  $('#best').textContent='BEST '+Math.max(best,score())+' m'
  controls.forEach((b,i)=>{
    b.disabled=mode!=='play'||!state.bag[i]||!!(state.flight||state.dash)
    b.querySelector('span').textContent=state.bag[i]
  })
}
function frame(time){
  elapsed+=Math.min((time-previous)/1000,.1)
  previous=time
  while(elapsed>=dt){
    elapsed-=dt
    if(mode==='play'){
      clock+=dt
      tick(state,direction())
      if(state.hit>=0 && state.hit!==null){notice=names[state.hit];until=clock+1}
      if(state.dead)change('over')
    }
  }
  draw()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
