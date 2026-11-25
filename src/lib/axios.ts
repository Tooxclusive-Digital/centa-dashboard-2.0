import Axios from "axios";
import { isAxiosError } from "axios";

import { backendUrl } from "./backend-url";

const axiosInstance = Axios.create({
  baseURL: backendUrl(),
  withCredentials: true, // Ensures cookies are sent with requests
});

export { axiosInstance, isAxiosError };
