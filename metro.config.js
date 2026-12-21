const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('db');

// Metro throws synchronously for Better Auth's missing optional expo-network
// import, before its Promise fallback runs. Reuse NetInfo in existing binaries.
const authClient = require.resolve('@better-auth/expo/client');
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === 'expo-network' && context.originModulePath === authClient) {
    return { type: 'sourceFile', filePath: require.resolve('./src/lib/auth-network.ts') };
  }
  return context.resolveRequest(context, name, platform);
};

module.exports = config;
