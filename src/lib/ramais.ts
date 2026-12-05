// Extension list (sector → phone extension), transcribed from the hospital's
// "Relação de ramais" PDF. Each entry keeps its original PDF section in `grupo`.
export type Ramal = { setor: string; ramal: string; grupo: string };

const GRUPOS = [
  ["PSA", [
    ["Supervisão atendimento PS", "8663"],
    ["Supervisão de enfermagem PS", "8604"],
    ["Emergência", "8745"],
    ["Guiche agendamento", "8647"],
    ["Medicação 1 PSA", "8624"],
    ["Medicação 2 PSA", "8997"],
    ["Recepção PSA", "8665 / 8666 / 8608 / 8644"],
    ["Triagem PSA", "8751"],
    ["UCC", "8611"],
  ]],
  ["Assistencial", [
    ["Assistente social", "8677"],
    ["Banco de sangue", "8654"],
    ["CCIH", "8704"],
    ["Psicóloga", "8676"],
    ["Laboratório", "8678"],
  ]],
  ["PSI", [
    ["Posto de enfermagem PSI", "8637"],
    ["Recepção PSI", "8638"],
    ["Triagem PSI", "8737"],
  ]],
  ["Farmácia", [
    ["Supervisão farmácia", "8616"],
    ["Almoxarifado", "8652"],
    ["Consignado", "8632"],
    ["Farmácia CC", "8711"],
    ["Farmácia central", "8636 / 8661"],
    ["Farmácia PSA", "8772"],
  ]],
  ["PSO", [
    ["Ortopedia", "8714"],
    ["Sala de gesso", "8755"],
  ]],
  ["Apoio", [
    ["Supervisão de atendimento", "1008"],
    ["Supervisão segurança do trabalho", "8613"],
    ["Segurança do trabalho", "8648"],
    ["Supervisão engenharia clínica", "8662"],
    ["Engenharia clínica", "8998"],
    ["Supervisão faturamento", "1027"],
    ["Faturamento", "1049 / 1005"],
    ["Faturamento 1º andar", "1023 / 1025"],
    ["Faturamento térreo", "1020 / 1037 / 1053"],
    ["Enfermeiro auditor", "1039"],
    ["SAME 1º Andar", "1004"],
    ["SAME térreo", "1047"],
    ["Supervisão manutenção", "8667"],
    ["ADM manutenção", "8651"],
    ["Manutenção", "8658 / 8660"],
    ["Medicina do trabalho", "1024"],
    ["Qualidade", "8673"],
    ["Supervisão nutrição", "8674"],
    ["Nutrição clínica", "8656"],
    ["Copa refeitório médicos", "8766"],
    ["Copa SND 3º andar", "8768"],
    ["Estoque SND", "8655"],
    ["Supervisão TI", "8612"],
    ["TI", "8603 / 8614 / 1044"],
    ["TI Help Desk", "8700 / 0800 726 3888"],
    ["Educação continuada", "1010"],
    ["Supervisão hotelaria", "8610"],
    ["Rouparia", "8657"],
    ["DP", "1045"],
    ["BP", "1026"],
    ["SAC", "8705 / 8620"],
    ["Telefonista", "9"],
    ["Tesouraria", "8607"],
  ]],
  ["Unidade Internação", [
    ["Supervisão atendimento Internação", "8707"],
    ["Supervisão de enfermagem UI", "8634"],
    ["Gerenciamento de leitos", "8641"],
    ["Posto de enfermagem 3º andar Ala 1", "8717"],
    ["Posto de enfermagem 3º andar Ala 2", "8629"],
    ["Posto de enfermagem 3º andar Ala 3", "8741"],
    ["Posto de enfermagem 4º andar Ala 1", "8630"],
    ["Posto de enfermagem 4º andar Ala 2", "8631"],
    ["Posto de enfermagem 4º andar Ala 3", "8685"],
    ["Posto de enfermagem 5º andar Ala 1", "8633"],
    ["Recepção internação", "8618 / 8639 / 8640"],
  ]],
  ["UTI", [
    ["Supervisão UTI", "8627"],
    ["Conforto UTI", "8626"],
    ["UTI", "8625"],
  ]],
  ["Centro Cirúrgico", [
    ["Supervisão C.C.", "8713"],
    ["Agendamento Cirúrgico", "8712"],
    ["CME", "8626 / 8723"],
    ["RPA", "8635"],
    ["Sala 1 C.C.", "8727"],
    ["Sala 2 C.C.", "8728"],
    ["Sala 3 C.C.", "8729"],
    ["Sala 4 C.C.", "8730"],
    ["Sala 5 C.C.", "8731"],
  ]],
  ["UNDIG", [
    ["Supervisão Radiologia", "8720"],
    ["Recepção Undig", "8609 / 8669"],
    ["Tomografia", "8606"],
    ["Ultrassom", "8646"],
  ]],
  ["Portarias", [
    ["Supervisão controle de acesso", "8622"],
    ["Portaria carga e descarga", "8970"],
    ["Portaria entrada de funcionários", "8774"],
    ["Portaria internação", "8995"],
    ["Portaria PS (Ramal brigadista)", "8653"],
  ]],
  ["Diretoria", [
    ["Secretária da diretoria", "1013"],
    ["Analista de custo", "1042"],
    ["Gerente de operações", "1059"],
    ["Gerente de enfermagem", "8702"],
    ["Gerente médico", "8701"],
    ["Diretor", "1028"],
  ]],
] as const;

export const RAMAIS: Ramal[] = GRUPOS.flatMap(([grupo, itens]) =>
  itens.map(([setor, ramal]) => ({ setor, ramal, grupo })),
);

export const GRUPOS_RAMAIS: string[] = [...new Set(RAMAIS.map((r) => r.grupo))];

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Fuzzy score: substring match ranks first, then in-order subsequence; null when no match. */
export function fuzzyScore(query: string, text: string): number | null {
  const q = norm(query), t = norm(text);
  if (!q) return 0;
  const i = t.indexOf(q);
  if (i >= 0) return i;
  let pos = 0, gaps = 0;
  for (const ch of q) {
    const j = t.indexOf(ch, pos);
    if (j < 0) return null;
    gaps += j - pos; pos = j + 1;
  }
  return 100 + gaps;
}

export function searchRamais(query: string, list: Ramal[] = RAMAIS) {
  return list
    .map((r) => {
      const setor = fuzzyScore(query, r.setor);
      const grupo = fuzzyScore(query, r.grupo);
      const numberQuery = query.trim().replace(/[\s()\-]/g, "");
      const ramal = /^\d+$/.test(numberQuery) ? r.ramal.split("/").reduce<number | null>((best, part) => {
        const index = part.replace(/\D/g, "").indexOf(numberQuery);
        return index < 0 ? best : Math.min(best ?? Infinity, index);
      }, null) : null;
      const scores = [setor, grupo, ramal].filter((score): score is number => score !== null);
      const s = scores.length ? Math.min(...scores) : null;
      return { r, s };
    })
    .filter((x): x is { r: Ramal; s: number } => x.s !== null)
    .sort((a, b) => a.s - b.s || a.r.setor.localeCompare(b.r.setor))
    .map((x) => x.r);
}
