// Généré par scripts/convert.mjs depuis design/ecrans/PermNotif.html (Autoriser les notifications). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';
import A from '../../components/A';


export const meta = { name: "PermNotif", title: "Autoriser les notifications", topBg: "#FAD8D2", bg: "#FAD8D2", hadTabBar: false };

export function PermNotifBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FAD8D2",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><div style={{flex:"1",background:"rgba(18,31,73,.55)",display:"flex",alignItems:"flex-end"}}><div role="dialog" aria-modal="true" aria-label="Autoriser les notifications" style={{width:"100%",boxSizing:"border-box",background:"#FEFAEF",borderRadius:"34px 34px 0 0",padding:"22px 22px 24px",display:"flex",flexDirection:"column",alignItems:"center",gap:"12px",textAlign:"center"}}><svg aria-hidden="true" viewBox="0 0 168 168" width="140" height="140" preserveAspectRatio="xMidYMid meet" style={{display:"block",flexShrink:"0"}}><circle cx="84" cy="88" r="70" fill="#FFEBC7" opacity="1"></circle><path d="M50 116C58 108 60 96 60 82C60 46 108 46 108 82C108 96 110 108 118 116Z" fill="#DE9F45" opacity="1"></path><circle cx="84" cy="124" r="10" fill="#B5543A" opacity="1"></circle><circle cx="84" cy="50" r="7" fill="#B5543A" opacity="1"></circle></svg><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"23px"}}>Voulez-vous des rappels ?</h1><p style={{margin:"0",fontSize:"15px",lineHeight:"1.5",color:"#365766"}}>Règles à venir et rendez-vous. Ils restent discrets sur l’écran verrouillé.</p><div style={{width:"100%",display:"flex",flexDirection:"column",gap:"6px"}}><A to="Accueil" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:"10px",height:"56px",flexShrink:"0",borderRadius:"28px",background:"#EA6122",color:"#FFFFFF",fontSize:"19px",fontWeight:"800",boxShadow:"0 8px 18px rgba(234,97,34,.3)"}}>Oui, me rappeler<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"></path></svg></A><A to="Accueil" style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"44px",flexShrink:"0",fontWeight:"800",fontSize:"14px",textDecoration:"underline"}}>Plus tard</A></div></div></div></div>
    </>
  );
}

export default function PermNotif() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg} sheet>
      <PermNotifBody />
    </Screen>
  );
}
