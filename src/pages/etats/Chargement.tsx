// Généré par scripts/convert.mjs depuis design/ecrans/Chargement.html (Chargement). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';



export const meta = { name: "Chargement", title: "Chargement", topBg: "#FEFAEF", bg: "#FEFAEF", hadTabBar: true };

export function ChargementBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FEFAEF",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><style>{".sk{animation:pulse 1.4s ease-in-out infinite}@keyframes pulse{50%{opacity:.45}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}"}</style><div role="status" aria-label="Chargement en cours" style={{flex:"1",display:"flex",flexDirection:"column",gap:"14px",padding:"20px 18px"}}><div className="sk" style={{width:"96px",height:"34px",flexShrink:"0",borderRadius:"14px",background:"#EFE8D8"}}></div><div className="sk" style={{width:"100%",height:"250px",flexShrink:"0",borderRadius:"34px",background:"#EFE8D8"}}></div><div className="sk" style={{width:"60%",height:"22px",flexShrink:"0",borderRadius:"14px",background:"#EFE8D8"}}></div><div className="sk" style={{width:"100%",height:"76px",flexShrink:"0",borderRadius:"28px",background:"#EFE8D8"}}></div><div className="sk" style={{width:"100%",height:"56px",flexShrink:"0",borderRadius:"28px",background:"#EFE8D8"}}></div><div className="sk" style={{width:"100%",height:"66px",flexShrink:"0",borderRadius:"30px",background:"#EFE8D8"}}></div><div className="sk" style={{width:"100%",height:"66px",flexShrink:"0",borderRadius:"30px",background:"#EFE8D8"}}></div></div></div>
    </>
  );
}

export default function Chargement() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg} tabs>
      <ChargementBody />
    </Screen>
  );
}
