import { describe, expect, it } from "vitest";
import { GRUPOS_RAMAIS, RAMAIS, searchRamais } from "@/lib/ramais";

const ramalDe = (setor: string) => RAMAIS.find((r) => r.setor === setor)?.ramal;

describe("Ramais list from the hospital PDF", () => {
  it("lists every PDF section in PDF order", () => {
    expect(GRUPOS_RAMAIS).toEqual([
      "PSA", "Assistencial", "PSI", "Farmácia", "PSO", "Apoio",
      "Unidade Internação", "UTI", "Centro Cirúrgico", "UNDIG", "Portarias", "Diretoria",
    ]);
  });

  it("holds the 96 PDF entries", () => {
    expect(RAMAIS).toHaveLength(96);
  });

  it("keeps the extensions exactly as printed", () => {
    expect(ramalDe("Laboratório")).toBe("8678");
    expect(ramalDe("Emergência")).toBe("8745");
    expect(ramalDe("Recepção PSA")).toBe("8665 / 8666 / 8608 / 8644");
    expect(ramalDe("Faturamento térreo")).toBe("1020 / 1037 / 1053");
    expect(ramalDe("TI Help Desk")).toBe("8700 / 0800 726 3888");
    expect(ramalDe("Telefonista")).toBe("9");
    expect(ramalDe("Portaria PS (Ramal brigadista)")).toBe("8653");
    expect(ramalDe("Posto de enfermagem 5º andar Ala 1")).toBe("8633");
  });

  it("finds a sector typed without accents or capitals", () => {
    expect(searchRamais("laboratorio").map((r) => r.setor)).toContain("Laboratório");
    expect(searchRamais("FARMACIA CENTRAL").map((r) => r.ramal)).toContain("8636 / 8661");
  });

  it("finds approximate and partial names while typing", () => {
    expect(searchRamais("triag").map((r) => r.setor)).toEqual(expect.arrayContaining(["Triagem PSA", "Triagem PSI"]));
    expect(searchRamais("superv").length).toBeGreaterThan(10);
    expect(searchRamais("ccih").map((r) => r.ramal)).toEqual(["8704"]);
  });

  it("matches a section name too", () => {
    expect(searchRamais("uti").map((r) => r.grupo)).toContain("UTI");
    expect(searchRamais("portaria").length).toBe(5);
  });

  it("returns nothing for an unrelated word", () => {
    expect(searchRamais("zzzq")).toEqual([]);
  });
  it("finds full and partial extension numbers, including secondary extensions", () => {
    expect(searchRamais("8678").map((r) => r.setor)).toEqual(["Laboratório"]);
    expect(searchRamais("8661").map((r) => r.setor)).toEqual(["Farmácia central"]);
    expect(searchRamais("867").map((r) => r.setor)).toContain("Laboratório");
    expect(searchRamais("0800 726").map((r) => r.setor)).toEqual(["TI Help Desk"]);
    expect(searchRamais("999999")).toEqual([]);
  });
});
