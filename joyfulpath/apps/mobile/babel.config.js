module.exports = function (api) {
  api.cache(true);
  return {
    // NativeWind v4 is a preset (it was listed as a plugin, which stopped Metro from bundling).
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
  };
};
