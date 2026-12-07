import assert from "node:assert/strict";
import test from "node:test";
import { ABERTURA_CIPAA, avaliarJanelaBrasilia } from "../src/utils/janelaCipaa.js";

test("abre às 7h de Brasília", () => {
  const antes = avaliarJanelaBrasilia(ABERTURA_CIPAA, new Date("2026-12-10T06:59:59-03:00"));
  const abertura = avaliarJanelaBrasilia(ABERTURA_CIPAA, new Date("2026-12-10T07:00:00-03:00"));

  assert.equal(antes.antesDeAbrir, true);
  assert.equal(abertura.antesDeAbrir, false);
  assert.equal(abertura.encerradaPorHorario, false);
});

test("encerra às 17h de Brasília e permanece encerrada no dia seguinte", () => {
  const verificar = (instante) =>
    avaliarJanelaBrasilia(ABERTURA_CIPAA, new Date(instante)).encerradaPorHorario;

  assert.equal(verificar("2026-12-10T16:59:59-03:00"), false);
  assert.equal(verificar("2026-12-10T17:00:00-03:00"), true);
  assert.equal(verificar("2026-12-11T00:00:00-03:00"), true);
});
