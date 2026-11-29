import { fireEvent, render } from '@testing-library/react-native';

import { ApiError } from '../src/api/errors';
import { postCheckin } from '../src/api/endpoints/wellbeing';
import CheckinModal from '../app/checkin';

const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ back: mockBack }),
}));
jest.mock('../src/api/endpoints/wellbeing', () => ({ postCheckin: jest.fn() }));
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));

const mockPostCheckin = postCheckin as jest.MockedFunction<typeof postCheckin>;

it('CheckinModal menampilkan pesan error dan TIDAK kembali saat server gagal', async () => {
  mockPostCheckin.mockRejectedValueOnce(
    new ApiError(500, 'internal', 'Server sedang bermasalah', 'server'),
  );
  const { getByText, getByLabelText, findByText } = await render(<CheckinModal />);

  for (const label of ['Suasana hati', 'Tingkat energi', 'Kualitas tidur', 'Tingkat stres']) {
    await fireEvent.press(getByLabelText(`${label} 3 dari 5`));
  }
  await fireEvent.press(getByText('Simpan check-in'));

  await findByText('Server sedang bermasalah');
  expect(mockBack).not.toHaveBeenCalled();
});

it('CheckinModal tidak mengirim sebelum semua skala dipilih', async () => {
  mockPostCheckin.mockClear();
  const { getByText } = await render(<CheckinModal />);
  await fireEvent.press(getByText('Simpan check-in'));
  expect(mockPostCheckin).not.toHaveBeenCalled();
});
