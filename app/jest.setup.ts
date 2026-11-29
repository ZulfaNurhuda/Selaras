// Berkas setup Jest global. Ikon vektor memuat modul native font yang tidak
// tersedia di Jest, dan tidak relevan untuk perilaku yang diuji, jadi
// dimock sekali di sini untuk semua suite.
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

// useSafeAreaInsets melempar galat tanpa SafeAreaProvider; di tes tidak ada inset.
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

// Modul native font dan gambar tidak tersedia di Jest. Font dianggap sudah
// termuat supaya layar tampil di tes; Image tidak relevan untuk perilaku yang diuji.
jest.mock('expo-font', () => ({
  useFonts: () => [true, null],
  loadAsync: () => Promise.resolve(),
  isLoaded: () => true,
}));
jest.mock('expo-image', () => ({ Image: () => null }));
