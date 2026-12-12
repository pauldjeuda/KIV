// Généré par scripts/convert.mjs depuis design/ecrans/AnimBebe.html (Le bébé respire). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';

import svg_AnimBebe_1 from '../../assets/AnimBebe-1.svg';

export const meta = { name: "AnimBebe", title: "Le bébé respire", topBg: "#DCE5D8", bg: "#DCE5D8", hadTabBar: false };

export function AnimBebeBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#DCE5D8",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><style>{".f{animation:fl 4s ease-in-out infinite}@keyframes fl{50%{transform:translateY(-12px) scale(1.04)}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}"}</style><div style={{flex:"1",display:"flex",flexDirection:"column",background:"#DCE5D8"}}><div style={{flex:"1",display:"flex",alignItems:"center",justifyContent:"center",position:"relative"}}><div className="f"><img src={svg_AnimBebe_1} alt="" width="300" height="300" draggable={false} style={{display:"block",flexShrink:"0"}} /></div></div><div style={{background:"#FEFAEF",borderRadius:"34px 34px 0 0",padding:"20px 22px 26px",display:"flex",flexDirection:"column",gap:"6px"}}><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"21px"}}>Le bébé respire</h1><p style={{margin:"0",fontSize:"13px",lineHeight:"1.5",color:"#365766"}}>Flottement lent de 4 s sur l’écran « Mon bébé ». Arrêté si le téléphone réduit les animations.</p></div></div></div>
    </>
  );
}

export default function AnimBebe() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}>
      <AnimBebeBody />
    </Screen>
  );
}
