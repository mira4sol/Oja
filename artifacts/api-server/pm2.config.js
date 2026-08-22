module.exports = {
  apps: [
    {
      name: 'oja',
      script: 'npm run start',
      //      instances: "max",
      autorestart: true,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
}
