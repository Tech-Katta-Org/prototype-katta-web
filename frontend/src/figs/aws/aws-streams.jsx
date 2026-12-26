// AWS › Kinesis, MSK, Firehose and Flink: the figure of content/learn-aws/aws-streams.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,GREY,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why each reader stands under its own place in the stream: the upright arrow is its bookmark, so none crosses another
const READERS=[["Arrival Time",176,120,true],["Rider Pay",450,110],["Map",580,100]];

// why the old place stays as a dashed mark: it shows that one bookmark moved while the events and the other two stayed
function ReadersFig({uid=""}){const M=`ar${uid}`;
return <Art h={222} id={`art${uid}`} label="One stream of rider locations, from 13:00 until now. Three readers, Map, Arrival Time and Rider Pay, each have their own bookmark. Arrival Time moved its bookmark back to 13:00. The other two did not move.">
<Mk m={M}/>
<Words x={6} y={48} t="Rider locations" a="start" b/>
<rect x={164} y={30} width={470} height={28} rx="7" fill="none" stroke={GREY}/>
{Array.from({length:23},(_,i)=><rect key={i} x={172+i*20} y={37} width="12" height="14" rx="2" fill={BLUE}/>)}
<Words x={176} y={20} t="13:00"/><Words x={620} y={20} t="now"/>
<line x1={346} y1={58} x2={346} y2={104} stroke={GREY} strokeDasharray="4 3"/>
<Ar x1={346} y1={104} x2={180} y2={104} m={M} c={BLUE} dash/><Words x={262} y={94} t="moved back to 13:00" c={BLUE}/>
{READERS.map(([name,x,w,moved])=><g key={name}><Ar x1={x} y1={148} x2={x} y2={61} m={M} c={moved?BLUE:undefined}/>
<Node x={x-w/2} y={150} w={w} h={44} t={name} s="own bookmark" c={moved?BLUE:GREY} fill={moved?LB:undefined}/></g>)}
<Words x={634} y={216} t="These two did not move" a="end"/></Art>}

export const FIGS={
"aws-stream-readers":{C:ReadersFig,ar:640/222,title:()=>"ONE STREAM, THREE BOOKMARKS"},
};
