// Renderiza o Dossiê (montarDossie.ts) como arquivo Word editável.
// Carregado sob demanda (import dinâmico) para não pesar o bundle do formulário.

import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { Bloco, Dossie, Trecho } from "./montarDossie";

const NAVY = "060C22";
const BLUE = "0052E2";
const INK = "0F172A";
const MUTED = "526079";
const LINE = "DCE4EF";
const PAPER = "F3F6FA";
const FONTE = "Calibri";

const NUMERACAO = "dossie-numerada";
// A4 (11906) menos 2 margens de 1134 twips. Larguras fixas: Google Docs e o
// Quick Look do Mac colapsam tabelas que só têm largura percentual.
const MARGEM = 1134;
const LARGURA_UTIL = 11906 - 2 * MARGEM;
const PROPORCOES: Record<number, number[]> = { 3: [26, 30, 44], 4: [20, 26, 32, 22] };

function largurasColunas(n: number): number[] {
  const proporcoes = PROPORCOES[n] ?? Array.from({ length: n }, () => 100 / n);
  return proporcoes.map((pr) => Math.floor(LARGURA_UTIL * pr / 100));
}

const runs = (trechos: Trecho[]) => trechos.map((t) => new TextRun({ text: t.texto, bold: t.negrito }));

const borda = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const bordas = { top: borda, bottom: borda, left: borda, right: borda };

function tabela(bloco: Extract<Bloco, { tipo: "tabela" }>): Table {
  const destaque = new Set(bloco.linhasDestaque ?? []);
  const ultimaColuna = bloco.cabecalho.length - 1;
  const larguras = largurasColunas(bloco.cabecalho.length);
  const celula = (texto: string, coluna: number, opcoes: { cabecalho?: boolean; destaque?: boolean; direita?: boolean }) =>
    new TableCell({
      width: { size: larguras[coluna], type: WidthType.DXA },
      borders: bordas,
      shading: opcoes.cabecalho
        ? { type: ShadingType.CLEAR, color: "auto", fill: NAVY }
        : opcoes.destaque
          ? { type: ShadingType.CLEAR, color: "auto", fill: PAPER }
          : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [
        new Paragraph({
          alignment: opcoes.direita ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [
            new TextRun({
              text: texto,
              bold: opcoes.cabecalho || opcoes.destaque,
              color: opcoes.cabecalho ? "FFFFFF" : INK,
              size: 19,
            }),
          ],
        }),
      ],
    });

  return new Table({
    width: { size: larguras.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: larguras,
    rows: [
      new TableRow({
        tableHeader: true,
        children: bloco.cabecalho.map((t, i) => celula(t, i, { cabecalho: true, direita: i === ultimaColuna && ultimaColuna >= 3 })),
      }),
      ...bloco.linhas.map(
        (linha, idx) =>
          new TableRow({
            cantSplit: true,
            children: linha.map((t, i) =>
              celula(t, i, { destaque: destaque.has(idx), direita: i === ultimaColuna && ultimaColuna >= 3 }),
            ),
          }),
      ),
    ],
  });
}

function renderizarBlocos(blocos: Bloco[], contador: { lista: number }): Array<Paragraph | Table> {
  const saida: Array<Paragraph | Table> = [];
  for (const bloco of blocos) {
    if (bloco.tipo === "subtitulo") {
      saida.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(bloco.texto)] }));
    } else if (bloco.tipo === "paragrafo") {
      saida.push(new Paragraph({ children: runs(bloco.trechos) }));
    } else if (bloco.tipo === "lista") {
      const instancia = ++contador.lista;
      for (const item of bloco.itens) {
        saida.push(
          new Paragraph({
            children: runs(item),
            ...(bloco.numerada
              ? { numbering: { reference: NUMERACAO, level: 0, instance: instancia } }
              : { bullet: { level: 0 } }),
          }),
        );
      }
    } else {
      saida.push(tabela(bloco));
      saida.push(new Paragraph({ children: [] }));
    }
  }
  return saida;
}

