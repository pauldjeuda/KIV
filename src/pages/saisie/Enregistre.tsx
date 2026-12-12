// Généré par scripts/convert.mjs depuis design/ecrans/Enregistre.html (Enregistré). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';
import A from '../../components/A';
import svg_Enregistre_1 from '../../assets/Enregistre-1.svg';

export const meta = { name: "Enregistre", title: "Enregistré", topBg: "#FAD8D2", bg: "#FAD8D2", hadTabBar: false };

export function EnregistreBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FAD8D2",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><div style={{height:"470px",flexShrink:"0"}}><img src={svg_Enregistre_1} alt="Une femme vous salue, saisie enregistrée" width="390" height="470" draggable={false} style={{display:"block",flexShrink:"0"}} /></div><div style={{flex:"1",position:"relative",marginTop:"-30px",borderRadius:"34px 34px 0 0",background:"#FEFAEF",display:"flex",flexDirection:"column",gap:"14px",padding:"10px 24px 14px",boxShadow:"0 -8px 24px rgba(18,31,73,.08)"}}><div aria-hidden="true" style={{width:"44px",height:"5px",borderRadius:"3px",background:"#D9D3C6",alignSelf:"center",flexShrink:"0"}}></div><div style={{textAlign:"center",display:"flex",flexDirection:"column",gap:"8px"}}><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"30px",lineHeight:"1.12"}}>C’est noté !</h1><p style={{margin:"0",fontSize:"15px",lineHeight:"1.45",color:"#365766"}}>Merci. Chaque saisie rend les estimations plus utiles.</p></div><div style={{display:"flex",alignItems:"center",gap:"14px",padding:"14px",borderRadius:"26px",background:"#CDD9CE"}}><svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" style={{display:"block",flexShrink:"0"}}><path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg><span style={{flex:"1",display:"flex",flexDirection:"column"}}><span style={{fontWeight:"800",fontSize:"15px"}}>À lire pour vous</span><span style={{fontSize:"13px"}}>Fatigue avant les règles</span></span><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg></div><div style={{flex:"1"}}></div><A to="Accueil" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:"10px",height:"56px",flexShrink:"0",borderRadius:"28px",background:"#EA6122",color:"#FFFFFF",fontSize:"19px",fontWeight:"800",boxShadow:"0 8px 18px rgba(234,97,34,.3)"}}>Retour à l’accueil<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"></path></svg></A><A to="Saisie" style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"44px",flexShrink:"0",fontSize:"16px",fontWeight:"800"}}>Annuler la saisie</A></div></div>
    </>
  );
}

export default function Enregistre() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}>
      <EnregistreBody />
    </Screen>
  );
}
