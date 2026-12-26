import React from 'react';

// The home illustration is decorative. Security status comes from the live watch.
export function HouseView(){
  return <svg className="house-view" viewBox="0 0 720 330" aria-hidden="true" fill="none">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2=".16" y2="1">
        <stop stopColor="#21716d"/><stop offset=".5" stopColor="#5dab99"/><stop offset="1" stopColor="#f5ce98"/>
      </linearGradient>
      <linearGradient id="yard" x1=".25" x2=".8" y2=".7">
        <stop stopColor="#4f947c"/><stop offset="1" stopColor="#125b50"/>
      </linearGradient>
      <linearGradient id="wall" x1="0" x2=".7" y2="1">
        <stop stopColor="#faf4ce"/><stop offset="1" stopColor="#a8cebb"/>
      </linearGradient>
      <linearGradient id="roof" x1="0" y1=".2" x2="1" y2=".8">
        <stop stopColor="#337471"/><stop offset="1" stopColor="#143f46"/>
      </linearGradient>
      <linearGradient id="glow" x1="0" x2=".25" y2="1">
        <stop stopColor="#ffffca"/><stop offset="1" stopColor="#ffb468"/>
      </linearGradient>
      <linearGradient id="mist">
        <stop stopColor="#0b5049"/><stop offset="1" stopColor="#0b5049" stopOpacity="0"/>
      </linearGradient>
      <pattern id="slats" width="8" height="6" patternUnits="userSpaceOnUse"><path d="M0 5h8" stroke="#07393c" opacity=".13"/></pattern>
      <g id="fir"><path fill="currentColor" d="M-2 0v-13l-22 1 14-24-9 2 14-26-6 2L0-91l12 33-6-2 14 26-9-2 14 24-23-1V0z"/></g>
      <g id="bush"><path d="M-24 0Q-27-17-12-16Q-4-34 8-20Q20-21 19-10Q27-9 26 0Z" fill="currentColor"/>
        <path d="M-15-10l4 4m5-10 3 5m8 2 6-5" stroke="#ceffbd" opacity=".22" strokeWidth="2" strokeLinecap="round"/></g>
      <g id="window">
        <path d="M0 0h42v46H0z" fill="url(#glow)" stroke="#325b58" strokeWidth="4"/>
        <path d="M21 0v46M0 15h42" stroke="#48716a" strokeWidth="3"/>
        <path d="M-5 48h52" stroke="#f5edc9" strokeWidth="4"/>
      </g>
    </defs>
    <path fill="url(#sky)" d="M0 0h720v330H0z"/>
    <circle cx="535" cy="85" r="70" fill="#fff3c4" opacity=".08"/>
    <circle cx="535" cy="85" r="51" fill="#fff3c4" opacity=".13"/>
    <circle cx="535" cy="85" r="33" fill="#fff3ca"/>
    <path d="M195 67h144l-30-3q-11-11-25-5-18-20-40 1zm365 34h144q-21-12-46-9-38-23-69 4z" fill="#f9ffda" opacity=".22"/>
    <path d="M292 88q6-1 10 5 2-6 9-6m39-28q6 0 8 4 2-5 8-5m-26 18q4 0 6 3 2-4 6-4" stroke="#194c4a" strokeWidth="2" strokeLinecap="round"/>
    <path d="M0 167Q126 108 217 153T446 161T720 117v199H0" fill="#639f88"/>
    <path d="M0 149Q137 177 250 169T517 189Q639 131 720 139V303H0" fill="#428675"/>
    {[136,170,195,225,245,266,553,576,608,645,681,707].map((x,i)=>
      <use key={x} href="#fir" transform={'translate('+x+' 225) scale('+(i%3*.24+.8)+')'} color="#2c7167"/>)}
    <path d="M0 204Q236 231 390 213T720 199V330H0" fill="url(#yard)"/>
    <use href="#fir" transform="translate(632 232) scale(1.94)" color="#155955"/>
    <use href="#fir" transform="translate(674 231) scale(2.25)" color="#124a48"/>
    <use href="#fir" transform="translate(247 230) scale(1.45)" color="#1c6157"/>
    <ellipse cx="445" cy="249" rx="207" ry="14" fill="#0b4843" opacity=".67"/>
    <path d="M412 244q119 24 38 86h124q-11-55-134-86" fill="#b0c6a1"/>
    <path d="M457 260l21-3m-3 17 39-5m-31 27 62-9m-69 32 92-5" stroke="#6b9882" strokeWidth="3"/>
    <path d="M494 75h29v58h-29z" fill="#977764"/><path d="M490 70h37v10h-37z" fill="#264f4c"/>
    <path d="M303 159h258v85H303z" fill="url(#wall)"/>
    <path d="M302 157h261v89H302z" fill="url(#slats)"/>
    <path d="M302 160h259v16H302z" fill="#235246" opacity=".29"/>
    <path d="M283 164l48-74h200l51 74z" fill="url(#roof)"/>
    {[101,113,126,140,154].map(y=><path key={y} d={'M'+(330-(y-90)*.63)+' '+y+'H'+(530+(y-90)*.68)} stroke="#103c42" opacity=".32" strokeWidth="2"/>)}
    <path d="M281 165h301" stroke="#163f44" strokeWidth="8"/>
    <path d="M433 155v90H315v-90l59-57z" fill="#709e8e" opacity=".6"/>
    <path d="M301 244v-89l61-64 62 64v89z" fill="url(#wall)"/>
    <path d="M301 244v-89l61-64 62 64v89z" fill="url(#slats)"/>
    <path d="M287 163l75-78 74 78" stroke="#1c4647" strokeWidth="15" strokeLinejoin="round"/>
    <path d="M287 166l75-77 74 77" stroke="#f4edce" strokeWidth="5" strokeLinejoin="round"/>
    <circle cx="362" cy="137" r="17" fill="url(#glow)" stroke="#336360" strokeWidth="5"/>
    <path d="M362 121v32m-16-16h32" stroke="#336360" strokeWidth="3"/>
    <use href="#window" x="319" y="176"/><use href="#window" x="493" y="179"/>
    <path d="M392 243v-68h43v68" fill="#1d5954" stroke="#fff1d1" strokeWidth="5"/>
    <path d="M401 184h25v24h-25z" fill="url(#glow)"/>
    <circle cx="427" cy="219" r="2.7" fill="#ffeea0"/>
    <path d="M378 176h72l-9-13h-53z" fill="#265451"/>
    <path d="M386 245h55m-59 6h64" stroke="#e1deb7" strokeWidth="5"/>
    <path d="M457 188v-7h9v7" stroke="#22534b" strokeWidth="3"/>
    <circle cx="462" cy="193" r="13" fill="#fff498" opacity=".25"/><circle cx="462" cy="192" r="5" fill="#fff2b2"/>
    {[280,313,344,476,501,539,580,610].map((x,i)=><use href="#bush" key={x} transform={'translate('+x+' 249) scale('+(1+i%3*.25)+')'} color={i%2?'#217058':'#164f46'}/>)}
    <path d="M0 250q177-11 354 80H0M565 330q59-60 155-74v74" fill="#114d48"/>
    <use href="#bush" transform="translate(610 330) scale(2.2)" color="#103e3e"/>
    <use href="#bush" transform="translate(691 330) scale(3.8)" color="#0d3d3d"/>
    <use href="#bush" transform="translate(287 325) scale(2.6)" color="#175b4d"/>
    <path d="M0 0h320v330H0z" fill="url(#mist)"/>
  </svg>;
}
