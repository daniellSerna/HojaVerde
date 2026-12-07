module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    usesCleartextTraffic:
      process.env.EAS_BUILD_PROFILE === "preview-lan" &&
      (process.env.EXPO_PUBLIC_API_URL || "").startsWith("http://"),
  },
});
