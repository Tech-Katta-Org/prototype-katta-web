// Concepts › Long jobs: the figures of content/articles/concepts/long-jobs.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why one time axis for three rows: the lease outlives the dead worker, and the second starts where the lease ends
function LeaseFig({uid=""}){const M=`lh${uid}`,x=t=>100+t*84;
return <Art h={226} id={`lht${uid}`} label="A time line. The lease is 2 minutes and the worker sends a heartbeat every 30 seconds, each moving the end of the lease. The worker dies at 3:00. The lease ends at 4:30, at most 2 minutes later, and a second worker starts the job.">
<Mk m={M}/><Words x={10} y={20} t="heartbeat every 30 s; each one moves the end of the 2 min lease" a="start"/>
{[.5,1,1.5,2,2.5].map(t=><circle key={t} cx={x(t)} cy={38} r="4" fill={BLUE}/>)}
<Words x={10} y={68} t="worker 1" a="start" b/><rect x={x(0)} y={48} width={x(3)-x(0)} height={30} rx="6" fill={LB} stroke={BLUE}/><X x={x(3)} y={63} r={7}/><Words x={x(3)+14} y={67} t="dies at 3:00" a="start" c={RED}/>
<Words x={10} y={116} t="lease" a="start" b/><rect x={x(0)} y={98} width={x(4.5)-x(0)} height={28} rx="6" fill={BG} stroke={GREY}/>
{[2,2.5,3,3.5,4].map(t=><line key={t} x1={x(t)} y1={102} x2={x(t)} y2={122} stroke={GREY} strokeDasharray="3 3"/>)}
<Words x={x(1)} y={116} t="job is hidden"/><Words x={x(4.5)+10} y={116} t="lease ends" a="start" c={RED}/>
<Words x={x(4.5)} y={144} t="at most 2 min after the crash" a="end"/>
<Words x={10} y={176} t="worker 2" a="start" b/><Node x={x(4.5)} y={156} w={x(6)-x(4.5)} h={30} t="starts again" c={BLUE} fill={LB}/>
<line x1={x(0)} y1={200} x2={x(6)} y2={200} stroke={INK}/>
{[0,1,2,3,4,5,6].map(t=><g key={t}><line x1={x(t)} y1={197} x2={x(t)} y2={203} stroke={INK}/><Words x={x(t)} y={218} t={`${t}:00`}/></g>)}</Art>}

// why the same boxes twice: only the number of queues changes, and with it the place of the email
function QueuesFig({uid=""}){const M=`lq${uid}`;
return <Art h={236} id={`lqt${uid}`} label="In one queue, a password email waits behind 1,200 reports before a worker takes it. With its own queue and its own worker it goes at once, while the reports wait in theirs.">
<Mk m={M}/><Words x={10} y={20} t="one queue" a="start" b/>
<Node x={10} y={32} w={130} h={40} t="Password email" c={RED} fill={LR}/><Node x={146} y={32} w={290} h={40} t="1,200 reports ahead of it"/>
<Ar x1={436} y1={52} x2={478} y2={52} m={M}/><Node x={480} y={32} w={150} h={40} t="Workers"/><Words x={75} y={90} t="waits" c={RED}/>
<line x1={10} y1={104} x2={630} y2={104} stroke={GREY} strokeDasharray="3 3"/><Words x={10} y={126} t="two queues" a="start" b/>
<Node x={146} y={138} w={290} h={40} t="1,200 reports"/><Ar x1={436} y1={158} x2={478} y2={158} m={M}/><Node x={480} y={138} w={150} h={40} t="Report workers"/>
<Node x={306} y={188} w={130} h={40} t="Password email" c={BLUE} fill={LB}/><Ar x1={436} y1={208} x2={478} y2={208} m={M}/><Node x={480} y={188} w={150} h={40} t="Own worker" s="sends at once" c={BLUE} fill={LB}/></Art>}

export const FIGS={
"lease-heartbeat":{C:LeaseFig,ar:640/226,title:()=>"A LEASE AND ITS HEARTBEAT"},
"two-queues":{C:QueuesFig,ar:640/236,title:()=>"SHORT AND LONG JOBS"},
};
