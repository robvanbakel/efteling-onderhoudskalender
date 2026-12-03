import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import prettierRecommended from "eslint-plugin-prettier/recommended";
import tseslint from "typescript-eslint";

export default defineConfig([
  { ignores: ["dist", ".wrangler", ".react-email"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  prettierRecommended,
]);
