/**
 * Champs partagés des DataModels (bible, chap. 6).
 */
import { ATTRIBUTE_KEYS, ATTRIBUTE_MIN, ATTRIBUTE_MAX } from "../domain/keys.mjs";

const f = () => foundry.data.fields;

export function int(initial = 0, options = {}) {
  return new (f().NumberField)({ required: true, nullable: false, integer: true, initial, ...options });
}

export function nullableInt(options = {}) {
  return new (f().NumberField)({ required: false, nullable: true, integer: true, initial: null, ...options });
}

export function str(initial = "", options = {}) {
  return new (f().StringField)({ required: true, blank: true, initial, ...options });
}

export function choice(choices, initial) {
  return new (f().StringField)({ required: true, blank: false, choices: [...choices], initial });
}

export function bool(initial = false) {
  return new (f().BooleanField)({ initial });
}

export function html() {
  return new (f().HTMLField)({ required: true, blank: true, initial: "" });
}

/** { value, max } avec value éventuellement négative (PV). */
export function resource(initial = 0, { min = undefined } = {}) {
  const { SchemaField } = f();
  return new SchemaField({
    value: int(initial, min === undefined ? {} : { min }),
    max: int(initial, { min: 0 })
  });
}

/** Les 7 caractéristiques, chacune { value, max } de 1 à 5 (max : plafond réduit par les séquelles). */
export function attributesField(initial = 2) {
  const { SchemaField } = f();
  const one = () => new SchemaField({
    value: int(initial, { min: ATTRIBUTE_MIN, max: ATTRIBUTE_MAX }),
    max: int(ATTRIBUTE_MAX, { min: ATTRIBUTE_MIN, max: ATTRIBUTE_MAX })
  });
  return new SchemaField(Object.fromEntries(ATTRIBUTE_KEYS.map(k => [k, one()])));
}

/** Champs communs à tous les items : description et source (page du livre). */
export function itemBase() {
  return { description: html(), source: str() };
}
