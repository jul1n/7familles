import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Règles « compilateur React » : elles signalent des schémas voulus (détection de l'appareil au montage,
  // objets three.js modifiés à chaque image). Gardées en avertissement ; les erreurs bloquent la publication.
  {
    rules: {
      "react-hooks/refs": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Page de présentation : JavaScript simple, livré avec Three.js
    "public/decouvrir/**",
  ]),
]);

export default eslintConfig;
