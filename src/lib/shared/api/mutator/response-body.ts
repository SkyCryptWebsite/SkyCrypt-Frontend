/** Reads a response body as JSON for any JSON type, including the backend's `application/problem+json` errors. */
export const getBody = <T>(response: Response): Promise<T> => {
  if (response.headers.get("content-type")?.includes("json")) {
    return response.json();
  }

  return response.text() as Promise<T>;
};
