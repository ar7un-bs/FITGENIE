const { createHash } = require('node:crypto');

// Rebuild for changed native settings or dependencies. Ignore Windows line endings.
module.exports = ({ config }) => {
  const nativeInputs = [require('./app.json').expo, require('./package-lock.json').packages];
  const revision = createHash('sha256').update(JSON.stringify(nativeInputs)).digest('hex').slice(0, 24);
  return {
    ...config,
    runtimeVersion: 'fitgenie-android-' + revision,
    updates: {
      enabled: true,
      url: 'https://fitgenie-gdwe.onrender.com/api/v1/android-update',
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0
    }
  };
};
