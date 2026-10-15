import { defineConfig, Plugin } from "vite";
import zaloMiniApp from "zmp-vite-plugin";
import react from "@vitejs/plugin-react";
import path from "path";

/**
 * Patch ZMPRouter to only force `/zapps/<APP_ID>` basepath when inside Zalo (pathname starts with /zapps/).
 * When running on Vercel or standalone web, basepath remains "" so standard routes (/, /login) work properly.
 * In local `zmp start`, appEnv === "DEVELOPMENT" handles the basepath natively with zero context mismatch.
 */
function patchZmpRouterPlugin(): Plugin {
  return {
    name: "patch-zmp-router-for-web",
    transform(code, id) {
      if (id.includes("ZMPRouter")) {
        return {
          code: code.replace(
            'process.env.NODE_ENV === "production"',
            '(typeof window !== "undefined" && window.location.pathname.startsWith("/zapps/") && process.env.NODE_ENV === "production")'
          ),
          map: null,
        };
      }
      return null;
    },
  };
}

// https://vitejs.dev/config/
export default () => {
  return defineConfig({
    base: "",
    plugins: [patchZmpRouterPlugin(), zaloMiniApp(), react()],
    build: {
      assetsInlineLimit: 0,
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  });
};
