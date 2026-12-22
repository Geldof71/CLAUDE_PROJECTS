'use strict';
// De vier plekken. Zonrichting: negatieve z betekent zon achter de golf (doorschijnend), positieve z frontaal licht.
const PLEKKEN=[
 {id:'peahi',jury:17000,naam:'Peʻahi',land:'Maui, Hawaï',tekst:'Passaatwind, turkoois water en een lange, eerlijke wand. De beste plek om te beginnen.',H:12,meter:12,moeilijk:1,peel:8.8,ritme:.16,chop:.16,mist:1,ruw:.85,streep:.55,
  zon:[.50,.60,-.62],zonC:[5.6,5.0,4.2],zen:[.075,.20,.50],hor:[.62,.80,.98],amb:[.52,.72,.95],cov:.50,cirr:.25,dark:.45,seed:3,haze:.00016,
  deep:[.008,.075,.115],scat:[.09,.66,.60],sig:[.42,.075,.10],expo:.72,soort:'groen',lp:[820,0,520],swell:3.2},
 {id:'teahupoo',naam:'Teahupoʻo',land:'Tahiti',tekst:'Dik, hol en messcherp. Wie hier de tube durft te zoeken, scoort het hoogst.',H:11,meter:11,moeilijk:2,peel:9.7,ritme:.24,chop:.07,mist:.8,ruw:.55,streep:.35,
  zon:[.66,.27,-.62],zonC:[6.4,4.0,2.15],zen:[.08,.17,.40],hor:[1.0,.70,.50],amb:[.60,.58,.70],cov:.52,cirr:.6,dark:.6,seed:8,haze:.00020,
  deep:[.006,.07,.095],scat:[.08,.60,.78],sig:[.40,.085,.09],expo:.80,soort:'tropen',lp:[1500,0,900],swell:2.2},
 {id:'mavericks',naam:'Mavericks',land:'Half Moon Bay, Californië',tekst:'Koud, grijs en zwaar. Secties klappen zonder waarschuwing dicht tussen de rotsen.',H:15,meter:15,moeilijk:3,peel:10.1,ritme:.32,chop:.26,mist:1.1,ruw:1.05,streep:.65,
  zon:[.35,.42,-.70],zonC:[1.5,1.5,1.45],zen:[.30,.37,.43],hor:[.62,.69,.73],amb:[.62,.70,.76],cov:.86,cirr:.3,dark:.75,seed:17,haze:.00085,
  deep:[.010,.052,.055],scat:[.12,.50,.40],sig:[.40,.10,.14],expo:.95,soort:'rots',lp:[1120,0,30],swell:4.2},
 {id:'nazare',naam:'Nazaré',land:'Praia do Norte, Portugal',tekst:'De grootste golf ter wereld bij avondlicht, onder de rode vuurtoren. Bobbels, wind en 24 meter water.',H:21,meter:24,moeilijk:4,peel:11.6,ritme:.26,chop:.34,mist:1.7,ruw:1.15,streep:.75,
  zon:[.74,.23,-.50],zonC:[7.0,3.9,1.75],zen:[.10,.17,.36],hor:[1.05,.68,.42],amb:[.62,.56,.62],cov:.46,cirr:.85,dark:.5,seed:23,haze:.00026,
  deep:[.010,.062,.075],scat:[.11,.50,.74],sig:[.36,.095,.095],expo:.78,soort:'kliff',lp:[1200,0,-90],swell:6.5}
];

