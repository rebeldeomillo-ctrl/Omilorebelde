/**
 * AMBIENTACIÓN DE LA TIENDA 3D — fácil de cambiar.
 * Cuando Marta mande fotos del local nuevo, se ajustan aquí colores,
 * materiales y la altura del zócalo sin tocar la lógica de la escena.
 */
export const SCENE_THEME = {
  wallTop: "#F7F6F4", // mármol blanco
  wallBottom: "#EDEBE8", // mármol algo más gris abajo
  wainscotHeight: 0.95, // metros de zócalo de madera
  garland: "/img/scene/guirnalda.webp" as string | undefined,
  floorTexture: "/img/scene/suelo.webp",
  floorTint: "#fff6f2",
  ceiling: "#fdfaf8",
  shelfWood: "#d9b48a",
  shelfWoodDark: "#b98f63",
  signText: "O Millo Rebelde",
  signSub: "Gourmet Delicatessen · Café, pan, tartas",
  accent: "#b8935a",
  accent2: "#b4375f",
  ink: "#161314",
  decor: {
    clock: "/img/scene/reloj.webp",
    lamps: "/img/scene/lamparas.webp",
    sofa: "/img/scene/sofa.webp",
    table: "/img/scene/mesa.webp",
  } as { clock: string; lamps: string; sofa: string; table: string } | undefined,
  furniture: {
    pan: "/img/scene/mueble_pan.webp",
    cookies: "/img/scene/mueble_cookies.webp",
    salado: "/img/scene/mueble_pan.webp",
  },
};
