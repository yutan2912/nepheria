/*! 緋色の断頭 | Execution by Blood Seal • VTT edition 1.0
 * Classic script. Read README.md before wiring the room clock and the token.
 * All times in seconds except event.startAtMs and the host's roomNowMs().
 * This module only draws and plays local sound. It has no transport or HP mutation.
 */
(function(root){
'use strict';
const script=typeof document!=='undefined' && document.currentScript;
const base=script?.src || root.location?.href;
const asset=name=>new URL(name,base).href;
const {D,offsets}={"D":{"hall":[4,4,1536,996,1536,996,768,652],"rail":[1548,4,120,840,80,560,40,280],"moon":[1676,4,744,744,508,508,254,254],"seal":[2428,4,710,710,526,526,263,263],"burst":[1676,756,1181,677,1640,940,820,691],"splash":[4,1008,724,637,762,670,43,526],"floor":[736,1008,560,560,560,560,280,280],"blade":[1304,1444,980,532,490,266,245,134],"trail":[2868,724,450,507,450,507,225,355],"iris":[2292,1444,945,441,1260,588,630,326],"wing0":[4,1656,670,301,419,188,17,104],"wing1":[2292,1896,670,301,419,188,17,104],"wing2":[4,1968,670,301,419,188,17,104],"lock":[736,1576,134,196,96,140,48,70],"warm":[880,1576,160,160,160,160,80,80],"hot":[1048,1576,160,160,160,160,80,80],"gold":[880,1744,160,160,160,160,80,80],"cold":[1048,1744,160,160,160,160,80,80],"warmStar":[2972,1896,340,156,340,156,170,78],"hotStar":[684,1912,340,156,340,156,170,78],"goldStar":[1032,1984,340,156,340,156,170,78],"coldStar":[1380,1984,340,156,340,156,170,78],"g167":[1728,1984,53,156,263,779,135,272],"g168":[1792,1984,43,156,213,779,111,509],"g169":[1844,1984,58,152,288,757,164,297],"pin":[1912,1984,83,150,52,94,26,50],"g166":[2004,1984,95,150,472,749,229,370],"slice":[684,2148,1442,148,2120,218,1060,109],"g101":[2136,1984,89,141,201,320,112,176],"g102":[2972,2060,63,141,143,320,61,168],"g132":[3044,2060,51,138,114,312,59,196],"g133":[2236,1984,27,138,60,312,36,152],"g149":[3104,2060,128,135,640,672,418,268],"g150":[3104,2204,187,135,932,672,416,356],"g131":[2136,2136,64,126,144,285,60,185],"g170":[2236,2132,28,126,137,628,73,395],"g130":[2272,2208,64,123,144,278,57,102],"g176":[2344,2208,133,123,661,611,255,384],"g177":[2488,2208,113,123,563,611,231,399],"g173":[3300,2060,12,120,58,599,22,351],"g174":[2612,2208,69,120,343,599,130,225],"g178":[2692,2208,116,119,576,594,336,229],"g129":[2816,2208,38,114,86,258,47,159],"g122":[2864,2212,111,113,252,255,125,99],"g123":[2984,2212,78,113,176,255,101,156],"g171":[2208,2268,43,113,212,564,89,217],"g75":[2136,2272,33,111,53,179,25,113],"g76":[4,2280,40,111,64,179,36,72],"g175":[52,2280,133,110,661,550,332,192],"g37":[196,2280,89,107,143,172,80,81],"g38":[296,2280,93,107,150,172,54,65],"g69":[400,2280,91,104,146,167,64,70],"g70":[500,2280,67,104,107,167,67,102],"g74":[576,2280,51,103,81,166,46,78],"g179":[636,2304,147,102,734,509,434,278],"g106":[792,2304,76,100,171,227,111,98],"g107":[876,2304,88,100,198,227,77,130],"g128":[972,2304,61,100,137,227,65,99],"g21":[1044,2304,35,99,42,120,18,52],"g22":[1088,2304,32,99,38,120,22,46],"g126":[1128,2304,44,99,100,225,64,85],"g127":[1180,2304,29,99,65,225,24,127],"g124":[1220,2304,78,98,176,221,105,85],"g161":[1308,2304,117,98,584,486,284,228],"g162":[1436,2304,68,98,339,486,218,273],"g6":[1512,2304,36,97,43,118,18,73],"g7":[3300,2188,23,97,27,118,15,73],"g39":[1556,2304,94,97,151,155,53,65],"g121":[1660,2304,119,97,269,219,97,123],"g172":[1788,2304,33,97,165,482,93,312],"g100":[1832,2304,35,96,79,216,48,86],"gem":[1876,2304,64,92,32,46,16,23],"g23":[1948,2304,30,92,36,111,14,40],"g24":[1988,2304,38,92,46,111,25,49],"g77":[2036,2304,35,92,56,148,25,54],"g8":[2080,2304,40,91,48,110,26,68],"g71":[2612,2336,84,91,134,146,76,94],"g5":[2704,2336,56,90,68,109,34,69],"g40":[2768,2336,94,90,151,144,73,86],"g41":[2872,2336,62,90,100,144,44,51],"g72":[2944,2336,84,90,134,145,66,54],"g125":[3036,2336,44,90,100,203,45,129],"g9":[2260,2340,61,89,74,108,35,68],"g10":[2332,2340,61,89,74,108,28,58],"g42":[2404,2340,62,89,100,142,49,91],"g85":[2476,2340,66,89,105,143,38,83],"g86":[3088,2348,86,89,138,143,77,67],"g4":[3184,2348,57,88,69,107,43,58],"g78":[2552,2340,35,88,56,141,28,90],"g80":[3252,2348,58,88,92,141,37,81],"g81":[400,2392,51,88,81,141,38,90],"g138":[460,2392,90,88,203,200,82,114],"g139":[2128,2392,84,88,189,200,116,109],"g43":[560,2392,51,87,82,139,38,52],"g52":[196,2396,89,87,142,140,91,60],"g53":[296,2396,89,87,142,140,50,71],"g134":[2220,2392,27,86,60,194,35,120],"g135":[4,2400,54,86,121,194,45,87],"g67":[68,2400,81,85,130,136,48,70],"g68":[1876,2404,91,85,146,136,87,87],"g79":[1976,2404,58,85,92,137,39,57],"g82":[2044,2404,57,85,91,136,46,54],"g98":[792,2412,93,85,210,192,98,67],"g99":[896,2412,93,85,210,192,85,97],"g103":[1000,2412,48,85,108,193,63,68],"ruby":[1056,2412,44,84,44,84,22,48],"g73":[1108,2412,51,84,81,135,50,77],"g104":[1168,2412,112,84,254,189,142,123],"g105":[1288,2412,112,84,254,189,138,72],"g97":[1408,2412,84,83,190,188,105,87],"g116":[1500,2412,169,83,384,187,153,112],"g117":[1680,2412,139,83,315,187,191,103],"g44":[620,2416,51,81,82,130,35,71],"g151":[2552,2436,187,81,932,404,348,181],"g165":[680,2416,95,79,472,394,268,251],"g157":[2748,2436,172,78,860,386,354,238],"g158":[2928,2436,147,78,734,386,463,207],"g108":[2256,2440,95,76,215,171,80,69],"g142":[2360,2440,123,74,278,166,96,82],"g143":[3184,2444,137,74,310,166,192,104],"g164":[3084,2448,91,74,455,366,192,144],"g183":[396,2488,168,74,840,369,475,237],"g19":[2112,2488,62,73,75,88,29,39],"g20":[2184,2488,62,73,75,89,38,32],"g83":[160,2492,82,73,132,117,72,41],"g84":[252,2492,82,73,132,117,55,75],"g25":[4,2496,60,71,73,86,37,32],"g26":[1828,2500,82,71,100,86,55,31],"g27":[1920,2500,85,71,103,86,65,40],"g46":[2492,2440,21,71,33,114,15,43],"g47":[72,2496,53,71,84,114,52,62],"g182":[1056,2504,189,71,942,352,351,222],"g163":[680,2504,91,69,455,342,262,213],"g51":[2016,2500,87,67,140,108,77,62],"drop":[1256,2504,48,66,32,44,16,23],"red":[1312,2504,48,66,32,44,16,23],"g45":[572,2488,31,66,50,105,25,63],"g137":[1368,2504,90,66,203,149,92,57],"g87":[1468,2504,86,65,138,104,51,63],"g88":[1564,2504,90,65,144,104,89,49],"g159":[1664,2504,147,65,734,324,314,137],"g160":[780,2508,117,65,584,324,369,204],"g181":[2256,2524,189,65,942,321,549,113],"g33":[908,2508,118,64,189,103,113,48],"g34":[2748,2524,99,64,159,103,55,40],"g113":[2856,2524,117,64,264,144,94,57],"g119":[2456,2528,139,63,315,141,124,59],"g120":[2604,2528,119,63,269,141,174,69],"g153":[2984,2532,157,63,784,314,516,150],"g154":[344,2572,180,63,896,314,338,121],"g180":[3152,2532,147,63,734,311,254,165],"g3":[572,2564,62,62,75,75,46,42],"g11":[2112,2572,69,62,84,75,34,47],"g12":[4,2576,98,60,119,73,53,40],"g95":[112,2576,71,60,160,136,97,59],"g96":[192,2576,84,60,190,136,76,65],"g146":[1256,2580,162,60,809,297,506,111],"g147":[1428,2580,169,60,844,297,295,130],"g136":[2192,2572,54,59,121,133,56,86],"g35":[908,2580,113,58,181,93,70,36],"g89":[1608,2580,92,58,148,93,95,51],"g118":[1708,2580,139,57,315,129,191,78],"rope":[2256,2600,400,56,200,28,100,14],"chain0":[2016,2576,80,55,38,26,19,13],"chain1":[1856,2580,80,55,38,26,19,13],"g18":[644,2584,76,55,92,66,41,25],"g112":[728,2584,117,55,264,124,172,61],"g48":[1944,2580,53,54,84,86,46,33],"g49":[284,2576,38,54,61,86,29,32],"g50":[856,2584,35,54,55,87,27,53],"g17":[1032,2584,76,52,92,63,34,29],"g36":[1116,2584,113,52,181,83,92,52],"g54":[2732,2596,87,52,140,83,86,30],"g55":[2828,2596,87,52,140,83,53,36],"g28":[2924,2604,91,50,110,60,68,26],"g2":[3024,2604,81,48,98,58,55,33],"g110":[3116,2604,91,48,205,109,133,44],"g111":[4,2644,115,48,260,109,107,58],"g31":[3216,2604,102,46,164,73,103,27],"g32":[128,2644,118,46,189,73,73,34],"g13":[532,2636,98,45,119,54,50,27],"g64":[256,2644,113,45,182,72,79,44],"g94":[2008,2640,77,45,173,101,101,54],"g66":[380,2644,111,44,178,70,78,31],"g65":[1032,2644,113,43,182,69,117,38],"g148":[640,2648,169,43,844,211,290,102],"g109":[1856,2644,95,42,215,94,137,50],"g1":[1156,2644,81,41,98,49,62,26],"g59":[2096,2644,79,41,127,66,46,28],"g29":[820,2648,103,39,125,47,76,26],"g141":[1248,2648,129,39,291,87,104,43],"g185":[1388,2648,122,39,607,192,386,107],"petal":[2664,2600,46,38,46,38,23,19],"g16":[932,2648,89,38,108,46,45,25],"g152":[1520,2648,166,37,826,185,530,76],"g58":[1696,2648,79,36,127,57,74,27],"g140":[2664,2656,129,36,291,81,157,39],"g56":[2804,2656,87,33,140,52,79,26],"g57":[3024,2660,66,33,105,52,38,27],"g61":[3100,2660,69,33,111,53,40,29],"g0":[3180,2660,101,32,122,38,71,15],"g93":[2184,2664,82,32,185,72,68,28],"g156":[2276,2664,172,32,860,156,322,70],"g184":[2456,2664,119,32,595,156,212,60],"g14":[2900,2664,91,29,110,35,44,14],"g115":[380,2696,169,29,384,64,176,34],"g62":[2584,2664,71,27,114,43,72,23],"g90":[1696,2692,92,25,148,40,56,24],"g63":[820,2696,83,24,133,38,80,16],"g114":[912,2696,111,24,251,53,164,26],"g60":[1032,2696,77,22,123,35,74,17],"g155":[1120,2696,180,22,896,108,549,55],"g15":[1308,2696,91,19,110,23,39,12],"g30":[1408,2696,103,19,125,22,80,12],"g145":[1520,2696,129,17,293,37,157,20],"g144":[1796,2696,137,15,310,32,111,16],"g91":[1944,2696,93,14,150,22,92,10],"g92":[2048,2696,95,14,153,22,54,12],"g186":[4,2700,143,14,715,67,277,32]},"offsets":[[63.7,7.8,0],[55.5,19.1,1],[48,25.9,2],[38.6,34.7,3],[36,51.1,4],[27.4,62.4,5],[10.7,66,6],[-2.2,66.2,7],[-14.4,61.3,8],[-30.9,60.7,9],[-38.8,51.2,10],[-42.2,39.7,11],[-58.1,32.6,12],[-61.5,19.7,13],[-58.4,6.4,14],[-62.7,-3.1,15],[-55.5,-13.4,16],[-50.4,-26.6,17],[-43.9,-33.3,18],[-38.1,-41.7,19],[-29.2,-49.3,20],[-16.9,-59.9,21],[-7.9,-65.8,22],[6.7,-62.9,23],[17.5,-53.9,24],[30.2,-45.5,25],[48.1,-47.7,26],[58,-39.1,27],[61.3,-25.8,28],[68.6,-13.1,29],[72.6,-2.4,30],[203.8,19.7,31],[149.6,27.2,32],[189.4,64.6,33],[131.2,56.5,34],[123.7,63.3,35],[146,88.2,36],[133.5,117.7,37],[101.8,101.5,38],[99.2,118,39],[119.2,172,40],[65.6,136.6,41],[71.3,178.7,42],[34.2,139.1,43],[31.2,167.7,44],[2.6,159.5,45],[-7.4,131,46],[-34.9,150,47],[-41,114.8,48],[-57.5,114.1,49],[-79.5,139.6,50],[-114.4,148.3,51],[-100.2,113.4,52],[-141.3,124.6,53],[-103,81.9,54],[-148.9,87.5,55],[-123,58.3,56],[-164.1,59.5,57],[-125.9,40.4,58],[-153.9,30.6,59],[-121.3,9.7,60],[-158.7,-6.5,61],[-126.8,-12.7,62],[-119.6,-23,63],[-169,-49,64],[-130.8,-55.5,65],[-170.5,-79.5,66],[-152.1,-107.3,67],[-105.9,-89.9,68],[-129,-142.1,69],[-87,-109.9,70],[-78.1,-117.5,71],[-87.9,-157.9,72],[-46.7,-124.8,73],[-50.5,-185.6,74],[-20.8,-151.5,75],[-9.5,-191.9,76],[17,-179.1,77],[20.3,-135.8,78],[53.1,-169.1,79],[50.2,-118.1,80],[62.8,-109.7,81],[97.3,-145.4,82],[123.3,-139,83],[106.8,-105.4,84],[116.7,-96.9,85],[158.7,-113.6,86],[131.9,-66.5,87],[177.6,-79.9,88],[183.2,-41.5,89],[144.8,-15.5,90],[194.9,-4.5,91],[154.5,-2.2,92],[306.6,21.5,93],[352.1,52,94],[347.5,110.1,95],[295.9,116.7,96],[325.1,192.6,97],[240.9,169,98],[228.4,198.5,99],[-38.9,239,109],[-103,329.4,110],[-153.5,321.7,111],[-117.4,221.6,112],[-203.9,281.2,113],[-207.7,230.3,114],[-235.2,217.5,115],[-295.7,249.7,116],[-310.4,188.9,117],[-253.4,120.2,118],[-257,98.6,119],[-338,112.6,120],[-273.2,63.7,121],[-350.7,39.7,122],[-268.8,-9.6,123],[-393.2,-32.9,124],[-415.6,-96.7,125],[-308.7,-105.6,126],[-308.9,-130.6,127],[-375.2,-178.4,128],[-273,-167.9,129],[-349.9,-258.1,130],[-305.9,-318.4,131],[-213.6,-261.7,132],[-209.9,-332.6,133],[-137.1,-260.6,134],[-117.9,-327.5,135],[-72.5,-285.7,136],[-31.7,-377.3,137],[1.7,-317.6,138],[61.3,-395.1,139],[63.9,-311.5,140],[92.9,-300.3,141],[127.2,-344.8,142],[125.6,-239.2,143],[173.4,-272.2,144],[184.3,-212.5,145],[260.9,-257.6,146],[251,-201.2,147],[321,-206.2,148],[362.3,-156.3,149],[308.6,-121.9,150],[314.3,-83.5,151],[414,-60.7,152],[333,-7.8,153],[395.6,-3.6,154],[915,109.9,155],[670,128.6,156],[665.4,186.7,157],[-580,418.1,179],[-891.5,506,180],[-959.4,331.1,181],[-672,188.6,182],[-686.1,132.9,183],[-975.7,104.3,184],[-764.7,-12.2,185],[-1092,-44.9,186],[-1060.4,-199.8,187],[-755.6,-230.9,188],[-904.7,-381.4,189],[-647.5,-314.2,190],[-732.6,-481,191],[-537.3,-435.4,192],[-493.2,-495.6,193],[-562.8,-624.8,194],[-371.8,-518.5,195],[-410.1,-753.9,196],[-295.3,-882.3,197],[-184,-645.1,198],[-130.5,-857.1,199],[-23.6,-631.1,200],[67.3,-808.4,201],[118.8,-632.1,202],[155.6,-593.1,203],[266,-719,204],[468.3,-702.5,205],[391.7,-510.5,206],[465.5,-495.7,207],[693.8,-666.2,208],[791.9,-532,209],[611.9,-327.2,210],[928.2,-389.7,211],[729.7,-280.7,212],[957.2,-264.9,213],[694,-105.5,214],[903.5,-40.8,215],[686,8.1,216]]};
const {PI,cos,sin,min,max,abs,hypot,atan2,exp}=Math,TAU=2*PI;
const duration=4.95, impact=3, hitstop=9/60, fps=60;
const sat=x=>max(0,min(1,x)), mix=(a,b,t)=>a+(b-a)*t, ramp=(a,b,t)=>sat((t-a)/(b-a));
const smooth=t=>t*t*(3-2*t), sm=(a,b,t)=>smooth(ramp(a,b,t)), out=t=>1-(1-sat(t))**3;
const pulse=(x,mid,spread)=>exp(-(((x-mid)/spread)**2));
const monoFilter='grayscale(100%) brightness(148%) contrast(119%)';
const frameIndex=s=>Math.floor(s*60+1e-7);
function animationTime(elapsed=0){
 const z=elapsed<impact?elapsed:max(impact,elapsed-hitstop);
 const f=Math.round(z*60)/60;
 return abs(z-f)<1e-8?f:z;
}
function isMonochrome(s){return s+1e-8>=176/60 && s+1e-8<195/60}
function isInHitstop(s){return s+1e-8>=impact && s+1e-8<impact+hitstop}
const keys=[[0,0],[.4,.19],[.79,.363],[1.24,.604],[1.65,.985],[1.97,1.155],[2.431,1.292],[2.651,1.362],[2.84,1.53],[3,1.7],[3.102,1.739],[3.31,1.91],[3.74,2.31],[4.8,3.2]];
function sceneTime(s){
 const t=animationTime(s);
 for(let i=1;i<keys.length;i++){
  const [a,b]=keys[i-1],[x,y]=keys[i];
  if(t<=x)return mix(b,y,ramp(a,x,t));
 }
 return 3.2;
}
// Counter-based noise. Neither seeking nor skipping a frame consumes random values.
function random(i,j,s){
 let x=Math.imul(i+13451,0x6c8e9cf5)^Math.imul(j+3,0x7feb352d)^(s>>>0);
 x=Math.imul(x^x>>>16,0x45d9f3b);x=Math.imul(x^x>>>16,0x45d9f3b);
 return ((x^x>>>16)>>>0)/4294967296;
}
let sheet,loading;
function preload(url){
 if(sheet)return Promise.resolve();
 if(!loading)loading=new Promise((resolve,reject)=>{
  const im=new Image();
  im.onload=()=>{ (async()=>{
   try{
    if(im.decode)await im.decode();
    if(im.naturalWidth!==3328||im.naturalHeight!==2732)throw Error('blood-seal.webp の版が一致しません');
    sheet=im;resolve()
   }catch(err){reject(err)} 
   })();
  };
  im.onerror=()=>reject(Error('blood-seal.webp を読み込めません。配置先を確認してください。'));
  im.src=url||asset('blood-seal.webp')
 }).catch(e=>{loading=null;throw e});
 return loading;
}
function clear(ctx) {
 ctx.save();ctx.setTransform(1,0,0,1,0,0);
 ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore()
}
function resize(canvas,w,h,budget=960*540,dpr=root.devicePixelRatio||1){
 if(![w,h,budget,dpr].every(n=>Number.isFinite(n)&&n>0))throw RangeError('invalid canvas size');
 const s=min(dpr,Math.sqrt(budget/(w*h)),4096/max(w,h));
 const x=max(1,Math.round(w*s)),y=max(1,Math.round(h*s));
 if(canvas.width!==x)canvas.width=x;
 if(canvas.height!==y)canvas.height=y;
 return {width:w,height:h,ratioX:x/w,ratioY:y/h};
}
function imageToken(image,size=.96){
 return function(g,v){
  const w=size*v.cellPx;
  const h=w*(image.naturalHeight||image.height)/(image.naturalWidth||image.width);
  g.drawImage(image,-w/2,-h/2,w,h)
 }
}
// Render at the logical target, with a separate viewport-filling background.
// CSS units are used up to the last transform. No input coordinates are clamped.
function paint(g,v){
 const {x:X,y:Y,width:W,height:H,cellPx,hp,seed,time:elapsed}=v;
 const z=animationTime(elapsed), t=sceneTime(elapsed), e=z-3, f=hp/5;
 const DX=g.canvas.width/W,DY=g.canvas.height/H,unit=cellPx/96;
 const cover=max(W/1280,H/720),radius=hypot(max(X,W-X),max(Y,H-Y));
 const rn=(i,j=0)=>random(i,j,seed);
 const live=(a,b,d,h)=>sm(a,b,z)*(1-sm(d,h,z));
 const L=sm(148/60,162/60,z),U=ramp(172/60,3,z),lift=sm(.65,1.19,t);
 const bladeY=mix(-214-52*lift+6*sin(7*t)*lift*(1-L)-54*L,-46.8*(.78+.34*f),U*U*(.22+.78*U))+33*sm(.05,.148,e);
 let S=unit,ox=X,oy=Y,mode='source-over';
 function space(x=X,y=Y,s=unit){ox=x;oy=y;S=s}
 function trans(x=0,y=0,sx=1,sy=1,a=0){
  const C=a?cos(a):1,B=a?sin(a):0;
  g.setTransform(DX*S*C*sx,DY*S*B*sx,-DX*S*B*sy,DY*S*C*sy,(ox+S*x)*DX,(oy+S*y)*DY)
 }
 function blend(add){
  const next=add?'lighter':'source-over';
  if(mode!==next){g.globalCompositeOperation=next;mode=next}
 }
 function sprite(id,x,y,sx=1,sy=sx,a=0,opacity=1){
  if(opacity<.002||!sx||!sy)return;
  const p=D[id],cx=ox+x*S,cy=oy+y*S;
  const r=hypot(max(p[6],p[4]-p[6])*sx,max(p[7],p[5]-p[7])*sy)*S;
  if(cx< -r||cy< -r||cx>W+r||cy>H+r)return;
  trans(x,y,sx,sy,a);
  g.globalAlpha=min(1,opacity);
  g.drawImage(sheet,p[0],p[1],p[2],p[3],-p[6],-p[7],p[4],p[5]);
 }
 function flat(color,a){
  if(a<.001)return;
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=min(1,a);g.fillStyle=color;
  g.fillRect(0,0,g.canvas.width,g.canvas.height)
 }
 function shine(x,y,r,a=1,kind='warmStar',rot=0,width=1){sprite(kind,x,y,r*width/36,r/36,rot,a)}
 function glow(x,y,w,h,a=1,kind='hot',rot=0){sprite(kind,x,y,w/80,h/80,rot,a)}
 function ring(x,y,rx,ry,color,a,w=1,rot=0,start=0,end=TAU){
  if(a<=.002||rx<=0||ry<=0)return;
  trans(x,y,1,1,rot);g.globalAlpha=min(1,a);g.lineWidth=w;g.strokeStyle=color;
  g.beginPath();g.ellipse(0,0,rx,ry,0,start,end);g.stroke()
 }
 function background(){
  const shade=live(.132,.644,3.08,3.84), hall=live(.39,1.06,2.966,3.054);
  if(hall<1)flat('#050316',shade*.79);
  if(z>=1.06&&z<=3.1)flat('#060416',1);
  if(hall<.001)return;
  // Architecture only. The outer 512 px on each side contain no moon, token or blade.
  const s=cover,sy=H*.60+.22*min(H,max(0,Y)),cx=min(W,max(0,X));
  space(cx,sy,s);
  sprite('hall',0,0,1,1,0,hall);
  if(cx>767*s||W-cx>767*s){
   const p=D.hall;
   for(const side of [-1,1]){
    if((side<0?cx:W-cx)<767*s)continue;
    trans(1536*side,0,-side,1);g.globalAlpha=hall;
    g.drawImage(sheet,p[0]+1024,p[1],512,p[3],256,-652,513,996)
   }
  }
  const moon=1-sm(.71,2.28,z);
  if(moon>.001){
   sprite('moon',0,-279,.921,.921,0,hall*moon*.91);
   const u=1-moon;
   if(u>0){
    trans(0,-279);g.save();g.beginPath();g.arc(0,0,234,0,TAU);g.clip();
    g.beginPath();g.arc(405-400*u,-47+55*u,218,0,TAU);
    g.globalAlpha=hall*.89*moon;g.fillStyle='#22031e';g.fill();g.restore()
   }
  }
  blend(true);
  for(let i=0;i<7;i++){
   const a=i*TAU/7+.26*z;
   shine(cos(a)*238,sin(a)*238-279,11+rn(i,11)*8,hall*.88,'warmStar',a+PI/2,1.65)
  }
  glow(0,-208,470,360,hall*(.19+.12*sin(5*z)));
  blend(false);space()
 }
 function chains(front){
  const a=live(.05,.16,2.906,3.025);if(!a)return;
  for(const side of [-1,1]){
   const d=z-(front?.165:.065)-(side>0?.067:0);
   if(d<=0)continue;
   const u=out(d/.353),slack=16*sin(19*d)*exp(-2*d)+6;
   const y=front?14:-26,dy=front?308:-541,ox=front?47:40,dx=849-ox;
   const scale=front?1.04:.77;
   const total=front?40:56,first=Math.max(0,Math.ceil(total*(1-u)-.5));
   for(let j=first;j<total;){
    const block=j%8===0?8:1,q=(j+block/2)/total;
    const tilt=dy+slack*4*(1-2*q),angle=atan2(tilt,dx);
    const cx=(ox+q*dx)*side,cy=y+dy*q+slack*4*q*(1-q);
    const sx=side*hypot(tilt,dx)/(total*23);
    const sy=scale*(block===8?1:(j&1?1:.37)+.08*sin(z*9+j));
    sprite(block===8?'rope':'chain'+(j&1),cx,cy,sx,sy,side*angle,a*(front?.99:.86)*(1-sm(.83,1,q)));
    j+=block
   }
   if(u>.95)sprite('lock',side*(ox+9),y,side*.38,.38,side*(front?.33:-.58),a);
   const q=u<1?1-u:1-(d*.88+.26)%1;
   shine((ox+q*dx)*side,y+dy*q+slack*4*q*(1-q),u<1?18:10,a,'warmStar',side*atan2(dy,dx),2);
   shine(side*ox,y,36,pulse(d,.36,.089)*a)
  }
 }
 function pendants(){
  const a=live(.69,1.16,2.69,2.99);if(!a)return;
  for(let i=0;i<3;i++)for(const side of [-1,1]){
   const h=out((z-.74-.058*i)/.64),x=474+56*i+10*sin(3*z+i+.49*side);
   const y=-417+65*cos(i*2.1)+19*sin(3.3*z+i)-277*(1-h),w=.72+.19*i;
   for(let j=4;j<24;j+=8)sprite('rope',(x+j*2.2)*side,y-13*j,.573,.60,side*-1.403,a);
   sprite('lock',x*side,y,w*side,w,-.16*side*sin(z*3+i),a)
  }
 }
 function seal(){
  const a=sm(.34,.79,t)*(1-sm(1.58,1.96,t));if(a<=0)return;
  const p=out(ramp(.32,1.02,t)),r=(.47+.53*p)*(.84+.16*f)*(1-.085*sm(1.34,1.56,t));
  const y=-250+39*(1-p);
  sprite('seal',0,y,r,r,.43*(1-p)-.11*(1.32-t),a);
  for(let i=0;i<5;i++){
   const A=[0,-1,1,-2,2][i]*.465,B=.72+i*.085;
   const open=sm(B-.2,B+.02,t),on=i<hp?sm(B,B+.085,t):0;
   const X=184*r*sin(A),Y=y-184*r*cos(A),sc=open*r;
   sprite('pin',X,Y,sc,sc,A,a);
   sprite('gem',X,Y,.74*sc,.74*sc,A,a*on);
   shine(X,Y,7+18*pulse(t,B+.085,.059),a*on,'goldStar');
  }
  for(const s of [-1,1]){
   const x=(181+72*f)*s,b=sm(.42,.84,t);
   sprite('rail',x,-244,1,b,0,a*b);shine(x,-244+170*sin(t*4.2),12,a*b,'hotStar',PI/2,1.65)
  }
 }
 function floor(){
  const a=out(ramp(.012,.39,t))*(1-sm(0,.46,t-1.7));if(a<=0)return;
  const r=(.84+.16*f)*(.38+.62*a)*(1-.15*sm(1.36,1.58,t));
  const angle=.8*t;
  trans(0,5,r,.405*r);g.rotate(angle);g.globalAlpha=a;
  const p=D.floor;g.drawImage(sheet,p[0],p[1],p[2],p[3],-280,-280,560,560);
  for(let i=0;i<6;i++){
   const q=i*PI/3-angle;
   shine(149*r*cos(q),5+60*r*sin(q),i%3?6:12,a,'warmStar',0,1.65)
  }
  blend(true);glow(0,5,205*r,56*r,a*.61);blend(false)
 }

 function streams(front){
  const a=live(.16,.61,1.42,2.03);if(a<=0)return;
  const lines=front?2:6;
  for(let j=0;j<lines;j++){
   const i=j+(front?7:0),s=j&1?-1:1;
   const lo=sm(.92+.04*j,1.93+.01*j,z),hi=out((z-.21-.065*j)/.86);
   if(hi-lo<=.01)continue;
   const phase=i*1.12+z*2.33;
   const width=((j>>1)===1?17:front?7:9)*(.72+.28*f);
   const path=(u)=>{
    const bend=sin(u*PI);
    const x=front?cos(phase+u*3.74)*(96+148*bend)*(1-u**5):s*(33+(410+j*34)*bend+37*cos(phase+u*5)*bend);
    const y=front?-249*u+sin(phase+u*4)*(60+26*bend):19-270*u+sin(PI*u*2)*(51+j*35)+58*sin(phase+3*u);
    return [x,y]
   };
   const P=[],N=[];trans();g.globalAlpha=a;
   for(let k=0;k<=26;k++){
    const u=mix(lo,hi,k/26),[x,y]=path(u),[xx,yy]=path(u+.002);
    const q=atan2(yy-y,xx-x),w=width*(1+.38*cos(19*u+phase))*sm(lo,lo+.1,u)*(1-sm(hi-.1,hi,u));
    const dx=w*sin(q),dy=w*cos(q);P.push([x+dx,y-dy]);N.push([x-dx,y+dy])
   }
   const G=g.createLinearGradient(20*s,25,390*s,-280);
   G.addColorStop(0,'#9a002c');G.addColorStop(.3,'#ff254a');G.addColorStop(.52,'#81031e');G.addColorStop(.85,'#ec0a38');G.addColorStop(1,'#ff7263');
   g.fillStyle=G;g.beginPath();g.moveTo(...P[0]);for(const pt of P)g.lineTo(...pt);
   for(let k=26;k>=0;k--)g.lineTo(...N[k]);g.closePath();g.fill();
   g.strokeStyle='#ff1942';g.lineWidth=1.4;g.stroke();
   g.beginPath();g.moveTo(...P[0]);for(const pt of P)g.lineTo(...pt);
   g.strokeStyle='#ffb678';g.lineWidth=1.7;g.stroke();
   for(let k=0;k<11;k++){
    const u=mix(lo,hi,(rn(i*31+k,9)+z*.26)%1),[x,y]=path(u);
    const w=(.09+.36*rn(k,2)**2)*(hi-lo);
    sprite(k%4?'drop':'red',x+sin(k+u*13)*37,y+cos(k+u*8)*42,w,w*1.39,phase+5*u,a);
   }
   const pt=path(hi);shine(pt[0],pt[1],14,a,'warmStar')
  }
 }
 function particles(front){
  const a=live(.4,1.24,3.61,4.77);
  if(a>0)for(let j=0;j<(front?18:43);j++){
   const i=j+(front?107:0),u=(rn(i,28)+z*(front?.34:.22))%1;
   const b=sm(0,.145,u)*(1-sm(.84,1,u)),l=max(0,e-.19);
   const v=rn(i,3)*2-1;
   let x=(front?Math.sign(v)*(220+abs(v)*546):v*722)+58*sin(7*u+j*4);
   x+=Math.sign(x)*out(l/.97)*(62+49*rn(i,8));
   const y=199-u*806+89*sin(i+u*3.4)+l*l*174;
   const h=(front?7+22*rn(i,7)**3:3+10*rn(i,7)**3)*(.45+.55*b)/18;
   const spin=z*(2.66+2*rn(i,4))+i*2.4;
   sprite('petal',x,y,h*(.16+.84*abs(cos(spin))),h,spin*.68,a*b*(front?.92:.81))
  }
  if(front||z>=3.003)return;
  const m=live(.12,.8,2.94,3.003);
  if(!m)return;
  blend(true);
  for(let j=0;j<85;j++){
   const u=(rn(j,22)+z*.32)%1, b=sm(0,.14,u)*(1-sm(.82,1,u));
   const x=(j%2?1:-1)*(130+551*rn(j,6))+17*sin(z*2.11+j), y=148-715*u;
   shine(x,y,1.8+(j%5?4:11)*rn(j,4)**3,m*b,j%4?'warmStar':'coldStar',.16,.51)
  }
  blend(false)
 }
 function wings(){
  const a=live(1.48,2.16,2.796,2.984);if(!a)return;
  const fold=sm(2.657,2.974,z),flash=pulse(z,2.108,.13);
  const w=(1+.025*flash)*(.8+.2*f);
  for(const s of [-1,1]){
   const x=(121+23*f)*s,y=bladeY-23;
   blend(true);glow(x+120*s,y-58,367*w,168*w,a*(.47+.32*flash),'hot',-.4*s);blend(false);
   for(let row=0;row<2;row++)for(let i=0;i<(row?6:9);i++){
    const p=out((z-1.51-.059*i-.07*row)/(.658-.023*i));if(p<.006)continue;
    const q=mix(-1.51,.80-.147*i+(row?.115:-.08),p)-.79*fold-.119*sm(2.39,2.9,z)+sin(z*5+i*.42)*.069;
    const rx=x+s*w*(14+i*3.7),ry=y-w*2.3*i;
    const len=w*(row?.41+.046*i:.5+.067*i)*(.05+.95*p)*(1-.49*fold);
    const h=w*(row?.28:.410)*(1+.059*i)*sm(0,.29,p);
    sprite('wing'+((i+row+1)%3),rx,ry,s*len,h,q*s,a);
    if(!row)shine(rx+s*(392*len*cos(q)+94*h*sin(q)),ry+392*len*sin(q)-94*h*cos(q),8+18*pulse(z,1.94+.061*i,.101),a*sm(.75,.94,p),'warmStar',q*s)
   }
  }
 }
 function blade(){
  const born=out(ramp(.67,1.14,t)),a=sm(.66,.94,t)*(1-sm(.019,.055,e));
  if(a<=0)return;
  const sx=(.845+.378*f)*born,sy=(.78+.34*f)*(.28+.72*sm(.68,1.01,t)),y=bladeY;
  const drop=sm(172/60+.022,3-.019,z)*(1-sm(.013,.078,e));
  if(drop)sprite('trail',0,y,sx,max(.1,(y+354)/304),0,drop);
  glow(0,y,320,160,a*.55);
  if(t<1.58)for(let i=0;i<14;i++){
   const x=mix(-182,183,rn(i,21)),p=(rn(i,3)+t*(.54+.56*rn(i,4)))%1;
   const h=3+(8+35*rn(i,13))*sin(min(.5,p)*PI),w=.1+.16*rn(i,4);
   sprite('drop',x*sx,y+(46.8-.265*x+.00009*x*x+h)*sy,w,w*1.67,0,a*sm(0,.12,p)*(1-sm(.88,1,p))*(1-sm(1.44,1.58,t)))
  }
  sprite('blade',0,y,sx,sy,0,a);
  const starX=mix(-192,192,sm(1.01,1.46,t));
  blend(true);
  shine(starX*sx,y+(46.8-.265*starX+.00009*starX*starX)*sy,14+20*pulse(t,1.225,.17),a,'goldStar',-.25,1.95);
  glow(0,y-8,260,51,a*pulse(t,.97,.08)*.73,'warm');
  if(U>0)for(let i=1;i<=3;i++)glow(0,y+46*sy-i*(7+12*U*U),224*sx,5,U*(.61-.13*i),'gold',-.247);
  blend(false)
 }
 function gathering(){
  const a=sm(0,.19,t)*(1-sm(.74,1.03,t));if(!a)return;
  const y=-16-out(ramp(.03,.83,t))*253,r=5+22*sm(.03,.57,t)+4*sin(t*25);
  blend(true);glow(0,y,48+r*2.3,88+r*2,a*.88);glow(0,y,236,3,a*.81);blend(false);
  sprite('gem',0,y,r/14,r/14,0,a);
  for(let j=0;j<3;j++){
   const d=32+j*7+48*pulse(t,.34,.17);
   ring(0,y,d,d*.63,'#ff8d65',a,1.9,j*PI/3+t*.8,j+t*4,j+t*4+4.7)
  }
  shine(0,y-r*.46,8+16*pulse(t,.74,.13),a,'hotStar',.07,1.6)
 }
 function fracture(){
  const h=e-.085,op=sm(0,.017,h)*(1-sm(.15,.67,h));
  if(op===0)return;
  space(X,Y,max(cover,unit));
  for(let j=0;j<offsets.length;j++){
   const [x,y,i]=offsets[j],u=sat((h-.016-.046*rn(i,6))/(.312+rn(i,13)*.488));
   if(u>.99)continue;
   const p=1-(1-u)**2,ang=atan2(y,x)+(rn(i,38)-.5)*.74;
   const speed=(158+630*rn(i,4))*p,dx=x+cos(ang)*speed,dy=y+sin(ang)*speed+554*u*u;
   const spin=(rn(i,34)-.5)*3.42*p,swivel=cos((1.1+3.7*rn(i,17))*p);
   const s=(1+p*(.2+.98*rn(i,45)))*(1-.78*sm(.57,1,u)),b=op*(.93-.22*u)*(1-sm(.58,1,u));
   sprite('g'+j,dx,dy,s*swivel,s,spin,b);
   if(!(i%8))shine(dx,dy,21*abs(sin(i+u*9))*p,b)
  }
  space()
 }
 function blast(front){
  const m=e-.084;if(m<0||m>1.73)return;
  const a=sm(0,.07,m)*(1-sm(.24,.94,m)),sc=.77+.23*f;
  if(!front&&a>0){
   const s=out(m/.31)*sc;
   sprite('burst',0,0,.34+.87*s,.23+1.02*s,0,a);
   for(let i=0;i<3;i++){
    const u=ramp(.054+i*.1,.715+i*.072,m),r=(103+951*out(u))*sc;
    if(u>0&&u<1)ring(0,0,r,r*.32,i?'#ff976a':'#ff1744',1-u,4+8*(1-u))
   }
  }
  if(front&&a>0){
   blend(true);sprite('iris',0,0,.35+out(m/.34),.35+out(m/.285),.01*sin(m*27),a);
   const fl=pulse(m,.105,.064);
   glow(0,0,930,40,fl,'warm');glow(0,-21,152,551,fl*.73);
   shine(0,-13,82,fl,'goldStar',.04,4);blend(false)
  }
  if(a>0)for(const s of [-1,1]){
   const u=ramp(.025,.71+(s<0?.04:0),m),w=sc*out(u*3.6)*(front?.55:1);
   const opacity=a*(1-sm(.44,1,u))*(front?.85:1);
   sprite('splash',s*u*u*165,44*u*u+12,w*s,w*(1-u*.69),s*(u*.47-.04+(front?.46:0)),opacity)
  }
  const count=front?72:48;
  for(let j=0;j<count;j++){
   const i=j+(front?92:0),q=m-.078*rn(i,7);if(q<=0)continue;
   const u=q/(.42+1.11*rn(i,2));if(u>=1)continue;
   const side=j%2?1:-1,vel=(118+544*rn(i,4))*(.76+.24*rn(i,9))*sc;
   const x=side*(vel*(1-exp(-3.28*q))+14+65*rn(i,3)),h=(40+416*rn(i,5))*(front?.71:1)*sc;
   const y=-h*(1-exp(-5*q))+q*q*(248+131*rn(i,11))+(front?17:-4);
   const b=sm(0,.058,q)*(1-sm(.48,1,u))*(1-sm(146,233,y));if(!b)continue;
   const r=(1.8+12.8*rn(i,1)**3)*sc,spin=i+6.4*q*rn(i,15);
   if(i%4===0)sprite('ruby',x,y,r*(.11+.89*abs(cos(spin)))/20,r/20,spin,b);
   else if(i%3){
    const ang=atan2(-h*5*exp(-5*q)+q*(496+262*rn(i,11)),side*vel*3.28*exp(-3.28*q));
    sprite(i%7?'drop':'red',x,y,r*.05,r*(.05+.07*exp(-5*q)),ang-PI/2,b)
   }else shine(x,y,r,b,'warmStar',spin,1.2)
  }
  if(!front)return;
  for(let i=0;i<46;i++){
   const x=(rn(i,1)-.5)*655*(1-.18*m)+13*sin(t*3+i);
   const y=(rn(i,3)-.5)*103-m*(30+104*rn(i,7));
   shine(x,y,2+5*rn(i,2)**2,sm(.09,.32,m)*(1-sm(.74,1.5,m))*sin(6*t+i)**2)
  }
 }

 function cut(){
  if(e<0||e>.132)return;
  const a=1-sm(.078,.128,e),b=sm(.017,.051,e),p=sm(-.008,.052,e);
  flat('#09020e',a*(.135+.865*b));
  const angle=-Math.atan(.265*(.78+.34*f)/(.845+.378*f));
  // Both strokes cross the exact target, even in an extreme portrait layout.
  trans(0,0,1,1,angle);
  g.globalAlpha=a;g.fillStyle='#fff7dc';
  const r=radius/unit+26;
  g.fillRect(-r,-1.7,2*r,3.4);
  sprite('slice',0,0,max(1,r/860),1,angle,a);
  trans(0,0,1,1,-.036);
  const len=max(615,r),w=7+9*p;
  g.globalAlpha=a;g.fillStyle='#d30a2c';
  g.beginPath();g.moveTo(-w,0);g.lineTo(0,-len);g.lineTo(w,0);g.lineTo(0,len);g.fill();
  g.fillStyle='#fff5d6';g.fillRect(-2,-len,4,2*len);
  // Keep this large flash continuous even on a compressed alpha atlas.
  const flare=38+92*p;
  blend(true);trans(0,-3,flare*2.4,flare,angle);g.globalAlpha=a;
  const light=g.createRadialGradient(0,0,0,0,0,1.95);
  light.addColorStop(0,'#ffecb3');light.addColorStop(.22,'#ff7e339c');
  light.addColorStop(.56,'#ff602d31');light.addColorStop(1,'#ff702100');
  g.fillStyle=light;g.fillRect(-2,-2,4,4);
  g.fillStyle='#fff4cf';g.beginPath();g.moveTo(0,-1.14);
  for(const [x,y] of [[.08,-.06],[1.68,0],[.09,.06],[0,1.12],[-.08,.06],[-1.68,0],[-.08,-.06]])g.lineTo(x,y);
  g.fill();blend(false)
 }
 background();
 if(z>0&&e<.084){
  pendants();particles(false);seal();chains(false);streams(false);wings();floor();
  if(z>2.5){
   const a=live(2.5,2.87,2.968,3.02);
   blend(true);
   for(let i=0;i<46;i++){
    const q=TAU*rn(i,3),u=(rn(i,9)+z*2.1)%1,d=955-u*702;
    glow(cos(q)*d,.71*sin(q)*d-235,17+95*rn(i,7),.8+2*rn(i,6),a*sin(PI*u)*.64,'warm',q)
   }
   blend(false)
  }
 }else if(e>=.084)blast(false);
 if(v.token){
  trans(0,0,1/unit,1/unit);
  g.globalAlpha=1;g.beginPath();g.save();
  try{v.token(g,v,z)}finally{g.restore();g.beginPath()}
 }
 if(z>0&&e<.084){
  chains(true);streams(true);gathering();blade();
  if(z>1.8&&z<2.86){
   const a=pulse(z,2.29,.14);
   blend(true);glow(0,bladeY+43,545,8,a*.72,'warm',-.24);
   shine(0,bladeY-47,23*a,1,'warmStar',.02,2.1);blend(false)
  }
 }else if(e>=.084){
  fracture();blast(true);
 }
 particles(true);cut()
}
const monoCache=new WeakMap();
function draw(ctx,opt={}){
 const canvas=ctx.canvas,{time=0,hp=5,seed=0,token}=opt;
 const width=opt.width??(canvas.clientWidth||canvas.width);
 const height=opt.height??(canvas.clientHeight||canvas.height);
 const x=opt.targetX??opt.x,y=opt.targetY??opt.y,cellPx=opt.cellPx;
 if(![time,x,y,cellPx,width,height].every(Number.isFinite)||width<=0||height<=0||cellPx<=0)throw RangeError('time, targetX, targetY, cellPx, width, height を確認してください');
 if(!Number.isInteger(hp)||hp<0||hp>5||!Number.isInteger(seed))throw RangeError('hp は0〜5の整数、seed は整数です');
 if(token!=null&&typeof token!=='function')throw TypeError('token は描画関数です');
 if(!sheet)throw Error('先に await BloodSealGrand.preload() を実行してください');
 const frame=frameIndex(time),mono=isMonochrome(time),freeze=isInHitstop(time);
 const v={x,y,width,height,cellPx,hp,seed:seed>>>0,mono,freeze,token,time:frame/60,frame};
 ctx.save();
 try{
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(time<0||time>=duration)return false;
  if(!mono||opt.cssMono===true){paint(ctx,v);return true}
  // Standalone mode. The player uses the equivalent CSS filter on its canvas.
  let b=monoCache.get(canvas);
  if(!b||b.width!==canvas.width||b.height!==canvas.height){
   b=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(canvas.width,canvas.height):document.createElement('canvas');
   b.width=canvas.width;b.height=canvas.height;monoCache.set(canvas,b)
  }
  const g=b.getContext('2d');g.save();
  try{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,b.width,b.height);paint(g,v)}finally{g.restore()}
  if('filter' in ctx){ctx.filter=monoFilter;ctx.drawImage(b,0,0)}
  else {
   const image=g.getImageData(0,0,b.width,b.height),p=image.data;
   for(let i=0;i<p.length;i+=4){
    const y=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];
    p[i]=p[i+1]=p[i+2]=min(255,y*1.48)*1.19-24.225
   }
   ctx.putImageData(image,0,0)
  }
  return true
 }finally{ctx.restore()}
}


