import { useContext } from "react";
import { AuthContext } from "./AuthContextDefinition.js";

export function useAuth() {
  return useContext(AuthContext);
}
