// Généré par scripts/convert.mjs depuis design/ecrans/Article.html (Article). Ne pas éditer à la main sans retirer le fichier du script.
import Screen from '../../components/Screen';
import A from '../../components/A';
import svg_Article_1 from '../../assets/Article-1.svg';

export const meta = { name: "Article", title: "Article", topBg: "#FAD8D2", bg: "#FAD8D2", hadTabBar: false };

export function ArticleBody() {
  return (
    <>
      <div style={{width:"100%",height:"100%",overflowX:"hidden",overflowY:"auto",overscrollBehavior:"contain",boxSizing:"border-box",display:"flex",flexDirection:"column",position:"relative",background:"#FAD8D2",color:"#121F49",fontFamily:"Nunito,sans-serif"}}><div style={{position:"relative",flexShrink:"0",padding:"66px 18px 0",background:"#FAD8D2"}}><img src={svg_Article_1} alt="" width="354" height="166" draggable={false} style={{display:"block",flexShrink:"0",width:"100%"}} /><A to="Explorer" aria-label="Retour" style={{position:"absolute",left:"18px",top:"14px",width:"44px",height:"44px",borderRadius:"22px",background:"#FFFFFF",display:"flex",alignItems:"center",justifyContent:"center"}}><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" style={{display:"block",flexShrink:"0"}}><path d="M15 5l-7 7 7 7" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg></A></div><div style={{flex:"1",position:"relative",marginTop:"-26px",borderRadius:"34px 34px 0 0",background:"#FEFAEF",display:"flex",flexDirection:"column",gap:"10px",padding:"10px 20px 18px",boxShadow:"0 -8px 24px rgba(18,31,73,.08)"}}><div aria-hidden="true" style={{width:"44px",height:"5px",borderRadius:"3px",background:"#D9D3C6",alignSelf:"center",flexShrink:"0"}}></div><h1 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"24px",lineHeight:"1.12"}}>Comprendre son cycle</h1><span style={{fontSize:"12px",color:"#365766",flexShrink:"0"}}>Exemple · en attente de relecture médicale</span><p style={{margin:"0",fontSize:"15px",lineHeight:"1.5"}}>Le cycle commence le premier jour des règles et se termine la veille des règles suivantes. Sa durée varie d’une femme à l’autre, et parfois d’un mois à l’autre.</p><h2 style={{margin:"0",fontFamily:"'Baloo 2',sans-serif",fontWeight:"800",fontSize:"18px"}}>L’ovulation</h2><p style={{margin:"0",fontSize:"15px",lineHeight:"1.5"}}>C’est le moment où un ovule est libéré. Sa date ne peut être qu’estimée : ne vous y fiez pas pour éviter une grossesse.</p><A to="Signes" style={{display:"flex",alignItems:"center",gap:"12px",minHeight:"66px",flexShrink:"0",padding:"6px 14px 6px 8px",borderRadius:"30px",background:"#FFDAD9"}}><span style={{width:"52px",height:"52px",borderRadius:"26px",background:"#FEFAEF",display:"flex",alignItems:"center",justifyContent:"center"}}><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" style={{display:"block",flexShrink:"0"}}><path d="M12 3a9 9 0 100 18 9 9 0 000-18zM9.5 9.500c0-4 6-3 5 .500-.5 1.500-2.500 1.500-2.500 4M12 17v.5" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg></span><span style={{flex:"1",display:"flex",flexDirection:"column",gap:"2px"}}><span style={{fontSize:"15px",fontWeight:"800"}}>Quand consulter ?</span><span style={{fontSize:"12px",lineHeight:"1.35"}}>Règles très douloureuses ou absentes</span></span><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#121F49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg></A><div style={{flex:"1"}}></div><A to="Regles" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:"10px",height:"56px",flexShrink:"0",borderRadius:"28px",background:"#EA6122",color:"#FFFFFF",fontSize:"19px",fontWeight:"800",boxShadow:"0 8px 18px rgba(234,97,34,.3)"}}>Noter mes règles<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{display:"block",flexShrink:"0"}}><path d="M9 5l7 7-7 7" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"></path></svg></A></div></div>
    </>
  );
}

export default function Article() {
  return (
    <Screen name={meta.name} topBg={meta.topBg} bg={meta.bg}>
      <ArticleBody />
    </Screen>
  );
}
