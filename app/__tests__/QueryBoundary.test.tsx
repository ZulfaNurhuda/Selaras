import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { QueryBoundary } from '../src/components/QueryBoundary';
import { ApiError } from '../src/api/errors';

// @testing-library/react-native v14 membuat render() asinkron (mengembalikan
// Promise), karena ia dibangun di atas `test-renderer` React 19 yang commit-nya
// sendiri asinkron. Lupa `await` di sini membuat hasil render jadi Promise
// kosong, bukan error yang jelas -- karena itu setiap pemanggilan di bawah
// memakai await.
type FakeQuery<T> = {
  isPending: boolean;
  isError: boolean;
  data: T | undefined;
  error: unknown;
  refetch: () => void;
};

function fakeQuery<T>(overrides: Partial<FakeQuery<T>>): FakeQuery<T> {
  return {
    isPending: false,
    isError: false,
    data: undefined,
    error: null,
    refetch: jest.fn(),
    ...overrides,
  };
}

describe('QueryBoundary', () => {
  it('menampilkan skeleton saat memuat pertama kali', async () => {
    const { queryByText } = await render(
      <QueryBoundary<{ items: string[] }>
        query={fakeQuery<{ items: string[] }>({ isPending: true }) as never}
        empty={{ title: 'kosong' }}
        isEmpty={(d) => d.items.length === 0}
      >
        {() => <Text>konten</Text>}
      </QueryBoundary>,
    );
    expect(queryByText('konten')).toBeNull();
  });

  it('menampilkan konten saat data tersedia dan tidak kosong', async () => {
    const { getByText } = await render(
      <QueryBoundary<{ items: string[] }>
        query={fakeQuery<{ items: string[] }>({ data: { items: ['a'] } }) as never}
        empty={{ title: 'kosong' }}
        isEmpty={(d) => d.items.length === 0}
      >
        {(d) => <Text>jumlah: {d.items.length}</Text>}
      </QueryBoundary>,
    );
    expect(getByText('jumlah: 1')).toBeTruthy();
  });

  it('menampilkan EmptyState saat data ada tapi kosong', async () => {
    const { getByText, queryByText } = await render(
      <QueryBoundary<{ items: string[] }>
        query={fakeQuery<{ items: string[] }>({ data: { items: [] } }) as never}
        empty={{ title: 'Belum ada data' }}
        isEmpty={(d) => d.items.length === 0}
      >
        {() => <Text>konten</Text>}
      </QueryBoundary>,
    );
    expect(getByText('Belum ada data')).toBeTruthy();
    expect(queryByText('konten')).toBeNull();
  });

  it('menampilkan pesan error saat gagal tanpa data tersimpan', async () => {
    const { getByText, queryByText } = await render(
      <QueryBoundary<{ items: string[] }>
        query={
          fakeQuery<{ items: string[] }>({
            isError: true,
            error: new ApiError(500, 'internal', 'Server bermasalah', 'server'),
          }) as never
        }
        empty={{ title: 'kosong' }}
        isEmpty={(d) => d.items.length === 0}
      >
        {() => <Text>konten</Text>}
      </QueryBoundary>,
    );
    expect(getByText('Coba lagi')).toBeTruthy();
    expect(queryByText('konten')).toBeNull();
  });

  it('tetap menampilkan konten lama saat error tapi data tersimpan masih ada', async () => {
    const { getByText } = await render(
      <QueryBoundary<{ items: string[] }>
        query={
          fakeQuery<{ items: string[] }>({
            isError: true,
            data: { items: ['lama'] },
            error: new ApiError(0, 'network', 'Tidak ada koneksi', 'network'),
          }) as never
        }
        empty={{ title: 'kosong' }}
        isEmpty={(d) => d.items.length === 0}
      >
        {(d) => <Text>jumlah: {d.items.length}</Text>}
      </QueryBoundary>,
    );
    expect(getByText('jumlah: 1')).toBeTruthy();
  });
});
