/**
 * ESM wrapper. Implementation lives in frenchRegions.cjs so Node scripts can require it.
 */
const {
  FRENCH_REGIONS,
  normalizeGeocode,
  isFrenchTerritoryGeocode,
  filterFrenchTerritoryRows,
} = require("./frenchRegions.cjs");

export {
  FRENCH_REGIONS,
  normalizeGeocode,
  isFrenchTerritoryGeocode,
  filterFrenchTerritoryRows,
};
