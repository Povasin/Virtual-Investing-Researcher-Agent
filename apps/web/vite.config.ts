import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
const apiTarget=process.env.API_PROXY_TARGET||'http://127.0.0.1:8000';
export default defineConfig({base:process.env.VIRA_BASE_PATH||'/',plugins:[react()],server:{port:5173,strictPort:true,watch:process.env.VIRA_WATCH_POLLING==='1'?{usePolling:true,interval:250}:undefined,proxy:{'/api':{target:apiTarget,changeOrigin:true}}},preview:{proxy:{'/api':{target:apiTarget,changeOrigin:true}}}});
