import path from "node:path";

export default {
  poweredByHeader: false,
  output: "standalone",
  // O Next não lê "paths" do tsconfig com o TypeScript novo; declaramos o alias à mão.
  webpack(config) {
    config.resolve.alias["@"] = path.resolve(import.meta.dirname, "src");
    return config;
  },
};
