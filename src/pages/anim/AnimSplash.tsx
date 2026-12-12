// Généré par scripts/convert.mjs depuis design/ecrans/AnimSplash.html (Ouverture). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';



export const meta = { name: "AnimSplash", title: "Ouverture", topBg: "#FAD8D2", bg: "#FAD8D2", hadTabBar: false };

export function AnimSplashBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FAD8D2",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><style>{".a{animation:in 2.8s ease-out infinite}@keyframes in{0%{opacity:0;transform:translateY(24px) scale(.9)}28%,85%{opacity:1;transform:none}100%{opacity:0}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}"}</style><div style={{flex:"1",display:"flex",flexDirection:"column",background:"#FAD8D2"}}><div style={{flex:"1",display:"flex",alignItems:"center",justifyContent:"center",position:"relative"}}><div className="a"><svg role="img" aria-label="Kiva" viewBox="40 30 392 200" width="230" height="117" preserveAspectRatio="xMidYMid meet" style={{display:"block",flexShrink:"0"}}><path d="M55 62V212" fill="none" stroke="#121F49" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" opacity="1"></path><path d="M121 122L65 172L125 212" fill="none" stroke="#121F49" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" opacity="1"></path><circle cx="178" cy="74" r="19" fill="#121F49" opacity="1"></circle><circle cx="161" cy="54" r="11" fill="#121F49" opacity="1"></circle><path d="M167 100C174 95 184 95 190 100C200 112 188 130 187 142C190 164 212 186 216 220C192 228 162 228 142 220C148 188 166 166 169 142C167 128 156 112 167 100Z" fill="#EA6122" opacity="1"></path><path d="M238 122L272 212L306 122" fill="none" stroke="#121F49" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" opacity="1"></path><circle cx="372" cy="167" r="45" fill="none" stroke="#121F49" strokeWidth="26"></circle><path d="M417 122V212" fill="none" stroke="#121F49" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" opacity="1"></path></svg></div></div><div style={{background:"#FEFAEF",borderRadius:"34px 34px 0 0",padding:"20px 22px 26px",display:"flex",flexDirection:"column",gap:"6px"}}><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"21px"}}>Ouverture</h1><p style={{margin:"0",fontSize:"13px",lineHeight:"1.5",color:"#365766"}}>Le logo monte et apparaît en 0,8 s, courbe ease-out. Dans l’app, une seule fois ; ici en boucle.</p></div></div></div>
    </>
  );
}

export default function AnimSplash() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}>
      <AnimSplashBody />
    </Screen>
  );
}
