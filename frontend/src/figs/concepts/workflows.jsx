// Concepts › Workflows: the figures of content/articles/concepts/workflows.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words,InTurn}from"../quiet.jsx";

// why one row: the happy path reads left to right, and the single way out drops below it
function StatesFig({uid=""}){const M=`wo${uid}`,S=["placed","paid","accepted","picked up","delivered"];
return <Art h={170} id={`wot${uid}`} label="The states of an order: placed, paid, accepted, picked up, delivered. From paid, instead of accepted, an order can become cancelled, when Sofia cancels or the restaurant says no.">
<Mk m={M}/>{S.map((t,i)=><g key={t}><Node x={10+i*133} y={34} w={88} h={40} t={t} c={i===4?BLUE:undefined} fill={i===4?LB:undefined}/>{i<4&&<Ar x1={98+i*133} y1={54} x2={141+i*133} y2={54} m={M}/>}</g>)}
<Ar x1={187} y1={74} x2={187} y2={114} m={M} c={RED}/><Node x={143} y={116} w={88} h={40} t="cancelled" c={RED} fill={LR}/>
<Words x={200} y={98} t="Sofia cancels, or the restaurant says no" a="start"/></Art>}

// why animated: "in reverse order" is an order in time, so the steps and then the repairs arrive one after another
function SagaFig({still,uid=""}){const M=`ws${uid}`;
const steps=[<g><Node x={10} y={36} w={150} h={44} t="1 · Order placed" s="done" c={BLUE} fill={LB}/></g>,
<g><Ar x1={160} y1={58} x2={238} y2={58} m={M}/><Node x={240} y={36} w={150} h={44} t="2 · Take $20" s="done" c={BLUE} fill={LB}/></g>,
<g><Ar x1={390} y1={58} x2={478} y2={58} m={M}/><Node x={480} y={36} w={150} h={44} t="3 · Restaurant" s="says no" c={RED} fill={LR}/></g>,
<g><Ar x1={530} y1={80} x2={392} y2={136} m={M} c={RED}/><Node x={240} y={120} w={150} h={44} t="4 · Refund $20" s="undoes step 2"/></g>,
<g><Ar x1={240} y1={142} x2={162} y2={142} m={M}/><Node x={10} y={120} w={150} h={44} t="5 · Cancelled" s="undoes step 1" c={RED} fill={LR}/></g>];
return <Art h={180} id={`wst${uid}`} label="The order is placed and $20 are taken, then the restaurant says no. The finished steps are undone in reverse order: first the $20 are refunded, then the order is marked cancelled.">
<Mk m={M}/><Words x={10} y={20} t="forward →" a="start"/><Words x={10} y={106} t="← repair, last step first" a="start"/><InTurn still={still} steps={steps}/></Art>}

export const FIGS={
"order-states":{C:StatesFig,ar:640/170,title:()=>"THE STATES OF AN ORDER"},
"saga-refund":{C:SagaFig,ar:640/180,title:()=>"UNDO IN REVERSE ORDER"},
};
