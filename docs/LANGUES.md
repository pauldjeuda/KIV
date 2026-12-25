# Ajouter une langue camerounaise

Kiva existe en français, en anglais et en **pidgin (essai, pas encore relu)**. Pour l'ewondo, le duala, le fulfulde, les langues bamiléké, le bassa… il faut une personne qui les parle : une traduction automatique d'un message de santé peut être fausse, et donc dangereuse.

## Étapes
1. Fabriquer le tableau à remplir. Remplacez `ff` (code de la langue) et le nom :
   `node scripts/langues.mjs exporter ff "Fulfulde" fr`
   Le fichier est `traductions/ff.csv`. Il s'ouvre dans Excel ou Google Sheets.
2. La personne remplit la **dernière colonne**. Commencer par les lignes de priorité **1** (urgence, signes d'alerte), puis **2** (boutons, titres), puis **3**. Ce qui reste vide s'affiche en français.
   - Garder les `{}` : l'application y met un nombre ou un nom.
   - Ne jamais changer 113, 117 et 118.
3. Remettre le fichier au même endroit, au format CSV, puis :
   `node scripts/langues.mjs importer ff "Fulfulde" fr`
   La langue apparaît dans le bouton de choix, avec « (essai) ». Une ligne sans son `{}` ou avec un numéro d'urgence changé est refusée.
4. Après la relecture par une **deuxième** personne, et par un soignant pour la priorité 1, refaire l'étape 3 en ajoutant `--relu`.

## Bon à savoir
- `fr` ou `en` à la fin : la langue affichée quand une phrase n'est pas traduite.
- Pidgin : les menus et les boutons sont traduits ; les messages de santé restent en anglais jusqu'à la relecture.
- La lecture à voix haute utilise la voix française ou anglaise du téléphone : aucune voix ne parle ces langues.
