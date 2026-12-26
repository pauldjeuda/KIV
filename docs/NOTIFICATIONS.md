# Notifications

## Deux familles, à ne jamais mélanger
| | Rappels personnels | Annonces générales |
|---|---|---|
| Exemples | rendez-vous, vaccins, pilule, règles, grossesse | nouvelle version, panne, changement important |
| Où | calculés sur le téléphone, même sans réseau | envoyées par Firebase, avec Internet |
| Qui sait | personne | Google sait qu'un téléphone est abonné aux annonces |
| Réglage | « Mes rappels », un par un, éteints au départ | « Nouvelles de Kiva », éteint au départ |

**Ne créez jamais dans Firebase un rappel de santé ni un groupe comme « grossesse » ou « perte ».** Google saurait qui est enceinte, et un message pourrait arriver après une perte.

## Les rappels (`src/domain/rappels.ts`)
| Rappel | Quand |
|---|---|
| Rendez-vous médicaux | la veille à 18 h, puis 2 jours après s'il n'est pas coché |
| Vaccins du bébé | 2 jours avant, puis 7 et 21 jours après si ce n'est pas coché |
| Ma grossesse | 3 jours avant chaque contact conseillé sans rendez-vous, dose contre le paludisme possible, préparation à 32 semaines |
| Mes visites après la naissance | jours 3, 7 et 39 |
| Ma contraception | pilule : chaque jour à l'heure choisie ; autres : avant la date et le jour même |
| Mes compléments | chaque jour à l'heure choisie (grossesse, projet bébé) |
| Mes prochaines règles | 2 jours avant |
| Mes jours fertiles | le premier jour, si la prévision est fiable |
| Mon point du mois | le 1er du mois (cycles qui changent avec l'âge) |
| Humeur, eau | chaque jour |

- Une seule notification datée par jour, 60 en attente au plus, textes sans mot de santé.
- Logo : la silhouette Kiva sur Android, l'icône de l'application sur iPhone. Avec l'icône discrète « Notes », une simple cloche.
- Après une perte, tout ce qui concerne la grossesse s'arrête.
- **Délais d'exemple, à faire valider par une sage-femme ou un médecin.**
- L'heure est approchée. Une heure exacte demanderait une permission spéciale sur Android.

## Envoyer une annonce
Console Firebase, projet `kiva-441ac`, **Messaging**. Choisissez l'application Android `cm.kiva.app`. Seules les personnes qui ont accepté « Nouvelles de Kiva » la reçoivent, une fois une version avec ce réglage installée. Sujets possibles : `infos_fr` et `infos_en`.
- Texte neutre : ni règles, ni bébé, ni grossesse. L'écran verrouillé peut être lu par quelqu'un d'autre.
- Un envoi parti ne se rattrape pas. Relisez.
- Laissez Google Analytics éteint.

## iPhone
Les rappels marchent sans rien de plus. Les annonces demandent le programme développeur Apple payant : il faut une clé APNs à déposer dans Firebase. Le module est donc retiré de la version iPhone (`capacitor.config.ts`) et le réglage n'y apparaît pas.
