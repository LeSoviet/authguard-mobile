const { jest } = require("@jest/globals");

// Native modules are not available under Jest; AsyncStorage ships an official mock.
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
