'use strict';
// De vier plekken. Zonrichting: negatieve z betekent zon achter de golf (doorschijnend), positieve z frontaal licht.
const PLEKKEN=[
 {id:'peahi',naam:'Peʻahi',land:'Maui, Hawaï',tekst:'Passaatwind, turkoois water en een lange, eerlijke wand. De beste plek om te beginnen.',H:12,meter:12,moeilijk:1,peel:8.8,ritme:.16,chop:.16,mist:1,ruw:.85,streep:.55,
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
