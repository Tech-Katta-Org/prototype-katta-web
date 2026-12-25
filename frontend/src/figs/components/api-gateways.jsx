// Components › API gateways: the figures of content/articles/components/api-gateways.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why one straight line with exits downward: a request goes on only if it passes, and each check has its own way out
function FrontFig({uid=""}){const M=`gf${uid}`;
const checks=[[100,96,"Size, form","refused"],[216,76,"Login","refused"],[312,112,"Limit per caller","429"]];
return <Art h={196} id={`gft${uid}`} label="A request passes three checks in a row: size and form, login, and a limit per caller. Each check can refuse it; the limit answers 429. A request that passes is routed by its path, here to the order service, not to the menu or payment service.">
<Mk m={M}/><Words x={10} y={20} t="cheap checks first" a="start"/>
<Node x={10} y={52} w={70} h={44} t="Request"/><Ar x1={80} y1={74} x2={98} y2={74} m={M}/>
{checks.map(([x,w,t,no])=><g key={t}><Node x={x} y={52} w={w} h={44} t={t}/><Ar x1={x+w} y1={74} x2={x+w+(x===312?18:18)} y2={74} m={M}/>
<Ar x1={x+w/2} y1={96} x2={x+w/2} y2={140} m={M} c={RED}/><Node x={x+w/2-38} y={142} w={76} h={32} t={no} c={RED} fill={LR} dash/></g>)}
<Node x={444} y={52} w={76} h={44} t="Route" s="by path" c={BLUE} fill={LB}/><Words x={482} y={118} t="/orders" c={BLUE}/>
<Node x={556} y={20} w={74} h={32} t="Orders" c={BLUE} fill={LB}/><Node x={556} y={60} w={74} h={32} t="Menus"/><Node x={556} y={100} w={74} h={32} t="Payments"/>
<Ar x1={520} y1={64} x2={554} y2={38} m={M} c={BLUE}/><Ar x1={520} y1={74} x2={554} y2={76} m={M} c={GREY} dash/><Ar x1={520} y1={84} x2={554} y2={114} m={M} c={GREY} dash/></Art>}

export const FIGS={
"gw-front":{C:FrontFig,ar:640/196,title:()=>"THREE CHECKS, THEN A ROUTE"},
};