export function criarDocumentoDossie(dossie: Dossie): Document {
  const contador = { lista: 0 };
  const corpo: Array<Paragraph | Table> = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(dossie.titulo)] }),
    new Paragraph({
      spacing: { after: 240 },
      children: [
        new TextRun({ text: "Cliente: ", bold: true, color: MUTED }),
        new TextRun({ text: dossie.clienteNome, color: MUTED }),
        new TextRun({ text: "   |   Emissão: ", bold: true, color: MUTED }),
        new TextRun({ text: dossie.dataEmissao, color: MUTED }),
        ...(dossie.consultorNome
          ? [new TextRun({ text: "   |   Consultor: ", bold: true, color: MUTED }), new TextRun({ text: dossie.consultorNome, color: MUTED })]
          : []),
      ],
    }),
  ];

  let numeroSecao = 0;
  for (const secao of dossie.secoes) {
    corpo.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(`${++numeroSecao}. ${secao.titulo}`)] }));
    corpo.push(...renderizarBlocos(secao.blocos, contador));
  }

  corpo.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun(`${++numeroSecao}. Pontos de Atenção e Pauta para Próximas Reuniões`)],
    }),
  );
  if (dossie.alertas.length === 0) {
    corpo.push(new Paragraph({ children: [new TextRun("Nenhum ponto crítico identificado automaticamente nos dados coletados.")] }));
  } else {
    const instancia = ++contador.lista;
    for (const alerta of dossie.alertas) {
      corpo.push(
        new Paragraph({
          numbering: { reference: NUMERACAO, level: 0, instance: instancia },
          spacing: { before: 120 },
          children: [new TextRun({ text: `${alerta.titulo}: `, bold: true }), new TextRun(alerta.texto)],
        }),
      );
      for (const item of alerta.itens ?? []) {
        corpo.push(new Paragraph({ bullet: { level: 1 }, children: [new TextRun(item)] }));
      }
    }
  }

  if (dossie.anotacoes.length) {
    corpo.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(`${++numeroSecao}. Anotações do Consultor`)] }));
    for (const linha of dossie.anotacoes) corpo.push(new Paragraph({ children: [new TextRun(linha)] }));
  }

  return new Document({
    creator: "TRF Solutions",
    title: `${dossie.titulo} – ${dossie.clienteNome}`,
    styles: {
      default: { document: { run: { font: FONTE, size: 21, color: INK }, paragraph: { spacing: { after: 100, line: 276 } } } },
      paragraphStyles: [
        { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { size: 36, bold: true, color: NAVY }, paragraph: { spacing: { after: 80 } } },
        {
          id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 28, bold: true, color: BLUE },
          paragraph: { spacing: { before: 360, after: 140 }, keepNext: true, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: LINE, space: 4 } } },
        },
        {
          id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 22, bold: true, color: NAVY },
          paragraph: { spacing: { before: 200, after: 80 }, keepNext: true },
        },
      ],
    },
    numbering: {
      config: [
        {
          reference: NUMERACAO,
          levels: [
            { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.START, style: { paragraph: { indent: { left: 360, hanging: 360 } } } },
          ],
        },
      ],
    },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: MARGEM, bottom: MARGEM, left: MARGEM, right: MARGEM } } },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: `TRF Solutions • ${dossie.clienteNome} • Página `, color: MUTED, size: 16 }),
                  new TextRun({ children: [PageNumber.CURRENT], color: MUTED, size: 16 }),
                ],
              }),
            ],
          }),
        },
        children: corpo,
      },
    ],
  });
}

export function nomeArquivoDossie(dossie: Dossie): string {
  const nome = dossie.clienteNome.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w]+/g, "_").replace(/^_|_$/g, "");
  const [dia, mes, ano] = dossie.dataEmissao.split("/");
  return `Dossie_${nome || "cliente"}_${ano}-${mes}-${dia}.docx`;
}

/** Gera o .docx e dispara o download no navegador. */
export async function baixarDossieDocx(dossie: Dossie): Promise<void> {
  const blob = await Packer.toBlob(criarDocumentoDossie(dossie));
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivoDossie(dossie);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
