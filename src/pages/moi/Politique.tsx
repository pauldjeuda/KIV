import Feuille from '../../components/Feuille';
import { POLITIQUE, POLITIQUE_DATE } from '../../content/politique';

export const meta = { name: 'Politique', title: 'Politique de confidentialité', topBg: '#D6EBFC', bg: '#FEFAEF', hadTabBar: false };
export default function Politique() {
  return (
    <Feuille name={meta.name} titre="Politique de confidentialité" sous={`Mise à jour le ${POLITIQUE_DATE}`} bg={meta.topBg} retour="Reglages">
      {POLITIQUE.map((s) => (
        <section key={s.h} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h2 style={{ margin: 0, fontFamily: "'Baloo 2',sans-serif", fontWeight: 800, fontSize: 18 }}>{s.h}</h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{s.p}</p>
        </section>
      ))}
      <p style={{ margin: 0, fontSize: 12, color: '#365766' }}>Projet de texte, à faire relire par un juriste avant la publication.</p>
    </Feuille>
  );
}
