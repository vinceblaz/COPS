/**
 * Acteur « vehicle » : véhicule (bible, chap. 6.4 et 11).
 */
import { int, str, bool, html, choice, nullableInt } from "./fields.mjs";
import { VEHICLE_CATEGORIES } from "../domain/keys.mjs";

export class COPSVehicleData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const { SchemaField, ArrayField } = foundry.data.fields;
    return {
      category: choice(VEHICLE_CATEGORIES, "car"),
      speed: int(0, { min: 0 }),
      acceleration: int(0, { min: 0 }),
      seats: new SchemaField({ front: int(2, { min: 0 }), back: int(3, { min: 0 }) }),
      structure: new SchemaField({ value: int(6), max: int(6, { min: 0 }) }),
      damage: new SchemaField({
        windshield: bool(false), tires: int(0, { min: 0 }), brakes: bool(false), hood: bool(false),
        fuelLeak: nullableInt({ min: 0 }), gearbox: bool(false)
      }),
      armored: bool(false),
      special: str(),
      price: int(0, { min: 0 }),
      policeOnly: bool(false),
      occupants: new ArrayField(new SchemaField({
        actorUuid: str(), role: choice(["driver", "passenger"], "passenger")
      })),
      description: html()
    };
  }

  prepareDerivedData() {
    // Le modificateur de seuil dû aux avaries est calculé en phase 6 (poursuites).
    this.difficultyModifier = 0;
  }
}
