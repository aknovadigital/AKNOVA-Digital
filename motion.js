const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const button = document.querySelector('button')
const {sin, cos, PI, hypot} = Math
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let paused = reduced.matches, visible = false, time = 0, last = 0
let x = 0, y = 0, targetX = 0, targetY = 0

// Project circular sections of a trefoil, painting the far side first.
function draw(){
  const a = .36 + x + .24*sin(time), b = .34 + y + .32*cos(time*.7)
  function point(t){
    const u = sin(t)+2*sin(2*t), v = cos(t)-2*cos(2*t), w = -sin(3*t)
    const h = v*cos(b)-w*sin(b)
    return [u*cos(a)-h*sin(a),u*sin(a)+h*cos(a),v*sin(b)+w*cos(b)]
  }
  const size = canvas.width
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,size,size)
  ctx.translate(size*.5,size*.51)
  ctx.scale(size/8,size/8)
  const rings = []
  for(let j=0;j<360;j++){
    const t = (j+time*4)*PI/180
    const [u,v,w] = point(t)
    const [l,m,n] = point(t+.001)
    const radius = .78+.12*sin(3*t+time)
    rings.push({u,v,w,radius,angle:Math.atan2(m-v,l-u),ratio:Math.abs(n-w)/hypot(l-u,m-v,n-w)})
  }
  ctx.fillStyle='#0b1007'
  ctx.lineWidth=.014
  for(const r of rings.sort((a,b)=>a.w-b.w)){
    ctx.beginPath()
    ctx.ellipse(r.u,r.v,r.radius*r.ratio,r.radius,r.angle,0,2*PI)
    ctx.fill()
    ctx.strokeStyle='hsl(80 100% '+(54+15*r.w)+'%)'
    ctx.stroke()
  }
}
function frame(now){
  if(paused || !visible) return
  if(now-last>30){
    time+=Math.min(now-last,60)*.00055
    last=now
    x+=(targetX-x)*.08
    y+=(targetY-y)*.08
    draw()
  }
  requestAnimationFrame(frame)
}
function playback(stop){
  paused=stop
  button.textContent=''
  button.setAttribute('aria-label',paused?'Play animation':'Pause animation')
  if(!paused && visible) requestAnimationFrame(frame)
}
button.onclick=()=>playback(!paused)
reduced.onchange=()=>playback(reduced.matches)
playback(paused)
canvas.onpointermove=e=>{
  targetX=(e.offsetX/canvas.clientWidth-.5)*.8
  targetY=(e.offsetY/canvas.clientHeight-.5)*.8
}
canvas.onpointerleave=()=>{targetX=targetY=0}
new ResizeObserver(()=>{
  canvas.width=canvas.height=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2))
  draw()
}).observe(canvas)
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible) requestAnimationFrame(frame)
}).observe(canvas)