// Optional DOM adapter. Pass a dedicated, borderless overlay with an explicit CSS size.
// One player handles one room. A newer cast replaces the previous cast.
function createPlayer({canvas,board,locate,roomNowMs=()=>Date.now(),maxPixels=1280*720,
 adaptive=true,volume=.68,soundURL,atlasURL,onFrame,onEnd,onError=err=>console.error(err)}={}){
 if(!canvas||typeof locate!=='function'||typeof roomNowMs!=='function')throw TypeError('canvas, locate and a clock are required');
 if(!(maxPixels>0&&Number.isFinite(maxPixels)))throw RangeError('maxPixels');
 if(board?.contains?.(canvas))throw Error('盤のフィルターが二重にかかるため canvas は board の外へ置いてください。');
 const ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)throw Error('Canvas 2D が必要です');
 const seen=new Set(),minBudget=Math.min(maxPixels,512*288);
 let active=null,closed=false,budget=maxPixels,source=null,ac=null,clip=null,pendingAudio;
 let loud=sat(volume),latest=-Infinity;
 function prepare(){return preload(atlasURL)}
 // Call from a click in the room. An unavailable sound must never block the spell.
 async function unlockAudio(){
  if(closed)return false;
  const AC=root.AudioContext||root.webkitAudioContext;
  if(!AC)return false;
  try{
   if(!ac)ac=new AC();
   const audio=ac;
   const resume=audio.resume();
   if(!pendingAudio)pendingAudio=fetch(soundURL||asset('blood-seal.mp3')).then(response=>{
    if(!response.ok)throw Error('blood-seal.mp3 '+response.status);
    return response.arrayBuffer()
   }).then(data=>audio.decodeAudioData(data));
   const [,buffer]=await Promise.all([resume,pendingAudio]);
   if(closed)return false;clip=buffer;
   if(active?.ready&&!document.hidden)startAudio(active);
   return ac.state==='running'
  }catch(err){pendingAudio=null;if(!closed)onError(err);return false}
 }
 function silence(){
  if(!source)return;
  try{source.stop()}catch{}
  source.disconnect();source=null
 }
 function elapsed(a){return (roomNowMs()-a.ev.startAtMs)/1000}
 function startAudio(a){
  if(!ac||ac.state!=='running'||!loud||!clip||source||a!==active)return;
  const t=elapsed(a);if(t>=min(duration,clip.duration))return;
  try{
   const gain=ac.createGain();gain.gain.value=loud;gain.connect(ac.destination);
   const sound=ac.createBufferSource();sound.buffer=clip;sound.connect(gain);
   sound.onended=()=>{gain.disconnect();sound.disconnect()};
   sound.start(ac.currentTime+max(0,-t),max(0,t));source=sound
  }catch(err){onError(err)}
 }
 function setVolume(value){
  loud=sat(value);silence();
  if(!document.hidden&&active?.ready)startAudio(active)
 }
 function swapStyle(el,key,value){
  const old=el.style.getPropertyValue(key),priority=el.style.getPropertyPriority(key);
  el.style.setProperty(key,value,'important');
  const applied=el.style.getPropertyValue(key);
  return ()=>{
   if(el.style.getPropertyValue(key)!==applied)return;
   if(old)el.style.setProperty(key,old,priority);else el.style.removeProperty(key)
  }
 }
 function tone(a,on){
  if(a.mono===on)return;
  a.mono=on;
  if(on){
   if(board&&!board.classList.contains('blood-seal-mono')){
    board.classList.add('blood-seal-mono');a.added=true
   }
   a.unfilter=swapStyle(canvas,'filter',monoFilter)
  }else{
   if(a.added)board.classList.remove('blood-seal-mono');
   a.added=false;a.unfilter?.();a.unfilter=null
  }
 }
 function release(a){
  if(a.raf!==null)cancelAnimationFrame(a.raf);
  a.raf=null;silence();tone(a,false);
  a.show?.();a.show=null;a.el=null;a.last=null;a.prev=null;
  clear(ctx)
 }
 function finish(a,reason){
  if(!a||active!==a)return;
  active=null;document.removeEventListener('visibilitychange',visibility);
  release(a);onEnd?.({event:a.ev,reason})
 }
 function stop(){finish(active,'cancelled')}
 function step(a,ts){
  if(active!==a||document.hidden)return;
  a.raf=null;
  try{
   const elapsedSec=elapsed(a);
   if(!Number.isFinite(elapsedSec))throw Error('roomNowMs はミリ秒数を返してください');
   if(elapsedSec>=duration){finish(a,'ended');return}
   if(elapsedSec>=0){
    const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;
    const p=locate(a.ev);
    if(!p||!p.target||p.target.isConnected===false||!(w>0&&h>0)){finish(a,'no-target');return}
    const b=p.target.getBoundingClientRect();
    const cell=p.cellPx;
    if(!(b.width>0&&b.height>0&&cell>0)){finish(a,'no-target');return}
    const x=(p.clientX??(b.left+b.width*.5))-rect.left;
    const y=(p.clientY??(b.top+b.height*.5))-rect.top;
    const im=p.image;
    if(!p.token&&(!im||im.complete===false||im.naturalWidth===0)){finish(a,'no-image');return}
    // Read the layout once. Transforms and devicePixelRatio do not affect the logic clock.
    if(adaptive&&a.prev!=null){
     const dt=ts-a.prev;
     a.debt=max(0,a.debt+(dt>21&&dt<110?2:-.35));
     if(a.debt>=7&&budget>minBudget){
      budget=max(minBudget,Math.floor(budget*.60));a.debt=0
     }
    }
    a.prev=ts;
    const frame=frameIndex(elapsedSec),key=frameIndex(animationTime(frame/60));
    const dim=resize(canvas,w,h,budget);
    const last=a.last, reuse=last&&key===last.key&&last.x===x&&last.y===y&&last.w===w&&last.h===h&&last.c===cell&&last.dx===dim.ratioX&&last.dy===dim.ratioY&&a.el===p.target&&last.image===im&&last.iw===b.width&&last.ih===b.height;
    if(!reuse){
     const token=p.token||((g)=>g.drawImage(im,-b.width/2,-b.height/2,b.width,b.height));
     draw(ctx,{width:w,height:h,targetX:x,targetY:y,cellPx:cell,hp:a.ev.hp,seed:a.ev.seed,time:frame/60,token,cssMono:true});
     if(a!==active)return;
     if(a.el!==p.target){
      a.show?.();a.el=p.target;
      a.show=swapStyle(a.el,'visibility','hidden')
     }
     a.last={key,x,y,w,h,c:cell,dx:dim.ratioX,dy:dim.ratioY,image:im,iw:b.width,ih:b.height}
    }
    tone(a,isMonochrome(frame/60));
    onFrame?.({event:a.ev,elapsed:elapsedSec,frame,mono:a.mono,hitstop:isInHitstop(frame/60),redrawn:!reuse,width:canvas.width,height:canvas.height})
   }
   if(a===active)a.raf=requestAnimationFrame(t=>step(a,t))
  }catch(err){finish(a,'error');onError(err)}
 }
 function begin(a){
  if(a!==active||!a.ready||document.hidden)return;
  if(elapsed(a)>=duration){finish(a,'expired');return}
  startAudio(a);a.raf=requestAnimationFrame(t=>step(a,t))
 }
 function visibility(){
  const a=active;if(!a)return;
  if(document.hidden)release(a);else begin(a)
 }
 function play(event){
  if(closed)throw Error('player disposed');
  const {id,targetId,hp,seed=0,startAtMs}=event;
  if(typeof id!=='string'||!id||targetId==null||!Number.isInteger(hp)||hp<0||hp>5||
     !Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isFinite(startAtMs))throw TypeError('invalid Blood Seal event');
  const t=(roomNowMs()-startAtMs)/1000;
  if(!Number.isFinite(t))throw TypeError('invalid room clock');
  if(seen.has(id)||t>=duration||startAtMs<latest)return false;
  seen.add(id);if(seen.size>128)seen.delete(seen.values().next().value);
  latest=startAtMs;
  finish(active,'replaced');
  const a=active={ev:Object.freeze({id,targetId,hp,seed,startAtMs}),ready:false,mono:false,prev:null,debt:0,raf:null};
  document.addEventListener('visibilitychange',visibility);
  prepare().then(()=>{
   if(a!==active)return;
   a.ready=true;begin(a)
  }).catch(err=>{if(a===active){finish(a,'error');onError(err)}});
  return true
 }
 function dispose(){
  if(closed)return;
  closed=true;stop();seen.clear();
  if(ac)ac.close().catch(()=>{});clip=null;ac=null;pendingAudio=null
 }
 return Object.freeze({prepare,play,stop,dispose,unlockAudio,setVolume,
  get playing(){return !!active},get pixelBudget(){return budget},resetQuality(){budget=maxPixels}})
}


root.BloodSealGrand=Object.freeze({duration,impact,hitstop,fps,isInHitstop,isMonochrome,animationTime,sceneTime,frameIndex,preload,resize,draw,imageToken,clear,monoFilter,createPlayer});
})(globalThis);
