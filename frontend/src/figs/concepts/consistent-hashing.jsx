// Concepts › Consistent hashing: the figures of content/articles/concepts/consistent-hashing.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Words}from"../quiet.jsx";

// why degrees clockwise from the top: every ring drawing reads the same way as the text, "the next one clockwise"
const at=(cx,cy,r,a)=>[cx+r*Math.sin(a*Math.PI/180),cy-r*Math.cos(a*Math.PI/180)];
// why a path of its own: an SVG arc needs both ends, and the large-arc flag for more than half a turn
const arc=(cx,cy,r,a,b)=>{const [x1,y1]=at(cx,cy,r,a),[x2,y2]=at(cx,cy,r,b);return `M${x1} ${y1}A${r} ${r} 0 ${(b-a+360)%360>180?1:0} 1 ${x2} ${y2}`};
// why round: a server is a point on the circle, not a box
const Point=({cx,cy,r,a,t,c=GREY,fill=BG,dash,size=13})=>{const [x,y]=at(cx,cy,r,a);return <g><circle cx={x} cy={y} r={size} fill={fill} stroke={c} strokeWidth="1.5" strokeDasharray={dash?"4 3":undefined}/><Words x={x} y={y+4} t={t} b/></g>};

// why only the new piece is coloured: it is all that changes hands
function RingFig({uid=""}){const M=`hr${uid}`,C=[320,134,92];
return <Art h={262} id={`hrt${uid}`} label="Servers A, B, C and D are points on a circle. A key goes clockwise to the next server. The new server E lands between D and A and takes over only the piece just before it, which was A's. All other keys stay.">
<Mk m={M}/><circle cx={320} cy={134} r={92} fill="none" stroke={GREY}/>
<path d={arc(...C,290,335)} fill="none" stroke={BLUE} strokeWidth="7"/>
<path d={arc(320,134,108,55,108)} fill="none" stroke={INK} markerEnd={`url(#${M})`}/>
<circle cx={at(...C,55)[0]} cy={at(...C,55)[1]} r="5" fill={INK}/>
{[["A",30],["B",120],["C",205],["D",290]].map(([t,a])=><Point key={t} cx={320} cy={134} r={92} a={a} t={t}/>)}
<Point cx={320} cy={134} r={92} a={335} t="E" c={BLUE} fill={LB} dash/>
<Words x={440} y={92} t="a key goes clockwise" a="start"/><Words x={440} y={108} t="to the next server: B" a="start"/>
<Words x={222} y={52} t="new server E takes" a="end" c={BLUE}/><Words x={222} y={68} t="only this piece," a="end" c={BLUE}/><Words x={222} y={84} t="which was A's" a="end" c={BLUE}/></Art>}

// why the same 20 squares twice: the eye counts the coloured ones. With hashes 0 to 19, those whose remainder by 4 and by 5 differ are 4 to 19
const RULES=[["with the remainder: 16 of 20 move",i=>i>=4,RED,LR],["on the circle: 4 of 20 move",i=>[3,8,12,17].includes(i),BLUE,LB]];
// why a grid and no rings: the question here is only how many keys move
function MoveFig({uid=""}){
return <Art h={162} id={`hmt${uid}`} label="The same 20 keys when a fifth server is added. With the remainder, 16 of the 20 move. On the circle, 4 of the 20 move.">
{RULES.map(([name,moved,c,fill],row)=><g key={row}><Words x={21} y={20+row*76} t={name} a="start" b/>
{Array.from({length:20},(_,i)=>{const x=21+i*30;return <g key={i}><rect x={x} y={30+row*76} width={26} height={26} rx="4" fill={moved(i)?fill:BG} stroke={moved(i)?c:GREY} strokeWidth={moved(i)?1.5:1}/><Words x={x+13} y={47+row*76} t={i+1}/></g>})}</g>)}
<Words x={618} y={158} t="coloured = moved" a="end"/></Art>}

// twelve points, three each for A to D, in the order they lie on the circle
const MANY=["A","C","B","D","C","A","D","C","B","A","C","D"];
// why arrows from each of C's points to the next one: they show where its keys go
function VnodesFig({uid=""}){const M=`hv${uid}`;
// why one function for both rings: the same rule, the next point clockwise, applied to 4 and to 12 points
const ring=(cx,names)=>{const step=360/names.length;return <g><circle cx={cx} cy={128} r={84} fill="none" stroke={GREY}/>
{names.map((t,i)=>t==="C"&&<g key={i}><path d={arc(cx,128,84,(i-1)*step,i*step)} fill="none" stroke={RED} strokeWidth="5"/><path d={arc(cx,128,104,i*step+2,(i+1)*step-4)} fill="none" stroke={INK} markerEnd={`url(#${M})`}/></g>)}
{names.map((t,i)=><Point key={i} cx={cx} cy={128} r={84} a={i*step} t={t} size={11} c={t==="C"?RED:GREY} fill={t==="C"?LR:BG} dash={t==="C"}/>)}</g>};
return <Art h={270} id={`hvt${uid}`} label="Left, one point for each server: C fails and all its keys go to one neighbour, D. Right, several points each: C's small pieces are followed by different servers, so its keys are shared among A, B and D.">
<Mk m={M}/><Words x={160} y={16} t="one point each" b/><Words x={480} y={16} t="several points each" b/>
{ring(160,["A","B","C","D"])}{ring(480,MANY)}
<Words x={160} y={260} t="C fails: all its keys go to D" c={RED}/><Words x={480} y={260} t="C fails: A, B and D share them" c={BLUE}/></Art>}

export const FIGS={
"hash-ring":{C:RingFig,ar:640/262,title:()=>"SERVERS ON A CIRCLE"},
"hash-move":{C:MoveFig,ar:640/162,title:()=>"ADDING A FIFTH SERVER"},
"ring-vnodes":{C:VnodesFig,ar:640/270,title:()=>"WHEN SERVER C FAILS"},
};
