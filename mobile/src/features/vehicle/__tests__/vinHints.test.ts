import { vehicleHints } from '../vinHints';

const hints = (vin: string, plate = '') => vehicleHints(vin, plate, 2026);

describe('datos a partir del bastidor y la matricula', () => {
  it('saca la marca de los tres primeros caracteres', () => {
    expect(hints('VF1JK0A0642189034').brand).toBe('Renault');
    expect(hints('VSSZZZ5FZLR000001').brand).toBe('SEAT');
  });

  it('no inventa la marca si no la conoce o falta bastidor', () => {
    expect(hints('XXXJK0A0642189034').brand).toBeNull();
    expect(hints('VF1JK0A').brand).toBeNull();
  });

  it('el grupo Volkswagen lleva el año en el bastidor, y manda sobre la matricula', () => {
    expect(hints('WVWZZZ1JZXW000001', '1111-BBB').year).toBe('1999');
    expect(hints('VSSZZZ5FZLR000001').year).toBe('2020');
  });

  it('en las demas marcas el año sale de la matricula', () => {
    expect(hints('VF1JK0A0642189034').year).toBeNull();
    expect(hints('VF1JK0A0642189034', '1234-BCD').year).toBe('2000');
    expect(hints('', '1234-LMK').year).toBe('2020');
    expect(hints('', '1234-LML').year).toBe('2021');
    expect(hints('', '1234-NKH').year).toBe('2026');
  });

  it('cuando la tabla se queda vieja, calla', () => {
    expect(vehicleHints('', '1234-PBB', 2028).year).toBeNull();
  });
});
