import { DistancePipe, formatDistance } from './distance.pipe';

describe('DistancePipe', () => {
  const pipe = new DistancePipe();

  it('formata valores abaixo de 1 km em metros inteiros', () => {
    expect(pipe.transform(0)).toBe('0 m');
    expect(pipe.transform(12.4)).toBe('12 m');
    expect(pipe.transform(849.6)).toBe('850 m');
  });

  it('formata valores a partir de 1 km em quilômetros com uma casa decimal', () => {
    expect(pipe.transform(1000)).toBe('1,0 km');
    expect(pipe.transform(1234.5)).toBe('1,2 km');
    expect(pipe.transform(15780)).toBe('15,8 km');
  });

  it('trata o arredondamento na fronteira entre m e km', () => {
    expect(formatDistance(999.4)).toBe('999 m');
    expect(formatDistance(999.6)).toBe('1,0 km');
  });

  it('retorna string vazia para valores inválidos', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform(Number.NaN)).toBe('');
    expect(pipe.transform(-5)).toBe('');
  });
});