// ---- licht: elke golf kan op een ander moment van de dag ----
const LICHT=[
 {id:'eigen',naam:'Standaard'},
 {id:'ochtend',naam:'Ochtend',zon:[.60,.20,-.66],zonC:[6.6,3.5,2.0],zen:[.13,.18,.42],hor:[1.0,.62,.56],amb:[.62,.54,.68],cov:.44,cirr:.9,dark:.45,haze:.0003,expo:.8},
 {id:'middag',naam:'Middag',zon:[.42,.78,-.46],zonC:[5.8,5.4,4.8],zen:[.05,.17,.50],hor:[.55,.76,.98],amb:[.50,.72,.98],cov:.40,cirr:.2,dark:.35,haze:.00014,expo:.7},
 {id:'avond',naam:'Avondrood',zon:[.78,.13,-.46],zonC:[7.4,2.7,.95],zen:[.12,.10,.30],hor:[1.05,.42,.26],amb:[.58,.42,.54],cov:.50,cirr:1,dark:.6,haze:.00026,expo:.86},
 {id:'maan',naam:'Maanlicht',zon:[.60,.42,-.60],zonC:[1.25,1.5,1.9],zen:[.010,.020,.052],hor:[.055,.085,.14],amb:[.085,.125,.20],cov:.42,cirr:.35,dark:.5,haze:.0002,expo:1.45,ster:1}];
const plekMet=(()=>{const c={};return(k,l)=>c[k+'_'+l]||(c[k+'_'+l]={...PLEKKEN[k],...LICHT[l],id:PLEKKEN[k].id,naam:PLEKKEN[k].naam})})();
// ---- boards: weerstand, wendbaarheid, balansverlies en sprongkracht als factor ----
const BOARDS=[
 {id:'allround',naam:'Allround',tekst:'In alles goed',nodig:0,k:1,wend:1,bal:1,sprong:1,kl1:[.75,.10,.03],kl2:[.02,.25,.38]},
 {id:'gun',naam:'Gun',tekst:'Sneller, stuurt trager',nodig:3,k:.84,wend:.86,bal:.8,sprong:.95,kl1:[.02,.16,.55],kl2:[.85,.55,.05]},
 {id:'vis',naam:'Vis',tekst:'Wendbaar en springerig',nodig:6,k:1.04,wend:1.25,bal:1.2,sprong:1.22,kl1:[.85,.50,.02],kl2:[.55,.03,.12]},
 {id:'goud',naam:'Goud',tekst:'Voor wie alles haalde',nodig:10,k:.86,wend:1.18,bal:.75,sprong:1.18,kl1:[.62,.40,.07],kl2:[.03,.03,.03]}];
// ---- drie opdrachten per golf ----
const heeft=(r,re)=>r.tricks.some(t=>re.test(t.naam)), kanaal=r=>r.einde&&r.einde.soort==='kanaal';
const OPDRACHTEN={
 peahi:[['Haal het kanaal',kanaal],['Maak een bottom turn en een snap',r=>heeft(r,/^Bottom/)&&heeft(r,/^(Snap|Van de lip)/)],['Krijg een 6 van de jury',(r,c)=>c>=6]],
 teahupoo:[['Blijf 4 seconden in een tube',r=>Math.max(r.tubeMax,r.tube)>=4],['Land een 360',r=>heeft(r,/^Lucht (360|720)/)],['Krijg een 7 van de jury',(r,c)=>c>=7]],
 mavericks:[['Bouw een combo van ×4',r=>r.maxMult>=4],['Surf in totaal 8 seconden in de tube',r=>r.tubeTot>=8],['Haal het kanaal met een 7',(r,c)=>kanaal(r)&&c>=7]],
 nazare:[['Haal 90 km/u',r=>r.top*3.6>=90],['Land een sprong vanaf de schouder en haal het kanaal',r=>heeft(r,/^Lucht/)&&kanaal(r)],['Krijg een 7 van de jury',(r,c)=>c>=7]]};

// ---- surfers ----
const SURFERS=[
 {id:'noa',naam:'Noa',huid:[.44,.225,.125],haar:[.075,.040,.018],oog:[.10,.055,.02],staart:0,baard:1},
 {id:'kai',naam:'Kai',huid:[.135,.066,.036],haar:[.012,.010,.010],oog:[.045,.022,.01],staart:0},
 {id:'mila',naam:'Mila',huid:[.62,.34,.23],haar:[.50,.27,.10],oog:[.07,.18,.24],staart:1},
 {id:'leilani',naam:'Leilani',huid:[.30,.155,.085],haar:[.022,.014,.011],oog:[.06,.03,.012],staart:1}];
