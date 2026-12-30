const $=id=>document.getElementById(id), audio=document.querySelector('audio'), dialog=document.querySelector('dialog')
const canvas=document.querySelector('canvas'),pen=canvas.getContext('2d'),body=document.body
const pad=n=>String(n).padStart(2,'0'), time=n=>Math.floor(n/60)+':'+pad(Math.floor(n%60))
let index=0,ctx,analyser,frame,opening=false,historyStack=[],armTimer
const active=id=>$(id).getAttribute('aria-pressed')==='true'
function icon(id,name,d,caption=''){
 const b=$(id)
 b.title=name
 b.setAttribute('aria-label',name)
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'+caption
}
icon('motion','Reducir movimiento','M3 12h2m3-5v10m4-14v18m4-14v10m4-5h1')
icon('shuffle','Aleatorio','M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3')
icon('repeat','Repetir canción','M4 11V8q0-3 3-3h13l-3-3m3 3-3 3m3 5v3q0 3-3 3H4l3 3m-3-3 3-3')
icon('prev','Anterior','M5 5v14M19 5 7 12l12 7z')
icon('next','Siguiente','M19 5v14M5 5l12 7-12 7z')
icon('queue','Ver las 26 canciones','M3 5h17M3 12h10M3 19h10M17 10l5 5-5 5z','26 canciones')
icon('closeList','Cerrar lista','M5 5l14 14M19 5 5 19')
for(let i=0;i<24;i++){
 const star=document.createElement('span')
 star.className='spark';star.textContent='✦';star.ariaHidden='true'
 star.style.cssText='--x:'+(i%2?Math.random()*6:41+Math.random()*58)+'%;--y:'+Math.random()*98+'%;font-size:'+(5+Math.random()*12)+'px;animation-delay:-'+Math.random()*5+'s'
 $('cover').append(star)
}
function reduce(on){
 body.classList.toggle('reduce',on)
 $('motion').setAttribute('aria-pressed',on)
 draw()
}
$('motion').onclick=()=>reduce(!active('motion'))
for(const id of ['shuffle','repeat'])$(id).onclick=()=>$(id).setAttribute('aria-pressed',!active(id))
function draw(){
 cancelAnimationFrame(frame)
 const live=analyser&&!audio.paused&&!active('motion')
 const bins=new Uint8Array(128)
 if(live)analyser.getByteFrequencyData(bins)
 pen.clearRect(0,0,720,74)
 for(let j=0;j<90;j++){
 const h=live?4+bins[Math.abs(45-j)*2]*.26:4
 pen.fillStyle=j%4?'#edc77f':'#fff1c4'
 pen.fillRect(j*8,37-h/2,4,h)
 }
 if(live)frame=requestAnimationFrame(draw)
}
reduce(matchMedia('(prefers-reduced-motion: reduce)').matches)
function start(){
 if(!ctx&&location.protocol!=='file:'&&window.AudioContext){
 try{
 ctx=new AudioContext()
 analyser=ctx.createAnalyser();analyser.fftSize=256
 const source=ctx.createMediaElementSource(audio)
 source.connect(ctx.destination);source.connect(analyser)
 }catch{analyser=null}
 }
 ctx?.resume().catch(()=>{})
 audio.play().catch(e=>{if(e.name!=='AbortError')$('error').textContent='Pulsa reproducir para escuchar la canción.'})
}
function sync(){
 const on=!audio.paused&&!audio.ended
 icon('play',on?'Pausar':'Reproducir',on?'M6 5h4v14H6zM14 5h4v14h-4z':'M6 4l14 8-14 8z')
 body.classList.toggle('playing',on)
 document.querySelector('.disc').setAttribute('aria-label',on?'Pausar disco':'Reproducir disco')
 $('hint').textContent=on?'Toca el disco para pausar o desliza la aguja':'Toca el disco para reproducir'
 draw()
}
audio.onplaying=sync
audio.onpause=sync
audio.onwaiting=()=>body.classList.remove('playing')
audio.onerror=()=>{$('error').textContent='No se pudo abrir esta pista. Prueba con la siguiente.';sync()}
function progress(){
 const total=audio.duration||tracks[index].seconds
 $('seek').max=total
 $('seek').value=audio.currentTime
 $('now').textContent=time(audio.currentTime)
 $('end').textContent=time(total)
 $('seek').setAttribute('aria-valuetext',time(audio.currentTime)+' de '+time(total))
 body.style.setProperty('--angle',23+audio.currentTime/total*18+'deg')
 const needle=document.querySelector('.arm')
 needle.setAttribute('aria-valuemax',Math.ceil(total))
 needle.setAttribute('aria-valuenow',Math.floor(audio.currentTime))
 needle.setAttribute('aria-valuetext',time(audio.currentTime))
}
audio.ontimeupdate=audio.ondurationchange=progress
$('seek').oninput=()=>{audio.currentTime=+$('seek').value;progress()}
function volume(){
 const silent=audio.muted||!audio.volume
 icon('mute',silent?'Activar sonido':'Silenciar','M3 9h4l5-5v16l-5-5H3z '+(silent?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14'))
 $('vol').value=silent?0:audio.volume
}
audio.volume=.8;volume()
$('vol').oninput=()=>{audio.muted=false;audio.volume=+$('vol').value;volume()}
$('mute').onclick=()=>{audio.muted=!audio.muted&&audio.volume>0;if(!audio.volume)audio.volume=.8;volume()}
function choose(n,remember=true){
 if(remember&&index!==n)historyStack.push(index)
 index=n
 const t=tracks[n]
 audio.pause()
 body.classList.remove('playing')
 clearTimeout(armTimer)
 const arm=document.querySelector('.arm')
 arm.style.transform='rotate(0deg)'
 armTimer=setTimeout(()=>arm.style.transform='',330)
 $('error').textContent=''
 $('number').textContent='PISTA '+pad(n+1)+' / 26'
 $('lt').textContent=$('song').textContent=t.title
 $('la').textContent=$('artist').textContent=t.artist
 Array.from($('list').children).forEach((b,i)=>b.setAttribute('aria-current',i===n))
 audio.src=t.src
 progress();start()
}
$('play').onclick=()=>audio.paused?start():audio.pause()
$('next').onclick=()=>choose((index+1+(active('shuffle')?Math.floor(Math.random()*25):0))%26)
$('prev').onclick=()=>choose(historyStack.pop()??(index+25)%26,false)
audio.onended=()=>active('repeat')?choose(index):$('next').click()
tracks.forEach((t,i)=>{
 const b=document.createElement('button')
 b.innerHTML=pad(i+1)+'<span><strong></strong><small></small></span>'+time(t.seconds)
 b.querySelector('strong').textContent=t.title;b.querySelector('small').textContent=t.artist
 b.onclick=()=>{dialog.close();choose(i)}
 $('list').append(b)
})
$('queue').onclick=()=>{dialog.showModal();$('list').children[index].scrollIntoView({block:'center'})}
$('closeList').onclick=()=>dialog.close()
$('openGift').onclick=()=>{
 if(opening)return
 opening=true;body.classList.add('opening')
 choose(index)
 setTimeout(()=>{
 $('cover').hidden=true;$('player').hidden=false;body.classList.remove('opening');opening=false
 $('play').focus({preventScroll:true});scrollTo(0,0)
 },active('motion')?0:1250)
}
$('home').onclick=()=>{
 if(opening)return
 audio.pause();$('cover').hidden=false;$('player').hidden=true;$('openGift').focus({preventScroll:true});scrollTo(0,0)
}
const disc=document.querySelector('.disc'),needle=document.querySelector('.arm')
disc.onclick=()=>$('play').click()
disc.onkeydown=e=>{
 if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)disc.click()}
}
function jump(to){
 if(!Number.isFinite(audio.duration))return
 audio.currentTime=Math.max(0,Math.min(audio.duration-.05,to))
 progress()
}
needle.onkeydown=e=>{
 const offset={ArrowLeft:-5,ArrowRight:5,ArrowUp:5,ArrowDown:-5,Home:-audio.duration,End:audio.duration}[e.key]
 if(offset!==undefined){e.preventDefault();jump(audio.currentTime+offset)}
}
needle.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 e.preventDefault()
 clearTimeout(armTimer);needle.style.transform=''
 needle.setPointerCapture(e.pointerId)
 const x=e.clientX,startAt=audio.currentTime
 const travel=disc.getBoundingClientRect().width*.19
 body.classList.add('dragging')
 needle.onpointermove=ev=>{
 if(ev.pointerId===e.pointerId)jump(startAt+(x-ev.clientX)*audio.duration/travel)
 }
 needle.onlostpointercapture=()=>{
 needle.onpointermove=null;body.classList.remove('dragging')
 }
}
$('scene').onclick=()=>$('openGift').click()
