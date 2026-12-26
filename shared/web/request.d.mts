export class ApiError extends Error {
  status: number;
  errors: string[];
  constructor(status: number, message: string, errors?: string[]);
}
export function sha256Hex(text: string): Promise<string>;
export function createRequest(
  baseUrl: string,
  getToken: () => Promise<string | undefined>,
): <T>(method: string, path: string, body?: unknown) => Promise<T>;
