// Mémorise les chemins visités pour qu'un lien vers l'écran précédent fasse un vrai « retour ».
const stack: string[] = [];
export function track(path: string) {
  if (stack[stack.length - 1] === path) return;
  if (stack[stack.length - 2] === path) stack.pop();
  else stack.push(path);
}
export const previousPath = () => stack[stack.length - 2];
