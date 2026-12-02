import './style.css';
import { hydrate } from './domain.js';
import { Board } from './board.js';
import { attachTerrain,addFreePlacement,resetFreePlacements,ensurePhysicalMask } from './free-placement.js';
import {guessScore} from './guessing.js';
import {planDetections} from './detection.js';
import {simDuration,planningDuration} from './search-simulation.js';
import {RESPONSE_ASSUMPTIONS,responseOperation,responseAt,responseEvents,incidentClock} from './response.js';
import {exhibitResult,visitorIdentification} from './exhibit-result.js';
import {isLandscapeTablet} from './viewport-layout.js';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const show=(s,on=true)=>{(typeof s==='string'?$(s):s).hidden=!on;};
const state={phase:'loading',player:[],ai:[],shown:[],round:0,activeTeam:'you',timer:null,deadline:0,briefTimer:null};
let data,art,post,youBoard,aresBoard,aiPlan,toastTimer;
const asset = path => `${import.meta.env.BASE_URL}${path}`;
const image = src => new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error(`Unable to load ${src}`));im.src=src;});
function announce(text){$('#announcer').textContent=text;}
function toast(text,invalid=false){const el=$('#toast');el.textContent=text;show(el);el.classList.remove('shake');if(invalid){void el.offsetWidth;el.classList.add('shake');}clearTimeout(toastTimer);toastTimer=setTimeout(()=>show(el,false),2700);announce(text);}

