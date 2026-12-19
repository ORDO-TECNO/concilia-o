import { toCategoryOptions } from './categories';

describe('toCategoryOptions', () => {
  it('indenta por nível e só permite selecionar folhas que não são agrupadoras', () => {
    const options = toCategoryOptions([
      {
        id: 'g',
        name: 'Despesas',
        isGroup: false,
        children: [
          { id: 'f', name: 'Folha', isGroup: false, children: [] },
          { id: 'x', name: 'Agrupadora vazia', isGroup: true, children: [] },
        ],
      },
    ]);
    expect(options).toEqual([
      { id: 'g', label: 'Despesas', depth: 0, selectable: false },
      { id: 'f', label: '— Folha', depth: 1, selectable: true },
      { id: 'x', label: '— Agrupadora vazia', depth: 1, selectable: false },
    ]);
  });
});
