import{i as H$1,n as F$1,t as E$1}from"./chunk-SkGxJy5J.js";var O=[`normal`,`narration`,`location`,`scene`];var S=[`normal`,`thought`,`shout`,`whisper`];var y=[`none`,`shake`,`pop`,`pulse`,`float`];var B=[`none`,`jump`,`tremble`,`zoom`,`nod`,`sway`,`droop`];var N=[`none`,`surprise`,`question`,`anger`,`sweat`,`heart`,`note`,`silence`];var A={kind:`normal`,shape:`normal`,bubbleAnimation:`none`,portraitEmote:`none`,emotionMark:`none`,flipped:!1,exited:!1};var v={surprise:`！`,question:`？`,anger:`💢`,sweat:`💧`,heart:`♥`,note:`♪`,silence:`…`};var M=`flip`;var g=`exit`;var p={kind:`kind:`,shape:`shape:`,bubbleAnimation:`bubble:`,portraitEmote:`portrait:`,emotionMark:`mark:`};function m(t,o){return t.includes(o)}function F(t){let o=[];return t.kind!==`normal`&&o.push(p.kind+t.kind),t.shape!==`normal`&&o.push(p.shape+t.shape),t.bubbleAnimation!==`none`&&o.push(p.bubbleAnimation+t.bubbleAnimation),t.portraitEmote!==`none`&&o.push(p.portraitEmote+t.portraitEmote),t.emotionMark!==`none`&&o.push(p.emotionMark+t.emotionMark),t.flipped&&o.push(M),t.exited&&o.push(g),o.join(` `)}function Y(t){let o=E$1({},A);if(t==null)return o;for(let e of t.split(/\s+/))if(!(e.length<1)){if(e===M)o.flipped=!0;else if(e===g)o.exited=!0;else if(e.startsWith(p.kind)){let n=e.slice(p.kind.length);m(O,n)&&(o.kind=n)}else if(e.startsWith(p.shape)){let n=e.slice(p.shape.length);m(S,n)&&(o.shape=n)}else if(e.startsWith(p.bubbleAnimation)){let n=e.slice(p.bubbleAnimation.length);m(y,n)&&(o.bubbleAnimation=n)}else if(e.startsWith(p.portraitEmote)){let n=e.slice(p.portraitEmote.length);m(B,n)&&(o.portraitEmote=n)}else if(e.startsWith(p.emotionMark)){let n=e.slice(p.emotionMark.length);m(N,n)&&(o.emotionMark=n)}}return o}function X(t,o){if(t!=null&&t.length>0)return Y(t);let i=x(o),{text:e}=i;return H$1(i,[`text`])}function h(t,o){return o==null?``:t!=null&&t.length>0?o:q(o).text}var I=`反転`;var $=`退場`;var H={narration:`地の文`,location:`ロケーション`,scene:`場面転換`};var K={thought:`もやもや`,shout:`叫び`,whisper:`ささやき`};var P={shake:`ゆれ`,pop:`ぽよん`,pulse:`ドキドキ`,float:`ふわふわ`};var j={jump:`ジャンプ`,tremble:`ぶるぶる`,zoom:`ズーム`,nod:`うなずき`,sway:`ゆらゆら`,droop:`しょんぼり`};var R=/\s*〔([^〔〕]+)〕\s*$/;function b(t){return new Map(Object.entries(t).map(([o,e])=>[e,o]))}var U=b(H);var V=b(K);var D=b(P);var G=b(j);var _=b(v);function x(t){let o=F$1(E$1({},A),{text:t}),e=R.exec(t);if(!e)return o;let n=e[1].split(`・`).map(c=>c.trim());if(n.length<1)return o;let i=E$1({},A),s=new Set;for(let c of n){if(c===I){if(s.has(`flip`))return o;s.add(`flip`),i.flipped=!0;continue}if(c===$){if(s.has(`exit`))return o;s.add(`exit`),i.exited=!0;continue}let a=U.get(c);if(a){if(s.has(`kind`))return o;s.add(`kind`),i.kind=a;continue}let r=V.get(c);if(r){if(s.has(`shape`))return o;s.add(`shape`),i.shape=r;continue}let f=D.get(c);if(f){if(s.has(`bubble`))return o;s.add(`bubble`),i.bubbleAnimation=f;continue}let l=G.get(c);if(l){if(s.has(`portrait`))return o;s.add(`portrait`),i.portraitEmote=l;continue}let u=_.get(c);if(u){if(s.has(`mark`))return o;s.add(`mark`),i.emotionMark=u;continue}return o}return F$1(E$1({},i),{text:t.slice(0,e.index)})}function q(t){let o=x(t);return o.text===t?{text:t,suffix:``}:{text:o.text,suffix:t.slice(o.text.length).trim()}}var E={"&":`&amp;`,"'":`&#x27;`,"`":`&#x60;`,'"':`&quot;`,"<":`&lt;`,">":`&gt;`};var L=(()=>{class t{static{this.STYLE_BLOCK=`<style>.m{display:flex;align-items:flex-start;margin:2px 0;line-height:1.5}.tb{flex:0 0 auto;color:#888;font-size:.85em;margin-right:4px;padding-top:11px}.tm{flex:0 0 auto;width:48px;color:#888;font-size:.85em;padding-top:11px}.tc{flex:0 0 auto;margin-right:4px;padding-top:11px}.av{display:inline-block;width:40px;height:40px;vertical-align:middle;margin-right:6px}.ap{border:1px solid #ccc;border-radius:4px;background:#fff;object-fit:cover;object-position:50% 0}.ct{flex:1 1 auto;min-width:0}.bq{margin:0 4px 0 0;padding:2px 8px;border-left:3px solid #aaa;color:#666;font-size:.9em;background:#f7f7f7;display:inline-block;max-width:70%;vertical-align:middle}.bn{font-weight:bold;margin-right:4px}.ai{max-width:180px;max-height:120px;width:auto;height:auto;object-fit:contain;border:1px solid #ccc;border-radius:4px;background:#fff;vertical-align:top;margin:2px 4px 2px 0}.aw{display:block;margin-top:6px;white-space:normal}</style>
`}static escapeHtml(e){return typeof e!=`string`?String(e):e.replace(/[&'`"<>]/g,i=>E[i]??i).replace(/[|｜]([^|｜\s]+?)《(.+?)》/g,`<ruby>$1<rt>$2</rt></ruby>`).replace(/\s/g,` `)}static escapeHtmlLines(e){return e.split(/\r?\n/).map(n=>t.escapeHtml(n)).join(`<br>`)}static formatMessageStandard(e,n,i,s,c,a){if(!i)return``;let r=`<div class="m">`;if(n&&(r+=`<span class="tb">[${t.escapeHtml(n)}]</span>`),e){let u=new Date(i.timestamp),w=`${(`00`+u.getHours()).slice(-2)}:${(`00`+u.getMinutes()).slice(-2)}`;r+=`<span class="tm">${w}</span>`}r+=t.formatPortraitImage(i,c),r+=`<div class="ct">`,r+=t.formatReferenceBlock(i,a),r+=`<font color='`,i.messColor&&(r+=i.messColor.toLowerCase()),r+=`'>`;let f=t.decode(i.name,a);r+=`<b>`,f&&(r+=t.escapeHtml(f)),r+=`</b>`;let l=t.canSee(i,s);if(r+=`：`,!i.isSecret||l){let u=h(i.vnEmote,t.decode(i.text,a));u&&(r+=t.escapeHtmlLines(u)),r+=t.formatAttachmentImages(i,c)}else r+=`（シークレットダイス）`;return i.fixd&&(r+=` (編集済)`),r+=`</font>`,r+=`</div></div>
`,r}static formatMessageCoc(e,n,i,s,c){if(!n)return``;let a=``;a+=`    <div class="m" style="color:${n.messColor.toLowerCase()}">
`,a+=`      <span class="tc"> [${e}]</span>
`,a+=`      ${t.formatPortraitImage(n,s)}
`,a+=`      <div class="ct">
`,a+=`        `;let r=t.formatReferenceBlock(n,c);r&&(a+=r);let f=t.decode(n.name,c);a+=`<span>${t.escapeHtml(f).replace(`<`,``).replace(`>`,``)}</span> `;let l=t.canSee(n,i);if(!n.isSecret||l){let u=h(n.vnEmote,t.decode(n.text,c));u&&(a+=t.escapeHtmlLines(u).replace(/→/g,`＞`)),a+=t.formatAttachmentImages(n,s)}else a+=`（シークレットダイス）`;return n.fixd&&(a+=` (編集済)`),a+=`
`,a+=`      </div>
`,a+=`    </div>
`,a+=`    
`,a}static decode(e,n){return e==null?``:n?n(e):e}static canSee(e,n){return n!=null?e.isSentBy(n):e.isSendFromSelf}static exportTabHtml(e,n,i,s){let c=`<?xml version='1.0' encoding='UTF-8'?>
<!DOCTYPE html PUBLIC '-//W3C//DTD XHTML 1.0 Transitional//EN' 'http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd'>
<html xmlns='http://www.w3.org/1999/xhtml' lang='ja'>
  <head>
    <meta http-equiv='Content-Type' content='text/html; charset=UTF-8' />
    <title>\u30C1\u30E3\u30C3\u30C8\u30ED\u30B0\uFF1A${t.escapeHtml(e.name)}</title>
    ${t.STYLE_BLOCK}  </head>
  <body>
`,a=[];for(let r of e.chatMessages)t.isVisibleMessage(r,n)&&a.push(t.formatMessageStandard(!0,``,r,n,i,s));return c+a.join(``)+`
  </body>
</html>`}static exportTabHtmlCoc(e,n,i,s){let c=`<!DOCTYPE html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="X-UA-Compatible" content="ie=edge" />
    <title>Udonalium Axe - logs</title>
    ${t.STYLE_BLOCK}  </head>
  <body>

`,a=[];for(let r of e.chatMessages)t.isVisibleMessage(r,n)&&a.push(t.formatMessageCoc(t.escapeHtml(e.name),r,n,i,s));return c+a.join(``)+`  </body>
</html>`}static exportAllTabsHtml(e,n,i,s,c){return`<?xml version='1.0' encoding='UTF-8'?>
<!DOCTYPE html PUBLIC '-//W3C//DTD XHTML 1.0 Transitional//EN' 'http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd'>
<html xmlns='http://www.w3.org/1999/xhtml' lang='ja'>
  <head>
    <meta http-equiv='Content-Type' content='text/html; charset=UTF-8' />
    <title>\u30C1\u30E3\u30C3\u30C8\u30ED\u30B0\uFF1A\u5168\u30BF\u30D6</title>
    ${t.STYLE_BLOCK}  </head>
  <body>
`+t.mergeTabMessages(t.spokenTabs(e),(f,l)=>t.formatMessageStandard(!!n,f,l,i,s,c),i)+`
  </body>
</html>`}static exportAllTabsHtmlCoc(e,n,i,s){return`<!DOCTYPE html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="X-UA-Compatible" content="ie=edge" />
    <title>Udonalium Axe - logs</title>
    ${t.STYLE_BLOCK}  </head>
  <body>

`+t.mergeTabMessages(t.spokenTabs(e),(r,f)=>t.formatMessageCoc(r,f,n,i,s),n)+`  </body>
</html>`}static spokenTabs(e){return e.filter(n=>!n.isSystemTab)}static isVisibleMessage(e,n){let i=e.to;return i?n!=null?i===n||e.from===n:e.isDisplayable:!0}static mergeEntries(e,n){if(!e||e.length===0)return[];let i=e.length,s=new Array(i).fill(0),c=[];for(;;){let a=-1,r=-1;for(let l=0;l<i;l++){if(e[l].chatMessages.length<=s[l])continue;let u=e[l].chatMessages[s[l]].placedAt;(r===-1||u<r)&&(r=u,a=l)}if(a===-1)break;let f=e[a].chatMessages[s[a]];t.isVisibleMessage(f,n)&&c.push({tab:e[a],tabIndex:a,message:f}),s[a]++}return c}static mergeTabMessages(e,n,i){return t.mergeEntries(e,i).map(s=>n(s.tab.name,s.message)).join(``)}static formatPortraitImage(e,n){let i=e.image,s=i?n?.(i)??i.url:``;if(!i||!s)return`<span class="av"></span>`;let c=e.name||`portrait`;return`<img data-img-key="${t.escapeAttribute(s)}" alt="${t.escapeAttribute(c)}" class="av ap" />`}static formatReferenceBlock(e,n){let i=e.quoteOf?e.quoteOfMessage:null,s=e.replyTo?e.replyToMessage:null;if(!i&&!s)return``;let c=[];return i&&c.push(t.formatReferenceBlockBody({label:`引用`,icon:`❝`,target:i,maxTextLength:280,textDecoder:n})),s&&c.push(t.formatReferenceBlockBody({label:`返信先`,icon:`↩`,target:s,maxTextLength:120,textDecoder:n})),c.join(``)}static referenceExcerpt(e,n,i){let s=h(e.vnEmote,t.decode(e.text,i)).replace(/\s+/g,` `).trim();return s.length>n?s.slice(0,n)+`…`:s}static formatReferenceBlockBody(e){let{label:n,icon:i,target:s,maxTextLength:c,textDecoder:a}=e,r=t.decode(s.name,a),f=t.referenceExcerpt(s,c,a);return`<blockquote class="bq"><span class="bn">${i} ${t.escapeHtml(r||n)}</span><span>${t.escapeHtml(f)}</span></blockquote><br>`}static formatAttachmentImages(e,n){let i=e.attachmentImages??[];if(i.length<1)return``;let s=i.map(c=>{let a=n?.(c)??c.url;if(!a)return``;let r=c.name||`添付画像`;return`<img data-img-key="${t.escapeAttribute(a)}" alt="${t.escapeAttribute(r)}" class="ai" />`}).filter(c=>c.length>0).join(``);return s?`<span class="aw">${s}</span>`:``}static escapeAttribute(e){return e.replace(/[&'`"<>]/g,n=>E[n]??n)}}return t})();export{v as a,h as i,L as n,X as r,F as t};