import axios from "axios";
import type { ApiErrorResponse } from "../types/auth";

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const data = error.response?.data;

    if (data?.errors?.length) {
      return data.errors.map((item) => item.message).join(", ");
    }

    if (data?.message) {
      return data.message;
    }

    if (!error.response) {
      return "Unable to reach the server. Please try again.";
    }
  }

  return "Something went wrong. Please try again.";
};
