import { defineConfig } from "vite";

export default defineConfig({
  plugins: [],
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify("https://tkvixajirujlpiwnnfqi.supabase.co"),
    "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify("sb_publishable_BVFEyd3U-gvGX0WUnWsZGg_KRTNJHbS")
  }
});