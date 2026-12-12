// Généré par scripts/convert.mjs depuis design/ecrans/HorsLigne.html (Hors connexion). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';
import A from '../../components/A';
import svg_HorsLigne_1 from '../../assets/HorsLigne-1.svg';

export const meta = { name: "HorsLigne", title: "Hors connexion", topBg: "#FEFAEF", bg: "#FEFAEF", hadTabBar: false };

export function HorsLigneBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FEFAEF",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><div style={{flex:"1",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"14px",padding:"24px 28px",textAlign:"center"}}><img src={svg_HorsLigne_1} alt="" width="230" height="230" draggable={false} style={{display:"block",flexShrink:"0"}} /><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"25px"}}>Vous êtes hors connexion</h1><p style={{margin:"0",fontSize:"15px",lineHeight:"1.5",color:"#365766"}}>Vous pouvez continuer à noter. Tout reste sur ce téléphone et sera envoyé plus tard.</p><div style={{width:"100%",display:"flex",flexDirection:"column",gap:"8px",marginTop:"8px"}}><A to="Accueil" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:"10px",height:"56px",flexShrink:"0",borderRadius:"28px",background:"#EA6122",color:"#FFFFFF",fontSize:"19px",fontWeight:"800",boxShadow:"0 8px 18px rgba(234,97,34,.3)"}}>Continuer<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"></path></svg></A><A to="HorsLigne" soon style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"44px",flexShrink:"0",fontWeight:"800",fontSize:"14px",textDecoration:"underline"}}>Réessayer</A></div></div></div>
    </>
  );
}

export default function HorsLigne() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}>
      <HorsLigneBody />
    </Screen>
  );
}
