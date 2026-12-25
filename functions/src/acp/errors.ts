export type ShamanErrorCode =
  | "INVALID_REQUEST"
  | "API_TIMEOUT"
  | "API_ERROR"
  | "EXECUTION_ERROR"

export interface ShamanError {
  status: "ERROR"
  code: ShamanErrorCode
  message: string
}

export function makeError(code: ShamanErrorCode, message: string): ShamanError {
  return { status: "ERROR", code, message }
}
