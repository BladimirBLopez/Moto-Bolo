export function BrandEmblem({size=42}) {
  return <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M24 2.5 42 9v14c0 10-7 17-18 22C13 40 6 33 6 23V9L24 2.5Z" stroke="currentColor" strokeWidth="1.7"/>
    <path d="M24 6.5 38.5 12v11c0 8.3-5.7 14.5-14.5 18.7C15.2 37.5 9.5 31.3 9.5 23V12L24 6.5Z" stroke="currentColor" strokeWidth=".8" opacity=".65"/>
    <path d="M13 29V17l5.5 7 5.5-7v12m2-12v12h5c5 0 5-6 0-6h-5m0-6h4c4.5 0 4.5 6 0 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="m24 10 1 2-1 2-1-2 1-2Z" fill="currentColor"/>
  </svg>;
}
export function HeroIllustration() {
  return <svg className="editorial-art" viewBox="0 0 650 420" role="img" aria-label="Ilustración editorial de botellas y un vaso">
    <defs>
      <radialGradient id="edGlow"><stop stopColor="#b9894f" stopOpacity=".46"/><stop offset="1" stopColor="#6e3e2e" stopOpacity="0"/></radialGradient>
      <linearGradient id="edGlass"><stop stopColor="#261309"/><stop offset=".04" stopColor="#7e4318"/><stop offset=".09" stopColor="#e4b263"/><stop offset=".14" stopColor="#9e591c"/><stop offset=".28" stopColor="#bb7427"/><stop offset=".48" stopColor="#67320e"/><stop offset=".73" stopColor="#87430e"/><stop offset=".9" stopColor="#d7983f"/><stop offset=".96" stopColor="#754017"/><stop offset="1" stopColor="#25130b"/></linearGradient>
      <linearGradient id="edWine"><stop stopColor="#1d0e16"/><stop offset=".08" stopColor="#6b3042"/><stop offset=".14" stopColor="#b87578"/><stop offset=".21" stopColor="#542034"/><stop offset=".56" stopColor="#301322"/><stop offset=".85" stopColor="#69273d"/><stop offset=".96" stopColor="#a75a68"/><stop offset="1" stopColor="#230e18"/></linearGradient>
      <linearGradient id="edFoil"><stop stopColor="#41301d"/><stop offset=".16" stopColor="#a3814b"/><stop offset=".33" stopColor="#e2c78a"/><stop offset=".53" stopColor="#886435"/><stop offset=".82" stopColor="#c0a064"/><stop offset="1" stopColor="#49341d"/></linearGradient>
      <linearGradient id="edLabel" x2=".2" y2="1"><stop stopColor="#f0dfb7"/><stop offset=".5" stopColor="#d6b87f"/><stop offset="1" stopColor="#ac884e"/></linearGradient>
      <linearGradient id="edStone" x2="0" y2="1"><stop stopColor="#6d4e40"/><stop offset="1" stopColor="#342424"/></linearGradient>
      <linearGradient id="edRim" x2="1" y2="1"><stop stopColor="#f1cf88"/><stop offset=".5" stopColor="#a07844"/><stop offset="1" stopColor="#493127"/></linearGradient>
      <pattern id="edEtch" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4 4 0" stroke="#f5d6a0" strokeOpacity=".12" strokeWidth=".65"/></pattern>
      <filter id="edShadow" x="-40%" y="-30%" width="190%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>
    <ellipse cx="370" cy="210" rx="290" ry="220" fill="url(#edGlow)"/>
    <g fill="none" stroke="#c49b66" opacity=".27">
      {[0,10,20,30,40,50].map(n=><path key={n} d={'M'+(122+n)+' 338 V'+(175+n*.25)+' A'+(205-n)+' '+(205-n)+' 0 0 1 '+(532-n)+' '+(175+n*.25)+' V338'} strokeWidth=".8"/>)}
      <path d="M90 339h510M110 349h485M120 360h470" strokeWidth="1"/>
    </g>
    <ellipse cx="359" cy="366" rx="230" ry="19" fill="#140e0e" opacity=".7" filter="url(#edShadow)"/>
    <path d="M115 335q0-12 20-16l364-10q35 0 47 13l35 27v22q-3 12-24 14l-391 7q-32 0-43-18Z" fill="url(#edStone)" stroke="#8a6250" strokeWidth="1"/>
    <path d="M115 335q2-12 24-15l359-10q36 0 48 12l34 27q-7 9-27 10l-388 8q-34 0-50-22Z" fill="#82614d" stroke="#aa7959"/>
    <path d="m140 337 350-11 54 19-379 10Z" fill="url(#edEtch)"/>
    <g transform="translate(145 38) rotate(-5 75 150)">
      <ellipse cx="84" cy="287" rx="60" ry="8" fill="#211018" opacity=".6"/>
      <path d="M59 23h39v76c0 18 8 28 22 42 12 13 19 27 19 49v87q0 13-15 14H34q-14-1-14-14v-87c0-22 7-36 19-49 14-14 20-24 20-42Z" fill="url(#edWine)" stroke="#25121a" strokeWidth="2"/>
      <path d="M64 40v60q0 23-20 45-15 17-15 42v78" fill="none" stroke="#e4abb2" strokeWidth="3" opacity=".36"/>
      <path d="M57 16h43v61H57z" fill="url(#edFoil)"/><path d="M57 69h43M59 23h39" stroke="#ead19b" opacity=".65"/>
      <path d="M28 193q47-5 103 0v64q-52 5-103 0Z" fill="#c7ad7c" stroke="#806038"/>
      <path d="M34 199h91v51H34z" fill="none" stroke="#745633" strokeWidth="1"/>
      <text x="79" y="218" textAnchor="middle" fill="#493021" fontFamily="Georgia,serif" fontSize="12" letterSpacing="2">RESERVA</text>
      <path d="M50 226h58m-45 7h32" stroke="#86643a"/>
    </g>
    <g transform="translate(266 11)">
      <ellipse cx="91" cy="333" rx="77" ry="10" fill="#2b1a0c" opacity=".75"/>
      <path d="M64 26h54v72c0 17 10 25 30 37 17 11 24 23 24 43v135q0 17-18 19H36q-18-2-18-19V178c0-20 7-32 24-43 20-12 22-20 22-37Z" fill="url(#edGlass)" stroke="#321c0d" strokeWidth="2.5"/>
      <path d="M70 50v49c0 25-11 32-28 45q-17 13-17 36v125" fill="none" stroke="#f2c482" strokeWidth="4" opacity=".52"/>
      <path d="M111 51v48c0 22 10 31 27 44q21 15 21 39v121" fill="none" stroke="#edb566" strokeWidth="2.5" opacity=".55"/>
      <path d="M29 308q62 11 133 0v9q-68 13-133 0Z" fill="#4a240c" opacity=".7"/>
      <rect x="61" y="15" width="60" height="38" rx="5" fill="url(#edFoil)" stroke="#4e341c"/>
      {[21,25,29,33,37,41,45].map(y=><path key={y} d={'M65 '+y+'h52'} stroke="#f2d799" opacity=".3"/>)}
      <path d="M26 188q65-7 137 0v95q-67 8-137 0Z" fill="url(#edLabel)" stroke="#74512b" strokeWidth="1.5"/>
      <path d="M33 195q58-6 123 0v80q-62 6-123 0Z" fill="none" stroke="#78542e"/>
      <path d="m94 199 4 6-4 6-4-6Z" fill="#79532a"/>
      <text x="94" y="232" textAnchor="middle" fontFamily="Georgia,serif" fontWeight="bold" fontSize="19" letterSpacing="1" fill="#3f2817">MOTO BOLO</text>
      <path d="M49 240h90m-70 17h50" stroke="#76532c"/>
      <text x="94" y="252" textAnchor="middle" fill="#634322" fontFamily="Arial,sans-serif" fontSize="6.5" letterSpacing="2">SELECCIÓN</text>
      <path d="M35 296q56 8 121 0" stroke="#efb660" opacity=".5" fill="none"/>
    </g>
    <g transform="translate(465 247) rotate(4 45 45)">
      <path d="M3 9q43-13 87 0l-8 68q-36 15-71 0Z" fill="#d3a36e" fillOpacity=".18" stroke="#dfb67e" strokeOpacity=".8" strokeWidth="1.5"/>
      <path d="M8 33q39 11 77 0l-5 40q-34 13-67 0Z" fill="url(#edGlass)" opacity=".86"/>
      <ellipse cx="46" cy="9" rx="43" ry="8" fill="none" stroke="#efcf9a" strokeWidth="1.5"/>
      <path d="m13 24 6 46m4-41 5 45m8-44 3 46m11-46v47m12-48-3 46m14-48-6 44" stroke="#f1d2a2" opacity=".42" strokeWidth="2"/>
      <path d="M15 76q32 11 65 0" stroke="#f4d69e" fill="none" strokeWidth="2"/>
    </g>
  </svg>;
}
