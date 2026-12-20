import mark from '../art/mark.svg'
export function Logo({extended=false}:{extended?:boolean}){
  return <div className="logo"><img alt="" src={mark}/><strong>FormKeeper</strong>{extended&&<span>LKNZMZD</span>}</div>
}
export function Folder({off=false}:{off?:boolean}){
  return <svg className="folder" viewBox="0 0 190 182" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="flap" x1="0" x2=".95" y1=".15" y2=".95">
        <stop stopColor="#efffb2"/><stop offset=".37" stopColor="#d6fa84"/><stop offset=".92" stopColor="#a5da4f"/>
      </linearGradient>
      <linearGradient id="back" x2="0" y2="1"><stop stopColor="#b6ed66"/><stop offset="1" stopColor="#64b079"/></linearGradient>
      <linearGradient id="sheet" x1="0" y1="0" x2=".45" y2="1"><stop stopColor="#fff"/><stop offset=".7" stopColor="#f3faed"/><stop offset="1" stopColor="#bfddc5"/></linearGradient>
      <linearGradient id="badge" x1="0" x2=".85" y1=".2" y2=".9"><stop stopColor="#39ad78"/><stop offset="1" stopColor="#087454"/></linearGradient>
      <pattern id="dots" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".6" fill="#25570a" fillOpacity=".14"/></pattern>
    </defs>
    <path d="M16 125C-10 84 54 22 107 21c46 0 74 9 75 55 0 38-41 82-105 85-22 1-44-11-55-27" stroke="#bce6a9" strokeOpacity=".44" strokeDasharray="3 5"/>
    <g fill="#e1ff9d"><path d="M38 27q1 10 10 11-9 0-10 11-1-11-10-11 9-1 10-11M166 35q1 6 7 7-6 1-7 8-1-7-7-8 6-1 7-7M26 143q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8"/><circle cx="13" cy="70" r="2"/><circle cx="146" cy="22" r="2"/><circle cx="175" cy="108" r="1.7"/></g>
    <g transform="rotate(-9 96 98)">
      <path d="M32 64q0-9 9-9h29l13 12h68q9 0 9 9v71q0 11-11 11H43q-11 0-11-12z" fill="#062820" opacity=".53" transform="translate(0 5)"/>
      <path d="M31 64q0-9 9-9h29q4 0 7 3l8 9h64q9 0 9 9v69q0 10-10 10H42q-10 0-10-10z" fill="url(#back)" stroke="#d8ff91" strokeWidth="1.5"/>
      <g transform="rotate(19 100 85)"><rect x="61" y="33" width="86" height="104" rx="6" fill="#84c9a7" stroke="#d4ecd9" strokeWidth="1.5"/></g>
      <g transform="rotate(6 100 85)">
        <path d="M54 33q0-7 7-7h57l19 20v84H54z" fill="url(#sheet)" stroke="#fff" strokeWidth="1.5"/>
        <path d="m118 27 1 15q0 4 5 4l13 1" fill="#b9dfcd"/>
        <path d="M68 43h32" stroke="#417b6b" strokeWidth="5" strokeLinecap="round"/>
        {[56,70,84].map((y,i)=><g key={y} transform={'translate(0 '+y+')'}>
          <rect x="66" y="-3" width="8" height="8" rx="2.25" fill="#76bc91"/>
          <path d="m68 0 2 2 3-4" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
          <path d={'M82 1h'+(i===1?29:39)} stroke="#a2bcaf" strokeWidth="3.8" strokeLinecap="round"/>
        </g>)}
      </g>
      <path d="M35 90q-1-8 8-8h45q5 0 8 4l6 7h55q8 0 6 9l-9 46q-1 7-9 7H45q-9 0-9-9z" fill="#598142" opacity=".24" transform="translate(1 -3)"/>
      <path id="face" d="M32 90q0-7 8-7h45q5 0 8 4l5 6h59q9 0 7 8l-9 45q-1 9-11 9H43q-10 0-10-9z" fill="url(#flap)" stroke="#eaffaf" strokeWidth="1.5"/>
      <path d="M35 96q61 41 125 4l-9 46q-1 6-7 6H43q-7 0-7-7Z" fill="url(#dots)"/>
      <path d="M47 135h26m-26 6h14" stroke="#598343" strokeWidth="2.8" opacity=".45" strokeLinecap="round"/>
    </g>
    <circle cx="138" cy="133" r="24" fill="#173f29" opacity=".25"/>
    <circle cx="139" cy="129" r="22.5" fill="url(#badge)" stroke="#ecffda" strokeWidth="3"/>
    {off?<path d="M130 129h18m-9-9v18" stroke="#fff" strokeWidth="4" strokeLinecap="round"/>:
      <path d="m129 129 7 7 13-15" stroke="#fff" strokeWidth="4.3" strokeLinecap="round" strokeLinejoin="round"/>}
  </svg>
}
