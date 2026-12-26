const path = require('node:path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
module.exports = mergeConfig(getDefaultConfig(__dirname), {
  maxWorkers: 2,
  watchFolders: [path.resolve(__dirname, '../..')],
  resolver: {
    blockList: [
      /[\\/]\.relay-(?:cache|data)[\\/].*/,
      /[\\/]android[\\/]app[\\/]build[\\/].*/,
    ],
  },
});
