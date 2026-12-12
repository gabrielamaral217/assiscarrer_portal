import { assertEquals } from "jsr:@std/assert@1";
import { proximoDia } from "./dias.ts";

Deno.test("proximoDia: dia normal, virada de mês e de ano, bissexto", () => {
  assertEquals(proximoDia("2026-12-12"), "2026-12-13");
  assertEquals(proximoDia("2026-01-31"), "2026-02-01");
  assertEquals(proximoDia("2026-12-31"), "2027-01-01");
  assertEquals(proximoDia("2028-02-28"), "2028-02-29");
});
