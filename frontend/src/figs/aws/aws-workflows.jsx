// AWS › Step Functions, Scheduler or Airflow: the figure of content/learn-aws/aws-workflows.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why this order: the money comes first, so every later failure has something to give back
const STEPS=["Take the money","Tell the restaurant","Find a rider","Send the receipt"];

// why the way back is red, dashed and on its own row: it must not read as a fifth step
function StepsFig({uid=""}){const M=`aw${uid}`;
return <Art h={200} id={`awt${uid}`} label="Four steps in order: take the money, tell the restaurant, find a rider, send the receipt. When no rider is found, the workflow goes back: cancel at the restaurant, then return the money.">
<Mk m={M}/>
{STEPS.map((t,i)=><g key={t}>{i>0&&<Ar x1={i*164-22} y1={42} x2={i*164+4} y2={42} m={M} c={BLUE}/>}
<Node x={6+i*164} y={20} w={136} h={44} t={t} c={BLUE} fill={LB}/></g>)}
<Ar x1={402} y1={64} x2={402} y2={126} m={M} c={RED} dash/><Words x={412} y={99} t="no rider found" a="start" c={RED}/>
<Node x={334} y={128} w={136} h={44} t="Cancel" s="at the restaurant" c={RED} fill={LR} dash/>
<Ar x1={334} y1={150} x2={308} y2={150} m={M} c={RED} dash/>
<Node x={170} y={128} w={136} h={44} t="Return" s="the money" c={RED} fill={LR} dash/>
<Words x={6} y={194} t="The way back undoes earlier steps" a="start" c={RED}/></Art>}

export const FIGS={
"aws-order-steps":{C:StepsFig,ar:640/200,title:()=>"FORWARD, OR ALL THE WAY BACK"},
};
