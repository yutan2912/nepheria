var f=`nepheria.screenlog.v1`;var r=[];var c=Date.now();var a=!1;var s=null;var g=new Set;function S(){if(!a){a=!0;try{let t=typeof sessionStorage<`u`?sessionStorage.getItem(f):null;if(!t)return;let e=JSON.parse(t);typeof e.origin==`number`&&Array.isArray(e.entries)&&(c=e.origin,r=e.entries.filter(n=>n&&typeof n.t==`number`&&typeof n.k==`string`&&typeof n.m==`string`).slice(-200))}catch(t){}}}function d(){try{typeof sessionStorage<`u`&&sessionStorage.setItem(f,JSON.stringify({origin:c,entries:r}))}catch(t){}}function m(t,e){try{S();let n=e.length>400?`${e.slice(0,400)}\u2026`:e;r.push({t:Date.now()-c,k:t,m:n}),r.length>200&&r.splice(0,r.length-200),s||(s=setTimeout(()=>{s=null,d()},400));for(let o of g)o()}catch(n){}}function y(){return S(),r}function E(t){let e=Math.max(0,t)/1e3;return e<100?e.toFixed(1):String(Math.round(e))}function h(t=y()){return t.map(e=>`${E(e.t).padStart(6)}s ${e.k.padEnd(6)} ${e.m}`).join(`
`)}var u=null;function x(t){u=t}var l=new Map;function A(t,e){l.set(t,e)}function M(){let t;try{t=u?.()??``}catch(o){t=`(\u72B6\u614B\u3092\u53D6\u308C\u306A\u304B\u3063\u305F: ${String(o).slice(0,120)})`}let e=h(),n=``;for(let[o,p]of l)try{let i=p();i&&(n+=`---- ${o} ----
${i}
`)}catch(i){n+=`---- ${o}: \u53D6\u308C\u306A\u304B\u3063\u305F ${String(i).slice(0,100)}
`}return!t&&!e&&!n?``:`
==== \u753B\u9762\u306E\u8A18\u9332 ====
${t}${t?`
`:``}${n}----
${e||`(記録なし)`}
`}export{x as i,M as n,m as r,A as t};