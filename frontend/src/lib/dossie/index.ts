import { montarDossie, type EntradaDossie } from "./montarDossie";

export { montarDossie } from "./montarDossie";
export type { Dossie, EntradaDossie } from "./montarDossie";

/** Monta o dossiê a partir do formulário e baixa o .docx. A lib docx só é carregada aqui. */
export async function gerarEBaixarDossie(entrada: EntradaDossie): Promise<void> {
  const { baixarDossieDocx } = await import("./gerarDossieDocx");
  await baixarDossieDocx(montarDossie(entrada));
}
