/**
 * «Профессии» art, drawn in code. Split per scene so a level loads only its
 * own pictures; this barrel keeps the whole set addressable for the tests.
 */
export { TOOLS } from "./art/tools";
export { clinicScene, type PatientKind } from "./art/clinic";
export { houseFireScene, catTreeScene, forestFireScene } from "./art/fire";
export { kitchenScene, roomScene, badgeOk } from "./art/rooms";
export { basketArt, coinArt, tillArt } from "./art/shop";
