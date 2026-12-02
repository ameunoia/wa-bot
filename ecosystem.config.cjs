module.exports = {
  apps: [
    {
      name: 'wa-bot',
      script: 'dist/index.js',
      cwd: __dirname,
      // pm2 tidak membaca .env sendiri, jadi flag Node dipasang di sini.
      node_args: '--env-file=.env',
      env: { NODE_ENV: 'production' },
      // Beri ruang graceful shutdown (bot memaksa exit di 10 detik).
      kill_timeout: 15000,
      max_restarts: 10,
      restart_delay: 5000,
      time: true,
    },
  ],
};
