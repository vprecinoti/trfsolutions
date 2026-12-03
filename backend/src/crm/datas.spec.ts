import {
  fazAniversarioEm,
  formatarDataCivil,
  hojeEmSaoPaulo,
  parseDataCivil,
} from './datas';

describe('parseDataCivil', () => {
  it('converte YYYY-MM-DD para meia-noite UTC', () => {
    expect(parseDataCivil('1990-05-17')).toEqual(
      new Date('1990-05-17T00:00:00.000Z'),
    );
  });

  it('devolve undefined para campo ausente e null para vazio', () => {
    expect(parseDataCivil(undefined)).toBeUndefined();
    expect(parseDataCivil(null)).toBeNull();
    expect(parseDataCivil('')).toBeNull();
  });

  it('lança para datas inexistentes ou mal formatadas', () => {
    expect(() => parseDataCivil('1990-02-30')).toThrow('data inválida');
    expect(() => parseDataCivil('17/05/1990')).toThrow('data inválida');
  });
});

describe('fazAniversarioEm', () => {
  const nascimento = new Date('1990-05-17T00:00:00.000Z');

  it('bate no mesmo dia e mês, qualquer ano', () => {
    expect(fazAniversarioEm(nascimento, { ano: 2026, mes: 5, dia: 17 })).toBe(
      true,
    );
    expect(fazAniversarioEm(nascimento, { ano: 2026, mes: 5, dia: 18 })).toBe(
      false,
    );
  });

  it('29/02 comemora em 28/02 nos anos não bissextos', () => {
    const bissexto = new Date('2000-02-29T00:00:00.000Z');
    expect(fazAniversarioEm(bissexto, { ano: 2027, mes: 2, dia: 28 })).toBe(
      true,
    );
    expect(fazAniversarioEm(bissexto, { ano: 2027, mes: 3, dia: 1 })).toBe(
      false,
    );
  });

  it('29/02 comemora em 29/02 nos anos bissextos e não em 28/02', () => {
    const bissexto = new Date('2000-02-29T00:00:00.000Z');
    expect(fazAniversarioEm(bissexto, { ano: 2028, mes: 2, dia: 29 })).toBe(
      true,
    );
    expect(fazAniversarioEm(bissexto, { ano: 2028, mes: 2, dia: 28 })).toBe(
      false,
    );
  });
});

describe('hojeEmSaoPaulo', () => {
  it('usa o fuso de Brasília (ainda dia 3 às 23h30 locais)', () => {
    expect(hojeEmSaoPaulo(new Date('2026-12-04T02:30:00Z'))).toEqual({
      ano: 2026,
      mes: 12,
      dia: 3,
    });
  });
});

describe('formatarDataCivil', () => {
  it('formata em YYYY-MM-DD usando UTC', () => {
    expect(formatarDataCivil(new Date('1990-05-17T00:00:00.000Z'))).toBe(
      '1990-05-17',
    );
  });
});
