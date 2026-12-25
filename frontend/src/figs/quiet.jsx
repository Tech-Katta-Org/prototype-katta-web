// Why this file: the Learn figures are small and calm, and need words of at least 11 units, which the boxes in parts.jsx do not give.
// Kept beside parts.jsx and not in concepts/, so the frontend's figure manifest (./*/*.jsx) does not read it as a module of drawings.
import React from"react";import{Ar,Show,pace,INK,GREY,BLUE,LB}from"./parts.jsx";import{BG}from"./palette.js";

// why inline: the site's class gives chips 10 units, too small once a phone shrinks the drawing
export const Words=({x,y,t,a="middle",c,b})=><text x={x} y={y} textAnchor={a} className={b?"fb":"fl"} style={{fontSize:b?12:11,fill:c}}>{t}</text>;
// why one box for all: the same corner, weight and two lines in every drawing, so they read as one set
export const Node=({x,y,w,h=36,t,s,c=GREY,fill=BG,dash})=><g><rect x={x} y={y} width={w} height={h} rx="7" fill={fill} stroke={c} strokeWidth={c===BLUE?1.5:1} strokeDasharray={dash?"4 3":undefined}/><Words x={x+w/2} y={y+(s?h/2-3:h/2+4)} t={t} b/>{s&&<Words x={x+w/2} y={y+h/2+12} t={s}/>}</g>;
// why stops 2 short: the arrowhead must touch the lifeline or box it points at, not run into it
export const Say=({x1,x2,y,t,m,c=INK,dash,tx})=><g><Ar x1={x1} y1={y} x2={x2+(x2>x1?-2:2)} y2={y} m={m} c={c} dash={dash}/><Words x={tx??(x1+x2)/2} y={y-7} t={t} c={c===INK?undefined:c}/></g>;
// why a lane helper: the two sequence drawings show who did what, and in which order, the same way
export const Lane=({x,t,y1})=><g><Words x={x} y={24} t={t} b/><line x1={x} y1={34} x2={x} y2={y1} stroke={GREY} strokeDasharray="3 3"/></g>;
// why slow: each step is read before the next arrives
const LOOP=pace(12);
// why steps stay once shown: the last frame, and the still drawing, hold the whole story
export const InTurn=({still,steps})=>steps.map((step,i)=>still?<g key={i}>{step}</g>:<Show key={i} t0={.02+i*.14} t1={1} dur={LOOP}>{step}</Show>);
// why a title inside the svg: it is what a screen reader says instead of the picture
export const Art=({h,id,label,children})=><svg viewBox={`0 0 640 ${h}`} role="img" aria-labelledby={id}><title id={id}>{label}</title>{children}</svg>;
// why one helper: the two "a queue fills, then drains" drawings must be read the same way. `top` and `end` are the two minutes, `words` the labels
export const Hill=({M,peak,top,end,words:[inSpike,after,later]})=>{const x=m=>70+m*(526/end),B=180,T=52;
return <g><Words x={10} y={20} t="messages waiting" a="start"/>
<polygon points={`${x(0)},${B} ${x(top)},${T} ${x(end)},${B}`} fill={LB} stroke={BLUE} strokeWidth="1.5"/>
<line x1={60} y1={B} x2={620} y2={B} stroke={INK}/><line x1={x(top)} y1={T} x2={x(top)} y2={B} stroke={GREY} strokeDasharray="3 3"/>
<Words x={x(top)+10} y={T-6} t={peak} a="start" b/>
{inSpike.map((t,i)=><Words key={t} x={20} y={70+i*16} t={t} a="start"/>)}{after.map((t,i)=><Words key={t} x={624} y={84+i*16} t={t} a="end"/>)}
<Words x={x(0)} y={198} t="minute 0"/><Words x={x(top)} y={198} t={`minute ${top}`}/><Words x={x(end)} y={198} t={`minute ${end}`}/>
<Words x={624} y={220} t={later} a="end" c={BLUE}/></g>};
