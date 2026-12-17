// Données de démonstration synthétiques, isolées du mode API.
const events = ['Singapour','Monza','Montréal','Suzuka','Melbourne','Monaco'];
const drivers = ['Lando Norris','Max Verstappen','Oscar Piastri','Charles Leclerc','George Russell','Carlos Sainz','Lewis Hamilton','Fernando Alonso','Yuki Tsunoda','Pierre Gasly','Alexander Albon','Lance Stroll'];
const teams = ['McLaren','Red Bull Racing','McLaren','Ferrari','Mercedes','Williams','Ferrari','Aston Martin','Red Bull Racing','Alpine','Williams','Aston Martin'];
const sessions = Array.from({length:12},(_,i)=>({
  sessionKey:9000+i,meetingKey:9000+i,year:2026-Math.floor(i/6),sessionType:'Race',
  startDateTime:(2026-Math.floor(i/6))+'-0'+(9-i%6)+'-12T12:00:00Z',weather:{trackTempAvg:33-i%6}
}));
function median(values){
 const a=[...values].sort((a,b)=>a-b);
 return (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2;
}
export function sample(path){
 if(path.includes('grand-prix'))return sessions.map((s,i)=>({...s,name:'Grand Prix • '+events[i%6]}));
 if(path.includes('?type='))return sessions;
 const k=Number(path.split('/').at(-2))-9000;
 if(!sessions[k])throw Error('Course de démonstration inconnue');
 const base=[98,81,75,93,84,76][k%6]+Math.floor(k/6), tours=Array.from({length:55},(_,i)=>i+1);
 const results=[],laps=[],q1=[],pilotes=[],stops=[];
 drivers.forEach((_,i)=>{
   const j=(i+k)%drivers.length, pilote=drivers[j],driverKey=pilote.toLowerCase().replaceAll(' ','-');
   const times=tours.map(t=>base+3-.057*t+.21*i+.46*Math.sin(t*1.2+i)+.22*Math.sin(t*13+i*3)+(t<5?5-t:0)+(t===32?1.2:0));
   times.forEach((lapTime,l)=>laps.push({driverKey,lapNumber:l+1,lapTime,isCleanLap:l>0}));
   const clean=times.slice(1),moyenne=clean.reduce((a,b)=>a+b)/clean.length;
   const meilleurTemps=Math.min(...clean);
   results.push({position:i+1,driverKey,teamName:teams[j],fastestLapTime:meilleurTemps,startPosition:(i+2)%12+1,numberOfLaps:55,gapToLeader:i*10.54});
   q1.push({pilote,driverKey,tours:54,mediane:median(clean),meilleurTemps,moyenne,ecartType:Math.sqrt(clean.reduce((a,b)=>a+(b-moyenne)**2,0)/54)});
   pilotes.push({pilote,driverKey,positions:tours.map(t=>1+(i+(t<10?2:t<25?1:t<38?3:0))%12)});
   stops.push({pilote,compares:1+i%3,gainMoyen:(3-i)/(1+i%3)});
 });
 if(path.endsWith('resultats'))return results;
 if(path.endsWith('tours'))return laps;
 const r=Math.sin(k+1)*.65;
 return {...sessions[k],circuit:events[k%6],updatedAt:sessions[k].startDateTime,qualite:{retenus:648},q1,q2:{r,n:648},
 q3:{tours:tours.slice(1).map(lapNumber=>({lapNumber,mediane:median(laps.filter(l=>l.lapNumber===lapNumber).map(l=>l.lapTime))}))},
 q4:['HARD','MEDIUM','SOFT'].map((pneu,i)=>({pneu,r:-.48+.26*i,parAge:tours.slice(0,42-i*10).map(tyreAge=>({tyreAge,median:base+2-.04*tyreAge+.38*i+.24*Math.sin(tyreAge+i)}))})),
 q5:{medianeC:33-k%6,r:r/3,groupes:['Plus froid','À la médiane','Plus chaud'].map((condition,i)=>({condition,tempsMedianSec:base+1.91+i*.354}))},
 q6:['tyreAge','trackTemperature','stSpeed','lapNumber'].map((facteur,i)=>({facteur,r:[-.3+r/2,r/3,r,-.6+r/4][i]})),
 q7:{arrets:24,compares:24,gains:4+k,pertes:17-k,sansChangement:3,pilotes:stops},classement:{tours,pilotes}};
}
