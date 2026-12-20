import { defineConfig } from 'orval'

export default defineConfig({
  frontend: {
    input: {
      target: './generated/@typespec/openapi3/openapi.yaml',
    },
    output: {
      mode: 'split',
      target: '../frontend/src/generated/api.ts',
      schemas: '../frontend/src/generated/models',
      client: 'fetch',
      tsconfig: '../frontend/tsconfig.app.json',
      packageJson: '../frontend/package.json',
    },
  },
  backend: {
    input: {
      target: './generated/@typespec/openapi3/openapi.yaml',
    },
    output: {
      target: '../backend/src/generated/models.ts',
      schemas: false,
      client: 'hono',
      tsconfig: '../backend/tsconfig.json',
      packageJson: '../backend/package.json',
      override: {
        hono: {
          handlers: '../backend/src/handlers',
          handlerGenerationStrategy: 'skip',
          validator: false,
          compositeRoute: '../backend/src/generated/app.ts',
        },
      },
    },
  },
})
