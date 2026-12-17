import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base: works on GitHub Pages whatever the repo name's letter case (routes use the URL hash).
export default defineConfig({ plugins: [react()], base: './' });
