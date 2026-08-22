module.exports = {
  apps: [
    {
      name: 'oja',
      script: './dist/index.mjs',
      node_args: '--enable-source-maps',
      autorestart: true,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
}
