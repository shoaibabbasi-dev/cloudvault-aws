module.exports = {
  apps: [
    {
      name: 'cloudvault-api',
      cwd: '/var/www/cloudvault/backend',
      script: 'dist/server.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 4000,
      },
      out_file: '/var/log/cloudvault/out.log',
      error_file: '/var/log/cloudvault/error.log',
      merge_logs: true,
      time: true,
      max_memory_restart: '300M',
    },
  ],
};
