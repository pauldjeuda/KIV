import { Capacitor } from '@capacitor/core';

/** Vrai dans l'application iPhone. */
export const surIphone = () => Capacitor.getPlatform?.() === 'ios';
/**
 * Les comptes (Firebase) sont inclus sur iPhone seulement si le fichier GoogleService-Info.plist est présent à la construction
 * (voir docs/IPHONE.md). Sans lui, tout le reste de l'application marche et les écrans de compte le disent.
 */
export const comptesInclus = () => !surIphone() || Capacitor.isPluginAvailable('FirebaseAuthentication');
export const COMPTES_IPHONE = 'Les comptes ne sont pas encore disponibles sur iPhone. Vous pouvez continuer sans compte.';
