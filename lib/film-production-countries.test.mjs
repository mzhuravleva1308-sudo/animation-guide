import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildFilmCountryWriteFields,
  getFilmPrimaryCountry,
  listFilmProductionCountries,
  normalizeProductionCountries,
  resolvePrimaryCountry,
} from "./film-production-countries.mjs";

describe("film-production-countries", () => {
  it("normalizes aliases and splits co-productions", () => {
    assert.deepEqual(normalizeProductionCountries("USA / France"), [
      "United States",
      "France",
    ]);
    assert.deepEqual(normalizeProductionCountries(["France", "Belgium"]), [
      "France",
      "Belgium",
    ]);
  });

  it("auto-sets primary only for a single country", () => {
    assert.equal(resolvePrimaryCountry(["France"]), "France");
    assert.equal(resolvePrimaryCountry(["France", "Belgium"]), null);
    assert.equal(
      resolvePrimaryCountry(["France", "Belgium"], "Belgium"),
      "Belgium"
    );
    assert.equal(
      resolvePrimaryCountry(["France", "Belgium"], "Japan"),
      null
    );
  });

  it("builds dual-write fields for import", () => {
    assert.deepEqual(
      buildFilmCountryWriteFields({ countries: ["France"] }),
      {
        production_countries: ["France"],
        primary_country: "France",
        country: "France",
      }
    );
    assert.deepEqual(
      buildFilmCountryWriteFields({
        countries: ["Latvia", "France", "Belgium"],
      }),
      {
        production_countries: ["Latvia", "France", "Belgium"],
        primary_country: null,
        country: "Latvia, France, Belgium",
      }
    );
  });

  it("reads stored columns with legacy country fallback", () => {
    assert.deepEqual(
      listFilmProductionCountries({
        production_countries: ["Spain", "France"],
        country: "ignored",
      }),
      ["Spain", "France"]
    );
    assert.deepEqual(
      listFilmProductionCountries({ country: "Spain / France" }),
      ["Spain", "France"]
    );
    assert.equal(
      getFilmPrimaryCountry({
        production_countries: ["Spain", "France"],
        primary_country: "Spain",
      }),
      "Spain"
    );
    assert.equal(
      getFilmPrimaryCountry({
        production_countries: ["Spain", "France"],
        primary_country: null,
      }),
      null
    );
  });
});
