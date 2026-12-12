// Généré par scripts/convert.mjs depuis design/ecrans/Toast.html (Saisie annulable). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';
import A from '../../components/A';


export const meta = { name: "Toast", title: "Saisie annulable", topBg: "#FEFAEF", bg: "#FEFAEF", hadTabBar: true };

export function ToastBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FEFAEF",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><style>{".t{animation:up .35s ease-out both}@keyframes up{from{transform:translateY(30px);opacity:0}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}"}</style><div style={{flex:"1",display:"flex",flexDirection:"column",gap:"12px",padding:"20px 18px"}}><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"25px"}}>Aujourd’hui</h1><A to="Regles" style={{display:"flex",alignItems:"center",gap:"12px",minHeight:"66px",flexShrink:"0",padding:"6px 14px 6px 8px",borderRadius:"30px",background:"#FFDAD9"}}><span style={{width:"52px",height:"52px",borderRadius:"26px",background:"#FEFAEF",display:"flex",alignItems:"center",justifyContent:"center"}}><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" style={{display:"block",flexShrink:"0"}}><path d="M12 3c5 7 7 9 7 12a7 7 0 01-14 0c0-3 2-5 7-12z" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg></span><span style={{flex:"1",display:"flex",flexDirection:"column",gap:"2px"}}><span style={{fontSize:"15px",fontWeight:"800"}}>Règles</span><span style={{fontSize:"12px",lineHeight:"1.35"}}>Flux moyen</span></span><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg></A><A to="Humeur" style={{display:"flex",alignItems:"center",gap:"12px",minHeight:"66px",flexShrink:"0",padding:"6px 14px 6px 8px",borderRadius:"30px",background:"#D6EBFC"}}><span style={{width:"52px",height:"52px",borderRadius:"26px",background:"#FEFAEF",display:"flex",alignItems:"center",justifyContent:"center"}}><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" style={{display:"block",flexShrink:"0"}}><path d="M12 3a9 9 0 100 18 9 9 0 000-18zM8 14q4 4 8 0M9 9v1M15 9v1" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg></span><span style={{flex:"1",display:"flex",flexDirection:"column",gap:"2px"}}><span style={{fontSize:"15px",fontWeight:"800"}}>Humeur</span><span style={{fontSize:"12px",lineHeight:"1.35"}}>Sereine</span></span><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg></A><div style={{flex:"1"}}></div><div role="status" className="t" style={{display:"flex",alignItems:"center",gap:"12px",padding:"8px 8px 8px 18px",borderRadius:"30px",background:"#121F49",color:"#FFFFFF"}}><svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" style={{display:"block",flexShrink:"0"}}><path d="M5 12l5 5 9-10" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"></path></svg><span style={{flex:"1",fontWeight:"800"}}>Saisie enregistrée</span><A to="Saisie" style={{height:"44px",padding:"0 18px",borderRadius:"22px",background:"#FFFFFF",display:"flex",alignItems:"center",fontWeight:"800"}}>Annuler</A></div></div></div>
    </>
  );
}

export default function Toast() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg} tabs>
      <ToastBody />
    </Screen>
  );
}
