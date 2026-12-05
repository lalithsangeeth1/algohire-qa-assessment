import React from 'react';
import {AbsoluteFill, Composition, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';

const colors = {navy:'#0d2742', blue:'#2f75b5', cyan:'#5fc9e8', white:'#f8fbff', ink:'#172033', green:'#20b486', red:'#ef5b5b'};

const Frame = ({children, eyebrow, title}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame, fps, config:{damping:200}, durationInFrames:fps});
  return <AbsoluteFill style={{background:`linear-gradient(135deg, ${colors.navy}, #183f68)`, color:colors.white, fontFamily:'Arial, sans-serif', padding:'72px 92px'}}>
    <div style={{position:'absolute', right:-180, top:-210, width:620, height:620, borderRadius:'50%', background:'rgba(95,201,232,.10)'}} />
    <div style={{position:'absolute', left:-160, bottom:-220, width:520, height:520, borderRadius:'50%', background:'rgba(47,117,181,.18)'}} />
    <div style={{opacity:enter, transform:`translateY(${(1-enter)*25}px)`}}>
      {eyebrow && <div style={{fontSize:24, letterSpacing:4, textTransform:'uppercase', color:colors.cyan, fontWeight:700, marginBottom:14}}>{eyebrow}</div>}
      {title && <div style={{fontSize:58, fontWeight:800, lineHeight:1.08, maxWidth:1500}}>{title}</div>}
    </div>
    {children}
    <div style={{position:'absolute', bottom:30, right:50, fontSize:18, color:'rgba(255,255,255,.55)'}}>Algohire QA Engineer take-home • Lalith Sangeeth Jukant</div>
  </AbsoluteFill>;
};

const Stat = ({value,label,delay=0}) => {
  const frame=useCurrentFrame(); const {fps}=useVideoConfig();
  const p=spring({frame:frame-delay*fps,fps,config:{damping:200}});
  return <div style={{background:'rgba(255,255,255,.10)', outline:'1px solid rgba(255,255,255,.18)', borderRadius:18, padding:'28px 30px', opacity:p, transform:`scale(${.92+.08*p})`}}>
    <div style={{fontSize:58,fontWeight:800,color:colors.cyan}}>{value}</div><div style={{fontSize:23,marginTop:8}}>{label}</div>
  </div>;
};

const Intro = () => <Frame eyebrow="QA Engineer Take-Home" title="Evidence-led testing across UI, API, automation, and SQL">
  <div style={{fontSize:31,marginTop:42,color:'rgba(255,255,255,.82)'}}>Lalith Sangeeth Jukant • 5 December 2026</div>
  <div style={{marginTop:64,display:'flex',gap:16,alignItems:'center'}}><div style={{height:8,width:130,background:colors.cyan,borderRadius:8}}/><div style={{fontSize:25}}>2 minute 30 second walkthrough</div></div>
</Frame>;

const Scope = () => <Frame eyebrow="Scope and completion" title="Submission at a glance">
  <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:20,marginTop:62}}>
    <Stat value="35" label="Test cases" delay={0}/><Stat value="8" label="Automation candidates" delay={.1}/><Stat value="23" label="Postman requests" delay={.2}/><Stat value="20" label="SQL queries" delay={.3}/><Stat value="10" label="Verified bugs" delay={.4}/>
  </div>
  <div style={{marginTop:44,fontSize:27,display:'flex',gap:42}}><span style={{color:colors.green}}>✓ Test data cleaned</span><span style={{color:colors.green}}>✓ Evidence sanitized</span><span style={{color:colors.green}}>✓ Personal repository only</span></div>
</Frame>;

const Step = ({n,title,text}) => <div style={{display:'grid',gridTemplateColumns:'66px 1fr',gap:18,alignItems:'start'}}><div style={{width:58,height:58,borderRadius:16,background:colors.blue,display:'grid',placeItems:'center',fontSize:28,fontWeight:800}}>{n}</div><div><div style={{fontSize:29,fontWeight:750}}>{title}</div><div style={{fontSize:22,color:'rgba(255,255,255,.72)',marginTop:6,lineHeight:1.35}}>{text}</div></div></div>;
const Api = () => <Frame eyebrow="Chained API workflow" title="Dynamic data, assertions, and cleanup">
  <div style={{display:'grid',gridTemplateColumns:'1.2fr .8fr',gap:46,marginTop:48}}>
    <div style={{display:'grid',gap:23}}><Step n="1" title="Authenticate" text="Runtime credentials; token stored dynamically."/><Step n="2" title="Create and retrieve" text="Generated booking ID drives later requests."/><Step n="3" title="PUT and PATCH" text="Persistence verified after full and partial updates."/><Step n="4" title="Delete and confirm" text="Delete returns 201; later GET returns 404."/></div>
    <div style={{background:'#071727',borderRadius:18,padding:30,fontFamily:'Consolas, monospace',fontSize:22,lineHeight:1.65,outline:'1px solid rgba(255,255,255,.13)'}}>
      <div style={{color:colors.cyan}}>$ npm run api:test</div><br/><div>23 requests</div><div>83 assertions</div><div style={{color:colors.green}}>79 passed</div><div style={{color:colors.red}}>4 failed by design</div><br/><div style={{color:'rgba(255,255,255,.65)'}}>Response time &lt; 5,000 ms<br/>Headers + body assertions<br/>Created IDs cleaned</div>
    </div>
  </div>
