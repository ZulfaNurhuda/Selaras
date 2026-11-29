// Helper bersama untuk uji komponen yang memakai useQuery. Lihat
// home-empty.test.tsx untuk penjelasan kenapa useQuery di-mock langsung
// alih-alih memakai QueryClientProvider sungguhan.
export function queryResult(data: unknown, overrides: Record<string, unknown> = {}) {
  return { isPending: false, isError: false, data, error: null, refetch: jest.fn(), ...overrides };
}

export function pendingQueryResult() {
  return { isPending: true, isError: false, data: undefined, error: null, refetch: jest.fn() };
}

export function errorQueryResult(error: unknown, data?: unknown) {
  return { isPending: false, isError: true, data, error, refetch: jest.fn() };
}
