// Généré par scripts/convert.mjs depuis design/ecrans/AnimAttente.html (Attente). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';



export const meta = { name: "AnimAttente", title: "Attente", topBg: "#FCE0C4", bg: "#FCE0C4", hadTabBar: false };

export function AnimAttenteBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FCE0C4",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><style>{".d{animation:b 1.1s ease-in-out infinite}@keyframes b{0%,60%,100%{transform:none}30%{transform:translateY(-22px)}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}"}</style><div style={{flex:"1",display:"flex",flexDirection:"column",background:"#FCE0C4"}}><div style={{flex:"1",display:"flex",alignItems:"center",justifyContent:"center",position:"relative"}}><div style={{display:"flex",gap:"18px"}}><span className="d" style={{width:"26px",height:"26px",borderRadius:"13px",background:"#B5543A",animationDelay:"0.0s"}}></span><span className="d" style={{width:"26px",height:"26px",borderRadius:"13px",background:"#EA6122",animationDelay:"0.15s"}}></span><span className="d" style={{width:"26px",height:"26px",borderRadius:"13px",background:"#DE9F45",animationDelay:"0.3s"}}></span></div></div><div style={{background:"#FEFAEF",borderRadius:"34px 34px 0 0",padding:"20px 22px 26px",display:"flex",flexDirection:"column",gap:"6px"}}><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"21px"}}>Attente</h1><p style={{margin:"0",fontSize:"13px",lineHeight:"1.5",color:"#365766"}}>Trois points montent l’un après l’autre, cycle de 1,1 s. À afficher après 0,5 s d’attente.</p></div></div></div>
    </>
  );
}

export default function AnimAttente() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}>
      <AnimAttenteBody />
    </Screen>
  );
}
