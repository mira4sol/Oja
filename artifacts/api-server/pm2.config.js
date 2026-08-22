module.exports = {
  apps: [
    {
      name: 'oja',
      script: 'pnpm start',
      //      instances: "max",
      autorestart: true,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
}
