const { withNativeFederation } = require('@softarc/native-federation/config');

module.exports = withNativeFederation({
  name: 'react-mfe',
  exposes: {
    './web-component': './react-mfe/src/web-component.tsx',
    './server': './react-mfe/src/server.tsx',
  },
  shared: {
    react: { singleton: true, strictVersion: true, requiredVersion: '^19.0.0' },
    'react-dom': { singleton: true, strictVersion: true, requiredVersion: '^19.0.0' },
    'react-dom/client': { singleton: true, strictVersion: true, requiredVersion: '^19.0.0' },
    'react/jsx-runtime': { singleton: true, strictVersion: true, requiredVersion: '^19.0.0' },
  },
  skip: [],
  esbuildConfig: {
    external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime']
  }
});
