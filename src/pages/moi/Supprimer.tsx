// Généré par scripts/convert.mjs depuis design/ecrans/Supprimer.html (Supprimer mon compte). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';
import A from '../../components/A';


export const meta = { name: "Supprimer", title: "Supprimer mon compte", topBg: "#FAD8D2", bg: "#FAD8D2", hadTabBar: false };

export function SupprimerBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FAD8D2",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><div style={{flex:"1",background:"rgba(18,31,73,.55)",display:"flex",alignItems:"flex-end"}}><div role="alertdialog" aria-label="Supprimer le compte" style={{width:"100%",boxSizing:"border-box",background:"#FEFAEF",borderRadius:"34px 34px 0 0",padding:"22px 20px 26px",display:"flex",flexDirection:"column",gap:"12px"}}><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"24px"}}>Supprimer votre compte ?</h1><p style={{margin:"0",fontSize:"15px",lineHeight:"1.5"}}>Vos cycles, vos notes et vos suivis seront effacés. Cette action est définitive.</p><A to="Reglages" style={{display:"flex",alignItems:"center",justifyContent:"center",height:"56px",borderRadius:"28px",background:"#121F49",color:"#FFFFFF",fontWeight:"800",fontSize:"18px"}}>Garder mon compte</A><A to="Splash" style={{display:"flex",alignItems:"center",justifyContent:"center",height:"56px",borderRadius:"28px",border:"2px solid #A32D1D",color:"#A32D1D",fontWeight:"800",fontSize:"17px"}}>Supprimer définitivement</A></div></div></div>
    </>
  );
}

export default function Supprimer() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg} sheet>
      <SupprimerBody />
    </Screen>
  );
}