</Frame>;

const Defect = () => <Frame eyebrow="Critical live defect" title="Checkout before check-in still returns rooms">
  <div style={{display:'grid',gridTemplateColumns:'1.2fr .8fr',gap:38,marginTop:42,height:690}}>
    <div style={{background:'white',borderRadius:18,padding:14,overflow:'hidden'}}><Img src={staticFile('inverted-dates.png')} style={{width:'100%',height:'100%',objectFit:'contain'}}/></div>
    <div style={{display:'flex',flexDirection:'column',gap:24}}>
      <div style={{background:'rgba(239,91,91,.15)',outline:'1px solid rgba(239,91,91,.5)',borderRadius:16,padding:26,fontSize:25,lineHeight:1.45}}><b style={{color:'#ff9c9c'}}>Observed:</b><br/>GET availability request returned HTTP 200 and rendered inventory.</div>
      <div style={{background:'rgba(255,255,255,.09)',borderRadius:16,padding:26,fontSize:24,lineHeight:1.45}}>Reproduced in exploratory testing, Playwright, and Newman request 23.</div>
      <div style={{background:'rgba(255,255,255,.09)',borderRadius:16,padding:26,fontSize:24,lineHeight:1.45}}><b>Impact:</b> corrupt availability, pricing, occupancy, and revenue reporting.</div>
    </div>
  </div>
</Frame>;

const Sql = () => <Frame eyebrow="SQL data audit" title="Confirmed double-booking found in supplied seed">
  <div style={{marginTop:48,display:'grid',gridTemplateColumns:'1fr 1fr',gap:36}}>
    <div style={{background:'rgba(255,255,255,.1)',borderRadius:18,padding:34}}><div style={{fontSize:26,color:colors.cyan,fontWeight:700}}>Booking 1</div><div style={{fontSize:37,fontWeight:800,marginTop:15}}>Room 1</div><div style={{fontSize:28,marginTop:10}}>10–14 March 2026</div></div>
    <div style={{background:'rgba(239,91,91,.14)',outline:'1px solid rgba(239,91,91,.5)',borderRadius:18,padding:34}}><div style={{fontSize:26,color:'#ff9c9c',fontWeight:700}}>Booking 2</div><div style={{fontSize:37,fontWeight:800,marginTop:15}}>Room 1</div><div style={{fontSize:28,marginTop:10}}>12–15 March 2026</div></div>
  </div>
  <div style={{marginTop:34,fontSize:31,fontWeight:750,color:'#ffb2b2'}}>Overlap: 12–14 March • Critical / P0</div>
  <div style={{marginTop:32,fontSize:24,lineHeight:1.55,color:'rgba(255,255,255,.78)'}}>Audit also found invalid stays, orphan references, duplicate identities, pricing errors, duplicate payments, and impossible timestamps.</div>
</Frame>;

const Close = () => <Frame eyebrow="Recommendation" title="Validate early. Enforce integrity at the database boundary.">
  <div style={{fontSize:30,lineHeight:1.6,marginTop:50,maxWidth:1450}}><span style={{color:colors.cyan,fontFamily:'Consolas, monospace'}}>today ≤ checkin &lt; checkout</span> in UI and API. Use an atomic booking transaction and PostgreSQL exclusion constraint for confirmed overlaps.</div>
  <div style={{marginTop:58,fontSize:26,color:'rgba(255,255,255,.7)'}}>github.com/lalithsangeeth1/algohire-qa-assessment</div>
</Frame>;

const Walkthrough = () => <AbsoluteFill>
  <Audio src={staticFile('narration.wav')} volume={1}/>
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={480}><Intro/></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames:30})}/>
    <TransitionSeries.Sequence durationInFrames={720}><Scope/></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames:30})}/>
    <TransitionSeries.Sequence durationInFrames={1200}><Api/></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames:30})}/>
    <TransitionSeries.Sequence durationInFrames={1050}><Defect/></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames:30})}/>
    <TransitionSeries.Sequence durationInFrames={750}><Sql/></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames:30})}/>
    <TransitionSeries.Sequence durationInFrames={450}><Close/></TransitionSeries.Sequence>
  </TransitionSeries>
</AbsoluteFill>;

export const RemotionRoot = () => <Composition id="QA-Walkthrough" component={Walkthrough} durationInFrames={4500} fps={30} width={1920} height={1080}/>;
