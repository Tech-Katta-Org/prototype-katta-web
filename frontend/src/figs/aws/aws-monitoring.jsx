// AWS › CloudWatch, X-Ray and CloudTrail: the figure of content/learn-aws/aws-monitoring.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why the order runs along the top and the three tools stand under it: each tool is read with the question it answers
function ThreeQuestionsFig({uid=""}){const M=`am${uid}`;
return <Art h={270} id={`amt${uid}`} label="An order goes through the Orders service to the menu table. Numbers and log lines go to CloudWatch, which wakes a person and answers: is it wrong? The time of each step goes to X-Ray, which answers: where? A change of the table by a person goes to CloudTrail, which answers: who changed it?">
<Mk m={M}/>
<Node x={6} y={20} w={80} h={44} t="Order"/><Ar x1={86} y1={42} x2={146} y2={42} m={M}/>
<Node x={148} y={20} w={128} h={44} t="Orders service"/><Ar x1={276} y1={42} x2={348} y2={42} m={M}/>
<Node x={350} y={20} w={112} h={44} t="Menu table"/><Ar x1={538} y1={42} x2={464} y2={42} m={M}/><Words x={501} y={32} t="changes"/>
<Node x={540} y={20} w={94} h={44} t="A person" s="by hand"/>
<Ar x1={180} y1={64} x2={126} y2={148} m={M}/><Words x={144} y={96} t="numbers," a="end"/><Words x={144} y={112} t="log lines" a="end"/>
<Ar x1={244} y1={64} x2={320} y2={148} m={M}/><Words x={292} y={104} t="time of each step" a="start"/>
<Ar x1={501} y1={42} x2={542} y2={148} m={M}/><Words x={534} y={104} t="the change" a="start"/>
{[["CloudWatch","Is it wrong?",44],["X-Ray","Where?",250],["CloudTrail","Who changed it?",470]].map(([name,question,x])=>
<Node key={name} x={x} y={150} w={140} h={46} t={name} s={question} c={BLUE} fill={LB}/>)}
<Ar x1={114} y1={196} x2={114} y2={226} m={M}/><Words x={124} y={215} t="wakes" a="start"/>
<Node x={44} y={228} w={140} h={36} t="Someone on call"/></Art>}

export const FIGS={
"aws-monitoring-three-questions":{C:ThreeQuestionsFig,ar:640/270,title:()=>"THREE QUESTIONS, THREE TOOLS"},
};
