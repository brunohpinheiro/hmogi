import { describe, expect, it } from "vitest";
import { maskDate } from "@/lib/date-mask";

describe("máscara de data dd/mm/aaaa", () => {
  it("insere as barras ao digitar", () => {
    expect(maskDate("05")).toBe("05");
    expect(maskDate("0512")).toBe("05/12");
    expect(maskDate("05122026")).toBe("05/12/2026");
  });
  it("mantém dígitos parciais sem completar zeros", () => {
    expect(maskDate("0")).toBe("0");
    expect(maskDate("5")).toBe("5");
    expect(maskDate("051")).toBe("05/1");
    expect(maskDate("05122")).toBe("05/12/2");
  });
  it("corrige dia acima de 31 e mês acima de 12", () => {
    expect(maskDate("39122026")).toBe("31/12/2026");
    expect(maskDate("05132026")).toBe("05/12/2026");
  });
  it("tolera texto já formatado e descarta não dígitos", () => {
    expect(maskDate("05/12/2026")).toBe("05/12/2026");
    expect(maskDate("abc")).toBe("");
    expect(maskDate("05-12-2026")).toBe("05/12/2026");
  });
  it("limita a 8 dígitos", () => {
    expect(maskDate("051220269999")).toBe("05/12/2026");
  });
});
