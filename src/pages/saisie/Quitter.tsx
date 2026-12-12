// Généré par scripts/convert.mjs depuis design/ecrans/Quitter.html (Quitter la saisie). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';
import A from '../../components/A';


export const meta = { name: "Quitter", title: "Quitter la saisie", topBg: "#FAD8D2", bg: "#FAD8D2", hadTabBar: false };

export function QuitterBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FAD8D2",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><div style={{flex:"1",background:"rgba(18,31,73,.55)",display:"flex",alignItems:"flex-end"}}><div role="dialog" aria-modal="true" aria-label="Quitter la saisie" style={{width:"100%",boxSizing:"border-box",background:"#FEFAEF",borderRadius:"34px 34px 0 0",padding:"22px 22px 24px",display:"flex",flexDirection:"column",alignItems:"center",gap:"12px",textAlign:"center"}}><svg aria-hidden="true" viewBox="0 0 168 168" width="120" height="120" preserveAspectRatio="xMidYMid meet" style={{display:"block",flexShrink:"0"}}><circle cx="84" cy="84" r="68" fill="#FAD8D2" opacity="1"></circle><rect x="52" y="46" width="64" height="76" rx="12" fill="#FFFFFF" opacity="1"></rect><rect x="62" y="62" width="44" height="6" rx="3" fill="#F0D9D2" opacity="1"></rect><rect x="62" y="76" width="44" height="6" rx="3" fill="#F0D9D2" opacity="1"></rect><rect x="62" y="90" width="44" height="6" rx="3" fill="#F0D9D2" opacity="1"></rect><g transform="translate(84,112) rotate(0) scale(0.7,0.7)"><path d="M0 10C-22 -4 -12 -20 0 -9C12 -20 22 -4 0 10Z" fill="#B5543A" opacity="1"></path></g></svg><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"23px"}}>Quitter sans enregistrer ?</h1><p style={{margin:"0",fontSize:"15px",lineHeight:"1.5",color:"#365766"}}>Ce que vous venez de noter sera perdu.</p><div style={{width:"100%",display:"flex",flexDirection:"column",gap:"6px"}}><A to="Saisie" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:"10px",height:"56px",flexShrink:"0",borderRadius:"28px",background:"#EA6122",color:"#FFFFFF",fontSize:"19px",fontWeight:"800",boxShadow:"0 8px 18px rgba(234,97,34,.3)"}}>Continuer la saisie<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"></path></svg></A><A to="Accueil" style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"44px",flexShrink:"0",fontWeight:"800",fontSize:"14px",textDecoration:"underline"}}>Quitter</A></div></div></div></div>
    </>
  );
}

export default function Quitter() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg} sheet>
      <QuitterBody />
    </Screen>
  );
}
