const deck=document.querySelector('.deck')
const caption=document.querySelector('.controls strong')
const [previous,toggle,next]=document.querySelectorAll('.controls button')
const projects=[...document.querySelectorAll('.project')]
const cards=projects.map(project=>{
  const link=document.createElement('a')
  link.href=project.href
  link.target='_blank'
  link.rel='noopener'
  const img=project.querySelector('img').cloneNode()
  img.loading='eager'
  link.append(img)
  deck.append(link)
  return link
})
let current=0, timer
function show(step){
  current=(current+step+cards.length)%cards.length
  cards.forEach((card,i)=>{
    card.dataset.layer=(i-current+cards.length)%cards.length
    card.inert=i!==current
  })
  const number=document.createElement('small')
  number.textContent='0'+(current+1)+' / 0'+cards.length
  caption.replaceChildren(number,projects[current].querySelector('h3').textContent.trim())
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let paused=reduced.matches
function playback(stop){
  paused=stop
  clearInterval(timer)
  document.body.classList.toggle('still',paused)
  toggle.setAttribute('aria-label',paused?'Play animation':'Pause animation')
  caption.setAttribute('aria-live',paused?'polite':'off')
  if(!paused) timer=setInterval(()=>{
    if(!document.hidden && !deck.matches(':hover,:focus-within')) show(1)
  },5500)
}
toggle.onclick=()=>playback(!paused)
previous.onclick=()=>{show(-1);playback(true)}
next.onclick=()=>{show(1);playback(true)}
reduced.onchange=()=>playback(reduced.matches)
show(0)
playback(paused)
const sky=document.createElement('div')
sky.className='sky'
sky.setAttribute('aria-hidden','true')
for(let i=0;i<105;i++){
  const star=document.createElement('b')
  star.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*6+'s'
  sky.append(star)
}
document.body.prepend(sky)

const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting){
      entry.target.classList.add('arrived')
      reveal.unobserve(entry.target)
    }
  }
})
document.querySelectorAll('.project,.split>div,footer h2,section h2').forEach(el=>reveal.observe(el))
