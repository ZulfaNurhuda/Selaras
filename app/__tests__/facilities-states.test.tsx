import { render } from '@testing-library/react-native';

import { Facilities } from '../src/components/Facilities';

const base = { loading: false, failed: false, partial: false, items: [], onRetry: jest.fn() };
const one = [{ id: '1', name: 'RS A', type: 'hospital', distance_km: 1.2, has_emergency: true }];

it('menampilkan empat keadaan faskes', async () => {
  const loading = await render(<Facilities {...base} loading />);
  await loading.findByText('Memuat fasilitas kesehatan');

  const empty = await render(<Facilities {...base} />);
  await empty.findByText('Tidak ada fasilitas kesehatan terdekat');
  expect(empty.queryByText('Coba lagi')).toBeNull();

  const failed = await render(<Facilities {...base} partial />);
  await failed.findByText('Data fasilitas kesehatan belum tersedia');
  await failed.findByText('Coba lagi');

  const data = await render(<Facilities {...base} partial items={one} />);
  await data.findByText('RS A');
  await data.findByText('UGD');
  await data.findByText('Sebagian data tidak tersedia');
});
