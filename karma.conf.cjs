// Se usa edge para las pruebas
process.env.CHROME_BIN = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

module.exports = function (config) {
  config.set({
    frameworks: ['jasmine'],
    files: [
      'spec/**/*.spec.js',
    ],
    reporters: ['progress', 'kjhtml'],
    client: {
      clearContext: false,
    },
    port: 9876,
    colors: true,
    browsers: ['Chrome'],
    singleRun: false,
  });
};