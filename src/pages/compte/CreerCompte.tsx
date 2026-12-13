// [NOUVEAU] Création de compte par e-mail : même présentation que Connexion (pas de maquette dédiée).
import Screen from '../../components/Screen';
import A from '../../components/A';
import svg_Connexion_1 from '../../assets/Connexion-1.svg';

export const meta = { name: "CreerCompte", title: "Créer un compte", topBg: "#FAD8D2", bg: "#FAD8D2", hadTabBar: false };

export function CreerCompteBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FAD8D2",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><div style={{height:"196px",flexShrink:"0",position:"relative",background:"#FAD8D2",padding:"14px 22px",boxSizing:"border-box",display:"flex",flexDirection:"column",gap:"14px"}}><img src={svg_Connexion_1} alt="" width="145" height="174" draggable={false} style={{display:"block",flexShrink:"0",position:"absolute",right:"0",bottom:"0"}} /><A to="Connexion" aria-label="Fermer" style={{position:"relative",width:"44px",height:"44px",borderRadius:"22px",background:"#FFFFFF",display:"flex",alignItems:"center",justifyContent:"center"}}><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" style={{display:"block",flexShrink:"0"}}><path d="M15 5l-7 7 7 7" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg></A><div style={{position:"relative",width:"215px",display:"flex",flexDirection:"column",gap:"4px"}}><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"27px",lineHeight:"1.12"}}>Créez votre compte</h1><p style={{margin:"0",fontSize:"14px",lineHeight:"1.45",color:"#365766"}}>Avec votre e-mail.</p></div></div><div style={{flex:"1",position:"relative",marginTop:"-26px",borderRadius:"34px 34px 0 0",background:"#FEFAEF",display:"flex",flexDirection:"column",gap:"12px",padding:"10px 20px 18px",boxShadow:"0 -8px 24px rgba(18,31,73,.08)"}}><div aria-hidden="true" style={{width:"44px",height:"5px",borderRadius:"3px",background:"#D9D3C6",alignSelf:"center",flexShrink:"0"}}></div><label style={{display:"flex",flexDirection:"column",gap:"6px",fontWeight:"800",fontSize:"14px",flexShrink:"0"}}>Adresse e-mail<input type="email" placeholder="nom@exemple.com" style={{height:"56px",boxSizing:"border-box",borderRadius:"28px",border:"2px solid #E5DDD0",padding:"0 20px",font:"500 16px Nunito,sans-serif",color:"#121F49",background:"#FFFFFF"}} /></label><label style={{display:"flex",flexDirection:"column",gap:"6px",fontWeight:"800",fontSize:"14px",flexShrink:"0"}}>Mot de passe<input type="password" placeholder="8 caractères au moins" style={{height:"56px",boxSizing:"border-box",borderRadius:"28px",border:"2px solid #E5DDD0",padding:"0 20px",font:"500 16px Nunito,sans-serif",color:"#121F49",background:"#FFFFFF"}} /></label><label style={{display:"flex",flexDirection:"column",gap:"6px",fontWeight:"800",fontSize:"14px",flexShrink:"0"}}>Confirmer le mot de passe<input type="password" placeholder="••••••••" style={{height:"56px",boxSizing:"border-box",borderRadius:"28px",border:"2px solid #E5DDD0",padding:"0 20px",font:"500 16px Nunito,sans-serif",color:"#121F49",background:"#FFFFFF"}} /></label><div style={{flex:"1"}}></div><A to="Accueil" data-act="creer" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:"10px",height:"56px",flexShrink:"0",borderRadius:"28px",background:"#EA6122",color:"#FFFFFF",fontSize:"19px",fontWeight:"800",boxShadow:"0 8px 18px rgba(234,97,34,.3)"}}>Créer mon compte<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"></path></svg></A><A to="Connexion" style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"44px",flexShrink:"0",fontWeight:"800",fontSize:"14px",textDecoration:"underline"}}>J’ai déjà un compte</A></div></div>
    </>
  );
}

export default function CreerCompte() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}>
      <CreerCompteBody />
    </Screen>
  );
}
