// Components › Kafka in practice: the figures of content/articles/components/kafka-in-practice.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words,Hill}from"../quiet.jsx";

// why partitions in the middle: two groups read the same six, each on its own side
function GroupFig({uid=""}){const M=`kg${uid}`,Y=i=>36+i*36,mid=i=>Y(i)+14;
// each worker: its partitions, and the middle of its box
const W=[[[0,1],(mid(0)+mid(1))/2],[[2,3],(mid(2)+mid(3))/2],[[4],mid(4)],[[5],mid(5)]];
return <Art h={256} id={`kgt${uid}`} label="Six partitions. In the notification group of four workers, two workers have two partitions each and two have one each. The reports group reads the same six partitions on its own.">
<Mk m={M}/><Words x={75} y={20} t="reports group" b/><Words x={320} y={20} t="6 partitions" b/><Words x={545} y={20} t="notification group" b/>
<Node x={10} y={118} w={130} h={46} t="Reports" s="reads all six"/>
{[0,1,2,3,4,5].map(i=><g key={i}><Node x={270} y={Y(i)} w={100} h={28} t={`P${i+1}`}/><Ar x1={270} y1={mid(i)} x2={142} y2={127+i*6} m={M}/></g>)}
{W.map(([ps,y],w)=><g key={w}><Node x={480} y={y-15} w={130} h={30} t={`Worker ${w+1}`} c={BLUE} fill={LB}/>{ps.map((p,k)=><Ar key={p} x1={370} y1={mid(p)} x2={478} y2={ps.length>1?y-6+k*12:y} m={M} c={BLUE} dash/>)}</g>)}</Art>}

// why the same hill as the queue of Scaling writes: waiting work, filling and draining
function LagFig({uid=""}){
return <Art h={232} id={`klt${uid}`} label="Events waiting over time. 3,000 a second come in for 30 minutes and 2,000 are processed, so 1.8 million are waiting at minute 30. Then 600 a second come in, and the lag is gone 21 minutes later.">
<Hill peak="1,800,000 waiting" top={30} end={51} words={[["3,000/s in","2,000/s out"],["then 600/s in,","2,000/s out"],"empty 21 minutes after the spike"]}/></Art>}

// why three small pictures of the same three machines: only the number that is up changes
const CASES=[["all copies up",0,["both copies have it,","then it is confirmed"]],["one machine down",1,["2 copies left:","writes continue"]],["two machines down",2,["1 copy left:","writes refused"]]];
// why the followers are the ones that fail: the leader stays, so the panels differ in one thing only
function IsrFig({uid=""}){const M=`ki${uid}`;
return <Art h={200} id={`kit${uid}`} label="Three copies of a partition. The leader waits for the up-to-date copies before it confirms. With one machine down two copies are left and writes continue. With two down only one is left and writes are refused.">
<Mk m={M}/>{[214,426].map(x=><line key={x} x1={x} y1={10} x2={x} y2={192} stroke={GREY} strokeDasharray="3 3"/>)}
{CASES.map(([name,down,words],n)=>{const x=10+n*212,c=down===2?RED:BLUE;return <g key={name}><Words x={x+98} y={20} t={name} b/>
<Node x={x+53} y={34} w={90} h={36} t="Leader" c={c} fill={down===2?LR:LB}/>
{[0,1].map(k=>{const bx=x+4+k*98,out=k>=2-down;return <g key={k}><Node x={bx} y={106} w={90} h={36} t={out?"down":"Copy"} c={out?RED:BLUE} dash={out}/>{out?<X x={bx+45} y={92}/>:<Ar x1={x+78+k*40} y1={70} x2={bx+45} y2={104} m={M}/>}</g>})}
{words.map((t,i)=><Words key={t} x={x+98} y={170+i*17} t={t} c={c}/>)}</g>})}</Art>}

export const FIGS={
"kafka-group":{C:GroupFig,ar:640/256,title:()=>"SIX PARTITIONS, TWO GROUPS"},
"kafka-lag":{C:LagFig,ar:640/232,title:()=>"HOW FAR BEHIND"},
"kafka-isr":{C:IsrFig,ar:640/200,title:()=>"COPIES THAT ARE UP TO DATE"},
};
