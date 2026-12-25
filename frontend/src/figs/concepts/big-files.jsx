// Concepts › Big files: the figures of content/articles/concepts/big-files.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why all sixteen squares: one red square among sixteen is the saving
function PartsFig({uid=""}){const M=`bm${uid}`;
return <Art h={190} id={`bmt${uid}`} label="A video of 1.6 GB is cut into 16 parts of 100 MB. Parts 1 to 15 are stored. The connection breaks during part 16, and only part 16 is sent again.">
<Mk m={M}/><Words x={18} y={22} t="1.6 GB video = 16 parts of 100 MB" a="start" b/>
{Array.from({length:16},(_,i)=>{const x=18+i*38,bad=i===15;return <g key={i}><rect x={x} y={34} width={34} height={40} rx="5" fill={bad?LR:LB} stroke={bad?RED:BLUE}/><Words x={x+17} y={58} t={i+1}/></g>})}
<X x={605} y={88}/><Words x={592} y={92} t="connection breaks in part 16" a="end" c={RED}/>
<line x1={18} y1={82} x2={584} y2={82} stroke={BLUE}/><Words x={200} y={100} t="1 to 15: stored, not sent again" c={BLUE}/>
<Node x={240} y={134} w={160} h={44} t="Storage" s="confirms each part"/>
<Ar x1={605} y1={100} x2={402} y2={150} m={M} c={BLUE} dash/><Words x={505} y={164} t="only part 16 again" a="start"/></Art>}

// why the refused state below: it leaves the same place as ready, and ends there
function StatesFig({uid=""}){const M=`bs${uid}`;
return <Art h={170} id={`bst${uid}`} label="The state of a file's row: uploading, then checking, then ready, or refused. Customers see only files that are ready.">
<Mk m={M}/><Node x={20} y={40} w={130} h={44} t="uploading"/><Ar x1={150} y1={62} x2={248} y2={62} m={M}/><Words x={199} y={55} t="stored"/>
<Node x={250} y={40} w={130} h={44} t="checking" s="by a worker"/><Ar x1={380} y1={62} x2={478} y2={62} m={M}/><Words x={429} y={55} t="passes"/>
<Node x={480} y={40} w={140} h={44} t="ready" c={BLUE} fill={LB}/><Words x={550} y={28} t="customers see only this" c={BLUE}/>
<Ar x1={340} y1={84} x2={478} y2={136} m={M} c={RED}/><Words x={396} y={130} t="fails" a="end" c={RED}/><Node x={480} y={116} w={140} h={44} t="refused" c={RED} fill={LR}/></Art>}

export const FIGS={
"multipart":{C:PartsFig,ar:640/190,title:()=>"SIXTEEN PARTS, ONE BREAK"},
"file-states":{C:StatesFig,ar:640/170,title:()=>"FROM UPLOAD TO READY"},
};
