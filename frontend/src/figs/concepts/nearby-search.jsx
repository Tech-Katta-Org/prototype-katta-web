// Concepts › Nearby search: the figures of content/articles/concepts/nearby-search.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Words}from"../quiet.jsx";

// why these numbers: a cell is 3.7 km by 4.9 km, so at 16 units a km it is 59 by 78 and the 3 km circle has radius 48
const CW=59,CH=78,X0=150,Y0=14,SX=X0+2*CW-6,SY=Y0+CH*1.5,R=48;
// why places on both sides of the circle: the cells return some that the distance then drops
const NEAR=[[236,108],[290,150],[250,162]],FAR=[[166,32],[188,214],[316,230],[308,38],[170,128],[236,232],[206,56]];

// why to scale: that nine cells reach past 3 km in every direction can be seen, not only read
function CellsFig({uid=""}){
return <Art h={262} id={`nct${uid}`} label="Nine five-letter cells, each 3.7 km wide and 4.9 km high, around Sofia's cell. She lives at its edge, and a pizza place 50 m away is in the next cell. A circle of 3 km around her lies inside the nine cells. Places in the cells but outside the circle are greyed.">
{[0,1,2].map(i=>[0,1,2].map(j=><rect key={`${i}${j}`} x={X0+i*CW} y={Y0+j*CH} width={CW} height={CH} fill={i===1&&j===1?LB:BG} stroke={GREY}/>))}
<circle cx={SX} cy={SY} r={R} fill="none" stroke={BLUE} strokeWidth="1.5"/>
{FAR.map(([x,y])=><circle key={`${x}${y}`} cx={x} cy={y} r="4" fill={GREY}/>)}{NEAR.map(([x,y])=><circle key={`${x}${y}`} cx={x} cy={y} r="4" fill={BLUE}/>)}
<circle cx={SX} cy={SY} r="5" fill={INK}/><Words x={SX-9} y={SY+4} t="Sofia" a="end" b/><circle cx={SX+10} cy={SY} r="4" fill={RED}/>
<line x1={SX+15} y1={SY} x2={342} y2={SY} stroke={RED}/><Words x={348} y={SY-3} t="pizza place, 50 m away" a="start" c={RED}/><Words x={348} y={SY+13} t="but in the next cell" a="start" c={RED}/>
<Words x={10} y={36} t="5 letters," a="start" b/><Words x={10} y={52} t="in New York:" a="start"/><Words x={10} y={68} t="3.7 km × 4.9 km" a="start"/>
<Words x={348} y={66} t="blue circle: 3 km" a="start" c={BLUE}/><Words x={348} y={222} t="grey: in the nine cells," a="start"/><Words x={348} y={238} t="but more than 3 km away" a="start"/></Art>}

// why the split is computed: a square is cut into four only where it is, again and again, around the centre
const squares=(x,y,s,d)=>{const near=Math.max(x-160,0,160-x-s)<1&&Math.max(y-130,0,130-y-s)<1;
return (d<2||near)&&d<4?[0,1,2,3].flatMap(k=>squares(x+(k%2)*s/2,y+(k>>1)*s/2,s/2,d+1)):[[x,y,s]]};
// why a golden-angle spiral: many dots in the middle and few outside, the same on every draw
const DOTS=Array.from({length:110},(_,i)=>{const r=112*Math.pow((i+1)/110,2.1),a=i*2.39996;return[160+r*Math.cos(a),130+r*Math.sin(a)]});

// why squares beside the words: the sizes are the whole idea
function QuadFig({uid=""}){
return <Art h={262} id={`nqt${uid}`} label="A square map split into four again and again, only where it holds too many places. In the crowded centre the squares are small; outside they stay large.">
{squares(40,10,240,0).map(([x,y,s])=><rect key={`${x} ${y}`} x={x} y={y} width={s} height={s} fill={BG} stroke={GREY}/>)}
{DOTS.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="1.8" fill={BLUE}/>)}
<Words x={316} y={66} t="more than 100 places in a square:" a="start" b/><Words x={316} y={84} t="split it into four" a="start"/>
<Words x={316} y={134} t="busy centre: small squares" a="start" c={BLUE}/><Words x={316} y={200} t="countryside: large squares" a="start"/></Art>}

export const FIGS={
"geo-cells":{C:CellsFig,ar:640/262,title:()=>"NINE CELLS, THEN THE DISTANCE"},
"prox-quadtree":{C:QuadFig,ar:640/262,title:()=>"SPLIT ONLY WHERE IT IS FULL"},
};