$('#comparison').addEventListener('input',e=>$('.compare').style.setProperty('--split',`${e.target.value}%`));
$('#about-button').addEventListener('click',()=>$('#about').showModal());
$('#close-about').addEventListener('click',()=>$('#about').close());
$('#about').addEventListener('click',e=>{if(e.target===$('#about')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
$('#reload-button').addEventListener('click',()=>location.reload());
$('.brand').addEventListener('click',e=>{e.preventDefault();if(['play','reveal','search'].includes(state.phase)){toast('Finish this round to return to the start.');return;}home();});
$('#play-button').addEventListener('click',brief);
$('#again-button').addEventListener('click',brief);
$('#comparison-again').addEventListener('click',brief);
$('#map-again-button').addEventListener('click',brief);
$('#comparison-map').addEventListener('click',()=>{$('#final-comparison').close();$('#comparison-reopen').focus();});
$('#comparison-reopen').addEventListener('click',showComparison);
$('#tour-next').addEventListener('click',()=>state.tourStep<2?tour(state.tourStep+1):start());
$('#timeline-play').addEventListener('click',()=>{state.searchTouched=true;state.searchPlaying?pauseSearch():playSearch();});
$('#timeline-finish').addEventListener('click',()=>{state.searchTouched=true;pauseSearch();renderSearch(state.arrivalMinutes);finishSearch();});
$('#timeline-slider').addEventListener('input',e=>{state.searchTouched=true;pauseSearch();renderSearch(Number(e.target.value));if(Number(e.target.value)>=state.arrivalMinutes)finishSearch();});
$('#deploy-button').addEventListener('click',deploy);
$('#arrival-window').addEventListener('change',()=>{state.arrivalMinutes=Number($('#arrival-window').value);incidentStatus(0);});
$('#truth-toggle').addEventListener('click',()=>{state.showTruth=!state.showTruth;renderSearch(state.minute);});
$$('[data-zoom]').forEach(button=>button.addEventListener('click',()=>{const board=button.dataset.map==='you'?youBoard:aresBoard;if(!board)return;if(button.dataset.zoom==='home')board.fit();else board.zoomBy(button.dataset.zoom==='in'?1.4:1/1.4);}));
$$('[data-tab]').forEach(b=>b.addEventListener('click',()=>switchTeam(b.dataset.tab)));
window.addEventListener('resize',layout);
window.visualViewport?.addEventListener('resize',layout);
function configureViewport(){
  const root=document.documentElement,vv=window.visualViewport;
  root.classList.toggle('tablet-landscape',isLandscapeTablet(innerWidth,innerHeight,matchMedia('(pointer: coarse)').matches));
  root.style.setProperty('--app-height',`${vv&&vv.scale===1?vv.height:innerHeight}px`);
}
const singleMap=()=>innerWidth<1280||document.documentElement.classList.contains('tablet-landscape');
configureViewport();

function home(){if(!data)return;state.phase='intro';show('#intro');show('#game',false);show('#clock',false);$('#mission-text').textContent='Ready locally. Acting early.';$('#play-button').focus();}
function brief(){
  if(!data)return;
  clearInterval(state.timer);clearInterval(state.briefTimer);cancelAnimationFrame(state.searchFrame);state.searchPlaying=false;state.round++;
  $('#about').close();$('#final-comparison').close();prepareRound();state.phase='orientation';tour(0);
}
function prepareRound(){
  resetFreePlacements(data);state.player=[];state.ai=[];state.shown=[];state.schedules=null;state.operation=null;state.arrivalMinutes=Number($('#arrival-window').value);state.showTruth=true;state.inspectNote=null;state.wasArrived=false;state.intelKey='';$('#announcer').textContent='';
  show('#intro',false);show('#game');show('#equipment',false);show('#results',false);show('#ares-panel',false);show('#mobile-tabs',false);show('#clock',false);show('#gain',false);show('#again-button',false);show('#search-timeline',false);show('#inspect-buttons',false);show('#reveal-legend',false);show('#response-briefing',false);show('#intelligence',false);show('#truth-controls',false);show('#incident-strip');
  $('#game').classList.remove('reveal','comparison-finished');show('#comparison-toolbar',false);$$('.panel-heading').forEach(el=>show(el,false));show('.placement-hint');
  $('#mission-text').textContent='Guess where people might be';$('#clock').classList.remove('urgent');
  if(!youBoard){
    youBoard=new Board($('#you-map'),data,post,art,{kind:'guesses',place,remove,toast,inspect:site=>inspect('you',site)});
    aresBoard=new Board($('#ares-map'),data,post,art,{toast,inspect:site=>inspect('ares',site)});
  }
  youBoard.interactive=false;aresBoard.interactive=false;youBoard.counts=null;aresBoard.counts=null;
  for(const board of [youBoard,aresBoard]){board.maskImages.clear();board.flight=null;board.showHazard=true;board.showPeople=false;board.detected=null;board.response=null;board.showHubs=false;}
  youBoard.setSites([]);aresBoard.setSites([]);youBoard.selected=aresBoard.selected=-1;youBoard.fit();aresBoard.fit();
  youBoard.resize();youBoard.cursor=[...youBoard.center];slots();
}
function tour(step){
  state.tourStep=step;$('#game').classList.add('is-tour');show('#mission-tour');show('.placement-hint',false);show('#event-context',step===0);
  const stages=[
    ['1 OF 3 · THE DISASTER','A landslide cut through this valley.','Follow the orange scar through Mundakkai and Chooralmala. An alert goes out. NDRF is mobilising; people’s locations are still unknown.','See local readiness'],
    ['2 OF 3 · ALREADY NEARBY','ARES is already here.','Units are cached locally at a panchayat, police station and hospital. Nearby responders can activate ARES while specialist teams are travelling. The hub locations shown are illustrative.','Make your guesses'],
    ['3 OF 3 · YOUR MISSION','You plan NDRF’s manual search.','Mark five circles where you think stranded people might be. People are hidden in uneven groups. Compare your manual identifications with ARES in this scripted exhibition challenge.','Start 45-second round']
  ],copy=stages[step];
  $('#tour-step').textContent=copy[0];$('#tour-title').textContent=copy[1];$('#tour-copy').textContent=copy[2];$('#tour-next').textContent=copy[3];
  show('#hub-key',step===1);show('#arrival-setting',step===2);
  $('#mission-text').textContent=step===0?'An alert. A response window.':step===1?'Locally available. Activated early.':'Your guesses first. ARES scouts next.';
  $('#legend-people').hidden=true;youBoard.showPeople=false;youBoard.showHubs=aresBoard.showHubs=step>=1;
  if(document.documentElement.classList.contains('tablet-landscape'))step===1?youBoard.fit():youBoard.fill();
  incidentStatus(0);$('#tour-next').focus({preventScroll:true});
}
function incidentStatus(minute,snapshot){
  $('#incident-clock').textContent=incidentClock(minute);
  $('#local-status').textContent=!snapshot?'ARES stationed locally':snapshot.arrived?'ARES briefing ready':snapshot.activated?'Local ARES scouting':'Local activation in progress';
  $('#local-detail').textContent=!snapshot?'Illustrative panchayat · police · hospital hubs':`${snapshot.airborne} / 5 scanning · ${snapshot.count} detected · ${snapshot.access.length} candidate access points`;
  $('#arrival-status').textContent=snapshot?.arrived?'NDRF arrival · briefing handover':'NDRF en route';
  $('#arrival-countdown').textContent=snapshot?.arrived?`T+${state.arrivalMinutes} min · simulated arrival`:`${Math.ceil(state.arrivalMinutes-minute)} min to arrival · assumed`;
  $('#incident-strip').classList.toggle('arrived',!!snapshot?.arrived);
}

function start(){
  if(state.phase!=='orientation')return;
  state.phase='play';youBoard.interactive=true;youBoard.showPeople=aresBoard.showPeople=false;
  $('#game').classList.remove('is-tour');show('#mission-tour',false);show('#equipment');show('#clock');show('.placement-hint');
  $('#mission-text').textContent='Where might people be before help arrives?';youBoard.showHubs=true;incidentStatus(0);$('#local-detail').textContent='Make guesses · incident replay starts next';
  if(youBoard.flight){youBoard.zoom=youBoard.flight.zoom;youBoard.center=[...youBoard.flight.center];youBoard.flight=null;youBoard.clampCenter();}
  youBoard.resize();youBoard.fill();youBoard.cursor=[...youBoard.center];
  state.planningStarted=performance.now();state.deadline=state.planningStarted+45000;updateClock();state.timer=setInterval(updateClock,100);
  $('#you-map').focus({preventScroll:true});announce('Round started. Five guess circles and 45 seconds.');
}
function updateClock(){if(state.phase!=='play')return;const seconds=Math.max(0,Math.ceil((state.deadline-performance.now())/1000));$('#clock strong').textContent=`00:${String(seconds).padStart(2,'0')}`;$('#clock').classList.toggle('urgent',seconds<=10);if(seconds===0)deploy();}
function place(x,y,old){
  if(state.phase!=='play')return;
  if(performance.now()>=state.deadline){deploy();return;}
  if(old==null&&state.player.length>=5){toast('All five guesses are placed. Drag a circle to move it, or lock your guesses.');return;}
  const site=addFreePlacement(data,x,y);
  if(old!==null&&old!==undefined){state.player[state.player.indexOf(old)]=site;announce('Guess moved.');}
  else {state.player.push(site);announce(`Guess ${state.player.length} placed. ${5-state.player.length} remaining.`);}
  youBoard.setSites(state.player);slots();
}
function remove(site){if(state.phase!=='play')return;if(performance.now()>=state.deadline){deploy();return;}state.player=state.player.filter(s=>s!==site);youBoard.setSites(state.player);slots();announce(`Guess removed. ${5-state.player.length} available.`);}
function slots(){
  $('#fleet-count').textContent=`${state.player.length} / 5`;
  const container=$('#slots');container.replaceChildren();
  for(let i=0;i<5;i++){
    const b=document.createElement('button');b.className=`slot guess-slot ${i<state.player.length?'placed':''}`;b.setAttribute('aria-label',i<state.player.length?`Remove guess ${i+1}`:`Guess ${i+1} available. Focus map to place.`);
    const art=document.createElement('span');art.className='slot-art';art.setAttribute('aria-hidden','true');b.append(art);
    const n=document.createElement('span');n.className='slot-number';n.textContent=i+1;b.append(n);
    if(i<state.player.length){const check=document.createElement('span');check.className='slot-check';check.textContent='×';b.append(check);}
    b.addEventListener('click',()=>{if(i<state.player.length)remove(state.player[i]);else $('#you-map').focus();});container.append(b);
  }
}
async function deploy(){
  if(state.phase!=='play')return;
  clearInterval(state.timer);state.phase='reveal';const round=state.round;
  state.humanPlanningSeconds=(Math.min(performance.now(),state.deadline)-state.planningStarted)/1000;
  youBoard.interactive=false;youBoard.keyboard=false;youBoard.pointer=null;
  aiPlan=planDetections(data,state.player);state.ai=aiPlan.steps.map(s=>s.site);state.shown=[...state.ai];
  state.guesses=guessScore(data,state.player);state.operation=responseOperation(data,state.ai);state.schedules={ares:state.operation.times};
  state.visitor=visitorIdentification(state.guesses,responseAt(state.operation,state.arrivalMinutes,state.arrivalMinutes).count);
  $('#game').classList.add('reveal');show('#equipment',false);show('#results');show('#ares-panel');show('#clock',false);show('#event-context',false);show('.placement-hint',false);$$('.panel-heading').forEach(el=>show(el));
  $('#timing').textContent=`Measured on this device: your guessing ${planningDuration(state.humanPlanningSeconds)} · ARES planning ${planningDuration(aiPlan.ms/1000)} (computation only)`;
  $('#timeline-slider').max=state.arrivalMinutes;
  for(const board of [youBoard,aresBoard]){board.showHubs=true;board.selected=-1;board.fill();}
  aresBoard.setSites(state.ai);state.activeTeam=singleMap()?'ares':'you';layout();
  show('#search-timeline');show('#response-briefing');show('#intelligence');show('#reveal-legend');
  state.phase='search';state.searchTouched=false;state.showTruth=true;state.intelKey='';
  $('#result-title').setAttribute('tabindex','-1');$('#result-title').focus({preventScroll:true});
  renderSearch(0);announce('Guesses locked. Local responders activate pre-positioned ARES while NDRF is en route. Incident times are simulated.');
  await delay(900);if(state.round!==round||state.phase!=='search'||state.searchTouched)return;playSearch();
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?100:ms));
function renderSearch(minute){
  state.minute=Math.max(0,Math.min(state.arrivalMinutes,minute));
  const snapshot=responseAt(state.operation,state.minute,state.arrivalMinutes),arrived=snapshot.arrived,revealTruth=arrived&&state.showTruth;
  if(state.wasArrived&&!arrived){state.inspectNote=null;youBoard.selected=aresBoard.selected=-1;}
  state.wasArrived=arrived;
  if(!arrived){$('#game').classList.remove('comparison-finished');show('#comparison-toolbar',false);}
  $('#timeline-slider').value=state.minute;$('#timeline-clock').textContent=`${incidentClock(state.minute)} / ${state.arrivalMinutes} min`;
  const guesses=state.visitor;youBoard.detected=guesses.found;aresBoard.detected=snapshot.found;
  youBoard.showPeople=arrived;aresBoard.showPeople=true;
  for(const board of [youBoard,aresBoard])board.response={minute:state.minute,operation:state.operation,snapshot,revealTruth};
  $('#you-percent').textContent=arrived?`${guesses.count} identified`:'Guesses locked';
  $('#you-score').textContent=arrived?String(guesses.count):'—';
  $('#you-people').textContent=arrived?`${guesses.missed} unidentified · scripted manual-search budget`:`${state.player.length} guessed areas · scored when the full scenario is revealed`;
  $('#you-bar').style.width=arrived?`${guesses.cov*100}%`:'0%';
  $('#ares-percent').textContent=`${snapshot.count} detected`;
  $('#ares-score').textContent=String(snapshot.count);
  $('#manual-map-summary').textContent=String(guesses.count);$('#ares-map-summary').textContent=String(snapshot.count);
  $('#ares-people').textContent=arrived?`${snapshot.count} detected before arrival · ${snapshot.missed} undetected`:'Modelled detections logged while NDRF is en route';
  $('#ares-bar').style.width=`${snapshot.count/data.people.n*100}%`;
  $('#brief-first').textContent=snapshot.first==null?'Pending':`T+${simDuration(snapshot.first)}`;
  $('#brief-access').textContent=String(snapshot.access.length);
  $('#brief-lead').textContent=snapshot.first==null?'Pending':`${Math.max(0,Math.floor(state.arrivalMinutes-snapshot.first))} min`;
  $('#result-title').textContent=arrived?'NDRF arrives with a starting picture.':'ARES is building the arrival briefing.';
  $('#mission-text').textContent=arrived?'Local intelligence, ready for arriving teams.':'Local ARES scouts while NDRF is en route.';
  $('#xray-note').textContent=state.inspectNote||(arrived?`${revealTruth?'Full scenario revealed':'Undiscovered people hidden'}: blue = your identified people; green = ARES detected before arrival. Select a circle or balloon to inspect.`:'Only ARES detections are visible. Your guesses stay locked until arrival. Candidate paths come from map analysis and require ground checks.');
  show('#truth-controls',arrived);show('#inspect-buttons',arrived);show('#again-button',arrived);
  $('#truth-toggle').textContent=state.showTruth?'Hide undiscovered people':'Reveal full scenario';$('#truth-toggle').setAttribute('aria-pressed',String(state.showTruth));
  $('.truth-controls span').textContent=state.showTruth?'Full fixed scenario revealed for comparison':'Showing ARES detections and your identified people';
  $('#reveal-legend').classList.toggle('truth-visible',arrived);
  incidentStatus(state.minute,snapshot);renderIntelligence(snapshot);
}
function renderIntelligence(snapshot){
  const events=responseEvents(state.operation,state.minute,state.arrivalMinutes),key=JSON.stringify([events,snapshot.priorities,snapshot.access.map(a=>a.id),snapshot.arrived]);if(key===state.intelKey)return;state.intelKey=key;
  $('#feed-title').textContent=snapshot.arrived?'Briefing handover log':'Local response log';
  $('#intel-feed').replaceChildren(...events.map(event=>{const li=document.createElement('li'),time=document.createElement('time'),span=document.createElement('span');time.textContent=incidentClock(event.minute);span.textContent=event.text;li.append(time,span);return li;}));
  const priorities=$('#priority-list');priorities.replaceChildren();
  if(!snapshot.priorities.length)priorities.textContent='Waiting for first detections';
  snapshot.priorities.forEach((priority,i)=>{const b=document.createElement('button');b.className='intel-item';b.textContent=`P${i+1} · Zone ${state.ai.indexOf(priority.site)+1} · ${priority.count} ${priority.count===1?'person':'people'}`;b.addEventListener('click',()=>focusIntelligence(priority.site));priorities.append(b);});
  const access=$('#access-list');access.replaceChildren();if(!snapshot.access.length)access.textContent='Archived roads and scar under review';
  for(const point of snapshot.access){const b=document.createElement('button');b.className='intel-item access-item';b.textContent=`${point.id} · ${point.hubId} approach · ${(point.length/1000).toFixed(1)} km`;b.setAttribute('aria-label',`Inspect candidate access ${point.id}`);b.addEventListener('click',()=>{switchTeam('ares');aresBoard.selected=-1;aresBoard.covering=aresBoard.overviewing=false;aresBoard.center=[...point.point];aresBoard.zoom=3;aresBoard.clampCenter();mapNote(`${point.id}: connected ${point.road} approach from ${point.hubId}. Archived road sections intersecting the scar buffer are excluded. Candidate entry / exit only; surface, bridges and actual passability need ground verification.`);});access.append(b);}
  if(snapshot.arrived)inspectionButtons();
}
function mapNote(text){state.inspectNote=text;$('#xray-note').textContent=text;announce(text);}
function focusIntelligence(site){switchTeam('ares');aresBoard.selected=-1;aresBoard.covering=aresBoard.overviewing=false;aresBoard.center=[...data.sites[site]];aresBoard.zoom=4;aresBoard.clampCenter();mapNote('Priority search area from unique modelled detections. Priority reflects people located, not medical triage.');}
function pauseSearch(){state.searchPlaying=false;cancelAnimationFrame(state.searchFrame);$('#timeline-play').textContent='Play scouting';}
function playSearch(){
  if(!state.operation||state.searchPlaying)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){renderSearch(state.arrivalMinutes);finishSearch();return;}
  if(state.minute>=state.arrivalMinutes){state.inspectNote=null;renderSearch(0);youBoard.fill();aresBoard.fill();}
  state.phase='search';state.searchPlaying=true;$('#timeline-play').textContent='Pause';const from=state.minute,start=performance.now(),round=state.round;
  const frame=now=>{if(!state.searchPlaying||state.round!==round)return;renderSearch(Math.min(state.arrivalMinutes,from+(now-start)/1000*state.arrivalMinutes/RESPONSE_ASSUMPTIONS.animationSeconds));if(state.minute>=state.arrivalMinutes){finishSearch();return;}state.searchFrame=requestAnimationFrame(frame);};
  state.searchFrame=requestAnimationFrame(frame);
}
function finishSearch(){
  pauseSearch();state.phase='result';show('#again-button');$('#timeline-play').textContent='Replay scouting';
  $('#game').classList.add('comparison-finished');show('#comparison-toolbar');layout();showComparison();
}
function showComparison(){
  const result=exhibitResult(state.guesses.count,state.operation,state.arrivalMinutes);
  $('#manual-final-people').textContent=result.manualCount;
  $('#ares-final-people').textContent=result.aresCount;
  if(!$('#final-comparison').open)$('#final-comparison').showModal();
  announce(`Scripted exhibition comparison. You / NDRF: ${result.manualCount} people identified. ARES: ${result.aresCount} people detected. The map markers and result use the same counts. The exhibit fixes the ARES advantage.`);
}

function layout(){
  configureViewport();
  if(!youBoard||!$('#game').offsetWidth)return;
  const reveal=['reveal','search','result'].includes(state.phase),mobile=singleMap();
  show('#mobile-tabs',reveal&&mobile);
  $('#you-panel').classList.toggle('mobile-visible',!reveal||state.activeTeam==='you');$('#ares-panel').classList.toggle('mobile-visible',state.activeTeam==='ares');
  $$('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===state.activeTeam));
  requestAnimationFrame(()=>{youBoard.resize();aresBoard.resize();});
}
function switchTeam(team){state.activeTeam=team;layout();}
function inspectionButtons(){
  const container=$('#inspect-buttons');container.replaceChildren();
  for(const [team,label,set] of [['you','Guesses',state.player],['ares','ARES',state.shown]]){
    const group=document.createElement('div');group.className='inspect-group';const span=document.createElement('span');span.textContent=label;group.append(span);
    set.forEach((site,i)=>{const b=document.createElement('button');b.textContent=i+1;b.setAttribute('aria-label',`Inspect ${label} ${team==='you'?'circle':'balloon'} ${i+1}`);b.setAttribute('aria-pressed',String((team==='you'?youBoard:aresBoard).selected===site));b.addEventListener('click',()=>inspect(team,site));group.append(b);});
    container.append(group);
  }
}
function inspect(team,site){
  if(site===undefined||state.minute<state.arrivalMinutes||!['search','result'].includes(state.phase))return;
  const board=team==='you'?youBoard:aresBoard,other=team==='you'?aresBoard:youBoard;
  board.selected=board.selected===site?-1:site;other.selected=-1;switchTeam(team);inspectionButtons();
  if(board.selected<0){mapNote('Selection closed. Select a guess circle or ARES balloon.');return;}
  board.covering=board.overviewing=false;board.center=[...data.sites[site]];board.zoom=Math.max(board.zoom,4);
  if(team==='you'){
    const count=guessScore(data,[site]).count;
    mapNote(`Guess ${board.set.indexOf(site)+1}: ${count} stranded people are inside this circle. Blue markers show the subset identified within the scripted manual-search budget. Your total is ${state.visitor.count}, matching the final result.`);return;
  }
  ensurePhysicalMask(data,site);
  const counts=data.reasons[site],total=counts.slice(0,5).reduce((a,b)=>a+b,0),clear=counts[0]/total;
  const reason=counts.slice(1).reduce((best,v,i,a)=>v>a[best-1]?i+1:best,1);
  const messages={1:'Terrain blocks the view behind nearby ridges.',2:'Camera detection falls below the model’s threshold.',3:'The modelled radio link is too weak in parts of this footprint.',4:'Higher ground narrows the camera footprint.'};
  const msg=clear>.98?'The fine-grid samples show little obstruction inside this nominal footprint.':messages[reason];
  const person=team==='you'?'Your':'ARES';
  mapNote(`${person} balloon ${board.set.indexOf(site)+1}: ${msg} This zone can detect ${data.peopleSp[site].c.length} fixed scenario people under the model. Dark shading marks physical limits; the ring is the nominal footprint.`);
}

async function boot(){
  try{
    window.ARES={};await import('../engine/core.js');await import('../engine/model.js');
    const response=await fetch(asset('data/wayanad.json'));if(!response.ok)throw new Error(`Map data returned HTTP ${response.status}`);
    const raw=await response.json();data=hydrate(raw);
    const terrainResponse=await fetch(asset('data/terrain.b64.txt'));if(!terrainResponse.ok)throw new Error('Terrain could not load.');
    const terrainBytes=Uint8Array.from(atob((await terrainResponse.text()).trim()),c=>c.charCodeAt(0));
    await attachTerrain(data,terrainBytes);
    [post,art]=await Promise.all([image(asset('data/s2_post.jpg')),image(asset('art/ares.webp')),image(asset('data/s2_pre.jpg'))]);
    state.phase='intro';$('#play-button').disabled=false;$('#play-button').textContent='PLAY THE CHALLENGE';
  }catch(error){console.error(error);$('#error-message').textContent=error.message;show('#load-error');}
}
boot();
