// Test stand-in for lucide-react-native, which ships ESM-only builds.
// Icons render nothing; their presence is not what these tests assert.
const Icon = () => null;

module.exports = new Proxy(
  {},
  {
    get: () => Icon,
  },
);
