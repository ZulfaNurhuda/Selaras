import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { postCheckin } from '../src/api/endpoints/wellbeing';
import CheckinModal from '../app/checkin';

const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ back: mockBack }),
}));
jest.mock('../src/api/endpoints/wellbeing', () => ({ postCheckin: jest.fn() }));

const mockInvalidate = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
}));

const mockPostCheckin = postCheckin as jest.MockedFunction<typeof postCheckin>;

it('CheckinModal mengirim nilai yang dipilih, membatalkan cache tren/checkins, lalu kembali', async () => {
  mockPostCheckin.mockResolvedValueOnce({} as never);
  const { getByText, getByLabelText } = await render(<CheckinModal />);

  for (const label of ['Suasana hati', 'Tingkat energi', 'Kualitas tidur', 'Tingkat stres']) {
    await fireEvent.press(getByLabelText(`${label} 3 dari 5`));
  }
  await fireEvent.press(getByText('Simpan check-in'));

  await waitFor(() =>
    expect(mockPostCheckin).toHaveBeenCalledWith({
      mood: 3,
      energy: 3,
      sleep: 3,
      stress: 3,
      note: undefined,
    }),
  );
  await waitFor(() => expect(mockBack).toHaveBeenCalled());
  expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['wellbeing', 'trend'] });
  expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['checkins', 'list'] });
});
