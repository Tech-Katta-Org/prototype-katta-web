// Concepts › CAP theorem: the figures of content/articles/concepts/cap-theorem.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,INK,GREY,RED,LR}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why mirrored: both sides do the same right thing with what they know, and the fault is only in the sum
function CutFig({uid=""}){const M=`cp${uid}`;
return <Art h={220} id={`cpt${uid}`} label="The link between the US side and the European side is cut. Sofia pays $50 with the gift card in New York. Ben pays $50 with the same card in London, where the card still shows $50. $100 have been paid with a $50 card.">
<Mk m={M}/><Node x={40} y={10} w={170} h={34} t="Sofia, New York"/><Node x={430} y={10} w={170} h={34} t="Ben, London"/>
<Ar x1={125} y1={44} x2={125} y2={78} m={M}/><Ar x1={515} y1={44} x2={515} y2={78} m={M}/><Words x={136} y={65} t="pays $50" a="start"/><Words x={504} y={65} t="pays $50" a="end"/>
<Node x={40} y={80} w={170} h={52} t="US side" s="card shows $50"/><Node x={430} y={80} w={170} h={52} t="European side" s="still shows $50"/>
<line x1={210} y1={106} x2={296} y2={106} stroke={GREY} strokeWidth="2"/><line x1={344} y1={106} x2={430} y2={106} stroke={GREY} strokeWidth="2"/><X x={320} y={106} r={9}/><Words x={320} y={86} t="link cut" c={RED}/>
<Ar x1={125} y1={132} x2={188} y2={180} m={M}/><Ar x1={515} y1={132} x2={452} y2={180} m={M}/>
<Node x={190} y={162} w={260} h={48} t="$100 paid" s="with a card of $50" c={RED} fill={LR}/></Art>}

export const FIGS={
"cp-partition":{C:CutFig,ar:640/220,title:()=>"THE LINK IS CUT"},
};
