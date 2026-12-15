import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const HTML_MESSAGE = "Texto não vira HTML: monte com JSX.";
const JAVASCRIPT = "**/*.{js,jsx,mjs}";
const TYPESCRIPT = "**/*.{ts,tsx}";

/** Os dados do visitante ficam no navegador: a defesa é nunca haver XSS, então texto não vira HTML. */
const NO_RAW_HTML = {
  "no-restricted-syntax": [
    "error",
    { selector: "JSXAttribute[name.name=/^dangerously/]", message: HTML_MESSAGE },
  ],
  "no-restricted-properties": [
    "error",
    ...["innerHTML", "outerHTML", "insertAdjacentHTML"].map((property) => ({
      property,
      message: HTML_MESSAGE,
    })),
  ],
};

export default tseslint.config(
  { ignores: ["dist/**", ".wrangler/**", "_management/**", ".claude/**"] },
  // Telas copiadas do app pago: as mesmas regras de lá, para não divergirem sem motivo.
  {
    files: [JAVASCRIPT],
    extends: [js.configs.recommended],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { "react-hooks": reactHooks },
    rules: {
      // Quem confere nome usado e declarado é o `tsc` (`checkJs`, `noUnusedLocals`).
      "no-unused-vars": "off",
      "no-undef": "off",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "no-console": ["error", { allow: ["info", "error"] }],
    },
  },
  // Código novo da demo.
  {
    files: [TYPESCRIPT],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      complexity: ["error", 10],
      "no-console": ["error", { allow: ["info", "error"] }],
    },
  },
  {
    files: ["src/**/*.{ts,tsx,js,jsx}", "method/**/*.{js,jsx}", "tests/**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
  },
  { files: ["src/**/*.{ts,tsx,js,jsx}"], rules: NO_RAW_HTML },
  { files: ["*.{js,ts}", "scripts/**/*.mjs"], languageOptions: { globals: globals.node } },
);
