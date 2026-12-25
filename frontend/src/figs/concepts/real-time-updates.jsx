// Concepts › Real-time updates: the figures of content/articles/concepts/real-time-updates.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words,Say,Lane,InTurn}from"../quiet.jsx";

// why the channel in the middle: the sender and the server that holds Sofia never talk to each other directly
function HopsFig({uid=""}){const M=`rh${uid}`;
return <Art h={196} id={`rht${uid}`} label="Leo's phone sends its position to server 1. Server 1 publishes it on the channel order-812. Only server 3 has subscribed to that channel, and it sends the position on to Sofia. Server 2 gets nothing.">
<Mk m={M}/><Node x={10} y={40} w={94} h={48} t="Leo's phone"/><Ar x1={104} y1={64} x2={140} y2={64} m={M}/>
<Node x={142} y={40} w={94} h={48} t="Server 1"/><Ar x1={236} y1={64} x2={272} y2={64} m={M}/>
<Node x={274} y={40} w={112} h={48} t="order-812" s="channel" c={BLUE} fill={LB}/><Ar x1={386} y1={64} x2={422} y2={64} m={M}/>
<Node x={424} y={40} w={94} h={48} t="Server 3" c={BLUE} fill={LB}/><Ar x1={518} y1={64} x2={552} y2={64} m={M}/><Node x={554} y={40} w={76} h={48} t="Sofia"/>
<Words x={189} y={106} t="publishes"/><Words x={471} y={106} t="subscribed"/>
<Node x={424} y={132} w={94} h={40} t="Server 2" dash/><Words x={471} y={190} t="not subscribed: gets nothing"/></Art>}

// why animated: the lost event is lost only because of when the line broke
function ResumeFig({still,uid=""}){const M=`rr${uid}`,B=110,S=500;
const steps=[<g><Say x1={S} x2={B} y={68} t="id 57: cooking" m={M}/></g>,
<g><Node x={B+60} y={82} w={S-B-120} h={40} t="tunnel, 40 s" s="connection broken" c={RED} fill={LR}/><Words x={S+12} y={106} t="now: picked up" a="start" c={RED}/></g>,
<g><Say x1={B} x2={S} y={156} t="Last-Event-ID: 57" m={M}/></g>,
<g><Say x1={S} x2={B} y={192} t="id 58: picked up" m={M} c={BLUE}/></g>];
return <Art h={214} id={`rrt${uid}`} label="The server sends event 57, cooking. Sofia is in a tunnel for 40 seconds and the connection breaks, while the order is picked up. Her browser returns, says Last-Event-ID 57, and the server sends event 58, picked up.">
<Mk m={M}/><Lane x={B} t="Sofia's browser" y1={204}/><Lane x={S} t="Server" y1={204}/><InTurn still={still} steps={steps}/></Art>}

// why many lines above and one below: the number of messages is what is seen, the comments are the same
function FanFig({uid=""}){const M=`rf${uid}`;
return <Art h={196} id={`rft${uid}`} label="20 comments a second go to 200,000 screens. Sent one by one they make 4,000,000 messages a second. Sent as one packet a second they make 200,000 messages a second.">
<Mk m={M}/><Words x={320} y={20} t="one by one: 4,000,000 messages/s" c={RED} b/>
<Node x={10} y={34} w={150} h={60} t="20 comments" s="every second"/><Node x={480} y={34} w={150} h={60} t="200,000" s="screens"/>
{[36,44,52,60,68,76,84].map((y,i)=><Ar key={y} x1={160} y1={52+i*4} x2={478} y2={y+4} m={M} c={RED}/>)}
<line x1={10} y1={112} x2={630} y2={112} stroke={GREY} strokeDasharray="3 3"/>
<Words x={320} y={136} t="one packet a second: 200,000 messages/s" c={BLUE} b/>
<Node x={10} y={140} w={150} h={46} t="1 packet" s="all 20 in it" c={BLUE} fill={LB}/><Ar x1={160} y1={163} x2={478} y2={163} m={M} c={BLUE} dash/><Node x={480} y={140} w={150} h={46} t="200,000" s="screens"/></Art>}

export const FIGS={
"rt-two-hops":{C:HopsFig,ar:640/196,title:()=>"TWO HOPS TO THE SCREEN"},
"rt-resume":{C:ResumeFig,ar:640/214,title:()=>"BACK FROM THE TUNNEL"},
"rt-fan-out":{C:FanFig,ar:640/196,title:()=>"ONE COMMENT, EVERY SCREEN"},
};
