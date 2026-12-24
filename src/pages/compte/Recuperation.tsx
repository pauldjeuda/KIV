// Converti depuis design/ecrans/Recuperation.html (maintenant modifié à la main) (Récupérer mon accès).
import Screen from '../../components/Screen';
import A from '../../components/A';
import svg_Recuperation_1 from '../../assets/Recuperation-1.svg';

export const meta = { name: "Recuperation", title: "Récupérer mon accès", topBg: "#DCE5D8", bg: "#DCE5D8", hadTabBar: false };

export function RecuperationBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#DCE5D8",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><div style={{height:"190px",flexShrink:"0",position:"relative",background:"#DCE5D8",padding:"14px 22px",boxSizing:"border-box",display:"flex",flexDirection:"column",gap:"14px"}}><img src={svg_Recuperation_1} alt="" width="145" height="174" draggable={false} style={{display:"block",flexShrink:"0",position:"absolute",right:"0",bottom:"0"}} /><A to="Connexion" aria-label="Fermer" style={{position:"relative",width:"44px",height:"44px",borderRadius:"22px",background:"#FFFFFF",display:"flex",alignItems:"center",justifyContent:"center"}}><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" style={{display:"block",flexShrink:"0"}}><path d="M15 5l-7 7 7 7" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg></A><div style={{position:"relative",width:"215px",display:"flex",flexDirection:"column",gap:"4px"}}><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"27px",lineHeight:"1.12"}}>Accès oublié ?</h1><p style={{margin:"0",fontSize:"14px",lineHeight:"1.45",color:"#365766"}}>Nous allons vous aider.</p></div></div><div style={{flex:"1",position:"relative",marginTop:"-26px",borderRadius:"34px 34px 0 0",background:"#FEFAEF",display:"flex",flexDirection:"column",gap:"12px",padding:"10px 20px 18px",boxShadow:"0 -8px 24px rgba(18,31,73,.08)"}}><div aria-hidden="true" style={{width:"44px",height:"5px",borderRadius:"3px",background:"#D9D3C6",alignSelf:"center",flexShrink:"0"}}></div><p style={{margin:"0",fontSize:"15px",lineHeight:"1.5",color:"#121F49"}}>Saisissez l’e-mail de votre compte. Vous recevrez un message pour choisir un nouveau mot de passe.</p><label style={{display:"flex",flexDirection:"column",gap:"6px",fontWeight:"800",fontSize:"14px",flexShrink:"0"}}>Adresse e-mail<input type="email" placeholder="nom@exemple.com" style={{height:"56px",boxSizing:"border-box",borderRadius:"28px",border:"2px solid #E5DDD0",padding:"0 20px",font:"500 16px Nunito,sans-serif",color:"#121F49",background:"#FFFFFF"}} /></label><p style={{margin:"0",fontSize:"13px",lineHeight:"1.5",color:"#365766"}}>Code de verrouillage oublié ? Sur l’écran du code, touchez « Code oublié ? » et répondez à votre question secrète. Si vous n’en avez pas choisi, il faut effacer les données de ce téléphone.</p><div style={{flex:"1"}}></div><A to="Otp" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:"10px",height:"56px",flexShrink:"0",borderRadius:"28px",background:"#EA6122",color:"#FFFFFF",fontSize:"19px",fontWeight:"800",boxShadow:"0 8px 18px rgba(234,97,34,.3)"}}>Recevoir le message<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"></path></svg></A></div></div>
    </>
  );
}

export default function Recuperation() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}>
      <RecuperationBody />
    </Screen>
  );
}
