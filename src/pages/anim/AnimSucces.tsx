// Généré par scripts/convert.mjs depuis design/ecrans/AnimSucces.html (Saisie réussie). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';



export const meta = { name: "AnimSucces", title: "Saisie réussie", topBg: "#DCE5D8", bg: "#DCE5D8", hadTabBar: false };

export function AnimSuccesBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#DCE5D8",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><style>{".c{transform-origin:90px 90px;animation:pop 2.4s ease-out infinite}.k{stroke-dasharray:1;animation:draw 2.4s ease-out infinite}@keyframes pop{0%{transform:scale(0)}14%{transform:scale(1.08)}20%,100%{transform:scale(1)}}@keyframes draw{0%,14%{stroke-dashoffset:1}32%,100%{stroke-dashoffset:0}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}"}</style><div style={{flex:"1",display:"flex",flexDirection:"column",background:"#DCE5D8"}}><div style={{flex:"1",display:"flex",alignItems:"center",justifyContent:"center",position:"relative"}}><svg aria-hidden="true" viewBox="0 0 180 180" width="260" height="260" preserveAspectRatio="xMidYMid meet" style={{display:"block",flexShrink:"0"}}><circle className="c" cx="90" cy="90" r="64" fill="#365766"></circle><path className="k" d="M60 92l22 22 40 -44" fill="none" stroke="#FFFFFF" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" pathLength="1"></path><g transform="translate(30,40) rotate(0) scale(1.3,1.3)"><path d="M0 -10C1.5 -3 3 -1.5 10 0C3 1.5 1.5 3 0 10C-1.5 3 -3 1.5 -10 0C-3 -1.5 -1.5 -3 0 -10Z" fill="#DE9F45" opacity="1"></path></g><g transform="translate(152,56) rotate(0) scale(1,1)"><path d="M0 -10C1.5 -3 3 -1.5 10 0C3 1.5 1.5 3 0 10C-1.5 3 -3 1.5 -10 0C-3 -1.5 -1.5 -3 0 -10Z" fill="#B5543A" opacity="1"></path></g><g transform="translate(146,146) rotate(0) scale(1.2,1.2)"><path d="M0 -10C1.5 -3 3 -1.5 10 0C3 1.5 1.5 3 0 10C-1.5 3 -3 1.5 -10 0C-3 -1.5 -1.5 -3 0 -10Z" fill="#F2A093" opacity="1"></path></g></svg></div><div style={{background:"#FEFAEF",borderRadius:"34px 34px 0 0",padding:"20px 22px 26px",display:"flex",flexDirection:"column",gap:"6px"}}><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"21px"}}>Saisie réussie</h1><p style={{margin:"0",fontSize:"13px",lineHeight:"1.5",color:"#365766"}}>Le rond grandit en 0,3 s, puis la coche se dessine en 0,4 s. Vibration légère.</p></div></div></div>
    </>
  );
}

export default function AnimSucces() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}>
      <AnimSuccesBody />
    </Screen>
  );
}
