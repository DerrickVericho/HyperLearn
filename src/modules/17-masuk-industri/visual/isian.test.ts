import { expect, test } from 'vitest';
import { baca, KOSONG } from './isian';

test('data rusak dianggap kosong', () => {
  for (const teks of [null, '', '{', 'null', '7', '[]', '{"punya":"pr"}']) expect(baca(teks)).toEqual(KOSONG);
});

test('bukti asing dibuang dan tahun dibatasi 0 sampai 40', () => {
  expect(baca('{"punya":["pr","pr","asing"],"software":99,"web3":-3,"gelar":"ya"}'))
    .toEqual({ punya: ['pr'], software: 40, web3: 0, gelar: false });
});
